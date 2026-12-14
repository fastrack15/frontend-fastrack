import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  getDeletedDefects,
  permanentlyDeleteDefect,
  restoreDefect,
} from "../../services/adminServices";
import {
  btnDanger,
  btnOutline,
  btnPrimary,
  card,
} from "../../components/ui/styles";
import { fieldClass, getErrorMessage } from "../../utils/adminUtils";

const DEFAULT_PAGE_SIZE = 10;

function Restore() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const loadRows = useCallback(async () => {
    setLoading(true);

    try {
      setRows((await getDeletedDefects()) ?? []);
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal memuat data",
        text: getErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  // Filter data restore.
  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const text = [
          row.data_id,
          row.kegiatan,
          row.ruas,
          row.sta,
          row.lokasi,
          row.deskripsi,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return text.includes(search.toLowerCase());
      }),
    [rows, search],
  );

  // Pagination.
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));

  const currentPage = Math.min(page, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Restore satu data.
  const handleRestore = async (row) => {
    const result = await Swal.fire({
      icon: "question",
      title: "Pulihkan data?",
      text: `Data ${row.data_id} akan dikembalikan ke daftar defect.`,
      showCancelButton: true,
      confirmButtonText: "Ya, pulihkan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#465fff",
    });

    if (!result.isConfirmed) return;

    setBusyId(row.data_id);

    try {
      await restoreDefect(row.data_id);

      setRows((current) =>
        current.filter((item) => item.data_id !== row.data_id),
      );

      await Swal.fire({
        icon: "success",
        title: "Data dipulihkan",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Restore gagal",
        text: getErrorMessage(error),
      });
    } finally {
      setBusyId(null);
    }
  };

  // Hapus permanen satu data.
  const handlePermanentDelete = async (row) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Hapus permanen?",
      html: `
        Data <b>${row.data_id}</b> dan seluruh foto defect,
        progress, perbaikan, serta foto yang menunggu approval
        akan dihapus.
        <br/><br/>
        Tindakan ini tidak dapat dibatalkan.
      `,
      input: "text",
      inputPlaceholder: "Ketik HAPUS untuk konfirmasi",
      showCancelButton: true,
      confirmButtonText: "Hapus permanen",
      cancelButtonText: "Batal",
      confirmButtonColor: "#d92d20",
      preConfirm: (value) =>
        value === "HAPUS" ||
        (Swal.showValidationMessage("Ketik HAPUS untuk melanjutkan."), false),
    });

    if (!result.isConfirmed) return;

    setBusyId(row.data_id);

    try {
      await permanentlyDeleteDefect(row.data_id);

      setRows((current) =>
        current.filter((item) => item.data_id !== row.data_id),
      );

      await Swal.fire({
        icon: "success",
        title: "Data dihapus permanen",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Penghapusan gagal",
        text: getErrorMessage(error),
      });
    } finally {
      setBusyId(null);
    }
  };

  // Hapus semua data dalam daftar Restore.
  const handleDeleteAll = async () => {
    // Mengambil seluruh rows, bukan hanya halaman atau hasil pencarian.
    const targets = [...rows];

    if (!targets.length) return;

    const result = await Swal.fire({
      icon: "warning",
      title: "Hapus semua data restore?",
      html: `
        Sebanyak <b>${targets.length} data</b> beserta seluruh
        foto defect, progress, perbaikan, dan foto pending approval
        akan dihapus permanen.
        <br/><br/>
        Tindakan ini tidak dapat dibatalkan.
      `,
      input: "text",
      inputPlaceholder: "Ketik HAPUS SEMUA untuk konfirmasi",
      showCancelButton: true,
      confirmButtonText: "Hapus Semua",
      cancelButtonText: "Batal",
      confirmButtonColor: "#d92d20",
      preConfirm: (value) =>
        value === "HAPUS SEMUA" ||
        (Swal.showValidationMessage("Ketik HAPUS SEMUA untuk melanjutkan."),
        false),
    });

    if (!result.isConfirmed) return;

    setDeletingAll(true);

    const deletedIds = [];
    const failedItems = [];

    // Modal progress.
    Swal.fire({
      title: "Menghapus data...",
      html: `0 dari ${targets.length} data selesai diproses.`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
    });

    // Hapus satu per satu menggunakan endpoint yang sudah ada.
    for (let index = 0; index < targets.length; index += 1) {
      const row = targets[index];

      try {
        await permanentlyDeleteDefect(row.data_id);
        deletedIds.push(row.data_id);
      } catch (error) {
        failedItems.push({
          dataId: row.data_id,
          message: getErrorMessage(error),
        });
      }

      Swal.update({
        html: `${index + 1} dari ${targets.length} data selesai diproses.`,
      });
    }

    // Hanya keluarkan data yang berhasil dihapus.
    setRows((current) =>
      current.filter((row) => !deletedIds.includes(row.data_id)),
    );

    setDeletingAll(false);
    Swal.close();

    if (failedItems.length === 0) {
      await Swal.fire({
        icon: "success",
        title: "Semua data berhasil dihapus",
        text: `${deletedIds.length} data beserta foto terkait telah dihapus permanen.`,
      });
    } else {
      const failedIds = failedItems.map((item) => item.dataId).join(", ");

      await Swal.fire({
        icon: "warning",
        title: "Penghapusan selesai sebagian",
        html: `
          ${deletedIds.length} data berhasil dihapus
          dan ${failedItems.length} data gagal.
          <br/><br/>
          <b>Data gagal:</b> ${failedIds}
        `,
      });
    }
  };

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand-600">Admin Panel</p>

          <h1 className="mt-1 text-2xl font-semibold text-gray-900">
            Restore Data
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Kelola data defect yang telah dihapus sementara.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {rows.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={loading || deletingAll}
              className={btnDanger}
            >
              <i
                className={`fa-solid ${
                  deletingAll ? "fa-spinner fa-spin" : "fa-trash-can"
                }`}
              />

              {deletingAll ? "Menghapus..." : "Delete All"}
            </button>
          )}

          <button
            type="button"
            onClick={loadRows}
            disabled={loading || deletingAll}
            className={btnOutline}
          >
            <i className="fa-solid fa-rotate-right" />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabel Restore */}
      <div className={`${card} p-4`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">Data dalam daftar restore</p>

            <p className="text-2xl font-semibold text-gray-900 inline">
              {rows.length}{" "}
              <span className="text-xs text-gray-500">
                data sesuai pencarian
              </span>
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ID, ruas, kegiatan..."
            className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-brand-300 sm:max-w-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">Data ID</th>
                <th className="px-3 py-3">Kegiatan</th>
                <th className="px-3 py-3">Ruas</th>
                <th className="px-3 py-3">STA / Lokasi</th>
                <th className="px-3 py-3">Foto</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    Tidak ada data restore.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.data_id} className="hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-3 py-3 font-medium text-gray-800">
                      {row.data_id}
                    </td>

                    <td className="px-3 py-3 text-gray-700">
                      {row.kegiatan || "-"}
                    </td>

                    <td className="px-3 py-3 text-gray-700">
                      {row.ruas || "-"}
                    </td>

                    <td className="px-3 py-3 text-gray-700">
                      {row.sta || row.lokasi || "-"}
                    </td>

                    <td className="px-3 py-3 text-gray-500">
                      <span className="mr-2">
                        D: {row.path_defect ? "✓" : "–"}
                      </span>

                      <span className="mr-2">
                        P: {row.path_progress ? "✓" : "–"}
                      </span>

                      <span>R: {row.path_perbaikan ? "✓" : "–"}</span>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === row.data_id || deletingAll}
                          onClick={() => handleRestore(row)}
                          className={btnPrimary}
                        >
                          <i className="fa-solid fa-rotate-left" />
                          Restore
                        </button>

                        <button
                          type="button"
                          disabled={busyId === row.data_id || deletingAll}
                          onClick={() => handlePermanentDelete(row)}
                          className={btnDanger}
                        >
                          <i className="fa-solid fa-trash" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredRows.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span>Baris per halaman</span>

              <select
                className={`${fieldClass} w-20`}
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>

              <span className="hidden sm:inline">
                Menampilkan{" "}
                {Math.min(
                  (currentPage - 1) * pageSize + 1,
                  filteredRows.length,
                )}
                –{Math.min(currentPage * pageSize, filteredRows.length)} dari{" "}
                {filteredRows.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className={btnOutline}
                disabled={currentPage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Sebelumnya
              </button>

              <span className="min-w-20 text-center text-sm text-gray-600">
                Halaman {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                className={btnOutline}
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default Restore;
