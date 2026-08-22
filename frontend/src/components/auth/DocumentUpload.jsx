// src/components/auth/DocumentUpload.jsx

import {
  useId,
  useRef,
  useState,
} from "react";

import {
  uploadDocument,
} from "../../services/document.service.js";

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
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-6 w-6"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 16V4m0 0 4 4m-4-4L8 8"
      />

      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"
      />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
      />

      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 2v6h6"
      />

      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 13h8M8 17h5"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 12 4 4L19 6"
      />
    </svg>
  );
}

function formatFileSize(bytes) {
  if (
    !Number.isFinite(bytes) ||
    bytes <= 0
  ) {
    return "";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(
      bytes / 1024
    ).toFixed(1)} KB`;
  }

  return `${(
    bytes /
    (1024 * 1024)
  ).toFixed(2)} MB`;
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

  const [
    isUploading,
    setIsUploading,
  ] = useState(false);

  const [
    progress,
    setProgress,
  ] = useState(0);

  const [
    uploadError,
    setUploadError,
  ] = useState("");

  const isBusy =
    disabled || isUploading;

  async function handleFileChange(
    event,
  ) {
    const file =
      event.target.files?.[0];

    /*
     * Reset native input so the same
     * file can be selected again.
     */
    event.target.value = "";

    if (!file || isBusy) {
      return;
    }

    setUploadError("");
    setProgress(0);

    try {
      setIsUploading(true);

      const uploadedDocument =
        await uploadDocument({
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

      setUploadError(
        uploadErr?.message ||
          "Unable to upload the document.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleChooseFile() {
    if (isBusy) {
      return;
    }

    inputRef.current?.click();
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

  const displayError =
    uploadError || error;

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-slate-800"
        >
          {label}

          <span
            aria-hidden="true"
            className="ml-1 text-red-600"
          >
            *
          </span>
        </label>

        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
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
          className="group flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200 transition group-hover:scale-105">
            <UploadIcon uploading={false} />
          </span>

          <span className="mt-4 text-sm font-semibold text-slate-800">
            Choose PDF document
          </span>

          <span className="mt-1 text-xs leading-5 text-slate-500">
            PDF only. Your document is uploaded securely.
          </span>
        </button>
      )}

      {isUploading && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
              <UploadIcon uploading />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                Uploading document
              </p>

              <p className="mt-0.5 text-xs text-slate-500">
                {progress}%
              </p>
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-emerald-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>
      )}

      {value && !isUploading && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
              <FileIcon />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {value.fileName ||
                    "Uploaded document"}
                </p>

                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <CheckIcon />
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                PDF
                {value.fileSize
                  ? ` · ${formatFileSize(
                      value.fileSize,
                    )}`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isBusy}
              className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {displayError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm leading-5 text-red-700"
        >
          {displayError}
        </p>
      )}

      {!value && !isUploading && (
        <p className="text-xs text-slate-400">
          Only the document metadata required by
          ReLeaf is submitted with your registration.
        </p>
      )}
    </div>
  );
}