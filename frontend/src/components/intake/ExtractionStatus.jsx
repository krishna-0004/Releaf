// frontend/src/components/intake/ExtractionStatus.jsx

import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

const STATUS_CONFIG = {
  loading: {
    icon: LoaderCircle,
    title: "Processing document",
    message: "Reading the document and extracting available values.",
    container: "border-blue-200/70 bg-blue-50/80 text-blue-950",
    iconWrapper: "bg-blue-100 text-blue-600",
    messageColor: "text-blue-700",
  },

  success: {
    icon: CheckCircle2,
    title: "Extraction completed",
    message:
      "Values were extracted successfully. Review them before continuing.",
    container: "border-emerald-200/70 bg-emerald-50/80 text-emerald-950",
    iconWrapper: "bg-emerald-100 text-emerald-600",
    messageColor: "text-emerald-700",
  },

  error: {
    icon: AlertCircle,
    title: "Extraction failed",
    message:
      "The document could not be processed. Check the PDF and try again.",
    container: "border-rose-200/70 bg-rose-50/80 text-rose-950",
    iconWrapper: "bg-rose-100 text-rose-600",
    messageColor: "text-rose-700",
  },
};

export default function ExtractionStatus({ status, message }) {
  const config = STATUS_CONFIG[status];

  if (!config) {
    return null;
  }

  const Icon = config.icon;
  const isLoading = status === "loading";

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      aria-live="polite"
      className={[
        "overflow-hidden rounded-2xl border shadow-sm",
        "transition-all duration-300 ease-out",
        "animate-in fade-in slide-in-from-top-2",
        config.container,
      ].join(" ")}
    >
      <div className="flex items-start gap-3.5 px-4 py-4 sm:px-5">
        <div
          className={[
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            config.iconWrapper,
            "transition-all duration-300",
          ].join(" ")}
        >
          <Icon
            className={["h-4.5 w-4.5", isLoading ? "animate-spin" : ""].join(
              " ",
            )}
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sm font-semibold leading-5">{config.title}</p>

          <p
            className={["mt-1 text-sm leading-5", config.messageColor].join(
              " ",
            )}
          >
            {message || config.message}
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="h-0.5 w-full overflow-hidden bg-blue-100/70">
          <div className="h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-blue-500" />
        </div>
      )}
    </div>
  );
}
