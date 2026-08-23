// src/routes/ProtectedRoute.jsx

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import { ACCOUNT_STATUS, isValidRole } from "../utils/constants.js";

function ProtectedRouteLoader() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen items-center justify-center px-4">
        <section
          aria-live="polite"
          aria-busy="true"
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <ShieldCheck
              className="h-6 w-6"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-5 text-base font-bold text-slate-900">
            Checking your session
          </h1>

          <p className="mt-2 text-sm leading-5 text-slate-500">
            Please wait while we securely verify your ReLeaf access.
          </p>

          <div className="mx-auto mt-6 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-600" />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function ProtectedRoute({ allowedRoles }) {
  const { loading, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return <ProtectedRouteLoader />;
  }

  if (!isAuthenticated || !user) {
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

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    return <Navigate to="/login?error=account_pending" replace />;
  }

  if (!isValidRole(user.role)) {
    return <Navigate to="/login?error=invalid_account_status" replace />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
