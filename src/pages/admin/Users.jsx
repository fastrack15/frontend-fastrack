import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  btnDanger,
  btnOutline,
  btnPrimary,
  card,
  input,
} from "../../components/ui/styles";
import { getStoredUser } from "../../services/authServices";
import { getSelectablePages, parsePages } from "../../utils/pageAccess";
import {
  createUser,
  deleteUser,
  getRuasOptions,
  getIssueContractOptions,
  getUsers,
  updateUser,
} from "../../services/adminServices";
import {
  fieldClass,
  getErrorMessage,
  labelClass,
  parseRuas,
} from "../../utils/adminUtils";

const emptyForm = {
  username: "",
  fullname: "",
  password: "",
  role: "user",
  ruas: [],
  pages: [],
  allPages: true,
  issue_contracts: [],
};

const DEFAULT_PAGE_SIZE = 10;

function Users() {
  const [users, setUsers] = useState([]);
  const [ruasOptions, setRuasOptions] = useState([]);
  const [issueContractOptions, setIssueContractOptions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const currentUser = getStoredUser();

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [userRows, ruas, issueContracts] = await Promise.all([
        getUsers(),
        getRuasOptions(),
        getIssueContractOptions(),
      ]);

      setUsers(userRows ?? []);
      setRuasOptions(ruas ?? []);
      setIssueContractOptions(issueContracts ?? []);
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

  // Filter user berdasarkan pencarian.
  const filteredUsers = useMemo(
    () =>
      users.filter((user) =>
        [
          user.username,
          user.fullname,
          user.role,
          ...parseRuas(user.ruas),
          ...(Array.isArray(user.issue_contracts)
            ? user.issue_contracts
            : user.issue_contracts === "ALL"
              ? ["ALL"]
              : []
          ).map(String),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [users, search],
  );

  // Pagination.
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

  const currentPage = Math.min(page, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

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

  const selectablePages = getSelectablePages(form.role);

  const togglePage = (pageId) => {
    setForm((current) => ({
      ...current,
      pages: current.pages.includes(pageId)
        ? current.pages.filter((item) => item !== pageId)
        : [...current.pages, pageId],
    }));
  };

  const toggleAllPages = (checked) => {
    setForm((current) => ({
      ...current,
      allPages: checked,
      pages: checked ? [] : current.pages,
    }));
  };

  const toggleRuas = (ruas) => {
    setForm((current) => ({
      ...current,
      ruas: current.ruas.includes(ruas)
        ? current.ruas.filter((item) => item !== ruas)
        : [...current.ruas, ruas],
    }));
  };

  const toggleIssueContract = (contractId) => {
    setForm((current) => ({
      ...current,
      issue_contracts: current.issue_contracts.includes(Number(contractId))
        ? current.issue_contracts.filter((id) => id !== Number(contractId))
        : [...current.issue_contracts, Number(contractId)],
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startEdit = (user) => {
    if (String(user.role).toLowerCase() === "superadmin") return;

    setEditingId(user.id);

    setForm({
      username: user.username ?? "",
      fullname: user.fullname ?? "",
      password: "",
      role: user.role ?? "user",
      ruas: parseRuas(user.ruas),
      pages: parsePages(user.pages),
      allPages: parsePages(user.pages).length === 0,
      issue_contracts:
        user.issue_contracts === "ALL"
          ? issueContractOptions.map((contract) => Number(contract.id))
          : Array.isArray(user.issue_contracts)
            ? user.issue_contracts.map(Number)
            : [],
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.username.trim() ||
      !form.fullname.trim() ||
      !form.role ||
      (form.username.trim().toLowerCase() !== "guest" && !form.ruas.length) ||
      (!form.allPages && !form.pages.length) ||
      (!editingId && !form.password)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Form belum lengkap",
        text: "Isi username, fullname, role, pilih minimal satu ruas (kecuali akun guest), pilih minimal satu halaman jika akses dibatasi, dan password untuk user baru.",
      });
      return;
    }

    if (form.password && form.password.length < 8) {
      Swal.fire({
        icon: "warning",
        title: "Password terlalu pendek",
        text: "Password minimal 8 karakter.",
      });
      return;
    }

    const payload = {
      ...form,
      username: form.username.trim(),
      fullname: form.fullname.trim(),
      password: form.password || undefined,
      pages: form.allPages ? [] : form.pages,
      issue_contracts: form.issue_contracts,
    };

    setSaving(true);

    try {
      const wasEditing = Boolean(editingId);

      if (editingId) {
        await updateUser(editingId, payload);
      } else {
        await createUser(payload);
      }

      resetForm();
      await loadData();

      await Swal.fire({
        icon: "success",
        title: wasEditing ? "User diperbarui" : "User dibuat",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menyimpan user",
        text: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Hapus user?",
      text: `Akun ${user.username} akan dihapus permanen.`,
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#d92d20",
    });

    if (!result.isConfirmed) return;

    try {
      await deleteUser(user.id);

      setUsers((current) =>
        current.filter((item) => String(item.id) !== String(user.id)),
      );

      await Swal.fire({
        icon: "success",
        title: "User dihapus",
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Gagal menghapus user",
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
            Manajemen User
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Buat, ubah, dan hapus akun pengguna aplikasi.
          </p>
        </div>

        <button type="button" onClick={loadData} className={btnOutline}>
          <i className="fa-solid fa-rotate-right" />
          Refresh
        </button>
      </div>

      {/* Form User */}
      <form onSubmit={handleSubmit} className={`${card} space-y-4 p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900">
            {editingId ? "Edit User" : "Buat User Baru"}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="admin-username">
              Username
            </label>

            <input
              id="admin-username"
              className={input}
              value={form.username}
              onChange={(e) => setField("username", e.target.value)}
              autoComplete="off"
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="admin-fullname">
              Fullname
            </label>

            <input
              id="admin-fullname"
              className={input}
              value={form.fullname}
              onChange={(e) => setField("fullname", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="admin-password">
              Password{" "}
              {editingId && (
                <span className="font-normal text-gray-400">
                  (kosongkan jika tidak diubah)
                </span>
              )}
            </label>

            <input
              id="admin-password"
              type="password"
              className={input}
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              autoComplete="new-password"
              placeholder={
                editingId ? "Password baru (opsional)" : "Minimal 8 karakter"
              }
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="admin-role">
              Role
            </label>

            <select
              id="admin-role"
              className={fieldClass}
              value={form.role}
              onChange={(e) => {
                const nextRole = e.target.value;
                const allowed = getSelectablePages(nextRole).map(
                  (page) => page.id,
                );
                setForm((current) => ({
                  ...current,
                  role: nextRole,
                  pages: current.pages.filter((page) => allowed.includes(page)),
                }));
              }}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Pengaturan Halaman */}
        <div className="rounded-xl border border-gray-200 p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Hak Akses Halaman
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Pilih halaman utama yang dapat dibuka oleh akun ini. Admin Panel
              tetap khusus superadmin.
            </p>
          </div>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-brand-500"
              checked={form.allPages}
              onChange={(e) => toggleAllPages(e.target.checked)}
            />
            <span>
              <span className="font-medium">
                Semua halaman yang diizinkan untuk role ini
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">
                Disimpan sebagai [] di kolom pages. Halaman khusus superadmin
                tidak akan diberikan kepada Admin/User.
              </span>
            </span>
          </label>
          {!form.allPages && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {selectablePages.map((page) => (
                <label
                  key={page.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-brand-500"
                    checked={form.pages.includes(page.id)}
                    onChange={() => togglePage(page.id)}
                  />
                  <span>
                    <span className="font-medium">{page.label}</span>
                    <span className="mt-0.5 block text-xs text-gray-500">
                      {page.description}
                    </span>
                  </span>
                </label>
              ))}
              {selectablePages.length === 0 && (
                <p className="text-sm text-gray-500">
                  Belum ada halaman yang tersedia untuk role ini.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pilihan Ruas */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className={labelClass}>
              Ruas{" "}
              <span className="font-normal text-gray-400">
                (pilih satu atau lebih)
              </span>
            </label>

            <span className="text-xs text-gray-500">
              {form.ruas.length} dipilih
            </span>
          </div>

          {form.username.trim().toLowerCase() === "guest" &&
            form.role === "user" && (
              <p className="mb-2 text-xs text-blue-600">
                Akun guest boleh tidak memilih ruas dan akan mendapat akses baca
                seluruh ruas sesuai aturan backend.
              </p>
            )}

          {ruasOptions.length ? (
            <div className="grid gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
              {ruasOptions.map((ruas) => (
                <label
                  key={ruas}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-brand-500"
                    checked={form.ruas.includes(ruas)}
                    onChange={() => toggleRuas(ruas)}
                  />

                  {ruas}
                </label>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-warning-50 p-3 text-sm text-warning-700">
              Pilihan ruas belum tersedia. Pastikan table_event sudah memiliki
              data ruas.
            </p>
          )}
        </div>

        {/* Hak Akses Kontrak Issue */}
        <div className="rounded-xl border border-gray-200 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                Hak Akses Kontrak Issue
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                User hanya dapat melihat dan membuat Issue pada kontrak yang
                dipilih. Pilih satu kontrak agar Ruas dan Kontrak otomatis
                terkunci saat menambah Issue.
              </p>
            </div>
            <span className="text-xs text-gray-500">
              {form.issue_contracts.length} kontrak dipilih
            </span>
          </div>
          {issueContractOptions.length ? (
            <div className="grid max-h-64 gap-2 overflow-y-auto rounded-lg border border-gray-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
              {issueContractOptions.map((contract) => (
                <label
                  key={contract.id}
                  className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-brand-500"
                    checked={form.issue_contracts.includes(Number(contract.id))}
                    onChange={() => toggleIssueContract(contract.id)}
                  />
                  <span>
                    <span className="block font-medium">{contract.nama}</span>
                    <span className="block text-xs text-gray-500">
                      {contract.ruas_inisial || contract.ruas_nama}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Data kontrak belum tersedia.
            </p>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Jika tidak ada kontrak dipilih, user tidak dapat melihat atau
            menambahkan Issue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving || !ruasOptions.length}
            className={btnPrimary}
          >
            <i
              className={`fa-solid ${
                saving
                  ? "fa-spinner fa-spin"
                  : editingId
                    ? "fa-floppy-disk"
                    : "fa-user-plus"
              }`}
            />

            {saving
              ? "Menyimpan..."
              : editingId
                ? "Simpan Perubahan"
                : "Buat User"}
          </button>

          {!editingId && (
            <button type="button" onClick={resetForm} className={btnOutline}>
              Reset
            </button>
          )}
          {editingId && (
            <button type="button" onClick={resetForm} className={btnDanger}>
              Batal edit
            </button>
          )}
        </div>
      </form>

      {/* Tabel User */}
      <div className={`${card} p-4`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">Daftar User</h2>

            <p className="text-sm text-gray-500">
              {filteredUsers.length} dari {users.length} akun
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari user..."
            className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm sm:max-w-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-3">Username</th>
                <th className="px-3 py-3">Fullname</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Ruas</th>
                <th className="px-3 py-3">Halaman</th>
                <th className="px-3 py-3">Kontrak Issue</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    Memuat user...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    User tidak ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const protectedUser =
                    String(user.role).toLowerCase() === "superadmin";

                  const isCurrentUser =
                    String(user.id) === String(currentUser?.id);

                  return (
                    <tr key={user.id} className="hover:bg-gray-50/70">
                      <td className="px-3 py-3 font-medium text-gray-800">
                        {user.username}
                      </td>

                      <td className="px-3 py-3 text-gray-700">
                        {user.fullname}
                      </td>

                      <td className="px-3 py-3">
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                          {user.role}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-gray-600">
                        {parseRuas(user.ruas).join(", ") || "-"}
                      </td>

                      <td className="px-3 py-3 text-gray-600">
                        {parsePages(user.pages).length === 0
                          ? "Semua halaman"
                          : parsePages(user.pages)
                              .map(
                                (pageId) =>
                                  getSelectablePages(user.role).find(
                                    (page) => page.id === pageId,
                                  )?.label ?? pageId,
                              )
                              .join(", ")}
                      </td>
                      <td className="px-3 py-3 text-gray-600">
                        {user.issue_contracts === "ALL"
                          ? "Semua kontrak"
                          : `${(Array.isArray(user.issue_contracts) ? user.issue_contracts : []).length} kontrak`}
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-2">
                          {protectedUser ? (
                            <span className="text-xs text-gray-400">
                              Dilindungi
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(user)}
                                className={btnOutline}
                              >
                                <i className="fa-solid fa-pen" />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(user)}
                                disabled={isCurrentUser}
                                className={btnDanger}
                                title={
                                  isCurrentUser
                                    ? "Tidak dapat menghapus akun sendiri"
                                    : "Hapus user"
                                }
                              >
                                <i className="fa-solid fa-trash" />
                                Hapus
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredUsers.length > 0 && (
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
                  filteredUsers.length,
                )}
                –{Math.min(currentPage * pageSize, filteredUsers.length)} dari{" "}
                {filteredUsers.length}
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

export default Users;
