import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CircleAlert,
  Factory,
  FlaskConical,
  Handshake,
  LoaderCircle,
  PackagePlus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { getIndustryMeasurements } from "../../services/intake.service.js";
import {
  acceptMarketplaceDeal,
  cancelMarketplaceDeal,
  closeMarketplaceListing,
  createIndustryWasteListing,
  createMarketplaceDeal,
  getListingMatches,
  getMyMarketplaceDeals,
  getMyMarketplaceListings,
} from "../../services/marketplace.service.js";
import { useAuth } from "../../context/AuthContext.jsx";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCurrency(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function humanize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function IndustryMarketplace() {
  const { user } = useAuth();
  const [measurements, setMeasurements] = useState([]);
  const [listings, setListings] = useState([]);
  const [deals, setDeals] = useState([]);
  const [matchesByListing, setMatchesByListing] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [measurementRes, listingRes, dealRes] = await Promise.all([
        getIndustryMeasurements({ page: 1, limit: 50 }),
        getMyMarketplaceListings({ page: 1, limit: 50 }),
        getMyMarketplaceDeals({ page: 1, limit: 50 }),
      ]);

      setMeasurements(measurementRes?.items || []);
      setListings(
        (listingRes?.items || []).filter(
          (item) => item.listingType === "industry_waste",
        ),
      );
      setDeals(dealRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load marketplace data.");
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

  const listedMeasurementIds = useMemo(() => {
    const activeStatuses = new Set([
      "draft",
      "active",
      "partially_matched",
      "matched",
      "paused",
    ]);
    return new Set(
      listings
        .filter((l) => activeStatuses.has(l.status))
        .map((l) => String(l.wasteOffer?.measurementId))
        .filter(Boolean),
    );
  }, [listings]);

  const scoredMeasurements = useMemo(
    () => measurements.filter((m) => m.scoreStatus === "completed"),
    [measurements],
  );

  async function handlePublishMeasurement(measurementId) {
    setBusyKey(`publish-${measurementId}`);
    setFeedback(null);
    try {
      await createIndustryWasteListing(measurementId);
      setFeedback({
        type: "success",
        message: "Waste stream published to the marketplace.",
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to publish waste listing.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleFindMatches(listingId) {
    setBusyKey(`match-${listingId}`);
    setFeedback(null);
    try {
      const result = await getListingMatches(listingId);
      setMatchesByListing((prev) => ({
        ...prev,
        [listingId]: result?.matches || [],
      }));
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to find compatible recyclers.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleCreateDeal(sourceListing, matchItem) {
    const targetListing = matchItem.listing;
    const quantityKg = Math.min(
      Number(sourceListing.wasteOffer?.remainingQuantityKgPerDay || 0),
      Number(targetListing.processingOffer?.remainingCapacityKgPerDay || 0),
    );
    const pricePerKg = Number(
      targetListing.processingOffer?.offeredPricePerKg ?? 0,
    );

    setBusyKey(`deal-${targetListing._id}`);
    setFeedback(null);
    try {
      await createMarketplaceDeal({
        dealType: "industry_recycler",
        sourceListingId: sourceListing._id,
        targetListingId: targetListing._id,
        quantityKg,
        pricePerKg,
      });
      setFeedback({
        type: "success",
        message: "Deal request sent to the matched recycler.",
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

  async function handleCloseListing(listingId) {
    setBusyKey(`close-${listingId}`);
    setFeedback(null);
    try {
      await closeMarketplaceListing(listingId);
      setFeedback({ type: "success", message: "Marketplace listing closed." });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Unable to close listing.",
      });
    } finally {
      setBusyKey("");
    }
  }

  async function handleDealAction(dealId, action) {
    setBusyKey(`deal-action-${dealId}`);
    setFeedback(null);
    try {
      if (action === "accept") {
        await acceptMarketplaceDeal(dealId);
        setFeedback({ type: "success", message: "Deal accepted." });
      } else if (action === "cancel") {
        await cancelMarketplaceDeal(dealId, "Cancelled by industry");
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

  const activeListings = listings.filter((l) =>
    ["active", "partially_matched"].includes(l.status),
  );
  const currentUserId = String(user?.id || user?._id || "");

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Stage 1 · Industry ↔ Recycler"
          title="Industry Waste Marketplace"
          description="Publish completed nitrogen-scored effluent streams, inspect rule-based recycler matches, and manage recovery deals."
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
            role="industry"
            label="Scored measurements"
            value={scoredMeasurements.length}
            hint="Completed Module 3 measurements eligible to list."
            icon={<FlaskConical className="h-5 w-5" />}
          />
          <MetricCard
            role="industry"
            label="Active waste listings"
            value={activeListings.length}
            hint="Currently published for recycler matching."
            icon={<Factory className="h-5 w-5" />}
          />
          <MetricCard
            role="industry"
            label="Marketplace deals"
            value={deals.length}
            hint="Pending, active, and completed deals."
            icon={<Handshake className="h-5 w-5" />}
          />
        </div>

        <SectionCard
          title="Publish scored waste stream"
          description="Select a completed measurement to publish its nitrogen mass (kg/day) and illustrative recoverable value range."
        >
          {loading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading measurements...
            </div>
          ) : scoredMeasurements.length === 0 ? (
            <EmptyState
              title="No scored measurements yet"
              description="Submit a Lab Report in Facility Data Intake to generate a nitrogen score before publishing to the marketplace."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {scoredMeasurements.map((m) => {
                const alreadyListed = listedMeasurementIds.has(String(m._id));
                const valueAfter =
                  m.score?.marketValue?.estimatedGrossValuePerDayAfterSubsidy;
                return (
                  <div
                    key={m._id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {humanize(m.sector)} · {formatDate(m.sampleDate)}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          Nitrogen mass:{" "}
                          <strong>{m.score?.nitrogenMassKgPerDay} kg/day</strong>
                        </p>
                        {valueAfter && (
                          <p className="mt-1 text-xs text-amber-700">
                            Illustrative value (after subsidy):{" "}
                            {formatCurrency(valueAfter.min)} –{" "}
                            {formatCurrency(valueAfter.max)}/day
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={alreadyListed || busyKey === `publish-${m._id}`}
                        onClick={() => handlePublishMeasurement(m._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        <PackagePlus className="h-4 w-4" />
                        {alreadyListed
                          ? "Listed"
                          : busyKey === `publish-${m._id}`
                            ? "Publishing..."
                            : "Publish"}
                      </button>
                    </div>
                    {m.score?.segregationFlag && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Textile segregation flag active: diluted stream is excluded from automatic matching until segregated.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Your waste listings & compatible recyclers"
          description="Run deterministic rule-based matching on an active listing to send a Stage 1 deal request."
        >
          {listings.length === 0 ? (
            <EmptyState
              title="No waste listings published"
              description="Publish one of your scored measurements above to start matching with recyclers."
            />
          ) : (
            <div className="space-y-4">
              {listings.map((listing) => {
                const matches = matchesByListing[listing._id];
                const isActive = ["active", "partially_matched"].includes(
                  listing.status,
                );
                return (
                  <div
                    key={listing._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                          {listing.listingId} · {humanize(listing.status)}
                        </p>
                        <h3 className="mt-1 text-base font-bold text-slate-900">
                          {humanize(listing.wasteOffer?.wasteType)} Waste ·{" "}
                          {listing.wasteOffer?.remainingQuantityKgPerDay ??
                            listing.wasteOffer?.availableQuantityKgPerDay}{" "}
                          kg/day available
                        </h3>
                        {listing.wasteOffer?.recoverableValue && (
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-amber-700">
                            <Sparkles className="h-3.5 w-3.5" />
                            Illustrative modelling:{" "}
                            {formatCurrency(
                              listing.wasteOffer.recoverableValue.min,
                            )}{" "}
                            –{" "}
                            {formatCurrency(
                              listing.wasteOffer.recoverableValue.max,
                            )}
                            /day
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isActive && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleFindMatches(listing._id)}
                              disabled={busyKey === `match-${listing._id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                            >
                              <Search className="h-3.5 w-3.5" />
                              {busyKey === `match-${listing._id}`
                                ? "Matching..."
                                : "Find Matches"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCloseListing(listing._id)}
                              disabled={busyKey === `close-${listing._id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Close
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {Array.isArray(matches) && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Compatible Recyclers ({matches.length})
                        </p>
                        {matches.length === 0 ? (
                          <p className="mt-2 text-xs text-slate-500">
                            No active recycler processing listings currently meet the waste type, technology, and capacity requirements.
                          </p>
                        ) : (
                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            {matches.map((match) => {
                              const target = match.listing;
                              const companyName =
                                target.ownerId?.company?.name ||
                                "Verified Recycler";
                              return (
                                <div
                                  key={target._id}
                                  className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                        <Building2 className="h-4 w-4 text-emerald-700" />
                                        {companyName}
                                      </p>
                                      <p className="mt-1 text-xs text-slate-600">
                                        Match Score: <strong>{match.matchingScore}/100</strong> ·{" "}
                                        Capacity:{" "}
                                        {target.processingOffer?.remainingCapacityKgPerDay}{" "}
                                        kg/day · ₹
                                        {target.processingOffer?.offeredPricePerKg}/kg
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={busyKey === `deal-${target._id}`}
                                      onClick={() => handleCreateDeal(listing, match)}
                                      className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                    >
                                      {busyKey === `deal-${target._id}`
                                        ? "Sending..."
                                        : "Request Deal"}
                                    </button>
                                  </div>
                                  <p className="mt-2 text-xs text-slate-600">
                                    {match.explanation}
                                  </p>
                                </div>
                              );
                            })}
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
          title="Stage 1 Deals"
          description="Pending and active deals with recyclers."
        >
          {deals.length === 0 ? (
            <EmptyState
              title="No deals yet"
              description="Send a deal request from a matched recycler listing above."
            />
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => {
                const isSeller =
                  String(deal.seller?.userId?._id || deal.seller?.userId) ===
                  currentUserId;
                const needsMyAcceptance =
                  deal.status === "pending" &&
                  ((isSeller && !deal.acceptance?.sellerAcceptedAt) ||
                    (!isSeller && !deal.acceptance?.buyerAcceptedAt));

                return (
                  <div
                    key={deal._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {deal.dealId} · {humanize(deal.status)} · Stage:{" "}
                        {humanize(deal.stage)}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {humanize(deal.commercial?.materialType)} ·{" "}
                        {deal.commercial?.quantityKg} kg/day ·{" "}
                        {formatCurrency(deal.commercial?.totalAmount)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Counterparty:{" "}
                        {deal.buyer?.userId?.company?.name ||
                          deal.seller?.userId?.company?.name ||
                          "Verified Partner"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {needsMyAcceptance && (
                        <button
                          type="button"
                          disabled={busyKey === `deal-action-${deal._id}`}
                          onClick={() => handleDealAction(deal._id, "accept")}
                          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Accept
                        </button>
                      )}
                      {["pending", "active"].includes(deal.status) && (
                        <button
                          type="button"
                          disabled={busyKey === `deal-action-${deal._id}`}
                          onClick={() => handleDealAction(deal._id, "cancel")}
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
