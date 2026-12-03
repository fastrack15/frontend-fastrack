import traseConfig from "../config/traseConfig";

export function addTraseLayers(map) {
  if (!map || !map.isStyleLoaded()) return;

  traseConfig.forEach((trase) => {
    const sourceId = `trase-source-${trase.id}`;
    const layerId = `trase-layer-${trase.id}`;

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: "geojson",
        data: trase.data,
      });
    }

    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        type: "line",
        source: sourceId,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": trase.color || "#2563eb",
          "line-width": trase.width ?? 3,
          "line-opacity": trase.opacity ?? 0.85,
        },
      });
    }
  });
}
