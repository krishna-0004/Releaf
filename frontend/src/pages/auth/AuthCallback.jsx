// src/pages/auth/AuthCallback.jsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";

import {
  AUTH_ROLES,
  ACCOUNT_STATUS,
  isActiveUserRole,
} from "../../utils/constants.js";

function CallbackLoader({ error = false }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f6f8f7] px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-emerald-100/50 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-72 w-72 rounded-full bg-emerald-100/40 blur-3xl" />
      </div>

      <section
        aria-live="polite"
        aria-busy={!error}
        className="relative w-full max-w-md"
      >
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="h-1 bg-emerald-600" />

          <div className="px-7 py-9 text-center sm:px-9 sm:py-10">
            <div
              className={[
                "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl",
                error
                  ? "bg-red-50 text-red-600 ring-1 ring-inset ring-red-100"
                  : "bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100",
              ].join(" ")}
            >
              {error ? (
                <AlertCircle
                  className="h-7 w-7"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              ) : (
                <div className="relative">
                  <ShieldCheck
                    className="h-7 w-7"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500 ring-2 ring-white"
                  />
                </div>
              )}
            </div>

            <div className="mt-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                ReLeaf
              </p>

              <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                {error
                  ? "Sign in could not be completed"
                  : "Completing your sign in"}
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
                {error
                  ? "We could not establish your ReLeaf session. Please try signing in again."
                  : "Please wait while we securely verify your account and prepare your workspace."}
              </p>
            </div>

            {!error && (
              <div className="mt-7">
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-600" />
                </div>

                <div className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Securely establishing session
                </div>
              </div>
            )}

            {error && (
              <div className="mt-7 rounded-2xl border border-red-100 bg-red-50/70 px-4 py-3.5 text-left">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-500"
                    aria-hidden="true"
                  />

                  <p className="text-xs leading-5 text-red-700">
                    Your account information was not changed. You can safely
                    return to the sign-in page and try again.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-8 border-t border-slate-100 pt-5">
              <p className="text-[11px] text-slate-400">
                Secure authentication powered by ReLeaf
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function AuthCallback() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();

  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function completeLogin() {
      try {
        const session = await refreshSession();

        if (cancelled) {
          return;
        }

        const user = session?.user;

        if (!user) {
          throw new Error("Authentication succeeded but no user was returned.");
        }

        if (user.role === AUTH_ROLES.ADMIN || user.role === "admin") {
          navigate("/admin/dashboard", {
            replace: true,
          });
          return;
        }

        if (
          user.status === ACCOUNT_STATUS.ACTIVE &&
          isActiveUserRole(user.role)
        ) {
          navigate("/dashboard", {
            replace: true,
          });
          return;
        }

        if (user.status === ACCOUNT_STATUS.PENDING) {
          navigate("/login?error=account_pending", {
            replace: true,
          });
          return;
        }

        throw new Error(
          "Your ReLeaf account is not currently eligible for access.",
        );
      } catch (err) {
        if (cancelled) {
          return;
        }

        setError(err?.message || "Unable to complete sign in.");
      }
    }

    completeLogin();

    return () => {
      cancelled = true;
    };
  }, [navigate, refreshSession]);

  return <CallbackLoader error={Boolean(error)} />;
}
