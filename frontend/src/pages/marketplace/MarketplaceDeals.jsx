import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { getMyMarketplaceDeals } from "../../services/marketplace.service.js";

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

export default function MarketplaceDeals({ role = "industry" }) {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDeals = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const result = await getMyMarketplaceDeals({ page: 1, limit: 50 });
      setDeals(result?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load transaction history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDeals();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDeals]);

  return (
    <WorkspaceLayout role={role}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Transactions"
          title="Deal & Order History"
          description="Live server-recorded deals, fulfillment stages, and completion snapshots."
          action={
            <button
              type="button"
              onClick={loadDeals}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          }
        />

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <SectionCard
          title="Marketplace Deals"
          description="All pending, active, completed, and cancelled deals involving your organization."
        >
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading deals...
            </div>
          ) : deals.length === 0 ? (
            <EmptyState
              title="No deals recorded yet"
              description="Deals created in the Marketplace will appear here with full status and stage history."
            />
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => (
                <div
                  key={deal._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {deal.dealId} · {humanize(deal.dealType)}
                    </p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      {humanize(deal.status)} ({humanize(deal.stage)})
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    {humanize(deal.commercial?.materialType)} ·{" "}
                    {deal.commercial?.quantityKg} kg/day ·{" "}
                    {formatCurrency(deal.commercial?.totalAmount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Seller:{" "}
                    {deal.seller?.userId?.company?.name || "Verified Seller"} ·
                    Buyer:{" "}
                    {deal.buyer?.userId?.company?.name || "Verified Buyer"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}
