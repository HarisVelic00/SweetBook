import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../api/api";

// Pages inside need a login. This is only for convenience: the API checks the
// token on every request anyway.
function ProtectedRoute() {
  if (!getToken()) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
