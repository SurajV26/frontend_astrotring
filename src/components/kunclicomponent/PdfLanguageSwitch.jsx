const options = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिंदी", short: "HI" },
];

export default function PdfLanguageSwitch({ value, onChange, disabled = false, className = "" }) {
  return (
    <fieldset className={`min-w-0 ${className}`} disabled={disabled}>
      <legend className="mb-1.5 text-sm font-semibold text-slate-700">PDF language</legend>
      <div className="inline-flex rounded-2xl border border-amber-200 bg-amber-50/80 p-1 shadow-inner shadow-amber-100/60">
        {options.map(({ code, label, short }) => (
          <button
            key={code}
            type="button"
            aria-pressed={value === code}
            onClick={() => onChange(code)}
            className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:cursor-default sm:px-4 ${value === code ? "bg-white text-amber-950 shadow-sm ring-1 ring-amber-200" : "text-slate-600 hover:bg-white/65 hover:text-slate-900"}`}
          >
            <span className={`text-[10px] tracking-wider ${value === code ? "text-amber-700" : "text-slate-400"}`}>{short}</span>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
