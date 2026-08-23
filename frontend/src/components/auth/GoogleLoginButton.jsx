import { useState } from "react";
import { startGoogleLogin } from "../../services/auth.service.js";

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

export default function GoogleLoginButton() {
  const [loading, setLoading] = useState(false);

  function handleClick() {
    if (loading) {
      return;
    }

    setLoading(true);

    try {
      startGoogleLogin();
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-busy={loading}
      className={[
        "group flex min-h-12 w-full items-center justify-center gap-3 rounded-xl",
        "border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800",
        "shadow-sm transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50 hover:shadow-md",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/15",
        "disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0",
      ].join(" ")}
    >
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600"
          />
          <span className="text-slate-600">Redirecting to Google...</span>
        </>
      ) : (
        <>
          <GoogleIcon />
          <span className="transition-colors group-hover:text-slate-950">
            Continue with Google
          </span>
        </>
      )}
    </button>
  );
}
