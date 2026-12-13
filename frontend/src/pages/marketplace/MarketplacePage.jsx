// src/pages/marketplace/MarketplacePage.jsx
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  Store,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import MarketplaceDealModal from "../../components/marketplace/MarketplaceDealModal.jsx";

import MarketplaceEmptyState from "../../components/marketplace/MarketplaceEmptyState.jsx";

import MarketplaceFilters from "../../components/marketplace/MarketplaceFilters.jsx";

import MarketplaceListingCard from "../../components/marketplace/MarketplaceListingCard.jsx";

import MarketplaceMatches from "../../components/marketplace/MarketplaceMatches.jsx";

import {
  createMarketplaceDeal,
  getListingMatches,
  getMarketplaceListings,
  getMyMarketplaceListings,
} from "../../services/marketplace.service.js";

const INITIAL_FILTERS = {
  productType: "",
  wasteType: "",
};

function getRoleConfig(role) {
  const configs = {
    industry: {
      eyebrow: "Industry marketplace",

      title:
        "Trade operational waste and recovery opportunities",

      description:
        "Publish eligible waste streams, review compatible recyclers, and move verified opportunities into marketplace deals.",

      button:
        "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-600",

      accent:
        "text-emerald-700",
    },

    recycler: {
      eyebrow: "Recycler marketplace",

      title:
        "Discover verified material opportunities",

      description:
        "Review available marketplace opportunities and connect compatible recovered products with buyer demand.",

      button:
        "bg-sky-600 hover:bg-sky-700 focus-visible:ring-sky-600",

      accent:
        "text-sky-700",
    },

    buyer: {
      eyebrow: "Buyer marketplace",

      title:
        "Discover recovered material opportunities",

      description:
        "Browse active marketplace opportunities and manage sustainable procurement requirements.",

      button:
        "bg-violet-600 hover:bg-violet-700 focus-visible:ring-violet-600",

      accent:
        "text-violet-700",
    },
  };

  return configs[role];
}

export default function MarketplacePage({
  role,
  onCreateListing,
  createLabel = "Create listing",
}) {
  const config = getRoleConfig(role);

  const [filters, setFilters] =
    useState(INITIAL_FILTERS);

  const [listings, setListings] =
    useState([]);

  const [myListings, setMyListings] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [matches, setMatches] =
    useState(null);

  const [matchesLoading, setMatchesLoading] =
    useState(false);

  const [matchesError, setMatchesError] =
    useState("");

  const [dealData, setDealData] =
    useState(null);

  const [dealLoading, setDealLoading] =
    useState(false);

  const [dealError, setDealError] =
    useState("");

  const loadMarketplace =
    useCallback(
      async ({ silent = false } = {}) => {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        try {
          const [
            marketplaceResult,
            myListingsResult,
          ] = await Promise.all([
            getMarketplaceListings({
              page: 1,
              limit: 30,
              ...filters,
            }),

            getMyMarketplaceListings({
              page: 1,
              limit: 50,
            }),
          ]);

          setListings(
            marketplaceResult?.items || [],
          );

          setMyListings(
            myListingsResult?.items || [],
          );
        } catch (requestError) {
          setError(
            requestError?.message ||
              "Unable to load marketplace data.",
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [filters],
    );

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const myListingIds = new Set(
    myListings.map((item) =>
      String(item._id),
    ),
  );

  const handleViewMatches =
    async (listing) => {
      setMatchesLoading(true);
      setMatchesError("");
      setMatches(null);

      try {
        const result =
          await getListingMatches(
            listing._id,
          );

        setMatches(result);
      } catch (requestError) {
        setMatchesError(
          requestError?.message ||
            "Unable to load matches.",
        );
      } finally {
        setMatchesLoading(false);
      }
    };

  const handleCreateDeal =
    async (payload) => {
      setDealLoading(true);
      setDealError("");

      try {
        await createMarketplaceDeal(
          payload,
        );

        setDealData(null);

        await loadMarketplace({
          silent: true,
        });
      } catch (requestError) {
        setDealError(
          requestError?.message ||
            "Unable to create the deal.",
        );
      } finally {
        setDealLoading(false);
      }
    };

  return (
    <WorkspaceLayout role={role}>
      <div className="space-y-6">
        <PageHeader
          eyebrow={config.eyebrow}
          title={config.title}
          description={config.description}
          action={
            onCreateListing ? (
              <button
                type="button"
                onClick={onCreateListing}
                className={[
                  "inline-flex h-10 items-center gap-2 rounded-xl px-4",
                  "text-xs font-bold text-white shadow-sm transition",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  config.button,
                ].join(" ")}
              >
                <Plus className="h-4 w-4" />

                {createLabel}
              </button>
            ) : null
          }
        />

        <MarketplaceFilters
          role={role}
          filters={filters}
          onChange={setFilters}
          onReset={() =>
            setFilters(INITIAL_FILTERS)
          }
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

            <div className="min-w-0">
              <p className="text-sm font-bold text-red-800">
                Unable to load marketplace
              </p>

              <p className="mt-1 text-xs leading-5 text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  loadMarketplace()
                }
                className="mt-3 text-xs font-bold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        <SectionCard
          title="Marketplace opportunities"
          description="Active and partially matched listings currently available in ReLeaf."
          action={
            <button
              type="button"
              onClick={() =>
                loadMarketplace({
                  silent: true,
                })
              }
              disabled={refreshing}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={[
                  "h-4 w-4",
                  refreshing
                    ? "animate-spin"
                    : "",
                ].join(" ")}
              />

              Refresh
            </button>
          }
        >
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({
                length: 6,
              }).map((_, index) => (
                <div
                  key={index}
                  className="h-70 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <MarketplaceEmptyState
              onReset={() =>
                setFilters(
                  INITIAL_FILTERS,
                )
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {listings.map((listing) => (
                <MarketplaceListingCard
                  key={listing._id}
                  listing={listing}
                  role={role}
                  isOwnListing={myListingIds.has(
                    String(listing._id),
                  )}
                  onViewMatches={
                    handleViewMatches
                  }
                />
              ))}
            </div>
          )}
        </SectionCard>

        {matchesLoading && (
          <SectionCard
            title="Finding compatible matches"
            description="The ReLeaf matching engine is checking compatible marketplace listings."
          >
            <div className="flex items-center justify-center py-12">
              <Loader2
                className={[
                  "h-6 w-6 animate-spin",
                  config.accent,
                ].join(" ")}
              />
            </div>
          </SectionCard>
        )}

        {matchesError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-800">
              Unable to load matches
            </p>

            <p className="mt-1 text-xs text-red-700">
              {matchesError}
            </p>
          </div>
        )}

        {matches && (
          <MarketplaceMatches
            data={matches}
            role={role}
            onClose={() =>
              setMatches(null)
            }
            onCreateDeal={(data) => {
              setDealError("");
              setDealData(data);
            }}
          />
        )}

        <SectionCard
          title="Your marketplace activity"
          description="Listings owned by your organization."
        >
          {myListings.length === 0 ? (
            <MarketplaceEmptyState
              title="You have not created a marketplace listing yet"
              description="Your marketplace listings will appear here after they are created."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {myListings.map(
                (listing) => (
                  <MarketplaceListingCard
                    key={listing._id}
                    listing={listing}
                    role={role}
                    isOwnListing
                    onViewMatches={
                      handleViewMatches
                    }
                  />
                ),
              )}
            </div>
          )}
        </SectionCard>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <div
              className={[
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                role === "buyer"
                  ? "bg-violet-50 text-violet-600"
                  : role === "recycler"
                    ? "bg-sky-50 text-sky-600"
                    : "bg-emerald-50 text-emerald-600",
              ].join(" ")}
            >
              <Store className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Verified marketplace workflow
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Marketplace listings are matched by
                ReLeaf compatibility rules. Deal
                creation and acceptance remain
                server-authoritative.
              </p>
            </div>
          </div>
        </section>
      </div>

      <MarketplaceDealModal
        dealData={dealData}
        loading={dealLoading}
        error={dealError}
        onClose={() => {
          if (!dealLoading) {
            setDealData(null);
            setDealError("");
          }
        }}
        onSubmit={handleCreateDeal}
      />
    </WorkspaceLayout>
  );
}