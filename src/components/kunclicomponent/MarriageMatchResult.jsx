import { useState } from "react";
import { Check, Download, Save, Share2, UserRound } from "lucide-react";

function Facts({ rows }) {
  return (
    <dl className="mt-3 divide-y divide-slate-200/60 text-sm">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className={`flex items-baseline justify-between gap-3 py-1.5 ${
            label === "Total" ? "font-semibold" : ""
          }`}
        >
          <dt className="shrink-0 text-slate-600">{label}</dt>
          <dd className="min-w-0 text-right font-medium wrap-break-word text-slate-950">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

const actionClass =
  "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-200 px-3 text-sm font-semibold text-amber-950 hover:bg-amber-50 focus-visible:outline-amber-700 disabled:cursor-default disabled:opacity-70";
const partnerCard = ["border-indigo-200 bg-indigo-50/45", "border-rose-200 bg-rose-50/45"];

export default function MarriageMatchResult({ summary, saved, save }) {
  const [notice, setNotice] = useState("");
  const [copyText, setCopyText] = useState("");
  const [downloading, setDownloading] = useState(false);
  const title = summary.partners.map((partner) => partner.name).join(" & ");
  const fraction = Math.min(1, Math.max(0, summary.maximum > 0 ? summary.score / summary.maximum : 0));

  async function share() {
    const text = `${title} · Kundli Milan\nCompatibility score: ${summary.score} / ${summary.maximum}${
      summary.rating ? " · " + summary.rating : ""
    }`;
    setNotice("");
    setCopyText("");
    try {
      if (navigator.share) await navigator.share({ title: "Marriage Match", text });
      else {
        await navigator.clipboard.writeText(text);
        setNotice("Match summary copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setCopyText(text);
    }
  }

  async function download() {
    setDownloading(true);
    setNotice("");
    try {
      const { createMarriageMatchPdf } = await import("@/lib/yearlyForecastPdf");
      const pdf = await createMarriageMatchPdf(summary);
      pdf.save("astrotring-marriage-match.pdf");
    } catch {
      setNotice("Could not prepare the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <article className="space-y-4 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Kundli Milan</h2>
          <p className="mt-1 wrap-break-word text-sm text-slate-600">{title}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Share match summary"
            title="Share match summary"
            className={actionClass}
            onClick={share}
          >
            <Share2 size={17} />
          </button>
          <button
            type="button"
            aria-label={saved || "Save on device"}
            title={saved || "Save on device"}
            className={actionClass}
            disabled={Boolean(saved)}
            onClick={() => setNotice(save(summary))}
          >
            {saved ? <Check size={17} /> : <Save size={17} />}
          </button>
          <button
            type="button"
            className={actionClass + " bg-linear-to-r from-amber-300 to-orange-400 hover:brightness-95"}
            onClick={download}
            disabled={downloading}
          >
            <Download size={16} />
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
        </div>
      </header>
      {(notice || saved) && (
        <p role="status" className="text-sm text-slate-700">
          {notice || saved}
        </p>
      )}
      {copyText && (
        <label className="block text-sm">
          Copy your match summary
          <textarea
            readOnly
            value={copyText}
            onFocus={(event) => event.target.select()}
            className="mt-1 block w-full rounded-xl border p-2"
          />
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {summary.partners.map((partner, i) => (
          <section key={partner.role} className={`min-w-0 rounded-2xl border p-4 ${partnerCard[i]}`}>
            <p className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <UserRound size={15} aria-hidden="true" />
              {partner.role}
            </p>
            <h3 className="mt-1 wrap-break-word font-bold">{partner.name}</h3>
            <Facts rows={partner.details} />
          </section>
        ))}
      </div>
      <section className="flex flex-wrap items-center justify-center gap-5 rounded-2xl border border-amber-200 bg-amber-50/65 px-4 py-5">
        <div
          className="grid size-24 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(#ae6818 ${fraction * 360}deg, #eee3d0 0deg)` }}
        >
          <div className="grid size-20 content-center justify-items-center rounded-full bg-white">
            <strong className="text-2xl leading-tight tabular-nums">{summary.score}</strong>
            <span className="text-xs text-slate-600">/ {summary.maximum}</span>
          </div>
        </div>
        <div>
          <h3 className="font-bold">Compatibility score</h3>
          <p className="mt-1 text-sm text-slate-600">Ashtakoota · {(fraction * 100).toFixed(1)}%{summary.rating && ` · ${summary.rating}`}</p>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        {summary.partners.map((partner, i) => (
          <section key={partner.role} className={`rounded-2xl border p-4 ${partnerCard[i]}`}>
            <h3 className="font-semibold">{partner.role} Dosha</h3>
            <Facts rows={partner.dosha} />
          </section>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-slate-600">Dosha totals describe each chart separately. The compatibility score adds up the eight Koota scores below.</p>
      {[
        [summary.kootas, "North Indian · Ashtakoota"],
        [summary.additional ?? [], "Additional compatibility factors"],
        [summary.porutham, "South Indian · Porutham"],
      ].map(
        ([rows, label], index) =>
          rows.length > 0 && (
            <details key={label} open={index === 0} className="rounded-2xl border border-slate-200 px-4 py-3">
              <summary className="cursor-pointer font-semibold">{label}</summary>
              {index === 2 && summary.south && <p className="mt-3 text-sm">{summary.south.matched_count} of {summary.south.total_porutham} matched · {summary.south.percentage}% · {summary.south.rating}</p>}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {rows.map(([name, value, meaning, facts, prompt]) => (
                  <section key={name} className="rounded-xl border border-amber-100 bg-amber-50/40 p-3 text-sm">
                    <div className="flex flex-wrap justify-between gap-1 font-semibold"><h4>{name}</h4><span className="text-amber-900">{value}</span></div>
                    <p className="mt-1 text-slate-600">{meaning}</p>
                    {facts && <p className="mt-2 text-xs font-medium leading-relaxed">{facts}</p>}
                    {prompt && <p className="mt-3 border-t border-amber-200 pt-2 text-xs leading-relaxed text-slate-700">{prompt}</p>}
                  </section>
                ))}
              </div>
            </details>
          )
      )}
    </article>
  );
}
