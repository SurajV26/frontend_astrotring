import { doshaReading, gunaReading } from "@/lib/marriageMatchResult";
import { useState } from "react";
import { motion as Motion, MotionConfig } from "framer-motion";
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
  const [language, setLanguage] = useState("en");
  const [active, setActive] = useState(0);
  const groups = [
    [summary.kootas, "Ashtakoota"],
    [summary.additional ?? [], "Other factors"],
    [summary.porutham, "Porutham"],
  ];
  const reading = gunaReading(summary.kootas);
  const strengths = reading.filter(item => item.level === "Full");
  const concerns = reading.filter(item => item.level === "Review");
  const partial = reading.filter(item => item.level === "Partial");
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
      const pdf = await createMarriageMatchPdf(summary, language);
      pdf.save(`astrotring-marriage-match-${language}.pdf`);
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
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 max-sm:w-full">
            PDF language
            <select className="min-h-10 rounded-xl border border-amber-200 bg-white px-2 text-base" value={language} disabled={downloading} onChange={event => setLanguage(event.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
            </select>
          </label>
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
            {downloading ? "Preparing PDF…" : "Download detailed PDF"}
          </button>
        </div>
      </header>
      <p className="text-sm leading-relaxed text-slate-600">Want to know more? The PDF explains each score, both birth charts and the Dosha and Porutham checks.</p>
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
      <MotionConfig reducedMotion="user">
      <section className="flex items-center gap-3 sm:gap-5 rounded-2xl bg-linear-to-br from-slate-950 via-indigo-950 to-violet-950 p-3 sm:p-5 text-white">
        <div className="relative grid size-20 sm:size-28 shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff22" strokeWidth="7" />
            <Motion.circle cx="50" cy="50" r="44" fill="none" stroke="#ffcc65" strokeWidth="7" strokeLinecap="round" initial={{pathLength:0}} animate={{pathLength:fraction}} transition={{duration:0.85}} />
          </svg>
          <div className="grid size-14 sm:size-20 content-center justify-items-center rounded-full bg-white text-slate-950">
            <strong className="text-lg sm:text-2xl leading-tight tabular-nums">{summary.score}</strong>
            <span className="text-xs text-slate-600">/ {summary.maximum}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold leading-snug text-amber-200 sm:text-2xl">{summary.score} out of {summary.maximum} Guna points</h3>
          <p className="mt-1 text-sm">Ashtakoota · {(fraction * 100).toFixed(1)}%{summary.rating && ` · ${summary.rating}`}</p>
          {summary.south && <p className="mt-1 text-xs text-indigo-100">South Indian match · {summary.south.matched_count} of {summary.south.total_porutham} Porutham</p>}
        </div>
      </section>
      <div className="grid gap-2 text-sm">
        {[[strengths,"Full points","bg-emerald-50 text-emerald-900"],[partial,"Partial match","bg-amber-50 text-amber-950"],[concerns,"Areas to explore together","bg-rose-50 text-rose-900"]].map(([items,label,color]) => items.length > 0 && (
          <div key={label} className={`rounded-xl px-3 py-2 ${color}`}>
            <strong>{label}</strong>
            <p className="mt-1 leading-relaxed">{items.map(item => item.name + " (" + item.score + ")").join(" · ")}</p>
          </div>
        ))}
        <p className="leading-relaxed text-slate-700">Each of the eight areas carries a different number of points. Together they give your Guna score. Porutham counts how many of ten traditional checks you share. A low score can be a starting point for a conversation.</p>
      </div>
      <details className="rounded-xl border border-slate-200 p-3">
        <summary className="cursor-pointer font-semibold">Birth details, Rashi & Nakshatra</summary>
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

      </details>
      <div className="grid gap-3 sm:grid-cols-2">
        {summary.partners.map((partner, i) => (
          <section key={partner.role} className={`rounded-2xl border p-4 ${partnerCard[i]}`}>
            <h3 className="font-semibold">{partner.role} Dosha</h3>
            <Facts rows={partner.dosha} /><p className="mt-2 text-xs leading-relaxed text-slate-600">{doshaReading(partner)}</p>
          </section>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-slate-600">Dosha totals describe each chart separately. The compatibility score adds up the eight Koota scores below.</p>
      <div className="grid gap-2 sm:gap-3">
      <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1">
        {groups.map(([rows,label], index) => rows.length > 0 && (
          <button type="button" key={label} aria-pressed={index === active} onClick={() => setActive(index)}
            className="min-w-0 flex-1 cursor-pointer rounded-xl px-1 py-2 text-xs sm:text-sm font-semibold text-slate-600 transition-colors hover:bg-white aria-pressed:bg-indigo-950 aria-pressed:text-white">
            {label} · {rows.length}
          </button>
        ))}
      </div>
      {groups.map(
        ([rows, label], index) =>
          rows.length > 0 && active === index && (
            <Motion.div key={label} className="min-w-0" initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:0.2}}>
              {index === 2 && summary.south && <p className="mb-2 text-sm">{summary.south.matched_count} of {summary.south.total_porutham} matched · {summary.south.percentage}% · {summary.south.rating}</p>}
              <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
                {rows.map(([name, value, meaning, facts, prompt], position) => (
                  <section key={name} className="rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm transition hover:border-amber-300 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                    <div className="flex flex-wrap justify-between gap-1 font-semibold"><h4>{name}</h4><span className="text-amber-900">{value}</span></div>
                    {index === 0 && <progress aria-label={name} value={Number(value.split("/")[0])} max={Number(value.split("/")[1]) || 1} className="my-2 block h-1.5 w-full overflow-hidden rounded-full accent-amber-500" />}
                    <p className="mt-1 text-slate-600">{meaning}</p>
                    {facts && <p className="mt-2 text-xs font-medium leading-relaxed">{facts}</p>}
                    {index === 0 && reading[position].advice && <p className="mt-2 leading-relaxed">{reading[position].advice}</p>}
                    {prompt && prompt !== reading[position]?.advice && <p className="mt-3 border-t border-amber-200 pt-2 text-xs leading-relaxed text-slate-700">{prompt}</p>}
                  </section>
                ))}
              </div>
            </Motion.div>
          )
      )}
      </div>
      </MotionConfig>
    </article>
  );
}
