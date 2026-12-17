import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Download,
  FileText,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import AstrologyToolLayout from "@/components/kunclicomponent/AstrologyToolLayout";
import AstrologyAccountGate from "@/components/kunclicomponent/AstrologyAccountGate";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deepVedicGroups } from "@/data/deepVedicReports";
import useAstrologyQuery from "@/hooks/useAstrologyQuery";
import {
  astrologyError,
  createAstrology,
  fetchAstrology,
} from "@/lib/personalAstrology";
import { createDeepVedicPdf } from "@/lib/deepVedicPdf";

const colors = [
  "from-amber-50 to-orange-50 border-amber-200",
  "from-rose-50 to-pink-50 border-rose-200",
  "from-sky-50 to-cyan-50 border-sky-200",
  "from-violet-50 to-purple-50 border-violet-200",
];

export default function DeepVedicReports() {
  const loggedIn =
    useSelector((state) => state.userAuth.isLoggedIn) &&
    localStorage.getItem("role_id") === "3";
  const [selected, setSelected] = useState(null);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [language, setLanguage] = useState("en");
  const [pendingHindi, setPendingHindi] = useState(false);
  const hindiStarting = useRef(false);
  const history = useAstrologyQuery(loggedIn ? "deep-vedic-reports" : null);
  const { refresh: refreshHistory } = history;
  const currentReport =
    report?.slug === selected?.slug
      ? report
      : history.data?.reports?.find((item) => item.slug === selected?.slug);

  useEffect(() => {
    if (
      !selected ||
      !currentReport?.id ||
      currentReport.status !== "processing" && !(language === "hi" && currentReport.hindi_status === "processing")
    )
      return;
    let alive = true;
    const poll = async () => {
      try {
        const response = await fetchAstrology(
          `deep-vedic-reports/${currentReport.id}`,
        );
        if (alive) {
          if (pendingHindi && response.data.status === "ready" && !response.data.content_hi && !["processing", "ready"].includes(response.data.hindi_status) && !hindiStarting.current) {
            hindiStarting.current = true;
            try {
              const translated = await createAstrology(`deep-vedic-reports/${response.data.id}/hindi`);
              if (alive) setReport(translated);
            } finally {
              hindiStarting.current = false;
              if (alive) setPendingHindi(false);
            }
          } else setReport(response.data);
          if (response.data.status === "ready") refreshHistory();
        }
      } catch (cause) {
        if (alive) setError(astrologyError(cause));
      }
    };
    const timer = window.setInterval(poll, 4000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [selected, currentReport?.id, currentReport?.status, currentReport?.hindi_status, language, pendingHindi, refreshHistory]);

  const open = (item) => {
    setSelected(item);
    setReport(null);
    setShowLogin(false);
    setLanguage("en");
    setPendingHindi(false);
    setError("");
  };

  const generate = async () => {
    if (!loggedIn) {
      setShowLogin(true);
      return;
    }
    setBusy(true);
    setPendingHindi(language === "hi");
    setError("");
    try {
      const data = await createAstrology("deep-vedic-reports", {
        slug: selected.slug,
      });
      setReport(data);
      refreshHistory();
    } catch (cause) {
      setError(astrologyError(cause));
      setPendingHindi(false);
    } finally {
      setBusy(false);
    }
  };

  const prepareHindi = async () => {
    if (hindiStarting.current) return;
    hindiStarting.current = true;
    setBusy(true);
    setError("");
    try {
      const data = await createAstrology(`deep-vedic-reports/${currentReport.id}/hindi`);
      setReport(data);
      refreshHistory();
    } catch (cause) {
      setError(astrologyError(cause));
    } finally {
      hindiStarting.current = false;
      setBusy(false);
    }
  };

  const pdfAction = async (download) => {
    const tab = download ? null : window.open("", "_blank");
    setPdfBusy(true);
    setError("");
    try {
      const complete = currentReport.content
        ? currentReport
        : (await fetchAstrology(`deep-vedic-reports/${currentReport.id}`)).data;
      const blob = await createDeepVedicPdf(complete, language);
      const url = URL.createObjectURL(blob);
      if (download) {
        const link = document.createElement("a");
        link.href = url;
        link.download = `${selected.slug}-${language}-${
          complete.birth_snapshot?.name || "astrotring"
        }.pdf`;
        link.click();
      } else if (tab) {
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch (cause) {
      if (tab) tab.close();
      setError(cause.message || "Could not prepare the PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <AstrologyToolLayout
      title="Deep Vedic Reports"
      description="Personal readings from your birth chart. Explore a topic, then keep your PDF to revisit later."
      icon={Sparkles}
      wide
    >
      <div className="space-y-8 pb-8 sm:space-y-10">
        {deepVedicGroups.map((group, groupIndex) => (
          <section
            key={group.title}
            aria-labelledby={`group-${groupIndex}`}
            className="py-0!"
          >
            <div className="mb-4 flex items-center gap-4">
              <h2
                id={`group-${groupIndex}`}
                className="shrink-0 text-xl! font-bold! text-slate-900 sm:text-2xl!"
              >
                {group.title}
              </h2>
              <span aria-hidden="true" className="h-px flex-1 bg-amber-200" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item, index) => {
                const saved = history.data?.reports?.find(
                  (entry) => entry.slug === item.slug,
                );
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => open(item)}
                    className={`group flex min-h-55 cursor-pointer flex-col rounded-3xl border bg-linear-to-br p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
                      colors[(groupIndex + index) % colors.length]
                    }`}
                  >
                    <span className="mb-4 grid size-11 place-items-center rounded-2xl border border-white/90 bg-white/80 text-amber-800 shadow-sm">
                      <FileText className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-lg font-bold leading-snug text-slate-950">
                      {item.title}
                    </span>
                    <span className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </span>
                    <span className="mt-auto flex items-center justify-between gap-2 border-t border-slate-900/10 pt-4 text-sm font-semibold text-amber-950">
                      <span>
                        {saved?.status === "ready"
                          ? "View saved report"
                          : saved?.status === "processing"
                          ? "Preparing report"
                          : "Explore report"}
                      </span>
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(value) => {
          if (!value) {
            setSelected(null);
            setReport(null);
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {selected && (
            <>
              <DialogHeader>
                <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-900">
                  <FileText className="size-6" />
                </span>
                <DialogTitle className="text-left text-2xl text-slate-950">
                  {selected.title}
                </DialogTitle>
                <DialogDescription className="text-left text-sm leading-relaxed">
                  {selected.description}
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="font-semibold text-slate-900">
                  What you can explore
                </p>
                <ul className="mt-2 space-y-2 text-sm text-slate-700">
                  {selected.details.map((detail) => (
                    <li key={detail} className="flex gap-2">
                      <span className="text-amber-700">✦</span>
                      {detail}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  Your PDF includes a chart overview, ten detailed chapters,
                  chart evidence and practical guidance. It stays in your
                  account.
                </p>
              </div>
              {showLogin && !loggedIn && <AstrologyAccountGate />}
              {currentReport?.status === "processing" && (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900"
                >
                  <LoaderCircle className="size-4 animate-spin" /> Reading your
                  saved chart and writing your report. You may return later.
                </p>
              )}
              {currentReport?.status === "failed" && (
                <p role="alert" className="text-sm text-rose-800">
                  {currentReport.error ||
                    "Report preparation was interrupted. Please try again."}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-rose-800">
                  {error}
                </p>
              )}
              <fieldset className="flex flex-wrap items-center gap-2" aria-label="PDF language">
                <legend className="mb-2 text-sm font-semibold text-slate-900">PDF language</legend>
                {[["en", "English"], ["hi", "हिंदी"]].map(([value, label]) => (
                  <button key={value} type="button" onClick={() => { setLanguage(value); if (value === "en") setPendingHindi(false); }} aria-pressed={language === value} className={`min-h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold ${language === value ? "border-amber-500 bg-amber-100 text-amber-950" : "border-slate-200 bg-white text-slate-600 hover:border-amber-300"}`}>{label}</button>
                ))}
              </fieldset>
              <div className="flex flex-wrap gap-2">
                {currentReport?.status === "ready" && language === "hi" && !currentReport.content_hi && currentReport.hindi_status === "processing" ? (
                  <p role="status" className="flex items-center gap-2 text-sm text-amber-950"><LoaderCircle className="size-4 animate-spin" /> Preparing your Hindi PDF. You can return later.</p>
                ) : currentReport?.status === "ready" && language === "hi" && !currentReport.content_hi && currentReport.hindi_status !== "ready" ? (
                  <button type="button" onClick={prepareHindi} disabled={busy} className="min-h-11 cursor-pointer rounded-full bg-amber-400 px-5 font-semibold text-slate-950 disabled:opacity-60">{busy ? "Starting…" : "Get Hindi PDF"}</button>
                ) : currentReport?.status === "ready" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => pdfAction(false)}
                      disabled={pdfBusy}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-amber-400 px-5 font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                    >
                      {pdfBusy ? "Preparing PDF…" : "View PDF"}
                      <ArrowRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => pdfAction(true)}
                      disabled={pdfBusy}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-amber-300 px-5 font-semibold text-amber-950 hover:bg-amber-50 disabled:opacity-60"
                    >
                      <Download className="size-4" /> Download
                    </button>
                  </>
                ) : (
                  currentReport?.status !== "processing" &&
                  (!showLogin || loggedIn) && (
                    <button
                      type="button"
                      onClick={generate}
                      disabled={busy}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-amber-400 px-5 font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                    >
                      {busy ? "Starting…" : "Get PDF"}
                      <ArrowRight className="size-4" />
                    </button>
                  )
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AstrologyToolLayout>
  );
}
