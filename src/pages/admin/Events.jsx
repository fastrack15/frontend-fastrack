import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  btnDanger,
  btnOutline,
  btnPrimary,
  card,
  input,
} from "../../components/ui/styles";
import {
  createEvent,
  deleteEvent,
  getEvents,
  getRuasOptions,
  updateEvent,
} from "../../services/adminServices";
import {
  fieldClass,
  getErrorMessage,
  labelClass,
} from "../../utils/adminUtils";

const OTHER_RUAS = "__OTHER_RUAS__";
const DEFAULT_PAGE_SIZE = 10;

const emptyForm = {
  kegiatan: "",
  ruas: "",
  ruasManual: "",
  status: "ON",
};

function Events() {
  const [events, setEvents] = useState([]);
  const [ruasOptions, setRuasOptions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingSecretId, setEditingSecretId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [eventRows, ruas] = await Promise.all([
        getEvents(),
        getRuasOptions(),
      ]);

      setEvents(eventRows ?? []);
      setRuasOptions(ruas ?? []);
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
    loadData();
  }, [loadData]);

  // Filter event.
  const filteredEvents = useMemo(
    () =>
      events.filter((event) =>
        [event.kegiatan, event.ruas, event.status]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [events, search],
  );

  // Pagination.
  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));

  const currentPage = Math.min(page, totalPages);

  const paginatedEvents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const setField = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingSecretId(null);
  };

  // Simpan event.
  const handleSubmit = async (event) => {
    event.preventDefault();

    const finalRuas =
      form.ruas === OTHER_RUAS ? form.ruasManual.trim() : form.ruas;

    if (
      !form.kegiatan.trim() ||
      !finalRuas ||
      !["ON", "OFF"].includes(form.status)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Form belum lengkap",
        text: "Isi kegiatan, ruas, dan status. Jika memilih Lainnya, isi nama ruas secara manual.",
      });
      return;
    }

    setSaving(true);

    try {
      const payload = {
        kegiatan: form.kegiatan.trim(),
        ruas: finalRuas,
        status: form.status,
      };

      const wasEditing = Boolean(editingSecretId);

      if (editingSecretId) {
        await updateEvent(editingSecretId, payload);
      } else {
        await createEvent(payload);
      }

      resetForm();
      await loadData();

      await Swal.fire({
        icon: "success",
        title: wasEditing ? "Event diperbarui" : "Event dibuat",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menyimpan event",
        text: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  // Edit event.
  const startEdit = (item) => {
    const existingRuas = item.ruas ?? "";
    const isKnownRuas = ruasOptions.includes(existingRuas);

    setEditingSecretId(item.secret_id);

    setForm({
      kegiatan: item.kegiatan ?? "",
      ruas: isKnownRuas ? existingRuas : OTHER_RUAS,
      ruasManual: isKnownRuas ? "" : existingRuas,
      status: String(item.status ?? "ON").toUpperCase(),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Hapus event.
  const handleDelete = async (item) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Hapus event?",
      text: `Event ${item.kegiatan} pada ruas ${item.ruas} akan dihapus. Event yang sudah dipakai oleh data defect tidak dapat dihapus.`,
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#d92d20",
    });

    if (!result.isConfirmed) return;

    try {
      await deleteEvent(item.secret_id);

      setEvents((current) =>
        current.filter((row) => row.secret_id !== item.secret_id),
      );

      await Swal.fire({
        icon: "success",
        title: "Event dihapus",
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menghapus event",
        text: getErrorMessage(error),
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
            Manajemen Event
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Atur kegiatan, ruas, dan status event.
          </p>
        </div>

        <button type="button" onClick={loadData} className={btnOutline}>
          <i className="fa-solid fa-rotate-right" />
          Refresh
        </button>
      </div>

      {/* Form Event */}
      <form onSubmit={handleSubmit} className={`${card} space-y-4 p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900">
            {editingSecretId ? "Edit Event" : "Buat Event Baru"}
          </h2>

          {editingSecretId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-medium text-gray-500 hover:text-gray-800"
            >
              Batal edit
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Kegiatan */}
          <div className="md:col-span-1">
            <label className={labelClass} htmlFor="event-kegiatan">
              Kegiatan
            </label>

            <input
              id="event-kegiatan"
              className={input}
              value={form.kegiatan}
              onChange={(e) => setField("kegiatan", e.target.value)}
              placeholder="Nama kegiatan"
            />
          </div>

          {/* Ruas */}
          <div>
            <label className={labelClass} htmlFor="event-ruas">
              Ruas
            </label>

            <select
              id="event-ruas"
              className={fieldClass}
              value={form.ruas}
              onChange={(e) => setField("ruas", e.target.value)}
            >
              <option value="">Pilih ruas</option>

              {ruasOptions.map((ruas) => (
                <option key={ruas} value={ruas}>
                  {ruas}
                </option>
              ))}

              <option value={OTHER_RUAS}>Lainnya</option>
            </select>

            {/* Input manual jika memilih Lainnya */}
            {form.ruas === OTHER_RUAS && (
              <input
                type="text"
                className={`${input} mt-2`}
                value={form.ruasManual}
                onChange={(e) => setField("ruasManual", e.target.value)}
                placeholder="Masukkan nama ruas"
                autoFocus
              />
            )}
          </div>

          {/* Status */}
          <div>
            <label className={labelClass} htmlFor="event-status">
              Status
            </label>

            <select
              id="event-status"
              className={fieldClass}
              value={form.status}
              onChange={(e) => setField("status", e.target.value)}
            >
              <option value="ON">ON</option>
              <option value="OFF">OFF</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={saving} className={btnPrimary}>
            <i
              className={`fa-solid ${
                saving
                  ? "fa-spinner fa-spin"
                  : editingSecretId
                    ? "fa-floppy-disk"
                    : "fa-plus"
              }`}
            />

            {saving
              ? "Menyimpan..."
              : editingSecretId
                ? "Simpan Perubahan"
                : "Buat Event"}
          </button>

          {!editingSecretId && (
            <button type="button" onClick={resetForm} className={btnOutline}>
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Tabel Event */}
      <div className={`${card} p-4`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">Daftar Event</h2>

            <p className="text-sm text-gray-500">
              {filteredEvents.length} dari {events.length} event
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kegiatan atau ruas..."
            className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm sm:max-w-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">Kegiatan</th>
                <th className="px-3 py-3">Ruas</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Secret ID</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    Memuat event...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    Event tidak ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedEvents.map((item) => (
                  <tr key={item.secret_id} className="hover:bg-gray-50/70">
                    <td className="px-3 py-3 font-medium text-gray-800">
                      {item.kegiatan}
                    </td>

                    <td className="px-3 py-3 text-gray-700">{item.ruas}</td>

                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          String(item.status).toUpperCase() === "ON"
                            ? "bg-success-50 text-success-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td
                      className="max-w-48 truncate px-3 py-3 font-mono text-xs text-gray-500"
                      title={item.secret_id}
                    >
                      {item.secret_id}
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className={btnOutline}
                        >
                          <i className="fa-solid fa-pen" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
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
        {!loading && filteredEvents.length > 0 && (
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
                  filteredEvents.length,
                )}
                –{Math.min(currentPage * pageSize, filteredEvents.length)} dari{" "}
                {filteredEvents.length}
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

export default Events;
