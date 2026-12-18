// Menu utama aplikasi.
export const MENU = [
  {
    label: "Defect List",
    to: "/defects/dashboard",
    icon: "fa-solid fa-road-barrier",
    matchPaths: [
      "/defects/dashboard",
      "/defects/map",
      "/defects/restore",
      "/defects/events",
    ],
  },
];

// Admin Panel hanya memiliki halaman Users.
export const ADMIN_PANEL_MENU = {
  label: "Admin Panel",
  to: "/admin/users",
  icon: "fa-solid fa-shield-halved",
  matchPaths: ["/admin/users"],
};

// Toggle utama Defect List untuk semua role.
export const PAGE_TABS = [
  {
    label: "Dashboard",
    to: "/defects/dashboard",
    icon: "fa-solid fa-table-columns",
    end: true,
  },
  {
    label: "Peta Defect",
    to: "/defects/map",
    icon: "fa-solid fa-map-location-dot",
    end: true,
  },
];

// Toggle tambahan Defect List khusus superadmin.
export const SUPERADMIN_DEFECT_TABS = [
  {
    label: "Restore",
    to: "/defects/restore",
    icon: "fa-solid fa-trash-arrow-up",
    end: true,
  },
  {
    label: "Event",
    to: "/defects/events",
    icon: "fa-solid fa-calendar-check",
    end: true,
  },
];

// Toggle Admin Panel khusus superadmin.
export const ADMIN_PAGE_TABS = [
  {
    label: "Users",
    to: "/admin/users",
    icon: "fa-solid fa-user-plus",
    end: true,
  },
];

// Menu Issue berdiri terpisah dari Defect List.
export const ISSUE_MENU = {
  label: "Pengendalian",
  to: "/issues",
  icon: "fa-solid fa-clipboard-list",
  matchPaths: ["/issues"],
};

// Toggle submenu Pengendalian.
export const ISSUE_PAGE_TABS = [
  {
    label: "Isu",
    to: "/issues",
    icon: "fa-solid fa-clipboard-list",
    end: true,
  },
];
