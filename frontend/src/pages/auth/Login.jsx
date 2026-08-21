// src/pages/auth/Login.jsx

import {
  useState,
} from "react";

import {
  useSearchParams,
} from "react-router-dom";

import {
  startGoogleLogin,
} from "../../services/auth.service.js";

const ERROR_MESSAGES = Object.freeze({
  google_auth_failed:
    "Google sign-in could not be completed. Please try again.",

  authentication_failed:
    "We could not complete your sign-in. Please try again.",

  invalid_account_status:
    "Your account could not be verified. Please contact support.",

  account_pending:
    "Your registration is still waiting for Admin approval.",

  account_suspended:
    "Your account is currently suspended.",

  account_rejected:
    "Your registration was rejected. You can continue with resubmission.",
});

function getErrorMessage(errorCode) {
  if (!errorCode) {
    return null;
  }

  return (
    ERROR_MESSAGES[errorCode] ||
    "We could not complete your sign-in. Please try again."
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M21.35 12.23c0-.72-.06-1.42-.18-2.09H12v3.95h5.22a4.46 4.46 0 0 1-1.94 2.93v2.44h3.14c1.84-1.69 2.93-4.18 2.93-7.23Z"
      />

      <path
        fill="#34A853"
        d="M12 21.8c2.63 0 4.84-.87 6.45-2.34l-3.14-2.44c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.52A9.74 9.74 0 0 0 12 21.8Z"
      />

      <path
        fill="#FBBC05"
        d="M6.54 13.91A5.85 5.85 0 0 1 6.23 12c0-.66.11-1.3.31-1.91V7.57H3.3A9.76 9.76 0 0 0 2.25 12c0 1.57.38 3.05 1.05 4.43l3.24-2.52Z"
      />

      <path
        fill="#EA4335"
        d="M12 6.06c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.17 14.63 2.2 12 2.2a9.74 9.74 0 0 0-8.7 5.37l3.24 2.52C7.31 7.78 9.46 6.06 12 6.06Z"
      />
    </svg>
  );
}

function LeafMark() {
  return (
    <div
      aria-hidden="true"
      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          d="M20.5 3.5C12.2 3.7 6.2 6.1 4.1 11c-1.2 2.8.1 6.1 3 7.2 2.7 1 5.7-.2 7-2.8"
          strokeLinecap="round"
        />

        <path
          d="M4 20c2.5-4.3 6-7.2 10.8-9.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function Login() {
  const [searchParams] =
    useSearchParams();

  const [isSigningIn, setIsSigningIn] =
    useState(false);

  const errorCode =
    searchParams.get("error");

  const errorMessage =
    getErrorMessage(errorCode);

  function handleGoogleLogin() {
    if (isSigningIn) {
      return;
    }

    setIsSigningIn(true);

    try {
      startGoogleLogin();
    } catch {
      setIsSigningIn(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <section
          aria-labelledby="login-title"
          className="w-full max-w-md"
        >
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col items-center text-center">
              <LeafMark />

              <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                ReLeaf
              </p>

              <h1
                id="login-title"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
              >
                Welcome back
              </h1>

              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600 sm:text-base">
                Sign in with your Google account
                to continue to ReLeaf.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
              >
                {errorMessage}
              </div>
            )}

            <div className="mt-7">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSigningIn}
                aria-busy={isSigningIn}
                className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSigningIn ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600"
                    />

                    <span>
                      Redirecting to Google...
                    </span>
                  </>
                ) : (
                  <>
                    <GoogleIcon />

                    <span>
                      Continue with Google
                    </span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />

              <span className="text-xs font-medium text-slate-400">
                Secure sign-in
              </span>

              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <p className="mt-5 text-center text-xs leading-5 text-slate-500">
              ReLeaf uses Google authentication.
              Your account access is controlled by
              your ReLeaf account status.
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} ReLeaf
          </p>
        </section>
      </div>
    </main>
  );
}