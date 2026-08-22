// src/pages/auth/AuthCallback.jsx

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  useAuth,
} from "../../context/AuthContext.jsx";

import {
  AUTH_ROLES,
  ACCOUNT_STATUS,
  isActiveUserRole,
} from "../../utils/constants.js";

function CallbackLoader({
  error = false,
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-4">
      <div className="flex min-h-screen items-center justify-center">
        <section
          aria-live="polite"
          aria-busy={!error}
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
            {error ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-6 w-6 text-red-600"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v4m0 4h.01M10.3 3.7l-7.1 12.2A2 2 0 0 0 4.9 19h14.2a2 2 0 0 0 1.7-3.1L13.7 3.7a2 2 0 0 0-3.4 0Z"
                />
              </svg>
            ) : (
              <span
                aria-hidden="true"
                className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
              />
            )}
          </div>

          <h1 className="mt-5 text-lg font-semibold text-slate-900">
            {error
              ? "Sign in could not be completed"
              : "Completing sign in"}
          </h1>

          <p className="mt-2 text-sm leading-5 text-slate-600">
            {error
              ? "We could not establish your ReLeaf session. Please try again."
              : "Please wait while we securely establish your ReLeaf session."}
          </p>
        </section>
      </div>
    </main>
  );
}

export default function AuthCallback() {
  const navigate =
    useNavigate();

  const {
    refreshSession,
  } = useAuth();

  const handledRef =
    useRef(false);

  const [
    error,
    setError,
  ] = useState(false);

  useEffect(() => {
    if (handledRef.current) {
      return;
    }

    handledRef.current = true;

    let mounted = true;

    async function completeGoogleLogin() {
      try {
        /*
         * ----------------------------------------------------
         * THIS IS THE IMPORTANT PART
         * ----------------------------------------------------
         *
         * The backend Google callback has already:
         *
         * 1. authenticated Google
         * 2. created the ReLeaf session
         * 3. set the refresh cookie
         * 4. redirected the browser here
         *
         * Now explicitly restore the frontend session.
         */
        const session =
          await refreshSession();

        if (!mounted) {
          return;
        }

        const loggedInUser =
          session?.user;

        if (!loggedInUser) {
          throw new Error(
            "No authenticated user returned.",
          );
        }

        /*
         * ----------------------------------------------------
         * ADMIN
         * ----------------------------------------------------
         */
        if (
          loggedInUser.role ===
          AUTH_ROLES.ADMIN
        ) {
          navigate(
            "/admin/dashboard",
            {
              replace: true,
            },
          );

          return;
        }

        /*
         * ----------------------------------------------------
         * ACTIVE USER
         * ----------------------------------------------------
         */
        if (
          loggedInUser.status ===
            ACCOUNT_STATUS.ACTIVE &&
          isActiveUserRole(
            loggedInUser.role,
          )
        ) {
          navigate(
            "/",
            {
              replace: true,
            },
          );

          return;
        }

        /*
         * ----------------------------------------------------
         * PENDING
         * ----------------------------------------------------
         */
        if (
          loggedInUser.status ===
          ACCOUNT_STATUS.PENDING
        ) {
          navigate(
            "/login?error=account_pending",
            {
              replace: true,
            },
          );

          return;
        }

        /*
         * ----------------------------------------------------
         * REJECTED
         * ----------------------------------------------------
         */
        if (
          loggedInUser.status ===
          ACCOUNT_STATUS.REJECTED
        ) {
          navigate(
            "/register?mode=resubmit",
            {
              replace: true,
            },
          );

          return;
        }

        /*
         * ----------------------------------------------------
         * SUSPENDED
         * ----------------------------------------------------
         */
        if (
          loggedInUser.status ===
          ACCOUNT_STATUS.SUSPENDED
        ) {
          navigate(
            "/login?error=account_suspended",
            {
              replace: true,
            },
          );

          return;
        }

        /*
         * ----------------------------------------------------
         * UNKNOWN STATUS
         * ----------------------------------------------------
         */
        navigate(
          "/login?error=invalid_account_status",
          {
            replace: true,
          },
        );
      } catch (authError) {
        console.error(
          "[AuthCallback] Google session establishment failed:",
          authError,
        );

        if (!mounted) {
          return;
        }

        setError(true);

        window.setTimeout(() => {
          if (!mounted) {
            return;
          }

          navigate(
            "/login?error=authentication_failed",
            {
              replace: true,
            },
          );
        }, 1200);
      }
    }

    completeGoogleLogin();

    return () => {
      mounted = false;
    };
  }, [
    navigate,
    refreshSession,
  ]);

  return (
    <CallbackLoader
      error={error}
    />
  );
}