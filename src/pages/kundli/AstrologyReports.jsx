import { requestReportPdf } from "@/lib/reportPdf";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import AstrologyAccountGate from "@/components/kunclicomponent/AstrologyAccountGate";
import AstrologyToolLayout from "@/components/kunclicomponent/AstrologyToolLayout";
import PdfLanguageSwitch from "@/components/kunclicomponent/PdfLanguageSwitch";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useAstrologyQuery from "@/hooks/useAstrologyQuery";
import { astrologyError, createAstrology, startYearlyReport } from "@/lib/personalAstrology";

const activeStages = ["queued", "transits", "writing", "translating"];
const languageOptions = { en: "English", hi: "हिंदी" };
const stages = {
  queued: "Forecast request queued",
  transits: "Reading your birth chart and planetary transits",
  writing: "Writing monthly forecasts and remedies",
  translating: "Translating the saved forecast into Hindi",
};

function GenerationProgress({ report, language, start, starting }) {
  const { stage, completed_months: months = 0 } = report;
  const translationQueued = stage === "queued" && language === "hi" && report.languages?.includes("en");
  const steps = language === "hi" ? activeStages : activeStages.slice(0, 3);
  const activeIndex = steps.indexOf(translationQueued ? "translating" : stage);
  // English: request, transits, 12 months and validation. Hindi adds 12 months and validation.
  const total = language === "hi" ? 28 : 15;
  const completedByStage = {
    queued: translationQueued ? 15 : 0,
    transits: 1,
    writing: 2 + months,
    translating: 15 + months,
  };
  const completed = completedByStage[stage];
  const percent = Math.floor(100 * completed / total);
  const stageSince = report.stage_updated_at ?? report.created_at;
  const [delayedSince, setDelayedSince] = useState(null);
  useEffect(() => {
    if (!stageSince) return;
    const delay = Math.max(0, Date.parse(stageSince) + (stage === "queued" ? 90000 : 480000) - Date.now());
    const timer = window.setTimeout(() => setDelayedSince(stageSince), delay);
    return () => window.clearTimeout(timer);
  }, [stageSince, stage]);
  const delayed = stageSince && delayedSince === stageSince;
  const detail = {
    queued: translationQueued ? "English forecast saved. Waiting to start Hindi translation." : "Waiting to start your forecast.",
    transits: "Calculating 12 monthly transit charts.",
    writing: months === 12 ? "Checking the forecast and remedies." : `${months} of 12 monthly sections written`,
    translating: months === 12 ? "Checking the Hindi forecast and remedies." : `${months} of 12 monthly sections translated`,
  };

  return (
    <div
      role="status"
      className="rounded-2xl border border-amber-200 bg-amber-50/75 p-4 sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-amber-950">Preparing your forecast</p>
        <strong className="text-xl tabular-nums text-amber-950">{percent}%</strong>
      </div>
      <progress aria-label="Forecast sections completed" value={completed} max={total} className="mt-2 block h-2 w-full overflow-hidden rounded-full accent-amber-600" />
      <p className="mt-2 text-sm text-slate-700">
        {delayed ? "Progress has paused. You can continue from your saved request." : detail[stage]}
      </p>
      {(stage === "queued" || delayed) && (
        <button
          type="button"
          onClick={() => start(report.id)}
          disabled={starting}
          className="mt-2 inline-flex min-h-10 cursor-pointer items-center rounded-full border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-70"
        >
          {starting ? "Starting…" : stage === "queued" ? "Start now" : "Resume processing"}
        </button>
      )}
      <ol className="mt-3 space-y-2">
        {steps.map((step, index) => (
          <li
            key={step}
            className={`flex items-center gap-2.5 text-sm ${
              index <= activeIndex ? "text-slate-900" : "text-slate-500"
            }`}
            aria-current={index === activeIndex ? "step" : undefined}
          >
            {index < activeIndex && (
              <Check aria-hidden="true" className="size-4 text-emerald-700" />
            )}
            {index === activeIndex && (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 text-amber-800 motion-safe:animate-spin"
              />
            )}
            {index > activeIndex && (
              <span
                aria-hidden="true"
                className="ml-1.5 mr-1.5 size-1 rounded-full bg-slate-400"
              />
            )}
            {stages[step]}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        You can leave this page and return to your account when the report is
        ready.
      </p>
    </div>
  );
}

function ForecastPdf({ report, openRequest }) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [preparing, setPreparing] = useState(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const pendingPdf = useRef(null);
  const blobUrl = useRef("");
  const viewButton = useRef(null);
  const handledOpenRequest = useRef(null);
  const fileName = `${report.birth.name} Personalized Yearly Forecast ${report.year} - ${report.language}.pdf`;

  useEffect(() => {
    return () => {
      pendingPdf.current?.abort();
      pendingPdf.current = null;
      handledOpenRequest.current = null;
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    };
  }, []);

  const viewPdf = useCallback(async () => {
    if (blobUrl.current) {
      setViewerOpen(true);
      return;
    }

    if (pendingPdf.current) return;
    const controller = new AbortController();
    pendingPdf.current = controller;
    setPreparing(true);
    setError("");
    try {
      const blob = await requestReportPdf("yearly-reports", report.id, report.language, { signal: controller.signal });
      if (controller.signal.aborted) return;
      blobUrl.current = URL.createObjectURL(blob);
      setUrl(blobUrl.current);
      setViewerOpen(true);
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message);
    } finally {
      if (pendingPdf.current === controller) {
        pendingPdf.current = null;
        setPreparing(null);
      }
    }
  }, [report.id, report.language]);

  useEffect(() => {
    if (openRequest?.id === report.id && handledOpenRequest.current !== openRequest.token) {
      handledOpenRequest.current = openRequest.token;
      void viewPdf();
    }
  }, [openRequest, report.id, viewPdf]);

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <Button
          ref={viewButton}
          type="button"
          onClick={viewPdf}
          disabled={preparing !== null}
          className="h-auto min-h-11 whitespace-normal rounded-full bg-linear-to-r from-amber-300 to-orange-400 px-5 py-2 text-left font-semibold text-slate-950 hover:brightness-95"
        >
          <FileText aria-hidden="true" className="size-4 shrink-0" />
          {preparing === null
            ? "View your Personalized Yearly Forecast"
            : "Preparing your PDF…"}
        </Button>
        {url && (
          <a
            href={url}
            download={fileName}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-200 px-4 text-sm font-semibold text-amber-950 hover:bg-amber-50"
          >
            <Download aria-hidden="true" className="size-4" />
            Download PDF
          </a>
        )}
      </div>
      {preparing !== null && (
        <p role="status" className="mt-3 text-sm text-slate-600">
          <LoaderCircle className="mr-2 inline size-4 animate-spin" /> Preparing your {report.year} PDF…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent
          className="max-h-[94dvh] gap-3 overflow-auto rounded-2xl border-amber-200 p-4 sm:max-w-5xl sm:p-5"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            viewButton.current?.focus();
          }}
        >
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg text-slate-900">
              {report.birth.name} Personalized Yearly Forecast {report.year}
            </DialogTitle>
            <DialogDescription>
              {languageOptions[report.language]} PDF
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-amber-950">
            <a
              href={url}
              download={fileName}
              className="inline-flex min-h-9 items-center gap-2 hover:underline"
            >
              <Download aria-hidden="true" className="size-4" />
              Download PDF
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-2 hover:underline"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              Open PDF in a new tab
            </a>
          </div>
          {url && (
            <iframe
              title={`${report.year} forecast PDF preview`}
              src={url}
              className="h-[70dvh] w-full rounded-xl border border-amber-200 bg-slate-50"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function YearlyReports() {
  const index = useAstrologyQuery("yearly-reports");
  const [chosenYear, setChosenYear] = useState(null);
  const [language, setLanguage] = useState("en");
  const [submitted, setSubmitted] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [startRequest, setStartRequest] = useState(null);
  const [error, setError] = useState("");
  const [openRequest, setOpenRequest] = useState(null);
  const selectionRef = useRef(null);
  const history = index.data?.history ?? [];
  const year = chosenYear ?? index.data?.default_year;
  const yearOptions = [
    ...new Set([
      ...(index.data?.available_years ?? []),
      ...history.map((item) => item.year),
    ]),
  ].sort((a, b) => a - b);
  const reportId =
    submitted && submitted.year === year
      ? submitted.id
      : history.find((item) => item.year === year)?.id;
  const saved = useAstrologyQuery(
    reportId ? `yearly-reports/${reportId}?language=${language}&compact=1` : null,
  );
  const report =
    saved.data?.data ??
    (submitted?.id === reportId && submitted?.language === language
      ? submitted
      : null);
  const pending = activeStages.includes(report?.stage);

  async function startProcessing(id) {
    setStartRequest({ id, working: true });
    try {
      await startYearlyReport(id);
      setStartRequest({ id, working: false });
      saved.refresh();
    } catch (failure) {
      const message = failure.response?.status === 404
        ? "Manual start is unavailable on this server. Your forecast request is saved."
        : astrologyError(failure);
      setStartRequest({ id, error: message });
    }
  }

  useEffect(() => {
    if (!pending || saved.loading) return;
    let timer;
    function scheduleRefresh() {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") {
        timer = window.setTimeout(saved.refresh, saved.error ? 10000 : 4000);
      }
    }

    scheduleRefresh();
    document.addEventListener("visibilitychange", scheduleRefresh);
    return () => {
      document.removeEventListener("visibilitychange", scheduleRefresh);
      window.clearTimeout(timer);
    };
  }, [pending, saved.error, saved.loading, saved.refresh]);

  async function requestForecast() {
    setRequesting(true);
    setError("");
    try {
      const result = await createAstrology("yearly-reports", {
        year,
        language,
      });
      setSubmitted(result);
      if (activeStages.includes(result.stage)) void startProcessing(result.id);
      saved.refresh();
      index.refresh();
    } catch (failure) {
      setError(astrologyError(failure));
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="space-y-5">
      {index.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {index.error}{" "}
          <button
            type="button"
            onClick={index.refresh}
            className="cursor-pointer font-semibold underline"
          >
            Retry
          </button>
        </p>
      )}
      {index.loading && !index.data && (
        <p role="status" className="text-sm text-slate-600">
          Loading saved forecasts…
        </p>
      )}

      {index.data && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <section
            ref={selectionRef}
            aria-labelledby="forecast-selection"
            className="scroll-mt-28 rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <h2
              id="forecast-selection"
              className="text-xl font-bold text-slate-900"
            >
              Your yearly forecast
            </h2>
            <div className="my-5 flex flex-wrap gap-x-5 gap-y-3">
              <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                Year
                <select
                  value={year}
                  disabled={requesting}
                  onChange={(event) => {
                    setOpenRequest(null);
                    setChosenYear(Number(event.target.value));
                    setError("");
                  }}
                  className="min-h-11 rounded-xl border border-amber-200 bg-white px-3 text-base text-slate-900"
                >
                  {yearOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <PdfLanguageSwitch value={language} disabled={requesting} onChange={(code) => { setOpenRequest(null); setLanguage(code); setError(""); }} />
            </div>

            {error && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            {saved.error && (
              <p role="alert" className="mb-3 text-sm text-red-800">
                {saved.error}{" "}
                <button
                  type="button"
                  onClick={saved.refresh}
                  className="cursor-pointer font-semibold underline"
                >
                  Retry
                </button>
              </p>
            )}
            {saved.loading && !report && (
              <p role="status" className="text-sm text-slate-600">
                Opening saved forecast…
              </p>
            )}
            {pending && (
              <GenerationProgress
                key={`${report.id}-${report.stage}-${language}`}
                report={report}
                language={language}
                start={startProcessing}
                starting={startRequest?.id === report.id && startRequest.working}
              />
            )}
            {pending && startRequest?.id === report.id && startRequest.error && <p role="alert" className="mt-2 text-sm text-red-800">{startRequest.error}</p>}
            {report?.stage === "ready" && (
              <>
                <p className="mb-4 text-sm text-slate-700">
                  <strong className="mr-2 text-emerald-700">100%</strong>
                  Your {year} forecast for <strong>{report.birth.name}</strong>{" "}
                  is ready in {languageOptions[language]}.
                </p>
                <ForecastPdf
                  key={`${report.id}:${report.language}`}
                  report={report}
                  openRequest={openRequest}
                />
              </>
            )}
            {!pending && report?.stage !== "ready" && !(reportId && !report) && (
              <>
                {report?.stage === "failed" && (
                  <p role="alert" className="mb-3 text-sm text-red-800">
                    The report couldn’t be completed. You can retry.
                  </p>
                )}
                {!index.data.profile_ready && !reportId ? (
                  <p className="text-sm text-slate-600">
                    Add your birth date, time and birthplace to generate a
                    forecast.{" "}
                    <Link
                      to="/update-user"
                      className="font-semibold text-amber-900 underline"
                    >
                      Edit birth details
                    </Link>
                  </p>
                ) : (
                  <Button
                    type="button"
                    onClick={requestForecast}
                    disabled={requesting || saved.loading}
                    className="h-11 bg-linear-to-r from-amber-300 to-orange-400 px-5 font-semibold text-slate-950 hover:brightness-95"
                  >
                    {requesting
                      ? "Starting request…"
                      : report?.languages?.includes("en") && language === "hi"
                      ? "Create Hindi version"
                      : "Generate yearly forecast"}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Button>
                )}
              </>
            )}
          </section>

          <aside
            aria-labelledby="saved-forecasts"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4"
          >
            <h2
              id="saved-forecasts"
              className="text-base font-bold text-slate-900"
            >
              Saved forecasts
            </h2>
            {history.length === 0 && (
              <p className="mt-2 text-sm text-slate-600">
                Your forecasts will appear here.
              </p>
            )}
            <ul className="mt-2 space-y-1">
              {history.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={year === item.year}
                    disabled={requesting}
                    onClick={() => {
                      setChosenYear(item.year);
                      setError("");
                      setOpenRequest({ id: item.id, token: {} });
                      selectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="flex min-h-10 w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold text-slate-800 hover:bg-amber-100 aria-pressed:bg-white aria-pressed:text-amber-950"
                  >
                    {item.year} Forecast{" "}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function AstrologyReports() {
  return (
    <AstrologyToolLayout
      title="Personalized Yearly Forecast"
      description="Your birth-chart reading, monthly forecasts and remedies in one saved report. Choose English or Hindi for the PDF."
      icon={FileText}
    >
      <AstrologyAccountGate>
        <YearlyReports />
      </AstrologyAccountGate>
    </AstrologyToolLayout>
  );
}
