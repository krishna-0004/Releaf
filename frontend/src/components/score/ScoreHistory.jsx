// src/components/score/ScoreHistory.jsx

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileSearch,
  LoaderCircle,
} from "lucide-react";

/* ========================================================================== */
/* Formatting                                                                  */
/* ========================================================================== */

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

function formatRange(min, max) {
  const formattedMin = Number(min).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

  const formattedMax = Number(max).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

  return `₹${formattedMin} – ₹${formattedMax}`;
}

/* ========================================================================== */
/* Value                                                                       */
/* ========================================================================== */

function getValueRange(item) {
  const marketValue = item?.marketValue ?? item?.recoverableValue ?? null;

  const value =
    marketValue?.estimatedGrossValuePerDayAfterSubsidy ??
    marketValue?.estimatedValueRangePerDayAfterSubsidy ??
    item?.recoverableValueRange ??
    item?.marketValueRange ??
    null;

  if (!value) {
    return "Not applicable";
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "object" &&
    value.min !== null &&
    value.min !== undefined &&
    value.max !== null &&
    value.max !== undefined
  ) {
    return formatRange(value.min, value.max);
  }

  return "Estimated range";
}

/* ========================================================================== */
/* Viability                                                                   */
/* ========================================================================== */

function getViabilityPresentation(value) {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();

  if (normalized === "viable") {
    return {
      label: "Viable",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    };
  }

  if (normalized === "marginal") {
    return {
      label: "Marginal",
      className: "bg-amber-50 text-amber-700 ring-amber-100",
    };
  }

  if (normalized === "loss_making") {
    return {
      label: "Loss-making",
      className: "bg-rose-50 text-rose-700 ring-rose-100",
    };
  }

  if (normalized === "not_applicable") {
    return {
      label: "Not applicable",
      className: "bg-slate-100 text-slate-600 ring-slate-200",
    };
  }

  return {
    label: humanize(value),
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  };
}

/* ========================================================================== */
/* Helpers                                                                     */
/* ========================================================================== */

function humanize(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getItems(data) {
  if (Array.isArray(data)) {
    return data;
  }

  return data?.items ?? data?.results ?? data?.history ?? [];
}

function getPagination(data) {
  return data?.pagination ?? data?.pageInfo ?? data?.meta ?? null;
}

/* ========================================================================== */
/* Component                                                                   */
/* ========================================================================== */

export default function ScoreHistory({
  data,
  loading,
  selectedMeasurementId,
  onSelect,
  page,
  onPageChange,
}) {
  const items = getItems(data);

  const pagination = getPagination(data);

  const currentPage = Number(pagination?.page ?? page ?? 1) || 1;

  const totalPages = Number(pagination?.totalPages ?? 1) || 1;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
          <LoaderCircle
            className="h-5 w-5 animate-spin text-emerald-600"
            aria-hidden="true"
          />
          Loading score history...
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
          <Clock3 className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
        </div>

        <h3 className="mt-4 text-sm font-bold text-slate-900">
          No score history yet
        </h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          Historical measurements and calculated recovery scores will appear
          here after additional facility samples are recorded.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-100">
        {/* =============================================================== */}
        {/* TABLE HEADER                                                     */}
        {/* =============================================================== */}

        <div className="hidden grid-cols-[1.1fr_1fr_1fr_1fr_auto] gap-4 border-b border-slate-100 bg-slate-50/80 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 md:grid">
          <span>Sample</span>
          <span>Sector</span>
          <span>Estimated value</span>
          <span>Viability</span>
          <span />
        </div>

        {/* =============================================================== */}
        {/* HISTORY ITEMS                                                     */}
        {/* =============================================================== */}

        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const measurementId =
              item?.measurementId ?? item?._id ?? item?.measurement?._id;

            const isSelected =
              selectedMeasurementId &&
              String(selectedMeasurementId) === String(measurementId);

            const sampleDate =
              item?.sampleDate ?? item?.measurement?.sampleDate;

            const sector = item?.sector ?? item?.measurement?.sector ?? "—";

            const viability =
              item?.viabilityClass ?? item?.score?.viabilityClass ?? "—";

            const viabilityPresentation = getViabilityPresentation(viability);

            return (
              <button
                key={measurementId}
                type="button"
                onClick={() => onSelect?.(measurementId)}
                className={`group w-full text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${
                  isSelected
                    ? "bg-emerald-50/70"
                    : "bg-white hover:bg-slate-50/80"
                }`}
                aria-pressed={Boolean(isSelected)}
              >
                <div className="grid gap-3 px-5 py-4 md:grid-cols-[1.1fr_1fr_1fr_1fr_auto] md:items-center md:gap-4">
                  {/* SAMPLE */}

                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <CalendarDays
                        className="h-4 w-4 text-emerald-600"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />

                      {formatDate(sampleDate)}
                    </div>

                    <p className="mt-1 text-xs text-slate-500 md:hidden">
                      {humanize(sector)}
                    </p>
                  </div>

                  {/* SECTOR */}

                  <div className="hidden text-sm font-medium text-slate-600 md:block">
                    {humanize(sector)}
                  </div>

                  {/* ESTIMATED VALUE */}

                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {getValueRange(item)}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-400">
                      After-subsidy illustrative range
                    </p>
                  </div>

                  {/* VIABILITY */}

                  <div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${viabilityPresentation.className}`}
                    >
                      {viabilityPresentation.label}
                    </span>
                  </div>

                  {/* ACTION */}

                  <div className="flex justify-end">
                    <FileSearch
                      className="h-4 w-4 text-slate-300 transition-colors group-hover:text-emerald-600"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================== */}
      {/* PAGINATION                                                          */}
      {/* ================================================================== */}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-slate-500">
            Page {currentPage} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange?.(currentPage - 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-emerald-200 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous history page"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            </button>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange?.(currentPage + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-emerald-200 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next history page"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
