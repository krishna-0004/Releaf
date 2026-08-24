// src/pages/workspace/WorkspacePlaceholder.jsx

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

export default function WorkspacePlaceholder({ role, title, description }) {
  const isAdmin = role === "admin";

  if (isAdmin) {
    return (
      <AdminWorkspacePlaceholder title={title} description={description} />
    );
  }

  return (
    <WorkspaceLayout role={role}>
      <PageHeader
        eyebrow={`${role} module`}
        title={title}
        description={description}
      />

      <div className="mt-6">
        <SectionCard
          title={title}
          description="The sidebar route is ready for the corresponding backend module."
        >
          <EmptyState
            title="Module ready for integration"
            description="This route is intentionally functional but does not invent operational data before its backend API is connected."
          />
        </SectionCard>
      </div>
    </WorkspaceLayout>
  );
}

function AdminWorkspacePlaceholder({ title, description }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
          Admin workspace
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {description}
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-sm font-bold text-slate-950">{title}</h2>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            This administrative module is ready for its backend integration.
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Module ready for integration
            </p>

            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
              No fake operational data is displayed. Connect the corresponding
              ReLeaf API to populate this module.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
