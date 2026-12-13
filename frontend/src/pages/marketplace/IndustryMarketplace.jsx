import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Eye,
  Factory,
  FlaskConical,
  Leaf,
  LoaderCircle,
  PackagePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import {
  cancelIndustryDeal,
  createIndustryDealRequest,
  createIndustryListing,
  getIndustryMarketplaceData,
  removeIndustryListing,
} from "../../services/marketplace.service.js";

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCurrency(value) {
  if (typeof value !== "number") {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatProduct(value) {
  if (!value) {
    return "—";
  }

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function MarketplaceMetric({
  icon: Icon,
  label,
  value,
  description,
  accent = "emerald",
}) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",

    sky: "bg-sky-50 text-sky-600 border-sky-100",

    violet: "bg-violet-50 text-violet-600 border-violet-100",

    amber: "bg-amber-50 text-amber-600 border-amber-100",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
        </div>

        <div
          className={[
            "flex h-11 w-11 items-center justify-center rounded-xl border",
            styles[accent],
          ].join(" ")}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    matched: {
      label: "Recycler matched",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: CheckCircle2,
    },

    searching: {
      label: "Finding recycler",
      className: "border-amber-200 bg-amber-50 text-amber-700",
      icon: Search,
    },

    published: {
      label: "Published",
      className: "border-sky-200 bg-sky-50 text-sky-700",
      icon: ShoppingBag,
    },
  };

  const current = config[status] || config.published;

  const Icon = current.icon;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1",
        "text-[10px] font-bold uppercase tracking-wide",
        current.className,
      ].join(" ")}
    >
      <Icon className="h-3.5 w-3.5" />

      {current.label}
    </span>
  );
}

function DealStatus({ status }) {
  const config = {
    pending_recycler: {
      label: "Waiting for recycler",
      className: "border-amber-200 bg-amber-50 text-amber-700",
      icon: Clock3,
    },

    accepted: {
      label: "Deal accepted",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: CheckCircle2,
    },

    declined: {
      label: "Deal declined",
      className: "border-red-200 bg-red-50 text-red-700",
      icon: CircleAlert,
    },

    cancelled: {
      label: "Request cancelled",
      className: "border-slate-200 bg-slate-100 text-slate-600",
      icon: XCircle,
    },
  };

  const current = config[status];

  if (!current) {
    return null;
  }

  const Icon = current.icon;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1",
        "text-[10px] font-bold uppercase tracking-wide",
        current.className,
      ].join(" ")}
    >
      <Icon className="h-3.5 w-3.5" />

      {current.label}
    </span>
  );
}

function MeasurementValue({ label, value, suffix }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3">
      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-slate-900">
        {value}

        {suffix && (
          <span className="ml-1 text-[10px] font-medium text-slate-500">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function FeedbackMessage({ feedback, onClose }) {
  if (!feedback) {
    return null;
  }

  const isSuccess = feedback.type === "success";

  return (
    <div
      className={[
        "flex items-start justify-between gap-4 rounded-2xl border px-4 py-3.5",
        isSuccess
          ? "border-emerald-100 bg-emerald-50 text-emerald-800"
          : "border-red-100 bg-red-50 text-red-700",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        ) : (
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
        )}

        <p className="text-sm font-semibold">{feedback.message}</p>
      </div>

      <button type="button" onClick={onClose} className="shrink-0">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function RecyclerProfileModal({ recycler, onClose }) {
  if (!recycler) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-600">
              Matched recycler
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-950">
              {recycler.companyName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <ProfileValue
              label="Contact person"
              value={recycler.contactPerson}
            />

            <ProfileValue label="Email" value={recycler.email} />

            <ProfileValue label="Phone" value={recycler.phone} />

            <ProfileValue
              label="Processing capacity"
              value={
                recycler.processingCapacity
                  ? `${recycler.processingCapacity.value} ${recycler.processingCapacity.unit.toUpperCase()}`
                  : "—"
              }
            />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700">
              Recovery technologies
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {(recycler.recoveryTechnologies || []).map((technology) => (
                <span
                  key={technology}
                  className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700"
                >
                  {formatProduct(technology)}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-700">Location</p>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {recycler.location || "—"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileValue({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 p-4">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-2 wrap-break-word text-sm font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

function RemoveListingModal({ listing, onClose, onConfirm, loading }) {
  if (!listing) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <h2 className="mt-5 text-lg font-bold text-slate-950">
          Remove marketplace listing?
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          This will remove this measurement from the marketplace. You can
          publish the measurement again later.
        </p>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-bold text-slate-900">
            {listing.listing?.materialName}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Sample {formatDate(listing.measurement?.sampleDate)}
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Keep listing
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Remove listing
          </button>
        </div>
      </div>
    </div>
  );
}

function ListingCard({
  listing,
  recycler,
  onViewRecycler,
  onCreateDeal,
  onCancelDeal,
  onRemove,
  busy,
}) {
  const measurement = listing.measurement;

  const valueRange =
    measurement?.score?.marketValue?.estimatedGrossValuePerDayAfterSubsidy;

  const deal = listing.deal;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="flex flex-col gap-5 p-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={listing.status} />

            <span className="text-xs text-slate-400">
              Sample {formatDate(measurement?.sampleDate)}
            </span>
          </div>

          <h3 className="mt-4 text-base font-bold text-slate-950">
            {listing.listing?.materialName}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {listing.listing?.productPotential} recovery opportunity
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 xl:w-155">
          <MeasurementValue
            label="Nitrogen mass"
            value={measurement?.score?.nitrogenMassKgPerDay ?? "—"}
            suffix="kg/day"
          />

          <MeasurementValue
            label="Ammoniacal N"
            value={measurement?.readings?.ammoniacalN ?? "—"}
            suffix="mg/L"
          />

          <MeasurementValue
            label="Volume"
            value={measurement?.readings?.effluentVolume ?? "—"}
            suffix={measurement?.readings?.effluentVolumeUnit?.toUpperCase()}
          />

          <MeasurementValue
            label="Estimated value"
            value={
              valueRange
                ? `${formatCurrency(valueRange.min)} – ${formatCurrency(
                    valueRange.max,
                  )}`
                : "—"
            }
          />
        </div>
      </div>

      {listing.status === "matched" && recycler && (
        <div className="border-t border-emerald-100 bg-emerald-50/50 p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <Factory className="h-5 w-5" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {recycler.companyName}
                  </p>

                  <BadgeCheck className="h-4 w-4 text-emerald-600" />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Matched through{" "}
                  {formatProduct(listing.match?.compatibility?.technology)}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                    {recycler.contactPerson}
                  </span>

                  {recycler.processingCapacity && (
                    <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                      {recycler.processingCapacity.value}{" "}
                      {recycler.processingCapacity.unit.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onViewRecycler}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <Eye className="h-4 w-4" />
                View profile
              </button>

              {!deal && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCreateDeal(listing.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Leaf className="h-4 w-4" />
                  )}
                  Create deal
                </button>
              )}

              {deal && (
                <>
                  <DealStatus status={deal.status} />

                  {deal.status === "pending_recycler" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onCancelDeal(deal.id)}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
                    >
                      {busy ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      Cancel request
                    </button>
                  )}

                  {(deal.status === "declined" ||
                    deal.status === "cancelled") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onCreateDeal(listing.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Create new deal
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end border-t border-slate-100 px-5 py-3">
        <button
          type="button"
          disabled={busy}
          onClick={onRemove}
          className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
          Remove listing
        </button>
      </div>
    </article>
  );
}

function AvailableMeasurementCard({ measurement, onPublish, publishing }) {
  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md xl:flex-row xl:items-center xl:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-emerald-600" />

          <span className="text-xs font-semibold text-slate-500">
            Verified laboratory measurement
          </span>
        </div>

        <h3 className="mt-3 text-sm font-bold text-slate-950">
          {formatProduct(measurement.sector)} measurement
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Sample {formatDate(measurement.sampleDate)}
        </p>
      </div>

      <button
        type="button"
        disabled={publishing}
        onClick={() => onPublish(measurement.id)}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {publishing ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <PackagePlus className="h-4 w-4" />
        )}
        Publish listing
      </button>
    </article>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-16 text-center">
      <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />

      <h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function IndustryMarketplace() {
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [measurements, setMeasurements] = useState([]);

  const [listings, setListings] = useState([]);

  const [recycler, setRecycler] = useState(null);

  const [activeTab, setActiveTab] = useState("available");

  const [publishing, setPublishing] = useState(false);

  const [actionId, setActionId] = useState(null);

  const [selectedRecycler, setSelectedRecycler] = useState(null);

  const [listingToRemove, setListingToRemove] = useState(null);

  const [feedback, setFeedback] = useState(null);

  const loadMarketplace = async ({ showRefresh = false } = {}) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getIndustryMarketplaceData();

      setMeasurements(data.measurements || []);

      setListings(data.listings || []);

      setRecycler(data.recycler || null);
    } catch (error) {
      setFeedback({
        type: "error",

        message: error?.message || "Unable to load marketplace information.",
      });
    } finally {
      setLoading(false);

      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMarketplace();

    const handleUpdate = () => {
      loadMarketplace({
        showRefresh: true,
      });
    };

    window.addEventListener("releaf-marketplace-updated", handleUpdate);

    return () => {
      window.removeEventListener("releaf-marketplace-updated", handleUpdate);
    };
  }, []);

  const availableMeasurements = useMemo(() => {
    const listedIds = new Set(listings.map((listing) => listing.measurementId));

    return measurements.filter((measurement) => !listedIds.has(measurement.id));
  }, [measurements, listings]);

  const matchedListings = listings.filter(
    (listing) => listing.status === "matched",
  ).length;

  const activeDeals = listings.filter(
    (listing) =>
      listing.deal?.status === "pending_recycler" ||
      listing.deal?.status === "accepted",
  ).length;

  const handlePublish = async (measurementId) => {
    try {
      setPublishing(true);

      await createIndustryListing(measurementId);

      await loadMarketplace();

      setActiveTab("listings");

      setFeedback({
        type: "success",

        message:
          "Measurement published successfully and is ready for recycler matching.",
      });

      window.dispatchEvent(new Event("releaf-marketplace-updated"));
    } catch (error) {
      setFeedback({
        type: "error",

        message: error?.message || "Unable to publish this listing.",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleCreateDeal = async (listingId) => {
    try {
      setActionId(listingId);

      await createIndustryDealRequest(listingId);

      await loadMarketplace();

      setFeedback({
        type: "success",

        message: "Deal request sent to the matched recycler.",
      });

      window.dispatchEvent(new Event("releaf-marketplace-updated"));
    } catch (error) {
      setFeedback({
        type: "error",

        message: error?.message || "Unable to create the deal.",
      });
    } finally {
      setActionId(null);
    }
  };

  const handleCancelDeal = async (dealId) => {
    try {
      setActionId(dealId);

      await cancelIndustryDeal(dealId);

      await loadMarketplace();

      setFeedback({
        type: "success",

        message: "Deal request cancelled successfully.",
      });

      window.dispatchEvent(new Event("releaf-marketplace-updated"));
    } catch (error) {
      setFeedback({
        type: "error",

        message: error?.message || "Unable to cancel the deal request.",
      });
    } finally {
      setActionId(null);
    }
  };

  const confirmRemoveListing = async () => {
    if (!listingToRemove?.id) {
      return;
    }

    const listingId = listingToRemove.id;

    try {
      setActionId(listingId);

      /*
          Optimistic UI update.

          The card disappears immediately.
        */
      setListings((current) =>
        current.filter((listing) => listing.id !== listingId),
      );

      /*
          Important:
          Close modal only after
          local state is updated.
        */
      setListingToRemove(null);

      await removeIndustryListing(listingId);

      setFeedback({
        type: "success",

        message:
          "Marketplace listing removed successfully. The measurement is now available to publish again.",
      });

      /*
          Notify other marketplace screens.
        */
      window.dispatchEvent(new Event("releaf-marketplace-updated"));

      /*
          Final synchronization
          with localStorage/service.
        */
      await loadMarketplace();

      setActiveTab("available");
    } catch (error) {
      /*
          If something fails,
          reload original data.
        */
      await loadMarketplace();

      setFeedback({
        type: "error",

        message: error?.message || "Unable to remove the listing.",
      });
    } finally {
      setActionId(null);
    }
  };

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-6 pb-10">
        <PageHeader
          eyebrow="Industry marketplace"
          title="Recovery opportunities"
          description="Publish verified facility measurements, connect with compatible recyclers and manage your recovery deals."
          action={
            <button
              type="button"
              disabled={refreshing}
              onClick={() =>
                loadMarketplace({
                  showRefresh: true,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={["h-4 w-4", refreshing ? "animate-spin" : ""].join(
                  " ",
                )}
              />
              Refresh
            </button>
          }
        />

        <FeedbackMessage
          feedback={feedback}
          onClose={() => setFeedback(null)}
        />

        {/* LOCAL MARKETPLACE SUMMARY */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MarketplaceMetric
            icon={FlaskConical}
            label="Measurements"
            value={loading ? "—" : measurements.length}
            description="Verified measurements available in this marketplace."
            accent="emerald"
          />

          <MarketplaceMetric
            icon={ShoppingBag}
            label="Published"
            value={loading ? "—" : listings.length}
            description="Recovery opportunities currently listed."
            accent="sky"
          />

          <MarketplaceMetric
            icon={Sparkles}
            label="Matched"
            value={loading ? "—" : matchedListings}
            description="Listings connected with a compatible recycler."
            accent="violet"
          />

          <MarketplaceMetric
            icon={Leaf}
            label="Active deals"
            value={loading ? "—" : activeDeals}
            description="Marketplace requests currently in progress."
            accent="amber"
          />
        </section>

        <SectionCard
          title="How the marketplace works"
          description="Move from verified measurement data to recycler matching and a recovery deal."
        >
          <div className="grid gap-4 md:grid-cols-3">
            <WorkflowCard
              number="01"
              title="Verified measurement"
              description="A laboratory measurement provides the data used to evaluate recovery potential."
              icon={FlaskConical}
            />

            <WorkflowCard
              number="02"
              title="Publish opportunity"
              description="Publish an eligible measurement so ReLeaf can prepare it for marketplace activity."
              icon={ShoppingBag}
            />

            <WorkflowCard
              number="03"
              title="Match & deal"
              description="Review a compatible recycler and start a recovery deal when ready."
              icon={Factory}
            />
          </div>
        </SectionCard>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Marketplace activity
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage available measurements and published recovery
                opportunities.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building2 className="h-4 w-4 text-emerald-600" />
              Facility marketplace
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("available")}
                className={[
                  "rounded-lg px-4 py-2 text-xs font-bold transition",
                  activeTab === "available"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500",
                ].join(" ")}
              >
                Ready to list
                <span className="ml-2 rounded-full bg-slate-100 px-1.5 py-0.5">
                  {availableMeasurements.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("listings")}
                className={[
                  "rounded-lg px-4 py-2 text-xs font-bold transition",
                  activeTab === "listings"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500",
                ].join(" ")}
              >
                My listings
                <span className="ml-2 rounded-full bg-slate-100 px-1.5 py-0.5">
                  {listings.length}
                </span>
              </button>
            </div>

            {activeTab === "listings" && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Manage your published opportunities
              </div>
            )}
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex justify-center py-20">
                <LoaderCircle className="h-8 w-8 animate-spin text-emerald-600" />
              </div>
            ) : activeTab === "available" ? (
              availableMeasurements.length > 0 ? (
                <div className="space-y-4">
                  {availableMeasurements.map((measurement) => (
                    <AvailableMeasurementCard
                      key={measurement.id}
                      measurement={measurement}
                      publishing={publishing}
                      onPublish={handlePublish}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="All measurements are currently listed"
                  description="Remove a listing or wait for a new verified laboratory measurement to appear here."
                />
              )
            ) : listings.length > 0 ? (
              <div className="space-y-4">
                {listings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    recycler={recycler}
                    busy={
                      actionId === listing.id || actionId === listing.deal?.id
                    }
                    onViewRecycler={() => setSelectedRecycler(recycler)}
                    onCreateDeal={handleCreateDeal}
                    onCancelDeal={handleCancelDeal}
                    onRemove={() => setListingToRemove(listing)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No marketplace listings yet"
                description="Publish a verified facility measurement to start marketplace activity."
              />
            )}
          </div>
        </section>
      </div>

      <RecyclerProfileModal
        recycler={selectedRecycler}
        onClose={() => setSelectedRecycler(null)}
      />

      <RemoveListingModal
        listing={listingToRemove}
        loading={Boolean(actionId)}
        onClose={() => setListingToRemove(null)}
        onConfirm={confirmRemoveListing}
      />
    </WorkspaceLayout>
  );
}

function WorkflowCard({ number, title, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
          <Icon className="h-5 w-5" />
        </div>

        <span className="text-xs font-bold tracking-widest text-slate-300">
          {number}
        </span>
      </div>

      <p className="mt-5 text-sm font-bold text-slate-900">{title}</p>

      <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}
