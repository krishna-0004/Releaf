import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Factory,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
  Tag,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import {
  getBuyerMarketplaceData,
  updateBuyerDealStatus,
} from "../../services/marketplace.service.js";

/* =========================================================
   HELPERS
========================================================= */

function formatProduct(productType) {
  if (!productType) {
    return "Recovered Product";
  }

  if (productType === "ammonium_sulphate") {
    return "Ammonium Sulphate";
  }

  return String(productType)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatValue(value, fallback = "—") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return value;
}

function getItemId(item, index) {
  return (
    item?.id ||
    item?._id ||
    item?.match?.id ||
    item?.match?._id ||
    item?.productOffer?.id ||
    item?.productOffer?._id ||
    item?.offer?.id ||
    item?.offer?._id ||
    `buyer-product-${index}`
  );
}

function getDealId(deal) {
  return deal?.id || deal?._id || null;
}

/* =========================================================
   STATUS CONFIG
========================================================= */

function getStatusConfig(status) {
  switch (status) {
    case "accepted":
      return {
        label: "Deal Accepted",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
        icon: CheckCircle2,
      };

    case "declined":
      return {
        label: "Request Declined",
        className: "border-red-200 bg-red-50 text-red-700",
        icon: XCircle,
      };

    case "cancelled":
      return {
        label: "Request Cancelled",
        className: "border-slate-200 bg-slate-100 text-slate-600",
        icon: X,
      };

    case "pending_recycler":
      return {
        label: "Waiting for Recycler",
        className: "border-amber-200 bg-amber-50 text-amber-700",
        icon: AlertCircle,
      };

    case "pending_buyer":
      return {
        label: "Buyer Action Required",
        className: "border-blue-200 bg-blue-50 text-blue-700",
        icon: AlertCircle,
      };

    default:
      return {
        label: "Request Pending",
        className: "border-amber-200 bg-amber-50 text-amber-700",
        icon: AlertCircle,
      };
  }
}

/* =========================================================
   DEAL STATUS
========================================================= */

function DealStatus({ deal }) {
  if (!deal) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
        <ShoppingBag size={14} />
        No active request
      </div>
    );
  }

  const config = getStatusConfig(deal.status);

  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon size={14} />

      {config.label}
    </div>
  );
}

/* =========================================================
   MARKETPLACE SUMMARY CARD
========================================================= */

function MarketplaceStatCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "sky",
}) {
  const toneClasses = {
    sky: {
      icon: "bg-sky-100 text-sky-700",
      accent: "border-sky-100",
    },

    amber: {
      icon: "bg-amber-100 text-amber-700",
      accent: "border-amber-100",
    },

    emerald: {
      icon: "bg-emerald-100 text-emerald-700",
      accent: "border-emerald-100",
    },
  };

  const currentTone = toneClasses[tone] || toneClasses.sky;

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${currentTone.accent}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            {label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${currentTone.icon}`}
        >
          <Icon size={22} />
        </div>
      </div>

      <div className="absolute bottom-0 left-0 h-1 w-20 bg-current opacity-10" />
    </article>
  );
}

/* =========================================================
   ERROR MESSAGE
========================================================= */

function ErrorMessage({ error, onRetry }) {
  if (!error) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
          <AlertCircle size={19} />
        </div>

        <div>
          <p className="font-bold text-red-800">Unable to load marketplace</p>

          <p className="mt-1 text-sm text-red-700">{error}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
      >
        <RefreshCw size={16} />
        Try Again
      </button>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ title, description, icon: Icon = ShoppingBag }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-100">
        <Icon size={24} />
      </div>

      <h3 className="mt-5 text-base font-bold text-slate-900">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   LOADING STATE
========================================================= */

function LoadingState({ message }) {
  return (
    <div className="flex min-h-70 flex-col items-center justify-center gap-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
        <Loader2 className="animate-spin" size={26} />
      </div>

      <p className="text-sm font-medium text-slate-500">{message}</p>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function BuyerMarketplace() {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [processingId, setProcessingId] = useState(null);

  /* =======================================================
     LOAD DATA
  ======================================================= */

  const loadData = useCallback(async (showRefreshState = false) => {
    try {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const result = await getBuyerMarketplaceData();

      setData(result);
    } catch (err) {
      setError(err?.message || "Unable to load marketplace data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    loadData();

    const handleMarketplaceUpdate = () => {
      loadData(true);
    };

    window.addEventListener(
      "releaf-marketplace-updated",
      handleMarketplaceUpdate,
    );

    return () => {
      window.removeEventListener(
        "releaf-marketplace-updated",
        handleMarketplaceUpdate,
      );
    };
  }, [loadData]);

  /* =======================================================
     DEAL ACTION
  ======================================================= */

  const handleDealAction = async (dealId, action) => {
    if (!dealId) {
      setError("Unable to identify this marketplace request.");

      return;
    }

    try {
      setProcessingId(dealId);

      setError("");

      await updateBuyerDealStatus(dealId, action);

      await loadData(true);

      window.dispatchEvent(new Event("releaf-marketplace-updated"));
    } catch (err) {
      setError(err?.message || "Unable to update marketplace request.");
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     NORMALIZED DATA
  ======================================================= */

  const productMatches = Array.isArray(data?.productMatches)
    ? data.productMatches
    : Array.isArray(data?.matches)
      ? data.matches
      : [];

  const buyerRequests = Array.isArray(data?.buyerRequests)
    ? data.buyerRequests
    : Array.isArray(data?.requests)
      ? data.requests
      : [];

  /* =======================================================
     MARKETPLACE STATS
  ======================================================= */

  const availableProducts = productMatches.length;

  const activeRequests = useMemo(
    () =>
      buyerRequests.filter((item) => {
        const status = item?.deal?.status || item?.status;

        return (
          status === "pending_recycler" ||
          status === "pending_buyer" ||
          status === "pending"
        );
      }),
    [buyerRequests],
  );

  const acceptedDeals = useMemo(
    () =>
      buyerRequests.filter((item) => {
        const status = item?.deal?.status || item?.status;

        return status === "accepted";
      }),
    [buyerRequests],
  );

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <WorkspaceLayout role="buyer">
      <div className="space-y-7 pb-12">
        {/* ===============================================
            HEADER
        =============================================== */}

        <PageHeader
          eyebrow="Buyer Marketplace"
          title="Find recovered products"
          description="Explore available recovered products, compare Recycler offers and track your marketplace requests in one place."
          action={
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          }
        />

        {/* ===============================================
            ERROR
        =============================================== */}

        <ErrorMessage error={error} onRetry={() => loadData(true)} />

        {/* ===============================================
            BUYER MARKETPLACE SUMMARY
            LOCAL UI - NOT DASHBOARD KPI
        =============================================== */}

        <section aria-label="Marketplace activity">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              Your marketplace activity
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Marketplace overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              A quick view of products and deal activity.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <MarketplaceStatCard
              label="Products Available"
              value={availableProducts}
              description="Recovered products currently available for your marketplace."
              icon={Package}
              tone="sky"
            />

            <MarketplaceStatCard
              label="Active Requests"
              value={activeRequests.length}
              description="Requests currently waiting for marketplace progress."
              icon={AlertCircle}
              tone="amber"
            />

            <MarketplaceStatCard
              label="Deals Accepted"
              value={acceptedDeals.length}
              description="Marketplace requests successfully accepted."
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>
        </section>

        {/* ===============================================
            AVAILABLE PRODUCTS
        =============================================== */}

        <SectionCard
          title="Available recovered products"
          description="Browse compatible recovered products offered by verified Recyclers."
        >
          {loading ? (
            <LoadingState message="Loading available recovered products..." />
          ) : productMatches.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No compatible products found"
              description="Recovered products matching your marketplace demand will appear here when available."
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {productMatches.map((item, index) => {
                const offer =
                  item?.productOffer || item?.offer || item?.product || {};

                const recycler = item?.recycler || {};

                const match = item?.match || {};

                const deal = item?.deal || null;

                const dealId = getDealId(deal);

                const itemId = getItemId(item, index);

                const quality = offer?.quality || {};

                const isProcessing = processingId === dealId;

                return (
                  <article
                    key={itemId}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {/* PRODUCT HEADER */}

                    <div className="border-b border-slate-100 bg-linear-to-br from-slate-50 to-white p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-700">
                            <Package size={13} />
                            Compatible Product
                          </div>

                          <h3 className="mt-4 text-xl font-bold text-slate-900">
                            {formatProduct(offer?.productType)}
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            Batch{" "}
                            <span className="font-semibold text-slate-700">
                              {formatValue(offer?.batchNumber)}
                            </span>
                          </p>
                        </div>

                        <div
                          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                            match?.status === "matched"
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {match?.status === "matched"
                            ? "Compatible"
                            : "Available"}
                        </div>
                      </div>
                    </div>

                    {/* PRODUCT DETAILS */}

                    <div className="grid grid-cols-2 gap-3 p-5">
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Quantity
                        </p>

                        <p className="mt-2 text-base font-bold text-slate-900">
                          {formatValue(offer?.originalQuantityTonnes)} tonnes
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Offer Price
                        </p>

                        <p className="mt-2 text-base font-bold text-slate-900">
                          ₹{formatValue(offer?.offerPricePerKg)}
                          <span className="text-xs font-medium text-slate-500">
                            /kg
                          </span>
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Ammoniacal N
                        </p>

                        <p className="mt-2 text-base font-bold text-slate-900">
                          {formatValue(quality?.ammoniacalNitrogenPercent)}%
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          FCO Status
                        </p>

                        <p className="mt-2 text-sm font-bold capitalize text-emerald-700">
                          {formatValue(quality?.fcoStatus)}
                        </p>
                      </div>
                    </div>

                    {/* RECYCLER */}

                    <div className="border-t border-slate-100 px-5 py-5">
                      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        Product supplied by
                      </p>

                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                          <Factory size={21} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-slate-900">
                            {formatValue(
                              recycler?.companyName,
                              "Verified Recycler",
                            )}
                          </p>

                          {recycler?.location && (
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                              <MapPin size={14} />

                              {recycler.location}
                            </p>
                          )}
                        </div>

                        <ArrowRight
                          size={18}
                          className="text-slate-300 transition-transform group-hover:translate-x-1"
                        />
                      </div>
                    </div>

                    {/* DEAL ACTION */}

                    <div className="border-t border-slate-100 bg-slate-50/50 p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <DealStatus deal={deal} />

                        {deal?.status === "pending_buyer" && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleDealAction(dealId, "cancel")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <X size={16} />
                            )}
                            Cancel Request
                          </button>
                        )}

                        {deal?.status === "pending_recycler" && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleDealAction(dealId, "cancel")}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <X size={16} />
                            )}
                            Cancel Request
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </SectionCard>

        {/* ===============================================
            MARKETPLACE REQUESTS
        =============================================== */}

        <SectionCard
          title="Your marketplace requests"
          description="Track requests sent to Recyclers and monitor the progress of your marketplace deals."
        >
          {loading ? (
            <LoadingState message="Loading your marketplace requests..." />
          ) : buyerRequests.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No marketplace requests yet"
              description="Your marketplace activity and Recycler deal requests will appear here."
            />
          ) : (
            <div className="space-y-4">
              {buyerRequests.map((item, index) => {
                const deal = item?.deal || item;

                const recycler = item?.recycler || {};

                const offer =
                  item?.productOffer || item?.offer || item?.product || {};

                const dealId = getDealId(deal);

                const requestId =
                  item?.id || item?._id || dealId || `buyer-request-${index}`;

                const isProcessing = processingId === dealId;

                return (
                  <article
                    key={requestId}
                    className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:shadow-md lg:flex-row lg:items-center lg:justify-between"
                  >
                    {/* REQUEST INFO */}

                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                        <UserRound size={21} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900">
                          {formatValue(recycler?.companyName, "Recycler")}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Tag size={13} />

                            {formatProduct(offer?.productType)}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-400">
                          Request created {formatDate(deal?.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* REQUEST ACTION */}

                    <div className="flex flex-wrap items-center gap-3">
                      <DealStatus deal={deal} />

                      {(deal?.status === "pending_buyer" ||
                        deal?.status === "pending_recycler") && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleDealAction(dealId, "cancel")}
                          className="inline-flex min-w-36.25 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <X size={16} />
                          )}
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}
