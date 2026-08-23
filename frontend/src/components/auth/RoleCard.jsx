// src/components/auth/RoleCard.jsx

const ROLE_META = Object.freeze({
  industry: {
    title: "Industry",
    description:
      "Register as an industry producer and manage eligible recovered products.",
    accent: "emerald",
  },
  recycler: {
    title: "Recycler",
    description:
      "Register as a recycler and manage recovery and processing activities.",
    accent: "blue",
  },
  buyer: {
    title: "Buyer",
    description:
      "Register as a buyer and access eligible ReLeaf marketplace products.",
    accent: "violet",
  },
});

const ROLE_STYLES = {
  emerald: {
    selected:
      "border-emerald-500 bg-emerald-50/70 shadow-md shadow-emerald-100/60",
    icon: "bg-emerald-600 text-white",
    radio: "border-emerald-600 bg-emerald-600",
    hover: "hover:border-emerald-300 hover:bg-emerald-50/30",
    label: "text-emerald-700",
  },
  blue: {
    selected: "border-blue-500 bg-blue-50/70 shadow-md shadow-blue-100/60",
    icon: "bg-blue-600 text-white",
    radio: "border-blue-600 bg-blue-600",
    hover: "hover:border-blue-300 hover:bg-blue-50/30",
    label: "text-blue-700",
  },
  violet: {
    selected:
      "border-violet-500 bg-violet-50/70 shadow-md shadow-violet-100/60",
    icon: "bg-violet-600 text-white",
    radio: "border-violet-600 bg-violet-600",
    hover: "hover:border-violet-300 hover:bg-violet-50/30",
    label: "text-violet-700",
  },
};

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      className="h-3 w-3"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 10 3 3 7-7" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 10h12m-5-5 5 5-5 5"
      />
    </svg>
  );
}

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

  const styles = ROLE_STYLES[meta.accent];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(role)}
      aria-pressed={selected}
      className={[
        "group relative w-full overflow-hidden rounded-2xl border p-5 text-left",
        "transition-all duration-200 ease-out",
        "focus:outline-none focus-visible:ring-2",
        "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
        "active:scale-[0.99]",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:-translate-y-0.5",
        selected
          ? styles.selected
          : [
              "border-slate-200 bg-white shadow-sm",
              styles.hover,
              "hover:shadow-md",
            ].join(" "),
      ].join(" ")}
    >
      {/* Selected indicator */}
      <span
        aria-hidden="true"
        className={[
          "absolute right-4 top-4 flex h-6 w-6 items-center justify-center",
          "rounded-full border transition-all duration-200",
          selected
            ? styles.radio + " text-white"
            : "border-slate-300 bg-white text-transparent",
        ].join(" ")}
      >
        <CheckIcon />
      </span>

      <div className="flex items-start gap-4">
        {/* Role icon */}
        <div
          aria-hidden="true"
          className={[
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
            "text-base font-bold shadow-sm",
            "transition-all duration-200",
            selected
              ? styles.icon
              : "bg-slate-100 text-slate-600 group-hover:scale-105",
          ].join(" ")}
        >
          {meta.title.charAt(0)}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 pr-8">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-950">{meta.title}</h2>

            {selected && (
              <span
                className={[
                  "rounded-full bg-white/80 px-2 py-0.5",
                  "text-[10px] font-bold uppercase tracking-wider",
                  styles.label,
                ].join(" ")}
              >
                Selected
              </span>
            )}
          </div>

          <p className="mt-1.5 text-sm leading-5 text-slate-500">
            {meta.description}
          </p>
        </div>
      </div>

      {/* Bottom action hint */}
      <div
        className={[
          "mt-5 flex items-center justify-between border-t pt-3.5",
          selected ? "border-slate-200/70" : "border-slate-100",
        ].join(" ")}
      >
        <span
          className={[
            "text-xs font-semibold transition-colors",
            selected
              ? styles.label
              : "text-slate-400 group-hover:text-slate-600",
          ].join(" ")}
        >
          {selected ? "Ready to continue" : "Select this role"}
        </span>

        <span
          className={[
            "transition-all duration-200",
            selected
              ? styles.label
              : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-slate-500",
          ].join(" ")}
        >
          <ArrowIcon />
        </span>
      </div>
    </button>
  );
}
