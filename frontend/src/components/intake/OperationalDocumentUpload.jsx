// frontend/src/components/intake/OperationalDocumentUpload.jsx

import {
  FileCheck2,
  FileText,
  LoaderCircle,
  UploadCloud,
  X,
} from "lucide-react";

const MAX_PROGRESS = 100;

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 MB";
  }

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function clampProgress(progress) {
  const value = Number(progress);

  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(MAX_PROGRESS, Math.max(0, value));
}

export default function OperationalDocumentUpload({
  file,
  onChange,
  loading = false,
  progress = 0,
  label,
  description,
}) {
  const normalizedProgress = clampProgress(progress);

  function handleChange(event) {
    const selectedFile = event.target.files?.[0] ?? null;

    onChange(selectedFile);
    event.target.value = "";
  }

  function handleRemove() {
    if (!loading) {
      onChange(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <FileText className="h-5 w-5" strokeWidth={2} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-950">{label}</h2>

          {description && (
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {!file ? (
        <label
          className={[
            "group mt-5 flex min-h-44 cursor-pointer flex-col items-center justify-center",
            "rounded-2xl border border-dashed border-slate-300",
            "bg-slate-50/70 px-5 text-center",
            "transition-all duration-200",
            "hover:border-emerald-400 hover:bg-emerald-50/40",
            "focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20",
            loading ? "pointer-events-none opacity-60" : "",
          ].join(" ")}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:text-emerald-600 group-hover:shadow">
            <UploadCloud className="h-6 w-6" strokeWidth={1.8} />
          </div>

          <span className="mt-3 text-sm font-semibold text-slate-800">
            Choose a PDF document
          </span>

          <span className="mt-1 text-xs text-slate-500">
            Click to browse files from your device
          </span>

          <span className="mt-3 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-500 shadow-sm">
            PDF only
          </span>

          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={loading}
            onChange={handleChange}
          />
        </label>
      ) : (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3.5 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
              <FileCheck2 className="h-5 w-5" strokeWidth={2} />
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="truncate text-sm font-semibold text-slate-900"
                title={file.name}
              >
                {file.name}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {formatFileSize(file.size)}
                {" · "}
                PDF document
              </p>
            </div>

            {!loading && (
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-white hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1"
                aria-label="Remove document"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>

          {loading && (
            <div className="border-t border-slate-200/80 bg-white/70 px-4 py-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <span className="inline-flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600">
                  <LoaderCircle
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="truncate">Uploading document</span>
                </span>

                <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700">
                  {normalizedProgress}%
                </span>
              </div>

              <div
                className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={MAX_PROGRESS}
                aria-valuenow={normalizedProgress}
                aria-label="Document upload progress"
              >
                <div
                  className="h-full rounded-full bg-emerald-600 transition-[width] duration-300 ease-out"
                  style={{
                    width: `${normalizedProgress}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
