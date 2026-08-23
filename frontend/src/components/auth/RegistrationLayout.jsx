// src/components/auth/RegistrationLayout.jsx

export default function RegistrationLayout({
  title,
  description,
  step,
  totalSteps,
  children,
}) {
  const progress =
    totalSteps > 0 ? Math.min(100, Math.max(0, (step / totalSteps) * 100)) : 0;

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-emerald-100/40 blur-3xl" />
        <div className="absolute -right-32 top-1/3 h-80 w-80 rounded-full bg-emerald-100/30 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-4xl">
        {/* Header */}
        <header className="mb-6 sm:mb-8">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:p-6">
            <div className="flex items-start justify-between gap-5">
              <div className="min-w-0">
                {/* Brand */}
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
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
                        d="M20.5 3.5C12.8 3.7 7.5 6.7 6 11.2c-1 3 1 6 4 6.5"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 20c2.2-4.5 5.8-7.7 11-9.5"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 18c1.8 1.2 4.2.8 5.5-.8 1.3-1.7 1.1-4.1.8-5.7-2.4.1-4.8.8-6.3 2.5"
                      />
                    </svg>
                  </div>

                  <span className="text-sm font-bold tracking-tight text-slate-950">
                    ReLeaf
                  </span>
                </div>

                {/* Page title */}
                <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {title}
                </h1>

                {description && (
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-[15px]">
                    {description}
                  </p>
                )}
              </div>

              {/* Step indicator */}
              {totalSteps > 0 && (
                <div className="shrink-0">
                  <div className="hidden rounded-xl bg-slate-50 px-3.5 py-2.5 text-right ring-1 ring-slate-200 sm:block">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Progress
                    </p>

                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      Step {step}
                      <span className="mx-1 text-slate-300">/</span>
                      {totalSteps}
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700 ring-1 ring-emerald-600/10 sm:hidden">
                    {step}
                  </div>
                </div>
              )}
            </div>

            {/* Progress */}
            {totalSteps > 0 && (
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between sm:hidden">
                  <span className="text-xs font-medium text-slate-500">
                    Step {step} of {totalSteps}
                  </span>

                  <span className="text-xs font-bold text-emerald-700">
                    {Math.round(progress)}%
                  </span>
                </div>

                <div
                  className="relative h-2 overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200"
                  aria-label={`Registration progress: ${Math.round(progress)}%`}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                >
                  <div
                    className="relative h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                    style={{
                      width: `${progress}%`,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 right-0 w-12 bg-white/20 blur-sm"
                    />
                  </div>
                </div>

                {/* Step dots */}
                <div className="mt-3 hidden items-center justify-between sm:flex">
                  {Array.from({ length: totalSteps }, (_, index) => {
                    const stepNumber = index + 1;
                    const completed = stepNumber <= step;

                    return (
                      <div key={stepNumber} className="flex items-center gap-2">
                        <span
                          className={[
                            "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-300",
                            completed
                              ? "bg-emerald-600 text-white shadow-sm"
                              : "bg-slate-100 text-slate-400 ring-1 ring-slate-200",
                          ].join(" ")}
                        >
                          {completed ? (
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 20 20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              className="h-3 w-3"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m5 10 3 3 7-7"
                              />
                            </svg>
                          ) : (
                            stepNumber
                          )}
                        </span>

                        {stepNumber < totalSteps && (
                          <div className="h-px w-4 bg-slate-200 lg:w-8" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <section
          className={[
            "rounded-3xl border border-slate-200 bg-white",
            "shadow-sm transition-shadow duration-300",
            "hover:shadow-md",
          ].join(" ")}
        >
          <div className="p-5 sm:p-7 lg:p-9">{children}</div>
        </section>

        {/* Footer */}
        <footer className="mt-5 flex flex-col items-center justify-between gap-2 px-2 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-400">ReLeaf registration portal</p>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path
                fillRule="evenodd"
                d="M10 1.5a6.5 6.5 0 0 0-6.5 6.5v2.1A3.5 3.5 0 0 0 2 13.2V15a3.5 3.5 0 0 0 3.5 3.5h1a.75.75 0 0 0 .75-.75v-5a.75.75 0 0 0-.75-.75h-1a1.99 1.99 0 0 0-1.5.68V8a6 6 0 0 1 12 0v4.68a1.99 1.99 0 0 0-1.5-.68h-1a.75.75 0 0 0-.75.75v5c0 .41.34.75.75.75h1A3.5 3.5 0 0 0 18 15v-1.8a3.5 3.5 0 0 0-1.5-3.1V8A6.5 6.5 0 0 0 10 1.5Z"
                clipRule="evenodd"
              />
            </svg>
            Secure registration
          </div>
        </footer>
      </div>
    </main>
  );
}
