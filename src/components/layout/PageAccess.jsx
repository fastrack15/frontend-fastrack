import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredUser } from "../../services/authServices";
import { hasPageAccess, getDefaultPath } from "../../utils/pageAccess";

export default function PageAccess({ page }) {
  const user = getStoredUser();
  const location = useLocation();
  if (!hasPageAccess(user, page)) {
    const fallback = getDefaultPath(user);
    if (fallback !== location.pathname)
      return <Navigate to={fallback} replace />;
    return <Navigate to="/access-denied" replace />;
  }
  return <Outlet />;
}
