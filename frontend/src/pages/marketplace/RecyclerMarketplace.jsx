import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Factory,
  Handshake,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import {
  acceptMarketplaceDeal,
  cancelMarketplaceDeal,
  completeMarketplaceDeal,
  createMarketplaceDeal,
  createRecyclerProcessingListing,
  getListingMatches,
  getMyMarketplaceDeals,
  getMyMarketplaceListings,
  updateMarketplaceDealStage,
} from "../../services/marketplace.service.js";
import { useAuth } from "../../context/AuthContext.jsx";

const WASTE_OPTIONS = ["distillery", "textile", "dairy", "pharma", "other"];
const TECH_OPTIONS = [
  "ammonia_stripping",
  "anaerobic_digestion",
  "composting",
  "other",
];

function humanize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCurrency(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function RecyclerMarketplace() {
  const { user } = useAuth();
  const [myListings, setMyListings] = useState([]);
  const [deals, setDeals] = useState([]);
  const [matchesByProduct, setMatchesByProduct] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [acceptedWasteTypes, setAcceptedWasteTypes] = useState(["distillery"]);
  const [processingTechnologies, setProcessingTechnologies] = useState([
    "ammonia_stripping",
  ]);
  const [capacityKg, setCapacityKg] = useState("200");
  const [pricePerKg, setPricePerKg] = useState("15");

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [listingsRes, dealsRes] = await Promise.all([
        getMyMarketplaceListings({ page: 1, limit: 50 }),
        getMyMarketplaceDeals({ page: 1, limit: 50 }),
      ]);
      setMyListings(listingsRes?.items || []);
      setDeals(dealsRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load recycler marketplace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const processingListing = myListings.find(
    (l) =>
      l.listingType === "recycler_processing" &&
      ["active", "partially_matched", "matched"].includes(l.status),
  );
  const productListings = myListings.filter(
    (l) => l.listingType === "recycler_product",
  );

  function toggleItem(list, setList, value) {
    setList(
      list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
    );
  }

  async function handlePublishCapacity(event) {
    event.preventDefault();
    setBusyKey("publish-capacity");
    setFeedback(null);
    try {
      await createRecyclerProcessingListing({
        acceptedWasteTypes,
        processingTechnologies,
        remainingCapacityKgPerDay: Number(capacityKg),
        offeredPricePerKg: Number(pricePerKg),
      });
      setFeedback({
        type: "success",
        message: "Processing capacity published for Stage 1 matching.",
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to publish processing capacity.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleFindBuyers(listingId) {
    setBusyKey(`match-${listingId}`);
    setFeedback(null);
    try {
      const res = await getListingMatches(listingId);
      setMatchesByProduct((prev) => ({
        ...prev,
        [listingId]: res?.matches || [],
      }));
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to find compatible buyers.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleCreateStage2Deal(productListing, matchItem) {
    const target = matchItem.listing;
    const quantityKg = Math.min(
      Number(productListing.productOffer?.remainingQuantityKgPerDay || 0),
      Number(target.demand?.remainingQuantityKgPerDay || 0),
    );
    const offerPricePerKg = Number(
      productListing.productOffer?.offerPricePerKg ?? 0,
    );

    setBusyKey(`deal-${target._id}`);
    setFeedback(null);
    try {
      await createMarketplaceDeal({
        dealType: "recycler_buyer",
        sourceListingId: productListing._id,
        targetListingId: target._id,
        quantityKg,
        pricePerKg: offerPricePerKg,
      });
      setFeedback({
        type: "success",
        message: "Stage 2 deal created with matched buyer.",
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to create deal.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleDealAction(deal, action) {
    setBusyKey(`deal-${deal._id}`);
    setFeedback(null);
    try {
      if (action === "accept") {
        await acceptMarketplaceDeal(deal._id);
        setFeedback({ type: "success", message: "Deal accepted." });
      } else if (action === "stage_processing") {
        await updateMarketplaceDealStage(deal._id, "processing");
        setFeedback({ type: "success", message: "Deal marked as processing." });
      } else if (action === "stage_dispatched") {
        await updateMarketplaceDealStage(deal._id, "dispatched");
        setFeedback({ type: "success", message: "Deal marked as dispatched." });
      } else if (action === "stage_delivered") {
        await updateMarketplaceDealStage(deal._id, "delivered");
        setFeedback({ type: "success", message: "Deal marked as delivered." });
      } else if (action === "complete") {
        await completeMarketplaceDeal(deal._id, {
          completedQuantityKg: deal.commercial.quantityKg,
          completionNotes: "Completed via Recycler Marketplace",
        });
        setFeedback({
          type: "success",
          message: "Deal completed and recovery credit ledger updated.",
        });
      } else if (action === "cancel") {
        await cancelMarketplaceDeal(deal._id, "Cancelled by recycler");
        setFeedback({ type: "success", message: "Deal cancelled." });
      }
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to update deal.",
      });
    } finally {
      setBusyKey("");
    }
  }

  const currentUserId = String(user?.id || user?._id || "");

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Stage 1 & Stage 2 · Recycler"
          title="Recycler Marketplace"
          description="Publish waste processing capacity for industries, match recovered product batches with buyers, and progress active deals."
          action={
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          }
        />

        {feedback && (
          <div
            role="alert"
            className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm font-medium ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              ) : (
                <CircleAlert className="h-5 w-5 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard
            role="recycler"
            label="Remaining processing capacity"
            value={
              processingListing
                ? `${processingListing.processingOffer?.remainingCapacityKgPerDay ?? 0} kg/day`
                : "Not published"
            }
            hint="Used for Stage 1 Industry → Recycler matching."
            icon={<Factory className="h-5 w-5" />}
          />
          <MetricCard
            role="recycler"
            label="Product batches"
            value={productListings.length}
            hint="CoA-backed recovered product listings."
            icon={<Package className="h-5 w-5" />}
          />
          <MetricCard
            role="recycler"
            label="Active & past deals"
            value={deals.length}
            hint="Stage 1 and Stage 2 marketplace deals."
            icon={<Handshake className="h-5 w-5" />}
          />
        </div>

        <SectionCard
          title="Stage 1 processing capacity"
          description="Industries match against your active processing capacity, accepted waste types, and technologies."
        >
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : processingListing ? (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                {processingListing.listingId} · {humanize(processingListing.status)}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                Remaining capacity:{" "}
                {processingListing.processingOffer?.remainingCapacityKgPerDay}{" "}
                kg/day · ₹
                {processingListing.processingOffer?.offeredPricePerKg}/kg
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Accepted waste:{" "}
                {(processingListing.processingOffer?.acceptedWasteTypes || [])
                  .map(humanize)
                  .join(", ")}{" "}
                · Technologies:{" "}
                {(processingListing.processingOffer?.processingTechnologies || [])
                  .map(humanize)
                  .join(", ")}
              </p>
            </div>
          ) : (
            <form onSubmit={handlePublishCapacity} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Accepted Waste Types
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {WASTE_OPTIONS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() =>
                          toggleItem(
                            acceptedWasteTypes,
                            setAcceptedWasteTypes,
                            w,
                          )
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          acceptedWasteTypes.includes(w)
                            ? "border-sky-600 bg-sky-600 text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {humanize(w)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Recovery Technologies
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TECH_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          toggleItem(
                            processingTechnologies,
                            setProcessingTechnologies,
                            t,
                          )
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          processingTechnologies.includes(t)
                            ? "border-sky-600 bg-sky-600 text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {humanize(t)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Remaining Capacity (kg/day)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={capacityKg}
                    onChange={(e) => setCapacityKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Offered Price (₹/kg)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={pricePerKg}
                    onChange={(e) => setPricePerKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busyKey === "publish-capacity"}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
              >
                <Plus className="h-4 w-4" />
                {busyKey === "publish-capacity"
                  ? "Publishing..."
                  : "Publish Processing Capacity"}
              </button>
            </form>
          )}
        </SectionCard>

        <SectionCard
          title="Stage 2 recovered product listings & buyer matches"
          description="Find compatible buyer demand listings for your CoA-verified batches."
        >
          {productListings.length === 0 ? (
            <EmptyState
              title="No recovered product batches yet"
              description="Add a batch in Product Listings to start matching with buyers."
            />
          ) : (
            <div className="space-y-4">
              {productListings.map((listing) => {
                const matches = matchesByProduct[listing._id];
                return (
                  <div
                    key={listing._id}
                    className="rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                          {listing.listingId} · Batch{" "}
                          {listing.productOffer?.batchNumber} ·{" "}
                          {humanize(listing.status)}
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {humanize(listing.productOffer?.productType)} ·{" "}
                          {listing.productOffer?.remainingQuantityKgPerDay ??
                            listing.productOffer?.availableQuantityKgPerDay}{" "}
                          kg/day · ₹{listing.productOffer?.offerPricePerKg}/kg
                        </p>
                      </div>
                      {["active", "partially_matched"].includes(
                        listing.status,
                      ) && (
                        <button
                          type="button"
                          onClick={() => handleFindBuyers(listing._id)}
                          disabled={busyKey === `match-${listing._id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <Search className="h-3.5 w-3.5" />
                          {busyKey === `match-${listing._id}`
                            ? "Matching..."
                            : "Find Buyer Matches"}
                        </button>
                      )}
                    </div>

                    {Array.isArray(matches) && (
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-xs font-bold text-slate-500">
                          Compatible Buyers ({matches.length})
                        </p>
                        {matches.length === 0 ? (
                          <p className="mt-1 text-xs text-slate-500">
                            No active buyer demands currently match this product and quantity.
                          </p>
                        ) : (
                          <div className="mt-2 grid gap-3 md:grid-cols-2">
                            {matches.map((m) => (
                              <div
                                key={m.listing._id}
                                className="rounded-xl border border-sky-100 bg-sky-50/40 p-3.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-bold text-slate-900">
                                      {m.listing.ownerId?.company?.name ||
                                        "Verified Buyer"}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-600">
                                      Score: <strong>{m.matchingScore}/100</strong>{" "}
                                      · Needs{" "}
                                      {m.listing.demand?.remainingQuantityKgPerDay}{" "}
                                      kg/day · Target ₹
                                      {m.listing.demand?.targetPriceMinPerKg}–₹
                                      {m.listing.demand?.targetPriceMaxPerKg}/kg
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={busyKey === `deal-${m.listing._id}`}
                                    onClick={() =>
                                      handleCreateStage2Deal(listing, m)
                                    }
                                    className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                                  >
                                    Create Deal
                                  </button>
                                </div>
                                <p className="mt-2 text-xs text-slate-600">
                                  {m.explanation}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="My Marketplace Deals"
          description="Accept pending deals, update dispatch/processing stage, and confirm Stage 1 recovery completion."
        >
          {deals.length === 0 ? (
            <EmptyState
              title="No deals yet"
              description="Deals created with industries or buyers will appear here."
            />
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => {
                const isSeller =
                  String(deal.seller?.userId?._id || deal.seller?.userId) ===
                  currentUserId;
                const isBuyer =
                  String(deal.buyer?.userId?._id || deal.buyer?.userId) ===
                  currentUserId;
                const needsAcceptance =
                  deal.status === "pending" &&
                  ((isSeller && !deal.acceptance?.sellerAcceptedAt) ||
                    (isBuyer && !deal.acceptance?.buyerAcceptedAt));

                return (
                  <div
                    key={deal._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {deal.dealId} · {humanize(deal.dealType)} ·{" "}
                        {humanize(deal.status)} · Stage: {humanize(deal.stage)}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {humanize(deal.commercial?.materialType)} ·{" "}
                        {deal.commercial?.quantityKg} kg/day ·{" "}
                        {formatCurrency(deal.commercial?.totalAmount)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {needsAcceptance && (
                        <button
                          type="button"
                          disabled={busyKey === `deal-${deal._id}`}
                          onClick={() => handleDealAction(deal, "accept")}
                          className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700"
                        >
                          Accept
                        </button>
                      )}
                      {deal.status === "active" &&
                        deal.dealType === "industry_recycler" &&
                        deal.stage === "processing" &&
                        isBuyer && (
                          <button
                            type="button"
                            disabled={busyKey === `deal-${deal._id}`}
                            onClick={() => handleDealAction(deal, "complete")}
                            className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Confirm Recovery Complete
                          </button>
                        )}
                      {deal.status === "active" &&
                        deal.dealType === "recycler_buyer" &&
                        isSeller &&
                        deal.stage === "accepted" && (
                          <button
                            type="button"
                            disabled={busyKey === `deal-${deal._id}`}
                            onClick={() =>
                              handleDealAction(deal, "stage_dispatched")
                            }
                            className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700"
                          >
                            Mark Dispatched
                          </button>
                        )}
                      {deal.status === "active" &&
                        deal.dealType === "recycler_buyer" &&
                        isSeller &&
                        deal.stage === "dispatched" && (
                          <button
                            type="button"
                            disabled={busyKey === `deal-${deal._id}`}
                            onClick={() =>
                              handleDealAction(deal, "stage_delivered")
                            }
                            className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700"
                          >
                            Mark Delivered
                          </button>
                        )}
                      {["pending", "active"].includes(deal.status) && (
                        <button
                          type="button"
                          disabled={busyKey === `deal-${deal._id}`}
                          onClick={() => handleDealAction(deal, "cancel")}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}
