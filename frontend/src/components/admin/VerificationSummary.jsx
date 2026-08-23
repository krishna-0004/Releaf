// src/components/admin/VerificationSummary.jsx

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { formatVerificationStrength } from "../../utils/registrationVerification.js";

const STATUS_CONFIG = {
  passed: {
    label: "Passed",
    icon: CheckCircle2,
    row: "border-emerald-200/80 bg-emerald-50/40 hover:border-emerald-300",
    iconBox: "bg-emerald-100 text-emerald-700",
    badge: "bg-emerald-100 text-emerald-700",
  },
  review: {
    label: "Review",
    icon: AlertTriangle,
    row: "border-amber-200/80 bg-amber-50/40 hover:border-amber-300",
    iconBox: "bg-amber-100 text-amber-700",
    badge: "bg-amber-100 text-amber-700",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    row: "border-red-200/80 bg-red-50/40 hover:border-red-300",
    iconBox: "bg-red-100 text-red-700",
    badge: "bg-red-100 text-red-700",
  },
  not_checked: {
    label: "Not checked",
    icon: CircleHelp,
    row: "border-slate-200 bg-slate-50/70 hover:border-slate-300",
    iconBox: "bg-slate-100 text-slate-600",
    badge: "bg-slate-100 text-slate-600",
  },
};

const STRENGTH_CONFIG = {
  strong: {
    label: "Strong",
    description: "The configured checks are consistently satisfied.",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  moderate: {
    label: "Moderate",
    description:
      "Most checks are satisfied, but some evidence needs attention.",
    className: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  limited: {
    label: "Limited",
    description: "Only part of the expected evidence could be confirmed.",
    className: "bg-orange-50 text-orange-700 ring-orange-600/20",
  },
  insufficient: {
    label: "Insufficient",
    description:
      "There is not enough evidence to support an automated assessment.",
    className: "bg-slate-100 text-slate-700 ring-slate-500/20",
  },
};

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Not available";
  }

  if (typeof value === "object") {
    if ("value" in value) {
      const numericValue = value.value ?? "—";
      const unit = value.unit ? ` ${value.unit}` : "";
      return `${numericValue}${unit}`;
    }

    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

function StatusIcon({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.not_checked;
  const Icon = config.icon;

  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${config.iconBox}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

function VerificationCheck({ check, expanded, onToggle }) {
  const config = STATUS_CONFIG[check.status] || STATUS_CONFIG.not_checked;

  return (
    <div
      className={`overflow-hidden rounded-xl border transition-all duration-200 ${config.row}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-inset"
      >
        <StatusIcon status={check.status} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">
              {check.label}
            </p>

            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${config.badge}`}
            >
              {config.label}
            </span>

            {check.importance === "critical" && (
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
                Important
              </span>
            )}
          </div>

          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
            {check.reason}
          </p>
        </div>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors group-hover:bg-white/70 group-hover:text-slate-600">
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-current/10 bg-white/80 px-4 py-4">
          <div className="grid gap-3 md:grid-cols-2">
            <ValueCard label="Registration" value={check.registrationValue} />
            <ValueCard label="Document" value={check.documentValue} />
          </div>

          {typeof check.confidence === "number" && check.confidence > 0 && (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-slate-500">Comparison confidence</span>
                <span className="font-semibold text-slate-700">
                  {Math.round(check.confidence * 100)}%
                </span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-slate-400 transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, check.confidence * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ValueCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
      <p className="mt-1.5 whitespace-pre-wrap wrap-break-word text-sm font-medium leading-5 text-slate-800">
        {formatValue(value)}
      </p>
    </div>
  );
}

export default function VerificationSummary({ verification, onOpenDocument }) {
  if (!verification) {
    return null;
  }

  const strength =
    STRENGTH_CONFIG[verification.strength] || STRENGTH_CONFIG.insufficient;

  const summary = verification.summary;

  const failedChecks = verification.checks.filter(
    (check) => check.status === "failed",
  );

  const reviewChecks = verification.checks.filter(
    (check) => check.status === "review",
  );

  const decisionConfig = {
    failed: {
      title: "Attention required",
      icon: XCircle,
      wrapper: "border-red-200 bg-red-50/80",
      iconClass: "text-red-600",
    },
    review: {
      title: "Manual review recommended",
      icon: AlertTriangle,
      wrapper: "border-amber-200 bg-amber-50/80",
      iconClass: "text-amber-600",
    },
    passed: {
      title: "Configured checks passed",
      icon: CheckCircle2,
      wrapper: "border-emerald-200 bg-emerald-50/80",
      iconClass: "text-emerald-600",
    },
  };

  const decision = decisionConfig[verification.status] || decisionConfig.review;

  const DecisionIcon = decision.icon;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-linear-to-b from-slate-50 to-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-950">
                Document verification
              </p>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Deterministic checks compare the applicant&apos;s registration
                data with information extracted from the submitted document.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex w-fit shrink-0 items-center rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${strength.className}`}
            title={strength.description}
          >
            {formatVerificationStrength(verification.strength)} verification
            strength
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <p className="text-3xl font-bold tracking-tight text-slate-950">
                {summary.passed}
                <span className="text-xl font-semibold text-slate-400">
                  {" "}
                  / {summary.total}
                </span>
              </p>

              <p className="pb-1 text-sm font-medium text-slate-500">
                checks passed
              </p>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
                style={{
                  width: `${Math.max(0, Math.min(100, verification.score))}%`,
                }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500">
                Verification coverage
              </span>
              <span className="font-bold text-slate-700">
                {verification.score}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <Metric label="Passed" value={summary.passed} tone="emerald" />
            <Metric label="Review" value={summary.review} tone="amber" />
            <Metric label="Failed" value={summary.failed} tone="red" />

            {summary.notChecked > 0 && (
              <Metric
                label="Unchecked"
                value={summary.notChecked}
                tone="slate"
              />
            )}
          </div>
        </div>

        <div
          className={`mt-5 rounded-xl border p-4 shadow-sm ${decision.wrapper}`}
        >
          <div className="flex gap-3">
            <DecisionIcon
              className={`mt-0.5 h-5 w-5 shrink-0 ${decision.iconClass}`}
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">
                {decision.title}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {verification.recommendation}
              </p>
            </div>
          </div>
        </div>

        {failedChecks.length > 0 && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50/70 p-4">
            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
                <XCircle className="h-4 w-4" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-red-900">
                  {failedChecks.length} issue
                  {failedChecks.length !== 1 ? "s" : ""} found
                </p>

                <div className="mt-2 space-y-2">
                  {failedChecks.map((check) => (
                    <div
                      key={check.id}
                      className="rounded-lg border border-red-200/80 bg-white p-3 shadow-sm"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {check.label}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {check.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {reviewChecks.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>

              <div>
                <p className="text-sm font-bold text-amber-900">
                  {reviewChecks.length} check
                  {reviewChecks.length !== 1 ? "s" : ""} need
                  {reviewChecks.length === 1 ? "s" : ""} manual review
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Missing or ambiguous evidence should be checked against the
                  original document.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Verification checklist
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Select a check to see the exact values used for the comparison.
              </p>
            </div>

            {onOpenDocument && (
              <button
                type="button"
                onClick={onOpenDocument}
                className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
              >
                Review original
              </button>
            )}
          </div>

          <VerificationChecklist checks={verification.checks} />
        </div>

        <div className="mt-6 flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <CircleHelp
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
            aria-hidden="true"
          />

          <p className="text-xs leading-5 text-slate-500">
            These results are decision-support signals, not government
            verification and not an automatic approval recommendation. The Admin
            remains responsible for the final decision.
          </p>
        </div>
      </div>
    </section>
  );
}

function VerificationChecklist({ checks }) {
  const [expandedId, setExpandedId] = useState(
    checks.find((check) => check.status === "failed")?.id ||
      checks.find((check) => check.status === "review")?.id ||
      null,
  );

  return (
    <div className="space-y-2.5">
      {checks.map((check) => (
        <VerificationCheck
          key={check.id}
          check={check}
          expanded={expandedId === check.id}
          onToggle={() =>
            setExpandedId((current) => (current === check.id ? null : check.id))
          }
        />
      ))}
    </div>
  );
}

function Metric({ label, value, tone }) {
  const tones = {
    emerald: "border-emerald-100 bg-emerald-50 text-emerald-700",
    amber: "border-amber-100 bg-amber-50 text-amber-700",
    red: "border-red-100 bg-red-50 text-red-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  };

  return (
    <div
      className={`min-w-17.5 rounded-xl border px-3 py-2.5 text-center shadow-sm ${tones[tone]}`}
    >
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide">
        {label}
      </p>
    </div>
  );
}
