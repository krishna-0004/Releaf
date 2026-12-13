import { useCallback, useEffect, useRef, useState } from "react";

import {
  AlertCircle,
  ArrowDown,
  Check,
  CheckCircle2,
  Factory,
  Handshake,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Send,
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
  getRecyclerMarketplaceData,
  updateRecyclerDealStatus,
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

function getDealId(deal) {
  return deal?.id || deal?._id || null;
}

function getItemId(item, fallback = "") {
  return (
    item?.id ||
    item?._id ||
    item?.listing?.id ||
    item?.listing?._id ||
    item?.measurement?.id ||
    item?.measurement?._id ||
    fallback
  );
}

function getProductId(product, index = 0) {
  return (
    product?.id ||
    product?._id ||
    product?.productOffer?.id ||
    product?.productOffer?._id ||
    product?.productOffer?.batchNumber ||
    `product-${index}`
  );
}

/* =========================================================
   STATUS PILL
========================================================= */

function DealStatus({ deal }) {
  if (!deal) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
        No request yet
      </div>
    );
  }

  if (deal.status === "accepted") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 size={15} />
        Accepted
      </div>
    );
  }

  if (deal.status === "declined") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
        <XCircle size={15} />
        Declined
      </div>
    );
  }

  if (deal.status === "cancelled") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
        Cancelled
      </div>
    );
  }

  if (deal.status === "pending_buyer") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
        <Send size={15} />
        Waiting for buyer
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
      <AlertCircle size={15} />
      Action required
    </div>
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
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
          <AlertCircle size={18} />
        </div>

        <div>
          <p className="font-semibold text-red-800">Something went wrong</p>

          <p className="mt-1 text-sm text-red-700">{error}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
      >
        <RefreshCw size={16} />
        Try again
      </button>
    </div>
  );
}

/* =========================================================
   SUCCESS MESSAGE
========================================================= */

function SuccessMessage({ message, onClose }) {
  if (!message) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
          <CheckCircle2 size={18} />
        </div>

        <div>
          <p className="font-semibold text-emerald-800">Updated successfully</p>

          <p className="mt-0.5 text-sm text-emerald-700">{message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-emerald-700 transition hover:bg-emerald-100"
        aria-label="Close notification"
      >
        <X size={18} />
      </button>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ title, description, icon: Icon = Package }) {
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
   MARKETPLACE METRIC CARD

   LOCAL COMPONENT
   COMPLETELY INDEPENDENT FROM DASHBOARD
========================================================= */

function MarketplaceMetricCard({
  label,
  value,
  hint,
  icon,
  accent = "emerald",
}) {
  const accentStyles = {
    emerald: {
      iconContainer: "border-emerald-100 bg-emerald-50 text-emerald-600",
      value: "text-emerald-700",
    },

    sky: {
      iconContainer: "border-sky-100 bg-sky-50 text-sky-600",
      value: "text-sky-700",
    },

    violet: {
      iconContainer: "border-violet-100 bg-violet-50 text-violet-600",
      value: "text-violet-700",
    },

    amber: {
      iconContainer: "border-amber-100 bg-amber-50 text-amber-600",
      value: "text-amber-700",
    },
  };

  const styles = accentStyles[accent] || accentStyles.emerald;

  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
            {label}
          </p>

          <p
            className={`mt-4 text-3xl font-bold tracking-tight ${styles.value}`}
          >
            {value}
          </p>
        </div>

        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${styles.iconContainer}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-sm leading-6 text-slate-500">{hint}</p>
      </div>
    </article>
  );
}

/* =========================================================
   MARKETPLACE SUMMARY

   COMPLETELY LOCAL TO RECYCLER MARKETPLACE
========================================================= */

function MarketplaceSummary() {
  return (
    <section
      aria-label="Marketplace overview"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <MarketplaceMetricCard
        label="Industry Opportunities"
        value="1"
        hint="Compatible recovery opportunity found."
        icon={<Factory className="h-6 w-6" strokeWidth={1.8} />}
        accent="sky"
      />

      <MarketplaceMetricCard
        label="Action Required"
        value="3"
        hint="Requests currently awaiting your decision."
        icon={<AlertCircle className="h-6 w-6" strokeWidth={1.8} />}
        accent="amber"
      />

      <MarketplaceMetricCard
        label="Buyer Matches"
        value="2"
        hint="Recovered products matched with buyers."
        icon={<Package className="h-6 w-6" strokeWidth={1.8} />}
        accent="violet"
      />

      <MarketplaceMetricCard
        label="Accepted Deals"
        value="1"
        hint="Marketplace matches you accepted."
        icon={<CheckCircle2 className="h-6 w-6" strokeWidth={1.8} />}
        accent="emerald"
      />
    </section>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function RecyclerMarketplace() {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  const [processingId, setProcessingId] = useState(null);

  const [acceptedIndustryMatches, setAcceptedIndustryMatches] = useState(
    () => new Set(),
  );

  const [locallyCreatedDeals, setLocallyCreatedDeals] = useState(
    () => new Set(),
  );

  const industrySectionRef = useRef(null);

  const productsSectionRef = useRef(null);

  /* =======================================================
     LOAD MARKETPLACE DATA
  ======================================================= */

  const loadData = useCallback(async (showRefreshState = false) => {
    try {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const result = await getRecyclerMarketplaceData();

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
     AUTO CLOSE SUCCESS MESSAGE
  ======================================================= */

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [successMessage]);

  /* =======================================================
     BACKEND DEAL ACTION
  ======================================================= */

  const handleDealAction = async (dealId, action) => {
    if (!dealId) {
      setError("Unable to identify this marketplace request.");

      return;
    }

    try {
      setProcessingId(dealId);

      setError("");

      setSuccessMessage("");

      await updateRecyclerDealStatus(dealId, action);

      setSuccessMessage(
        action === "accept"
          ? "The marketplace request has been accepted."
          : "The marketplace request has been declined.",
      );

      await loadData(true);

      window.dispatchEvent(new Event("releaf-marketplace-updated"));
    } catch (err) {
      setError(err?.message || "Unable to update the marketplace request.");
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     LOCAL ACCEPT INDUSTRY MATCH
  ======================================================= */

  const handleAcceptIndustryMatch = (itemId) => {
    if (!itemId) {
      setError("Unable to identify this industry opportunity.");

      return;
    }

    setAcceptedIndustryMatches((previous) => {
      const next = new Set(previous);

      next.add(itemId);

      return next;
    });

    setSuccessMessage(
      "Recovery opportunity accepted. You can now continue working with this industry match.",
    );
  };

  /* =======================================================
     LOCAL CREATE DEAL
  ======================================================= */

  const handleCreateDeal = (productId) => {
    if (!productId) {
      setError("Unable to identify this recycled product.");

      return;
    }

    setLocallyCreatedDeals((previous) => {
      const next = new Set(previous);

      next.add(productId);

      return next;
    });

    setSuccessMessage(
      "Deal created successfully. The matched buyer can now continue with the marketplace process.",
    );
  };

  /* =======================================================
     DATA
  ======================================================= */

  const industryMatches = Array.isArray(data?.industryMatches)
    ? data.industryMatches
    : [];

  const productMatches = Array.isArray(data?.productMatches)
    ? data.productMatches
    : [];

  /* =======================================================
     SCROLL
  ======================================================= */

  const scrollToIndustry = () => {
    industrySectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const scrollToProducts = () => {
    productsSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6 pb-10">
        {/* PAGE HEADER */}

        <PageHeader
          eyebrow="Recycler marketplace"
          title="Matched recovery opportunities"
          description="Review compatible industry opportunities, manage marketplace requests and create deals with buyers for your recovered products."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={scrollToIndustry}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-100 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                <Factory size={16} />
                Opportunities
              </button>

              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={loading || refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          }
        />

        {/* ERROR */}

        <ErrorMessage error={error} onRetry={() => loadData(true)} />

        {/* SUCCESS */}

        <SuccessMessage
          message={successMessage}
          onClose={() => setSuccessMessage("")}
        />

        {/* MARKETPLACE KPI */}

        <MarketplaceSummary />

        {/* QUICK ACTIONS */}

        {!loading && (
          <section className="grid gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={scrollToIndustry}
              className="group flex items-center justify-between rounded-2xl border border-sky-100 bg-sky-50/60 p-5 text-left transition hover:-translate-y-0.5 hover:bg-sky-50 hover:shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm">
                  <Factory size={22} />
                </div>

                <div>
                  <p className="font-bold text-slate-900">
                    Review industry opportunities
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Review and accept compatible recovery matches.
                  </p>
                </div>
              </div>

              <ArrowDown
                size={20}
                className="text-sky-500 transition-transform group-hover:translate-y-1"
              />
            </button>

            <button
              type="button"
              onClick={scrollToProducts}
              className="group flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 text-left transition hover:-translate-y-0.5 hover:bg-emerald-50 hover:shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                  <Handshake size={22} />
                </div>

                <div>
                  <p className="font-bold text-slate-900">
                    Check buyer matches
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Create deals with compatible buyers.
                  </p>
                </div>
              </div>

              <ArrowDown
                size={20}
                className="text-emerald-500 transition-transform group-hover:translate-y-1"
              />
            </button>
          </section>
        )}

        {/* =================================================
            INDUSTRY OPPORTUNITIES
        ================================================= */}

        <div ref={industrySectionRef}>
          <SectionCard
            title="Matched industry opportunities"
            description="Compatible industry profiles appear here when ReLeaf identifies a potential recovery opportunity for your organization."
          >
            {loading ? (
              <div className="flex min-h-75 flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-sky-600" size={32} />

                <p className="text-sm text-slate-500">
                  Loading recovery opportunities...
                </p>
              </div>
            ) : industryMatches.length === 0 ? (
              <EmptyState
                icon={Factory}
                title="No industry opportunities yet"
                description="Compatible industry recovery opportunities will appear here when ReLeaf finds a suitable material match."
              />
            ) : (
              <div className="space-y-5">
                {industryMatches.map((item, index) => {
                  const measurement = item?.measurement || {};

                  const readings = measurement?.readings || {};

                  const score = measurement?.score || {};

                  const listing = item?.listing || {};

                  const industry = item?.industry || {};

                  const deal = item?.deal;

                  const dealId = getDealId(deal);

                  const itemId = getItemId(item, `industry-${index}`);

                  const isProcessing = processingId === dealId;

                  const isMatchAccepted = acceptedIndustryMatches.has(itemId);

                  return (
                    <article
                      key={itemId}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow duration-200 hover:shadow-md"
                    >
                      <div className="grid gap-6 border-b border-slate-100 bg-slate-50/70 p-5 lg:grid-cols-[1.15fr_1fr]">
                        <div>
                          <div className="inline-flex rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-sky-700">
                            Recovery opportunity
                          </div>

                          <h3 className="mt-4 text-xl font-bold text-slate-900">
                            {formatValue(
                              listing?.materialName,
                              "Recovery Opportunity",
                            )}
                          </h3>

                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            Potential product:{" "}
                            <span className="font-semibold text-slate-800">
                              {formatValue(
                                listing?.productPotential,
                                "Recovered material",
                              )}
                            </span>
                          </p>

                          <p className="mt-4 text-sm text-slate-500">
                            Sample collected{" "}
                            <span className="font-medium text-slate-700">
                              {formatDate(measurement?.sampleDate)}
                            </span>
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Volume
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {formatValue(readings?.effluentVolume)}{" "}
                              {formatValue(readings?.effluentVolumeUnit, "")}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Ammoniacal N
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {formatValue(readings?.ammoniacalN)} mg/L
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Nitrogen Mass
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {formatValue(score?.nitrogenMassKgPerDay)} kg/day
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Product
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {formatValue(listing?.productPotential)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-5 p-5 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                            <UserRound size={22} />
                          </div>

                          <div className="min-w-0">
                            <h4 className="truncate font-bold text-slate-900">
                              {formatValue(industry?.companyName, "Industry")}
                            </h4>

                            <p className="mt-0.5 text-sm text-slate-500">
                              {formatValue(industry?.sector)}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {industry?.contactPerson && (
                                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                                  {industry.contactPerson}
                                </span>
                              )}

                              {industry?.pollutionCategory && (
                                <span className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                                  {industry.pollutionCategory} category
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {deal ? (
                            <>
                              <DealStatus deal={deal} />

                              {deal?.status === "pending_recycler" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() =>
                                      handleDealAction(dealId, "decline")
                                    }
                                    className="inline-flex min-w-28.75 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {isProcessing ? (
                                      <Loader2
                                        size={16}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <X size={16} />
                                    )}
                                    Decline
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() =>
                                      handleDealAction(dealId, "accept")
                                    }
                                    className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {isProcessing ? (
                                      <Loader2
                                        size={16}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <Check size={17} />
                                    )}
                                    Accept Request
                                  </button>
                                </>
                              )}
                            </>
                          ) : isMatchAccepted ? (
                            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
                              <CheckCircle2 size={17} />
                              Match Accepted
                            </div>
                          ) : (
                            <>
                              <DealStatus deal={null} />

                              <button
                                type="button"
                                onClick={() =>
                                  handleAcceptIndustryMatch(itemId)
                                }
                                className="inline-flex min-w-41.25 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 hover:shadow-md active:scale-[0.98]"
                              >
                                <Check size={17} />
                                Accept Match
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* =================================================
            RECYCLED PRODUCTS
        ================================================= */}

        <div ref={productsSectionRef}>
          <SectionCard
            title="Your recycled products"
            description="Track recovered products and create marketplace deals when ReLeaf identifies compatible buyer demand."
          >
            {loading ? (
              <div className="flex min-h-75 flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-emerald-600" size={32} />

                <p className="text-sm text-slate-500">
                  Loading your recovered products...
                </p>
              </div>
            ) : productMatches.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No recycled products matched yet"
                description="Recovered products will appear here when they are available for marketplace matching."
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {productMatches.map((product, index) => {
                  const offer = product?.productOffer || {};

                  const quality = offer?.quality || {};

                  const match = product?.match;

                  const deal = product?.deal;

                  const dealId = getDealId(deal);

                  const productId = getProductId(product, index);

                  const isProcessing = processingId === dealId;

                  const isLocalDealCreated = locallyCreatedDeals.has(productId);

                  return (
                    <article
                      key={productId}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow duration-200 hover:shadow-md"
                    >
                      <div className="border-b border-slate-100 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                              Recycled product
                            </p>

                            <h3 className="mt-2 text-xl font-bold text-slate-900">
                              {formatProduct(offer?.productType)}
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                              Batch{" "}
                              <span className="font-medium text-slate-700">
                                {formatValue(offer?.batchNumber)}
                              </span>
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                              match?.status === "matched"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {match?.status === "matched"
                              ? "Buyer Matched"
                              : "Searching"}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 p-5">
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Quantity</p>

                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {formatValue(offer?.originalQuantityTonnes)} tonnes
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Offer Price</p>

                          <p className="mt-1 text-sm font-bold text-slate-900">
                            ₹{formatValue(offer?.offerPricePerKg)}
                            /kg
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Ammoniacal N</p>

                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {formatValue(quality?.ammoniacalNitrogenPercent)}%
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">FCO Status</p>

                          <p className="mt-1 text-sm font-bold capitalize text-emerald-700">
                            {formatValue(quality?.fcoStatus)}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 p-5">
                        {match?.status === "matched" ? (
                          <div className="space-y-4">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                Matched Buyer
                              </p>

                              <p className="mt-1 text-base font-bold text-slate-900">
                                {formatValue(
                                  product?.buyer?.companyName,
                                  "Compatible Buyer",
                                )}
                              </p>
                            </div>

                            {deal ? (
                              <div className="flex flex-wrap items-center gap-3">
                                <DealStatus deal={deal} />

                                {deal.status === "pending_recycler" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      onClick={() =>
                                        handleDealAction(dealId, "decline")
                                      }
                                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {isProcessing ? (
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <X size={16} />
                                      )}
                                      Decline
                                    </button>

                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      onClick={() =>
                                        handleDealAction(dealId, "accept")
                                      }
                                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {isProcessing ? (
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <Check size={17} />
                                      )}
                                      Accept Request
                                    </button>
                                  </>
                                )}
                              </div>
                            ) : isLocalDealCreated ? (
                              <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                  <p className="flex items-center gap-2 font-bold text-emerald-800">
                                    <CheckCircle2 size={18} />
                                    Deal Created
                                  </p>

                                  <p className="mt-1 text-sm leading-6 text-emerald-700">
                                    Your marketplace deal has been created for
                                    this buyer match.
                                  </p>
                                </div>

                                <div className="shrink-0">
                                  <DealStatus
                                    deal={{
                                      status: "pending_buyer",
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="rounded-xl border border-sky-100 bg-sky-50 p-4">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                  <div>
                                    <p className="font-bold text-sky-800">
                                      Buyer demand found
                                    </p>

                                    <p className="mt-1 max-w-lg text-sm leading-6 text-sky-700">
                                      A compatible buyer has been found for this
                                      recovered product. Create a deal to begin
                                      the marketplace process.
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleCreateDeal(productId)}
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md active:scale-[0.98]"
                                  >
                                    <Plus size={17} />
                                    Create Deal
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="font-semibold text-slate-700">
                              Looking for a compatible buyer
                            </p>

                            <p className="mt-1 text-sm leading-6 text-slate-500">
                              ReLeaf is checking marketplace demand based on
                              your product type, quantity and offer price.
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
