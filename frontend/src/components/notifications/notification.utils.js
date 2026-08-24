// src/components/notifications/notification.utils.js

import {
  Bell,
  BadgeCheck,
  FileCheck2,
  FileX2,
  Handshake,
  Landmark,
  Leaf,
  Megaphone,
  PackageSearch,
  TriangleAlert,
  CircleCheck,
  CircleX,
} from "lucide-react";

export const NOTIFICATION_EVENT_ICONS = {
  account_approved: BadgeCheck,
  account_rejected: CircleX,
  account_suspended: TriangleAlert,
  account_reactivated: BadgeCheck,
  account_resubmitted: Bell,

  compliance_warning: TriangleAlert,
  compliance_status_updated: BadgeCheck,

  deal_matched: Handshake,
  deal_accepted: Handshake,
  deal_processing_started: PackageSearch,
  deal_dispatched: PackageSearch,
  deal_delivered: PackageSearch,
  deal_completed: CircleCheck,
  deal_cancelled: CircleX,
  deal_failed: TriangleAlert,

  credit_issued: BadgeCheck,
  credit_adjusted: BadgeCheck,
  credit_retired: BadgeCheck,

  restoration_claim_submitted: Leaf,
  restoration_claim_under_review: Leaf,
  restoration_claim_needs_changes: TriangleAlert,
  restoration_claim_approved: BadgeCheck,
  restoration_claim_rejected: CircleX,
  restoration_claim_cancelled: CircleX,
  restoration_site_claimed: Leaf,
  restoration_site_restored: Leaf,

  subsidy_created: Landmark,
  subsidy_updated: Landmark,
  subsidy_deactivated: Landmark,

  listing_matched: PackageSearch,
  listing_partially_matched: PackageSearch,
  listing_closed: CircleX,

  document_verification_required: FileCheck2,
  document_approved: FileCheck2,
  document_rejected: FileX2,

  system_announcement: Megaphone,
  system_alert: TriangleAlert,
};

export function getNotificationIcon(event) {
  return (
    NOTIFICATION_EVENT_ICONS[event] ||
    Bell
  );
}

export function getPriorityClasses(priority) {
  switch (priority) {
    case "critical":
      return {
        icon:
          "bg-red-50 text-red-600",
        dot: "bg-red-500",
        border:
          "border-red-100",
      };

    case "high":
      return {
        icon:
          "bg-amber-50 text-amber-600",
        dot: "bg-amber-500",
        border:
          "border-amber-100",
      };

    case "low":
      return {
        icon:
          "bg-slate-50 text-slate-500",
        dot: "bg-slate-400",
        border:
          "border-slate-100",
      };

    case "normal":
    default:
      return {
        icon:
          "bg-emerald-50 text-emerald-600",
        dot: "bg-emerald-500",
        border:
          "border-slate-100",
      };
  }
}

export function formatNotificationTime(
  value,
) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff =
    Date.now() - date.getTime();

  const seconds =
    Math.floor(diff / 1000);

  if (seconds < 60) {
    return "Just now";
  }

  const minutes =
    Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours =
    Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days =
    Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return date.toLocaleDateString(
    undefined,
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    },
  );
}
