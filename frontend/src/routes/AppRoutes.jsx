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
      return <RegisterIndustry />;

    case "recycler":
      return <RegisterRecycler />;

    case "buyer":
      return <RegisterBuyer />;

    default:
      return (
        <Navigate
          to="/register"
          replace
        />
      );
  }
}

function RegistrationStatusPlaceholder() {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-6 w-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m5 12 4 4L19 6"
              />
            </svg>
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Registration submitted
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Your registration has been submitted
            successfully and is awaiting review.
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
            Your role-specific dashboard will
            be available here.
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
          PUBLIC AUTH ROUTES
          ===================================================== */}

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/auth/callback"
        element={<AuthCallback />}
      />

      {/* =====================================================
          PUBLIC REGISTRATION ROUTES
          ===================================================== */}

      <Route
        path="/register"
        element={<RegistrationEntry />}
      />

      <Route
        path="/register/details"
        element={
          <RegistrationDetailsRoute />
        }
      />

      {/* =====================================================
          PROTECTED APPLICATION ROUTES
          ===================================================== */}

      <Route
        element={
          <ProtectedRoute />
        }
      >
        <Route
          path="/registration/status"
          element={
            <RegistrationStatusPlaceholder />
          }
        />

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