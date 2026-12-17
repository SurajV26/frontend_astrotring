import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function AstrologyToolLayout({ title, description, icon, children, wide = false }) {
  const Icon = icon;

  return (
    <section aria-labelledby="astrology-tool-title" className="bg-linear-to-b from-amber-50 via-white to-white text-slate-900">
      <div className={`mx-auto w-full ${wide ? "max-w-[94rem] px-3 pt-1 sm:px-5" : "max-w-6xl px-5 pt-6 sm:px-8 sm:pt-9"} pb-8`}>
        <Link
          to="/"
          className="group inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-slate-600 transition-colors hover:text-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        >
          <ArrowLeft aria-hidden="true" className="size-4 text-amber-800 motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5" />
          Back to home
        </Link>

        <header className={`flex items-start gap-3 ${wide ? "mb-4 mt-1" : "mb-7 mt-4 sm:mb-9 sm:mt-5 sm:gap-5"}`}>
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-amber-200 bg-amber-100 text-amber-900 sm:size-15">
            <Icon aria-hidden="true" className="size-5 sm:size-7" />
          </span>
          <div>
            <h1 id="astrology-tool-title" className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {description}
            </p>
          </div>
        </header>

        {children}
      </div>
    </section>
  );
}
