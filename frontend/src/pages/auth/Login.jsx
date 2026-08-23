import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

import {
  loginWithEmail,
  startGoogleLogin,
} from "../../services/auth.service.js";

const ERROR_MESSAGES = Object.freeze({
  google_auth_failed:
    "Google sign-in could not be completed. Please try again.",
  authentication_failed:
    "We could not complete your sign-in. Please try again.",
  invalid_account_status:
    "Your account could not be verified. Please contact support.",
  account_pending: "Your registration is still waiting for Admin approval.",
  account_suspended: "Your account is currently suspended.",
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
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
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
        d="M12 6.06c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.17 14.63 2.2 12 2.2a9.74 9.74 0 0 0-8.7 5.37l3.24 2.52c1.01-2.31 3.16-4.03 5.7-4.03Z"
      />
    </svg>
  );
}

function LeafMark() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          d="M20.5 3.5C12.2 3.7 6.2 6.1 4.1 11c-1.2 2.8.1 6.1 3 7.2 2.7 1 5.7-.2 7-2.8"
          strokeLinecap="round"
        />
        <path d="M4 20c2.5-4.3 6-7.2 10.8-9.2" strokeLinecap="round" />
      </svg>

      <span
        aria-hidden="true"
        className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-emerald-400"
      />
    </div>
  );
}

function FieldLabel({ htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-semibold text-slate-800"
    >
      {children}
    </label>
  );
}

export default function Login() {
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [isEmailSigningIn, setIsEmailSigningIn] = useState(false);

  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const [formError, setFormError] = useState("");

  const queryError = getErrorMessage(searchParams.get("error"));

  const isSigningIn = isEmailSigningIn || isGoogleSigningIn;

  function extractErrorMessage(error) {
    return (
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "We could not complete your sign-in. Please try again."
    );
  }

  async function handleEmailLogin(event) {
    event.preventDefault();

    if (isSigningIn) {
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setFormError("Please enter your email address.");
      return;
    }

    if (!password) {
      setFormError("Please enter your password.");
      return;
    }

    setFormError("");
    setIsEmailSigningIn(true);

    try {
      await loginWithEmail({
        email: normalizedEmail,
        password,
      });

      window.location.assign("/auth/callback");
    } catch (error) {
      setFormError(extractErrorMessage(error));
    } finally {
      setIsEmailSigningIn(false);
    }
  }

  function handleGoogleLogin() {
    if (isSigningIn) {
      return;
    }

    setFormError("");
    setIsGoogleSigningIn(true);

    try {
      startGoogleLogin();
    } catch (error) {
      setIsGoogleSigningIn(false);
      setFormError(extractErrorMessage(error));
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f6f8f7] px-4 py-8 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-80 w-80 rounded-full bg-emerald-100/50 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-emerald-100/40 blur-3xl" />
      </div>

      <section
        aria-labelledby="login-title"
        className="relative w-full max-w-md"
      >
        <div className="overflow-hidden rounded-4xl border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.09)]">
          <div className="h-1 bg-emerald-600" />

          <div className="p-6 sm:p-9">
            <div className="flex flex-col items-center text-center">
              <LeafMark />

              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-700">
                ReLeaf Platform
              </p>

              <h1
                id="login-title"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Welcome back
              </h1>

              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500 sm:text-[15px]">
                Sign in to securely access your ReLeaf workspace.
              </p>
            </div>

            {(queryError || formError) && (
              <div
                role="alert"
                className="mt-7 rounded-2xl border border-red-100 bg-red-50/80 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
                    <span className="text-sm font-bold">!</span>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-red-900">
                      Sign-in unsuccessful
                    </p>

                    <p className="mt-1 text-xs leading-5 text-red-700">
                      {formError || queryError}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleEmailLogin} className="mt-7 space-y-5">
              <div>
                <FieldLabel htmlFor="email">Email address</FieldLabel>

                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                    strokeWidth={1.8}
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setFormError("");
                    }}
                    placeholder="you@company.com"
                    autoComplete="email"
                    disabled={isSigningIn}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <FieldLabel htmlFor="password">Password</FieldLabel>

                  <button
                    type="button"
                    disabled={isSigningIn}
                    className="text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => {
                      // Password recovery can be connected here
                      // when the reset-password flow is implemented.
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <LockKeyhole
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                    strokeWidth={1.8}
                  />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setFormError("");
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={isSigningIn}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((current) => !current)}
                    disabled={isSigningIn}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSigningIn || !email.trim() || !password}
                aria-busy={isEmailSigningIn}
                className={[
                  "flex min-h-12 w-full items-center justify-center gap-2.5",
                  "rounded-xl bg-emerald-600 px-4 py-3",
                  "text-sm font-bold text-white shadow-sm shadow-emerald-600/20",
                  "transition-all duration-200",
                  "hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                  "active:translate-y-0",
                  "disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:hover:translate-y-0",
                ].join(" ")}
              >
                {isEmailSigningIn ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-white"
                    />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />

              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Or continue with
              </span>

              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSigningIn}
              aria-busy={isGoogleSigningIn}
              className={[
                "group relative flex min-h-12 w-full items-center justify-center gap-3",
                "overflow-hidden rounded-xl border border-slate-300 bg-white px-4 py-3",
                "text-sm font-semibold text-slate-800 shadow-sm",
                "transition-all duration-200",
                "hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50 hover:shadow-md",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                "active:translate-y-0",
                "disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0",
              ].join(" ")}
            >
              {!isGoogleSigningIn && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-slate-50 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />
              )}

              <span className="relative flex items-center justify-center gap-3">
                {isGoogleSigningIn ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600"
                    />

                    <span>Redirecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </>
                )}
              </span>
            </button>

            <div className="mt-7 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              <ShieldCheck
                className="h-3.5 w-3.5"
                strokeWidth={2}
                aria-hidden="true"
              />
              Secure authentication
            </div>

            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3.5">
              <p className="text-center text-xs leading-5 text-slate-500">
                Your credentials are securely handled by ReLeaf. Access depends
                on your ReLeaf account status.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} ReLeaf · Secure environmental marketplace
          platform
        </p>
      </section>
    </main>
  );
}
