// src/pages/dashboard/DashboardRedirect.jsx

import { Navigate } from "react-router-dom";
import { CheckCircle2, Leaf } from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";
import { AUTH_ROLES, ACCOUNT_STATUS } from "../../utils/constants.js";

const DESTINATIONS = {
  [AUTH_ROLES.ADMIN]: "/admin/dashboard",
  [AUTH_ROLES.INDUSTRY]: "/industry/dashboard",
  [AUTH_ROLES.RECYCLER]: "/recycler/dashboard",
  [AUTH_ROLES.BUYER]: "/buyer/dashboard",
};

function WorkspaceLoader() {
  return (
    <main className="min-h-screen bg-[#f6f8f7] px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section
          aria-live="polite"
          aria-busy="true"
          className={[
            "w-full max-w-sm rounded-3xl border",
            "border-slate-200 bg-white p-8 text-center",
            "shadow-[0_20px_60px_rgba(15,23,42,0.06)]",
          ].join(" ")}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Leaf className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            </div>
          </div>

          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
            ReLeaf
          </p>

          <h1 className="mt-2 text-lg font-bold tracking-tight text-slate-950">
            Preparing your workspace
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Securely checking your account and preparing the right workspace for
            you.
          </p>

          <div className="mx-auto mt-6 flex items-center justify-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600"
            />

            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 [animation-delay:150ms]"
            />

            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 [animation-delay:300ms]"
            />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function DashboardRedirect() {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) {
    return <WorkspaceLoader />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    return <Navigate to="/login?error=account_pending" replace />;
  }

  const destination = DESTINATIONS[user.role];

  return (
    <Navigate
      to={destination || "/login?error=invalid_account_status"}
      replace
    />
  );
}
