import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Swal from "sweetalert2";
import ExcelJS from "exceljs";
import { getStoredUser } from "../services/authServices";
import {
  createIssue,
  deleteIssue,
  getIssueHistory,
  getIssues,
  getRuases,
  getContracts,
  updateIssue,
} from "../services/issueServices";
import { btnPrimary, btnSuccess, input } from "../components/ui/styles";
import IssueStackedChart from "../layouts/IssueStackedChart";
import StatCard from "../layouts/StatCard";

const CRITERIA = [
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
];
const CATEGORIES = ["Low", "Medium", "High", "Critical"];
const STATUSES = ["Open", "On Process", "Close"];
const FIELDS = [
  ["ruas_id", "Ruas"],
  ["kontrak_id", "Seksi/Kontrak"],
  ["lokasi_sta", "Lokasi/STA"],
  ["kriteria", "Kriteria"],
  ["kategori", "Kategori"],
  ["isu_permasalahan", "Isu/Permasalahan"],
  ["rencana_tindaklanjut", "Rencana Tindaklanjut"],
  ["dukungan_yang_diperlukan", "Dukungan yang diperlukan"],
  ["pic", "PIC"],
  ["output", "Output"],
  ["tanggal_isu", "Tanggal Isu"],
  ["target_selesai", "Target Selesai"],
  ["status", "Status"],
];
const EMPTY = Object.fromEntries(
  FIELDS.map(([key]) => [key, key === "status" ? "Open" : ""]),
);
const fieldInput =
  "min-w-36 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

const cellClass =
  "border-b border-r border-gray-200 px-2.5 py-2 align-top text-xs text-gray-700";

const badgeClass = (value) => {
  const colors = {
    Low: "bg-green-100 text-green-700",
    Medium: "bg-yellow-100 text-yellow-800",
    High: "bg-red-100 text-red-700",
    Critical: "bg-red-600 text-white",
    Open: "bg-blue-100 text-blue-700",
    "On Process": "bg-yellow-100 text-yellow-800",
    Close: "bg-green-100 text-green-700",
  };
  return `inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${colors[value] ?? "bg-gray-100 text-gray-600"}`;
};

const criteriaBadgeClass = (value) => {
  const colors = {
    Lahan: "bg-green-100 text-green-800 border-green-200",
    Desain: "bg-blue-100 text-blue-800 border-blue-200",
    Metode: "bg-purple-100 text-purple-800 border-purple-200",
    "Sumber Daya": "bg-orange-100 text-orange-800 border-orange-200",
    Perizinan: "bg-yellow-100 text-yellow-800 border-yellow-200",
    Pendanaan: "bg-emerald-100 text-emerald-800 border-emerald-200",
    Utilitas: "bg-cyan-100 text-cyan-800 border-cyan-200",
    Sosial: "bg-pink-100 text-pink-800 border-pink-200",
    Lingkungan: "bg-lime-100 text-lime-800 border-lime-200",
    Kontraktual: "bg-indigo-100 text-indigo-800 border-indigo-200",
    K3: "bg-red-100 text-red-800 border-red-200",
  };

  return `inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
    colors[value] ?? "bg-gray-100 text-gray-700 border-gray-200"
  }`;
};

const dateValue = (value) => (value ? String(value).slice(0, 10) : "");

const displayDate = (value) =>
  value
    ? new Date(`${dateValue(value)}T00:00:00`).toLocaleDateString("id-ID")
    : "-";

const displayDateTime = (value) =>
  value ? new Date(value).toLocaleString("id-ID") : "-";

// Menghitung sisa hari berdasarkan tanggal lokal, tanpa memperhitungkan jam.
const getTargetDeadlineBadge = (targetDate) => {
  const normalizedDate = dateValue(targetDate);
  if (!normalizedDate) return null;

  const [year, month, day] = normalizedDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const targetDay = Date.UTC(year, month - 1, day);
  const today = new Date();
  const todayDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const remainingDays = Math.round((targetDay - todayDay) / 86400000);

  if (remainingDays <= 3) {
    return {
      className: "bg-red-100 text-red-700 ring-1 ring-inset ring-red-200",
      title:
        remainingDays < 0
          ? `Terlambat ${Math.abs(remainingDays)} hari`
          : `Sisa ${remainingDays} hari menuju target`,
    };
  }

  if (remainingDays <= 7) {
    return {
      className:
        "bg-yellow-100 text-yellow-800 ring-1 ring-inset ring-yellow-200",
      title: `Sisa ${remainingDays} hari menuju target`,
    };
  }

  return null;
};

const errorText = (error) =>
  error?.response?.data?.message || error?.message || "Terjadi kesalahan.";

function Issue() {
  const user = getStoredUser();
  const isGuest =
    String(user?.username ?? "")
      .trim()
      .toLowerCase() === "guest";
  const isSuperadmin = String(user?.role).toLowerCase() === "superadmin";
  const [rows, setRows] = useState([]);
  const [ruases, setRuases] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [masterLoading, setMasterLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedKey, setSelectedKey] = useState(null);
  const [editingKey, setEditingKey] = useState(null);
  const [draft, setDraft] = useState(null);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    ruas: "",
    seksi_kontrak: "",
    kriteria: "",
    kategori: "",
    status: "",
  });
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const tableContainerRef = useRef(null);
  const draftRowRef = useRef(null);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await getIssues());
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal memuat Issue",
        text: errorText(error),
      });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadRows();
    getRuases()
      .then(setRuases)
      .catch((error) =>
        Swal.fire({
          icon: "error",
          title: "Gagal memuat Ruas",
          text: errorText(error),
        }),
      );
  }, [loadRows]);

  const loadContracts = useCallback(async (ruasId) => {
    if (!ruasId) {
      setContracts([]);
      return;
    }

    setMasterLoading(true);
    try {
      setContracts(await getContracts(ruasId));
    } catch (error) {
      setContracts([]);
      Swal.fire({
        icon: "error",
        title: "Gagal memuat Kontrak",
        text: errorText(error),
      });
    } finally {
      setMasterLoading(false);
    }
  }, []);

  const filterOptions = useMemo(() => {
    const uniqueValues = (key) =>
      [...new Set(rows.map((row) => row[key]).filter(Boolean))]
        .map(String)
        .sort((a, b) => a.localeCompare(b, "id"));
    return {
      ruas: uniqueValues("ruas"),
      seksi_kontrak: uniqueValues("seksi_kontrak"),
      kriteria: CRITERIA,
      kategori: CATEGORIES,
      status: STATUSES,
    };
  }, [rows]);

  const filteredRows = useMemo(
    () =>
      rows
        .filter((row) => {
          const matchesSearch = [
            ...FIELDS.map(([key]) => row[key]),
            row.ruas,
            row.seksi_kontrak,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase());

          const matchesFilters = Object.entries(filters).every(
            ([key, value]) => !value || String(row[key] ?? "") === value,
          );

          return matchesSearch && matchesFilters;
        })
        .sort((a, b) => {
          const statusOrder = {
            Open: 0,
            "On Process": 1,
            Close: 2,
          };

          const statusA = statusOrder[a.status] ?? 99;
          const statusB = statusOrder[b.status] ?? 99;

          // Prioritaskan status Open, On Process, kemudian Close.
          if (statusA !== statusB) {
            return statusA - statusB;
          }

          // Jika status sama, tanggal Issue terbaru berada di atas.
          return String(b.tanggal_isu ?? "").localeCompare(
            String(a.tanggal_isu ?? ""),
          );
        }),
    [rows, search, filters],
  );

  const updateFilter = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value }));

  // Ringkasan status mengikuti hasil filter Issue yang sedang aktif.
  const statusCounts = useMemo(
    () =>
      filteredRows.reduce(
        (counts, row) => {
          const status = String(row.status ?? "").trim();
          if (Object.prototype.hasOwnProperty.call(counts, status)) {
            counts[status] += 1;
          }
          return counts;
        },
        { Open: 0, "On Process": 0, Close: 0 },
      ),
    [filteredRows],
  );

  const totalStatusCount = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  const getStatusPercentage = (status) =>
    totalStatusCount
      ? ((statusCounts[status] / totalStatusCount) * 100).toFixed(2)
      : "0.00";

  const canEdit = (row) =>
    !isGuest &&
    (isSuperadmin || String(row.created_by_id) === String(user?.id));

  const updateDraft = (key, value) => {
    setDraft((current) => ({
      ...current,
      [key]: value,
      ...(key === "ruas_id" ? { kontrak_id: "" } : {}),
    }));

    if (key === "ruas_id") {
      loadContracts(value);
    }
  };

  const startAdd = () => {
    setAdding(true);
    setEditingKey(null);
    setSelectedKey(null);
    setDraft({ ...EMPTY });
  };

  useEffect(() => {
    if (!adding) return;

    requestAnimationFrame(() => {
      const container = tableContainerRef.current;
      const draftRow = draftRowRef.current;

      if (!container || !draftRow) return;

      container.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      const firstInput = draftRow.querySelector("select, input, textarea");

      firstInput?.focus({ preventScroll: true });
    });
  }, [adding]);

  const cancelEdit = () => {
    setAdding(false);
    setEditingKey(null);
    setDraft(null);
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      if (adding) await createIssue(draft);
      else await updateIssue(editingKey, draft);
      cancelEdit();
      setSelectedKey(null);
      await loadRows();
      Swal.fire({
        icon: "success",
        title: "Issue berhasil disimpan",
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menyimpan Issue",
        text: errorText(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (row) => {
    setAdding(false);
    setEditingKey(row.issue_key);
    setSelectedKey(row.issue_key);
    loadContracts(row.ruas_id);
    setDraft(
      Object.fromEntries(
        FIELDS.map(([key]) => [
          key,
          key.startsWith("tanggal") || key === "target_selesai"
            ? dateValue(row[key])
            : (row[key] ?? ""),
        ]),
      ),
    );
  };

  const openHistory = async (row) => {
    setHistory({ row, items: [] });
    setHistoryLoading(true);
    try {
      setHistory({ row, items: await getIssueHistory(row.issue_key) });
    } catch (error) {
      setHistory(null);
      Swal.fire({
        icon: "error",
        title: "Gagal memuat riwayat",
        text: errorText(error),
      });
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Hapus Issue?",
      text: "Seluruh versi dan riwayat Issue ini akan dihapus permanen.",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#d92d20",
    });
    if (!result.isConfirmed) return;
    try {
      await deleteIssue(row.issue_key);
      setSelectedKey(null);
      await loadRows();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menghapus Issue",
        text: errorText(error),
      });
    }
  };

  const exportToExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Pengendalian Isu", {
        views: [{ state: "frozen", ySplit: 1 }],
      });

      const exportColumns = [
        { header: "No", key: "no", width: 7 },
        ...FIELDS.map(([key, label]) => ({
          header: label,
          key,
          width:
            key === "ruas_id" || key === "kontrak_id" || key === "lokasi_sta"
              ? 20
              : key === "kriteria" || key === "kategori"
                ? 16
                : key === "status"
                  ? 14
                  : [
                        "isu_permasalahan",
                        "rencana_tindaklanjut",
                        "dukungan_yang_diperlukan",
                        "output",
                      ].includes(key)
                    ? 34
                    : 18,
        })),
      ];
      worksheet.columns = exportColumns;

      filteredRows.forEach((row, index) => {
        const record = { no: index + 1 };
        FIELDS.forEach(([key]) => {
          if (key === "ruas_id") record[key] = row.ruas || "";
          else if (key === "kontrak_id") record[key] = row.seksi_kontrak || "";
          else if (key === "tanggal_isu" || key === "target_selesai")
            record[key] = dateValue(row[key]) || "";
          else record[key] = row[key] ?? "";
        });
        worksheet.addRow(record);
      });

      const header = worksheet.getRow(1);
      header.font = { bold: true, color: { argb: "FFFFFFFF" } };
      header.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF334155" },
      };
      header.alignment = { vertical: "middle", horizontal: "center" };
      header.height = 24;

      worksheet.eachRow((row, rowNumber) => {
        row.alignment = {
          vertical: "top",
          wrapText: true,
          ...(rowNumber === 1 ? { horizontal: "center" } : {}),
        };
        if (rowNumber > 1) {
          ["tanggal_isu", "target_selesai"].forEach((key) => {
            const columnIndex =
              exportColumns.findIndex((col) => col.key === key) + 1;
            row.getCell(columnIndex).numFmt = "dd/mm/yyyy";
          });
        }
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Pengendalian_Isu_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal export Excel",
        text: errorText(error),
      });
    }
  };

  const renderEditor = (key, value) => {
    if (key === "ruas_id") {
      return (
        <select
          className={fieldInput}
          value={value ?? ""}
          onChange={(e) => updateDraft(key, e.target.value)}
        >
          <option value="">Pilih Ruas...</option>
          {ruases.map((item) => (
            <option key={item.id} value={item.id}>
              {item.inisial}
            </option>
          ))}
        </select>
      );
    }

    if (key === "kontrak_id") {
      return (
        <select
          className={fieldInput}
          value={value ?? ""}
          disabled={!draft?.ruas_id || masterLoading}
          onChange={(e) => updateDraft(key, e.target.value)}
        >
          <option value="">
            {masterLoading ? "Memuat Kontrak..." : "Pilih Seksi/Kontrak..."}
          </option>
          {contracts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nama}
            </option>
          ))}
        </select>
      );
    }

    if (key === "kriteria" || key === "kategori" || key === "status") {
      const options =
        key === "kriteria"
          ? CRITERIA
          : key === "kategori"
            ? CATEGORIES
            : STATUSES;
      return (
        <select
          className={fieldInput}
          value={value ?? ""}
          onChange={(e) => updateDraft(key, e.target.value)}
        >
          <option value="">Pilih...</option>
          {options.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      );
    }
    if (key === "tanggal_isu" || key === "target_selesai") {
      return (
        <input
          type="date"
          className={fieldInput}
          value={value ?? ""}
          onChange={(e) => updateDraft(key, e.target.value)}
        />
      );
    }
    if (
      [
        "isu_permasalahan",
        "rencana_tindaklanjut",
        "dukungan_yang_diperlukan",
        "output",
      ].includes(key)
    ) {
      return (
        <textarea
          rows={2}
          className={`${
            key === "output"
              ? `${fieldInput} w-full min-w-[180px] max-w-[260px]`
              : `${fieldInput} box-border w-full min-w-[180px] max-w-[260px] whitespace-pre-wrap`
          }`}
          value={value ?? ""}
          onChange={(e) => updateDraft(key, e.target.value)}
        />
      );
    }
    return (
      <input
        className={fieldInput}
        value={value ?? ""}
        onChange={(e) => updateDraft(key, e.target.value)}
      />
    );
  };

  const renderRow = (row, index, isDraft = false) => {
    const isEditing = isDraft || editingKey === row.issue_key;
    const values = isEditing ? draft : row;

    const isClosed =
      String(row.status ?? "")
        .trim()
        .toLowerCase() === "close";

    const targetBadge =
      !isDraft && !isClosed ? getTargetDeadlineBadge(row.target_selesai) : null;

    return (
      <tr
        key={isDraft ? "new-row" : row.issue_key}
        ref={isDraft ? draftRowRef : null}
        className={`${selectedKey === row.issue_key ? "bg-brand-50" : "bg-white"} hover:bg-gray-50`}
      >
        <td
          className={`${cellClass} sticky left-0 z-10
    w-10 min-w-10 max-w-10
    bg-inherit px-1 text-center align-middle`}
        >
          <div className="flex min-h-8 w-full items-center justify-center">
            {isDraft ? (
              "＋"
            ) : targetBadge ? (
              <span
                title={targetBadge.title}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full p-0 text-[10px] font-semibold ${targetBadge.className}`}
              >
                {index + 1}
              </span>
            ) : (
              <span className="text-xs">{index + 1}</span>
            )}
          </div>
        </td>
        {FIELDS.map(([key]) => {
          const isLongText = [
            "isu_permasalahan",
            "rencana_tindaklanjut",
            "dukungan_yang_diperlukan",
          ].includes(key);
          return (
            <td
              key={key}
              className={`${cellClass} ${
                isLongText
                  ? "w-[280px] min-w-[280px] max-w-[280px] whitespace-normal break-words"
                  : ""
              }`}
            >
              {isEditing ? (
                renderEditor(key, values?.[key])
              ) : key === "kriteria" ? (
                row[key] ? (
                  <span className={criteriaBadgeClass(row[key])}>
                    {row[key]}
                  </span>
                ) : (
                  "-"
                )
              ) : key === "kategori" || key === "status" ? (
                row[key] ? (
                  <span className={badgeClass(row[key])}>{row[key]}</span>
                ) : (
                  "-"
                )
              ) : key === "ruas_id" ? (
                row.ruas || "-"
              ) : key === "kontrak_id" ? (
                row.seksi_kontrak || "-"
              ) : key === "tanggal_isu" || key === "target_selesai" ? (
                displayDate(row[key])
              ) : (
                <span
                  className={`block whitespace-pre-wrap break-words ${
                    isLongText ? "w-full min-w-0" : "min-w-28"
                  }`}
                >
                  {row[key] || "-"}
                </span>
              )}
            </td>
          );
        })}
        <td className={`${cellClass} sticky right-0 z-10 bg-inherit`}>
          {isEditing ? (
            <div className="flex min-w-32 gap-1">
              <button
                className="rounded-md bg-green-600 px-2 py-1 text-white disabled:opacity-50"
                disabled={saving}
                onClick={saveDraft}
              >
                Simpan
              </button>
              <button
                className="rounded-md border border-gray-300 px-2 py-1"
                disabled={saving}
                onClick={cancelEdit}
              >
                Batal
              </button>
            </div>
          ) : (
            <div className="flex min-w-28 gap-1">
              <button
                title="Riwayat"
                className="rounded-md border border-gray-200 px-2 py-1 text-gray-600 hover:bg-gray-100"
                onClick={() => openHistory(row)}
              >
                <i className="fa-solid fa-clock-rotate-left" />
              </button>
              {canEdit(row) && (
                <button
                  title="Edit"
                  className="rounded-md border border-gray-200 px-2 py-1 text-brand-600 hover:bg-brand-50"
                  onClick={() => startEdit(row)}
                >
                  <i className="fa-solid fa-pen" />
                </button>
              )}
              {isSuperadmin && (
                <button
                  title="Hapus"
                  className="rounded-md border border-gray-200 px-2 py-1 text-red-600 hover:bg-red-50"
                  onClick={() => handleDelete(row)}
                >
                  <i className="fa-solid fa-trash" />
                </button>
              )}
            </div>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-3">
          <StatCard
            title="Open"
            value={statusCounts.Open}
            percentage={getStatusPercentage("Open")}
            loading={loading}
            color="c4"
            icon="circle-xmark"
          />
          <StatCard
            title="On Process"
            value={statusCounts["On Process"]}
            percentage={getStatusPercentage("On Process")}
            loading={loading}
            color="c3"
            icon="arrows-rotate"
          />
          <StatCard
            title="Close"
            value={statusCounts.Close}
            percentage={getStatusPercentage("Close")}
            loading={loading}
            color="c2"
            icon="circle-check"
          />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <IssueStackedChart rows={filteredRows} loading={loading} />
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-theme-xs">
        <div className="mb-3 flex w-full flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* SEARCH DAN FILTER */}
          <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:flex-1 xl:flex-nowrap">
            {/* Search */}
            <div className="relative col-span-2 min-w-0 sm:col-span-1 xl:w-[200px] xl:shrink-0">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className={`${input} h-9 w-full pl-9`}
                placeholder="Cari Issue..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {[
              ["ruas", "Semua Ruas", "xl:w-[115px]"],
              ["seksi_kontrak", "Semua Seksi/Kontrak", "xl:w-[145px]"],
              ["kriteria", "Semua Kriteria", "xl:w-[115px]"],
              ["kategori", "Semua Kategori", "xl:w-[115px]"],
              ["status", "Semua Status", "xl:w-[115px]"],
            ].map(([key, label, width]) => (
              <select
                key={key}
                className={`${fieldInput} h-9 w-full min-w-0 xl:shrink-0 ${width}`}
                value={filters[key]}
                onChange={(e) => updateFilter(key, e.target.value)}
                aria-label={label}
              >
                <option value="">{label}</option>
                {filterOptions[key].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ))}
          </div>

          {/* TOMBOL */}
          <div className="flex w-full shrink-0 items-center gap-2 sm:justify-end xl:w-auto">
            <button
              type="button"
              onClick={exportToExcel}
              disabled={loading || filteredRows.length === 0}
              className={`${btnSuccess} h-9 flex-1 justify-center whitespace-nowrap px-3 sm:flex-none`}
            >
              <i className="fa-solid fa-file-excel" />
              <span>Export Excel</span>
            </button>

            {!isGuest && !adding && editingKey === null && (
              <button
                className={`${btnPrimary} h-9 flex-1 justify-center whitespace-nowrap px-3 sm:flex-none`}
                onClick={startAdd}
              >
                <i className="fa-solid fa-plus" />
                <span>Tambah Issue</span>
              </button>
            )}
          </div>
        </div>

        <div
          ref={tableContainerRef}
          className="w-full min-w-0 max-h-[70vh] overflow-auto rounded-lg border border-gray-200"
        >
          <table className="w-full min-w-[1900px] border-collapse">
            <thead className="sticky top-0 z-20 bg-gray-100">
              <tr>
                <th className="sticky left-0 z-30 w-9 min-w-9 border-b border-r border-gray-200 bg-gray-100 px-1 py-3 text-center text-xs font-semibold">
                  No
                </th>
                {FIELDS.map(([, label]) => (
                  <th
                    key={label}
                    className={`border-b border-r border-gray-200 px-3 py-3 text-center text-xs font-semibold text-gray-700 ${
                      ["Ruas", "Seksi/Kontrak", "Lokasi/STA"].includes(label)
                        ? "w-[125px] min-w-[125px]"
                        : ["Kriteria", "Kategori"].includes(label)
                          ? "w-[105px] min-w-[105px]"
                          : label === "Status"
                            ? "w-[95px] min-w-[95px]"
                            : ""
                    }`}
                  >
                    {label}
                  </th>
                ))}
                <th className="sticky right-0 z-30 border-b border-gray-200 bg-gray-100 px-3 py-3 text-center text-xs font-semibold">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {adding && renderRow({}, 0, true)}
              {!loading &&
                filteredRows.map((row, index) =>
                  renderRow(row, index + (adding ? 1 : 0)),
                )}
              {!loading && !adding && filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={FIELDS.length + 2}
                    className="px-4 py-12 text-center text-sm text-gray-500"
                  >
                    Belum ada data Issue.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td
                    colSpan={FIELDS.length + 2}
                    className="px-4 py-12 text-center text-sm text-gray-500"
                  >
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {history && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-3 sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistory(null);
          }}
        >
          <section className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-xl">
            <header className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Riwayat Version Issue
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {history.row.ruas || "-"} · {history.row.lokasi_sta || "-"}
                </p>
              </div>
              <button
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                onClick={() => setHistory(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </header>
            <div className="max-h-[72vh] overflow-y-auto p-5">
              {historyLoading ? (
                <p className="text-sm text-gray-500">Memuat riwayat...</p>
              ) : (
                <div className="space-y-5">
                  {history.items.map((item) => (
                    <div
                      key={item.id}
                      className="relative border-l-2 border-brand-200 pb-1 pl-5"
                    >
                      <span className="absolute -left-[7px] top-1 size-3 rounded-full border-2 border-white bg-brand-500" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-gray-800">
                          Version {item.version}
                        </h3>
                        <span className="text-xs text-gray-500">
                          {displayDateTime(item.changed_at)}
                        </span>
                      </div>
                      <p className="mb-2 mt-1 text-xs text-gray-500">
                        {item.version === 1
                          ? "Issue dibuat"
                          : `Diubah oleh ${item.changed_by_username || "Pengguna"}`}
                      </p>
                      {Number(item.version) === 1 ? (
                        <p className="text-sm text-gray-500">
                          Data awal Issue.
                        </p>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-gray-200">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-3 py-2">Kolom</th>
                                <th className="px-3 py-2">Sebelumnya</th>
                                <th className="px-3 py-2">Sesudahnya</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(item.changes || []).map((change, i) => (
                                <tr
                                  key={`${item.id}-${i}`}
                                  className="border-t border-gray-100"
                                >
                                  <td className="px-3 py-2 font-medium">
                                    {change.label}
                                  </td>
                                  <td className="px-3 py-2 text-red-600">
                                    {change.old_value || "-"}
                                  </td>
                                  <td className="px-3 py-2 font-medium text-green-700">
                                    {change.new_value || "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
export default Issue;
