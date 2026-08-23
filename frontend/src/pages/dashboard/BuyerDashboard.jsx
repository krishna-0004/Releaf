// src/pages/buyer/BuyerDashboard.jsx

import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Heart,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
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

export default function BuyerDashboard() {
  const { user } = useAuth();

  const company =
    user?.companyName ||
    user?.company?.name ||
    user?.name ||
    "your organization";

  return (
    <WorkspaceLayout role="buyer">
      <PageHeader
        role="buyer"
        eyebrow="Buyer workspace"
        title={`Welcome back, ${company}`}
        description="Discover recovered materials, manage purchasing activity, and keep your organization ready for sustainable procurement."
      />

      {/* Quick metrics */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          role="buyer"
          label="Saved opportunities"
          hint="Marketplace opportunities saved for later review."
          icon={<Heart className="h-5 w-5" strokeWidth={1.8} />}
        />

        <MetricCard
          role="buyer"
          label="Active requests"
          hint="Material requirements currently open."
          icon={<Search className="h-5 w-5" strokeWidth={1.8} />}
        />

        <MetricCard
          role="buyer"
          label="Open orders"
          hint="Purchases currently moving through fulfillment."
          icon={<Package className="h-5 w-5" strokeWidth={1.8} />}
        />

        <MetricCard
          role="buyer"
          label="Completed purchases"
          hint="Successfully completed historical purchases."
          icon={<CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />}
        />
      </div>

      {/* Marketplace overview */}
      <div className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <SectionCard
          title="Marketplace overview"
          description="Discover available recovered materials and purchasing opportunities."
          className="overflow-hidden"
        >
          <div className="rounded-2xl border border-violet-100 bg-linear-to-r from-violet-50/80 via-white to-white p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Marketplace is ready
                  </p>

                  <p className="mt-1 max-w-lg text-xs leading-5 text-slate-500">
                    Explore eligible materials, compare supplier opportunities,
                    and manage your purchasing workflow as marketplace data
                    becomes available.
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
              title="No live marketplace data yet"
              description="This area will populate automatically when the corresponding ReLeaf marketplace API module is connected. No fake business numbers are displayed."
            />
          </div>
        </SectionCard>

        <VerificationCard role="buyer" />
      </div>

      {/* Organization information */}
      <div className="mt-7 grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Organization snapshot"
          description="Core information from your approved ReLeaf account."
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Info label="Organization" value={company} />

            <Info
              label="Account status"
              value={<StatusPill role="buyer">Active</StatusPill>}
            />

            <Info label="Role" value="Buyer" />

            <Info
              label="Profile completed"
              value={user?.profileCompleted ? "Completed" : "Pending"}
            />
          </dl>
        </SectionCard>

        <SectionCard
          title="What you can manage"
          description="Key capabilities available in your buyer workspace."
        >
          <div className="space-y-3">
            <Capability
              icon={Search}
              text="Discover eligible recovered materials through the marketplace."
            />

            <Capability
              icon={ShoppingBag}
              text="Manage material requests and supplier interactions."
            />

            <Capability
              icon={Package}
              text="Track purchases, transactions, and order history."
            />

            <Capability
              icon={FileText}
              text="Maintain your organization profile and registration documents."
            />
          </div>
        </SectionCard>
      </div>

      {/* Getting started */}
      <section className="mt-7 overflow-hidden rounded-2xl border border-violet-100 bg-linear-to-r from-violet-50 via-white to-white">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Sparkles className="h-5 w-5" strokeWidth={1.8} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-900">
                Start exploring ReLeaf
              </p>

              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                Your buyer workspace is ready. Start with the marketplace to
                discover opportunities relevant to your organization.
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
    </WorkspaceLayout>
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

function Capability({ icon: Icon, text }) {
  return (
    <div className="group flex items-start gap-3 rounded-xl border border-transparent p-2 transition hover:border-slate-100 hover:bg-slate-50">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 transition group-hover:bg-violet-100">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
      </span>

      <p className="pt-1 text-sm leading-5 text-slate-600">{text}</p>
    </div>
  );
}
