export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <header className="relative">
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <div className="mb-2 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />

              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                {eyebrow}
              </p>
            </div>
          )}

          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {title}
          </h1>

          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {description}
            </p>
          )}
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  valueClassName = "",
}) {
  const displayValue =
    value === undefined || value === null || value === "" ? "—" : value;

  return (
    <section
      className={[
        "group rounded-2xl border border-slate-200 bg-white p-5",
        "shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
        "transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-slate-300",
        "hover:shadow-md",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {label}
          </p>

          <p
            className={[
              "mt-2 text-2xl font-bold tracking-tight text-slate-950",
              valueClassName,
            ].join(" ")}
          >
            {displayValue}
          </p>
        </div>

        <div
          className={[
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            "bg-emerald-50 text-sm font-bold text-emerald-700",
            "transition-transform duration-200",
            "group-hover:scale-105",
          ].join(" ")}
        >
          {icon}
        </div>
      </div>

      {hint && (
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {hint}
        </p>
      )}
    </section>
  );
}

export function SectionCard({
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section
      className={[
        "overflow-hidden rounded-2xl border border-slate-200 bg-white",
        "shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
        "transition-shadow duration-200",
        "hover:shadow-sm",
        className,
      ].join(" ")}
    >
      <div className="border-b border-slate-100 bg-slate-50/40 px-5 py-4 sm:px-6">
        <h2 className="text-sm font-bold text-slate-900">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {children}
      </div>
    </section>
  );
}

export function StatusPill({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />

      {children}
    </span>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-5 py-10 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7"
          />

          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 13h4l2 3h4l2-3h4"
          />

          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 20h8"
          />
        </svg>
      </div>

      <p className="mt-4 text-sm font-semibold text-slate-800">
        {title}
      </p>

      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 10 3 3 7-7"
      />
    </svg>
  );
}

export function VerificationCard({ role }) {
  const document =
    role === "buyer"
      ? "GST Certificate"
      : "Consent to Operate (CTO)";

  return (
    <SectionCard
      title="Compliance & registration"
      description="Your account is active because an administrator approved your registration."
    >
      <div
        className={[
          "relative overflow-hidden rounded-2xl border",
          "border-emerald-200 bg-emerald-50/60 p-4 sm:p-5",
        ].join(" ")}
      >
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-100/70 blur-2xl"
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <CheckIcon />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-900">
                  Registration approved
                </p>

                <StatusPill>Active</StatusPill>
              </div>

              <p className="mt-1 text-xs leading-5 text-slate-600">
                Required {document} was reviewed during onboarding.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
        >
          <circle cx="12" cy="12" r="9" />

          <path strokeLinecap="round" d="M12 10v5" />

          <path
            strokeLinecap="round"
            d="M12 7.5h.01"
          />
        </svg>

        <p className="text-xs leading-5 text-slate-500">
          Operational and marketplace data will appear here as the
          corresponding ReLeaf modules are connected.
        </p>
      </div>
    </SectionCard>
  );
}