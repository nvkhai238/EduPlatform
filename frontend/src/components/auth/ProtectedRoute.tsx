import { Navigate, Outlet, useLocation } from "react-router-dom";

const ACCESS_TOKEN_KEY = "access_token";

export default function ProtectedRoute() {
  const location = useLocation();
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
