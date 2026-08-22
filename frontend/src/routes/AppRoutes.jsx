// src/routes/AppRoutes.jsx

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Login from "../pages/auth/Login.jsx";

import AuthCallback from "../pages/auth/AuthCallback.jsx";

import RegisterIndustry from "../pages/auth/RegisterIndustry.jsx";

import RegisterRecycler from "../pages/auth/RegisterRecycler.jsx";

import RegisterBuyer from "../pages/auth/RegisterBuyer.jsx";

import RegistrationEntry from "../pages/registration/RegistrationEntry.jsx";

import RegistrationStatus from "../pages/auth/RegistrationStatus.jsx";

import ProtectedRoute from "./ProtectedRoute.jsx";

function RegistrationDetailsRoute() {
  const searchParams =
    new URLSearchParams(
      window.location.search,
    );

  const role =
    searchParams.get("role");

  switch (role) {
    case "industry":
      return (
        <RegisterIndustry />
      );

    case "recycler":
      return (
        <RegisterRecycler />
      );

    case "buyer":
      return (
        <RegisterBuyer />
      );

    default:
      return (
        <Navigate
          to="/register"
          replace
        />
      );
  }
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
            Your role-specific dashboard
            will be available here.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* =====================================================
          PUBLIC AUTH
          ===================================================== */}

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/auth/callback"
        element={
          <AuthCallback />
        }
      />

      {/* =====================================================
          REGISTRATION FLOW
          
          These routes use the HttpOnly
          registration authentication cookie.
          ===================================================== */}

      <Route
        path="/register"
        element={
          <RegistrationEntry />
        }
      />

      <Route
        path="/register/details"
        element={
          <RegistrationDetailsRoute />
        }
      />

      <Route
        path="/registration/status"
        element={
          <RegistrationStatus />
        }
      />

      {/* =====================================================
          NORMAL APPLICATION
          ===================================================== */}

      <Route
        element={
          <ProtectedRoute />
        }
      >
        <Route
          path="/"
          element={
            <DashboardPlaceholder />
          }
        />
      </Route>

      {/* =====================================================
          FALLBACK
          ===================================================== */}

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
    </Routes>
  );
}