// src/pages/compliance/IndustryCompliance.jsx

import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FlaskConical,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useState } from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { getComplianceEarlyWarning } from "../../services/compliance.service.js";

/* ========================================================================== */
/* Constants                                                                  */
/* ========================================================================== */

const LEGAL_LIMIT_RATIO = 1;
const LEGAL_LIMIT_MG_L = 50;

/* ========================================================================== */
/* Formatting Helpers                                                         */
/* ========================================================================== */

function formatNumber(value, options = {}) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", options).format(Number(value));
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatShortDate(value) {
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
  }).format(date);
}

function humanize(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/* ========================================================================== */
/* Response Normalization                                                     */
/* ========================================================================== */

function normalizeComplianceData(result) {
  if (!result) {
    return null;
  }

  // Handles:
  // { success: true, data: {...} }
  if (typeof result === "object" && result.data && !result.currentCompliance) {
    return result.data;
  }

  return result;
}

/* ========================================================================== */
/* Alert Configuration                                                        */
/* ========================================================================== */

function getAlertConfig(alertLevel) {
  const configs = {
    red: {
      label: "Compliance breach detected",
      shortLabel: "Breach",
      Icon: ShieldAlert,
      iconClass: "bg-rose-50 text-rose-600",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      borderClass: "border-rose-200",
      chart: "#e11d48",
    },

    yellow: {
      label: "Compliance requires attention",
      shortLabel: "Early warning",
      Icon: AlertTriangle,
      iconClass: "bg-amber-50 text-amber-600",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
      borderClass: "border-amber-200",
      chart: "#d97706",
    },

    green: {
      label: "Compliance status is stable",
      shortLabel: "Compliant",
      Icon: ShieldCheck,
      iconClass: "bg-emerald-50 text-emerald-600",
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
      borderClass: "border-emerald-200",
      chart: "#059669",
    },

    insufficient_data: {
      label: "More readings are required",
      shortLabel: "Insufficient data",
      Icon: Info,
      iconClass: "bg-slate-100 text-slate-600",
      badgeClass: "border-slate-200 bg-slate-50 text-slate-700",
      borderClass: "border-slate-200",
      chart: "#64748b",
    },
  };

  return configs[alertLevel] || configs.insufficient_data;
}

/* ========================================================================== */
/* Trend Configuration                                                        */
/* ========================================================================== */

function getTrendConfig(direction) {
  const configs = {
    worsening: {
      label: "Worsening",
      Icon: TrendingUp,
      className: "bg-rose-50 text-rose-700 ring-rose-100",
      arrow: ArrowUpRight,
    },

    improving: {
      label: "Improving",
      Icon: TrendingDown,
      className: "bg-emerald-50 text-emerald-700 ring-emerald-100",
      arrow: ArrowDownRight,
    },

    stable: {
      label: "Stable",
      Icon: ArrowRight,
      className: "bg-slate-100 text-slate-700 ring-slate-200",
      arrow: ArrowRight,
    },

    unknown: {
      label: "Trend unavailable",
      Icon: Activity,
      className: "bg-slate-100 text-slate-600 ring-slate-200",
      arrow: ArrowRight,
    },
  };

  return configs[direction] || configs.unknown;
}

/* ========================================================================== */
/* Loading State                                                              */
/* ========================================================================== */

function ComplianceLoadingState() {
  return (
    <div className="space-y-6">
      <div className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-white" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-2xl border border-slate-100 bg-white"
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-100 bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-100 bg-white" />
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Error State                                                                */
/* ========================================================================== */

function ComplianceErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm ring-1 ring-rose-100">
        <AlertTriangle className="h-6 w-6" strokeWidth={1.8} />
      </div>

      <h2 className="mt-5 text-base font-bold text-slate-900">
        Unable to load compliance data
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
      >
        <RefreshCw className="h-4 w-4" />
        Try again
      </button>
    </div>
  );
}

/* ========================================================================== */
/* Overview Metric                                                            */
/* ========================================================================== */

function OverviewMetric({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="h-4 w-4" strokeWidth={1.8} />

        <span className="text-[10px] font-bold uppercase tracking-[0.14em]">
          {label}
        </span>
      </div>

      <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}

/* ========================================================================== */
/* Compliance Overview                                                        */
/* ========================================================================== */

function ComplianceOverview({ data }) {
  const config = getAlertConfig(data?.summary?.alertLevel);

  const Icon = config.Icon;

  const currentRatio = data?.currentCompliance?.complianceRatio;

  const daysUntilBreach = data?.projection?.daysUntilBreach;

  const readingCount = data?.summary?.readingCount ?? 0;

  return (
    <section
      className={`overflow-hidden rounded-2xl border bg-white ${config.borderClass}`}
    >
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${config.iconClass}`}
          >
            <Icon className="h-6 w-6" strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${config.badgeClass}`}
            >
              {config.shortLabel}
            </span>

            <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
              {config.label}
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {data?.summary?.message}
            </p>
          </div>
        </div>

        <div className="grid w-full gap-3 sm:grid-cols-3 lg:w-auto lg:min-w-107.5">
          <OverviewMetric
            label="Current ratio"
            value={
              currentRatio !== null && currentRatio !== undefined
                ? `${formatNumber(currentRatio, {
                    maximumFractionDigits: 3,
                  })}×`
                : "—"
            }
            icon={Activity}
          />

          <OverviewMetric
            label="Breach projection"
            value={
              daysUntilBreach !== null && daysUntilBreach !== undefined
                ? `${daysUntilBreach} days`
                : "Not projected"
            }
            icon={Clock3}
          />

          <OverviewMetric
            label="Readings analysed"
            value={formatNumber(readingCount)}
            icon={FlaskConical}
          />
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/* Local Metric Card                                                          */
/* ========================================================================== */

function ComplianceMetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {label}
        </p>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </div>
      </div>

      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>
    </div>
  );
}

/* ========================================================================== */
/* Single Reading State                                                       */
/* ========================================================================== */

function SingleReadingState({ reading }) {
  return (
    <div className="flex min-h-62.5 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
        <Activity className="h-6 w-6" />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-900">
        First compliance reading recorded
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        Your current compliance ratio is available, but at least one additional
        reading is required before ReLeaf can identify a trend.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Compliance ratio
          </p>

          <p className="mt-1 text-lg font-bold text-slate-900">
            {formatNumber(reading?.complianceRatio, {
              maximumFractionDigits: 3,
            })}
            ×
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Sample date
          </p>

          <p className="mt-1 text-lg font-bold text-slate-900">
            {formatDate(reading?.sampleDate)}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Compliance History Chart                                                   */
/* ========================================================================== */

function ComplianceHistoryChart({ history, alertLevel }) {
  const validHistory = useMemo(() => {
    if (!Array.isArray(history)) {
      return [];
    }

    return history.filter((item) =>
      Number.isFinite(Number(item?.complianceRatio)),
    );
  }, [history]);

  if (validHistory.length === 0) {
    return (
      <div className="flex min-h-62.5 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
        <div>
          <Activity className="mx-auto h-8 w-8 text-slate-300" />

          <p className="mt-3 text-sm font-semibold text-slate-700">
            Compliance history is not available yet
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            Additional completed measurements will build your compliance trend.
          </p>
        </div>
      </div>
    );
  }

  /*
   * IMPORTANT:
   * One reading should NOT use a large chart.
   */
  if (validHistory.length === 1) {
    return <SingleReadingState reading={validHistory[0]} />;
  }

  return <MultiReadingChart history={validHistory} alertLevel={alertLevel} />;
}

/* ========================================================================== */
/* Multi Reading Chart                                                        */
/* ========================================================================== */

function MultiReadingChart({ history, alertLevel }) {
  const chart = useMemo(() => {
    const width = 900;
    const height = 300;

    const padding = {
      top: 25,
      right: 30,
      bottom: 48,
      left: 55,
    };

    const values = history.map((item) => Number(item.complianceRatio));

    const maxValue = Math.max(LEGAL_LIMIT_RATIO, ...values) * 1.12;

    const minValue = Math.max(0, Math.min(...values) * 0.88);

    const valueRange = maxValue - minValue || 1;

    const usableWidth = width - padding.left - padding.right;

    const usableHeight = height - padding.top - padding.bottom;

    const points = history.map((item, index) => {
      const ratio = Number(item.complianceRatio);

      const x = padding.left + (index / (history.length - 1)) * usableWidth;

      const y = padding.top + ((maxValue - ratio) / valueRange) * usableHeight;

      return {
        ...item,
        ratio,
        x,
        y,
      };
    });

    return {
      width,
      height,
      padding,
      points,
      maxValue,
      minValue,
      valueRange,
      usableHeight,
      polylinePoints: points.map((point) => `${point.x},${point.y}`).join(" "),
    };
  }, [history]);

  const config = getAlertConfig(alertLevel);

  const gridValues = [
    chart.minValue,
    (chart.minValue + chart.maxValue) / 2,
    LEGAL_LIMIT_RATIO,
    chart.maxValue,
  ];

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="min-w-155 w-full"
        role="img"
        aria-label="Compliance ratio history"
      >
        {gridValues.map((value, index) => {
          const y =
            chart.padding.top +
            ((chart.maxValue - value) / chart.valueRange) * chart.usableHeight;

          const isThreshold = Math.abs(value - LEGAL_LIMIT_RATIO) < 0.001;

          return (
            <g key={`${value}-${index}`}>
              <line
                x1={chart.padding.left}
                x2={chart.width - chart.padding.right}
                y1={y}
                y2={y}
                stroke={isThreshold ? "#f59e0b" : "#e2e8f0"}
                strokeWidth={isThreshold ? 2 : 1}
                strokeDasharray={isThreshold ? "6 5" : "0"}
              />

              <text
                x={chart.padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fill="#94a3b8"
              >
                {formatNumber(value, {
                  maximumFractionDigits: 2,
                })}
              </text>

              {isThreshold ? (
                <text
                  x={chart.width - chart.padding.right}
                  y={y - 8}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="700"
                  fill="#b45309"
                >
                  Legal limit
                </text>
              ) : null}
            </g>
          );
        })}

        <polyline
          points={chart.polylinePoints}
          fill="none"
          stroke={config.chart}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {chart.points.map((point, index) => (
          <g key={point.measurementId || `${point.sampleDate}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r="6"
              fill="white"
              stroke={config.chart}
              strokeWidth="3"
            />

            <text
              x={point.x}
              y={chart.height - chart.padding.bottom + 26}
              textAnchor="middle"
              fontSize="11"
              fill="#64748b"
            >
              {formatShortDate(point.sampleDate)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ========================================================================== */
/* Trend Summary                                                              */
/* ========================================================================== */

function TrendSummary({ trend, projection }) {
  const config = getTrendConfig(trend?.direction);

  const Icon = config.Icon;
  const ArrowIcon = config.arrow;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Current direction
          </p>

          <div
            className={`mt-3 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ring-1 ${config.className}`}
          >
            <Icon className="h-4 w-4" />

            {config.label}
          </div>
        </div>

        <ArrowIcon className="h-8 w-8 text-slate-300" />
      </div>

      <TrendInfoRow
        label="Rate of change"
        value={
          trend?.slopePerDay !== null && trend?.slopePerDay !== undefined
            ? `${formatNumber(trend.slopePerDay, {
                maximumFractionDigits: 6,
              })} ratio/day`
            : "Not available"
        }
      />

      <TrendInfoRow
        label="Calculation method"
        value={trend?.method ? humanize(trend.method) : "—"}
      />

      <TrendInfoRow
        label="Projected breach"
        value={
          projection?.projectedBreachDate
            ? formatDate(projection.projectedBreachDate)
            : "No breach projected"
        }
      />
    </div>
  );
}

function TrendInfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
      <span className="text-xs font-medium text-slate-500">{label}</span>

      <span className="max-w-[60%] text-right text-xs font-bold leading-5 text-slate-800">
        {value}
      </span>
    </div>
  );
}

/* ========================================================================== */
/* Current Reading Item                                                       */
/* ========================================================================== */

function CurrentReadingItem({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-emerald-600" />

        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>

      <p className="mt-2 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}

/* ========================================================================== */
/* Methodology                                                                */
/* ========================================================================== */

function MethodologyCard({ metadata, readingCount }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Info className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">
            How this warning works
          </h3>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            Your warning is calculated from completed facility readings and
            their historical trend.
          </p>
        </div>
      </div>

      <MethodItem
        number="1"
        text={`${formatNumber(readingCount)} completed reading${
          readingCount === 1 ? "" : "s"
        } analysed`}
      />

      <MethodItem
        number="2"
        text={
          readingCount >= 3
            ? "Linear regression analyses all available readings"
            : readingCount === 2
              ? "The rate is calculated using both available readings"
              : "At least two readings are required to detect a trend"
        }
      />

      <MethodItem
        number="3"
        text={`A breach threshold is reached at a compliance ratio of ${formatNumber(
          metadata?.complianceThreshold ?? LEGAL_LIMIT_RATIO,
        )}`}
      />

      <MethodItem
        number="4"
        text={`The early-warning window is ${formatNumber(
          metadata?.warningWindowDays,
        )} days`}
      />

      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
        <p className="text-xs text-slate-600">
          Calculation version:{" "}
          <span className="font-bold text-slate-800">
            {metadata?.calculationVersion || "—"}
          </span>
        </p>
      </div>
    </div>
  );
}

function MethodItem({ number, text }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">
        {number}
      </div>

      <p className="pt-1 text-xs leading-5 text-slate-600">{text}</p>
    </div>
  );
}

/* ========================================================================== */
/* Main Page                                                                  */
/* ========================================================================== */

export default function IndustryCompliance() {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /* ======================================================================== */
  /* Load Compliance                                                         */
  /* ======================================================================== */

  const loadCompliance = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getComplianceEarlyWarning();

      console.log("Compliance early-warning response:", result);

      const normalizedData = normalizeComplianceData(result);

      setData(normalizedData ?? null);
    } catch (requestError) {
      console.error(
        "Failed to load compliance early-warning data:",
        requestError,
      );

      setData(null);

      setError(
        requestError?.message ||
          "We could not load your compliance information. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /* ======================================================================== */
  /* Initial Load                                                             */
  /* ======================================================================== */

  /*
   * IMPORTANT:
   * Only one useEffect.
   *
   * Your previous code had two identical
   * useEffect calls, causing duplicate API requests.
   */

  useEffect(() => {
    loadCompliance();
  }, [loadCompliance]);

  /* ======================================================================== */
  /* Derived Data                                                             */
  /* ======================================================================== */

  const currentCompliance = data?.currentCompliance;

  const currentRatio = currentCompliance?.complianceRatio;

  const currentAmmoniacalN = currentCompliance?.ammoniacalN;

  const remainingMgL = currentCompliance?.remainingMgL;

  const percentOfLimit = currentCompliance?.percentOfLimit;

  const legalLimit =
    currentCompliance?.legalLimitMgL ??
    data?.metadata?.legalLimitMgL ??
    LEGAL_LIMIT_MG_L;

  const isOverLimit = Number(currentRatio) >= LEGAL_LIMIT_RATIO;

  const alertLevel = data?.summary?.alertLevel;

  /* ======================================================================== */
  /* Render                                                                   */
  /* ======================================================================== */

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Module 6"
          title="Compliance Monitoring"
          description="Monitor your current compliance position and identify worsening trends before they become legal breaches."
          action={
            <button
              type="button"
              onClick={loadCompliance}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          }
        />

        {loading ? (
          <ComplianceLoadingState />
        ) : error ? (
          <ComplianceErrorState message={error} onRetry={loadCompliance} />
        ) : !data || !currentCompliance ? (
          <EmptyState
            icon={Activity}
            title="No compliance readings available"
            description="Submit and complete a facility measurement to begin monitoring your compliance trend."
          />
        ) : (
          <>
            {/* ============================================================= */}
            {/* Overview                                                     */}
            {/* ============================================================= */}

            <ComplianceOverview data={data} />

            {/* ============================================================= */}
            {/* Metrics                                                      */}
            {/* ============================================================= */}

            <section
              aria-label="Compliance metrics"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <ComplianceMetricCard
                label="Ammoniacal N"
                value={`${formatNumber(currentAmmoniacalN, {
                  maximumFractionDigits: 2,
                })} mg/L`}
                hint={`Legal limit: ${formatNumber(legalLimit)} mg/L`}
                icon={FlaskConical}
              />

              <ComplianceMetricCard
                label="Compliance ratio"
                value={`${formatNumber(currentRatio, {
                  maximumFractionDigits: 3,
                })}×`}
                hint={
                  isOverLimit
                    ? "At or above the legal threshold."
                    : "Current reading compared with legal limit."
                }
                icon={Activity}
                tone={isOverLimit ? "rose" : "emerald"}
              />

              <ComplianceMetricCard
                label={isOverLimit ? "Amount over limit" : "Margin remaining"}
                value={`${formatNumber(Math.abs(Number(remainingMgL) || 0), {
                  maximumFractionDigits: 2,
                })} mg/L`}
                hint={
                  isOverLimit
                    ? "Reduction is required to return below the limit."
                    : "Available margin before reaching the limit."
                }
                icon={isOverLimit ? ShieldAlert : ShieldCheck}
                tone={isOverLimit ? "rose" : "emerald"}
              />

              <ComplianceMetricCard
                label="Legal limit usage"
                value={
                  percentOfLimit !== null && percentOfLimit !== undefined
                    ? `${formatNumber(percentOfLimit, {
                        maximumFractionDigits: 1,
                      })}%`
                    : "—"
                }
                hint={`${formatNumber(legalLimit)} mg/L regulatory threshold`}
                icon={ShieldCheck}
                tone={
                  Number(percentOfLimit) >= 100
                    ? "rose"
                    : Number(percentOfLimit) >= 90
                      ? "amber"
                      : "emerald"
                }
              />
            </section>

            {/* ============================================================= */}
            {/* Trend                                                        */}
            {/* ============================================================= */}

            <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
              <SectionCard
                title="Compliance trend"
                description="Historical compliance ratios used to calculate your current early-warning status."
              >
                <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-emerald-600" />

                    <span className="text-sm font-semibold text-slate-700">
                      Historical readings
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {data?.summary?.readingCount ?? 0} reading
                    {(data?.summary?.readingCount ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>

                <ComplianceHistoryChart
                  history={data?.history || []}
                  alertLevel={alertLevel}
                />
              </SectionCard>

              <SectionCard
                title="Trend assessment"
                description="Current direction and breach projection."
              >
                <TrendSummary
                  trend={data?.trend}
                  projection={data?.projection}
                />
              </SectionCard>
            </section>

            {/* ============================================================= */}
            {/* Current Reading + Methodology                                */}
            {/* ============================================================= */}

            <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <SectionCard
                title="Current reading"
                description="Latest facility measurement used for your compliance assessment."
              >
                <div className="mb-5 flex items-center justify-between">
                  <StatusPill>
                    {currentCompliance?.isCurrentlyCompliant ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Within limit
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Legal breach
                      </>
                    )}
                  </StatusPill>

                  <span className="text-xs text-slate-400">
                    {formatDate(currentCompliance?.sampleDate)}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <CurrentReadingItem
                    label="Sample date"
                    value={formatDate(currentCompliance?.sampleDate)}
                    icon={CalendarDays}
                  />

                  <CurrentReadingItem
                    label="Compliance status"
                    value={
                      currentCompliance?.isCurrentlyCompliant
                        ? "Within legal limit"
                        : "Legal breach"
                    }
                    icon={
                      currentCompliance?.isCurrentlyCompliant
                        ? CheckCircle2
                        : AlertTriangle
                    }
                  />

                  <CurrentReadingItem
                    label="Ammoniacal Nitrogen"
                    value={`${formatNumber(currentAmmoniacalN, {
                      maximumFractionDigits: 2,
                    })} mg/L`}
                    icon={FlaskConical}
                  />

                  <CurrentReadingItem
                    label="Compliance ratio"
                    value={`${formatNumber(currentRatio, {
                      maximumFractionDigits: 3,
                    })}×`}
                    icon={Activity}
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Calculation methodology"
                description="How your compliance early-warning status is calculated."
              >
                <MethodologyCard
                  metadata={data?.metadata}
                  readingCount={data?.summary?.readingCount ?? 0}
                />
              </SectionCard>
            </section>

            {/* ============================================================= */}
            {/* Footer Metadata                                              */}
            {/* ============================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Calculation version:{" "}
                  <span className="font-semibold text-slate-700">
                    {data?.metadata?.calculationVersion || "—"}
                  </span>
                </p>

                <p className="text-xs text-slate-500">
                  Last reading:{" "}
                  <span className="font-semibold text-slate-700">
                    {formatDate(currentCompliance?.sampleDate)}
                  </span>
                </p>
              </div>
            </section>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
