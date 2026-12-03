import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Supercluster from "supercluster";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  LngLatBounds,
  setWorkerUrl,
} from "maplibre-gl";

import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

import { getDefects } from "../services/dashboardServices";
import DefectPhotosModal from "../components/defects/DefectPhotosModal";
import Modal, {
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "../components/ui/Modal";
import {
  alertError,
  btnOutline,
  btnIcon,
  input,
  label as labelClass,
} from "../components/ui/styles";
import { locationSetting } from "../utils/locationSetting";
import { addTraseLayers } from "../utils/addTraseLayers";

setWorkerUrl(workerUrl);

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const DEFAULT_CENTER = [106.8456, -6.2088];

const getWeatherDescription = (code) => {
  if (code === 0) return "Cerah";
  if ([1, 2].includes(code)) return "Cerah berawan";
  if (code === 3) return "Berawan";
  if ([45, 48].includes(code)) return "Berkabut";
  if ([51, 53, 55, 56, 57].includes(code)) return "Gerimis";
  if ([61, 63, 65, 66, 67].includes(code)) return "Hujan";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Salju";
  if ([80, 81, 82].includes(code)) return "Hujan lokal";
  if ([95, 96, 99].includes(code)) return "Badai petir";
  return "Kondisi tidak diketahui";
};

const getWeatherIcon = (code, isDay) => {
  if ([95, 96, 99].includes(code)) return "fa-cloud-bolt";

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "fa-cloud-rain";
  }

  if ([45, 48].includes(code)) return "fa-smog";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "fa-snowflake";
  if (code === 0) return isDay ? "fa-sun" : "fa-moon";
  if ([1, 2].includes(code)) return isDay ? "fa-cloud-sun" : "fa-cloud-moon";

  return "fa-cloud";
};

// Jarak peta ke tepi bawah layar.
const MAP_BOTTOM_GAP = 24;

// Zoom maksimal saat klik kluster.
const MAX_FOCUS_ZOOM = 18;

// Membuat gelembung angka untuk kluster.
function createClusterElement(count) {
  const size = count < 10 ? 36 : count < 100 ? 44 : 54;
  const element = document.createElement("button");

  element.type = "button";
  element.textContent = count.toLocaleString("id-ID");
  element.title = `${count} data defect. Klik untuk memperbesar`;

  element.setAttribute(
    "aria-label",
    `${count} data defect, klik untuk memperbesar`,
  );

  Object.assign(element.style, {
    width: `${size}px`,
    height: `${size}px`,
    padding: "0",
    borderRadius: "50%",
    border: "3px solid rgba(255, 255, 255, 0.9)",
    background: "#dc3545",
    color: "#fff",
    fontSize: size > 40 ? "14px" : "13px",
    fontWeight: "700",
    lineHeight: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    boxShadow:
      "0 0 0 4px rgba(220, 53, 69, 0.25), 0 2px 6px rgba(0, 0, 0, 0.3)",
  });

  return element;
}

// Nama lokasi diambil dari kolom sta.
function getLocationName(row) {
  const sta = String(row.sta ?? "").trim();

  if (sta && sta !== "-") {
    return sta;
  }

  const caption = String(row.caption ?? "");
  const firstLine = caption.split("\n")[0]?.trim();

  return firstLine || "-";
}

// Memvalidasi koordinat.
function getCoordinates(row) {
  const rawLatitude = row.latitude;
  const rawLongitude = row.longitude;

  if (
    rawLatitude == null ||
    rawLongitude == null ||
    String(rawLatitude).trim() === "" ||
    String(rawLongitude).trim() === ""
  ) {
    return null;
  }

  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

// Koordinat yang memiliki key sama akan digabung.
function getCoordinateKey({ latitude, longitude }) {
  return `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}

function Defects() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const clusterIndexRef = useRef(null);
  const locationsRef = useRef(new Map());
  const wrapperRef = useRef(null);
  const lastFitKeyRef = useRef(null);

  const [mapHeight, setMapHeight] = useState(null);

  // Menghitung tinggi peta berdasarkan posisi halaman.
  useLayoutEffect(() => {
    const updateHeight = () => {
      const wrapper = wrapperRef.current;

      if (!wrapper) return;

      const top = wrapper.getBoundingClientRect().top + window.scrollY;

      setMapHeight(Math.max(420, window.innerHeight - top - MAP_BOTTOM_GAP));
    };

    updateHeight();

    window.addEventListener("resize", updateHeight);

    return () => {
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  // Menghilangkan min-height dari main pada halaman peta.
  useEffect(() => {
    const main = document.getElementById("main-content");

    if (!main) return;

    const previous = main.style.minHeight;
    main.style.minHeight = "0";

    return () => {
      main.style.minHeight = previous;
    };
  }, []);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mapReady, setMapReady] = useState(false);

  const [mapCenter, setMapCenter] = useState({
    latitude: DEFAULT_CENTER[1],
    longitude: DEFAULT_CENTER[0],
  });

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");

  const [panelOpen, setPanelOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 768,
  );

  // Filter Ruas -> Kegiatan -> Lokasi.
  const [selectedRuas, setSelectedRuas] = useState("");
  const [selectedActivity, setSelectedActivity] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");

  const [selectedDefect, setSelectedDefect] = useState(null);
  const [selectedDefectGroup, setSelectedDefectGroup] = useState([]);

  // Mengambil data defect dari backend setiap 5 detik.
  useEffect(() => {
    let active = true;
    let timerId;
    let controller;
    let lastSignature = null;

    const fetchData = async () => {
      controller = new AbortController();

      try {
        const data = await getDefects(controller.signal);

        if (active) {
          const nextRows = Array.isArray(data) ? data : [];
          const signature = JSON.stringify(nextRows);

          // Hindari update state jika data tidak berubah.
          if (signature !== lastSignature) {
            lastSignature = signature;
            setRows(nextRows);
          }

          setError("");
        }
      } catch (err) {
        if (err.code !== "ERR_CANCELED" && active) {
          console.error("Gagal mengambil data defect:", err);
          setError("Gagal mengambil data defect dari server.");
        }
      } finally {
        if (active) {
          setLoading(false);
          timerId = setTimeout(fetchData, 5000);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
      clearTimeout(timerId);
      controller?.abort();
    };
  }, []);

  // Mengambil informasi cuaca Open-Meteo berdasarkan titik tengah peta.
  useEffect(() => {
    if (
      !mapReady ||
      !Number.isFinite(mapCenter.latitude) ||
      !Number.isFinite(mapCenter.longitude)
    ) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setWeatherLoading(true);
      setWeatherError("");

      const params = new URLSearchParams({
        latitude: mapCenter.latitude.toFixed(4),
        longitude: mapCenter.longitude.toFixed(4),
        current:
          "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
        timezone: "auto",
      });

      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Open-Meteo mengembalikan HTTP ${response.status}`);
        }

        const result = await response.json();

        if (!result.current) {
          throw new Error("Data cuaca tidak tersedia.");
        }

        setWeather({
          ...result.current,
          time: result.current.time,
          timezone: result.timezone,
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Gagal mengambil data cuaca:", err);
          setWeatherError("Cuaca tidak dapat dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setWeatherLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mapReady, mapCenter]);

  // Inisialisasi MapLibre.
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new MapLibreMap({
      container: mapContainerRef.current,
      style: MAP_STYLE,
      center: DEFAULT_CENTER,
      zoom: 5,
      attributionControl: true,
    });

    mapRef.current = map;

    map.addControl(new NavigationControl(), "top-right");

    // Memperbarui koordinat titik tengah peta.
    const updateMapCenter = () => {
      const center = map.getCenter();

      setMapCenter({
        latitude: center.lat,
        longitude: center.lng,
      });
    };

    const handleLoad = () => {
      // Tampilkan seluruh trase GeoJSON, tidak mengikuti filter defect.
      addTraseLayers(map);
      map.resize();
      updateMapCenter();
      setMapReady(true);
    };

    map.on("load", handleLoad);
    map.on("moveend", updateMapCenter);

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });

    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();

      map.off("load", handleLoad);
      map.off("moveend", updateMapCenter);

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = new Map();

      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Menambahkan nama lokasi tanpa mengubah data asli.
  const normalizedRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        lokasi: getLocationName(row),
      })),
    [rows],
  );

  // Tahap 1: daftar ruas unik.
  const ruasOptions = useMemo(() => {
    return [
      ...new Set(
        normalizedRows
          .map((row) => String(row.ruas ?? "").trim())
          .filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b, "id"));
  }, [normalizedRows]);

  // Data berdasarkan ruas terpilih.
  const ruasRows = useMemo(() => {
    if (!selectedRuas) return normalizedRows;

    return normalizedRows.filter(
      (row) => String(row.ruas ?? "").trim() === selectedRuas,
    );
  }, [normalizedRows, selectedRuas]);

  // Tahap 2: daftar kegiatan berdasarkan ruas.
  const activities = useMemo(() => {
    return [
      ...new Set(
        ruasRows
          .map((row) => String(row.kegiatan ?? "").trim())
          .filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b, "id"));
  }, [ruasRows]);

  // Data berdasarkan ruas dan kegiatan.
  const activityRows = useMemo(() => {
    if (!selectedActivity) return ruasRows;

    return ruasRows.filter(
      (row) => String(row.kegiatan ?? "").trim() === selectedActivity,
    );
  }, [ruasRows, selectedActivity]);

  // Tahap 3: daftar lokasi berdasarkan ruas dan kegiatan.
  const locationOptions = useMemo(() => {
    if (!selectedRuas || !selectedActivity) return [];

    return [
      ...new Set(
        activityRows
          .map((row) => row.sta)
          .filter((location) => location && location !== "-"),
      ),
    ].sort((a, b) => a.localeCompare(b, "id"));
  }, [activityRows, selectedRuas, selectedActivity]);

  // Data yang akan ditampilkan pada peta.
  const displayedRows = useMemo(() => {
    if (!selectedLocation) return activityRows;

    return activityRows.filter((row) => row.sta === selectedLocation);
  }, [activityRows, selectedLocation]);

  // Reset kegiatan dan lokasi ketika ruas berubah.
  const handleRuasChange = (value) => {
    setSelectedRuas(value);
    setSelectedActivity("");
    setSelectedLocation("");
  };

  // Reset lokasi ketika kegiatan berubah.
  const handleActivityChange = (value) => {
    setSelectedActivity(value);
    setSelectedLocation("");
  };

  // Reset seluruh filter.
  const resetFilters = () => {
    setSelectedRuas("");
    setSelectedActivity("");
    setSelectedLocation("");
  };

  // Jumlah data dengan koordinat valid.
  const validCoordinateCount = useMemo(
    () => displayedRows.filter((row) => getCoordinates(row)).length,
    [displayedRows],
  );

  // Jumlah titik lokasi unik.
  const uniqueLocationCount = useMemo(
    () =>
      new Set(
        displayedRows
          .map((row) => {
            const coordinates = getCoordinates(row);

            return coordinates ? getCoordinateKey(coordinates) : null;
          })
          .filter(Boolean),
      ).size,
    [displayedRows],
  );

  // Menggambar marker dan kluster.
  const renderMarkers = useCallback(() => {
    const map = mapRef.current;
    const index = clusterIndexRef.current;

    if (!map || !index) return;

    const [[west, south], [east, north]] = map.getBounds().toArray();

    const items = index.getClusters(
      [west, south, east, north],
      Math.floor(map.getZoom()),
    );

    const cache = markersRef.current;
    const visibleKeys = new Set();

    items.forEach((item) => {
      const [longitude, latitude] = item.geometry.coordinates;

      const {
        cluster,
        cluster_id: clusterId,
        locKey,
        defectCount,
      } = item.properties;

      const key = cluster ? `c:${clusterId}:${defectCount}` : `p:${locKey}`;

      visibleKeys.add(key);

      if (cache.has(key)) return;

      let marker;

      if (cluster) {
        // Marker kluster.
        const element = createClusterElement(defectCount);

        element.addEventListener("click", () => {
          map.easeTo({
            center: [longitude, latitude],
            zoom: Math.min(
              index.getClusterExpansionZoom(clusterId),
              MAX_FOCUS_ZOOM,
            ),
            duration: 600,
          });
        });

        marker = new Marker({ element });
      } else {
        // Marker untuk satu koordinat.
        const defects = locationsRef.current.get(locKey)?.defects ?? [];

        marker = new Marker({
          anchor: "bottom",
          color: "#dc3545",
        });

        const element = marker.getElement();

        element.title =
          defects.length > 1
            ? `${defects.length} data defect`
            : "Lihat dokumentasi defect";

        element.setAttribute(
          "aria-label",
          `Lihat ${defects.length} data defect`,
        );

        element.addEventListener("click", () => {
          if (defects.length === 1) {
            setSelectedDefectGroup([]);
            setSelectedDefect(defects[0]);
          } else {
            setSelectedDefect(null);
            setSelectedDefectGroup(defects);
          }
        });
      }

      marker.setLngLat([longitude, latitude]).addTo(map);
      cache.set(key, marker);
    });

    // Hapus marker yang tidak terlihat.
    cache.forEach((marker, key) => {
      if (!visibleKeys.has(key)) {
        marker.remove();
        cache.delete(key);
      }
    });
  }, []);

  // Membangun ulang indeks kluster ketika hasil filter berubah.
  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady) return;

    const groupedLocations = new Map();

    displayedRows.forEach((row) => {
      const coordinates = getCoordinates(row);

      if (!coordinates) return;

      const key = getCoordinateKey(coordinates);

      if (!groupedLocations.has(key)) {
        groupedLocations.set(key, {
          coordinates,
          defects: [],
        });
      }

      groupedLocations.get(key).defects.push(row);
    });

    locationsRef.current = groupedLocations;

    const index = new Supercluster({
      radius: 60,
      maxZoom: 16,
      minPoints: 2,

      map: (props) => ({
        defectCount: props.defectCount,
      }),

      reduce: (accumulated, props) => {
        accumulated.defectCount += props.defectCount;
      },
    });

    index.load(
      Array.from(groupedLocations.entries()).map(
        ([key, { coordinates, defects }]) => ({
          type: "Feature",
          properties: {
            locKey: key,
            defectCount: defects.length,
          },
          geometry: {
            type: "Point",
            coordinates: [coordinates.longitude, coordinates.latitude],
          },
        }),
      ),
    );

    clusterIndexRef.current = index;

    // Bersihkan marker lama.
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    renderMarkers();

    // Zoom otomatis mengikuti hasil filter.
    const locations = Array.from(groupedLocations.values());

    const fitKey = `${selectedRuas}|${selectedActivity}|${selectedLocation}`;

    if (locations.length === 0) {
      lastFitKeyRef.current = null;
      return;
    }

    if (lastFitKeyRef.current === fitKey) return;

    lastFitKeyRef.current = fitKey;

    if (locations.length === 1) {
      const { coordinates } = locations[0];

      map.flyTo({
        center: [coordinates.longitude, coordinates.latitude],
        zoom: 15,
        essential: true,
      });
    } else if (locations.length > 1) {
      const bounds = locations.reduce(
        (result, { coordinates }) =>
          result.extend([coordinates.longitude, coordinates.latitude]),
        new LngLatBounds(),
      );

      map.fitBounds(bounds, {
        padding: 70,
        maxZoom: 15,
        duration: 800,
      });
    }
  }, [
    displayedRows,
    mapReady,
    renderMarkers,
    selectedRuas,
    selectedActivity,
    selectedLocation,
  ]);

  // Perbarui kluster ketika peta selesai digeser atau di-zoom.
  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady) return;

    map.on("moveend", renderMarkers);

    return () => {
      map.off("moveend", renderMarkers);
    };
  }, [mapReady, renderMarkers]);

  const closeDefectGroup = () => {
    setSelectedDefectGroup([]);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative overflow-hidden rounded-2xl border border-gray-200"
      style={{
        height: mapHeight ?? "calc(100vh - 140px)",
        minHeight: 420,
      }}
    >
      {/* Kontainer peta */}
      <div
        ref={mapContainerRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
      />

      {/* Informasi cuaca berdasarkan titik tengah peta */}
      <div className="absolute top-2 right-14 z-[2] w-56 rounded-xl border border-gray-200 bg-white/95 p-3 shadow-theme-lg backdrop-blur-sm sm:w-64">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-gray-800">Cuaca Saat Ini</p>

          <i
            className="fa-solid fa-cloud-sun text-lg text-amber-500"
            aria-hidden="true"
          />
        </div>

        {weatherLoading && !weather ? (
          <p className="mt-2 text-xs text-gray-500">
            Memuat informasi cuaca...
          </p>
        ) : weatherError && !weather ? (
          <p className="mt-2 text-xs text-red-500">{weatherError}</p>
        ) : weather ? (
          <>
            <div className="mt-2 flex items-center gap-3">
              <i
                className={`fa-solid ${getWeatherIcon(
                  weather.weather_code,
                  weather.is_day,
                )} w-8 text-center text-3xl text-sky-600`}
                aria-hidden="true"
              />

              <div>
                <p className="text-2xl font-semibold leading-none text-gray-900">
                  {Math.round(weather.temperature_2m)}°C
                </p>

                <p className="mt-1 text-xs text-gray-600">
                  {getWeatherDescription(weather.weather_code)}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-gray-100 pt-2 text-xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-gray-500">Terasa</span>
                <span className="font-medium text-gray-700">
                  {Math.round(weather.apparent_temperature)}°C
                </span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="text-gray-500">Kelembapan</span>
                <span className="font-medium text-gray-700">
                  {weather.relative_humidity_2m}%
                </span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="text-gray-500">Angin</span>
                <span className="font-medium text-gray-700">
                  {weather.wind_speed_10m} km/j
                </span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="text-gray-500">Hujan</span>
                <span className="font-medium text-gray-700">
                  {weather.precipitation} mm
                </span>
              </div>
            </div>

            <p
              className="mt-2 truncate text-[10px] text-gray-400"
              title={`${mapCenter.latitude.toFixed(4)}, ${mapCenter.longitude.toFixed(4)}`}
            >
              Titik peta: {mapCenter.latitude.toFixed(4)},{" "}
              {mapCenter.longitude.toFixed(4)}
            </p>

            {weatherLoading && (
              <p className="mt-1 text-[10px] text-gray-400">
                Memperbarui cuaca...
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            Informasi cuaca belum tersedia.
          </p>
        )}
      </div>

      {/* Panel informasi dan filter */}
      <div className="absolute top-3 left-3 z-[2] flex max-h-[calc(100%-1.5rem)] w-[calc(100%-4.75rem)] sm:w-[360px] flex-col rounded-xl bg-white shadow-theme-lg">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 font-semibold text-gray-800">
              <i
                className="fa-solid fa-location-dot text-error-500"
                aria-hidden="true"
              />
              Peta Lokasi Defect
            </h1>

            <p className="text-sm text-gray-500">
              {loading
                ? "Memuat data..."
                : `${validCoordinateCount} data · ${uniqueLocationCount} titik unik`}
            </p>
          </div>

          <button
            type="button"
            className={btnIcon}
            aria-expanded={panelOpen}
            aria-controls="map-filter-panel"
            aria-label={panelOpen ? "Sembunyikan filter" : "Tampilkan filter"}
            onClick={() => setPanelOpen((open) => !open)}
          >
            <i
              className={`fa-solid ${
                panelOpen ? "fa-chevron-up" : "fa-sliders"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          id="map-filter-panel"
          className={`min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-gray-200 p-4 ${
            panelOpen ? "" : "hidden"
          }`}
        >
          {error && (
            <div className={alertError} role="alert">
              {error}
            </div>
          )}

          {/* Filter ruas */}
          <div>
            <label htmlFor="filterRuas" className={labelClass}>
              Ruas
            </label>

            <select
              id="filterRuas"
              className={input}
              value={selectedRuas}
              onChange={(event) => handleRuasChange(event.target.value)}
              disabled={loading || !!error}
            >
              <option value="">Semua ruas</option>

              {ruasOptions.map((ruas) => (
                <option key={ruas} value={ruas}>
                  {ruas}
                </option>
              ))}
            </select>
          </div>

          {/* Filter kegiatan */}
          {selectedRuas && (
            <div>
              <label htmlFor="filterActivity" className={labelClass}>
                Kegiatan
              </label>

              <select
                id="filterActivity"
                className={input}
                value={selectedActivity}
                onChange={(event) => handleActivityChange(event.target.value)}
                disabled={loading || !!error}
              >
                <option value="">Semua kegiatan</option>

                {activities.map((activity) => (
                  <option key={activity} value={activity}>
                    {activity}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Daftar lokasi */}
          {selectedRuas && selectedActivity && (
            <div>
              <p className={labelClass}>Lokasi ({locationOptions.length})</p>

              {locationOptions.length > 0 ? (
                <div className="max-h-56 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
                    onClick={() => setSelectedLocation("")}
                  >
                    <i
                      className="fa-solid fa-location-dot text-gray-400"
                      aria-hidden="true"
                    />
                    All Location
                  </button>

                  {locationOptions.map((location) => (
                    <button
                      key={location}
                      type="button"
                      className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors ${
                        selectedLocation === location
                          ? "bg-brand-500 text-white"
                          : "text-gray-700 hover:bg-gray-50"
                      }`}
                      onClick={() =>
                        setSelectedLocation((current) =>
                          current === location ? "" : location,
                        )
                      }
                      title="Klik untuk memusatkan peta ke lokasi ini"
                    >
                      <i
                        className={`fa-solid fa-location-dot ${
                          selectedLocation === location
                            ? "text-white"
                            : "text-gray-400"
                        }`}
                        aria-hidden="true"
                      />

                      <span className="min-w-0 wrap-anywhere">
                        {locationSetting(location)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Tidak ada nama lokasi pada data ini.
                </p>
              )}
            </div>
          )}

          {/* Tombol reset */}
          <button
            type="button"
            className={`${btnOutline} w-full`}
            onClick={resetFilters}
          >
            <i className="fa-solid fa-arrow-rotate-left" aria-hidden="true" />
            Reset Filter
          </button>

          {!loading && !error && validCoordinateCount === 0 && (
            <p className="text-sm text-gray-500">
              Tidak ada data dengan koordinat valid pada pilihan ini.
            </p>
          )}
        </div>
      </div>

      {/* Modal pilihan beberapa defect pada koordinat sama */}
      {selectedDefectGroup.length > 0 && (
        <Modal
          labelledBy="defectGroupTitle"
          onBackdropClick={closeDefectGroup}
          onEscape={closeDefectGroup}
        >
          <ModalHeader
            id="defectGroupTitle"
            title="Pilih Data Defect"
            subtitle={`${selectedDefectGroup.length} data pada koordinat sama`}
            onClose={closeDefectGroup}
          />

          <ModalBody>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {selectedDefectGroup.map((defect, index) => (
                <button
                  key={
                    defect.data_id ??
                    defect.id ??
                    `${index}-${defect.created_at ?? ""}`
                  }
                  type="button"
                  className="block w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none"
                  onClick={() => {
                    setSelectedDefectGroup([]);
                    setSelectedDefect(defect);
                  }}
                >
                  <div className="font-medium text-gray-800">
                    {defect.lokasi || "Lokasi tidak tersedia"}
                  </div>

                  <div className="text-sm text-gray-500">
                    {defect.ruas || "Ruas tidak tersedia"}
                    {" · "}
                    {defect.kegiatan || "Kegiatan tidak tersedia"}
                  </div>
                </button>
              ))}
            </div>
          </ModalBody>

          <ModalFooter>
            <button
              type="button"
              className={btnOutline}
              onClick={closeDefectGroup}
            >
              Tutup
            </button>
          </ModalFooter>
        </Modal>
      )}

      {/* Modal dokumentasi defect */}
      <DefectPhotosModal
        defect={selectedDefect}
        onClose={() => setSelectedDefect(null)}
      />
    </div>
  );
}

export default Defects;
