// src/pages/recycler/RecyclerDashboard.jsx

import {
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Factory,
  FileCheck2,
  Leaf,
  PackageCheck,
  PackageSearch,
  ReceiptText,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  MetricCard,
  PageHeader,
  SectionCard,
  StatusPill,
  VerificationCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const CAPABILITIES = [
  {
    icon: PackageCheck,
    title: "Product listings",
    description: "Publish and manage recovered-material products.",
  },
  {
    icon: PackageSearch,
    title: "Marketplace",
    description: "Find suitable material and buyer opportunities.",
  },
  {
    icon: Sparkles,
    title: "Incentives",
    description: "Discover subsidies and nitrogen-credit opportunities.",
  },
  {
    icon: ReceiptText,
    title: "Transactions",
    description: "Track orders, deals and transaction history.",
  },
];

function getCompanyName(user) {
  return (
    user?.companyName ||
    user?.company?.name ||
    user?.name ||
    "Your organization"
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 transition-colors hover:border-slate-200 hover:bg-slate-50">
      <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </dt>

      <dd className="mt-2 text-sm font-semibold text-slate-800">
        {value || "—"}
      </dd>
    </div>
  );
}

function ActivityPlaceholder() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-sky-500 via-cyan-400 to-blue-400" />

      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
          <Boxes className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
        </div>

        <h3 className="mt-5 text-sm font-bold text-slate-900">
          Your marketplace activity will appear here
        </h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          Product listings, marketplace matches, orders and processing activity
          will populate this area when the corresponding ReLeaf APIs are
          connected.
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          Waiting for live data
        </div>
      </div>
    </div>
  );
}

function QuickStatus({ icon: Icon, title, description, status = "Ready" }) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-100 hover:bg-sky-50/40">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
        <Icon className="h-4.5 w-4.5" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{title}</p>

        <p className="mt-0.5 truncate text-xs text-slate-500">{description}</p>
      </div>

      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-sky-600">
        {status}
      </span>
    </div>
  );
}

export default function RecyclerDashboard() {
  const { user } = useAuth();
  const company = getCompanyName(user);

  return (
    <WorkspaceLayout role="recycler">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Recycler workspace"
          title={`Welcome back, ${company}`}
          description="Manage recovered products, source materials, discover incentives and track your marketplace activity."
          action={
            <div className="hidden items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              Account active
            </div>
          }
        />

        <section
          aria-label="Recycler overview"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            label="Product listings"
            hint="Products currently published."
            icon={<PackageCheck className="h-5 w-5" />}
          />

          <MetricCard
            label="Marketplace matches"
            hint="Potential material opportunities."
            icon={<PackageSearch className="h-5 w-5" />}
          />

          <MetricCard
            label="Open orders"
            hint="Orders currently requiring action."
            icon={<ClipboardList className="h-5 w-5" />}
          />

          <MetricCard
            label="Processing capacity"
            hint="Capacity available for new material."
            icon={<Factory className="h-5 w-5" />}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <SectionCard
            title="Products & marketplace overview"
            description="A live view of your product and marketplace activity."
          >
            <ActivityPlaceholder />
          </SectionCard>

          <VerificationCard role="recycler" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <SectionCard
            title="Organization snapshot"
            description="Core information from your approved ReLeaf account."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info label="Organization" value={company} />

              <Info
                label="Account status"
                value={
                  <StatusPill>
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </StatusPill>
                }
              />

              <Info label="Role" value="Recycler" />

              <Info
                label="Profile completed"
                value={user?.profileCompleted ? "Completed" : "Pending"}
              />
            </dl>
          </SectionCard>

          <SectionCard
            title="Workspace readiness"
            description="Key areas available in your Recycler workspace."
          >
            <div className="space-y-2.5">
              <QuickStatus
                icon={PackageCheck}
                title="Product management"
                description="Product listings"
              />

              <QuickStatus
                icon={PackageSearch}
                title="Marketplace"
                description="Material opportunities"
              />

              <QuickStatus
                icon={TrendingUp}
                title="Order management"
                description="Transactions and orders"
              />
            </div>
          </SectionCard>
        </div>

        <SectionCard
          title="What you can manage"
          description="Core capabilities available to your Recycler role."
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {CAPABILITIES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-100 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100 transition-transform duration-200 group-hover:scale-105">
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </div>

                  <ArrowUpRight
                    className="h-4 w-4 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-600"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-sm font-bold text-slate-900">
                  {title}
                </h3>

                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}
