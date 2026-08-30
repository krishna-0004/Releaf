// src/components/score/ScoreDetails.jsx

import {
  Activity,
  Beaker,
  CalendarDays,
  CircleDollarSign,
  Factory,
  FlaskConical,
  Gauge,
  Info,
  Leaf,
  PackageCheck,
  Scale,
  ShieldCheck,
  Waves,
} from "lucide-react";

import ScoreMetricCard from "./ScoreMetricCard.jsx";
import ScoreConfidenceBadge from "./ScoreConfidenceBadge.jsx";

/* ========================================================================== */
/* Formatting                                                                  */
/* ========================================================================== */

function formatNumber(value, options = {}) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (Number.isNaN(number)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-IN", options).format(number);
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

function humanize(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/* ========================================================================== */
/* Value Helpers                                                               */
/* ========================================================================== */

function getRange(value) {
  if (!value) {
    return null;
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
    return `₹${formatNumber(value.min, {
      maximumFractionDigits: 2,
    })} – ₹${formatNumber(value.max, {
      maximumFractionDigits: 2,
    })}`;
  }

  return null;
}

function getMarketValue(scoreData) {
  return scoreData?.marketValue ?? scoreData?.recoverableValue ?? null;
}

function getAfterSubsidyValue(scoreData) {
  const marketValue = getMarketValue(scoreData);

  return (
    marketValue?.estimatedGrossValuePerDayAfterSubsidy ??
    marketValue?.estimatedValueRangePerDayAfterSubsidy ??
    scoreData?.recoverableValueRange ??
    scoreData?.marketValueRange ??
    null
  );
}

function getBeforeSubsidyValue(scoreData) {
  const marketValue = getMarketValue(scoreData);

  return (
    marketValue?.estimatedGrossValuePerDayBeforeSubsidy ??
    marketValue?.estimatedValueRangePerDayBeforeSubsidy ??
    null
  );
}

/* ========================================================================== */
/* Compliance                                                                  */
/* ========================================================================== */

function getComplianceState(ratio) {
  if (ratio === null || ratio === undefined || Number.isNaN(Number(ratio))) {
    return {
      label: "Unavailable",
      description: "Compliance status could not be determined from this score.",
      className: "border-slate-100 bg-slate-50 text-slate-700",
    };
  }

  const numericRatio = Number(ratio);

  if (numericRatio >= 1) {
    return {
      label: "Above reference limit",
      description:
        "The ammoniacal nitrogen result is at or above the 50 mg/L reference limit.",
      className: "border-rose-100 bg-rose-50 text-rose-700",
    };
  }

  return {
    label: "Within reference limit",
    description:
      "The ammoniacal nitrogen result is below the 50 mg/L reference limit.",
    className: "border-emerald-100 bg-emerald-50 text-emerald-700",
  };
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
      className: "border-emerald-100 bg-emerald-50 text-emerald-700",
    };
  }

  if (normalized === "marginal") {
    return {
      label: "Marginal",
      className: "border-amber-100 bg-amber-50 text-amber-700",
    };
  }

  if (normalized === "loss_making") {
    return {
      label: "Loss-making",
      className: "border-rose-100 bg-rose-50 text-rose-700",
    };
  }

  if (normalized === "not_applicable") {
    return {
      label: "Not applicable",
      className: "border-slate-100 bg-slate-50 text-slate-600",
    };
  }

  return {
    label: humanize(value),
    className: "border-slate-100 bg-slate-50 text-slate-600",
  };
}

/* ========================================================================== */
/* Detail Item                                                                 */
/* ========================================================================== */

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
        <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
          {label}
        </p>

        <p className="mt-1.5 wrap-break-word text-sm font-semibold text-slate-800">
          {value ?? "—"}
        </p>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Confidence Row                                                              */
/* ========================================================================== */

function ConfidenceRow({ label, confidence }) {
  if (!confidence) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-slate-600">{label}</span>

      <ScoreConfidenceBadge confidence={confidence} compact />
    </div>
  );
}

/* ========================================================================== */
/* Component                                                                   */
/* ========================================================================== */

export default function ScoreDetails({ score }) {
  if (!score) {
    return null;
  }

  /*
   * Latest endpoint:
   *
   * {
   *   measurementId,
   *   sampleDate,
   *   sector,
   *   ammoniacalN,
   *   effluentVolumeKld,
   *   score: {...}
   * }
   */

  const scoreData = score?.score ?? score;

  const nitrogenMass =
    scoreData?.nitrogenMassKgPerDay ??
    scoreData?.nitrogenMass ??
    scoreData?.results?.nitrogenMass ??
    null;

  const complianceRatio =
    scoreData?.complianceRatio ?? scoreData?.results?.complianceRatio ?? null;

  const viability =
    scoreData?.viabilityClass ?? scoreData?.results?.viabilityClass ?? null;

  const productType =
    scoreData?.productType ?? scoreData?.results?.productType ?? null;

  const sector =
    score?.sector ?? score?.measurement?.sector ?? scoreData?.sector ?? null;

  const confidence =
    scoreData?.confidence ??
    scoreData?.confidenceLevel ??
    scoreData?.results?.confidence ??
    null;

  const sampleDate =
    score?.sampleDate ??
    score?.measurement?.sampleDate ??
    scoreData?.sampleDate ??
    null;

  const calculatedAt = scoreData?.calculatedAt ?? score?.calculatedAt ?? null;

  const ammoniacalNitrogen =
    score?.ammoniacalN ??
    score?.ammoniacalNitrogen ??
    score?.measurement?.ammoniacalN ??
    score?.measurement?.ammoniacalNitrogen ??
    null;

  const effluentVolume =
    score?.effluentVolumeKld ??
    score?.effluentVolume ??
    score?.measurement?.effluentVolumeKld ??
    score?.measurement?.effluentVolume ??
    null;

  const effluentUnit =
    score?.effluentVolumeKld !== undefined ||
    score?.measurement?.effluentVolumeKld !== undefined
      ? "KLD"
      : (score?.effluentVolumeUnit ??
        score?.measurement?.effluentVolumeUnit ??
        "KLD");

  const textileSegregation =
    scoreData?.segregationFlag ??
    scoreData?.textileSegregationFlag ??
    scoreData?.results?.segregationFlag ??
    scoreData?.results?.textileSegregationFlag ??
    null;

  const marketValue = getMarketValue(scoreData);

  const afterSubsidyValue = getRange(getAfterSubsidyValue(scoreData));

  const beforeSubsidyValue = getRange(getBeforeSubsidyValue(scoreData));

  const compliance = getComplianceState(complianceRatio);

  const viabilityPresentation = getViabilityPresentation(viability);

  const footnotes = Array.isArray(scoreData?.footnotes)
    ? scoreData.footnotes
    : scoreData?.footnote
      ? [scoreData.footnote]
      : [];

  return (
    <div className="space-y-6">
      {/* ================================================================== */}
      {/* TOP METRICS                                                        */}
      {/* ================================================================== */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ScoreMetricCard
          label="Total nitrogen mass"
          value={
            nitrogenMass != null
              ? `${formatNumber(nitrogenMass, {
                  maximumFractionDigits: 2,
                })} kg/day`
              : "—"
          }
          description="Total nitrogen mass calculated from this facility measurement."
          icon={FlaskConical}
          tone="emerald"
        />

        <ScoreMetricCard
          label="Compliance ratio"
          value={
            complianceRatio != null
              ? `${formatNumber(Number(complianceRatio) * 100, {
                  maximumFractionDigits: 1,
                })}%`
              : "—"
          }
          description={compliance.description}
          icon={ShieldCheck}
          tone={
            complianceRatio != null && Number(complianceRatio) >= 1
              ? "amber"
              : "blue"
          }
        />

        <ScoreMetricCard
          label="Estimated value"
          value={
            afterSubsidyValue ||
            (marketValue ? "Not available" : "Not applicable")
          }
          description={
            afterSubsidyValue
              ? "Illustrative sector-based value range after subsidy."
              : "No recoverable product value is estimated for this result."
          }
          icon={CircleDollarSign}
          tone="violet"
        />

        <ScoreMetricCard
          label="Recovery viability"
          value={viabilityPresentation.label}
          description="Classification based on the illustrative after-subsidy value range."
          icon={Leaf}
          tone={
            viability === "viable"
              ? "emerald"
              : viability === "marginal"
                ? "amber"
                : viability === "loss_making"
                  ? "slate"
                  : "slate"
          }
        />
      </div>

      {/* ================================================================== */}
      {/* COMPLIANCE STATUS                                                   */}
      {/* ================================================================== */}

      <section
        className={`rounded-2xl border p-4 ${compliance.className}`}
        aria-label="Compliance status"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <div>
            <p className="text-sm font-bold">{compliance.label}</p>

            <p className="mt-1 text-xs leading-5">{compliance.description}</p>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* DETAILS                                                             */}
      {/* ================================================================== */}

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        {/* ================================================================= */}
        {/* MEASUREMENT SCORE                                                  */}
        {/* ================================================================= */}

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                Measurement score
              </p>

              <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
                Recovery assessment
              </h2>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Based on the selected facility measurement and the current
                Module 3 scoring model.
              </p>
            </div>

            {confidence?.recoverableValue ? (
              <ScoreConfidenceBadge confidence={confidence.recoverableValue} />
            ) : null}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <DetailItem
              icon={Factory}
              label="Sector"
              value={humanize(sector)}
            />

            <DetailItem
              icon={PackageCheck}
              label="Recoverable product"
              value={
                productType === "none"
                  ? "No recoverable product"
                  : humanize(productType)
              }
            />

            <DetailItem
              icon={CalendarDays}
              label="Sample date"
              value={formatDate(sampleDate)}
            />

            <DetailItem
              icon={Activity}
              label="Calculated"
              value={formatDate(calculatedAt)}
            />

            <DetailItem
              icon={Beaker}
              label="Ammoniacal nitrogen"
              value={
                ammoniacalNitrogen != null
                  ? `${formatNumber(ammoniacalNitrogen, {
                      maximumFractionDigits: 2,
                    })} mg/L`
                  : "—"
              }
            />

            <DetailItem
              icon={Waves}
              label="Effluent volume"
              value={
                effluentVolume != null
                  ? `${formatNumber(effluentVolume, {
                      maximumFractionDigits: 2,
                    })} ${humanize(effluentUnit)}`
                  : "—"
              }
            />
          </div>

          {/* ============================================================= */}
          {/* CONFIDENCE                                                     */}
          {/* ============================================================= */}

          {confidence ? (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-2">
                <Info
                  className="h-4 w-4 text-slate-400"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                  Confidence by output
                </p>
              </div>

              <div className="mt-3 space-y-2">
                <ConfidenceRow
                  label="Total nitrogen mass"
                  confidence={confidence.nitrogenMass}
                />

                <ConfidenceRow
                  label="Compliance ratio"
                  confidence={confidence.complianceRatio}
                />

                <ConfidenceRow
                  label="Recoverable value"
                  confidence={confidence.recoverableValue}
                />

                <ConfidenceRow
                  label="Sector viability"
                  confidence={confidence.viabilityClass}
                />

                {textileSegregation !== null &&
                textileSegregation !== undefined ? (
                  <ConfidenceRow
                    label="Textile segregation"
                    confidence={confidence.segregationFlag}
                  />
                ) : null}

                <ConfidenceRow
                  label="Product type"
                  confidence={confidence.productType}
                />
              </div>
            </div>
          ) : null}
        </section>

        {/* ================================================================= */}
        {/* SCORE INTERPRETATION                                               */}
        {/* ================================================================= */}

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Gauge className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Score interpretation
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Important context for this estimate.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {/* =========================================================== */}
            {/* VIABILITY                                                     */}
            {/* =========================================================== */}

            <div
              className={`rounded-2xl border p-4 ${viabilityPresentation.className}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">
                Recovery viability
              </p>

              <p className="mt-2 text-sm font-bold">
                {viabilityPresentation.label}
              </p>

              <p className="mt-1 text-xs leading-5">
                This classification is derived from the illustrative
                after-subsidy value range.
              </p>
            </div>

            {/* =========================================================== */}
            {/* BEFORE / AFTER SUBSIDY                                        */}
            {/* =========================================================== */}

            {beforeSubsidyValue || afterSubsidyValue ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Illustrative value range
                </p>

                <div className="mt-3 space-y-3">
                  {beforeSubsidyValue ? (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-slate-500">
                        Before subsidy
                      </span>

                      <span className="text-sm font-bold text-slate-800">
                        {beforeSubsidyValue}
                        /day
                      </span>
                    </div>
                  ) : null}

                  {afterSubsidyValue ? (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-slate-500">
                        After subsidy
                      </span>

                      <span className="text-sm font-bold text-slate-800">
                        {afterSubsidyValue}
                        /day
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* =========================================================== */}
            {/* PRODUCT                                                       */}
            {/* =========================================================== */}

            <div className="rounded-2xl bg-slate-50/80 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Product assessment
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {productType === "none"
                  ? "No recoverable product identified"
                  : productType
                    ? humanize(productType)
                    : "No recoverable product identified"}
              </p>
            </div>

            {/* =========================================================== */}
            {/* TEXTILE SEGREGATION                                          */}
            {/* =========================================================== */}

            {textileSegregation !== null && textileSegregation !== undefined ? (
              <div
                className={`rounded-2xl border p-4 ${
                  textileSegregation
                    ? "border-amber-100 bg-amber-50/60"
                    : "border-slate-100 bg-slate-50/70"
                }`}
              >
                <div className="flex items-start gap-3">
                  <Scale
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      textileSegregation ? "text-amber-600" : "text-slate-500"
                    }`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <div>
                    <p
                      className={`text-sm font-bold ${
                        textileSegregation ? "text-amber-900" : "text-slate-800"
                      }`}
                    >
                      Textile segregation
                    </p>

                    <p
                      className={`mt-1 text-xs leading-5 ${
                        textileSegregation ? "text-amber-800" : "text-slate-600"
                      }`}
                    >
                      {textileSegregation
                        ? "Stream appears diluted — segregate before mixing for recovery economics to apply."
                        : "No additional segregation flag was returned for this measurement."}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* =========================================================== */}
            {/* FOOTNOTES                                                     */}
            {/* =========================================================== */}

            {footnotes.length > 0 ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-start gap-3">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      Important notes
                    </p>

                    <ul className="mt-2 space-y-2">
                      {footnotes.map((note, index) => (
                        <li
                          key={`${note}-${index}`}
                          className="text-xs leading-5 text-slate-600"
                        >
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}

            {/* =========================================================== */}
            {/* DISCLAIMER                                                    */}
            {/* =========================================================== */}

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-xs leading-5 text-emerald-800">
                Economic values are illustrative ranges based on sector
                assumptions. They are not actual sale prices or guaranteed
                recovery revenue.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
