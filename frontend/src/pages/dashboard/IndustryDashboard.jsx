import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Beaker,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Factory,
  FileText,
  FlaskConical,
  Gauge,
  Leaf,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Waves,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { useAuth } from "../../context/AuthContext.jsx";

/* =========================================================
   STATIC DATA
   Using the real data currently provided by the user.
   Replace this object with API data when the dashboard API
   becomes available.
========================================================= */

const INDUSTRY_PROFILE = {
  company: {
    name: "M/s GreenDistill Bio-Refineries",
  },

  contact: {
    personName: "Prakash Patil",
    email: "krishnakadukar004@gmail.com",
    phone: "+919146238835",
  },

  address: {
    city: "Gokul Shirgaon",
    district: "Kolhapur",
    state: "Maharashtra",
    pincode: "416234",
  },

  industryProfile: {
    industryId: "IND-2C219C8FC3FD",
    sector: "Distilleries & Ethanol",
    pollutionCategory: "Red",
  },

  status: "active",

  profileCompleted: true,
};

const MEASUREMENTS = [
  {
    id: "6a96900b7fd1940a9a211114",

    sampleDate: "2026-08-26",

    sector: "distillery",

    readings: {
      ammoniacalN: 48.2,
      tkn: 100,
      ph: 5.5,
      effluentVolume: 250,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 12.05,

      complianceRatio: 0.964,

      viabilityClass: "viable",

      segregationFlag: null,

      productType: "ammonium_sulphate",

      marketValue: {
        estimatedGrossValuePerDayBeforeSubsidy: {
          min: 0,
          max: 361.5,
        },

        estimatedGrossValuePerDayAfterSubsidy: {
          min: 180.75,
          max: 662.75,
        },
      },

      footnote:
        "This sector may also have biogas recovery potential through anaerobic digestion, but biogas quantity and value are not included because the current inputs do not contain the BOD/COD data required for a reliable calculation.",

      calculationVersion:
        "nitrogen_score_v3_sector_value_range",
    },
  },

  {
    id: "6a968d827fd1940a9a211101",

    sampleDate: "2026-08-12",

    sector: "distillery",

    readings: {
      ammoniacalN: 44.5,
      tkn: 50,
      ph: 7.42,
      effluentVolume: 200,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 8.9,

      complianceRatio: 0.89,

      viabilityClass: "viable",

      productType: "ammonium_sulphate",

      marketValue: {
        estimatedGrossValuePerDayBeforeSubsidy: {
          min: 0,
          max: 267,
        },

        estimatedGrossValuePerDayAfterSubsidy: {
          min: 133.5,
          max: 489.5,
        },
      },

      calculationVersion:
        "nitrogen_score_v3_sector_value_range",
    },
  },
];

/* =========================================================
   HELPERS
========================================================= */

function getCompanyName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    INDUSTRY_PROFILE.company.name
  );
}

function formatDate(date) {
  if (!date) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function formatCurrency(value) {
  return `₹${Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatProduct(product) {
  if (!product) return "—";

  return product
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatSector(sector) {
  if (!sector) return "—";

  return sector.charAt(0).toUpperCase() + sector.slice(1);
}

/* =========================================================
   METRIC CARD
========================================================= */

function DashboardMetric({
  label,
  value,
  description,
  icon: Icon,
  accent = "emerald",
}) {
  const styles = {
    emerald:
      "border-emerald-100 bg-emerald-50/60 text-emerald-700",

    blue:
      "border-blue-100 bg-blue-50/60 text-blue-700",

    violet:
      "border-violet-100 bg-violet-50/60 text-violet-700",

    amber:
      "border-amber-100 bg-amber-50/60 text-amber-700",
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div
        className={`absolute left-0 top-0 h-1 w-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${
          accent === "emerald"
            ? "bg-emerald-500"
            : accent === "blue"
              ? "bg-blue-500"
              : accent === "violet"
                ? "bg-violet-500"
                : "bg-amber-500"
        }`}
      />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {label}
          </p>

          <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${styles[accent]}`}
        >
          <Icon
            className="h-5 w-5"
            strokeWidth={1.8}
          />
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   INFO CARD
========================================================= */

function InfoCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-slate-200 hover:bg-white">
      <div className="flex items-center gap-2 text-slate-400">
        {Icon && (
          <Icon
            className="h-3.5 w-3.5"
            strokeWidth={1.8}
          />
        )}

        <dt className="text-[10px] font-bold uppercase tracking-[0.12em]">
          {label}
        </dt>
      </div>

      <dd className="mt-2 text-sm font-semibold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

/* =========================================================
   QUICK ACTION
========================================================= */

function QuickAction({
  title,
  description,
  href,
  icon: Icon,
}) {
  return (
    <a
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-100 hover:shadow-sm"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
        <Icon
          className="h-5 w-5"
          strokeWidth={1.8}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>

      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600" />
    </a>
  );
}

/* =========================================================
   MAIN DASHBOARD
========================================================= */

export default function IndustryDashboard() {
  const { user } = useAuth();

  const company = getCompanyName(user);

  const latestMeasurement = MEASUREMENTS[0];
  const previousMeasurement = MEASUREMENTS[1];

  const latestScore = latestMeasurement.score;
  const previousScore = previousMeasurement.score;

  const nitrogenChange =
    latestScore.nitrogenMassKgPerDay -
    previousScore.nitrogenMassKgPerDay;

  const nitrogenPercentChange =
    previousScore.nitrogenMassKgPerDay > 0
      ? (nitrogenChange /
          previousScore.nitrogenMassKgPerDay) *
        100
      : 0;

  const ammoniacalNChange =
    latestMeasurement.readings.ammoniacalN -
    previousMeasurement.readings.ammoniacalN;

  const compliancePercent =
    latestScore.complianceRatio * 100;

  const legalLimit = 50;

  const remainingMargin =
    legalLimit -
    latestMeasurement.readings.ammoniacalN;

  const marketValue =
    latestScore.marketValue
      .estimatedGrossValuePerDayAfterSubsidy;

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-7">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <PageHeader
          role="industry"
          eyebrow="Recovery intelligence"
          title={`Welcome back, ${company}`}
          description="Monitor your latest facility performance, recovery potential and compliance position from your ReLeaf measurements."
        />

        {/* =====================================================
            MAIN INSIGHT BANNER
        ===================================================== */}

        <section className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-linear-to-r from-emerald-50 via-white to-white">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-emerald-100/40 blur-3xl" />

          <div className="relative flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Leaf
                  className="h-6 w-6"
                  strokeWidth={1.8}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    Recovery opportunity identified
                  </p>

                  <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                    Viable
                  </span>
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Your latest distillery measurement indicates
                  recoverable nitrogen potential for{" "}
                  <strong>
                    {formatProduct(
                      latestScore.productType
                    )}
                  </strong>
                  , with an illustrative estimated value of{" "}
                  <strong>
                    {formatCurrency(marketValue.min)} –{" "}
                    {formatCurrency(marketValue.max)}
                    /day
                  </strong>
                  .
                </p>
              </div>
            </div>

            <a
              href="/industry/recovery-score"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md"
            >
              View recovery score

              <ArrowRight
                className="h-4 w-4"
                strokeWidth={2}
              />
            </a>
          </div>
        </section>

        {/* =====================================================
            METRICS
        ===================================================== */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardMetric
            label="Recoverable nitrogen"
            value={`${latestScore.nitrogenMassKgPerDay} kg/day`}
            description="Calculated nitrogen mass from the latest facility measurement."
            icon={FlaskConical}
            accent="emerald"
          />

          <DashboardMetric
            label="Compliance position"
            value={`${compliancePercent.toFixed(1)}%`}
            description={`${remainingMargin.toFixed(
              1
            )} mg/L margin remains before the 50 mg/L reference limit.`}
            icon={ShieldCheck}
            accent="blue"
          />

          <DashboardMetric
            label="Estimated value"
            value={`${formatCurrency(
              marketValue.min
            )} – ${formatCurrency(
              marketValue.max
            )}`}
            description="Illustrative estimated gross value per day after subsidy modelling."
            icon={TrendingUp}
            accent="violet"
          />

          <DashboardMetric
            label="Recovery viability"
            value="Viable"
            description={`Current classification for ${formatProduct(
              latestScore.productType
            )} recovery potential.`}
            icon={Leaf}
            accent="emerald"
          />
        </section>

        {/* =====================================================
            MAIN CONTENT
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">

          {/* ===================================================
              LATEST MEASUREMENT
          =================================================== */}

          <SectionCard
            title="Latest facility measurement"
            description={`Most recent laboratory measurement from ${formatDate(
              latestMeasurement.sampleDate
            )}.`}
          >
            <div className="grid gap-4 sm:grid-cols-2">

              <InfoCard
                label="Sector"
                value={formatSector(
                  latestMeasurement.sector
                )}
                icon={Factory}
              />

              <InfoCard
                label="Recoverable product"
                value={formatProduct(
                  latestScore.productType
                )}
                icon={PackageCheck}
              />

              <InfoCard
                label="Ammoniacal nitrogen"
                value={`${latestMeasurement.readings.ammoniacalN} mg/L`}
                icon={Beaker}
              />

              <InfoCard
                label="TKN"
                value={`${latestMeasurement.readings.tkn} mg/L`}
                icon={Activity}
              />

              <InfoCard
                label="pH"
                value={latestMeasurement.readings.ph}
                icon={Gauge}
              />

              <InfoCard
                label="Effluent volume"
                value={`${latestMeasurement.readings.effluentVolume} ${latestMeasurement.readings.effluentVolumeUnit.toUpperCase()}`}
                icon={Waves}
              />
            </div>

            <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                  strokeWidth={1.8}
                />

                <div>
                  <p className="text-sm font-bold text-emerald-900">
                    Laboratory result available
                  </p>

                  <p className="mt-1 text-xs leading-5 text-emerald-800/80">
                    {
                      latestMeasurement.laboratory
                        .name
                    }
                  </p>

                  {latestMeasurement.laboratory
                    .nablAccredited && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      NABL accredited laboratory
                    </div>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ===================================================
              COMPLIANCE STATUS
          =================================================== */}

          <SectionCard
            title="Current compliance"
            description="Position based on your latest ammoniacal nitrogen reading."
          >
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                    Current status
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    Within reference limit
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                  <ShieldCheck
                    className="h-5 w-5"
                    strokeWidth={1.8}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-600">
                The latest ammoniacal nitrogen reading is{" "}
                <strong>
                  {latestMeasurement.readings.ammoniacalN} mg/L
                </strong>
                , below the{" "}
                <strong>50 mg/L</strong> reference limit.
              </p>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{
                    width: `${Math.min(
                      compliancePercent,
                      100
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-500">
                <span>
                  {latestMeasurement.readings.ammoniacalN} mg/L
                </span>

                <span>50 mg/L limit</span>
              </div>
            </div>

            <div className="mt-4 grid gap-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Compliance ratio
                </p>

                <p className="mt-2 text-lg font-bold text-slate-900">
                  {latestScore.complianceRatio.toFixed(3)}×
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Margin remaining
                </p>

                <p className="mt-2 text-lg font-bold text-slate-900">
                  {remainingMargin.toFixed(1)} mg/L
                </p>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            TREND + RECOVERY ECONOMICS
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-2">

          {/* ===================================================
              MEASUREMENT TREND
          =================================================== */}

          <SectionCard
            title="Measurement trend"
            description="Comparison between your two latest facility measurements."
          >
            <div className="space-y-4">

              <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Nitrogen recovery potential
                  </p>

                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {previousScore.nitrogenMassKgPerDay} kg/day
                    <span className="mx-2 text-slate-300">
                      →
                    </span>
                    {latestScore.nitrogenMassKgPerDay} kg/day
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                  <TrendingUp className="h-4 w-4" />

                  +{nitrogenPercentChange.toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Ammoniacal nitrogen
                  </p>

                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {
                      previousMeasurement.readings
                        .ammoniacalN
                    }{" "}
                    mg/L
                    <span className="mx-2 text-slate-300">
                      →
                    </span>
                    {
                      latestMeasurement.readings
                        .ammoniacalN
                    }{" "}
                    mg/L
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                  <TrendingUp className="h-4 w-4" />

                  +{ammoniacalNChange.toFixed(1)} mg/L
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-white p-4">
                <div className="flex items-center gap-3">
                  <CalendarDays className="h-4 w-4 text-slate-400" />

                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Measurement period
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(
                        previousMeasurement.sampleDate
                      )}{" "}
                      to{" "}
                      {formatDate(
                        latestMeasurement.sampleDate
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ===================================================
              RECOVERY ECONOMICS
          =================================================== */}

          <SectionCard
            title="Recovery value opportunity"
            description="Illustrative economics generated by the current nitrogen score model."
          >
            <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700">
                    Estimated value per day
                  </p>

                  <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                    {formatCurrency(marketValue.min)} –{" "}
                    {formatCurrency(marketValue.max)}
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                  <TrendingUp
                    className="h-5 w-5"
                    strokeWidth={1.8}
                  />
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-600">
                Estimated gross value after subsidy modelling
                for nitrogen recovery.
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Recoverable product
                </p>

                <p className="mt-2 text-sm font-bold text-slate-900">
                  {formatProduct(
                    latestScore.productType
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Viability
                </p>

                <p className="mt-2">
                  <StatusPill role="industry">
                    <Leaf className="h-3 w-3" />
                    Viable
                  </StatusPill>
                </p>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            QUICK ACTIONS
        ===================================================== */}

        <SectionCard
          title="Continue your workflow"
          description="Move directly to the next areas of your Industry workspace."
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <QuickAction
              title="Facility data intake"
              description="Review and add facility measurements."
              href="/industry/intake"
              icon={ClipboardList}
            />

            <QuickAction
              title="Recovery score"
              description="Review nitrogen recovery potential."
              href="/industry/recovery-score"
              icon={FlaskConical}
            />

            <QuickAction
              title="Compliance monitoring"
              description="Review compliance early-warning signals."
              href="/industry/compliance"
              icon={AlertTriangle}
            />

            <QuickAction
              title="Marketplace"
              description="Explore material and recovery opportunities."
              href="/industry/marketplace"
              icon={Leaf}
            />
          </div>
        </SectionCard>

        {/* =====================================================
            FACILITY PROFILE
        ===================================================== */}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">

          <SectionCard
            title="Facility profile"
            description="Approved organization information from your ReLeaf account."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <InfoCard
                label="Organization"
                value={company}
                icon={Building2}
              />

              <InfoCard
                label="Industry ID"
                value={
                  INDUSTRY_PROFILE.industryProfile
                    .industryId
                }
                icon={FileText}
              />

              <InfoCard
                label="Sector"
                value={
                  INDUSTRY_PROFILE.industryProfile
                    .sector
                }
                icon={Factory}
              />

              <InfoCard
                label="Pollution category"
                value={
                  INDUSTRY_PROFILE.industryProfile
                    .pollutionCategory
                }
                icon={AlertTriangle}
              />

              <InfoCard
                label="Location"
                value={`${INDUSTRY_PROFILE.address.district}, ${INDUSTRY_PROFILE.address.state}`}
                icon={MapPin}
              />

              <InfoCard
                label="Account"
                value={
                  <StatusPill role="industry">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </StatusPill>
                }
                icon={ShieldCheck}
              />
            </dl>
          </SectionCard>

          {/* ===================================================
              MODEL NOTE
          =================================================== */}

          <SectionCard
            title="Important context"
            description="Understanding the current recovery intelligence."
          >
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="flex items-start gap-3">
                  <Sparkles
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    strokeWidth={1.8}
                  />

                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      Illustrative value modelling
                    </p>

                    <p className="mt-1.5 text-xs leading-5 text-amber-900/70">
                      Recovery values are illustrative model
                      estimates and are not guaranteed buyer
                      prices, vendor quotes or guaranteed
                      revenue.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-start gap-3">
                  <Droplets
                    className="mt-0.5 h-5 w-5 shrink-0 text-blue-600"
                    strokeWidth={1.8}
                  />

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Additional recovery potential
                    </p>

                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      {latestScore.footnote}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />

                Current score version:{" "}
                {latestScore.calculationVersion}
              </div>
            </div>
          </SectionCard>
        </div>

      </div>
    </WorkspaceLayout>
  );
}