export default function RegistrationLayout({
  title,
  description,
  step,
  totalSteps,
  children,
}) {
  const progress =
    totalSteps > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (step / totalSteps) * 100,
          ),
        )
      : 0;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                ReLeaf
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>

              {description && (
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  {description}
                </p>
              )}
            </div>

            {totalSteps > 0 && (
              <span className="hidden text-sm font-medium text-slate-500 sm:block">
                Step {step} of {totalSteps}
              </span>
            )}
          </div>

          {totalSteps > 0 && (
            <div className="mt-5">
              <div
                className="h-2 overflow-hidden rounded-full bg-slate-200"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </header>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {children}
        </section>
      </div>
    </main>
  );
}