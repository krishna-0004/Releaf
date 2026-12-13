import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Heart,
  MapPin,
  Package,
  PackageCheck,
  Search,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingUp,
  Truck,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
  StatusPill,
  VerificationCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import { useAuth } from "../../context/AuthContext.jsx";

/* =========================================================
   CURRENT BUYER DATA

   Frontend-only dashboard data based on the marketplace
   listings currently provided.

   Replace this array with API data when the buyer dashboard
   API is connected.
========================================================= */

const DEMAND_LISTINGS = [
  {
    listingId: "LST-CCF767ED2DF9",
    productType: "ammonium_sulphate",
    requirementType: "one_time",

    originalQuantityTonnes: 9,
    requiredQuantityKgPerDay: 1285.714286,
    requirementPeriodDays: 7,

    minimumPurityPercent: 85,

    targetPriceMinPerKg: 2,
    targetPriceMaxPerKg: 4,

    deliveryLocation: {
      city: "Hatkanangale",
      district: "Kolhapur",
      state: "Maharashtra",
      pincode: "416122",
    },
  },

  {
    listingId: "LST-5CD1EC8E755F",
    productType: "ammonium_sulphate",
    requirementType: "one_time",

    originalQuantityTonnes: 3,
    requiredQuantityKgPerDay: 375,
    requirementPeriodDays: 8,

    minimumPurityPercent: 52,

    targetPriceMinPerKg: 2,
    targetPriceMaxPerKg: 5,

    deliveryLocation: {
      city: "Hatkanangale",
      district: "Kolhapur",
      state: "Maharashtra",
      pincode: "416122",
    },
  },
];

/* =========================================================
   HELPERS
========================================================= */

function getCompanyName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    user?.name ||
    "Your organization"
  );
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function formatProductName(value) {
  if (!value) return "—";

  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/* =========================================================
   DASHBOARD
========================================================= */

export default function BuyerDashboard() {
  const { user } = useAuth();

  const company = getCompanyName(user);

  /* =========================================================
     REAL METRICS DERIVED FROM PROVIDED DATA
  ========================================================= */

  const activeRequests = DEMAND_LISTINGS.length;

  const totalRequestedTonnes = DEMAND_LISTINGS.reduce(
    (total, listing) => total + listing.originalQuantityTonnes,
    0
  );

  const totalDailyRequirement = DEMAND_LISTINGS.reduce(
    (total, listing) => total + listing.requiredQuantityKgPerDay,
    0
  );

  const activeProductTypes = new Set(
    DEMAND_LISTINGS.map((listing) => listing.productType)
  ).size;

  const profileProductPreferences =
    user?.buyerProfile?.productsWanted?.length || 0;

  const minimumPrice = Math.min(
    ...DEMAND_LISTINGS.map((listing) => listing.targetPriceMinPerKg)
  );

  const maximumPrice = Math.max(
    ...DEMAND_LISTINGS.map((listing) => listing.targetPriceMaxPerKg)
  );

  const highestPurityRequirement = Math.max(
    ...DEMAND_LISTINGS.map((listing) => listing.minimumPurityPercent)
  );

  const primaryLocation = DEMAND_LISTINGS[0]?.deliveryLocation;

  return (
    <WorkspaceLayout role="buyer">
      <div className="space-y-6">
        {/* =====================================================
            HEADER
        ===================================================== */}

        <PageHeader
          role="buyer"
          eyebrow="Buyer workspace"
          title={`Welcome back, ${company}`}
          description="Manage your material requirements, monitor active procurement demand, and discover recovered products that match your purchasing needs."
          action={
            <div className="hidden items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
              Procurement workspace active
            </div>
          }
        />

        {/* =====================================================
            PROCUREMENT HERO
        ===================================================== */}

        <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-violet-700 via-violet-600 to-indigo-700 p-6 text-white shadow-lg sm:p-8">
          {/* Decorative layers */}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl"
          />

          <div className="relative grid gap-8 xl:grid-cols-[1.25fr_0.75fr]">
            {/* Main procurement summary */}

            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-violet-100">
                <ShoppingBag className="h-3.5 w-3.5" />
                Active procurement demand
              </div>

              <p className="mt-6 text-sm font-semibold text-violet-100">
                Total material currently requested
              </p>

              <div className="mt-2 flex flex-wrap items-end gap-3">
                <p className="text-5xl font-bold tracking-tight sm:text-6xl">
                  {formatNumber(totalRequestedTonnes)}
                </p>

                <p className="pb-2 text-xl font-semibold text-violet-100">
                  tonnes
                </p>
              </div>

              <p className="mt-3 max-w-xl text-sm leading-6 text-violet-100">
                Across {activeRequests} active procurement{" "}
                {activeRequests === 1 ? "request" : "requests"} for recovered
                materials.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <HeroMetric
                  label="Active requests"
                  value={activeRequests}
                />

                <HeroMetric
                  label="Daily requirement"
                  value={`${formatNumber(
                    Math.round(totalDailyRequirement)
                  )} kg`}
                />

                <HeroMetric
                  label="Target price"
                  value={`₹${minimumPrice}–₹${maximumPrice}/kg`}
                />
              </div>
            </div>

            {/* Procurement insight */}

            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white">
                  <Target className="h-5 w-5" strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-sm font-bold text-white">
                    Procurement overview
                  </p>

                  <p className="mt-1 text-xs leading-5 text-violet-100">
                    Based on your currently active material requirements.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <HeroInsight
                  label="Active material"
                  value={
                    activeProductTypes === 1
                      ? formatProductName(DEMAND_LISTINGS[0]?.productType)
                      : `${activeProductTypes} material types`
                  }
                />

                <HeroInsight
                  label="Highest quality requirement"
                  value={`${highestPurityRequirement}% minimum purity`}
                />

                <HeroInsight
                  label="Delivery region"
                  value={
                    primaryLocation
                      ? `${primaryLocation.city}, ${primaryLocation.state}`
                      : "—"
                  }
                />
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            QUICK METRICS
        ===================================================== */}

        <section
          aria-label="Buyer procurement metrics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            role="buyer"
            label="Active requests"
            value={activeRequests}
            hint="Material requirements currently open."
            icon={<Search className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="buyer"
            label="Total requested"
            value={`${formatNumber(totalRequestedTonnes)} t`}
            hint="Combined quantity across active requests."
            icon={<PackageCheck className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="buyer"
            label="Daily requirement"
            value={`${formatNumber(
              Math.round(totalDailyRequirement)
            )} kg`}
            hint="Average material requirement across active requests."
            icon={<TrendingUp className="h-5 w-5" strokeWidth={1.8} />}
          />

          <MetricCard
            role="buyer"
            label="Products wanted"
            value={profileProductPreferences}
            hint="Material categories configured in your buyer profile."
            icon={<Package className="h-5 w-5" strokeWidth={1.8} />}
          />
        </section>

        {/* =====================================================
            ACTIVE PROCUREMENT REQUESTS
        ===================================================== */}

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <SectionCard
            title="Active procurement requests"
            description="Your currently published requirements in the ReLeaf marketplace."
          >
            <div className="space-y-4">
              {DEMAND_LISTINGS.map((listing) => (
                <DemandCard key={listing.listingId} listing={listing} />
              ))}
            </div>

            <a
              href="/buyer/marketplace"
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-xs font-bold text-violet-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
            >
              Manage procurement requests
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </a>
          </SectionCard>

          <VerificationCard role="buyer" />
        </div>

        {/* =====================================================
            MARKETPLACE OVERVIEW
        ===================================================== */}

        <SectionCard
          title="Marketplace overview"
          description="Discover recovered products that can potentially match your active procurement requirements."
          className="overflow-hidden"
        >
          <div className="rounded-2xl border border-violet-100 bg-linear-to-r from-violet-50 via-white to-white p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Ready to explore matching products
                  </p>

                  <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                    Your current procurement profile includes{" "}
                    {profileProductPreferences || "configured"} material
                    categories. Marketplace results can be compared against
                    your active quantity, quality and pricing requirements.
                  </p>
                </div>
              </div>

              <a
                href="/buyer/marketplace"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
              >
                Explore marketplace
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </a>
            </div>
          </div>

          <div className="mt-4">
            <EmptyState
              title="No buyer-specific marketplace matches yet"
              description="Matching opportunities will appear here when the marketplace matching API is connected. Your active procurement requirements are already shown above."
            />
          </div>
        </SectionCard>

        {/* =====================================================
            PROCUREMENT INSIGHTS + ORGANIZATION
        ===================================================== */}

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <SectionCard
            title="Procurement profile"
            description="A summary of the purchasing requirements currently configured for your organization."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info
                label="Organization"
                value={company}
              />

              <Info
                label="Active requests"
                value={`${activeRequests} active`}
              />

              <Info
                label="Target price range"
                value={`₹${minimumPrice}–₹${maximumPrice} per kg`}
              />

              <Info
                label="Primary delivery location"
                value={
                  primaryLocation
                    ? `${primaryLocation.city}, ${primaryLocation.state}`
                    : "—"
                }
              />

              <Info
                label="Preferred product categories"
                value={profileProductPreferences}
              />

              <Info
                label="Profile status"
                value={
                  user?.profileCompleted ? "Completed" : "Pending"
                }
              />
            </dl>
          </SectionCard>

          <SectionCard
            title="Organization snapshot"
            description="Core information from your approved ReLeaf account."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info
                label="Account status"
                value={
                  <StatusPill role="buyer">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </StatusPill>
                }
              />

              <Info
                label="Role"
                value="Buyer"
              />

              <Info
                label="Contact person"
                value={user?.contact?.personName || "—"}
              />

              <Info
                label="Email"
                value={user?.contact?.email || user?.email || "—"}
              />

              <Info
                label="Location"
                value={
                  user?.address?.city
                    ? `${user.address.city}, ${user.address.state}`
                    : "—"
                }
              />

              <Info
                label="Registration"
                value="Approved"
              />
            </dl>
          </SectionCard>
        </div>

        {/* =====================================================
            BUYER CAPABILITIES
        ===================================================== */}

        <SectionCard
          title="What you can manage"
          description="Core capabilities available in your buyer workspace."
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CapabilityCard
              icon={Search}
              title="Discover products"
              description="Explore recovered materials available in the marketplace."
            />

            <CapabilityCard
              icon={ShoppingBag}
              title="Procurement requests"
              description="Publish and manage your material requirements."
            />

            <CapabilityCard
              icon={Truck}
              title="Purchasing activity"
              description="Track supplier activity, deals and future order fulfillment."
            />

            <CapabilityCard
              icon={FileText}
              title="Organization profile"
              description="Maintain company information and registration documents."
            />
          </div>
        </SectionCard>

        {/* =====================================================
            BOTTOM CTA
        ===================================================== */}

        <section className="overflow-hidden rounded-2xl border border-violet-100 bg-linear-to-r from-violet-50 via-white to-white">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Sparkles className="h-5 w-5" strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-900">
                  Your procurement workspace is ready
                </p>

                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                  You currently have {activeRequests} active procurement{" "}
                  {activeRequests === 1 ? "request" : "requests"} covering{" "}
                  {formatNumber(totalRequestedTonnes)} tonnes of material.
                  Explore the marketplace to find suitable recovered products.
                </p>
              </div>
            </div>

            <a
              href="/buyer/marketplace"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-xs font-bold text-violet-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
            >
              View marketplace
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </a>
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}

/* =========================================================
   COMPONENTS
========================================================= */

function HeroMetric({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-violet-100">
        {label}
      </p>

      <p className="mt-2 text-xl font-bold tracking-tight text-white">
        {value}
      </p>
    </div>
  );
}

function HeroInsight({ label, value }) {
  return (
    <div className="border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-violet-200">
        {label}
      </p>

      <p className="mt-1.5 text-sm font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

function DemandCard({ listing }) {
  const location = listing.deliveryLocation;

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-violet-200 hover:shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-700">
              Active request
            </span>

            <span className="text-[10px] font-semibold text-slate-400">
              {listing.listingId}
            </span>
          </div>

          <h3 className="mt-3 text-base font-bold text-slate-900">
            {formatProductName(listing.productType)}
          </h3>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-violet-500" />

            <span>
              {location.city}, {location.state}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-violet-50 px-4 py-3 text-left sm:text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-violet-500">
            Total requirement
          </p>

          <p className="mt-1 text-lg font-bold text-violet-700">
            {formatNumber(listing.originalQuantityTonnes)} tonnes
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
        <DemandDetail
          label="Daily requirement"
          value={`${formatNumber(
            Math.round(listing.requiredQuantityKgPerDay)
          )} kg/day`}
        />

        <DemandDetail
          label="Minimum purity"
          value={`${listing.minimumPurityPercent}%`}
        />

        <DemandDetail
          label="Target price"
          value={`₹${listing.targetPriceMinPerKg}–₹${listing.targetPriceMaxPerKg}/kg`}
        />
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
        <p className="text-xs text-slate-500">
          Requirement period
        </p>

        <p className="text-xs font-bold text-slate-800">
          {listing.requirementPeriodDays} days ·{" "}
          {listing.requirementType === "one_time"
            ? "One-time requirement"
            : listing.requirementType}
        </p>
      </div>
    </div>
  );
}

function DemandDetail({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>

      <p className="mt-1.5 text-sm font-bold text-slate-800">
        {value}
      </p>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-slate-200 hover:bg-white">
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </dt>

      <dd className="mt-2 text-sm font-semibold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

function CapabilityCard({ icon: Icon, title, description }) {
  return (
    <div className="group rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-100 hover:bg-white hover:shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-transform duration-200 group-hover:scale-105">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-1.5 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}