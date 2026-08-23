// src/pages/auth/RegistrationStatus.jsx

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getRegistrationStatus } from "../../services/registration.service.js";

const STATUS_CONFIG = {
  pending: {
    label: "Under review",
    title: "Your registration is under review",
    description:
      "Your application has been submitted successfully. Our Admin team is reviewing the information you provided.",
    tone: "amber",
    icon: "pending",
  },

  active: {
    label: "Approved",
    title: "Your registration is approved",
    description:
      "Your ReLeaf account is active and ready. You can now continue to your workspace.",
    tone: "emerald",
    icon: "active",
  },

  rejected: {
    label: "Changes required",
    title: "Your registration needs attention",
    description:
      "Your application was not approved. Review the Admin feedback below and update your application.",
    tone: "rose",
    icon: "rejected",
  },

  suspended: {
    label: "Suspended",
    title: "Your account is currently suspended",
    description:
      "Your ReLeaf account is temporarily unavailable. Please contact the ReLeaf team if you need assistance.",
    tone: "slate",
    icon: "suspended",
  },
};

const TONE_STYLES = {
  amber: {
    icon: "bg-amber-50 text-amber-600 ring-amber-100",
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    accent: "bg-amber-500",
    line: "bg-amber-200",
  },

  emerald: {
    icon: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    accent: "bg-emerald-600",
    line: "bg-emerald-200",
  },

  rose: {
    icon: "bg-rose-50 text-rose-600 ring-rose-100",
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    accent: "bg-rose-500",
    line: "bg-rose-200",
  },

  slate: {
    icon: "bg-slate-100 text-slate-600 ring-slate-200",
    badge: "bg-slate-100 text-slate-700 ring-slate-500/20",
    accent: "bg-slate-600",
    line: "bg-slate-200",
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

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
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
    String(role)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

function LeafMark({ size = "default" }) {
  const sizeClasses =
    size === "small" ? "h-9 w-9 rounded-xl" : "h-10 w-10 rounded-xl";

  const iconClasses = size === "small" ? "h-5 w-5" : "h-5 w-5";

  return (
    <span
      aria-hidden="true"
      className={[
        "flex items-center justify-center",
        "bg-emerald-600 text-white",
        "shadow-[0_6px_18px_rgba(5,150,105,0.18)]",
        sizeClasses,
      ].join(" ")}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className={iconClasses}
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
        <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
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
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4" />

        <path strokeLinecap="round" strokeLinejoin="round" d="M12 17h.01" />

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
        <circle cx="12" cy="12" r="9" />

        <path strokeLinecap="round" d="M8 8l8 8" />

        <path strokeLinecap="round" d="M16 8l-8 8" />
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
      <circle cx="12" cy="12" r="9" />

      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </svg>
  );
}

function RefreshIcon({ spinning = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      className={["h-4 w-4", spinning ? "animate-spin" : ""].join(" ")}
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
  );
}

function ArrowRightIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      className="h-4 w-4"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />

      <path strokeLinecap="round" strokeLinejoin="round" d="m13 6 6 6-6 6" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="9" />

      <path strokeLinecap="round" d="M12 11v5" />

      <path strokeLinecap="round" d="M12 8h.01" />
    </svg>
  );
}

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  const styles = TONE_STYLES[config.tone] || TONE_STYLES.amber;

  return (
    <span
      className={[
        "inline-flex items-center gap-2",
        "rounded-full px-3 py-1.5",
        "text-xs font-bold",
        "ring-1 ring-inset",
        styles.badge,
      ].join(" ")}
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
      current: false,
    },
    {
      label: "Review",
      completed:
        status === "active" || status === "rejected" || status === "suspended",
      current: status === "pending",
    },
    {
      label: "Decision",
      completed: status === "active" || status === "rejected",
      current: false,
    },
    {
      label: status === "rejected" ? "Resubmission" : "Approved",
      completed: status === "active",
      current: status === "rejected",
    },
  ];

  return (
    <section className="mt-8 border-t border-slate-100 pt-7">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
            Application journey
          </p>

          <p className="mt-1 text-sm font-semibold text-slate-800">
            Registration progress
          </p>
        </div>

        <span className="hidden text-xs text-slate-400 sm:block">
          ReLeaf verification process
        </span>
      </div>

      <div className="mt-6 hidden sm:block">
        <div className="relative flex items-start justify-between">
          <div className="absolute left-4 right-4 top-4 h-px bg-slate-200" />

          <div
            className={[
              "absolute left-4 top-4 h-px bg-emerald-200",
              status === "pending"
                ? "w-0"
                : status === "rejected" || status === "suspended"
                  ? "w-[66%]"
                  : "w-full",
            ].join(" ")}
          />

          {steps.map((step) => (
            <div
              key={step.label}
              className="relative z-10 flex w-1/4 flex-col items-center"
            >
              <div
                className={[
                  "flex h-9 w-9 items-center justify-center rounded-full border",
                  "text-xs font-bold shadow-sm",
                  step.completed
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : step.current
                      ? "border-amber-400 bg-white text-amber-600 ring-4 ring-amber-50"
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
                  steps.indexOf(step) + 1
                )}
              </div>

              <p
                className={[
                  "mt-3 text-xs font-semibold",
                  step.completed || step.current
                    ? "text-slate-800"
                    : "text-slate-400",
                ].join(" ")}
              >
                {step.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:hidden">
        {steps.map((step, index) => (
          <div
            key={step.label}
            className={[
              "rounded-xl border p-3",
              step.completed
                ? "border-emerald-100 bg-emerald-50/60"
                : step.current
                  ? "border-amber-100 bg-amber-50/60"
                  : "border-slate-100 bg-slate-50",
            ].join(" ")}
          >
            <div className="flex items-center gap-2">
              <span
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-full",
                  "text-[10px] font-bold",
                  step.completed
                    ? "bg-emerald-600 text-white"
                    : step.current
                      ? "bg-amber-100 text-amber-700"
                      : "bg-white text-slate-400 ring-1 ring-slate-200",
                ].join(" ")}
              >
                {step.completed ? "✓" : index + 1}
              </span>

              <span className="text-xs font-semibold text-slate-700">
                {step.label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Detail({ label, value, light = false }) {
  return (
    <div
      className={[
        "rounded-2xl border p-4 transition",
        light
          ? "border-rose-200 bg-white/70"
          : "border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-white",
      ].join(" ")}
    >
      <p
        className={[
          "text-[11px] font-bold uppercase tracking-[0.08em]",
          light ? "text-rose-500" : "text-slate-400",
        ].join(" ")}
      >
        {label}
      </p>

      <p
        className={[
          "mt-2 truncate text-sm font-semibold",
          light ? "text-rose-950" : "text-slate-800",
        ].join(" ")}
        title={String(value)}
      >
        {value}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <main className="min-h-screen bg-[#f6f8f7]">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-12">
        <section
          aria-live="polite"
          aria-busy="true"
          className={[
            "w-full max-w-md rounded-3xl border",
            "border-slate-200 bg-white p-8 text-center",
            "shadow-[0_20px_60px_rgba(15,23,42,0.06)]",
          ].join(" ")}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <span
              aria-hidden="true"
              className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald-600"
            />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            ReLeaf
          </p>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-950">
            Checking your registration
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
            We are securely retrieving the latest information about your
            application.
          </p>

          <div className="mx-auto mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-500" />
          </div>
        </section>
      </div>
    </main>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <main className="min-h-screen bg-[#f6f8f7]">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-12">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-7 w-7"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4" />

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

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-rose-600">
            Something went wrong
          </p>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-950">
            Unable to load your status
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">{message}</p>

          <button
            type="button"
            onClick={onRetry}
            className={[
              "mt-6 inline-flex h-11 items-center justify-center",
              "gap-2 rounded-xl bg-emerald-600 px-5",
              "text-sm font-bold text-white",
              "shadow-sm transition",
              "hover:bg-emerald-700 hover:shadow-md",
              "focus:outline-none focus-visible:ring-2",
              "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
            ].join(" ")}
          >
            <RefreshIcon />
            Try again
          </button>
        </section>
      </div>
    </main>
  );
}

export default function RegistrationStatus() {
  const navigate = useNavigate();

  const [registration, setRegistration] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const [refreshing, setRefreshing] = useState(false);

  const loadStatus = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const data = await getRegistrationStatus();

      setRegistration(data);
    } catch (requestError) {
      setError(
        requestError?.message || "Unable to load your registration status.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const status = registration?.status || "pending";

  const config = useMemo(
    () => STATUS_CONFIG[status] || STATUS_CONFIG.pending,
    [status],
  );

  const tone = TONE_STYLES[config.tone] || TONE_STYLES.amber;

  if (loading) {
    return <LoadingState />;
  }

  if (error && !registration) {
    return <ErrorState message={error} onRetry={() => loadStatus()} />;
  }

  const isActive = status === "active";
  const isRejected = status === "rejected";

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-3"
            aria-label="ReLeaf home"
          >
            <LeafMark size="small" />

            <div>
              <span className="block text-[17px] font-bold tracking-tight text-slate-950">
                ReLeaf
              </span>

              <span className="hidden text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-700 sm:block">
                Sustainable recovery platform
              </span>
            </div>
          </Link>

          {registration?.contact?.email && (
            <div className="hidden max-w-xs text-right sm:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Registered account
              </p>

              <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">
                {registration.contact.email}
              </p>
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                Registration
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Registration status
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                Track your application and see the latest verification decision
                from the ReLeaf Admin team.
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
              className={[
                "inline-flex h-10 items-center justify-center",
                "gap-2 self-start rounded-xl border",
                "border-slate-200 bg-white px-4",
                "text-sm font-bold text-slate-700",
                "shadow-sm transition",
                "hover:border-slate-300 hover:bg-slate-50",
                "hover:shadow",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                "disabled:cursor-not-allowed disabled:opacity-60",
                "sm:self-auto",
              ].join(" ")}
            >
              <RefreshIcon spinning={refreshing} />

              {refreshing ? "Refreshing..." : "Refresh status"}
            </button>
          </div>

          {error && registration && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800"
            >
              <span className="mt-0.5">
                <InfoIcon />
              </span>

              <div>
                <p className="font-bold">Latest refresh was unsuccessful</p>

                <p className="mt-0.5 text-xs leading-5 text-amber-700">
                  {error}
                </p>
              </div>
            </div>
          )}

          <section
            className={[
              "overflow-hidden rounded-[28px] border",
              "border-slate-200 bg-white",
              "shadow-[0_20px_70px_rgba(15,23,42,0.07)]",
            ].join(" ")}
          >
            <div
              className={[
                "relative overflow-hidden",
                "border-b border-slate-100",
                "p-6 sm:p-8 lg:p-10",
              ].join(" ")}
            >
              <div
                aria-hidden="true"
                className={[
                  "absolute right-0 top-0 h-40 w-40",
                  "translate-x-1/3 -translate-y-1/3",
                  "rounded-full opacity-50 blur-3xl",
                  config.tone === "emerald"
                    ? "bg-emerald-100"
                    : config.tone === "amber"
                      ? "bg-amber-100"
                      : config.tone === "rose"
                        ? "bg-rose-100"
                        : "bg-slate-200",
                ].join(" ")}
              />

              <div className="relative flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4 sm:gap-5">
                  <div
                    className={[
                      "flex h-16 w-16 shrink-0 items-center justify-center",
                      "rounded-2xl ring-1",
                      tone.icon,
                    ].join(" ")}
                  >
                    <StatusIcon status={status} />
                  </div>

                  <div className="min-w-0">
                    <StatusBadge status={status} />

                    <h2 className="mt-3 max-w-2xl text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                      {config.title}
                    </h2>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                      {config.description}
                    </p>
                  </div>
                </div>

                <div className="hidden shrink-0 rounded-2xl border border-slate-100 bg-white/80 px-4 py-3 text-right shadow-sm lg:block">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Current status
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {config.label}
                  </p>
                </div>
              </div>

              <div className="relative mt-8 grid gap-3 border-t border-slate-100 pt-7 sm:grid-cols-2 lg:grid-cols-4">
                <Detail label="Role" value={formatRole(registration?.role)} />

                <Detail
                  label="Company"
                  value={registration?.company?.name || "—"}
                />

                <Detail
                  label="Submitted"
                  value={formatDate(registration?.createdAt)}
                />

                <Detail
                  label="Last updated"
                  value={formatDate(registration?.updatedAt)}
                />
              </div>

              <StatusProgress status={status} />
            </div>

            {isRejected && registration?.approval?.rejectionReason && (
              <div className="border-b border-rose-100 bg-rose-50/60 p-6 sm:p-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600 shadow-sm ring-1 ring-rose-100">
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

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-600">
                      Admin feedback
                    </p>

                    <p className="mt-2 text-sm font-medium leading-7 text-rose-950">
                      {registration.approval.rejectionReason}
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Detail
                        label="Reviewed"
                        value={formatDate(registration?.approval?.reviewedAt)}
                        light
                      />

                      <Detail
                        label="Previous resubmissions"
                        value={registration?.approval?.resubmissionCount ?? 0}
                        light
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-5 bg-slate-50/80 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isRejected
                    ? "Ready to update your application?"
                    : isActive
                      ? "Your account is ready."
                      : "We'll keep your application updated."}
                </p>

                <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                  {isRejected
                    ? "Review the Admin feedback, update the requested information, and submit your application again."
                    : isActive
                      ? "Your registration has been approved. Continue to your ReLeaf workspace."
                      : "Refresh this page whenever you want to check for the latest registration decision."}
                </p>
              </div>

              <div className="shrink-0">
                {isRejected ? (
                  <Link
                    to="/register?mode=resubmit"
                    className={[
                      "inline-flex h-11 items-center justify-center",
                      "gap-2 rounded-xl bg-emerald-600 px-5",
                      "text-sm font-bold text-white",
                      "shadow-sm transition",
                      "hover:bg-emerald-700 hover:shadow-md",
                      "focus:outline-none focus-visible:ring-2",
                      "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                    ].join(" ")}
                  >
                    Review & resubmit
                    <ArrowRightIcon />
                  </Link>
                ) : isActive ? (
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className={[
                      "inline-flex h-11 items-center justify-center",
                      "gap-2 rounded-xl bg-emerald-600 px-5",
                      "text-sm font-bold text-white",
                      "shadow-sm transition",
                      "hover:bg-emerald-700 hover:shadow-md",
                      "focus:outline-none focus-visible:ring-2",
                      "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                    ].join(" ")}
                  >
                    Go to dashboard
                    <ArrowRightIcon />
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
                    className={[
                      "inline-flex h-11 items-center justify-center",
                      "gap-2 rounded-xl border",
                      "border-slate-200 bg-white px-5",
                      "text-sm font-bold text-slate-700",
                      "shadow-sm transition",
                      "hover:border-slate-300 hover:bg-slate-50",
                      "focus:outline-none focus-visible:ring-2",
                      "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                      "disabled:cursor-not-allowed disabled:opacity-60",
                    ].join(" ")}
                  >
                    <RefreshIcon spinning={refreshing} />
                    Check again
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-100">
                <InfoIcon />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">
                  Registration information
                </p>

                <div className="mt-2 space-y-1">
                  <p className="text-xs leading-5 text-slate-500">
                    Registration ID:{" "}
                    <span className="font-mono font-medium text-slate-700">
                      {registration?.id || "—"}
                    </span>
                  </p>

                  {registration?.contact?.personName && (
                    <p className="text-xs leading-5 text-slate-500">
                      Contact person:{" "}
                      <span className="font-medium text-slate-700">
                        {registration.contact.personName}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <footer className="py-8 text-center">
            <p className="text-xs text-slate-400">
              ReLeaf · Sustainable recovery platform
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}
