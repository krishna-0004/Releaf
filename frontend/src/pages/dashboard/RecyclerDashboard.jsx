import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Factory,
  Handshake,
  LoaderCircle,
  Package,
  RefreshCw,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getRecyclerProducts } from "../../services/intake.service.js";
import {
  getMyMarketplaceDeals,
  getMyMarketplaceListings,
} from "../../services/marketplace.service.js";

function humanize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function RecyclerDashboard() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [listings, setListings] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [productsRes, listingsRes, dealsRes] = await Promise.all([
        getRecyclerProducts({ page: 1, limit: 20 }).catch(() => ({ items: [] })),
        getMyMarketplaceListings({ page: 1, limit: 20 }).catch(() => ({
          items: [],
        })),
        getMyMarketplaceDeals({ page: 1, limit: 20 }).catch(() => ({
          items: [],
        })),
      ]);

      setProducts(productsRes?.items || []);
      setListings(listingsRes?.items || []);
      setDeals(dealsRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load recycler dashboard.");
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

  const companyName = user?.company?.name || "Your Recycler Facility";
  const capacity = user?.recyclerProfile?.processingCapacity;
  const processingListing = listings.find(
    (l) =>
      l.listingType === "recycler_processing" &&
      ["active", "partially_matched"].includes(l.status),
  );

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Recycler Workspace"
          title={companyName}
          description="Live summary of your recovery technologies, CoA-verified product batches, processing capacity, and marketplace deals."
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
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading facility data...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <MetricCard
                role="recycler"
                label="Declared Capacity"
                value={
                  capacity?.value != null
                    ? `${capacity.value} ${humanize(capacity.unit)}`
                    : "—"
                }
                hint="Registered facility processing capacity."
                icon={<Factory className="h-5 w-5" />}
              />
              <MetricCard
                role="recycler"
                label="Product Batches"
                value={products.length}
                hint="CoA-backed recovered product listings."
                icon={<Package className="h-5 w-5" />}
              />
              <MetricCard
                role="recycler"
                label="Active & Past Deals"
                value={deals.length}
                hint="Stage 1 and Stage 2 marketplace deals."
                icon={<Handshake className="h-5 w-5" />}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Facility Profile"
                description="Verified organization and technology details."
              >
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="flex items-center gap-2 text-slate-600">
                      <Building2 className="h-4 w-4" /> Technologies
                    </span>
                    <span className="font-bold text-slate-900">
                      {(user?.recyclerProfile?.recoveryTechnologies || [])
                        .map(humanize)
                        .join(", ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-600">Location</span>
                    <span className="font-bold text-slate-900">
                      {[user?.address?.city, user?.address?.state]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-600">
                      Marketplace Capacity Listing
                    </span>
                    <span className="font-bold text-slate-900">
                      {processingListing
                        ? `${processingListing.processingOffer?.remainingCapacityKgPerDay} kg/day`
                        : "Not published"}
                    </span>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Recent Product Batches"
                description="Recovered output batches submitted via CoA intake."
                action={
                  <Link
                    to="/recycler/products"
                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline"
                  >
                    Manage products <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                {products.length === 0 ? (
                  <EmptyState
                    title="No product batches yet"
                    description="Upload a Certificate of Analysis in Product Listings to publish recovered output."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {products.slice(0, 5).map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {humanize(item.productOffer?.productType)} · Batch{" "}
                            {item.productOffer?.batchNumber}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.productOffer?.originalQuantityTonnes} tonnes ·{" "}
                            FCO: {humanize(item.productOffer?.quality?.fcoStatus)}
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
            </div>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
