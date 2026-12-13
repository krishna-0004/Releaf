// src/pages/recycler/RecyclerSubsidies.jsx

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  Factory,
  FileCheck2,
  FlaskConical,
  Info,
  Leaf,
  LoaderCircle,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  XCircle,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import { getMyMarketplaceListings } from "../../services/marketplace.service.js";

/* =========================================================
   STATIC DEMO DATA
========================================================= */

const NBS_RATES = {
  nitrogenPerKg: 47.32,
  sulphurPerKg: 3.16,
  season: "Kharif 2026",
  validFrom: "2026-04-01",
  validUntil: "2026-09-30",
};

/* =========================================================
   OFFICIAL GOVERNMENT SOURCES

   These links are intentionally stored in one place so they
   can later be replaced or extended without changing the UI.
========================================================= */

const GOVERNMENT_SUBSIDY_LINKS = {
  nbsKharif2026: {
    title: "Official NBS Kharif 2026 Notification",
    description:
      "Official Press Information Bureau announcement regarding Cabinet approval of Nutrient Based Subsidy rates for Kharif Season 2026.",

    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2250060&lang=1&reg=3",

    authority:
      "Press Information Bureau · Ministry of Chemicals and Fertilizers · Government of India",
  },

  departmentOfFertilizers: {
    title: "Department of Fertilizers",

    description:
      "Official Government of India department responsible for fertilizer policy, regulation and fertilizer subsidy administration.",

    url: "https://fert.nic.in/",

    authority:
      "Department of Fertilizers · Ministry of Chemicals and Fertilizers · Government of India",
  },

  pibFertilizerInformation: {
    title: "Government Fertilizer Policy Information",

    description:
      "Official Government information and updates related to fertilizer policy, nutrient management and subsidy programmes.",

    url: "https://www.pib.gov.in/",

    authority:
      "Press Information Bureau · Government of India",
  },
};

const DEMO_LISTINGS = [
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
   HELPERS
========================================================= */

function formatCurrency(
  value,
  maximumFractionDigits = 0
) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",

    currency: "INR",

    maximumFractionDigits,
  }).format(Number(value || 0));
}

function formatNumber(
  value,
  maximumFractionDigits = 2
) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",

    month: "short",

    year: "numeric",
  }).format(new Date(value));
}

function productLabel(productType) {
  if (!productType) {
    return "Unknown product";
  }

  return productType
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
}

function calculateNbsEstimate(listing) {
  const quality =
    listing?.productOffer?.quality;

  if (!quality) {
    return {
      nitrogenKgPerTonne: 0,

      sulphurKgPerTonne: 0,

      nitrogenValue: 0,

      sulphurValue: 0,

      estimatedValuePerTonne: 0,

      estimatedBatchValue: 0,
    };
  }

  const nitrogenKgPerTonne =
    (quality.ammoniacalNitrogenPercent / 100) *
    1000;

  const sulphurKgPerTonne =
    (quality.sulphurPercent / 100) *
    1000;

  const nitrogenValue =
    nitrogenKgPerTonne *
    NBS_RATES.nitrogenPerKg;

  const sulphurValue =
    sulphurKgPerTonne *
    NBS_RATES.sulphurPerKg;

  const estimatedValuePerTonne =
    nitrogenValue + sulphurValue;

  const estimatedBatchValue =
    estimatedValuePerTonne *
    listing.productOffer.originalQuantityTonnes;

  return {
    nitrogenKgPerTonne,

    sulphurKgPerTonne,

    nitrogenValue,

    sulphurValue,

    estimatedValuePerTonne,

    estimatedBatchValue,
  };
}

function getDaysUntil(dateValue) {
  const today = new Date();

  const target = new Date(dateValue);

  today.setHours(0, 0, 0, 0);

  target.setHours(0, 0, 0, 0);

  const difference =
    target.getTime() - today.getTime();

  return Math.ceil(
    difference / (1000 * 60 * 60 * 24)
  );
}

/* =========================================================
   UI COMPONENTS
========================================================= */

function SectionTitle({
  icon: Icon,

  title,

  description,

  action,
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-100">
          <Icon
            className="h-5 w-5"
            strokeWidth={1.9}
          />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            {title}
          </h2>

          {description ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
      </div>

      {action}
    </div>
  );
}

function Card({
  children,

  className = "",
}) {
  return (
    <section
      className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

function Metric({
  label,

  value,

  hint,

  icon: Icon,

  accent = "sky",
}) {
  const accentClasses = {
    sky: "bg-sky-50 text-sky-600 ring-sky-100",

    emerald:
      "bg-emerald-50 text-emerald-600 ring-emerald-100",

    violet:
      "bg-violet-50 text-violet-600 ring-violet-100",

    amber:
      "bg-amber-50 text-amber-600 ring-amber-100",
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-200 hover:bg-white hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accentClasses[accent]}`}
        >
          <Icon
            className="h-5 w-5"
            strokeWidth={1.8}
          />
        </div>
      </div>

      {hint ? (
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function StatusBadge({
  children,

  tone = "sky",
}) {
  const styles = {
    sky: "border-sky-100 bg-sky-50 text-sky-700",

    emerald:
      "border-emerald-100 bg-emerald-50 text-emerald-700",

    amber:
      "border-amber-100 bg-amber-50 text-amber-700",

    red:
      "border-red-100 bg-red-50 text-red-700",

    slate:
      "border-slate-200 bg-slate-50 text-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

function QualityRow({
  label,

  value,

  rule,

  passed,
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-slate-100 py-3 last:border-0">
      <div>
        <p className="text-sm font-semibold text-slate-800">
          {label}
        </p>

        <p className="mt-0.5 text-xs text-slate-500">
          {rule}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm font-bold text-slate-900">
          {value}
        </span>

        {passed ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        ) : (
          <XCircle className="h-4 w-4 text-red-500" />
        )}
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-105 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
        <LoaderCircle className="h-7 w-7 animate-spin" />
      </div>

      <h2 className="mt-5 text-base font-bold text-slate-900">
        Checking subsidy opportunities
      </h2>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        Analyzing your product composition against
        the current ReLeaf subsidy intelligence data.
      </p>

      <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-sky-600">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
        Product intelligence loading
      </div>
    </div>
  );
}

function EmptyScreen() {
  return (
    <div className="flex min-h-105 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Package className="h-7 w-7" />
      </div>

      <h2 className="mt-5 text-base font-bold text-slate-900">
        No active products available
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        Subsidy opportunities will appear here when
        an active recycler product listing is
        available.
      </p>
    </div>
  );
}

function ErrorScreen({
  onRetry,
}) {
  return (
    <div className="flex min-h-105 flex-col items-center justify-center rounded-3xl border border-red-100 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
        <CircleAlert className="h-7 w-7" />
      </div>

      <h2 className="mt-5 text-base font-bold text-slate-900">
        Unable to load subsidy data
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        We could not complete the subsidy analysis
        for your product listings.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        <RefreshCw className="h-4 w-4" />
        Try again
      </button>
    </div>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function RecyclerSubsidies() {
  const [status, setStatus] =
    useState("loading");

  const [listings, setListings] =
    useState([]);

  const [
    selectedListingId,
    setSelectedListingId,
  ] = useState(null);

  const [lastChecked, setLastChecked] =
    useState(null);

  const [usingDemoData, setUsingDemoData] =
    useState(true);

  const applySubsidyData = async () => {
    try {
      const response = await getMyMarketplaceListings({
        listingType: "recycler_product",
        status: "active",
        page: 1,
        limit: 50,
      });
      const liveListings = (response?.items || []).filter(
        (listing) =>
          listing?.status === "active" &&
          listing?.productOffer?.originalQuantityTonnes > 0
      );

      if (liveListings.length > 0) {
        return { activeListings: liveListings, isDemo: false };
      }
    } catch {
      // Fall back to demo listings when no live marketplace listings exist.
    }

    const activeListings = DEMO_LISTINGS.filter(
      (listing) => listing.status === "active"
    );
    return { activeListings, isDemo: true };
  };

  const loadSubsidyData = async () => {
    setStatus("loading");
    try {
      const { activeListings, isDemo } = await applySubsidyData();
      setListings(activeListings);
      setUsingDemoData(isDemo);

      if (activeListings.length > 0) {
        setSelectedListingId((current) =>
          current && activeListings.some((listing) => listing._id === current)
            ? current
            : activeListings[0]._id
        );
        setStatus("success");
        setLastChecked(new Date());
      } else {
        setStatus("empty");
      }
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const { activeListings, isDemo } = await applySubsidyData();
        if (!active) return;

        setListings(activeListings);
        setUsingDemoData(isDemo);

        if (activeListings.length > 0) {
          setSelectedListingId((current) =>
            current && activeListings.some((listing) => listing._id === current)
              ? current
              : activeListings[0]._id
          );
          setStatus("success");
          setLastChecked(new Date());
        } else {
          setStatus("empty");
        }
      } catch {
        if (active) setStatus("error");
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const selectedListing = useMemo(
    () =>
      listings.find(
        (listing) =>
          listing._id === selectedListingId
      ) || null,

    [listings, selectedListingId]
  );

  const subsidy = useMemo(
    () =>
      selectedListing
        ? calculateNbsEstimate(
            selectedListing
          )
        : null,

    [selectedListing]
  );

  const product =
    selectedListing?.productOffer;

  const quality =
    product?.quality;

  const nbsDaysRemaining =
    getDaysUntil(
      NBS_RATES.validUntil
    );

  const fcoChecks = useMemo(() => {
    if (!quality) {
      return [];
    }

    return [
      {
        label: "Ammoniacal Nitrogen",

        value: `${formatNumber(
          quality.ammoniacalNitrogenPercent
        )}%`,

        rule:
          "FCO benchmark: minimum 20.6%",

        passed:
          quality.ammoniacalNitrogenPercent >=
          20.6,
      },

      {
        label: "Moisture",

        value: `${formatNumber(
          quality.moisturePercent
        )}%`,

        rule:
          "FCO benchmark: maximum 1.0%",

        passed:
          quality.moisturePercent <= 1,
      },

      {
        label: "Sulphur",

        value: `${formatNumber(
          quality.sulphurPercent
        )}%`,

        rule:
          "FCO benchmark: minimum 23.0%",

        passed:
          quality.sulphurPercent >= 23,
      },

      {
        label: "Free Acidity",

        value: `${formatNumber(
          quality.freeAcidityPercent,
          3
        )}%`,

        rule:
          "Recorded from Certificate of Analysis",

        passed:
          quality.fcoStatus === "passed",
      },
    ];
  }, [quality]);

  const allFcoChecksPassed =
    fcoChecks.length > 0 &&
    fcoChecks.every(
      (check) => check.passed
    );

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-sky-700">
              <Sparkles className="h-3.5 w-3.5" />
              Recycler incentives
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Subsidy intelligence for your products
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
              See how verified Government of India
              fertilizer subsidy information may
              relate to your recovered products.
              Estimates are calculated from your
              product composition and are clearly
              separated from official eligibility or
              payment decisions.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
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
                ? "Demo data · NBS estimate"
                : "Demo data · NBS preview from live listings"}
            </div>

            {lastChecked ? (
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <Clock3 className="h-3.5 w-3.5" />
                Checked just now
              </div>
            ) : null}
          </div>
        </div>

        {/* =================================================
            STATES
        ================================================= */}

        {status === "loading" ? (
          <LoadingScreen />
        ) : null}

        {status === "error" ? (
          <ErrorScreen
            onRetry={loadSubsidyData}
          />
        ) : null}

        {status === "empty" ? (
          <EmptyScreen />
        ) : null}

        {status === "success" &&
        selectedListing &&
        subsidy ? (
          <>
            {/* =============================================
                PRODUCT SELECTOR
            ============================================= */}

            <Card>
              <SectionTitle
                icon={Package}
                title="Select product listing"
                description="Subsidy analysis is calculated against the nutrient composition of the selected batch."
              />

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                {listings.map((listing) => {
                  const isSelected =
                    listing._id ===
                    selectedListingId;

                  const listingProduct =
                    listing.productOffer;

                  return (
                    <button
                      key={listing._id}
                      type="button"
                      onClick={() =>
                        setSelectedListingId(
                          listing._id
                        )
                      }
                      className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ${
                        isSelected
                          ? "border-sky-300 bg-sky-50/60 shadow-sm ring-1 ring-sky-100"
                          : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
                      }`}
                    >
                      {isSelected ? (
                        <div className="absolute inset-y-0 left-0 w-1 bg-sky-500" />
                      ) : null}

                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {productLabel(
                                listingProduct.productType
                              )}
                            </p>

                            <StatusBadge tone="emerald">
                              <CheckCircle2 className="h-3 w-3" />
                              Active
                            </StatusBadge>
                          </div>

                          <p className="mt-1.5 font-mono text-xs text-slate-500">
                            {listing.listingId}
                          </p>
                        </div>

                        <ChevronRight
                          className={`h-5 w-5 transition ${
                            isSelected
                              ? "text-sky-600"
                              : "text-slate-300 group-hover:text-sky-500"
                          }`}
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Batch
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {
                              listingProduct.batchNumber
                            }
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Quantity
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {formatNumber(
                              listingProduct.originalQuantityTonnes
                            )}{" "}
                            t
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Offer
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {formatCurrency(
                              listingProduct.originalPricePerTonne
                            )}
                            /t
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* =============================================
                GOVERNMENT NBS INFORMATION
            ============================================= */}

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm ring-1 ring-amber-100">
                    <Clock3 className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Current NBS rate window
                      </h3>

                      <StatusBadge tone="amber">
                        {NBS_RATES.season}
                      </StatusBadge>
                    </div>

                    <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
                      The current subsidy rate
                      window shown in this ReLeaf
                      analysis is valid until{" "}
                      <strong>
                        {formatDate(
                          NBS_RATES.validUntil
                        )}
                      </strong>
                      {nbsDaysRemaining >= 0
                        ? ` (${nbsDaysRemaining} days remaining).`
                        : "."}{" "}
                      Always verify the current
                      government notification before
                      relying on a subsidy estimate.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={
                          GOVERNMENT_SUBSIDY_LINKS
                            .nbsKharif2026.url
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md"
                      >
                        <ExternalLink className="h-4 w-4" />
                        View official NBS information
                      </a>

                      <a
                        href={
                          GOVERNMENT_SUBSIDY_LINKS
                            .departmentOfFertilizers
                            .url
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:text-amber-700"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Department of Fertilizers
                      </a>
                    </div>
                  </div>
                </div>

                <CircleAlert className="hidden h-5 w-5 shrink-0 text-amber-500 lg:block" />
              </div>
            </div>

            {/* =============================================
                TOP METRICS
            ============================================= */}

            <section
              aria-label="Subsidy estimate"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <Metric
                label="Estimated NBS value"
                value={`${formatCurrency(
                  subsidy.estimatedValuePerTonne
                )}/t`}
                hint="Calculated from the nutrient composition of the selected product."
                icon={Wallet}
                accent="emerald"
              />

              <Metric
                label="Estimated batch value"
                value={formatCurrency(
                  subsidy.estimatedBatchValue
                )}
                hint={`${formatNumber(
                  product.originalQuantityTonnes
                )} tonnes in the selected batch.`}
                icon={TrendingUp}
                accent="sky"
              />

              <Metric
                label="Nitrogen value"
                value={formatCurrency(
                  subsidy.nitrogenValue
                )}
                hint={`${formatNumber(
                  subsidy.nitrogenKgPerTonne
                )} kg N per tonne × ₹${NBS_RATES.nitrogenPerKg}/kg.`}
                icon={BarChart3}
                accent="violet"
              />

              <Metric
                label="Sulphur value"
                value={formatCurrency(
                  subsidy.sulphurValue
                )}
                hint={`${formatNumber(
                  subsidy.sulphurKgPerTonne
                )} kg S per tonne × ₹${NBS_RATES.sulphurPerKg}/kg.`}
                icon={FlaskConical}
                accent="amber"
              />
            </section>

            {/* =============================================
                MAIN ANALYSIS
            ============================================= */}

            <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
              <Card>
                <SectionTitle
                  icon={Leaf}
                  title="Nutrient Based Subsidy analysis"
                  description="Estimated product economics based on the selected Ammonium Sulphate batch."
                  action={
                    <a
                      href={
                        GOVERNMENT_SUBSIDY_LINKS
                          .nbsKharif2026.url
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-sky-700 transition hover:border-sky-200 hover:bg-sky-100"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Official source
                    </a>
                  }
                />

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-sky-600">
                        Nitrogen component
                      </p>

                      <BarChart3 className="h-5 w-5 text-sky-500" />
                    </div>

                    <p className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
                      {formatCurrency(
                        subsidy.nitrogenValue
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      estimated per tonne of product
                    </p>

                    <div className="mt-5 space-y-2 border-t border-sky-100 pt-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          Product N
                        </span>

                        <strong className="text-slate-800">
                          {formatNumber(
                            quality.ammoniacalNitrogenPercent
                          )}
                          %
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          Nutrient mass
                        </span>

                        <strong className="text-slate-800">
                          {formatNumber(
                            subsidy.nitrogenKgPerTonne
                          )}{" "}
                          kg/t
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          NBS rate
                        </span>

                        <strong className="text-slate-800">
                          ₹
                          {
                            NBS_RATES.nitrogenPerKg
                          }
                          /kg
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-600">
                        Sulphur component
                      </p>

                      <FlaskConical className="h-5 w-5 text-amber-500" />
                    </div>

                    <p className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
                      {formatCurrency(
                        subsidy.sulphurValue
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      estimated per tonne of product
                    </p>

                    <div className="mt-5 space-y-2 border-t border-amber-100 pt-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          Product S
                        </span>

                        <strong className="text-slate-800">
                          {formatNumber(
                            quality.sulphurPercent
                          )}
                          %
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          Nutrient mass
                        </span>

                        <strong className="text-slate-800">
                          {formatNumber(
                            subsidy.sulphurKgPerTonne
                          )}{" "}
                          kg/t
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          NBS rate
                        </span>

                        <strong className="text-slate-800">
                          ₹
                          {
                            NBS_RATES.sulphurPerKg
                          }
                          /kg
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
                        Estimated economic value
                      </p>

                      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
                        {formatCurrency(
                          subsidy.estimatedValuePerTonne
                        )}{" "}
                        <span className="text-sm font-medium text-slate-500">
                          per tonne
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Batch estimate
                      </p>

                      <p className="mt-1 text-base font-bold text-emerald-600">
                        {formatCurrency(
                          subsidy.estimatedBatchValue
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>

              {/* ===========================================
                  ELIGIBILITY STATUS
              =========================================== */}

              <Card>
                <SectionTitle
                  icon={ClipboardCheck}
                  title="Eligibility status"
                  description="What ReLeaf can currently assess from your product data."
                />

                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                    <div className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Product quality passed
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          The selected Certificate of
                          Analysis indicates that this
                          batch meets the tracked
                          quality benchmarks.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <div className="flex gap-3">
                      <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Registration must be verified
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          Product composition alone
                          does not confirm legal NBS
                          eligibility. Applicable
                          fertilizer registration and
                          government requirements must
                          be verified.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex gap-3">
                      <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Subsidy payment is not
                          guaranteed
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          The displayed amount is an
                          estimate based on nutrient
                          content and configured NBS
                          rates, not a confirmed
                          government payment.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
                    ReLeaf assessment
                  </p>

                  <div className="mt-2 flex items-center gap-2">
                    <StatusBadge
                      tone={
                        allFcoChecksPassed
                          ? "amber"
                          : "red"
                      }
                    >
                      {allFcoChecksPassed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}

                      {allFcoChecksPassed
                        ? "Potentially applicable"
                        : "Quality review required"}
                    </StatusBadge>
                  </div>
                </div>
              </Card>
            </div>

            {/* =============================================
                QUALITY AND PRODUCT DATA
            ============================================= */}

            <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
              <Card>
                <SectionTitle
                  icon={BadgeCheck}
                  title="Product quality verification"
                  description="Certificate of Analysis values checked against the tracked product quality benchmarks."
                  action={
                    <StatusBadge
                      tone={
                        allFcoChecksPassed
                          ? "emerald"
                          : "red"
                      }
                    >
                      <FileCheck2 className="h-3 w-3" />

                      {quality.fcoStatus ===
                      "passed"
                        ? "FCO status passed"
                        : "Review required"}
                    </StatusBadge>
                  }
                />

                <div className="mt-4">
                  {fcoChecks.map((check) => (
                    <QualityRow
                      key={check.label}
                      {...check}
                    />
                  ))}
                </div>
              </Card>

              <Card>
                <SectionTitle
                  icon={Factory}
                  title="Selected batch"
                  description="Marketplace data currently being analyzed."
                />

                <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      label: "Listing ID",

                      value:
                        selectedListing.listingId,
                    },

                    {
                      label: "Batch number",

                      value:
                        product.batchNumber,
                    },

                    {
                      label: "Product",

                      value: productLabel(
                        product.productType
                      ),
                    },

                    {
                      label:
                        "Production date",

                      value: formatDate(
                        product.productionDate
                      ),
                    },

                    {
                      label:
                        "Available quantity",

                      value: `${formatNumber(
                        product.availableQuantityKgPerDay
                      )} kg/day`,
                    },

                    {
                      label:
                        "Batch quantity",

                      value: `${formatNumber(
                        product.originalQuantityTonnes
                      )} tonnes`,
                    },

                    {
                      label: "Offer price",

                      value: `${formatCurrency(
                        product.offerPricePerKg
                      )}/kg`,
                    },

                    {
                      label:
                        "Original price",

                      value: `${formatCurrency(
                        product.originalPricePerTonne
                      )}/tonne`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <dt className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
                        {item.label}
                      </dt>

                      <dd className="mt-1.5 text-sm font-semibold text-slate-800">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </div>

            {/* =============================================
                WHAT TO VERIFY
            ============================================= */}

            <Card>
              <SectionTitle
                icon={ClipboardCheck}
                title="What to verify before applying"
                description="These are the operational requirements ReLeaf tracks before treating an estimated subsidy opportunity as actionable."
              />

              <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    step: "01",

                    title:
                      "Manufacturer registration",

                    description:
                      "Verify the required fertilizer manufacturer registration under the applicable government process.",

                    icon: Factory,
                  },

                  {
                    step: "02",

                    title:
                      "Confirm product eligibility",

                    description:
                      "Confirm that the recovered Ammonium Sulphate pathway and grade are legally eligible under the applicable subsidy framework.",

                    icon: ShieldCheck,
                  },

                  {
                    step: "03",

                    title:
                      "Sales system requirements",

                    description:
                      "Verify applicable DBT, iFMS, Point of Sale and fertilizer sales reporting requirements.",

                    icon: BarChart3,
                  },

                  {
                    step: "04",

                    title:
                      "Verify current rates",

                    description:
                      "Confirm the current seasonal nutrient rates and official government rules before relying on any estimate.",

                    icon: CheckCircle2,
                  },
                ].map(
                  ({
                    step,
                    title,
                    description,
                    icon: Icon,
                  }) => (
                    <div
                      key={step}
                      className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-100 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
                          <Icon className="h-5 w-5" />
                        </div>

                        <span className="font-mono text-xs font-bold text-slate-300">
                          {step}
                        </span>
                      </div>

                      <h3 className="mt-4 text-sm font-bold text-slate-900">
                        {title}
                      </h3>

                      <p className="mt-1.5 text-xs leading-5 text-slate-500">
                        {description}
                      </p>
                    </div>
                  )
                )}
              </div>
            </Card>

            {/* =============================================
                OTHER INCENTIVES
            ============================================= */}

            <Card>
              <SectionTitle
                icon={Sparkles}
                title="Other recycler incentives"
                description="ReLeaf can also track other government programmes when future products or feedstock match their eligibility requirements."
              />

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
                      <Leaf className="h-6 w-6" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          Circular bioenergy incentives
                        </h3>

                        <StatusBadge tone="slate">
                          Not matched
                        </StatusBadge>
                      </div>

                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                        This area is reserved for
                        recycler incentives that may
                        apply to specific circular
                        bioenergy, waste processing
                        or feedstock pathways. The
                        currently selected Ammonium
                        Sulphate product is not
                        automatically matched to
                        these programmes.
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                          Product dependent
                        </span>

                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                          Feedstock dependent
                        </span>

                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                          Government verification
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-400">
                    <Info className="h-4 w-4" />
                    Product mismatch
                  </div>
                </div>
              </div>
            </Card>

            {/* =============================================
                OFFICIAL GOVERNMENT RESOURCES
            ============================================= */}

            <Card>
              <SectionTitle
                icon={ShieldCheck}
                title="Official government resources"
                description="Open these official Government of India sources to independently verify the subsidy framework and related fertilizer information."
              />

              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                {Object.values(
                  GOVERNMENT_SUBSIDY_LINKS
                ).map(
                  ({
                    title,
                    description,
                    url,
                    authority,
                  }) => (
                    <a
                      key={title}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100 transition-transform duration-200 group-hover:scale-105">
                          <ShieldCheck className="h-5 w-5" />
                        </div>

                        <ExternalLink className="h-4 w-4 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-600" />
                      </div>

                      <h3 className="mt-4 text-sm font-bold text-slate-900">
                        {title}
                      </h3>

                      <p className="mt-1.5 text-xs leading-5 text-slate-500">
                        {description}
                      </p>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-[10px] font-bold leading-5 text-slate-400">
                          {authority}
                        </p>
                      </div>

                      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-sky-600">
                        Open official website
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </div>
                    </a>
                  )
                )}
              </div>
            </Card>

            {/* =============================================
                CALCULATION TRANSPARENCY
            ============================================= */}

            <div className="rounded-3xl border border-slate-200 bg-slate-950 p-5 text-slate-200 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sky-300">
                    <Info className="h-4 w-4" />

                    <span className="text-xs font-bold uppercase tracking-[0.13em]">
                      Calculation transparency
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-white">
                    How this estimate is calculated
                  </h2>

                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                    ReLeaf converts the nutrient
                    percentages from your Certificate
                    of Analysis into kilograms of
                    nutrient per tonne, then applies
                    the configured nutrient rates.
                    This produces an estimated
                    economic value only. It does not
                    confirm product registration,
                    manufacturer eligibility,
                    government approval or subsidy
                    payment.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300">
                  <CalendarDays className="h-4 w-4 text-sky-300" />

                  {NBS_RATES.season}
                </div>
              </div>

              <div className="mt-6 grid gap-3 lg:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">
                    Step 1
                  </p>

                  <p className="mt-2 text-sm font-semibold text-white">
                    Convert percentage to nutrient
                    mass
                  </p>

                  <p className="mt-2 font-mono text-xs leading-6 text-slate-400">
                    Nutrient % × 1,000 kg
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">
                    Step 2
                  </p>

                  <p className="mt-2 text-sm font-semibold text-white">
                    Apply nutrient rate
                  </p>

                  <p className="mt-2 font-mono text-xs leading-6 text-slate-400">
                    kg nutrient × configured rate
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500">
                    Step 3
                  </p>

                  <p className="mt-2 text-sm font-semibold text-white">
                    Calculate product estimate
                  </p>

                  <p className="mt-2 font-mono text-xs leading-6 text-slate-400">
                    Nitrogen value + Sulphur value
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <CircleAlert className="h-3.5 w-3.5" />
                  Estimated calculation
                </span>

                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Product quality data available
                </span>

                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Eligibility requires verification
                </span>
              </div>
            </div>

            {/* =============================================
                REFRESH
            ============================================= */}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={loadSubsidyData}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-sky-200 hover:text-sky-700"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh analysis

                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
          </>
        ) : null}
      </div>
    </WorkspaceLayout>
  );
}