// src/components/score/ScoreMetricCard.jsx
export default function ScoreMetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "emerald",
}) {
  const toneClasses = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",

    blue: "bg-blue-50 text-blue-600 ring-blue-100",

    violet: "bg-violet-50 text-violet-600 ring-violet-100",

    amber: "bg-amber-50 text-amber-600 ring-amber-100",

    slate: "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <article className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {label}
          </p>

          <p className="mt-3 wrap-break-word text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {value ?? "—"}
          </p>
        </div>

        {Icon ? (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${toneClasses[tone] || toneClasses.emerald}`}
          >
            <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          </div>
        ) : null}
      </div>

      {description ? (
        <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p>
      ) : null}
    </article>
  );
}
