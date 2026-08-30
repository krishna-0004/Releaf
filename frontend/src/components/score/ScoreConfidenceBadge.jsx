// src/components/score/ScoreConfidenceBadge.jsx

import { CheckCircle2, CircleAlert, Info } from "lucide-react";

const CONFIG = {
  standard_method: {
    label: "Standard method",
    icon: CheckCircle2,
    className: "border-emerald-100 bg-emerald-50 text-emerald-700",
  },

  verified_indian_data: {
    label: "Verified Indian data",
    icon: CheckCircle2,
    className: "border-blue-100 bg-blue-50 text-blue-700",
  },

  verified_pattern: {
    label: "Verified pattern",
    icon: CheckCircle2,
    className: "border-blue-100 bg-blue-50 text-blue-700",
  },

  direct_mapping: {
    label: "Direct mapping",
    icon: CheckCircle2,
    className: "border-emerald-100 bg-emerald-50 text-emerald-700",
  },

  illustrative_modelling: {
    label: "Illustrative modelling",
    icon: Info,
    className: "border-amber-100 bg-amber-50 text-amber-700",
  },

  unknown: {
    label: "Confidence unavailable",
    icon: CircleAlert,
    className: "border-slate-200 bg-slate-50 text-slate-600",
  },
};

function normalizeConfidence(value) {
  if (!value) {
    return "unknown";
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase().replace(/\s+/g, "_");

    if (CONFIG[normalized]) {
      return normalized;
    }

    if (normalized.includes("standard")) {
      return "standard_method";
    }

    if (normalized.includes("verified") && normalized.includes("indian")) {
      return "verified_indian_data";
    }

    if (normalized.includes("verified") && normalized.includes("pattern")) {
      return "verified_pattern";
    }

    if (normalized.includes("direct")) {
      return "direct_mapping";
    }

    if (normalized.includes("illustrative") || normalized.includes("model")) {
      return "illustrative_modelling";
    }

    return "unknown";
  }

  return "unknown";
}

export default function ScoreConfidenceBadge({
  confidence,
  label,
  compact = false,
}) {
  const normalized = normalizeConfidence(confidence);

  const config = CONFIG[normalized] || CONFIG.unknown;

  const Icon = config.icon;

  return (
    <span
      title={label || config.label}
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold ${
        compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]"
      } ${config.className}`}
    >
      <Icon
        className={compact ? "h-3 w-3" : "h-3.5 w-3.5"}
        strokeWidth={2}
        aria-hidden="true"
      />

      <span>{label || config.label}</span>
    </span>
  );
}
