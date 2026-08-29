// frontend/src/pages/intake/IndustryIntake.jsx

import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Eye,
  FileText,
  FlaskConical,
  History,
  LoaderCircle,
  MapPin,
  Save,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import OperationalDocumentUpload from "../../components/intake/OperationalDocumentUpload.jsx";
import ExtractionStatus from "../../components/intake/ExtractionStatus.jsx";

import {
  prepareIndustryLabReport,
  uploadOperationalDocument,
} from "../../services/document.service.js";

import {
  createIndustryMeasurement,
  getIndustryMeasurementHistory,
} from "../../services/intake.service.js";

/* ========================================================================== */
/* Constants                                                                  */
/* ========================================================================== */

const INITIAL_FORM = {
  sector: "",
  ammoniacalN: "",
  tkn: "",
  ph: "",
  effluentVolume: "",
  effluentVolumeUnit: "kld",
  sampleDate: "",
  laboratoryName: "",
  nablAccredited: false,
  nablAccreditationNumber: "",
};

/* ========================================================================== */
/* Response Helpers                                                           */
/* ========================================================================== */

function unwrapResponse(result) {
  return result?.data ?? result;
}

function getDocumentFromResult(result) {
  const data = unwrapResponse(result);

  return (
    data?.document ||
    data?.data?.document ||
    result?.document ||
    result?.data?.document ||
    null
  );
}

function getDocumentId(result) {
  const data = unwrapResponse(result);
  const document = getDocumentFromResult(result);

  return (
    document?._id ||
    document?.id ||
    document?.documentId ||
    data?.documentId ||
    result?.documentId ||
    data?._id ||
    result?._id ||
    null
  );
}

function getExtractionFields(result) {
  const data = unwrapResponse(result);
  const document = getDocumentFromResult(result);

  const fields =
    document?.extraction?.fields ||
    document?.fields ||
    data?.fields ||
    result?.fields ||
    data?.extraction?.fields ||
    result?.extraction?.fields ||
    {};

  return fields.module2 || fields.module_2 || fields;
}

function getHistoryItems(result) {
  const data = unwrapResponse(result);

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.measurements)) {
    return data.measurements;
  }

  if (Array.isArray(data?.items)) {
    return data.items;
  }

  if (Array.isArray(data?.data?.measurements)) {
    return data.data.measurements;
  }

  if (Array.isArray(data?.data?.items)) {
    return data.data.items;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

/* ========================================================================== */
/* Normalizers                                                                */
/* ========================================================================== */

function parseRequiredNumber(value, fieldName) {
  if (value === "" || value === null || value === undefined) {
    throw new Error(`${fieldName} is required.`);
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

function normalizeDate(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function normalizeBoolean(value) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return ["true", "yes", "y", "1"].includes(value.toLowerCase().trim());
  }

  if (typeof value === "number") {
    return value === 1;
  }

  return false;
}

function normalizeInputValue(value, fallback = "") {
  return value === null || value === undefined ? fallback : String(value);
}

function normalizeVolumeUnit(value) {
  if (!value) return "kld";

  const normalized = String(value).trim().toLowerCase();

  const aliases = {
    kld: "kld",
    "kld/day": "kld",

    litres_day: "litres_day",
    litres: "litres_day",
    "litres/day": "litres_day",
    lpd: "litres_day",

    m3_day: "m3_day",
    "m³/day": "m3_day",
    "m3/day": "m3_day",
  };

  return aliases[normalized] || "kld";
}

/* ========================================================================== */
/* Formatters                                                                 */
/* ========================================================================== */

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatSector(value) {
  if (!value) return "Industry";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatVolumeUnit(value) {
  const labels = {
    kld: "KLD",
    litres_day: "Litres/day",
    m3_day: "m³/day",
  };

  return labels[value] || value || "";
}

function getMeasurementReadings(measurement) {
  return measurement?.readings || measurement?.measurement?.readings || {};
}

function getMeasurementLaboratory(measurement) {
  return measurement?.laboratory || measurement?.measurement?.laboratory || {};
}

function getMeasurementSector(measurement) {
  return measurement?.sector || measurement?.measurement?.sector || "Industry";
}

function getMeasurementSampleDate(measurement) {
  return (
    measurement?.sampleDate || measurement?.measurement?.sampleDate || null
  );
}

function getMeasurementDocumentId(measurement) {
  return (
    measurement?.documentId ||
    measurement?.document?._id ||
    measurement?.document?.id ||
    measurement?.measurement?.documentId ||
    null
  );
}

/* ========================================================================== */
/* Main Component                                                             */
/* ========================================================================== */

export default function IndustryIntake() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);

  const [documentId, setDocumentId] = useState(null);

  const [progress, setProgress] = useState(0);

  const [extractionStatus, setExtractionStatus] = useState("idle");

  const [isProcessingDocument, setIsProcessingDocument] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [history, setHistory] = useState([]);

  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const [historyExpanded, setHistoryExpanded] = useState(false);

  const [selectedMeasurement, setSelectedMeasurement] = useState(null);

  const isBusy = isProcessingDocument || isSubmitting;

  /* ------------------------------------------------------------------------ */
  /* Load History                                                             */
  /* ------------------------------------------------------------------------ */

  async function loadHistory() {
    try {
      setIsLoadingHistory(true);

      const result = await getIndustryMeasurementHistory({
        page: 1,
        limit: 100,
      });

      setHistory(getHistoryItems(result));
    } catch (requestError) {
      console.error(
        "Unable to load industry measurement history:",
        requestError,
      );

      setHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Form                                                                     */
  /* ------------------------------------------------------------------------ */

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleFileChange(selectedFile) {
    setFile(selectedFile || null);

    setDocumentId(null);

    setProgress(0);

    setError("");

    setSuccess("");

    setForm(INITIAL_FORM);

    setExtractionStatus("idle");
  }

  /* ------------------------------------------------------------------------ */
  /* Extract                                                                  */
  /* ------------------------------------------------------------------------ */

  async function handleExtract() {
    if (!file) {
      setError("Please upload the laboratory report first.");

      return;
    }

    if (!(file instanceof File)) {
      setError("Please select a valid laboratory report file.");

      return;
    }

    try {
      setIsProcessingDocument(true);

      setError("");

      setSuccess("");

      setProgress(0);

      setExtractionStatus("loading");

      const upload = await uploadOperationalDocument({
        file,

        documentType: "lab_report",

        onProgress: (percentage) => {
          const safePercentage = Number.isFinite(percentage)
            ? Math.max(0, Math.min(100, Math.round(percentage)))
            : 0;

          setProgress(safePercentage);
        },
      });

      const uploadData = unwrapResponse(upload);

      if (!uploadData?.uploadToken) {
        throw new Error("Upload completed but uploadToken was not returned.");
      }

      if (!uploadData?.publicId) {
        throw new Error("Upload completed but publicId was not returned.");
      }

      const result = await prepareIndustryLabReport({
        uploadToken: uploadData.uploadToken,

        publicId: uploadData.publicId,
      });

      const id = getDocumentId(result);

      if (!id) {
        throw new Error(
          "Laboratory report processing completed but no document ID was returned.",
        );
      }

      const fields = getExtractionFields(result);

      setDocumentId(id);

      setForm((current) => ({
        ...current,

        ammoniacalN: normalizeInputValue(
          fields.ammoniacal_n ?? fields.ammoniacalN ?? fields.ammonia_n,
          current.ammoniacalN,
        ),

        tkn: normalizeInputValue(
          fields.tkn ??
            fields.total_kjeldahl_nitrogen ??
            fields.totalKjeldahlNitrogen,
          current.tkn,
        ),

        ph: normalizeInputValue(fields.ph ?? fields.pH, current.ph),

        effluentVolume: normalizeInputValue(
          fields.effluent_volume_kld ??
            fields.effluentVolumeKld ??
            fields.effluent_volume ??
            fields.effluentVolume,
          current.effluentVolume,
        ),

        effluentVolumeUnit: normalizeVolumeUnit(
          fields.effluent_volume_unit ??
            fields.effluentVolumeUnit ??
            current.effluentVolumeUnit,
        ),

        sampleDate: normalizeDate(
          fields.sample_date ?? fields.sampleDate ?? current.sampleDate,
        ),

        laboratoryName: normalizeInputValue(
          fields.lab_name ?? fields.laboratory_name ?? fields.laboratoryName,
          current.laboratoryName,
        ),

        nablAccredited:
          fields.nabl_accredited !== undefined ||
          fields.nablAccredited !== undefined
            ? normalizeBoolean(fields.nabl_accredited ?? fields.nablAccredited)
            : current.nablAccredited,

        nablAccreditationNumber: normalizeInputValue(
          fields.nabl_accreditation_number ?? fields.nablAccreditationNumber,
          current.nablAccreditationNumber,
        ),
      }));

      setProgress(100);

      setExtractionStatus("success");
    } catch (requestError) {
      console.error("Industry extraction failed:", requestError);

      setDocumentId(null);

      setExtractionStatus("error");

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to process the laboratory report.",
      );
    } finally {
      setIsProcessingDocument(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Build Backend Payload                                                    */
  /* ------------------------------------------------------------------------ */

  function buildPayload() {
    if (!documentId) {
      throw new Error("Upload and process the laboratory report first.");
    }

    const ammoniacalN = parseRequiredNumber(form.ammoniacalN, "Ammoniacal N");

    const tkn = parseRequiredNumber(form.tkn, "TKN");

    const ph = parseRequiredNumber(form.ph, "pH");

    const effluentVolume = parseRequiredNumber(
      form.effluentVolume,
      "Effluent volume",
    );

    if (ammoniacalN < 0 || tkn < 0 || effluentVolume < 0) {
      throw new Error("Measurement values cannot be negative.");
    }

    if (ph < 0 || ph > 14) {
      throw new Error("pH must be between 0 and 14.");
    }

    if (!form.sector.trim()) {
      throw new Error("Industry sector is required.");
    }

    if (!form.sampleDate) {
      throw new Error("Sample date is required.");
    }

    if (!form.laboratoryName.trim()) {
      throw new Error("Laboratory name is required.");
    }

    if (form.nablAccredited && !form.nablAccreditationNumber.trim()) {
      throw new Error("NABL accreditation number is required.");
    }

    /*
     * EXACT BACKEND PAYLOAD
     *
     * {
     *   documentId,
     *   measurement: {
     *     sector,
     *     sampleDate,
     *     readings,
     *     laboratory
     *   }
     * }
     */

    return {
      documentId,

      measurement: {
        sector: form.sector.trim(),

        sampleDate: form.sampleDate,

        readings: {
          ammoniacalN,
          tkn,
          ph,
          effluentVolume,

          effluentVolumeUnit: form.effluentVolumeUnit,
        },

        laboratory: {
          name: form.laboratoryName.trim(),

          nablAccredited: Boolean(form.nablAccredited),

          ...(form.nablAccredited
            ? {
                nablAccreditationNumber: form.nablAccreditationNumber.trim(),
              }
            : {}),
        },
      },
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Submit                                                                   */
  /* ------------------------------------------------------------------------ */

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setError("");

      setSuccess("");

      const payload = buildPayload();

      setIsSubmitting(true);

      await createIndustryMeasurement(payload);

      setSuccess("Measurement saved successfully.");

      setFile(null);

      setForm(INITIAL_FORM);

      setDocumentId(null);

      setProgress(0);

      setExtractionStatus("idle");

      await loadHistory();

      setHistoryExpanded(true);
    } catch (requestError) {
      console.error("Industry measurement save failed:", requestError);

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to save the industry measurement.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const visibleHistory = historyExpanded ? history : history.slice(0, 5);

  return (
    <WorkspaceLayout role="industry">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {/* ================================================================ */}
        {/* Header                                                           */}
        {/* ================================================================ */}

        <header className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-linear-to-br from-emerald-50 via-white to-white p-5 shadow-sm sm:p-6 lg:p-7">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-100/40 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
                <Activity className="h-5 w-5" strokeWidth={1.9} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">
                  Industry workspace
                </p>

                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Facility data intake
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Upload your laboratory report, review extracted measurements,
                  and save validated facility data.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/industry/dashboard")}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </button>
          </div>
        </header>

        {/* ================================================================ */}
        {/* Workflow                                                          */}
        {/* ================================================================ */}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Intake workflow
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Complete each step before saving your measurement.
              </p>
            </div>

            {documentId && (
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:inline-flex">
                <BadgeCheck className="h-3.5 w-3.5" />
                Report verified
              </span>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <WorkflowStep
              number="01"
              title="Upload report"
              description="Add laboratory report."
              active={!documentId}
              completed={Boolean(file)}
            />

            <WorkflowStep
              number="02"
              title="Review measurements"
              description="Verify extracted values."
              active={Boolean(documentId)}
              completed={Boolean(documentId)}
            />

            <WorkflowStep
              number="03"
              title="Save measurement"
              description="Confirm and save."
              active={Boolean(documentId)}
            />
          </div>
        </section>

        {/* ================================================================ */}
        {/* Main Content                                                      */}
        {/* ================================================================ */}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          {/* Upload Side */}

          <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <SectionHeader
                icon={FileText}
                title="Laboratory report"
                description="Upload the laboratory report used for this measurement."
              />

              <div className="p-5 sm:p-6">
                <OperationalDocumentUpload
                  file={file}
                  onChange={handleFileChange}
                  loading={isProcessingDocument}
                  progress={progress}
                  label="Upload laboratory report"
                  description="Select the PDF report from your device."
                />

                {extractionStatus !== "idle" && (
                  <div className="mt-4">
                    <ExtractionStatus status={extractionStatus} />
                  </div>
                )}

                {error && <StatusMessage type="error">{error}</StatusMessage>}

                {!documentId && (
                  <button
                    type="button"
                    disabled={isBusy || !file}
                    onClick={handleExtract}
                    className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isProcessingDocument ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}

                    {isProcessingDocument
                      ? "Processing report..."
                      : "Extract measurement values"}
                  </button>
                )}

                {documentId && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

                    <div>
                      <p className="text-sm font-bold text-emerald-800">
                        Report processed successfully
                      </p>

                      <p className="mt-1 text-xs leading-5 text-emerald-700">
                        Review the extracted values before saving.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-emerald-100 bg-linear-to-br from-emerald-50/80 to-white p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                  <CheckCircle2 className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Review checklist
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Check everything before submitting.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3">
                <ChecklistItem text="Verify extracted laboratory values." />

                <ChecklistItem text="Enter missing information manually." />

                <ChecklistItem text="Confirm accreditation details." />

                <ChecklistItem text="Save after reviewing the data." />
              </div>
            </section>
          </div>

          {/* Form */}

          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <FlaskConical className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-950">
                    Measurement details
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Review extracted values and correct anything that needs
                    attention.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-7 p-5 sm:p-6">
              <FormSection
                title="Industry information"
                description="Basic information about this sample."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <SelectField
                      label="Industry sector"
                      value={form.sector}
                      onChange={(value) => updateField("sector", value)}
                      required
                      options={[
                        ["", "Select industry sector"],
                        ["chemical", "Chemical"],
                        ["pharmaceutical", "Pharmaceutical"],
                        ["textile", "Textile"],
                        ["food_processing", "Food processing"],
                        ["distillery", "Distillery"],
                        ["paper", "Paper"],
                        ["fertilizer", "Fertilizer"],
                        ["metal_engineering", "Metal / Engineering"],
                        ["other", "Other"],
                      ]}
                    />
                  </div>

                  <InputField
                    label="Sample date"
                    type="date"
                    value={form.sampleDate}
                    onChange={(value) => updateField("sampleDate", value)}
                  />

                  <InputField
                    label="Laboratory name"
                    value={form.laboratoryName}
                    onChange={(value) => updateField("laboratoryName", value)}
                  />
                </div>
              </FormSection>

              <FormSection
                title="Laboratory measurements"
                description="Values used for recovery analysis."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <InputField
                    label="Ammoniacal N"
                    suffix="mg/L"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.ammoniacalN}
                    onChange={(value) => updateField("ammoniacalN", value)}
                  />

                  <InputField
                    label="TKN"
                    suffix="mg/L"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.tkn}
                    onChange={(value) => updateField("tkn", value)}
                  />

                  <InputField
                    label="pH"
                    type="number"
                    min="0"
                    max="14"
                    step="0.01"
                    value={form.ph}
                    onChange={(value) => updateField("ph", value)}
                  />

                  <InputField
                    label="Effluent volume"
                    suffix={form.effluentVolumeUnit}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.effluentVolume}
                    onChange={(value) => updateField("effluentVolume", value)}
                  />

                  <div className="sm:col-span-2">
                    <SelectField
                      label="Volume unit"
                      value={form.effluentVolumeUnit}
                      onChange={(value) =>
                        updateField("effluentVolumeUnit", value)
                      }
                      options={[
                        ["kld", "KLD"],
                        ["litres_day", "Litres/day"],
                        ["m3_day", "m³/day"],
                      ]}
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection
                title="Laboratory verification"
                description="Confirm accreditation details."
              >
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30">
                  <input
                    type="checkbox"
                    checked={form.nablAccredited}
                    onChange={(event) =>
                      updateField("nablAccredited", event.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />

                  <span>
                    <span className="block text-sm font-bold text-slate-800">
                      NABL accredited laboratory
                    </span>

                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Confirm only if accreditation information is visible on
                      the report.
                    </span>
                  </span>
                </label>

                {form.nablAccredited && (
                  <div className="mt-4">
                    <InputField
                      label="NABL accreditation number"
                      value={form.nablAccreditationNumber}
                      placeholder="Enter accreditation number"
                      onChange={(value) =>
                        updateField("nablAccreditationNumber", value)
                      }
                    />
                  </div>
                )}
              </FormSection>

              {success && (
                <StatusMessage type="success">{success}</StatusMessage>
              )}
            </div>

            <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
              <button
                type="submit"
                disabled={isBusy || !documentId}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSubmitting
                  ? "Saving measurement..."
                  : "Confirm and save measurement"}
              </button>
            </div>
          </form>
        </div>

        {/* ================================================================ */}
        {/* History                                                           */}
        {/* ================================================================ */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <History className="h-5 w-5" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-950">
                    Measurement history
                  </h2>

                  {!isLoadingHistory && history.length > 0 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                      {history.length}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Review previously submitted facility measurements.
                </p>
              </div>
            </div>

            {!isLoadingHistory && history.length > 5 && (
              <button
                type="button"
                onClick={() => setHistoryExpanded((current) => !current)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                {historyExpanded ? (
                  <>
                    Show less
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    View all
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>

          <div className="p-5 sm:p-6">
            {isLoadingHistory && (
              <div className="flex min-h-40 items-center justify-center rounded-2xl bg-slate-50">
                <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
                  <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
                  Loading measurement history...
                </div>
              </div>
            )}

            {!isLoadingHistory && visibleHistory.length === 0 && (
              <EmptyHistory />
            )}

            {!isLoadingHistory && visibleHistory.length > 0 && (
              <div className="space-y-3">
                {visibleHistory.map((measurement) => (
                  <MeasurementHistoryItem
                    key={measurement._id || measurement.id}
                    measurement={measurement}
                    onView={() => setSelectedMeasurement(measurement)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ================================================================ */}
      {/* Measurement Details Modal                                         */}
      {/* ================================================================ */}

      {selectedMeasurement && (
        <MeasurementDetailsModal
          measurement={selectedMeasurement}
          onClose={() => setSelectedMeasurement(null)}
        />
      )}
    </WorkspaceLayout>
  );
}

/* ========================================================================== */
/* History Item                                                               */
/* ========================================================================== */

function MeasurementHistoryItem({ measurement, onView }) {
  const readings = getMeasurementReadings(measurement);

  const laboratory = getMeasurementLaboratory(measurement);

  const sector = getMeasurementSector(measurement);

  const sampleDate = getMeasurementSampleDate(measurement);

  const createdAt = measurement?.createdAt;

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-emerald-200 hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        {/* Main */}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {formatSector(sector)}
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock3 className="h-3.5 w-3.5" />
              Sample {formatDate(sampleDate)}
            </span>
          </div>

          <div className="mt-3">
            <p className="text-sm font-bold text-slate-900">
              {laboratory?.name || "Laboratory information unavailable"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Added {formatDateTime(createdAt)}
            </p>
          </div>
        </div>

        {/* Metrics */}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-md">
          <HistoryMetric
            label="Ammoniacal N"
            value={readings?.ammoniacalN}
            unit="mg/L"
          />

          <HistoryMetric label="TKN" value={readings?.tkn} unit="mg/L" />

          <HistoryMetric label="pH" value={readings?.ph} />

          <HistoryMetric
            label="Volume"
            value={readings?.effluentVolume}
            unit={formatVolumeUnit(readings?.effluentVolumeUnit)}
          />
        </div>

        {/* Action */}

        <button
          type="button"
          onClick={onView}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
        >
          <Eye className="h-4 w-4" />
          View details
        </button>
      </div>
    </article>
  );
}

/* ========================================================================== */
/* Details Modal                                                              */
/* ========================================================================== */

function MeasurementDetailsModal({ measurement, onClose }) {
  const readings = getMeasurementReadings(measurement);

  const laboratory = getMeasurementLaboratory(measurement);

  const sector = getMeasurementSector(measurement);

  const sampleDate = getMeasurementSampleDate(measurement);

  const documentId = getMeasurementDocumentId(measurement);

  return (
    <div
      className="fixed inset-0 z-100 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}

        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Activity className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Measurement record
              </p>

              <h2 className="mt-1 text-lg font-bold text-slate-950">
                Measurement details
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close measurement details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {/* Summary */}

          <div className="grid gap-3 sm:grid-cols-3">
            <DetailCard
              label="Industry sector"
              value={formatSector(sector)}
              icon={Activity}
            />

            <DetailCard
              label="Sample date"
              value={formatDate(sampleDate)}
              icon={Clock3}
            />

            <DetailCard
              label="Submitted"
              value={formatDateTime(measurement?.createdAt)}
              icon={History}
            />
          </div>

          {/* Measurements */}

          <DetailSection
            icon={FlaskConical}
            title="Laboratory measurements"
            description="Recorded values used for recovery analysis."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailValue
                label="Ammoniacal Nitrogen"
                value={readings?.ammoniacalN}
                unit="mg/L"
              />

              <DetailValue label="TKN" value={readings?.tkn} unit="mg/L" />

              <DetailValue label="pH" value={readings?.ph} />

              <DetailValue
                label="Effluent volume"
                value={readings?.effluentVolume}
                unit={formatVolumeUnit(readings?.effluentVolumeUnit)}
              />
            </div>
          </DetailSection>

          {/* Laboratory */}

          <DetailSection
            icon={ShieldCheck}
            title="Laboratory verification"
            description="Accreditation information associated with this report."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailValue label="Laboratory name" value={laboratory?.name} />

              <DetailValue
                label="NABL status"
                value={
                  laboratory?.nablAccredited
                    ? "NABL Accredited"
                    : "Not NABL Accredited"
                }
                badge={laboratory?.nablAccredited ? "success" : "neutral"}
              />

              {laboratory?.nablAccredited && (
                <DetailValue
                  label="NABL accreditation number"
                  value={laboratory?.nablAccreditationNumber}
                />
              )}
            </div>
          </DetailSection>

          {/* Document */}

          {documentId && (
            <DetailSection
              icon={FileText}
              title="Source document"
              description="Laboratory report associated with this measurement."
            >
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Document ID
                </p>

                <p className="mt-2 break-all font-mono text-sm font-semibold text-slate-700">
                  {documentId}
                </p>
              </div>
            </DetailSection>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* UI Components                                                              */
/* ========================================================================== */

function SectionHeader({ icon: Icon, title, description }) {
  return (
    <div className="border-b border-slate-100 bg-emerald-50/25 px-5 py-5 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-950">{title}</h2>

          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

function WorkflowStep({
  number,
  title,
  description,
  active = false,
  completed = false,
}) {
  return (
    <div
      className={[
        "rounded-xl border p-4",
        completed
          ? "border-emerald-100 bg-emerald-50"
          : active
            ? "border-emerald-200 bg-white shadow-sm"
            : "border-slate-100 bg-slate-50",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
            completed || active
              ? "bg-emerald-600 text-white"
              : "bg-white text-slate-400",
          ].join(" ")}
        >
          {completed ? <CheckCircle2 className="h-4 w-4" /> : number}
        </div>

        <div>
          <p className="text-sm font-bold text-slate-900">{title}</p>

          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

function FormSection({ title, description, children }) {
  return (
    <section>
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-950">{title}</h3>

        {description && (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        )}
      </div>

      {children}
    </section>
  );
}

function ChecklistItem({ text }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-white px-3 py-2.5">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

      <span className="text-sm text-slate-600">{text}</span>
    </div>
  );
}

function StatusMessage({ type, children }) {
  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={[
        "mt-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        isSuccess
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : "border-rose-100 bg-rose-50 text-rose-700",
      ].join(" ")}
    >
      {isSuccess ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      )}

      <span className="leading-6">{children}</span>
    </div>
  );
}

function HistoryMetric({ label, value, unit }) {
  const hasValue = value !== null && value !== undefined && value !== "";

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-slate-800">
        {hasValue ? value : "—"}

        {hasValue && unit && (
          <span className="ml-1 text-[10px] font-medium text-slate-400">
            {unit}
          </span>
        )}
      </p>
    </div>
  );
}

function DetailSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Icon className="h-4 w-4" />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>

            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function DetailCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <Icon className="h-4 w-4 text-emerald-600" />

      <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold text-slate-800">{value || "—"}</p>
    </div>
  );
}

function DetailValue({ label, value, unit, badge }) {
  const hasValue = value !== null && value !== undefined && value !== "";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      {badge ? (
        <span
          className={[
            "mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold",
            badge === "success"
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-200 text-slate-600",
          ].join(" ")}
        >
          {value}
        </span>
      ) : (
        <p className="mt-1 text-sm font-bold text-slate-800">
          {hasValue ? value : "—"}

          {hasValue && unit && (
            <span className="ml-1 text-xs font-medium text-slate-400">
              {unit}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function EmptyHistory() {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-emerald-50/20 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-500 shadow-sm">
        <History className="h-6 w-6" />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-950">
        No measurements yet
      </h3>

      <p className="mt-2 max-w-md text-sm text-slate-500">
        Your submitted facility measurements will appear here.
      </p>
    </div>
  );
}

function InputField({
  label,
  suffix,
  type = "text",
  step,
  min,
  max,
  required = true,
  value,
  onChange,
  placeholder = "",
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
        {label}

        {required && <span className="ml-1 text-emerald-500">*</span>}
      </span>

      <div className="relative">
        <input
          type={type}
          step={step}
          min={min}
          max={max}
          required={required}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={[
            "min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition",
            "hover:border-slate-300",
            "focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10",
            suffix ? "pr-20" : "",
          ].join(" ")}
        />

        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function SelectField({ label, value, onChange, options, required = false }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
        {label}

        {required && <span className="ml-1 text-emerald-500">*</span>}
      </span>

      <select
        required={required}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 outline-none transition hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option
            key={optionValue}
            value={optionValue}
            disabled={required && optionValue === ""}
          >
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
