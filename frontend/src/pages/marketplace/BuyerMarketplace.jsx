import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Handshake,
  LoaderCircle,
  Package,
  RefreshCw,
  ShoppingBag,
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
  getMarketplaceListings,
  getMyMarketplaceDeals,
  getMyMarketplaceListings,
} from "../../services/marketplace.service.js";
import { useAuth } from "../../context/AuthContext.jsx";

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

export default function BuyerMarketplace() {
  const { user } = useAuth();
  const [demands, setDemands] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [myRes, publicRes, dealsRes] = await Promise.all([
        getMyMarketplaceListings({ page: 1, limit: 50 }),
        getMarketplaceListings({
          listingType: "recycler_product",
          page: 1,
          limit: 50,
        }),
        getMyMarketplaceDeals({ page: 1, limit: 50 }),
      ]);
      setDemands(
        (myRes?.items || []).filter((i) => i.listingType === "buyer_demand"),
      );
      setAvailableProducts(publicRes?.items || []);
      setDeals(dealsRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load buyer marketplace.");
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

  async function handleDealAction(deal, action) {
    setBusyKey(`deal-${deal._id}`);
    setFeedback(null);
    try {
      if (action === "accept") {
        await acceptMarketplaceDeal(deal._id);
        setFeedback({ type: "success", message: "Deal accepted." });
      } else if (action === "complete") {
        await completeMarketplaceDeal(deal._id, {
          completedQuantityKg: deal.commercial.quantityKg,
          completionNotes: "Delivery confirmed by buyer",
        });
        setFeedback({ type: "success", message: "Deal completed." });
      } else if (action === "cancel") {
        await cancelMarketplaceDeal(deal._id, "Cancelled by buyer");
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
    <WorkspaceLayout role="buyer">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Stage 2 · Recycler ↔ Buyer"
          title="Buyer Marketplace"
          description="Track your procurement demands, browse active recovered product batches, and confirm incoming deals."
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
            role="buyer"
            label="Active demands"
            value={demands.filter((d) => d.status === "active").length}
            hint="Published procurement requirements."
            icon={<ShoppingBag className="h-5 w-5" />}
          />
          <MetricCard
            role="buyer"
            label="Available product batches"
            value={availableProducts.length}
            hint="CoA-backed batches on the marketplace."
            icon={<Package className="h-5 w-5" />}
          />
          <MetricCard
            role="buyer"
            label="Procurement deals"
            value={deals.length}
            hint="Pending, active, and completed orders."
            icon={<Handshake className="h-5 w-5" />}
          />
        </div>

        <SectionCard
          title="Available recovered product batches"
          description="Live product listings from approved recyclers."
        >
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : availableProducts.length === 0 ? (
            <EmptyState
              title="No active product batches available"
              description="Approved recyclers will appear here when they publish CoA-backed batches."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {availableProducts.map((product) => (
                <div
                  key={product._id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
                    {product.listingId} · Batch{" "}
                    {product.productOffer?.batchNumber}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {humanize(product.productOffer?.productType)} ·{" "}
                    {product.productOffer?.remainingQuantityKgPerDay ??
                      product.productOffer?.availableQuantityKgPerDay}{" "}
                    kg/day · ₹{product.productOffer?.offerPricePerKg}/kg
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Seller:{" "}
                    {product.ownerId?.company?.name || "Verified Recycler"} ·
                    FCO:{" "}
                    {humanize(product.productOffer?.quality?.fcoStatus)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Your procurement deals"
          description="Accept incoming deal proposals from recyclers and confirm delivery once received."
        >
          {deals.length === 0 ? (
            <EmptyState
              title="No deals yet"
              description="When a recycler matches against your demand requirement and creates a deal, it will appear here."
            />
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => {
                const isBuyer =
                  String(deal.buyer?.userId?._id || deal.buyer?.userId) ===
                  currentUserId;
                const needsAcceptance =
                  deal.status === "pending" &&
                  isBuyer &&
                  !deal.acceptance?.buyerAcceptedAt;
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
                        Seller:{" "}
                        {deal.seller?.userId?.company?.name ||
                          "Verified Recycler"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {needsAcceptance && (
                        <button
                          type="button"
                          disabled={busyKey === `deal-${deal._id}`}
                          onClick={() => handleDealAction(deal, "accept")}
                          className="rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700"
                        >
                          Accept Deal
                        </button>
                      )}
                      {deal.status === "active" &&
                        deal.stage === "delivered" &&
                        isBuyer && (
                          <button
                            type="button"
                            disabled={busyKey === `deal-${deal._id}`}
                            onClick={() => handleDealAction(deal, "complete")}
                            className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Confirm Delivery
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
