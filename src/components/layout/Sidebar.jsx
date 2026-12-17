import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_PANEL_MENU, ISSUE_MENU, MENU } from "./menuItems";
import { getStoredUser, logout } from "../../services/authServices";
import { isSuperadmin } from "../../utils/permission";
import { hasPageAccess } from "../../utils/pageAccess";
import logoMark from "../../assets/new-icon.png";
import logoText from "../../assets/new-logo-ft2.png";

function useIsActive() {
  const { pathname } = useLocation();

  // "/" hanya aktif jika persis "/", bukan untuk semua URL.
  return (to) => Boolean(matchPath({ path: to, end: to === "/" }, pathname));
}

const itemBase =
  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-500/25 sb-collapsed:lg:justify-center sb-collapsed:lg:px-0";

const itemActive = "bg-brand-50 text-brand-600";
const itemIdle = "text-gray-700 hover:bg-gray-100";

function SidebarLink({ item, onNavigate }) {
  const isActive = useIsActive();

  // Menu aktif berdasarkan seluruh path yang terdaftar.
  const active = (item.matchPaths ?? [item.to]).some(isActive);

  return (
    <li>
      <Link
        to={item.to}
        onClick={onNavigate}
        title={item.label}
        aria-current={active ? "page" : undefined}
        className={`${itemBase} ${active ? itemActive : itemIdle}`}
      >
        <i
          className={`${item.icon} w-5 shrink-0 text-center text-base`}
          aria-hidden="true"
        />

        <span className="sb-collapsed:lg:hidden">{item.label}</span>
      </Link>
    </li>
  );
}

function Sidebar({ onNavigate }) {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Admin Panel hanya untuk superadmin.
  const showDefectMenu = hasPageAccess(user, "defect list");
  const showIssueMenu = hasPageAccess(user, "issue");
  const showAdminMenu =
    isSuperadmin(user?.role) && hasPageAccess(user, "admin panel");

  const handleLogout = () => {
    logout();
    onNavigate?.();
    navigate("/login", { replace: true });
  };

  return (
    <aside
      id="main-sidebar"
      className="fixed inset-y-0 left-0 z-40 flex w-72.5 max-w-[85vw] -translate-x-full flex-col border-r border-gray-200 bg-white transition-[transform,width] duration-300 ease-in-out sb-open:translate-x-0 sb-open:shadow-theme-lg lg:translate-x-0 lg:shadow-none sb-collapsed:lg:w-22.5"
    >
      {/* Header Sidebar */}
      <div className="flex h-16 items-center justify-between gap-2 border-b border-gray-200 px-5 sb-collapsed:lg:justify-center sb-collapsed:lg:px-0">
        <Link
          className="flex min-w-0 items-center gap-3 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-500/25"
          to="/"
          aria-label="Beranda"
          onClick={onNavigate}
        >
          <img
            src={logoMark}
            alt=""
            className="size-9 shrink-0 object-contain"
          />

          <img
            src={logoText}
            alt="Defect Monitor"
            className="h-8 w-auto max-w-40 object-contain sb-collapsed:lg:hidden"
          />
        </Link>

        {/* Tombol tutup untuk layar kecil */}
        <button
          className="inline-flex size-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-500/25 lg:hidden"
          type="button"
          aria-label="Tutup navigasi"
          onClick={onNavigate}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      {/* Menu Sidebar */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sb-collapsed:lg:px-3">
        <ul className="flex flex-col gap-1">
          {/* Defect List */}
          {showDefectMenu &&
            MENU.map((item) => (
              <SidebarLink key={item.to} item={item} onNavigate={onNavigate} />
            ))}

          {showIssueMenu && (
            <SidebarLink item={ISSUE_MENU} onNavigate={onNavigate} />
          )}

          {/* Admin Panel - Superadmin Only */}
          {showAdminMenu && (
            <SidebarLink item={ADMIN_PANEL_MENU} onNavigate={onNavigate} />
          )}
        </ul>
      </nav>

      {/* Logout */}
      <div className="mt-auto border-t border-gray-200 px-4 py-4 sb-collapsed:lg:px-3">
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className={`${itemBase} w-full text-red-600 hover:bg-red-50 hover:text-red-700`}
        >
          <i
            className="fa-solid fa-right-from-bracket w-5 shrink-0 text-center text-base"
            aria-hidden="true"
          />

          <span className="sb-collapsed:lg:hidden">Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
