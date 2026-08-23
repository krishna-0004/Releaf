// src/components/admin/RegistrationStatusBadge.jsx

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-red-50 text-red-700 ring-red-600/20",
  suspended: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

const STATUS_LABELS = {
  pending: "Pending",
  active: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

export default function RegistrationStatusBadge({ status }) {
  const className =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-500/20";

  const label = STATUS_LABELS[status] || status || "Unknown";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      <span
        aria-hidden="true"
        className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current"
      />
      {label}
    </span>
  );
}
