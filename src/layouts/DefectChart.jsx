import { useMemo, useState } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  Title,
} from "chart.js";
import { Bar } from "react-chartjs-2";
ChartJS.defaults.font.family = '"Barlow", sans-serif';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Title);

const COLORS = [
  "#2f3585",
  "#2f6fe6",
  "#a8d9f5",
  "#e3a83f",
  "#7b3fd9",
  "#78869b",
  "#4c9eb2",
  "#d65387",
  "#55a66a",
  "#e88a3d",
  "#62c3a2",
  "#6610d8",
  "#c64c55",
  "#8b78bd",
  "#d18b36",
  "#cbd1dc", // Warna khusus kategori Lainnya
];

const toTitleCase = (text) =>
  text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));

function normalizeCategory(value) {
  const raw = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return raw === "" || raw === "-" ? "tidak diketahui" : raw.toLowerCase();
}

// Hitung kedua kelompok dalam satu kali iterasi. Hasilnya disimpan oleh useMemo,
// sehingga toggle hanya memilih hasil yang sudah tersedia, bukan memproses rows lagi.
function groupRowsByFields(rows, fields, maxSlices) {
  const counters = Object.fromEntries(
    fields.map((field) => [field, new Map()]),
  );

  for (const row of rows) {
    for (const field of fields) {
      const key = normalizeCategory(row?.[field]);
      const map = counters[field];
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  }

  return Object.fromEntries(
    fields.map((field) => {
      const sorted = [...counters[field].entries()].sort((a, b) => b[1] - a[1]);
      const top = sorted.slice(0, maxSlices);
      const otherTotal = sorted
        .slice(maxSlices)
        .reduce((sum, [, count]) => sum + count, 0);
      const entries = top.map(([key, count]) => [toTitleCase(key), count]);
      entries.push(["Lainnya", otherTotal]);
      return [field, entries];
    }),
  );
}

const formatPercent = (value, total) =>
  `${((value / total) * 100).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;

function DefectChart({
  rows = [],
  field = "temuan",
  title = "Jenis Defect",
  maxSlices = 15,
  loading = false,
}) {
  const [chartMode, setChartMode] = useState("defect");

  // Mode Objek mengelompokkan data menggunakan jenis_bangunan.
  // Sumber rows tetap mengikuti seluruh filter yang diterapkan pada dashboard.
  const activeField = chartMode === "objek" ? "jenis_bangunan" : field;
  const activeTitle = chartMode === "objek" ? "Jenis Objek" : title;
  const itemLabel = chartMode === "objek" ? "objek" : "defect";

  const entriesByField = useMemo(
    () => groupRowsByFields(rows, [field, "jenis_bangunan"], maxSlices),
    [rows, field, maxSlices],
  );
  const entries = entriesByField[activeField] ?? [];

  const total = useMemo(
    () => entries.reduce((sum, [, count]) => sum + count, 0),
    [entries],
  );

  const data = useMemo(
    () => ({
      labels: [chartMode === "objek" ? "Komposisi objek" : "Komposisi defect"],
      datasets: entries.map(([label, count], index) => {
        const isFirst = index === 0;
        const isLast = index === entries.length - 1;

        return {
          label,
          data: [total ? (count / total) * 100 : 0],
          rawCount: count,
          backgroundColor: COLORS[index % COLORS.length],
          borderColor: "#ffffff",
          borderWidth: 0,
          borderSkipped: false,

          borderRadius: {
            topLeft: isFirst ? 7 : 0,
            bottomLeft: isFirst ? 7 : 0,
            topRight: isLast ? 7 : 0,
            bottomRight: isLast ? 7 : 0,
          },

          barThickness: 40,
          maxBarThickness: 40,
        };
      }),
    }),
    [entries, total, chartMode],
  );

  const options = useMemo(
    () => ({
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 180 },
      layout: { padding: { top: 2, bottom: 2, left: 0, right: 0 } },
      scales: {
        x: {
          stacked: true,
          display: false,
          min: 0,
          max: 100,
          grid: { display: false },
          border: { display: false },
        },
        y: {
          stacked: true,
          display: false,
          grid: { display: false },
          border: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
        title: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              const value = context.parsed.x ?? 0;
              return ` ${context.dataset.label}: ${(context.dataset.rawCount ?? 0).toLocaleString("id-ID")} ${itemLabel} (${value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)`;
            },
          },
        },
        datalabels: {
          display: false,
        },
      },
    }),
    [total, itemLabel],
  );

  return (
    <div className="h-full min-w-0 rounded-2xl border border-gray-200 bg-white shadow-theme-xs">
      <div className="flex h-full min-w-0 flex-col p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold text-gray-800">
            {activeTitle}
          </h2>

          <div
            className="inline-flex shrink-0 rounded-lg bg-gray-100 p-1"
            role="group"
            aria-label="Pilih jenis grafik"
          >
            <button
              type="button"
              onClick={() => setChartMode("defect")}
              aria-pressed={chartMode === "defect"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                chartMode === "defect"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Defect
            </button>
            <button
              type="button"
              onClick={() => setChartMode("objek")}
              aria-pressed={chartMode === "objek"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                chartMode === "objek"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Objek
            </button>
          </div>
        </div>

        {loading ? (
          <p className="my-auto w-full py-8 text-center text-sm text-gray-500">
            Memuat grafik...
          </p>
        ) : total === 0 ? (
          <p className="my-auto w-full py-8 text-center text-sm text-gray-500">
            Belum ada data.
          </p>
        ) : (
          <>
            <div className="relative h-14 w-full min-w-0 sm:h-16">
              <Bar data={data} options={options} />
            </div>

            <ul className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-2">
              {entries.map(([label, count], index) => (
                <li key={label} className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span
                    className="min-w-0 flex-1 truncate text-xs text-gray-700"
                    title={label}
                  >
                    {label}
                  </span>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-gray-600">
                    {formatPercent(count, total)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

export default DefectChart;
