// src/pages/score/IndustryScore.jsx

import {
  AlertTriangle,
  BarChart3,
  Clock3,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { useCallback, useEffect, useState } from "react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";

import {
  EmptyState,
  PageHeader,
  SectionCard,
} from "../../components/dashboard/DashboardPrimitives.jsx";

import ScoreDetails from "../../components/score/ScoreDetails.jsx";
import ScoreHistory from "../../components/score/ScoreHistory.jsx";

import {
  getLatestScore,
  getMeasurementScore,
  getScoreHistory,
} from "../../services/score.service.js";

const HISTORY_LIMIT = 10;

/* ========================================================================== */
/* Response Normalization                                                      */
/* ========================================================================== */

function unwrapScore(response) {
  const data = response?.data ?? response;

  if (!data) {
    return null;
  }

  const nestedScore = data?.score ?? data?.results ?? {};

  return {
    ...data,
    ...nestedScore,

    /* Measurement identity */

    measurementId:
      data?.measurementId ?? nestedScore?.measurementId ?? data?._id ?? null,

    /* Measurement information */

    sampleDate: data?.sampleDate ?? nestedScore?.sampleDate ?? null,

    sector: data?.sector ?? nestedScore?.sector ?? null,

    ammoniacalNitrogen:
      data?.ammoniacalN ??
      data?.ammoniacalNitrogen ??
      nestedScore?.ammoniacalN ??
      nestedScore?.ammoniacalNitrogen ??
      null,

    effluentVolume:
      data?.effluentVolumeKld ??
      data?.effluentVolume ??
      nestedScore?.effluentVolumeKld ??
      nestedScore?.effluentVolume ??
      null,

    effluentVolumeKld:
      data?.effluentVolumeKld ?? nestedScore?.effluentVolumeKld ?? null,

    effluentVolumeUnit:
      data?.effluentVolumeKld !== undefined ||
      nestedScore?.effluentVolumeKld !== undefined
        ? "KLD"
        : (data?.effluentVolumeUnit ?? nestedScore?.effluentVolumeUnit ?? null),

    /* Score information */

    nitrogenMassKgPerDay:
      nestedScore?.nitrogenMassKgPerDay ?? data?.nitrogenMassKgPerDay ?? null,

    complianceRatio:
      nestedScore?.complianceRatio ?? data?.complianceRatio ?? null,

    viabilityClass: nestedScore?.viabilityClass ?? data?.viabilityClass ?? null,

    productType: nestedScore?.productType ?? data?.productType ?? null,

    segregationFlag:
      nestedScore?.segregationFlag ??
      nestedScore?.textileSegregationFlag ??
      data?.segregationFlag ??
      data?.textileSegregationFlag ??
      null,

    confidence: nestedScore?.confidence ?? data?.confidence ?? null,

    footnote: nestedScore?.footnote ?? data?.footnote ?? null,

    calculatedAt: nestedScore?.calculatedAt ?? data?.calculatedAt ?? null,

    marketValue: nestedScore?.marketValue ?? data?.marketValue ?? null,
  };
}

/* ========================================================================== */
/* Helpers                                                                     */
/* ========================================================================== */

function getMeasurementId(score) {
  return score?.measurementId ?? score?._id ?? score?.measurement?._id ?? null;
}

/* ========================================================================== */
/* Loading                                                                     */
/* ========================================================================== */

function ScoreLoadingState() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-white"
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-100 bg-white" />

        <div className="h-96 animate-pulse rounded-2xl border border-slate-100 bg-white" />
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Error                                                                       */
/* ========================================================================== */

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm ring-1 ring-rose-100">
        <AlertTriangle
          className="h-5 w-5"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <h2 className="mt-4 text-sm font-bold text-slate-900">
        Unable to load the score
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
      >
        <RefreshCw className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}

/* ========================================================================== */
/* Page                                                                        */
/* ========================================================================== */

export default function IndustryScore() {
  const [latestScore, setLatestScore] = useState(null);

  const [selectedScore, setSelectedScore] = useState(null);

  const [history, setHistory] = useState(null);

  const [loading, setLoading] = useState(true);

  const [historyLoading, setHistoryLoading] = useState(true);

  const [error, setError] = useState(null);

  const [historyError, setHistoryError] = useState(null);

  const [page, setPage] = useState(1);

  /* ====================================================================== */
  /* Latest Score                                                            */
  /* ====================================================================== */

  const loadLatestScore = useCallback(async () => {
    const response = await getLatestScore();

    const score = unwrapScore(response);

    setLatestScore(score);

    return score;
  }, []);

  /* ====================================================================== */
  /* History                                                                  */
  /* ====================================================================== */

  const loadHistory = useCallback(async (requestedPage = 1) => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const response = await getScoreHistory({
        page: requestedPage,
        limit: HISTORY_LIMIT,
      });

      const normalizedData = response?.data ?? response;

      setHistory(normalizedData);
    } catch (loadError) {
      setHistoryError(loadError?.message || "Unable to load score history.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  /* ====================================================================== */
  /* Initial / Page Load                                                      */
  /* ====================================================================== */

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError(null);

    /*
     * Refresh must always show the actual latest score.
     *
     * Therefore a previously selected historical score
     * is cleared before loading the latest result.
     */
    setSelectedScore(null);

    try {
      const [latest] = await Promise.all([
        loadLatestScore(),
        loadHistory(page),
      ]);

      setLatestScore(latest);
    } catch (loadError) {
      setError(loadError?.message || "Unable to load the latest score.");
    } finally {
      setLoading(false);
    }
  }, [loadHistory, loadLatestScore, page]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  /* ====================================================================== */
  /* History Selection                                                        */
  /* ====================================================================== */

  async function handleSelectHistory(measurementId) {
    if (!measurementId) {
      return;
    }

    try {
      setError(null);

      const response = await getMeasurementScore(measurementId);

      const normalizedScore = unwrapScore(response);

      setSelectedScore(normalizedScore);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (loadError) {
      setError(loadError?.message || "Unable to load the selected score.");
    }
  }

  /* ====================================================================== */
  /* Pagination                                                               */
  /* ====================================================================== */

  function handlePageChange(nextPage) {
    if (nextPage === page || nextPage < 1) {
      return;
    }

    setPage(nextPage);
  }

  /* ====================================================================== */
  /* Active Score                                                             */
  /* ====================================================================== */

  const activeScore = selectedScore || latestScore;

  const selectedMeasurementId = getMeasurementId(activeScore);

  /* ====================================================================== */
  /* Render                                                                   */
  /* ====================================================================== */

  return (
    <WorkspaceLayout role="industry">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Recovery intelligence"
          title="Nitrogen Recovery Score"
          description="Review your latest facility measurement, recovery potential and illustrative value range."
          action={
            <button
              type="button"
              onClick={loadPage}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-sm transition-all hover:border-emerald-200 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              Refresh
            </button>
          }
        />

        {/* ================================================================= */}
        {/* MAIN SCORE                                                         */}
        {/* ================================================================= */}

        {loading ? (
          <ScoreLoadingState />
        ) : error && !activeScore ? (
          <ErrorState message={error} onRetry={loadPage} />
        ) : !activeScore ? (
          <SectionCard
            title="No calculated score yet"
            description="Your score will appear after a facility measurement is successfully processed."
          >
            <EmptyState
              icon={<BarChart3 className="h-6 w-6" strokeWidth={1.8} />}
              title="No score available"
              description="Submit and process a valid facility measurement to generate your first recovery assessment."
            />
          </SectionCard>
        ) : (
          <>
            {error ? (
              <div className="rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <p className="text-xs leading-5 text-amber-800">{error}</p>
                </div>
              </div>
            ) : null}

            <ScoreDetails score={activeScore} />
          </>
        )}

        {/* ================================================================= */}
        {/* HISTORY                                                            */}
        {/* ================================================================= */}

        <SectionCard
          title="Score history"
          description="Review previous facility measurements and open any historical recovery assessment."
          action={
            <div className="hidden items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 sm:inline-flex">
              <Clock3
                className="h-3.5 w-3.5 text-emerald-600"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              Historical measurements
            </div>
          }
        >
          {historyError ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Score history is unavailable
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {historyError}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => loadHistory(page)}
                  className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <ScoreHistory
              data={history}
              loading={historyLoading}
              selectedMeasurementId={selectedMeasurementId}
              onSelect={handleSelectHistory}
              page={page}
              onPageChange={handlePageChange}
            />
          )}
        </SectionCard>

        {/* ================================================================= */}
        {/* EXPLANATION                                                        */}
        {/* ================================================================= */}

        <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-linear-to-r from-emerald-50 via-white to-teal-50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
              <Sparkles
                className="h-5 w-5"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Understanding your recovery estimate
              </h2>

              <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
                ReLeaf uses the submitted measurement and sector-specific
                assumptions to estimate nitrogen recovery potential. Economic
                values are illustrative ranges and should not be treated as
                guaranteed sale prices or actual revenue.
              </p>
            </div>
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
