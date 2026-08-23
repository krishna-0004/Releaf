// src/routes/AdminRoute.jsx

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

function AdminLoading() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen items-center justify-center px-4">
        <section
          aria-live="polite"
          aria-busy="true"
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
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
            Please wait while we securely verify your administrator access.
          </p>

          <div className="mx-auto mt-6 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-slate-950" />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AdminRoute() {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AdminLoading />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  if (user?.role !== "admin" || user?.status !== "active") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
