// src/pages/recycler/RecyclerDashboard.jsx

import {
  Activity,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleCheck,
  Clock3,
  Factory,
  FlaskConical,
  Gauge,
  Leaf,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  MetricCard,
  PageHeader,
  SectionCard,
  StatusPill,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { useAuth } from "../../context/AuthContext.jsx";

/* =========================================================
   STATIC FRONTEND DATA
   ---------------------------------------------------------
   Current Recycler data supplied for frontend development.

   Future backend integration:
   Replace this static data with API responses without changing
   the calculation or UI structure.
========================================================= */

const RECYCLER_PROFILE = {
  _id: "6a9296fa7efdd50c3038b7c9",

  role: "recycler",
  status: "active",

  profileCompleted: true,
  profileCompletedAt: "2026-08-29T08:23:22.094Z",

  company: {
    name: "M/s EnviroCycle Resource Recovery LLP",
  },

  contact: {
    personName: "Tejas Powar",
    phone: "+919146874452",
    email: "official.codewave@gmail.com",
  },

  address: {
    line1: "Gat No. 312/1 & 312/2",
    line2: "Chakan Industrial Area Phase II",
    city: "Khed",
    district: "Kolhapur",
    state: "Maharashtra",
    pincode: "410501",
    country: "India",
  },

  recyclerProfile: {
    recoveryTechnologies: [
      "ammonia_stripping",
      "composting",
      "anaerobic_digestion",
    ],

    processingCapacity: {
      value: 200,
      unit: "kld",
    },

    cto: {
      hazardousWasteAuthorizationPresent: false,
      documentId: "6a9296fa7efdd50c3038b7ca",
    },
  },

  approval: {
    resubmissionCount: 0,
    reviewedAt: "2026-08-29T08:24:02.238Z",
  },

  createdAt: "2026-08-29T08:23:22.097Z",
  updatedAt: "2026-08-31T06:07:18.205Z",
  lastLoginAt: "2026-08-31T06:07:18.205Z",
};

const RECYCLER_LISTINGS = [
  {
    _id: "6a952783289e44d1ad75a197",

    listingType: "recycler_product",
    ownerId: "6a9296fa7efdd50c3038b7c9",

    status: "active",

    listingId: "LST-82037305A200",

    validFrom: "2026-08-31T07:04:35.267Z",
    createdAt: "2026-08-31T07:04:35.268Z",
    updatedAt: "2026-08-31T07:04:35.268Z",

    productOffer: {
      recyclerUserId: "6a9296fa7efdd50c3038b7c9",

      productType: "ammonium_sulphate",

      availableQuantityKgPerDay: 2500,

      originalQuantityTonnes: 25,
      availabilityPeriodDays: 10,

      offerPricePerKg: 4,
      originalPricePerTonne: 4000,

      productionDate: "2026-08-31T00:00:00.000Z",

      batchNumber: "EAS-26-AUG-B04",

      certificateOfAnalysisDocumentId:
        "6a952764289e44d1ad75a196",

      quality: {
        ammoniacalNitrogenPercent: 20.82,
        moisturePercent: 0.62,
        freeAcidityPercent: 0.019,
        sulphurPercent: 23.45,
        fcoStatus: "passed",
      },
    },
  },

  {
    _id: "6a9657977fd1940a9a21109e",

    listingType: "recycler_product",
    ownerId: "6a9296fa7efdd50c3038b7c9",

    status: "active",

    listingId: "LST-516C52E69DE0",

    validFrom: "2026-09-01T04:41:59.479Z",
    createdAt: "2026-09-01T04:41:59.487Z",
    updatedAt: "2026-09-01T04:41:59.487Z",

    productOffer: {
      recyclerUserId: "6a9296fa7efdd50c3038b7c9",

      productType: "ammonium_sulphate",

      availableQuantityKgPerDay: 5000,

      originalQuantityTonnes: 30,
      availabilityPeriodDays: 6,

      offerPricePerKg: 5,
      originalPricePerTonne: 5000,

      productionDate: "2026-09-01T00:00:00.000Z",

      batchNumber: "EAS-26-AUG-B09",

      certificateOfAnalysisDocumentId:
        "6a9656f182c05d8648da3d45",

      quality: {
        ammoniacalNitrogenPercent: 20.95,
        moisturePercent: 0.48,
        freeAcidityPercent: 0.015,
        sulphurPercent: 23.6,
        fcoStatus: "passed",
      },
    },
  },
];

/* =========================================================
   CREDIT RULE
========================================================= */

const CREDIT_RULE = {
  creditPerKgNitrogen: 1,
  version: "releaf_recycler_nitrogen_v1",
};

/* =========================================================
   HELPERS
========================================================= */

function formatNumber(value, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(Number(value) || 0);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatProductName(value) {
  if (!value) return "—";

  return value
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

function formatTechnology(value) {
  if (!value) return "—";

  return value
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

function calculateListingData(listing) {
  const product = listing?.productOffer || {};

  const quantityTonnes =
    Number(product.originalQuantityTonnes) || 0;

  const quantityKg = quantityTonnes * 1000;

  const nitrogenPercent =
    Number(
      product?.quality?.ammoniacalNitrogenPercent
    ) || 0;

  const recoveredNitrogenKg =
    quantityKg * (nitrogenPercent / 100);

  const recoveryCredits =
    recoveredNitrogenKg *
    CREDIT_RULE.creditPerKgNitrogen;

  const batchValue =
    quantityTonnes *
    (Number(product.originalPricePerTonne) || 0);

  return {
    quantityTonnes,
    quantityKg,
    nitrogenPercent,
    recoveredNitrogenKg,
    recoveryCredits,
    batchValue,
  };
}

function getCompanyName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    RECYCLER_PROFILE.company.name
  );
}

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

function Info({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition-colors hover:border-slate-200 hover:bg-slate-50">
      <div className="flex items-center gap-2">
        {Icon ? (
          <Icon
            className="h-3.5 w-3.5 text-sky-600"
            strokeWidth={1.9}
          />
        ) : null}

        <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
          {label}
        </dt>
      </div>

      <dd className="mt-2 text-sm font-semibold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

function TechnologyCard({ technology }) {
  return (
    <div className="group rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-100 hover:bg-white hover:shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
          <Factory
            className="h-4.5 w-4.5"
            strokeWidth={1.8}
          />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">
            {formatTechnology(technology)}
          </p>

          <p className="mt-0.5 text-xs text-slate-500">
            Recovery technology
          </p>
        </div>
      </div>
    </div>
  );
}

function ProductListingCard({
  listing,
  calculation,
}) {
  const product = listing.productOffer;

  const quality = product.quality;

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:border-sky-200 hover:shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-100">
            <FlaskConical
              className="h-5 w-5"
              strokeWidth={1.8}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {formatProductName(product.productType)}
              </h3>

              <StatusPill>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Active
              </StatusPill>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Batch{" "}
              <span className="font-semibold text-slate-700">
                {product.batchNumber}
              </span>
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Listing {listing.listingId}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />

            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              FCO Passed
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Quantity
          </p>

          <p className="mt-1.5 text-base font-bold text-slate-900">
            {formatNumber(
              calculation.quantityTonnes
            )}{" "}
            t
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Nitrogen
          </p>

          <p className="mt-1.5 text-base font-bold text-slate-900">
            {calculation.nitrogenPercent}%
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Recovery
          </p>

          <p className="mt-1.5 text-base font-bold text-emerald-600">
            {formatNumber(
              calculation.recoveredNitrogenKg
            )}{" "}
            kg
          </p>
        </div>

        <div className="rounded-xl bg-sky-50 p-3 ring-1 ring-sky-100">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-sky-500">
            Credits
          </p>

          <p className="mt-1.5 text-base font-bold text-sky-700">
            {formatNumber(
              calculation.recoveryCredits
            )}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <span>
            Available:{" "}
            <strong className="text-slate-700">
              {formatNumber(
                product.availableQuantityKgPerDay
              )}{" "}
              kg/day
            </strong>
          </span>

          <span>
            Price:{" "}
            <strong className="text-slate-700">
              ₹{product.offerPricePerKg}/kg
            </strong>
          </span>

          <span>
            Produced:{" "}
            <strong className="text-slate-700">
              {formatDate(product.productionDate)}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <CalendarDays className="h-3.5 w-3.5 text-sky-600" />

          {product.availabilityPeriodDays} days availability
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
          <span className="text-xs text-slate-500">
            Sulphur
          </span>

          <span className="text-xs font-bold text-slate-800">
            {quality.sulphurPercent}%
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
          <span className="text-xs text-slate-500">
            Estimated batch value
          </span>

          <span className="text-xs font-bold text-slate-800">
            {formatCurrency(calculation.batchValue)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN DASHBOARD
========================================================= */

export default function RecyclerDashboard() {
  const { user } = useAuth();

  const [refreshing, setRefreshing] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState(new Date());

  const company = getCompanyName(user);

  const dashboardData = useMemo(() => {
    const activeListings =
      RECYCLER_LISTINGS.filter(
        (listing) => listing.status === "active"
      );

    const listingCalculations =
      activeListings.map((listing) => ({
        listing,
        calculation:
          calculateListingData(listing),
      }));

    const totals =
      listingCalculations.reduce(
        (result, item) => {
          const calculation =
            item.calculation;

          result.productTonnes +=
            calculation.quantityTonnes;

          result.productKg +=
            calculation.quantityKg;

          result.recoveredNitrogenKg +=
            calculation.recoveredNitrogenKg;

          result.recoveryCredits +=
            calculation.recoveryCredits;

          result.totalBatchValue +=
            calculation.batchValue;

          result.totalAvailableKgPerDay +=
            Number(
              item.listing.productOffer
                .availableQuantityKgPerDay
            ) || 0;

          return result;
        },
        {
          productTonnes: 0,
          productKg: 0,
          recoveredNitrogenKg: 0,
          recoveryCredits: 0,
          totalBatchValue: 0,
          totalAvailableKgPerDay: 0,
        }
      );

    const weightedNitrogenPercentage =
      totals.productKg > 0
        ? (totals.recoveredNitrogenKg /
            totals.productKg) *
          100
        : 0;

    const latestListing =
      [...activeListings].sort(
        (a, b) =>
          new Date(b.createdAt) -
          new Date(a.createdAt)
      )[0];

    return {
      activeListings,
      listingCalculations,
      totals,
      weightedNitrogenPercentage,
      latestListing,
    };
  }, []);

  async function handleRefresh() {
    if (refreshing) return;

    setRefreshing(true);

    await new Promise((resolve) => {
      setTimeout(resolve, 650);
    });

    setLastUpdated(new Date());

    setRefreshing(false);
  }

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        {/* =====================================================
            HEADER
        ===================================================== */}

        <PageHeader
          eyebrow="Recycler workspace"
          title={`Welcome back, ${company}`}
          description="Monitor your recovered products, nitrogen recovery performance, active marketplace inventory and Recycler Recovery Credits."
          action={
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:flex">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />

                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>

                Account active
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-sky-200 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshing
                      ? "animate-spin"
                      : ""
                  }`}
                />

                {refreshing
                  ? "Refreshing"
                  : "Refresh"}
              </button>
            </div>
          }
        />

        {/* =====================================================
            PRIMARY HERO
        ===================================================== */}

        <section className="relative overflow-hidden rounded-3xl border border-sky-100 bg-linear-to-br from-cyan-600 via-sky-600 to-blue-700 p-6 text-white shadow-lg shadow-sky-100 sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

          <div className="pointer-events-none absolute bottom-0 left-1/4 h-40 w-40 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative grid gap-8 xl:grid-cols-[1.3fr_0.7fr] xl:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-sky-50 backdrop-blur-sm">
                <Award className="h-4 w-4" />

                Recycler Recovery Credit Balance
              </div>

              <p className="mt-5 text-sm font-medium text-sky-100">
                Total nitrogen recovered from your
                current verified product batches
              </p>

              <div className="mt-2 flex flex-wrap items-end gap-3">
                <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
                  {formatNumber(
                    dashboardData.totals
                      .recoveryCredits
                  )}
                </h1>

                <span className="mb-2 text-lg font-semibold text-sky-100">
                  Recovery Credits
                </span>
              </div>

              <p className="mt-4 max-w-2xl text-sm leading-6 text-sky-100">
                Credits are calculated directly from
                verified nitrogen recovery.
                <span className="ml-1 font-semibold text-white">
                  1 kg recovered nitrogen = 1
                  Recovery Credit.
                </span>
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Nitrogen recovered
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {formatNumber(
                      dashboardData.totals
                        .recoveredNitrogenKg
                    )}{" "}
                    kg
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Verified batches
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {
                      dashboardData
                        .activeListings.length
                    }
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Product recovered
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {formatNumber(
                      dashboardData.totals
                        .productTonnes
                    )}{" "}
                    tonnes
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                  <TrendingUp className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold">
                    Recovery performance
                  </p>

                  <p className="text-xs text-sky-100">
                    Based on verified product quality
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-sky-100">
                      Average nitrogen recovery
                    </p>

                    <p className="mt-1 text-4xl font-bold">
                      {dashboardData.weightedNitrogenPercentage.toFixed(
                        2
                      )}
                      %
                    </p>
                  </div>

                  <Activity className="h-8 w-8 text-cyan-100" />
                </div>

                <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{
                      width: `${Math.min(
                        dashboardData.weightedNitrogenPercentage,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-4 text-xs leading-5 text-sky-100">
                  Calculated from the ammoniacal
                  nitrogen percentage of each
                  verified Ammonium Sulphate batch.
                </p>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/10 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Current available inventory
                  </p>

                  <p className="mt-1.5 text-2xl font-bold">
                    {formatNumber(
                      dashboardData.totals
                        .totalAvailableKgPerDay
                    )}{" "}
                    kg/day
                  </p>

                  <p className="mt-1 text-xs text-sky-100">
                    Across active product listings
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            KEY METRICS
        ===================================================== */}

        <section
          aria-label="Recycler key metrics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            label="Recovery Credits"
            value={formatNumber(
              dashboardData.totals
                .recoveryCredits
            )}
            hint="1 kg recovered nitrogen = 1 credit."
            icon={<Award className="h-5 w-5" />}
          />

          <MetricCard
            label="Nitrogen recovered"
            value={`${formatNumber(
              dashboardData.totals
                .recoveredNitrogenKg
            )} kg`}
            hint="Calculated from verified batch quality."
            icon={
              <FlaskConical className="h-5 w-5" />
            }
          />

          <MetricCard
            label="Active products"
            value={
              dashboardData.activeListings.length
            }
            hint="Product listings currently active."
            icon={
              <PackageCheck className="h-5 w-5" />
            }
          />

          <MetricCard
            label="Recovered product"
            value={`${formatNumber(
              dashboardData.totals.productTonnes
            )} t`}
            hint="Total quantity across verified batches."
            icon={<Package className="h-5 w-5" />}
          />
        </section>

        {/* =====================================================
            PRODUCT OVERVIEW + RECYCLER READINESS
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <SectionCard
            title="Active recovered products"
            description="Your current marketplace inventory with verified quality and nitrogen recovery information."
            action={
              <div className="hidden items-center gap-2 text-xs font-medium text-slate-400 sm:flex">
                <Clock3 className="h-3.5 w-3.5" />

                Updated{" "}
                {lastUpdated.toLocaleTimeString(
                  "en-IN",
                  {
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                )}
              </div>
            }
          >
            <div className="space-y-4">
              {dashboardData.listingCalculations.map(
                ({
                  listing,
                  calculation,
                }) => (
                  <ProductListingCard
                    key={listing._id}
                    listing={listing}
                    calculation={calculation}
                  />
                )
              )}
            </div>
          </SectionCard>

          <div className="space-y-6">
            <SectionCard
              title="Recycler readiness"
              description="Current account and operational status."
            >
              <div className="space-y-3">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Account active
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Your Recycler account is
                        currently active and ready to
                        manage products.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-sky-100">
                      <ShieldCheck className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Profile completed
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Your Recycler profile has been
                        completed and reviewed.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                      <BadgeCheck className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Product quality verified
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        All current active batches have
                        an FCO status of passed.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Processing profile"
              description="Core operational information from your Recycler profile."
            >
              <div className="space-y-3">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
                      <Gauge className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Processing capacity
                      </p>

                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {
                          RECYCLER_PROFILE
                            .recyclerProfile
                            .processingCapacity.value
                        }{" "}
                        {
                          RECYCLER_PROFILE
                            .recyclerProfile
                            .processingCapacity.unit
                        }
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
                      <Factory className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Recovery technologies
                      </p>

                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {
                          RECYCLER_PROFILE
                            .recyclerProfile
                            .recoveryTechnologies
                            .length
                        }
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm ring-1 ring-slate-100">
                      <Zap className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Active product inventory
                      </p>

                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {formatNumber(
                          dashboardData.totals
                            .totalAvailableKgPerDay
                        )}{" "}
                        kg/day
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* =====================================================
            CREDIT + BUSINESS SUMMARY
        ===================================================== */}

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <SectionCard
            title="How your Recovery Credits are calculated"
            description="The calculation is based only on recovered product quantity and verified ammoniacal nitrogen concentration."
          >
            <div className="rounded-2xl border border-sky-100 bg-linear-to-br from-sky-50 to-white p-5">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-sky-100">
                    <Package className="h-4.5 w-4.5" />
                  </div>

                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Step 1
                  </p>

                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    Product quantity
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Convert the recovered product
                    quantity from tonnes into
                    kilograms.
                  </p>

                  <p className="mt-3 text-sm font-bold text-sky-700">
                    {formatNumber(
                      dashboardData.totals
                        .productTonnes
                    )}{" "}
                    tonnes ={" "}
                    {formatNumber(
                      dashboardData.totals
                        .productKg
                    )}{" "}
                    kg
                  </p>
                </div>

                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                    <FlaskConical className="h-4.5 w-4.5" />
                  </div>

                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Step 2
                  </p>

                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    Recover nitrogen
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Apply the verified ammoniacal
                    nitrogen percentage for each
                    product batch.
                  </p>

                  <p className="mt-3 text-sm font-bold text-emerald-600">
                    {formatNumber(
                      dashboardData.totals
                        .recoveredNitrogenKg
                    )}{" "}
                    kg nitrogen
                  </p>
                </div>

                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                    <Award className="h-4.5 w-4.5" />
                  </div>

                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Step 3
                  </p>

                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    Issue credits
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Each kilogram of recovered
                    nitrogen produces one Recovery
                    Credit.
                  </p>

                  <p className="mt-3 text-sm font-bold text-violet-700">
                    {formatNumber(
                      dashboardData.totals
                        .recoveryCredits
                    )}{" "}
                    Credits
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-sky-100 bg-white px-4 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs font-semibold text-slate-600">
                    ReLeaf Credit Rule
                  </p>

                  <p className="text-sm font-bold text-sky-700">
                    1 kg Nitrogen = 1 Recovery Credit
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Current inventory value"
            description="Estimated value of the original quantity represented by your active product listings."
          >
            <div className="flex h-full flex-col justify-between rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50/70 to-white p-6">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                  <BarChart3 className="h-5 w-5" />
                </div>

                <p className="mt-5 text-xs font-bold uppercase tracking-[0.15em] text-emerald-600">
                  Active batch value
                </p>

                <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
                  {formatCurrency(
                    dashboardData.totals
                      .totalBatchValue
                  )}
                </p>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Calculated from the original
                  quantity of each active batch and
                  its listed original price per
                  tonne.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Listings
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {
                      dashboardData
                        .activeListings.length
                    }
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Inventory
                  </p>

                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatNumber(
                      dashboardData.totals
                        .productTonnes
                    )}{" "}
                    t
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            ORGANIZATION + TECHNOLOGY
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <SectionCard
            title="Organization snapshot"
            description="Core account information currently available for your Recycler workspace."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info
                label="Organization"
                value={RECYCLER_PROFILE.company.name}
                icon={Building2}
              />

              <Info
                label="Contact person"
                value={
                  RECYCLER_PROFILE.contact
                    .personName
                }
                icon={UserRound}
              />

              <Info
                label="Account status"
                value={
                  <StatusPill>
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </StatusPill>
                }
                icon={CircleCheck}
              />

              <Info
                label="Role"
                value="Recycler"
                icon={Leaf}
              />

              <Info
                label="Processing capacity"
                value={`${RECYCLER_PROFILE.recyclerProfile.processingCapacity.value} ${RECYCLER_PROFILE.recyclerProfile.processingCapacity.unit}`}
                icon={Gauge}
              />

              <Info
                label="Profile status"
                value={
                  RECYCLER_PROFILE.profileCompleted
                    ? "Completed"
                    : "Pending"
                }
                icon={BadgeCheck}
              />
            </dl>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-sky-600" />

                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Contact
                  </p>
                </div>

                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {
                    RECYCLER_PROFILE.contact
                      .phone
                  }
                </p>

                <p className="mt-1 break-all text-xs text-slate-500">
                  {
                    RECYCLER_PROFILE.contact
                      .email
                  }
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-sky-600" />

                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Location
                  </p>
                </div>

                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {
                    RECYCLER_PROFILE.address
                      .city
                  }
                  ,{" "}
                  {
                    RECYCLER_PROFILE.address
                      .state
                  }
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {
                    RECYCLER_PROFILE.address
                      .country
                  }
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Recovery technologies"
            description="Technologies currently listed in your approved Recycler profile."
          >
            <div className="grid gap-3">
              {RECYCLER_PROFILE.recyclerProfile.recoveryTechnologies.map(
                (technology) => (
                  <TechnologyCard
                    key={technology}
                    technology={technology}
                  />
                )
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Recovery profile ready
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Your Recycler workspace currently
                    has three recovery technologies
                    configured along with active
                    recovered-product listings.
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            TRACEABILITY
        ===================================================== */}

        <SectionCard
          title="Dashboard calculation traceability"
          description="The current dashboard values are calculated from the Recycler profile and active recovered-product listing data supplied to this frontend."
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
                <PackageCheck className="h-4.5 w-4.5" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                Product listings
              </h3>

              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                Active listings provide product
                quantity, batch identity, pricing
                and availability information.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                Quality verification
              </h3>

              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                Ammoniacal nitrogen percentage and
                FCO status are taken directly from
                each product quality record.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-slate-100">
                <Award className="h-4.5 w-4.5" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                Recovery Credits
              </h3>

              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                Recovered nitrogen is calculated
                for every verified batch and
                converted using the one kilogram
                equals one credit rule.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

              <p className="text-xs leading-5 text-slate-500">
                Calculation version:{" "}
                <span className="font-semibold text-slate-700">
                  {CREDIT_RULE.version}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <CalendarDays className="h-4 w-4 text-sky-600" />

              Latest active batch:{" "}
              {dashboardData.latestListing
                ? formatDate(
                    dashboardData.latestListing
                      .productOffer.productionDate
                  )
                : "—"}
            </div>
          </div>
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}