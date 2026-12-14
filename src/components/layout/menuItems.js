// Menu utama aplikasi.
export const MENU = [
  {
    label: "Defect List",
    to: "/defects/dashboard",
    icon: "fa-solid fa-road-barrier",
    matchPaths: ["/defects/dashboard", "/defects/map"],
  },
];

// Satu item Admin Panel di sidebar.
// Navigasi halaman admin menggunakan toggle pada Navbar.
export const ADMIN_PANEL_MENU = {
  label: "Admin Panel",
  to: "/admin/restore",
  icon: "fa-solid fa-shield-halved",
  matchPaths: ["/admin/restore", "/admin/users", "/admin/events"],
};

// Toggle halaman Defect List pada navbar.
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
  },
];

// Toggle halaman Admin Panel pada navbar.
export const ADMIN_PAGE_TABS = [
  {
    label: "Restore",
    to: "/admin/restore",
    icon: "fa-solid fa-trash-arrow-up",
    end: true,
  },
  {
    label: "Users",
    to: "/admin/users",
    icon: "fa-solid fa-user-plus",
    end: true,
  },
  {
    label: "Event",
    to: "/admin/events",
    icon: "fa-solid fa-calendar-check",
    end: true,
  },
];
