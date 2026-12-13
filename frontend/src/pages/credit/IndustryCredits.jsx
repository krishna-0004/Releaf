import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Beaker,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  Factory,
  FileCheck2,
  FlaskConical,
  Info,
  Leaf,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  MetricCard,
  PageHeader,
  SectionCard,
  StatusPill,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { useAuth } from "../../context/AuthContext.jsx";
import { getIndustryMeasurements } from "../../services/intake.service.js";
import { getLatestScore, getScoreHistory } from "../../services/score.service.js";

/* =========================================================
   STATIC DATA
   Based on the Industry measurements provided
========================================================= */

const LATEST_MEASUREMENT = {
  sampleDate: "26 Aug 2026",
  sector: "Distillery",
  ammoniacalN: 48.2,
  tkn: 100,
  ph: 5.5,
  effluentVolume: 250,
  effluentVolumeUnit: "KLD",

  laboratory: {
    name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
    nablAccredited: true,
  },

  nitrogenMassKgPerDay: 12.05,
  complianceRatio: 0.964,

  marketValue: {
    beforeSubsidy: {
      min: 0,
      max: 361.5,
    },
    afterSubsidy: {
      min: 180.75,
      max: 662.75,
    },
  },

  viabilityClass: "viable",
  productType: "Ammonium Sulphate",
  scoreStatus: "completed",

  calculationVersion: "nitrogen_score_v3_sector_value_range",
};

const PREVIOUS_MEASUREMENT = {
  sampleDate: "12 Aug 2026",
  ammoniacalN: 44.5,
  tkn: 50,
  ph: 7.42,
  effluentVolume: 200,
  effluentVolumeUnit: "KLD",

  nitrogenMassKgPerDay: 8.9,
  complianceRatio: 0.89,

  marketValue: {
    beforeSubsidy: {
      min: 0,
      max: 267,
    },
    afterSubsidy: {
      min: 133.5,
      max: 489.5,
    },
  },

  viabilityClass: "viable",
};

/* =========================================================
   HELPERS
========================================================= */

function getCompanyName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    user?.name ||
    "Your organization"
  );
}

function formatCurrency(value) {
  return `₹${Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

/* =========================================================
   SMALL COMPONENTS
========================================================= */

function InfoRow({ label, value, accent = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border p-3.5 ${
        accent
          ? "border-emerald-100 bg-emerald-50/60"
          : "border-slate-100 bg-slate-50/70"
      }`}
    >
      <span className="text-xs font-medium text-slate-500">{label}</span>

      <span
        className={`text-sm font-bold ${
          accent ? "text-emerald-700" : "text-slate-800"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function TrendItem({ label, previous, latest, unit, positive = true }) {
  const difference = latest - previous;
  const percentage =
    previous > 0 ? Math.abs((difference / previous) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {latest}
            <span className="ml-1 text-xs font-semibold text-slate-500">
              {unit}
            </span>
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Previous: {previous} {unit}
          </p>
        </div>

        <div
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
            positive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" strokeWidth={2} />

          {difference >= 0 ? "+" : ""}
          {difference.toFixed(2)}

          {percentage > 0 && ` (${percentage.toFixed(1)}%)`}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function IndustryCredits() {
  const { user } = useAuth();
  const [latestMeasurement, setLatestMeasurement] = useState(LATEST_MEASUREMENT);
  const [previousMeasurement, setPreviousMeasurement] = useState(PREVIOUS_MEASUREMENT);
  const [usingDemoData, setUsingDemoData] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadCreditsContext() {
      try {
        const [latestRes, historyRes, measurementRes] = await Promise.all([
          getLatestScore().catch(() => null),
          getScoreHistory({ page: 1, limit: 2 }).catch(() => ({ items: [] })),
          getIndustryMeasurements({ page: 1, limit: 2 }).catch(() => ({
            items: [],
          })),
        ]);

        if (!active) return;

        const latestScore = latestRes?.score ?? latestRes;
        const historyItems = historyRes?.items || [];
        const measurementItems = measurementRes?.items || [];

        const mapRecord = (scoreDoc, measDoc, fallback) => {
          if (!scoreDoc && !measDoc) return fallback;
          const readings = measDoc?.readings || {};
          const market = scoreDoc?.marketValue || {};
          const rawDate = measDoc?.sampleDate || scoreDoc?.calculatedAt;
          const formattedDate = rawDate
            ? new Intl.DateTimeFormat("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }).format(new Date(rawDate))
            : fallback.sampleDate;

          return {
            sampleDate: formattedDate,
            sector: scoreDoc?.sector || measDoc?.sector || fallback.sector,
            productType: scoreDoc?.productType || fallback.productType,
            ammoniacalN:
              readings.ammoniacalNitrogen ?? fallback.ammoniacalN,
            tkn: readings.tkn ?? fallback.tkn,
            ph: readings.ph ?? fallback.ph,
            effluentVolume: readings.effluentVolume ?? fallback.effluentVolume,
            effluentVolumeUnit:
              measDoc?.effluentVolumeUnit || fallback.effluentVolumeUnit,
            laboratory: {
              name:
                measDoc?.laboratory?.name || fallback.laboratory?.name || "—",
              nablAccredited:
                measDoc?.laboratory?.nablAccredited ??
                fallback.laboratory?.nablAccredited ??
                false,
            },
            nitrogenMassKgPerDay:
              scoreDoc?.nitrogenMassKgPerDay ?? fallback.nitrogenMassKgPerDay,
            complianceRatio:
              scoreDoc?.complianceRatio ?? fallback.complianceRatio,
            marketValue: {
              beforeSubsidy: {
                min:
                  market?.estimatedGrossValuePerDayBeforeSubsidy?.min ??
                  fallback.marketValue.beforeSubsidy.min,
                max:
                  market?.estimatedGrossValuePerDayBeforeSubsidy?.max ??
                  fallback.marketValue.beforeSubsidy.max,
              },
              afterSubsidy: {
                min:
                  market?.estimatedGrossValuePerDayAfterSubsidy?.min ??
                  fallback.marketValue.afterSubsidy.min,
                max:
                  market?.estimatedGrossValuePerDayAfterSubsidy?.max ??
                  fallback.marketValue.afterSubsidy.max,
              },
            },
          };
        };

        if (latestScore || measurementItems.length > 0) {
          setLatestMeasurement(
            mapRecord(
              latestScore || historyItems[0],
              measurementItems[0],
              LATEST_MEASUREMENT
            )
          );
          setPreviousMeasurement(
            mapRecord(
              historyItems[1],
              measurementItems[1],
              PREVIOUS_MEASUREMENT
            )
          );
          setUsingDemoData(false);
        }
      } catch {
        // Keep labeled demo fallback when API is unavailable.
      }
    }

    loadCreditsContext();
    return () => {
      active = false;
    };
  }, []);

  const company = getCompanyName(user);

  const nitrogenImprovement =
    latestMeasurement.nitrogenMassKgPerDay -
    previousMeasurement.nitrogenMassKgPerDay;

  const nitrogenImprovementPercent =
    previousMeasurement.nitrogenMassKgPerDay > 0
      ? (nitrogenImprovement / previousMeasurement.nitrogenMassKgPerDay) * 100
      : 0;

  const complianceImprovement =
    (latestMeasurement.complianceRatio - previousMeasurement.complianceRatio) *
    100;

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-7">
        {/* =====================================================
           HEADER
        ====================================================== */}

        <PageHeader
          eyebrow="Recovery intelligence"
          title="Nitrogen recovery & credits"
          description="Review nitrogen recovery potential, measurement performance and illustrative economic opportunity from your latest facility data."
          action={
            <div
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:flex ${
                usingDemoData
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-emerald-100 bg-emerald-50 text-emerald-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  usingDemoData ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
              {usingDemoData
                ? "Demo data · Credits preview"
                : "Demo data · Credits ledger preview"}
            </div>
          }
        />

        {/* =====================================================
           IMPORTANT STATUS
        ====================================================== */}

        <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-linear-to-r from-emerald-50 via-white to-white">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <Coins className="h-6 w-6" strokeWidth={1.8} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    Recovery potential identified
                  </h2>

                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                    Viable
                  </span>
                </div>

                <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
                  Your latest facility measurement indicates recoverable nitrogen
                  potential. Economic values shown below are illustrative
                  modelling estimates and are not issued nitrogen credits or
                  guaranteed revenue.
                </p>
              </div>
            </div>

            <Link
              to="/industry/score"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 text-xs font-bold text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              View recovery score
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </section>

        {/* =====================================================
           TOP METRICS
        ====================================================== */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            role="industry"
            label="Recoverable nitrogen"
            value={`${latestMeasurement.nitrogenMassKgPerDay} kg/day`}
            hint={`${nitrogenImprovement >= 0 ? "+" : ""}${nitrogenImprovement.toFixed(
              2
            )} kg/day compared with previous measurement.`}
            icon={<FlaskConical className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="industry"
            label="Recovery improvement"
            value={`${nitrogenImprovementPercent >= 0 ? "+" : ""}${nitrogenImprovementPercent.toFixed(1)}%`}
            hint="Improvement in calculated nitrogen mass between the two available measurements."
            icon={<TrendingUp className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="industry"
            label="Compliance ratio"
            value={formatPercent(latestMeasurement.complianceRatio)}
            hint={`Improved by ${complianceImprovement.toFixed(
              1
            )} percentage points from the previous reading.`}
            icon={<ShieldCheck className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="industry"
            label="Recovery viability"
            value="Viable"
            hint="Classification derived from the current illustrative scoring model."
            icon={<Leaf className="h-5 w-5" strokeWidth={1.8} />}
          />
        </section>

        {/* =====================================================
           MAIN VALUE + STATUS
        ====================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          {/* VALUE ANALYSIS */}

          <SectionCard
            title="Illustrative recovery value"
            description="Estimated economic range based on the latest nitrogen recovery score."
          >
            <div className="grid gap-4 md:grid-cols-2">
              {/* AFTER SUBSIDY */}

              <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-white p-5">
                <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-emerald-100/40 blur-2xl" />

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <CircleDollarSign
                        className="h-5 w-5"
                        strokeWidth={1.8}
                      />
                    </div>

                    <span className="rounded-full border border-emerald-100 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      Illustrative
                    </span>
                  </div>

                  <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                    Estimated value after subsidy
                  </p>

                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatCurrency(
                      latestMeasurement.marketValue.afterSubsidy.min
                    )}{" "}
                    –
                    <br />
                    {formatCurrency(
                      latestMeasurement.marketValue.afterSubsidy.max
                    )}
                    <span className="ml-1 text-sm font-semibold text-slate-500">
                      /day
                    </span>
                  </p>

                  <p className="mt-4 text-xs leading-5 text-slate-500">
                    Based on sector-specific illustrative nitrogen value
                    modelling.
                  </p>
                </div>
              </div>

              {/* BEFORE SUBSIDY */}

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-100">
                    <BarChart3 className="h-5 w-5" strokeWidth={1.8} />
                  </div>

                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Reference range
                  </span>
                </div>

                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Estimated value before subsidy
                </p>

                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {formatCurrency(
                    latestMeasurement.marketValue.beforeSubsidy.min
                  )}{" "}
                  –
                  <br />
                  {formatCurrency(
                    latestMeasurement.marketValue.beforeSubsidy.max
                  )}
                  <span className="ml-1 text-sm font-semibold text-slate-500">
                    /day
                  </span>
                </p>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Actual recovery economics depend on technology, operating
                  costs, quality, logistics and buyer acceptance.
                </p>
              </div>
            </div>

            {/* DISCLAIMER */}

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Info className="h-4.5 w-4.5" strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Illustrative modelling only
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  These figures are estimated value ranges and are not vendor
                  quotes, buyer prices, guaranteed revenue or issued nitrogen
                  credits. Regulatory eligibility and verification remain
                  required.
                </p>
              </div>
            </div>
          </SectionCard>

          {/* CREDIT STATUS */}

          <SectionCard
            title="Credit readiness"
            description="Current status of the available recovery data."
          >
            <div className="space-y-3">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                    <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Recovery potential calculated
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Your latest nitrogen score has been successfully
                      calculated from facility measurement data.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <BadgeCheck className="h-5 w-5" strokeWidth={1.8} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Measurement source available
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Latest result is associated with a NABL-accredited
                      laboratory measurement.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <FileCheck2 className="h-5 w-5" strokeWidth={1.8} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Credit issuance not verified
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      ReLeaf has calculated recovery potential, but no actual
                      nitrogen credits are shown as issued without the required
                      verification and programme eligibility process.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-slate-500">
                    Current status
                  </span>

                  <StatusPill role="industry">
                    Recovery assessed
                  </StatusPill>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
           MEASUREMENT TREND
        ====================================================== */}

        <SectionCard
          title="Recovery performance trend"
          description="Comparison of the two completed facility measurements currently available."
        >
          <div className="grid gap-4 lg:grid-cols-3">
            <TrendItem
              label="Nitrogen mass"
              previous={previousMeasurement.nitrogenMassKgPerDay}
              latest={latestMeasurement.nitrogenMassKgPerDay}
              unit="kg/day"
            />

            <TrendItem
              label="Compliance ratio"
              previous={formatPercent(previousMeasurement.complianceRatio)}
              latest={formatPercent(latestMeasurement.complianceRatio)}
              unit=""
            />

            <TrendItem
              label="Effluent volume"
              previous={previousMeasurement.effluentVolume}
              latest={latestMeasurement.effluentVolume}
              unit="KLD"
            />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Activity className="h-5 w-5" strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Latest measurement
                  </p>

                  <p className="text-xs text-slate-500">
                    {latestMeasurement.sampleDate}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <InfoRow
                  label="Ammoniacal nitrogen"
                  value={`${latestMeasurement.ammoniacalN} mg/L`}
                  accent
                />

                <InfoRow
                  label="Calculated nitrogen mass"
                  value={`${latestMeasurement.nitrogenMassKgPerDay} kg/day`}
                  accent
                />

                <InfoRow
                  label="Compliance ratio"
                  value={formatPercent(
                    latestMeasurement.complianceRatio
                  )}
                  accent
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-100">
                  <Scale className="h-5 w-5" strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Previous measurement
                  </p>

                  <p className="text-xs text-slate-500">
                    {previousMeasurement.sampleDate}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <InfoRow
                  label="Ammoniacal nitrogen"
                  value={`${previousMeasurement.ammoniacalN} mg/L`}
                />

                <InfoRow
                  label="Calculated nitrogen mass"
                  value={`${previousMeasurement.nitrogenMassKgPerDay} kg/day`}
                />

                <InfoRow
                  label="Compliance ratio"
                  value={formatPercent(
                    previousMeasurement.complianceRatio
                  )}
                />
              </div>
            </div>
          </div>
        </SectionCard>

        {/* =====================================================
           RECOVERY PROFILE
        ====================================================== */}

        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <SectionCard
            title="Latest recovery profile"
            description="Key technical information used in the current nitrogen recovery assessment."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow
                label="Industry sector"
                value={latestMeasurement.sector}
              />

              <InfoRow
                label="Recoverable product"
                value={latestMeasurement.productType}
                accent
              />

              <InfoRow
                label="Effluent volume"
                value={`${latestMeasurement.effluentVolume} ${latestMeasurement.effluentVolumeUnit}`}
              />

              <InfoRow
                label="pH"
                value={latestMeasurement.ph}
              />

              <InfoRow
                label="TKN"
                value={`${latestMeasurement.tkn} mg/L`}
              />

              <InfoRow
                label="Score status"
                value="Completed"
                accent
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Measurement confidence"
            description="How the current recovery assessment is supported by the available data."
          >
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <Beaker className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Standard nitrogen mass method
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Nitrogen mass is calculated using the available
                    concentration and facility effluent volume inputs.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Verified compliance reference
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Compliance ratio is assessed against the applicable 50 mg/L
                    ammoniacal nitrogen reference limit.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Economic value is illustrative
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Value ranges use sector-specific modelling and should not be
                    treated as guaranteed market prices or issued credits.
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
           ORGANIZATION CONTEXT
        ====================================================== */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Factory className="h-6 w-6" strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-base font-bold text-slate-900">
                  {company}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Industry ID:{" "}
                  {user?.industryProfile?.industryId || "Pending assignment"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Current assessment is based on your latest available facility
                  measurement.
                </p>
              </div>
            </div>

            <Link
              to="/industry/facility-data"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md"
            >
              Manage facility data
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}