import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  FlaskConical,
  Handshake,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getIndustryMeasurements } from "../../services/intake.service.js";
import { getLatestScore } from "../../services/score.service.js";
import { getComplianceEarlyWarning } from "../../services/compliance.service.js";
import { getMyMarketplaceDeals } from "../../services/marketplace.service.js";

function formatCurrency(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(d);
}

function humanize(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function IndustryDashboard() {
  const { user } = useAuth();
  const [latestScore, setLatestScore] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [measurements, setMeasurements] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) {
      setError("");
      setLoading(true);
    }
    try {
      const [scoreRes, complianceRes, measurementRes, dealsRes] =
        await Promise.all([
          getLatestScore().catch(() => null),
          getComplianceEarlyWarning().catch(() => null),
          getIndustryMeasurements({ page: 1, limit: 5 }).catch(() => ({
            items: [],
          })),
          getMyMarketplaceDeals({ page: 1, limit: 10 }).catch(() => ({
            items: [],
          })),
        ]);

      setError("");
      setLatestScore(scoreRes);
      setCompliance(complianceRes);
      setMeasurements(measurementRes?.items || []);
      setDeals(dealsRes?.items || []);
    } catch (err) {
      setError(err?.message || "Unable to load industry dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard({ showLoading: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const companyName = user?.company?.name || "Your Industry Facility";
  const scoreData = latestScore?.score ?? latestScore ?? null;
  const afterSubsidy =
    scoreData?.marketValue?.estimatedGrossValuePerDayAfterSubsidy;
  const alertLevel = compliance?.summary?.alertLevel;

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Industry Workspace"
          title={companyName}
          description="Live overview of your nitrogen recovery score, CPCB compliance status, recent lab measurements, and marketplace deals."
          action={
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          }
        />

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading live facility metrics...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                role="industry"
                label="Recoverable Nitrogen"
                value={
                  scoreData?.nitrogenMassKgPerDay != null
                    ? `${scoreData.nitrogenMassKgPerDay} kg/day`
                    : "No score yet"
                }
                hint="Calculated from your latest completed Lab Report."
                icon={<FlaskConical className="h-5 w-5" />}
              />
              <MetricCard
                role="industry"
                label="Compliance Ratio"
                value={
                  scoreData?.complianceRatio != null
                    ? `${scoreData.complianceRatio}×`
                    : "—"
                }
                hint="Against CPCB 50 mg/L ammoniacal nitrogen limit."
                icon={<ShieldCheck className="h-5 w-5" />}
              />
              <MetricCard
                role="industry"
                label="Early-Warning Status"
                value={alertLevel ? humanize(alertLevel) : "No history"}
                hint={
                  compliance?.summary?.message ||
                  "Submit 2+ readings to detect compliance trends."
                }
                icon={<AlertTriangle className="h-5 w-5" />}
              />
              <MetricCard
                role="industry"
                label="Marketplace Deals"
                value={deals.length}
                hint="Stage 1 deals with approved recyclers."
                icon={<Handshake className="h-5 w-5" />}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <SectionCard
                title="Latest Nitrogen Score & Value Range"
                description="Deterministic Module 3 output with illustrative economic modelling."
                action={
                  <Link
                    to="/industry/score"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    Full score <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                {!scoreData ? (
                  <EmptyState
                    title="No completed score yet"
                    description="Upload and confirm a laboratory effluent report in Facility Data Intake."
                  />
                ) : (
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                      <span className="text-slate-600">Sector</span>
                      <span className="font-bold text-slate-900">
                        {humanize(latestScore?.sector || user?.industryProfile?.sector)}
                      </span>
                    </div>
                    <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                      <span className="text-slate-600">Viability Class</span>
                      <span className="font-bold text-slate-900">
                        {humanize(scoreData.viabilityClass)}
                      </span>
                    </div>
                    <div className="flex justify-between rounded-xl bg-emerald-50/70 p-3">
                      <span className="flex items-center gap-1.5 text-emerald-800">
                        <Sparkles className="h-4 w-4" />
                        Illustrative value (after subsidy)
                      </span>
                      <span className="font-bold text-emerald-900">
                        {afterSubsidy
                          ? `${formatCurrency(afterSubsidy.min)} – ${formatCurrency(afterSubsidy.max)}/day`
                          : "Not applicable"}
                      </span>
                    </div>
                  </div>
                )}
              </SectionCard>

              <SectionCard
                title="Facility Profile"
                description="Verified organization details from your active account."
              >
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="flex items-center gap-2 text-slate-600">
                      <Building2 className="h-4 w-4" /> Industry ID
                    </span>
                    <span className="font-bold text-slate-900">
                      {user?.industryProfile?.industryId || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-600">Pollution Category</span>
                    <span className="font-bold text-slate-900">
                      {user?.industryProfile?.pollutionCategory || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-600">Location</span>
                    <span className="font-bold text-slate-900">
                      {[user?.address?.city, user?.address?.state]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </span>
                  </div>
                </div>
              </SectionCard>
            </div>

            <SectionCard
              title="Recent Facility Measurements"
              description="Latest submitted laboratory readings."
              action={
                <Link
                  to="/industry/facility-data"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  Submit measurement <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {measurements.length === 0 ? (
                <EmptyState
                  title="No measurements submitted"
                  description="Go to Facility Data Intake to upload your first Lab Report."
                />
              ) : (
                <div className="space-y-2.5">
                  {measurements.map((m) => (
                    <div
                      key={m._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <Activity className="h-4 w-4 text-emerald-600" />
                        <div>
                          <p className="font-bold text-slate-900">
                            {formatDate(m.sampleDate)} · {humanize(m.sector)}
                          </p>
                          <p className="text-xs text-slate-500">
                            NH₃-N: {m.readings?.ammoniacalN} mg/L · TKN:{" "}
                            {m.readings?.tkn} mg/L · pH: {m.readings?.ph}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                        Score: {humanize(m.scoreStatus)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
