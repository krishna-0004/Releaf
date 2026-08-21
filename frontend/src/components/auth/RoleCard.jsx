const ROLE_META = Object.freeze({
  industry: {
    title: "Industry",
    description:
      "Register as an industry producer and manage eligible recovered products.",
  },

  recycler: {
    title: "Recycler",
    description:
      "Register as a recycler and manage recovery and processing activities.",
  },

  buyer: {
    title: "Buyer",
    description:
      "Register as a buyer and access eligible ReLeaf marketplace products.",
  },
});

export default function RoleCard({
  role,
  selected,
  onSelect,
  disabled = false,
}) {
  const meta = ROLE_META[role];

  if (!meta) {
    return null;
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(role)}
      aria-pressed={selected}
      className={[
        "w-full rounded-2xl border p-5 text-left transition",
        "focus:outline-none focus-visible:ring-2",
        "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer",
        selected
          ? "border-emerald-600 bg-emerald-50 shadow-sm"
          : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50",
      ].join(" ")}
    >
      <div className="flex items-start gap-4">
        <div
          aria-hidden="true"
          className={[
            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            selected
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-600",
          ].join(" ")}
        >
          <span className="text-sm font-bold">
            {meta.title.charAt(0)}
          </span>
        </div>

        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900">
            {meta.title}
          </h2>

          <p className="mt-1 text-sm leading-5 text-slate-600">
            {meta.description}
          </p>
        </div>
      </div>
    </button>
  );
}