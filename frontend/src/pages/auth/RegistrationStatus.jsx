// src/pages/auth/RegistrationStatus.jsx

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  getRegistrationStatus,
} from "../../services/registration.service.js";

const STATUS_CONFIG = {
  pending: {
    label: "Under review",
    title: "Your registration is under review",
    description:
      "Your registration has been submitted successfully. Our Admin team is reviewing your application.",
    tone: "amber",
  },

  active: {
    label: "Approved",
    title: "Your registration has been approved",
    description:
      "Your ReLeaf account is active. You can now continue to the platform.",
    tone: "emerald",
  },

  rejected: {
    label: "Changes required",
    title: "Your registration needs attention",
    description:
      "Your registration was not approved. Please review the feedback and resubmit your application.",
    tone: "rose",
  },

  suspended: {
    label: "Suspended",
    title: "Your account is currently suspended",
    description:
      "Your ReLeaf account is temporarily unavailable. Please contact the ReLeaf team if you need assistance.",
    tone: "slate",
  },
};

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ).format(date);
}

function formatRole(role) {
  if (!role) {
    return "—";
  }

  const labels = {
    industry: "Industry",
    recycler: "Recycler",
    buyer: "Buyer",
    admin: "Admin",
  };

  return (
    labels[role] ||
    role
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) =>
        char.toUpperCase(),
      )
  );
}

function StatusIcon({ status }) {
  if (status === "active") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-7 w-7"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m5 12 4 4L19 6"
        />
      </svg>
    );
  }

  if (status === "rejected") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-7 w-7"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v4"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 17h.01"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10.3 3.8 2.7 17a2 2 0 0 0 1.73 3h15.14a2 2 0 0 0 1.73-3L13.7 3.8a2 2 0 0 0-3.4 0Z"
        />
      </svg>
    );
  }

  if (status === "suspended") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="h-7 w-7"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v18"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 7h14"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 17h14"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-7 w-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6l4 2"
      />
      <circle
        cx="12"
        cy="12"
        r="9"
      />
    </svg>
  );
}

function StatusBadge({ status }) {
  const config =
    STATUS_CONFIG[status] ||
    STATUS_CONFIG.pending;

  const classes = {
    amber:
      "bg-amber-50 text-amber-700 ring-amber-600/20",

    emerald:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20",

    rose:
      "bg-rose-50 text-rose-700 ring-rose-600/20",

    slate:
      "bg-slate-100 text-slate-700 ring-slate-500/20",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
        classes[config.tone]
      }`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {config.label}
    </span>
  );
}

function StatusProgress({ status }) {
  const steps = [
    {
      label: "Submitted",
      completed: true,
    },
    {
      label: "Review",
      completed:
        status === "active" ||
        status === "rejected" ||
        status === "suspended",
      current:
        status === "pending",
    },
    {
      label: "Decision",
      completed:
        status === "active" ||
        status === "rejected",
      current:
        status === "pending",
    },
    {
      label:
        status === "rejected"
          ? "Resubmission"
          : "Approved",
      completed:
        status === "active",
      current:
        status === "rejected",
    },
  ];

  return (
    <div className="mt-8">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
        Registration progress
      </p>

      <div className="mt-5 grid grid-cols-4 gap-2">
        {steps.map((step, index) => (
          <div
            key={step.label}
            className="relative"
          >
            <div className="flex items-center">
              <div
                className={[
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                  step.completed
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : step.current
                      ? "border-amber-500 bg-amber-50 text-amber-700"
                      : "border-slate-200 bg-white text-slate-400",
                ].join(" ")}
              >
                {step.completed ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4 10 4 4 8-8"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>

              {index <
                steps.length - 1 && (
                <div
                  className={[
                    "ml-2 h-px flex-1",
                    steps[index + 1]
                      .completed ||
                    step.completed
                      ? "bg-emerald-200"
                      : "bg-slate-200",
                  ].join(" ")}
                />
              )}
            </div>

            <p className="mt-2 text-[11px] font-medium text-slate-500">
              {step.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-12">
        <section
          aria-live="polite"
          aria-busy="true"
          className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <span
              aria-hidden="true"
              className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald-600"
            />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Loading registration status
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Checking the latest information about
            your application.
          </p>
        </section>
      </div>
    </main>
  );
}

function ErrorState({
  message,
  onRetry,
}) {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-7 w-7"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v4"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 17h.01"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.3 3.8 2.7 17a2 2 0 0 0 1.73 3h15.14a2 2 0 0 0 1.73-3L13.7 3.8a2 2 0 0 0-3.4 0Z"
              />
            </svg>
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Unable to load your status
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {message}
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            Try again
          </button>
        </section>
      </div>
    </main>
  );
}

export default function RegistrationStatus() {
  const navigate = useNavigate();

  const [registration, setRegistration] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const loadStatus = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        const data =
          await getRegistrationStatus();

        setRegistration(data);
      } catch (requestError) {
        setError(
          requestError?.message ||
            "Unable to load your registration status.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const status =
    registration?.status || "pending";

  const config = useMemo(
    () =>
      STATUS_CONFIG[status] ||
      STATUS_CONFIG.pending,
    [status],
  );

  if (loading) {
    return <LoadingState />;
  }

  if (error && !registration) {
    return (
      <ErrorState
        message={error}
        onRetry={() =>
          loadStatus()
        }
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5"
            aria-label="ReLeaf home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 4c-6.5.2-11.1 2.1-13.5 5.7C4.4 12.8 5.7 17.1 10 18c4.4.9 8.2-2.2 8.5-7.4"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 20c2.2-4.2 5.3-7.2 10-10"
                />
              </svg>
            </span>

            <span className="text-lg font-bold tracking-tight text-slate-900">
              ReLeaf
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {registration?.contact?.email && (
              <span className="hidden text-sm text-slate-500 sm:block">
                {registration.contact.email}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Page heading */}
        <div className="mb-8">
          <p className="text-sm font-semibold text-emerald-700">
            Registration
          </p>

          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Registration status
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                Track the current review status of
                your ReLeaf registration.
              </p>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={() =>
                loadStatus({
                  silent: true,
                })
              }
              className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={[
                  "h-4 w-4",
                  refreshing
                    ? "animate-spin"
                    : "",
                ].join(" ")}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 11a8.1 8.1 0 0 0-14.9-4M4 5v4h4"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 13a8.1 8.1 0 0 0 14.9 4M20 19v-4h-4"
                />
              </svg>

              {refreshing
                ? "Refreshing..."
                : "Refresh status"}
            </button>
          </div>
        </div>

        {/* Non-blocking refresh error */}
        {error && registration && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            {error}
          </div>
        )}

        {/* Status card */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div
                  className={[
                    "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
                    config.tone === "emerald"
                      ? "bg-emerald-50 text-emerald-600"
                      : config.tone === "amber"
                        ? "bg-amber-50 text-amber-600"
                        : config.tone === "rose"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-slate-100 text-slate-600",
                  ].join(" ")}
                >
                  <StatusIcon
                    status={status}
                  />
                </div>

                <div>
                  <StatusBadge
                    status={status}
                  />

                  <h2 className="mt-3 text-xl font-bold text-slate-950 sm:text-2xl">
                    {config.title}
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    {config.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Registration details */}
            <div className="mt-8 grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <Detail
                label="Role"
                value={formatRole(
                  registration?.role,
                )}
              />

              <Detail
                label="Company"
                value={
                  registration?.company
                    ?.name || "—"
                }
              />

              <Detail
                label="Submitted"
                value={formatDate(
                  registration?.createdAt,
                )}
              />

              <Detail
                label="Last updated"
                value={formatDate(
                  registration?.updatedAt,
                )}
              />
            </div>

            <StatusProgress
              status={status}
            />
          </div>

          {/* Rejection details */}
          {status === "rejected" &&
            registration?.approval
              ?.rejectionReason && (
              <div className="border-t border-rose-100 bg-rose-50/60 p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-600">
                  Admin feedback
                </p>

                <p className="mt-3 text-sm leading-7 text-rose-950">
                  {
                    registration
                      .approval
                      .rejectionReason
                  }
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Detail
                    label="Reviewed"
                    value={formatDate(
                      registration
                        ?.approval
                        ?.reviewedAt,
                    )}
                    light
                  />

                  <Detail
                    label="Previous resubmissions"
                    value={
                      registration
                        ?.approval
                        ?.resubmissionCount ??
                      0
                    }
                    light
                  />
                </div>
              </div>
            )}

          {/* Actions */}
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {status === "rejected"
                  ? "Ready to update your application?"
                  : status === "active"
                    ? "Your account is ready."
                    : "We'll keep your application updated."}
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                {status === "rejected"
                  ? "Update the requested information and submit your application again."
                  : status === "active"
                    ? "Continue to your ReLeaf dashboard."
                    : "You can refresh this page to check for the latest status."}
              </p>
            </div>

            {status === "rejected" ? (
              <Link
                to="/register?mode=resubmit"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                Review & resubmit
              </Link>
            ) : status === "active" ? (
              <button
                type="button"
                onClick={() =>
                  navigate("/")
                }
                className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                Go to dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  loadStatus({
                    silent: true,
                  })
                }
                disabled={refreshing}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Check again
              </button>
            )}
          </div>
        </section>

        {/* Contact information */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex gap-3">
            <div className="mt-0.5 text-slate-400">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 11v5"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8h.01"
                />
              </svg>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Registration information
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Registration ID:{" "}
                <span className="font-mono text-slate-600">
                  {registration?.id ||
                    "—"}
                </span>
              </p>

              {registration?.contact
                ?.personName && (
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Contact:{" "}
                  {registration.contact.personName}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Detail({
  label,
  value,
  light = false,
}) {
  return (
    <div
      className={[
        "rounded-2xl border p-4",
        light
          ? "border-rose-200 bg-white/70"
          : "border-slate-100 bg-slate-50/70",
      ].join(" ")}
    >
      <p
        className={[
          "text-xs font-medium",
          light
            ? "text-rose-500"
            : "text-slate-400",
        ].join(" ")}
      >
        {label}
      </p>

      <p
        className={[
          "mt-1.5 truncate text-sm font-semibold",
          light
            ? "text-rose-950"
            : "text-slate-800",
        ].join(" ")}
        title={String(value)}
      >
        {value}
      </p>
    </div>
  );
}