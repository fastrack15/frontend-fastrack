// Daftar halaman utama yang dapat dikonfigurasi dari Admin Panel.
// Tambahkan halaman baru di sini beserta role yang boleh mengaksesnya.
export const PAGE_DEFINITIONS = [
  {
    id: "defect list",
    label: "Defect List",
    description: "Dashboard dan pemantauan defect.",
    allowedRoles: ["user", "admin", "superadmin"],
  },
  {
    id: "issue",
    label: "Pengendalian",
    description: "Pencatatan dan pemantauan isu proyek.",
    allowedRoles: ["user", "admin", "superadmin"],
  },
  {
    id: "admin panel",
    label: "Admin Panel",
    description: "Manajemen akun dan pengaturan aplikasi.",
    allowedRoles: ["superadmin"],
  },
];

export function parsePages(value) {
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .filter((item) => typeof item === "string")
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean),
      ),
    ];
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsePages(parsed) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function getSelectablePages(role) {
  const normalizedRole = String(role ?? "")
    .trim()
    .toLowerCase();
  return PAGE_DEFINITIONS.filter(
    (page) =>
      page.id !== "admin panel" && page.allowedRoles.includes(normalizedRole),
  );
}

export function hasPageAccess(user, pageId) {
  if (!user) return false;
  const role = String(user.role ?? "")
    .trim()
    .toLowerCase();
  const definition = PAGE_DEFINITIONS.find((page) => page.id === pageId);
  if (!definition || !definition.allowedRoles.includes(role)) return false;
  if (role === "superadmin") return true;
  const pages = parsePages(user.pages);
  return pages.length === 0 || pages.includes(pageId);
}

export function getDefaultPath(user) {
  if (hasPageAccess(user, "defect list")) return "/defects/dashboard";
  if (hasPageAccess(user, "admin panel")) return "/admin/users";
  if (hasPageAccess(user, "issue")) return "/issues";
  return "/access-denied";
}
