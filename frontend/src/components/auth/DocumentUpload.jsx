// src/components/auth/DocumentUpload.jsx

import { useId, useRef, useState } from "react";
import { Check, FileText, ShieldCheck, UploadCloud, X } from "lucide-react";
import { uploadDocument } from "../../services/document.service.js";

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function UploadIcon({ uploading }) {
  if (uploading) {
    return (
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
      />
    );
  }

  return (
    <UploadCloud className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
  );
}

export default function DocumentUpload({
  role,
  purpose = "registration",
  label,
  description,
  value,
  onChange,
  error,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const inputId = useId();

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const isBusy = disabled || isUploading;
  const displayError = uploadError || error;

  async function handleFileChange(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || isBusy) {
      return;
    }

    setUploadError("");
    setProgress(0);

    try {
      setIsUploading(true);

      const uploadedDocument = await uploadDocument({
        file,
        role,
        purpose,
        onProgress: setProgress,
      });

      onChange({
        ...uploadedDocument,
        fileName: file.name,
        fileSize: file.size,
      });
    } catch (uploadErr) {
      setProgress(0);
      setUploadError(uploadErr?.message || "Unable to upload the document.");
    } finally {
      setIsUploading(false);
    }
  }

  function handleChooseFile() {
    if (!isBusy) {
      inputRef.current?.click();
    }
  }

  function handleRemove() {
    if (isBusy) {
      return;
    }

    setUploadError("");
    setProgress(0);
    onChange(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-slate-900"
        >
          {label}
          <span aria-hidden="true" className="ml-1 text-red-500">
            *
          </span>
        </label>

        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        disabled={isBusy}
        className="sr-only"
      />

      {!value && !isUploading && (
        <button
          type="button"
          onClick={handleChooseFile}
          disabled={isBusy}
          className="group relative flex min-h-56 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-linear-to-b from-white to-slate-50 px-6 py-8 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50/30 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-400/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-sm ring-1 ring-emerald-100 transition-all duration-300 group-hover:scale-105 group-hover:bg-emerald-100">
            <UploadIcon uploading={false} />
          </span>

          <span className="mt-4 text-sm font-semibold text-slate-900">
            Choose PDF document
          </span>

          <span className="mt-1.5 text-xs leading-5 text-slate-500">
            Click to browse and upload your document
          </span>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 shadow-sm ring-1 ring-slate-200">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            PDF only
            <span className="text-slate-300">•</span>
            Max 10 MB
          </span>
        </button>
      )}

      {isUploading && (
        <div
          className="overflow-hidden rounded-2xl border border-emerald-200 bg-linear-to-br from-emerald-50/80 to-white p-5 shadow-sm"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
              <UploadIcon uploading />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">
                  Uploading document
                </p>

                <span className="text-sm font-bold tabular-nums text-emerald-700">
                  {progress}%
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Please keep this window open while the document is uploaded.
              </p>
            </div>
          </div>

          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-emerald-100"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={progress}
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>Uploading securely</span>
            <span>{progress === 100 ? "Processing..." : "In progress"}</span>
          </div>
        </div>
      )}

      {value && !isUploading && (
        <div className="group rounded-2xl border border-emerald-200 bg-linear-to-br from-emerald-50/70 to-white p-4 shadow-sm transition-all duration-200 hover:shadow-md">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {value.fileName || "Uploaded document"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    PDF
                    {value.fileSize
                      ? ` • ${formatFileSize(value.fileSize)}`
                      : ""}
                  </p>
                </div>

                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm"
                  aria-label="Upload complete"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Document uploaded securely
              </div>
            </div>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isBusy}
              aria-label="Remove uploaded document"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-700"
        >
          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
          <span>{displayError}</span>
        </div>
      )}

      {!value && !isUploading && (
        <div className="flex items-start gap-2 text-xs leading-5 text-slate-400">
          <ShieldCheck
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          />
          <p>
            Only the document metadata required by ReLeaf is submitted with your
            registration.
          </p>
        </div>
      )}
    </div>
  );
}
