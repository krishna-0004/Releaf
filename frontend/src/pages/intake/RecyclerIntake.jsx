// src/pages/intake/RecyclerIntake.jsx

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileBarChart2,
  FileText,
  FlaskConical,
  History,
  PackageCheck,
  Plus,
  Save,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import OperationalDocumentUpload from "../../components/intake/OperationalDocumentUpload.jsx";
import ExtractionStatus from "../../components/intake/ExtractionStatus.jsx";

import {
  createRecyclerProduct,
  getRecyclerProduct,
  getRecyclerProducts,
} from "../../services/intake.service.js";

import {
  prepareRecyclerCoA,
  uploadOperationalPdf,
} from "../../services/document.service.js";

const INITIAL_FORM = {
  productType: "ammonium_sulphate",
  batchNumber: "",
  batchQuantityTonnes: "",
  availabilityPeriodDays: "",
  productionDate: "",
  offerPricePerTonne: "",
  ammoniacalNitrogenPercent: "",
  moisturePercent: "",
  sulphurPercent: "",
  freeAcidityPercent: "",
};

function unwrapResponse(result) {
  return result?.data || result;
}

function getApiErrorMessage(error, fallbackMessage) {
  return (
    error?.response?.data?.message ||
    error?.data?.message ||
    error?.message ||
    fallbackMessage
  );
}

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

function parsePositiveInteger(value, fieldName) {
  const number = parseRequiredNumber(value, fieldName);

  if (!Number.isInteger(number)) {
    throw new Error(`${fieldName} must be a whole number.`);
  }

  if (number <= 0) {
    throw new Error(`${fieldName} must be greater than 0.`);
  }

  return number;
}

function parseOptionalPercentage(value, fieldName) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  if (number < 0 || number > 100) {
    throw new Error(`${fieldName} must be between 0 and 100.`);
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

function getDocumentId(result) {
  const data = unwrapResponse(result);

  return (
    data?.documentId ||
    data?.document?._id ||
    data?.document?.id ||
    data?._id ||
    data?.id ||
    result?.documentId ||
    result?.document?._id ||
    result?._id ||
    null
  );
}

function normalizeParameterName(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function findParameter(parameters = [], keywords = []) {
  if (!Array.isArray(parameters)) return "";

  const parameter = parameters.find((item) => {
    const name = normalizeParameterName(item?.parameter);

    return keywords.some((keyword) =>
      name.includes(normalizeParameterName(keyword)),
    );
  });

  if (!parameter) return "";

  return parameter.value !== null &&
    parameter.value !== undefined &&
    parameter.value !== ""
    ? String(parameter.value)
    : "";
}

function getExtractionFields(result) {
  const data = unwrapResponse(result);

  const rawFields =
    data?.extraction?.fields ||
    data?.document?.extraction?.fields ||
    data?.fields ||
    {};

  const normalized = data?.normalized || {};

  const parameters = rawFields?.parameters || normalized?.parameters || [];

  const batchNumber =
    rawFields?.batch_number ??
    rawFields?.batchNumber ??
    normalized?.batchNumber ??
    "";

  const batchQuantity =
    rawFields?.quantity ??
    rawFields?.batch_quantity ??
    rawFields?.batchQuantity ??
    normalized?.batchQuantity ??
    "";

  const productionDate =
    rawFields?.production_date ??
    rawFields?.productionDate ??
    rawFields?.manufacturing_date ??
    rawFields?.manufacturingDate ??
    normalized?.productionDate ??
    "";

  const ammoniacalN =
    rawFields?.ammoniacal_nitrogen ??
    rawFields?.ammoniacalN ??
    normalized?.ammoniacalN ??
    findParameter(parameters, ["ammoniacal nitrogen", "ammoniacal n"]);

  const moisture =
    rawFields?.moisture ??
    rawFields?.moisture_content ??
    normalized?.moisture ??
    findParameter(parameters, ["moisture content", "moisture"]);

  const sulphur =
    rawFields?.sulphur ??
    rawFields?.sulfur ??
    rawFields?.total_sulphur ??
    normalized?.sulphur ??
    findParameter(parameters, [
      "total sulphur",
      "sulphur",
      "total sulfur",
      "sulfur",
    ]);

  const freeAcidity =
    rawFields?.free_acidity ??
    rawFields?.freeAcidity ??
    normalized?.freeAcidity ??
    findParameter(parameters, ["free acidity"]);

  return {
    batchNumber:
      batchNumber !== null && batchNumber !== undefined
        ? String(batchNumber)
        : "",

    batchQuantity:
      batchQuantity !== null && batchQuantity !== undefined
        ? String(batchQuantity)
        : "",

    productionDate: normalizeDate(productionDate),

    ammoniacalN:
      ammoniacalN !== null && ammoniacalN !== undefined
        ? String(ammoniacalN)
        : "",

    moisture:
      moisture !== null && moisture !== undefined ? String(moisture) : "",

    sulphur: sulphur !== null && sulphur !== undefined ? String(sulphur) : "",

    freeAcidity:
      freeAcidity !== null && freeAcidity !== undefined
        ? String(freeAcidity)
        : "",
  };
}

function normalizeHistoryItem(item) {
  const productOffer = item?.productOffer || item?.product || item || {};

  const quality = productOffer?.quality || item?.quality || {};

  return {
    id: item?._id || item?.id || item?.listingId || null,

    listingId: item?.listingId || item?._id || item?.id || null,

    listingType: item?.listingType || "recycler_product",

    status: item?.status || "active",

    batchNumber: productOffer?.batchNumber || "—",

    productType: productOffer?.productType || "—",

    quantity:
      productOffer?.originalQuantityTonnes ??
      productOffer?.batchQuantityTonnes ??
      productOffer?.quantity ??
      null,

    availableQuantityKgPerDay:
      productOffer?.availableQuantityKgPerDay ?? null,

    productionDate: productOffer?.productionDate || null,

    availabilityPeriodDays: productOffer?.availabilityPeriodDays ?? null,

    offerPricePerKg: productOffer?.offerPricePerKg ?? null,

    offerPricePerTonne:
      productOffer?.originalPricePerTonne ??
      productOffer?.offerPricePerTonne ??
      null,

    ammoniacalNitrogenPercent:
      quality?.ammoniacalNitrogenPercent ??
      productOffer?.ammoniacalNitrogenPercent ??
      null,

    moisturePercent:
      quality?.moisturePercent ?? productOffer?.moisturePercent ?? null,

    sulphurPercent:
      quality?.sulphurPercent ?? productOffer?.sulphurPercent ?? null,

    freeAcidityPercent:
      quality?.freeAcidityPercent ?? productOffer?.freeAcidityPercent ?? null,

    fcoStatus:
      quality?.fcoStatus ||
      productOffer?.fcoQuality?.status ||
      item?.fcoQuality?.status ||
      "processing",

    certificateOfAnalysisDocumentId:
      productOffer?.certificateOfAnalysisDocumentId ||
      item?.certificateOfAnalysisDocumentId ||
      null,

    validFrom: item?.validFrom || null,

    createdAt: item?.createdAt || null,

    updatedAt: item?.updatedAt || null,
  };
}

function extractHistoryItems(result) {
  const data = unwrapResponse(result);

  const items =
    data?.items ||
    data?.data?.items ||
    result?.items ||
    result?.data?.items ||
    [];

  if (!Array.isArray(items)) {
    return [];
  }

  return items.map(normalizeHistoryItem);
}

function getPagination(result) {
  const data = unwrapResponse(result);

  return (
    data?.pagination ||
    data?.data?.pagination ||
    result?.pagination ||
    result?.data?.pagination ||
    null
  );
}

function createHistoryItem(result, payload) {
  const data = unwrapResponse(result);

  const product =
    data?.product ||
    data?.listing ||
    data?.data?.product ||
    data?.data?.listing ||
    data;

  if (product?.productOffer || product?.listingType) {
    return normalizeHistoryItem(product);
  }

  return {
    id:
      product?._id ||
      product?.id ||
      product?.listingId ||
      `${payload.batchNumber}-${Date.now()}`,

    listingId:
      product?.listingId ||
      product?._id ||
      product?.id ||
      `${payload.batchNumber}-${Date.now()}`,

    listingType: product?.listingType || "recycler_product",

    status: product?.status || "active",

    batchNumber: product?.batchNumber || payload.batchNumber,

    productType: product?.productType || payload.productType,

    quantity: product?.batchQuantityTonnes ?? payload.batchQuantityTonnes,

    productionDate: product?.productionDate || payload.productionDate,

    availabilityPeriodDays:
      product?.availabilityPeriodDays ?? payload.availabilityPeriodDays,

    offerPricePerTonne:
      product?.originalPricePerTonne ??
      product?.offerPricePerTonne ??
      payload.offerPricePerTonne,

    ammoniacalNitrogenPercent:
      product?.quality?.ammoniacalNitrogenPercent ??
      product?.ammoniacalNitrogenPercent ??
      payload.ammoniacalNitrogenPercent ??
      null,

    moisturePercent:
      product?.quality?.moisturePercent ??
      product?.moisturePercent ??
      payload.moisturePercent ??
      null,

    sulphurPercent:
      product?.quality?.sulphurPercent ??
      product?.sulphurPercent ??
      payload.sulphurPercent ??
      null,

    freeAcidityPercent:
      product?.quality?.freeAcidityPercent ??
      product?.freeAcidityPercent ??
      payload.freeAcidityPercent ??
      null,

    certificateOfAnalysisDocumentId:
      product?.certificateOfAnalysisDocumentId ||
      payload.certificateOfAnalysisDocumentId ||
      null,

    createdAt: product?.createdAt || new Date().toISOString(),

    fcoStatus:
      product?.quality?.fcoStatus ||
      product?.fcoQuality?.status ||
      "processing",
  };
}

export default function RecyclerIntake() {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [documentId, setDocumentId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [extractionStatus, setExtractionStatus] = useState("idle");
  const [isProcessingDocument, setIsProcessingDocument] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [success, setSuccess] = useState("");
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);

  const isBusy = isProcessingDocument || isSubmitting;

  const formProgress = useMemo(() => {
    const fields = [
      documentId,
      form.batchNumber,
      form.batchQuantityTonnes,
      form.productionDate,
      form.offerPricePerTonne,
      form.availabilityPeriodDays,
      form.ammoniacalNitrogenPercent,
      form.moisturePercent,
      form.sulphurPercent,
    ];

    const completed = fields.filter(Boolean).length;

    return Math.round((completed / fields.length) * 100);
  }, [documentId, form]);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      setIsLoadingHistory(true);
      setHistoryError("");

      const result = await getRecyclerProducts({
        page: 1,
        limit: 10,
      });

      setHistory(extractHistoryItems(result));
      setPagination(getPagination(result));
    } catch (requestError) {
      console.error("Unable to load recycler product history:", requestError);

      setHistory([]);
      setHistoryError(
        getApiErrorMessage(
          requestError,
          "Unable to load product report history.",
        ),
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }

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
    setExtractionStatus("idle");

    setForm((current) => ({
      ...current,
      batchNumber: "",
      batchQuantityTonnes: "",
      productionDate: "",
      ammoniacalNitrogenPercent: "",
      moisturePercent: "",
      sulphurPercent: "",
      freeAcidityPercent: "",
    }));
  }

  async function handleExtract() {
    if (!file) {
      setError("Please upload the Certificate of Analysis first.");
      return;
    }

    if (!(file instanceof File)) {
      setError("Please select a valid PDF file.");
      return;
    }

    try {
      setIsProcessingDocument(true);
      setError("");
      setSuccess("");
      setProgress(0);
      setExtractionStatus("loading");

      const upload = await uploadOperationalPdf(
        file,
        "certificate_of_analysis",
        setProgress,
      );

      const result = await prepareRecyclerCoA(upload);

      const id = getDocumentId(result);

      if (!id) {
        throw new Error(
          "CoA processing completed but no document ID was returned.",
        );
      }

      const fields = getExtractionFields(result);

      setDocumentId(id);

      setForm((current) => ({
        ...current,
        batchNumber: fields.batchNumber || current.batchNumber,
        batchQuantityTonnes:
          fields.batchQuantity || current.batchQuantityTonnes,
        productionDate: fields.productionDate || current.productionDate,
        ammoniacalNitrogenPercent:
          fields.ammoniacalN || current.ammoniacalNitrogenPercent,
        moisturePercent: fields.moisture || current.moisturePercent,
        sulphurPercent: fields.sulphur || current.sulphurPercent,
        freeAcidityPercent: fields.freeAcidity || current.freeAcidityPercent,
      }));

      setProgress(100);
      setExtractionStatus("success");
    } catch (requestError) {
      console.error("COA extraction failed:", requestError);

      setDocumentId(null);
      setExtractionStatus("error");

      setError(
        getApiErrorMessage(
          requestError,
          "Unable to extract the Certificate of Analysis.",
        ),
      );
    } finally {
      setIsProcessingDocument(false);
    }
  }

  function buildPayload() {
    if (!documentId) {
      throw new Error("Upload and process the Certificate of Analysis first.");
    }

    if (!form.batchNumber.trim()) {
      throw new Error("Batch number is required.");
    }

    if (!form.productionDate) {
      throw new Error("Production date is required.");
    }

    const batchQuantityTonnes = parseRequiredNumber(
      form.batchQuantityTonnes,
      "Batch quantity",
    );

    const availabilityPeriodDays = parsePositiveInteger(
      form.availabilityPeriodDays,
      "Availability period",
    );

    const offerPricePerTonne = parseRequiredNumber(
      form.offerPricePerTonne,
      "Offer price",
    );

    if (batchQuantityTonnes <= 0) {
      throw new Error("Batch quantity must be greater than 0.");
    }

    if (availabilityPeriodDays > 3650) {
      throw new Error("Availability period cannot exceed 3650 days.");
    }

    if (offerPricePerTonne <= 0) {
      throw new Error("Offer price must be greater than 0.");
    }

    const ammoniacalNitrogenPercent = parseOptionalPercentage(
      form.ammoniacalNitrogenPercent,
      "Ammoniacal nitrogen",
    );

    const moisturePercent = parseOptionalPercentage(
      form.moisturePercent,
      "Moisture",
    );

    const sulphurPercent = parseOptionalPercentage(
      form.sulphurPercent,
      "Sulphur",
    );

    const freeAcidityPercent = parseOptionalPercentage(
      form.freeAcidityPercent,
      "Free acidity",
    );

    if (form.productType === "ammonium_sulphate") {
      if (
        ammoniacalNitrogenPercent === undefined ||
        moisturePercent === undefined ||
        sulphurPercent === undefined
      ) {
        throw new Error(
          "Ammoniacal nitrogen, moisture, and sulphur are required for ammonium sulphate.",
        );
      }
    }

    const payload = {
      productType: form.productType,
      batchNumber: form.batchNumber.trim().toUpperCase(),
      batchQuantityTonnes,
      availabilityPeriodDays,
      productionDate: form.productionDate,
      offerPricePerTonne,
      certificateOfAnalysisDocumentId: documentId,
    };

    if (ammoniacalNitrogenPercent !== undefined) {
      payload.ammoniacalNitrogenPercent = ammoniacalNitrogenPercent;
    }

    if (moisturePercent !== undefined) {
      payload.moisturePercent = moisturePercent;
    }

    if (sulphurPercent !== undefined) {
      payload.sulphurPercent = sulphurPercent;
    }

    if (freeAcidityPercent !== undefined) {
      payload.freeAcidityPercent = freeAcidityPercent;
    }

    return payload;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = buildPayload();

      setIsSubmitting(true);

      const result = await createRecyclerProduct(payload);

      const createdItem = createHistoryItem(result, payload);

      setSuccess("Product batch created successfully.");

      setFile(null);
      setForm(INITIAL_FORM);
      setDocumentId(null);
      setExtractionStatus("idle");
      setProgress(0);

      if (createdItem?.id) {
        setHistory((current) => {
          const exists = current.some(
            (item) =>
              item.id === createdItem.id ||
              item.listingId === createdItem.listingId,
          );

          if (exists) {
            return current;
          }

          return [createdItem, ...current];
        });
      }

      await loadHistory();
    } catch (requestError) {
      console.error("Product creation failed:", requestError);

      setError(
        getApiErrorMessage(
          requestError,
          "Unable to create the product batch.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleViewDetails(item) {
    const listingId = item?.id || item?.listingId;

    if (!listingId) {
      setHistoryError("Product listing ID is unavailable.");
      return;
    }

    try {
      setIsLoadingDetails(true);
      setHistoryError("");

      const result = await getRecyclerProduct(listingId);

      const data = unwrapResponse(result);

      const listing =
        data?.item ||
        data?.listing ||
        data?.product ||
        data?.data?.item ||
        data?.data?.listing ||
        data?.data?.product ||
        data;

      setSelectedReport(normalizeHistoryItem(listing));
    } catch (requestError) {
      console.error("Unable to load recycler product details:", requestError);

      setHistoryError(
        getApiErrorMessage(
          requestError,
          "Unable to load product batch details.",
        ),
      );
    } finally {
      setIsLoadingDetails(false);
    }
  }

  return (
    <WorkspaceLayout role="recycler">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-sky-500 via-cyan-400 to-blue-500" />

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700">
                <FlaskConical className="h-3.5 w-3.5" />
                PRODUCT DATA INTAKE
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Add a new product batch
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                Upload your Certificate of Analysis, review the extracted
                quality values, and create a marketplace-ready product batch.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <HeaderStat
                icon={FileText}
                label="CoA status"
                value={documentId ? "Verified" : "Pending"}
              />

              <HeaderStat
                icon={ClipboardList}
                label="Form progress"
                value={`${formProgress}%`}
              />
            </div>
          </div>
        </header>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <div className="space-y-6">
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <SectionHeader
                icon={UploadCloud}
                title="Certificate of Analysis"
                description="Upload the official CoA PDF for automated extraction of batch and quality data."
              />

              <div className="p-5 sm:p-6">
                <OperationalDocumentUpload
                  file={file}
                  onChange={handleFileChange}
                  loading={isProcessingDocument}
                  progress={progress}
                  label="Upload CoA document"
                  description="PDF format only. Extracted values will be available for review."
                />

                <div className="mt-4">
                  <ExtractionStatus status={extractionStatus} />
                </div>

                {error && <StatusMessage type="error">{error}</StatusMessage>}

                {!documentId && (
                  <button
                    type="button"
                    disabled={isBusy || !file}
                    onClick={handleExtract}
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-sky-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isProcessingDocument ? (
                      <LoaderCircleIcon />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}

                    {isProcessingDocument
                      ? "Extracting CoA data..."
                      : "Extract CoA values"}
                  </button>
                )}

                {documentId && (
                  <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-emerald-800">
                        CoA processed successfully
                      </p>

                      <p className="mt-0.5 text-xs text-emerald-700">
                        Review the extracted values before creating the batch.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-100">
                  <FileBarChart2 className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Quality verification
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Extracted values can be reviewed and corrected before
                    submission.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <QualityPoint
                  number="01"
                  text="Upload a valid Certificate of Analysis."
                />

                <QualityPoint
                  number="02"
                  text="Review the extracted batch and quality data."
                />

                <QualityPoint
                  number="03"
                  text="Add marketplace availability and pricing details."
                />
              </div>
            </section>
          </div>

          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <PackageCheck className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Product batch details
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Confirm extracted information and add listing details.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-8 p-5 sm:p-6">
              <FormSection
                icon={PackageCheck}
                title="Batch information"
                description="Basic information about the recovered product."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Product type"
                    value={form.productType}
                    onChange={(value) => updateField("productType", value)}
                    options={[
                      ["ammonium_sulphate", "Ammonium Sulphate"],
                      ["cbg", "CBG"],
                      ["fom", "FOM"],
                    ]}
                  />

                  <InputField
                    label="Batch number"
                    placeholder="Example: AS-2026-001"
                    value={form.batchNumber}
                    onChange={(value) => updateField("batchNumber", value)}
                  />

                  <InputField
                    label="Batch quantity"
                    suffix="tonnes"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.batchQuantityTonnes}
                    onChange={(value) =>
                      updateField("batchQuantityTonnes", value)
                    }
                  />

                  <InputField
                    label="Production date"
                    type="date"
                    value={form.productionDate}
                    onChange={(value) => updateField("productionDate", value)}
                  />
                </div>
              </FormSection>

              <FormSection
                icon={FlaskConical}
                title="Quality parameters"
                description="Values extracted from the Certificate of Analysis."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <InputField
                    label="Ammoniacal nitrogen"
                    suffix="%"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    required={form.productType === "ammonium_sulphate"}
                    value={form.ammoniacalNitrogenPercent}
                    onChange={(value) =>
                      updateField("ammoniacalNitrogenPercent", value)
                    }
                  />

                  <InputField
                    label="Moisture"
                    suffix="%"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    required={form.productType === "ammonium_sulphate"}
                    value={form.moisturePercent}
                    onChange={(value) => updateField("moisturePercent", value)}
                  />

                  <InputField
                    label="Sulphur"
                    suffix="%"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    required={form.productType === "ammonium_sulphate"}
                    value={form.sulphurPercent}
                    onChange={(value) => updateField("sulphurPercent", value)}
                  />

                  <InputField
                    label="Free acidity"
                    suffix="%"
                    type="number"
                    min="0"
                    max="100"
                    step="0.001"
                    required={false}
                    value={form.freeAcidityPercent}
                    onChange={(value) =>
                      updateField("freeAcidityPercent", value)
                    }
                  />
                </div>
              </FormSection>

              <FormSection
                icon={CalendarDays}
                title="Marketplace availability"
                description="Set availability duration and your product offer price."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <InputField
                    label="Offer price"
                    suffix="₹ / tonne"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.offerPricePerTonne}
                    onChange={(value) =>
                      updateField("offerPricePerTonne", value)
                    }
                  />

                  <InputField
                    label="Availability period"
                    suffix="days"
                    type="number"
                    min="1"
                    max="3650"
                    step="1"
                    placeholder="30"
                    value={form.availabilityPeriodDays}
                    onChange={(value) =>
                      updateField("availabilityPeriodDays", value)
                    }
                  />
                </div>
              </FormSection>

              {error && <StatusMessage type="error">{error}</StatusMessage>}

              {success && (
                <StatusMessage type="success">{success}</StatusMessage>
              )}

              <button
                type="submit"
                disabled={isBusy || !documentId}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-slate-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <LoaderCircleIcon />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSubmitting
                  ? "Creating product batch..."
                  : "Create product batch"}
              </button>
            </div>
          </form>
        </div>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <History className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Product report history
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Your previously created product batches and their quality
                  verification status.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={loadHistory}
                disabled={isLoadingHistory}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoadingHistory ? <LoaderCircleIcon /> : <History className="h-3.5 w-3.5" />}
                Refresh
              </button>

              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                {isLoadingHistory
                  ? "Loading reports..."
                  : `${pagination?.total ?? history.length} reports loaded`}
              </span>
            </div>
          </div>

          {historyError && (
            <div className="px-5 pt-5 sm:px-6">
              <StatusMessage type="error">{historyError}</StatusMessage>
            </div>
          )}

          {isLoadingHistory ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <LoaderCircleIcon />
              </div>

              <h3 className="mt-5 text-sm font-bold text-slate-900">
                Loading product reports
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Fetching your previously created product batches.
              </p>
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <FileBarChart2 className="h-6 w-6" />
              </div>

              <h3 className="mt-5 text-sm font-bold text-slate-900">
                No product reports yet
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Once you create a product batch, its report and quality status
                will appear here.
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
                <Plus className="h-3.5 w-3.5" />
                Create your first product batch
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <TableHead>Batch</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Production date</TableHead>
                    <TableHead>FCO status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Action</TableHead>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr
                      key={item.id || item.listingId}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                            <PackageCheck className="h-4 w-4" />
                          </div>

                          <div>
                            <span className="block text-sm font-bold text-slate-900">
                              {item.batchNumber}
                            </span>

                            {item.listingId && (
                              <span className="mt-0.5 block text-[10px] font-medium text-slate-400">
                                {item.listingId}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-700 sm:px-6">
                        {formatProductType(item.productType)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {item.quantity !== null
                          ? `${formatNumber(item.quantity)} tonnes`
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {formatDate(item.productionDate)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <FcoStatus status={item.fcoStatus} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500 sm:px-6">
                        {formatDate(item.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <button
                          type="button"
                          disabled={isLoadingDetails}
                          onClick={() => handleViewDetails(item)}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-all duration-200 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isLoadingDetails ? (
                            <LoaderCircleIcon />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}

                          {isLoadingDetails ? "Loading..." : "View details"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedReport && (
          <ProductReportDetailsModal
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
          />
        )}
      </div>
    </WorkspaceLayout>
  );
}

function SectionHeader({ icon: Icon, title, description }) {
  return (
    <div className="border-b border-slate-100 bg-sky-50/25 px-5 py-5 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-950">{title}</h2>

          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

function HeaderStat({ icon: Icon, label, value }) {
  return (
    <div className="min-w-30 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="h-3.5 w-3.5" />

        <span className="text-[10px] font-bold uppercase tracking-[0.12em]">
          {label}
        </span>
      </div>

      <p className="mt-2 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}

function QualityPoint({ number, text }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-sky-600 shadow-sm ring-1 ring-slate-100">
        {number}
      </div>

      <p className="text-xs leading-5 text-slate-600">{text}</p>
    </div>
  );
}

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section>
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <Icon className="h-4 w-4" />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>

          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

function StatusMessage({ type, children }) {
  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={[
        "mt-4 flex items-start gap-3 rounded-2xl border p-4 text-sm",
        isSuccess
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : "border-rose-100 bg-rose-50 text-rose-700",
      ].join(" ")}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-5 w-5 shrink-0" />
      ) : (
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
      )}

      <span>{children}</span>
    </div>
  );
}

function TableHead({ children }) {
  return (
    <th className="whitespace-nowrap px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:px-6">
      {children}
    </th>
  );
}

function FcoStatus({ status }) {
  const normalized = String(status || "processing")
    .toLowerCase()
    .replaceAll("_", " ");

  const styles = {
    approved: "border-emerald-100 bg-emerald-50 text-emerald-700",
    passed: "border-emerald-100 bg-emerald-50 text-emerald-700",
    active: "border-sky-100 bg-sky-50 text-sky-700",
    failed: "border-rose-100 bg-rose-50 text-rose-700",
    rejected: "border-rose-100 bg-rose-50 text-rose-700",
    processing: "border-sky-100 bg-sky-50 text-sky-700",
    pending: "border-amber-100 bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={[
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
        styles[normalized] || styles.processing,
      ].join(" ")}
    >
      {normalized}
    </span>
  );
}

function ProductReportDetailsModal({ report, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-report-title"
      onMouseDown={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <PackageCheck className="h-6 w-6" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="product-report-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Product batch details
                </h2>

                <FcoStatus status={report.fcoStatus} />
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Complete product and quality verification information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-6 sm:px-7">
          <DetailSection
            icon={PackageCheck}
            title="Batch overview"
            description="Basic information about this recovered product batch."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailCard
                label="Batch number"
                value={report.batchNumber}
                highlight
              />

              <DetailCard
                label="Product type"
                value={formatProductType(report.productType)}
              />

              <DetailCard
                label="Batch quantity"
                value={
                  report.quantity !== null
                    ? `${formatNumber(report.quantity)} tonnes`
                    : "—"
                }
              />

              <DetailCard
                label="Production date"
                value={formatDate(report.productionDate)}
              />

              <DetailCard
                label="Listing status"
                value={formatProductType(report.status)}
              />

              <DetailCard
                label="Created on"
                value={formatDate(report.createdAt)}
              />
            </div>
          </DetailSection>

          <DetailSection
            icon={FlaskConical}
            title="Quality parameters"
            description="Values extracted from the Certificate of Analysis."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailCard
                label="Ammoniacal nitrogen"
                value={
                  report.ammoniacalNitrogenPercent !== null &&
                  report.ammoniacalNitrogenPercent !== undefined
                    ? `${report.ammoniacalNitrogenPercent}%`
                    : "Not available"
                }
              />

              <DetailCard
                label="Moisture"
                value={
                  report.moisturePercent !== null &&
                  report.moisturePercent !== undefined
                    ? `${report.moisturePercent}%`
                    : "Not available"
                }
              />

              <DetailCard
                label="Sulphur"
                value={
                  report.sulphurPercent !== null &&
                  report.sulphurPercent !== undefined
                    ? `${report.sulphurPercent}%`
                    : "Not available"
                }
              />

              <DetailCard
                label="Free acidity"
                value={
                  report.freeAcidityPercent !== null &&
                  report.freeAcidityPercent !== undefined
                    ? `${report.freeAcidityPercent}%`
                    : "Not available"
                }
              />

              <DetailCard
                label="FCO quality status"
                value={<FcoStatus status={report.fcoStatus} />}
              />
            </div>
          </DetailSection>

          <DetailSection
            icon={CalendarDays}
            title="Marketplace availability"
            description="Pricing and product availability configuration."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailCard
                label="Offer price"
                value={
                  report.offerPricePerTonne !== null &&
                  report.offerPricePerTonne !== undefined
                    ? `${formatCurrency(report.offerPricePerTonne)} / tonne`
                    : "Not available"
                }
              />

              <DetailCard
                label="Daily available quantity"
                value={
                  report.availableQuantityKgPerDay !== null &&
                  report.availableQuantityKgPerDay !== undefined
                    ? `${formatNumber(
                        report.availableQuantityKgPerDay,
                      )} kg / day`
                    : "Not available"
                }
              />

              <DetailCard
                label="Availability period"
                value={
                  report.availabilityPeriodDays
                    ? `${report.availabilityPeriodDays} days`
                    : "Not available"
                }
              />

              <DetailCard
                label="Valid from"
                value={formatDate(report.validFrom)}
              />

              <DetailCard
                label="Certificate of Analysis"
                value={
                  report.certificateOfAnalysisDocumentId
                    ? "Document linked"
                    : "Not available"
                }
              />
            </div>
          </DetailSection>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-xs text-slate-500">
            Listing ID:{" "}
            <span className="font-semibold text-slate-700">
              {report.listingId || report.id}
            </span>
          </p>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Close details
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailSection({ icon: Icon, title, description, children }) {
  return (
    <section className="border-b border-slate-100 py-6 first:pt-0 last:border-b-0 last:pb-0">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>

          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

function DetailCard({ label, value, highlight = false }) {
  return (
    <div
      className={[
        "rounded-2xl border p-4",
        highlight
          ? "border-sky-100 bg-sky-50/60"
          : "border-slate-100 bg-slate-50/60",
      ].join(" ")}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>

      <div
        className={[
          "mt-2 text-sm font-bold",
          highlight ? "text-sky-700" : "text-slate-800",
        ].join(" ")}
      >
        {value || "—"}
      </div>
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
  placeholder,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">
        {label}

        {required && <span className="ml-1 text-sky-500">*</span>}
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
            "min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition-all duration-200",
            "placeholder:text-slate-300",
            "hover:border-slate-300",
            "focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10",
            suffix ? "pr-24" : "",
          ].join(" ")}
        />

        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[10px] font-semibold text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">
        {label}
      </span>

      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 outline-none transition-all duration-200 hover:border-slate-300 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function formatProductType(value) {
  if (!value) return "—";

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value) {
  if (!value) return "—";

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
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(number);
}

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(number);
}

function LoaderCircleIcon() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        className="stroke-current opacity-25"
        strokeWidth="3"
      />

      <path
        d="M21 12a9 9 0 0 0-9-9"
        className="stroke-current"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}