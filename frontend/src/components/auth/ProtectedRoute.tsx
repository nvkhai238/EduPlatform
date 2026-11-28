import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

/** Requires a signed-in user, and one of `roles` when given. The API enforces the same rules. */
export default function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const location = useLocation();
  const user = useAuth();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
