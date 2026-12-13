import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Handshake,
  LoaderCircle,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getBuyerDemands } from "../../services/intake.service.js";
import { getMyMarketplaceDeals } from "../../services/marketplace.service.js";

function humanize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function BuyerDashboard() {
  const { user } = useAuth();
  const [demands, setDemands] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [demandsRes, dealsRes] = await Promise.all([
        getBuyerDemands({ page: 1, limit: 20 }).catch(() => ({ items: [] })),
        getMyMarketplaceDeals({ page: 1, limit: 20 }).catch(() => ({
          items: [],
        })),
      ]);
      setDemands(demandsRes?.items || []);
      setDeals(dealsRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load buyer dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const companyName = user?.company?.name || "Your Buyer Organization";

  return (
    <WorkspaceLayout role="buyer">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Buyer Workspace"
          title={companyName}
          description="Live overview of your procurement requirements, matched recycled products, and marketplace deals."
          action={
            <button
              type="button"
              onClick={loadDashboard}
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

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading procurement data...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <MetricCard
                role="buyer"
                label="Procurement Demands"
                value={demands.length}
                hint="Submitted buyer demand listings."
                icon={<ShoppingBag className="h-5 w-5" />}
              />
              <MetricCard
                role="buyer"
                label="Products Wanted"
                value={(user?.buyerProfile?.productsWanted || []).length}
                hint="Registered product categories."
                icon={<Building2 className="h-5 w-5" />}
              />
              <MetricCard
                role="buyer"
                label="Marketplace Deals"
                value={deals.length}
                hint="Stage 2 deals with approved recyclers."
                icon={<Handshake className="h-5 w-5" />}
              />
            </div>

            <SectionCard
              title="Your Active Demand Requirements"
              description="Submitted procurement needs in kg/day."
              action={
                <Link
                  to="/buyer/intake"
                  className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                >
                  Create demand <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {demands.length === 0 ? (
                <EmptyState
                  title="No procurement demands yet"
                  description="Create a demand requirement in Procurement Intake to match with recyclers."
                />
              ) : (
                <div className="space-y-2.5">
                  {demands.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {item.listingId} · {humanize(item.demand?.productType)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.demand?.requiredQuantityKgPerDay} kg/day ·
                          Target ₹{item.demand?.targetPriceMinPerKg}–₹
                          {item.demand?.targetPriceMaxPerKg}/kg ·{" "}
                          {[
                            item.demand?.deliveryLocation?.city,
                            item.demand?.deliveryLocation?.state,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                        {humanize(item.status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
