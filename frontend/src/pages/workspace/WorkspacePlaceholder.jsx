// src/pages/dashboard/WorkspacePlaceholder.jsx

import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Code2,
  Database,
  Layers3,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

const ROLE_THEME = {
  industry: {
    accent: "emerald",
    soft: "bg-emerald-50",
    border: "border-emerald-100",
    text: "text-emerald-700",
    icon: "text-emerald-600",
    gradient: "from-emerald-500 via-emerald-400 to-teal-400",
  },

  recycler: {
    accent: "sky",
    soft: "bg-sky-50",
    border: "border-sky-100",
    text: "text-sky-700",
    icon: "text-sky-600",
    gradient: "from-sky-500 via-cyan-400 to-blue-400",
  },

  buyer: {
    accent: "violet",
    soft: "bg-violet-50",
    border: "border-violet-100",
    text: "text-violet-700",
    icon: "text-violet-600",
    gradient: "from-violet-500 via-purple-400 to-fuchsia-400",
  },

  admin: {
    accent: "slate",
    soft: "bg-slate-100",
    border: "border-slate-200",
    text: "text-slate-700",
    icon: "text-slate-700",
    gradient: "from-slate-700 via-slate-600 to-slate-500",
  },
};

const MODULE_POINTS = [
  {
    icon: Layers3,
    title: "Module structure",
    description: "The workspace route and UI foundation are ready.",
  },
  {
    icon: Database,
    title: "Backend integration",
    description: "Live operational data will appear once the API is connected.",
  },
  {
    icon: Code2,
    title: "Production-ready",
    description: "The page avoids displaying fabricated business metrics.",
  },
];

export default function WorkspacePlaceholder({ role, title, description }) {
  const navigate = useNavigate();
  const theme = ROLE_THEME[role] || ROLE_THEME.industry;

  return (
    <WorkspaceLayout role={role}>
      <div className="space-y-6">
        <PageHeader
          eyebrow={`${role} module`}
          title={title}
          description={description}
          action={
            <span
              className={[
                "hidden items-center gap-2 rounded-full border px-3 py-1.5",
                "text-xs font-semibold sm:inline-flex",
                theme.soft,
                theme.border,
                theme.text,
              ].join(" ")}
            >
              <span
                className={[
                  "h-1.5 w-1.5 rounded-full",
                  theme.icon,
                  "bg-current",
                ].join(" ")}
              />
              Module ready
            </span>
          }
        />

        <SectionCard
          title={title}
          description="This workspace is prepared for the corresponding ReLeaf backend module."
        >
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div
              className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${theme.gradient}`}
            />

            <div className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
              <div
                className={[
                  "flex h-16 w-16 items-center justify-center rounded-2xl",
                  theme.soft,
                  theme.icon,
                ].join(" ")}
              >
                <Boxes
                  className="h-7 w-7"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </div>

              <div
                className={[
                  "mt-5 inline-flex items-center gap-2 rounded-full",
                  "border px-3 py-1.5 text-xs font-semibold",
                  theme.soft,
                  theme.border,
                  theme.text,
                ].join(" ")}
              >
                <CheckCircle2
                  className="h-3.5 w-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                UI route ready
              </div>

              <h2 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                Ready for live data
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
                This module is intentionally functional without showing
                placeholder business numbers or fabricated operational activity.
                Live content will appear when its backend API is connected.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-2">
                <span className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                  Frontend ready
                </span>

                <span className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                  API integration pending
                </span>

                <span className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                  No fake data
                </span>
              </div>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-4 md:grid-cols-3">
          {MODULE_POINTS.map(
            ({
              icon: Icon,
              title: itemTitle,
              description: itemDescription,
            }) => (
              <div
                key={itemTitle}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                <div
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-xl",
                    theme.soft,
                    theme.icon,
                  ].join(" ")}
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-sm font-bold text-slate-900">
                  {itemTitle}
                </h3>

                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  {itemDescription}
                </p>
              </div>
            ),
          )}
        </div>

        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <ArrowLeft
              className="h-4 w-4"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            Back
          </button>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
