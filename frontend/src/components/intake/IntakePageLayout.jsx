// frontend/src/components/intake/IntakePageLayout.jsx

import { ArrowLeft } from "lucide-react";

export default function IntakePageLayout({
  eyebrow,
  title,
  description,
  children,
  onBack,
}) {
  return (
    <main className="min-h-full bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="mb-7">
          <div className="flex items-start gap-3 sm:gap-4">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              </button>
            )}

            <div className="min-w-0">
              {eyebrow && (
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                  {eyebrow}
                </p>
              )}

              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                {title}
              </h1>

              {description && (
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500 sm:text-[15px]">
                  {description}
                </p>
              )}
            </div>
          </div>
        </header>

        <section className="min-w-0">{children}</section>
      </div>
    </main>
  );
}
