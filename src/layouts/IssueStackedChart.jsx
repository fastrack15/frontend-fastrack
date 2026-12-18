import { useMemo, useState } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.defaults.font.family = '"Barlow", sans-serif';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const FIELDS = {
  kriteria: [
    "Lahan",
    "Desain",
    "Metode",
    "Sumber Daya",
    "Perizinan",
    "Pendanaan",
    "Utilitas",
    "Sosial",
    "Lingkungan",
    "Kontraktual",
    "K3",
  ],
  kategori: ["Low", "Medium", "High", "Critical"],
};

// Warna mengikuti background badge pada tabel Issue.jsx.
const COLORS = {
  kriteria: {
    Lahan: "#dcfce7",
    Desain: "#dbeafe",
    Metode: "#f3e8ff",
    "Sumber Daya": "#ffedd5",
    Perizinan: "#fef9c3",
    Pendanaan: "#d1fae5",
    Utilitas: "#cffafe",
    Sosial: "#fce7f3",
    Lingkungan: "#ecfccb",
    Kontraktual: "#e0e7ff",
    K3: "#fee2e2",
  },
  kategori: {
    Low: "#dcfce7",
    Medium: "#fef9c3",
    High: "#fee2e2",
    Critical: "#dc2626",
  },
};

const formatPercent = (value, total) =>
  `${((total ? value / total : 0) * 100).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;

function IssueStackedChart({ rows = [], loading = false }) {
  const [mode, setMode] = useState("kriteria");
  const labels = FIELDS[mode];

  const counts = useMemo(() => {
    const result = Object.fromEntries(labels.map((label) => [label, 0]));

    rows.forEach((row) => {
      const value = String(row?.[mode] ?? "").trim();
      if (Object.prototype.hasOwnProperty.call(result, value)) {
        result[value] += 1;
      }
    });

    return result;
  }, [rows, labels, mode]);

  const entries = useMemo(
    () =>
      labels
        .map((label) => [label, counts[label]])
        .filter(([, count]) => count > 0),
    [labels, counts],
  );

  const total = useMemo(
    () => entries.reduce((sum, [, count]) => sum + count, 0),
    [entries],
  );

  const data = useMemo(
    () => ({
      labels: ["Issue Chart"],
      datasets: entries.map(([label, count], index) => {
        const isFirst = index === 0;
        const isLast = index === entries.length - 1;

        return {
          label,
          data: [total ? (count / total) * 100 : 0],
          rawCount: count,
          backgroundColor: COLORS[mode][label],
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
    [entries, total, mode],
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
              const count = context.dataset.rawCount ?? 0;
              return ` ${context.dataset.label}: ${count.toLocaleString("id-ID")}`;
            },
          },
        },
        datalabels: { display: false },
      },
    }),
    [],
  );

  return (
    <div className="h-full min-w-0 rounded-2xl border border-gray-200 bg-white shadow-theme-xs">
      <div className="flex h-full min-w-0 flex-col p-3 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold text-gray-800">
            Issue Chart
          </h2>

          <div
            className="inline-flex shrink-0 rounded-lg bg-gray-100 p-1"
            role="group"
            aria-label="Pilih pengelompokan grafik"
          >
            <button
              type="button"
              onClick={() => setMode("kriteria")}
              aria-pressed={mode === "kriteria"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "kriteria"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Kriteria
            </button>
            <button
              type="button"
              onClick={() => setMode("kategori")}
              aria-pressed={mode === "kategori"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "kategori"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Kategori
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
          </>
        )}
      </div>
    </div>
  );
}

export default IssueStackedChart;
