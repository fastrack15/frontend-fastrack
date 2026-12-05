import { useMemo } from "react";
import StatCard from "./StatCard";

// Tanggal lokal YYYY-MM-DD (sama dengan filter Schedule di DefectsCard).
function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Performance = (1 - (data Open/On Process yang melewati target) / total defect) x 100
//
// - Total defect: data berstatus Open, On Process, atau Close
//   (sama dengan kartu "Total Defect").
// - Melewati target: status Open atau On Process dan hari ini > target.
//   Data tanpa target tidak dihitung terlambat.
function calculatePerformance(rows) {
  const todayKey = toDateKey(new Date());
  let total = 0;
  let overdue = 0;

  rows.forEach((row) => {
    const status = String(row.status ?? "")
      .trim()
      .toLowerCase();
    const isActive = status === "open" || status === "on process";

    if (!isActive && status !== "close") return;

    total += 1;

    const targetKey = row.target ? String(row.target).slice(0, 10) : "";

    if (isActive && targetKey !== "" && todayKey > targetKey) {
      overdue += 1;
    }
  });

  return {
    total,
    overdue,
    performance: total === 0 ? null : (1 - overdue / total) * 100,
  };
}

function DefectPerformanceChart({ rows = [], loading = false }) {
  const { performance } = useMemo(() => calculatePerformance(rows), [rows]);
  const percentage = performance === null ? "0.00" : performance.toFixed(2);
  // Di bawah 50% gunakan warna C4; 50% ke atas gunakan warna C2.
  const color = performance === null || performance < 50 ? "c4" : "c2";

  return (
    <StatCard
      title="Performance"
      icon="gauge"
      percentage={percentage}
      color={color}
      loading={loading}
      hideValue
      coloredBackground
    />
  );
}

export default DefectPerformanceChart;
