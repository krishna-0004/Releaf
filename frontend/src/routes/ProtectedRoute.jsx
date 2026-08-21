// src/routes/ProtectedRoute.jsx

import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  useAuth,
} from "../context/AuthContext.jsx";

import {
  ACCOUNT_STATUS,
  isValidRole,
} from "../utils/constants.js";

function ProtectedRouteLoader() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen items-center justify-center px-4">
        <div
          aria-live="polite"
          aria-busy="true"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm"
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600"
          />

          <span className="text-sm font-medium text-slate-700">
            Checking your session...
          </span>
        </div>
      </div>
    </main>
  );
}

export default function ProtectedRoute({
  allowedRoles,
}) {
  const {
    loading,
    isAuthenticated,
    user,
  } = useAuth();

  const location = useLocation();

  if (loading) {
    return <ProtectedRouteLoader />;
  }

  if (
    !isAuthenticated ||
    !user
  ) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
        }}
      />
    );
  }

  /*
   * Defense in depth:
   *
   * Protected routes should only be accessible
   * to active users.
   */
  if (
    user.status !==
    ACCOUNT_STATUS.ACTIVE
  ) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  /*
   * Validate role before using it for routing.
   */
  if (!isValidRole(user.role)) {
    return (
      <Navigate
        to="/login?error=invalid_account_status"
        replace
      />
    );
  }

  /*
   * Optional role restriction.
   */
  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to="/"
        replace
      />
    );
  }

  return <Outlet />;
}