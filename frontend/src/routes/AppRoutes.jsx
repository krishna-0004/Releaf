// src/routes/AppRoutes.jsx

import { Navigate, Route, Routes } from "react-router-dom";

import Login from "../pages/auth/Login.jsx";
import RegistrationEntry from "../pages/registration/RegistrationEntry.jsx";
import AuthCallback from "../pages/auth/AuthCallback.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

function RegistrationPlaceholder() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-emerald-700">
            ReLeaf
          </p>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Registration
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Registration will be implemented in Phase 2.
          </p>
        </section>
      </div>
    </main>
  );
}

function DashboardPlaceholder() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-emerald-700">
            ReLeaf
          </p>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Dashboard
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Role-specific dashboard will be implemented in the
            upcoming module.
          </p>
        </section>
      </div>
    </main>
  );
}

function RegistrationStatusPlaceholder() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-emerald-700">
            ReLeaf
          </p>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Registration Status
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Registration status UI will be implemented in Phase 3.
          </p>
        </section>
      </div>
    </main>
  );
}

function AdminDashboardPlaceholder() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-emerald-700">
            ReLeaf Admin
          </p>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Admin Dashboard
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Admin Module 0 UI will be implemented in Phase 4.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />

      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* Registration session */}
      <Route
        path="/register"
        element={<RegistrationPlaceholder />}
      />

      <Route
        path="/register/details"
        element={<RegistrationEntry />}
      />

      {/* Authenticated application */}
      <Route element={<ProtectedRoute />}>
        <Route
          path="/dashboard"
          element={<DashboardPlaceholder />}
        />

        <Route
          path="/registration/status"
          element={<RegistrationStatusPlaceholder />}
        />
      </Route>

      {/* Admin */}
      <Route
        element={<ProtectedRoute allowedRoles={["admin"]} />}
      >
        <Route
          path="/admin/dashboard"
          element={<AdminDashboardPlaceholder />}
        />
      </Route>

      {/* Default */}
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}