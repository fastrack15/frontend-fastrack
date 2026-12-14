import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredUser } from "../../services/authServices";
import { isSuperadmin } from "../../utils/permission";

export default function AdminOnly() {
  const location = useLocation();
  const user = getStoredUser();

  if (!isSuperadmin(user?.role)) {
    return (
      <Navigate to="/defects/dashboard" replace state={{ from: location }} />
    );
  }

  return <Outlet />;
}
