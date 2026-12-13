// src/pages/recycler/RecyclerCredits.jsx

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FlaskConical,
  Info,
  Leaf,
  Package,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  WalletCards,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  MetricCard,
  PageHeader,
  SectionCard,
  StatusPill,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { getMyMarketplaceListings } from "../../services/marketplace.service.js";

/* =========================================================
   STATIC FRONTEND DATA
   ---------------------------------------------------------
   This data mirrors the current recycler_product listings.

   Future backend integration:
   Replace RECYCLER_LISTINGS with Axios API data without
   changing the calculation/UI logic.
========================================================= */

const RECYCLER_LISTINGS = [
  {
    _id: "6a9657977fd1940a9a21109e",
    listingType: "recycler_product",
    listingId: "LST-516C52E69DE0",
    status: "active",
    createdAt: "2026-09-01T04:41:59.487Z",

    productOffer: {
      productType: "ammonium_sulphate",
      availableQuantityKgPerDay: 5000,
      originalQuantityTonnes: 30,
      availabilityPeriodDays: 6,
      offerPricePerKg: 5,
      originalPricePerTonne: 5000,
      productionDate: "2026-09-01T00:00:00.000Z",
      batchNumber: "EAS-26-AUG-B09",

      quality: {
        ammoniacalNitrogenPercent: 20.95,
        moisturePercent: 0.48,
        freeAcidityPercent: 0.015,
        sulphurPercent: 23.6,
        fcoStatus: "passed",
      },
    },
  },

  {
    _id: "6a952783289e44d1ad75a197",
    listingType: "recycler_product",
    listingId: "LST-82037305A200",
    status: "active",
    createdAt: "2026-08-31T07:04:35.268Z",

    productOffer: {
      productType: "ammonium_sulphate",
      availableQuantityKgPerDay: 2500,
      originalQuantityTonnes: 25,
      availabilityPeriodDays: 10,
      offerPricePerKg: 4,
      originalPricePerTonne: 4000,
      productionDate: "2026-08-31T00:00:00.000Z",
      batchNumber: "EAS-26-AUG-B04",

      quality: {
        ammoniacalNitrogenPercent: 20.82,
        moisturePercent: 0.62,
        freeAcidityPercent: 0.019,
        sulphurPercent: 23.45,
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
  unitLabel: "Recovery Credit",
  calculationVersion: "releaf_recycler_nitrogen_v1",
};

/* =========================================================
   HELPERS
========================================================= */

function formatNumber(value, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(value);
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
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function calculateListingCredits(listing) {
  const quantityTonnes =
    Number(listing?.productOffer?.originalQuantityTonnes) || 0;

  const nitrogenPercent =
    Number(listing?.productOffer?.quality?.ammoniacalNitrogenPercent) || 0;

  const quantityKg = quantityTonnes * 1000;

  const recoveredNitrogenKg =
    quantityKg * (nitrogenPercent / 100);

  const credits =
    recoveredNitrogenKg * CREDIT_RULE.creditPerKgNitrogen;

  return {
    quantityTonnes,
    quantityKg,
    nitrogenPercent,
    recoveredNitrogenKg,
    credits,
  };
}

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

function LiveIndicator({ isDemoData = false }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
        isDemoData
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-emerald-100 bg-emerald-50 text-emerald-700"
      }`}
    >
      <span className="relative flex h-2 w-2">
        {!isDemoData ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
        ) : null}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            isDemoData ? "bg-amber-500" : "bg-emerald-500"
          }`}
        />
      </span>

      {isDemoData
        ? "Demo data · Sample batches"
        : "Demo data · Credit estimate"}
    </div>
  );
}

function QualityRow({ label, value, suffix = "%" }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="text-xs font-medium text-slate-500">
        {label}
      </span>

      <span className="text-sm font-bold text-slate-800">
        {value}
        {suffix}
      </span>
    </div>
  );
}

function CalculationStep({
  number,
  title,
  value,
  description,
  icon: Icon,
}) {
  return (
    <div className="relative flex gap-4">
      <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-100">
        <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
      </div>

      <div className="min-w-0 flex-1 pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Step {number}
          </span>

          <p className="text-sm font-bold text-slate-900">
            {title}
          </p>
        </div>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>

        <p className="mt-2 text-base font-bold text-sky-700">
          {value}
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   CREDIT BATCH CARD
========================================================= */

function CreditBatchCard({ listing, calculation, index }) {
  const [expanded, setExpanded] = useState(false);

  const product = listing.productOffer;
  const quality = product.quality;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:border-sky-200 hover:shadow-md">
      <div className="border-b border-slate-100 bg-linear-to-r from-white via-sky-50/40 to-white px-5 py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Batch {index + 1}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Batch ID{" "}
                <span className="font-semibold text-slate-700">
                  {product.batchNumber}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill>
              <CheckCircle2 className="h-3.5 w-3.5" />
              FCO Passed
            </StatusPill>

            <span className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700">
              {formatNumber(calculation.credits)} Credits
            </span>
          </div>
        </div>
      </div>

      <div className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Product quantity
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {formatNumber(calculation.quantityTonnes)}{" "}
            <span className="text-sm font-semibold text-slate-400">
              tonnes
            </span>
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {formatNumber(calculation.quantityKg)} kg product
          </p>
        </div>

        <div className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Ammoniacal nitrogen
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {calculation.nitrogenPercent}%
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Verified product quality value
          </p>
        </div>

        <div className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Recovered nitrogen
          </p>

          <p className="mt-2 text-xl font-bold text-emerald-600">
            {formatNumber(calculation.recoveredNitrogenKg)}
            <span className="ml-1 text-sm font-semibold text-emerald-500">
              kg
            </span>
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Eligible for credit calculation
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-5 py-4">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex w-full items-center justify-between rounded-xl px-1 text-left transition-colors hover:text-sky-700"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Info className="h-4 w-4 text-sky-600" />
            View calculation and quality details
          </span>

          {expanded ? (
            <ArrowUpRight className="h-4 w-4 text-slate-400" />
          ) : (
            <ArrowDownRight className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {expanded && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-sky-700">
                Credit calculation
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Product quantity
                  </p>

                  <p className="mt-1 font-bold text-slate-900">
                    {calculation.quantityTonnes} tonnes × 1,000
                  </p>
                </div>

                <div className="flex items-center gap-2 text-slate-400">
                  <span className="h-px flex-1 bg-sky-100" />
                  ×
                  <span className="h-px flex-1 bg-sky-100" />
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Nitrogen concentration
                  </p>

                  <p className="mt-1 font-bold text-slate-900">
                    {calculation.nitrogenPercent} ÷ 100
                  </p>
                </div>

                <div className="rounded-xl bg-white p-4 ring-1 ring-sky-100">
                  <p className="text-xs font-semibold text-slate-500">
                    Recovered nitrogen
                  </p>

                  <p className="mt-1 text-xl font-bold text-emerald-600">
                    {formatNumber(calculation.recoveredNitrogenKg)} kg N
                  </p>
                </div>

                <div className="rounded-xl bg-sky-600 p-4 text-white">
                  <p className="text-xs font-medium text-sky-100">
                    Recovery Credits
                  </p>

                  <p className="mt-1 text-2xl font-bold">
                    {formatNumber(calculation.credits)}
                  </p>

                  <p className="mt-1 text-xs text-sky-100">
                    1 kg Nitrogen = 1 Recovery Credit
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />

                <p className="text-sm font-bold text-slate-900">
                  Batch quality verification
                </p>
              </div>

              <div className="mt-4 divide-y divide-slate-200">
                <QualityRow
                  label="Ammoniacal nitrogen"
                  value={quality.ammoniacalNitrogenPercent}
                />

                <QualityRow
                  label="Moisture"
                  value={quality.moisturePercent}
                />

                <QualityRow
                  label="Free acidity"
                  value={quality.freeAcidityPercent}
                />

                <QualityRow
                  label="Sulphur"
                  value={quality.sulphurPercent}
                />
              </div>

              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-emerald-600" />

                  <p className="text-xs font-bold text-emerald-700">
                    FCO quality status: Passed
                  </p>
                </div>
              </div>

              <div className="mt-4 text-xs leading-5 text-slate-500">
                <span className="font-semibold text-slate-700">
                  Production date:
                </span>{" "}
                {formatDate(product.productionDate)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function RecyclerCredits() {
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [liveListings, setLiveListings] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(true);

  async function loadProductListings() {
    try {
      const response = await getMyMarketplaceListings({
        listingType: "recycler_product",
        page: 1,
        limit: 50,
      });
      const items = (response?.items || []).filter(
        (item) => item?.productOffer?.originalQuantityTonnes > 0
      );
      if (items.length > 0) {
        setLiveListings(items);
        setUsingDemoData(false);
      } else {
        setLiveListings([]);
        setUsingDemoData(true);
      }
    } catch {
      setLiveListings([]);
      setUsingDemoData(true);
    } finally {
      setLastUpdated(new Date());
    }
  }

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const response = await getMyMarketplaceListings({
          listingType: "recycler_product",
          page: 1,
          limit: 50,
        });
        if (!active) return;
        const items = (response?.items || []).filter(
          (item) => item?.productOffer?.originalQuantityTonnes > 0
        );
        if (items.length > 0) {
          setLiveListings(items);
          setUsingDemoData(false);
        } else {
          setLiveListings([]);
          setUsingDemoData(true);
        }
      } catch {
        if (!active) return;
        setLiveListings([]);
        setUsingDemoData(true);
      } finally {
        if (active) setLastUpdated(new Date());
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const creditData = useMemo(() => {
    const sourceListings =
      liveListings.length > 0 ? liveListings : RECYCLER_LISTINGS;

    const batches = sourceListings.map((listing) => ({
      listing,
      calculation: calculateListingCredits(listing),
    }));

    const totals = batches.reduce(
      (result, item) => {
        result.productTonnes += item.calculation.quantityTonnes;
        result.productKg += item.calculation.quantityKg;
        result.recoveredNitrogenKg +=
          item.calculation.recoveredNitrogenKg;
        result.credits += item.calculation.credits;

        return result;
      },
      {
        productTonnes: 0,
        productKg: 0,
        recoveredNitrogenKg: 0,
        credits: 0,
      }
    );

    return {
      batches,
      totals,
    };
  }, [liveListings]);

  async function handleRefresh() {
    if (refreshing) return;

    setRefreshing(true);
    await loadProductListings();
    setRefreshing(false);
  }

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        {/* =====================================================
            HEADER
        ===================================================== */}

        <PageHeader
          eyebrow="Recycler credit workspace"
          title="Nitrogen Recovery Credits"
          description="Track the nitrogen recovered through your recycled product batches and preview estimated Recovery Credits."
          action={
            <div className="flex items-center gap-2">
              <LiveIndicator isDemoData={usingDemoData} />

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-sky-200 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshing ? "animate-spin" : ""
                  }`}
                />

                {refreshing ? "Refreshing" : "Refresh"}
              </button>
            </div>
          }
        />

        {/* =====================================================
            HERO CREDIT CARD
        ===================================================== */}

        <section className="relative overflow-hidden rounded-3xl border border-sky-100 bg-linear-to-br from-sky-600 via-cyan-600 to-blue-700 p-6 text-white shadow-lg shadow-sky-100 sm:p-8">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/3 rounded-full bg-white/10 blur-3xl" />

          <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative grid gap-8 xl:grid-cols-[1.25fr_0.75fr] xl:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-sky-50 backdrop-blur-sm">
                <Award className="h-4 w-4" />

                Recycler Recovery Credit Balance
              </div>

              <p className="mt-5 text-sm font-medium text-sky-100">
                Total nitrogen recovered from verified product batches
              </p>

              <div className="mt-2 flex flex-wrap items-end gap-3">
                <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
                  {formatNumber(creditData.totals.credits)}
                </h1>

                <span className="mb-2 text-lg font-semibold text-sky-100">
                  Recovery Credits
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Nitrogen recovered
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {formatNumber(
                      creditData.totals.recoveredNitrogenKg
                    )}{" "}
                    kg
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Verified batches
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {creditData.batches.length}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100">
                    Product processed
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {formatNumber(
                      creditData.totals.productTonnes
                    )}{" "}
                    tonnes
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                  <Leaf className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold">
                    Recovery performance
                  </p>

                  <p className="text-xs text-sky-100">
                    Based on current verified listings
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-sky-100">
                      Nitrogen recovery rate
                    </p>

                    <p className="mt-1 text-3xl font-bold">
                      {(
                        (creditData.totals.recoveredNitrogenKg /
                          creditData.totals.productKg) *
                        100
                      ).toFixed(2)}
                      %
                    </p>
                  </div>

                  <TrendingUp className="h-8 w-8 text-cyan-200" />
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{
                      width: `${Math.min(
                        (creditData.totals.recoveredNitrogenKg /
                          creditData.totals.productKg) *
                          100,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs leading-5 text-sky-100">
                  Calculated from the ammoniacal nitrogen percentage
                  reported for each recovered product batch.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            METRICS
        ===================================================== */}

        <section
          aria-label="Recycler credit overview"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            label="Recovery Credits"
            value={formatNumber(creditData.totals.credits)}
            hint="1 kg recovered nitrogen = 1 credit."
            icon={<Award className="h-5 w-5" />}
          />

          <MetricCard
            label="Nitrogen recovered"
            value={`${formatNumber(
              creditData.totals.recoveredNitrogenKg
            )} kg`}
            hint="Calculated from verified batch quality."
            icon={<FlaskConical className="h-5 w-5" />}
          />

          <MetricCard
            label="Recovered product"
            value={`${formatNumber(
              creditData.totals.productTonnes
            )} t`}
            hint="Total quantity across active batches."
            icon={<Package className="h-5 w-5" />}
          />

          <MetricCard
            label="Verified batches"
            value={creditData.batches.length}
            hint="FCO-passed product batches."
            icon={<ShieldCheck className="h-5 w-5" />}
          />
        </section>

        {/* =====================================================
            CREDIT EXPLANATION
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <SectionCard
            title="How your Recovery Credits are calculated"
            description="Credits are calculated directly from the quantity of recovered product and its verified nitrogen concentration."
          >
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-100">
                  <Activity className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Nitrogen recovery formula
                  </p>

                  <p className="text-xs text-slate-500">
                    Applied consistently to each verified product batch
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="absolute left-5 top-10 bottom-10 w-px bg-slate-200" />

                <CalculationStep
                  number="1"
                  icon={Package}
                  title="Convert product quantity to kilograms"
                  description="The recovered product quantity in tonnes is converted into kilograms."
                  value={`${formatNumber(
                    creditData.totals.productTonnes
                  )} tonnes × 1,000 = ${formatNumber(
                    creditData.totals.productKg
                  )} kg`}
                />

                <CalculationStep
                  number="2"
                  icon={FlaskConical}
                  title="Calculate recovered nitrogen"
                  description="The product quantity is multiplied by the verified ammoniacal nitrogen percentage."
                  value={`${formatNumber(
                    creditData.totals.productKg
                  )} kg × weighted nitrogen concentration`}
                />

                <CalculationStep
                  number="3"
                  icon={Award}
                  title="Convert nitrogen into Recovery Credits"
                  description="Each kilogram of recovered nitrogen generates one Recovery Credit."
                  value={`${formatNumber(
                    creditData.totals.recoveredNitrogenKg
                  )} kg N = ${formatNumber(
                    creditData.totals.credits
                  )} Credits`}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Credit rule"
            description="The calculation logic currently applied to your Recycler workspace."
          >
            <div className="flex h-full flex-col justify-between rounded-2xl border border-sky-100 bg-linear-to-br from-sky-50 to-white p-6">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm ring-1 ring-sky-100">
                  <Zap className="h-5 w-5" />
                </div>

                <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-sky-600">
                  ReLeaf Credit Rule
                </p>

                <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  1 kg Nitrogen = 1 Recovery Credit
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Your credit total is derived from the nitrogen
                  recovered within your recycled product batches.
                  Each batch is calculated independently using its
                  product quantity and verified nitrogen percentage.
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />

                  <p className="text-xs font-semibold text-slate-700">
                    Product quantity included
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />

                  <p className="text-xs font-semibold text-slate-700">
                    Verified nitrogen concentration applied
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />

                  <p className="text-xs font-semibold text-slate-700">
                    One credit issued per kilogram of nitrogen
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            BATCH BREAKDOWN
        ===================================================== */}

        <SectionCard
          title="Recovered product batch breakdown"
          description="A batch-level view of the nitrogen recovered and the Recovery Credits calculated from each verified product listing."
          action={
            <div className="hidden items-center gap-2 text-xs font-medium text-slate-400 sm:flex">
              <Clock3 className="h-3.5 w-3.5" />
              Updated {lastUpdated.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          }
        >
          <div className="space-y-4">
            {creditData.batches.map(
              ({ listing, calculation }, index) => (
                <CreditBatchCard
                  key={listing._id}
                  listing={listing}
                  calculation={calculation}
                  index={index}
                />
              )
            )}
          </div>
        </SectionCard>

        {/* =====================================================
            SUMMARY / TRACEABILITY
        ===================================================== */}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <SectionCard
            title="Calculation summary"
            description="Combined nitrogen recovery across your current verified listings."
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="grid divide-y divide-slate-100">
                <div className="flex items-center justify-between gap-5 bg-white px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Package className="h-4.5 w-4.5 text-sky-600" />

                    <span className="text-sm font-medium text-slate-600">
                      Total recovered product
                    </span>
                  </div>

                  <span className="text-sm font-bold text-slate-900">
                    {formatNumber(
                      creditData.totals.productTonnes
                    )}{" "}
                    tonnes
                  </span>
                </div>

                <div className="flex items-center justify-between gap-5 bg-white px-5 py-4">
                  <div className="flex items-center gap-3">
                    <FlaskConical className="h-4.5 w-4.5 text-sky-600" />

                    <span className="text-sm font-medium text-slate-600">
                      Total nitrogen recovered
                    </span>
                  </div>

                  <span className="text-sm font-bold text-emerald-600">
                    {formatNumber(
                      creditData.totals.recoveredNitrogenKg
                    )}{" "}
                    kg N
                  </span>
                </div>

                <div className="flex items-center justify-between gap-5 bg-sky-50/50 px-5 py-5">
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-sky-600" />

                    <span className="text-sm font-bold text-slate-900">
                      Total Recovery Credits
                    </span>
                  </div>

                  <span className="text-xl font-bold text-sky-700">
                    {formatNumber(
                      creditData.totals.credits
                    )}
                  </span>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Credit traceability"
            description="Data points used to calculate the current credit balance."
          >
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <FileCheck2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-sky-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Product batch data
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Original product quantity and batch identifiers are
                    used as the base for each calculation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Quality verification
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Ammoniacal nitrogen percentage is taken from the
                    product quality record for each batch.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <WalletCards className="mt-0.5 h-4.5 w-4.5 shrink-0 text-sky-600" />

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Credit conversion
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    The recovered nitrogen quantity is converted using
                    the ReLeaf rule of one kilogram of nitrogen per
                    Recovery Credit.
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* =====================================================
            FOOTER NOTE
        ===================================================== */}

        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-400" />

              <p className="text-xs leading-5 text-slate-500">
                Credit calculation version:{" "}
                <span className="font-semibold text-slate-700">
                  {CREDIT_RULE.calculationVersion}
                </span>
                .{" "}
                {usingDemoData
                  ? "Demo data: displaying sample product batches because no live recycler product listings were found."
                  : "Calculated client-side from your marketplace product listings (credit ledger API pending; preview estimate)."}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500">
              <BarChart3 className="h-4 w-4 text-sky-600" />

              {creditData.batches.length} batch{creditData.batches.length === 1 ? "" : "es"} analyzed
            </div>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}