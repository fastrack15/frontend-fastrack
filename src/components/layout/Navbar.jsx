import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  ADMIN_PAGE_TABS,
  ISSUE_PAGE_TABS,
  PAGE_TABS,
  SUPERADMIN_DEFECT_TABS,
} from "./menuItems";
import { btnIcon } from "../ui/styles";
import { getStoredUser } from "../../services/authServices";
import { hasPageAccess } from "../../utils/pageAccess";
import { isSuperadmin } from "../../utils/permission";

function Navbar({ onToggle, mobileOpen }) {
  const [user] = useState(() => getStoredUser());
  const { pathname } = useLocation();
  const superadmin = isSuperadmin(user?.role);
  const hasDefectPage = hasPageAccess(user, "defect list");
  const hasAdminPage = superadmin && hasPageAccess(user, "admin panel");
  const isDefectPage = pathname.startsWith("/defects/") && hasDefectPage;
  const isAdminPage = pathname.startsWith("/admin/") && hasAdminPage;
  const isIssuePage =
    pathname.startsWith("/issues") && hasPageAccess(user, "issue");
  const visibleTabs = isDefectPage
    ? [...PAGE_TABS, ...(superadmin ? SUPERADMIN_DEFECT_TABS : [])]
    : isAdminPage
      ? ADMIN_PAGE_TABS
      : isIssuePage
        ? ISSUE_PAGE_TABS
        : [];
  const tabsLabel = isDefectPage
    ? "Navigasi Defect List"
    : isAdminPage
      ? "Navigasi Admin Panel"
      : "Navigasi Pengendalian";

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
      <div className="flex min-h-16 flex-wrap items-center gap-3 px-4 py-2 md:px-6">
        <button
          className={btnIcon}
          type="button"
          aria-label="Buka atau tutup navigasi"
          aria-expanded={mobileOpen}
          aria-controls="main-sidebar"
          onClick={onToggle}
        >
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>
        {visibleTabs.length > 0 && (
          <nav aria-label={tabsLabel} className="min-w-0">
            <div className="inline-flex max-w-full flex-wrap rounded-lg bg-gray-100 p-0.5">
              {visibleTabs.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  aria-label={tab.label}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-500/25 ${isActive ? "bg-white text-gray-900 shadow-theme-xs" : "text-gray-500 hover:text-gray-700"}`
                  }
                >
                  <i className={tab.icon} aria-hidden="true" />
                  <span className="hidden min-[360px]:inline">{tab.label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        )}
        <div className="ml-auto flex min-w-0 items-center gap-2.5 rounded-full border border-gray-200 bg-white py-1 pl-1.5 pr-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <i className="fa-solid fa-user" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="max-w-40 truncate text-sm font-bold text-gray-800 sm:max-w-56">
              {user?.fullname ?? "User"}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
export default Navbar;
