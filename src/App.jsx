import { Navigate, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import AppLayout from "./layouts/AppLayout";
import AdminOnly from "./components/layout/AdminOnly";
import PageAccess from "./components/layout/PageAccess";
import { getStoredUser } from "./services/authServices";
import { getDefaultPath } from "./utils/pageAccess";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Defect = lazy(() => import("./pages/Defects"));
const Login = lazy(() => import("./pages/Login"));
const Restore = lazy(() => import("./pages/admin/Restore"));
const Users = lazy(() => import("./pages/admin/Users"));
const Events = lazy(() => import("./pages/admin/Events"));
const Issue = lazy(() => import("./pages/Issue"));

function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-sm text-center">
      <h1 className="text-lg font-semibold text-gray-800">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Alamat yang Anda buka tidak tersedia.
      </p>
    </div>
  );
}
function AccessDenied() {
  return (
    <div className="mx-auto mt-16 max-w-sm text-center">
      <h1 className="text-lg font-semibold text-gray-800">
        Akses tidak tersedia
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Akun Anda belum diberi akses ke halaman mana pun.
      </p>
    </div>
  );
}
function HomeRedirect() {
  const user = getStoredUser();
  return <Navigate to={getDefaultPath(user)} replace />;
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route
        path="/login"
        element={
          <Suspense fallback={<div className="min-h-dvh bg-gray-900" />}>
            <Login />
          </Suspense>
        }
      />
      <Route element={<AppLayout />}>
        <Route element={<PageAccess page="defect list" />}>
          <Route path="defects/dashboard" element={<Dashboard />} />
          <Route path="defects/map" element={<Defect />} />
          <Route element={<AdminOnly />}>
            <Route path="defects/restore" element={<Restore />} />
            <Route path="defects/events" element={<Events />} />
          </Route>
        </Route>
        <Route element={<PageAccess page="issue" />}>
          <Route path="issues" element={<Issue />} />
        </Route>
        <Route element={<AdminOnly />}>
          <Route element={<PageAccess page="admin panel" />}>
            <Route path="admin/users" element={<Users />} />
          </Route>
          <Route
            path="admin/restore"
            element={<Navigate to="/defects/restore" replace />}
          />
          <Route
            path="admin/events"
            element={<Navigate to="/defects/events" replace />}
          />
        </Route>
        <Route path="access-denied" element={<AccessDenied />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
export default App;
