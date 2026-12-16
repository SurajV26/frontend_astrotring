import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { format } from "date-fns";
import { ArrowRight, HeartHandshake, UserRound } from "lucide-react";
import AstrologyToolLayout from "@/components/kunclicomponent/AstrologyToolLayout";
import BirthPlacePicker from "@/components/kunclicomponent/BirthPlacePicker";
import MarriageMatchResult from "@/components/kunclicomponent/MarriageMatchResult";
import { describeMatch } from "@/lib/marriageMatchResult";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAstrologyQuery from "@/hooks/useAstrologyQuery";
import { astrologyError, createAstrology, createGuestMarriageMatch } from "@/lib/personalAstrology";

const emptyBirth = { name: "", date: "", time: "", place: null, useProfile: false };
const partnerLabels = { boy: "Groom / Boy", girl: "Bride / Girl" };
const deviceKey = "astrotring.savedMarriageMatches.v1";
function readDeviceMatches() {
  const stored = JSON.parse(localStorage.getItem(deviceKey) || "[]");
  return Array.isArray(stored) ? stored : [];
}
const birthFields = [
  { name: "name", label: "Full name", type: "text", placeholder: "Enter full name" },
  { name: "date", label: "Date of birth", type: "date" },
  { name: "time", label: "Time of birth", type: "time" },
];

function partnerPayload(partner) {
  if (partner.useProfile) return { use_profile: true };
  return {
    name: partner.name.trim(),
    date: partner.date,
    time: partner.time.length === 5 ? `${partner.time}:00` : partner.time,
    place: partner.place.displayName || partner.place.place,
    latitude: Number(partner.place.latitude),
    longitude: Number(partner.place.longitude),
    timezone: Number(partner.place.timezone),
    elevation: Number(partner.place.elevation ?? 0),
  };
}

function MarriageMatches({ hasAccount }) {
  const [partners, setPartners] = useState({ boy: emptyBirth, girl: emptyBirth });
  const [historyPage, setHistoryPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [calculated, setCalculated] = useState(null);
  const [deviceMatches, setDeviceMatches] = useState(() => {
    try {
      return hasAccount ? [] : readDeviceMatches();
    } catch {
      return [];
    }
  });
  const [deviceId, setDeviceId] = useState(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const resultRef = useRef(null);
  const index = useAstrologyQuery(hasAccount ? `marriage-matches?page=${historyPage}` : null);
  const saved = useAstrologyQuery(
    hasAccount && selectedId && calculated?.id !== selectedId ? `marriage-matches/${selectedId}` : null
  );
  const match = calculated && calculated.id === selectedId ? calculated : saved.data?.data;
  const history = index.data?.history;
  const today = format(new Date(), "yyyy-MM-dd");
  const selectedDeviceMatch = deviceId ? deviceMatches.find((item) => item.key === deviceId) : null;
  const summary = selectedDeviceMatch?.summary ?? (match ? describeMatch(match) : null);
  const resultKey = deviceId ?? match?.created_at;
  const savedLabel = hasAccount
    ? "Saved to account"
    : deviceMatches.some((item) => item.key === resultKey)
    ? "Saved on device"
    : "";

  useEffect(() => {
    if (resultKey)
      resultRef.current?.focus({ preventScroll: window.matchMedia("(min-width: 1280px)").matches });
  }, [resultKey]);

  function saveOnDevice(summary) {
    try {
      const items = readDeviceMatches().filter((item) => item.key !== resultKey);
      const next = [{ key: resultKey, summary }, ...items];
      localStorage.setItem(deviceKey, JSON.stringify(next));
      setDeviceMatches(next);
      return "Match saved in this browser.";
    } catch {
      return "Could not save on this device. You can download the PDF.";
    }
  }

  function removeDeviceMatch(key) {
    try {
      const next = readDeviceMatches().filter((item) => item.key !== key);
      localStorage.setItem(deviceKey, JSON.stringify(next));
      setDeviceMatches(next);
      if (deviceId === key) setDeviceId(null);
    } catch {
      setError("Could not remove the saved match from this browser.");
    }
  }

  function updatePartner(key, field, value) {
    setPartners((current) => ({ ...current, [key]: { ...current[key], [field]: value } }));
  }

  async function calculate(event) {
    event.preventDefault();
    const missingLocation = Object.keys(partners).find(
      (key) => !partners[key].useProfile && !partners[key].place
    );
    if (missingLocation) {
      setError(
        `Choose the ${partnerLabels[missingLocation].toLowerCase()}’s birthplace from the suggestions.`
      );
      return;
    }

    setWorking(true);
    setError("");
    try {
      const payload = {
        boy: partnerPayload(partners.boy),
        girl: partnerPayload(partners.girl),
      };
      const result = hasAccount
        ? await createAstrology("marriage-matches", payload)
        : await createGuestMarriageMatch(payload);
      setCalculated(result);
      setSelectedId(result.id);
      setDeviceId(null);
      if (hasAccount) {
        setHistoryPage(1);
        index.refresh();
      }
    } catch (failure) {
      setError(astrologyError(failure));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-5">
        <div
          className={
            summary
              ? "grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
              : "mx-auto max-w-4xl space-y-5"
          }
        >
          <form
            onSubmit={calculate}
            autoComplete="off"
            className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <h2 className="mb-5 text-xl font-bold text-slate-900">Birth details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {Object.entries(partnerLabels).map(([key, label]) => {
                const partner = partners[key];
                const other = key === "boy" ? partners.girl : partners.boy;

                return (
                  <fieldset
                    key={key}
                    disabled={working}
                    className="min-w-0 rounded-2xl border border-amber-100 bg-amber-50/55 px-4 pb-4"
                  >
                    <legend className="px-1.5 text-sm font-semibold text-amber-950">
                      <span className="inline-flex items-center gap-2">
                        <span className="grid size-8 place-items-center rounded-full bg-amber-100 text-amber-900">
                          <UserRound aria-hidden="true" className="size-4" />
                        </span>
                        {label}
                      </span>
                    </legend>

                    {(index.data?.profile_ready || partner.useProfile) && (
                      <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-amber-950">
                        <input
                          type="checkbox"
                          className="size-4 accent-amber-700"
                          checked={partner.useProfile}
                          disabled={other.useProfile}
                          onChange={(event) => updatePartner(key, "useProfile", event.target.checked)}
                        />
                        Use my saved birth details
                      </label>
                    )}

                    {!partner.useProfile && (
                      <div className="mt-1 grid gap-3">
                        {birthFields.map(({ name, label: fieldLabel, type, placeholder }) => (
                          <label
                            key={name}
                            className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-700"
                          >
                            {fieldLabel}
                            <Input
                              type={type}
                              required
                              step={type === "time" ? 1 : undefined}
                              maxLength={type === "text" ? 150 : undefined}
                              min={type === "date" ? "1800-01-01" : undefined}
                              max={type === "date" ? today : undefined}
                              placeholder={placeholder}
                              value={partner[name]}
                              onChange={(event) => updatePartner(key, name, event.target.value)}
                              className="h-11 min-w-0 rounded-xl border-amber-200/90 bg-white text-slate-900"
                            />
                          </label>
                        ))}
                        <BirthPlacePicker
                          value={partner.place}
                          onChange={(place) => updatePartner(key, "place", place)}
                        />
                        {partner.place && (
                          <p className="text-xs text-slate-600">
                            Lat {partner.place.latitude} · Lon {partner.place.longitude} · UTC
                            {Number(partner.place.timezone) >= 0 ? "+" : ""}
                            {partner.place.timezone}
                          </p>
                        )}
                      </div>
                    )}
                  </fieldset>
                );
              })}
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={working}
              className="mt-5 h-11 bg-linear-to-r from-amber-300 to-orange-400 px-5 font-semibold text-slate-950 hover:brightness-95"
            >
              {working ? "Calculating match…" : "Calculate match"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </form>

          {saved.loading && !match && (
            <p role="status" className="text-sm text-slate-600">
              Opening saved match…
            </p>
          )}
          {saved.error && (
            <p role="alert" className="text-sm text-red-800">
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
          {summary && (
            <div ref={resultRef} tabIndex={-1} className="min-w-0 scroll-mt-28 outline-none">
              <MarriageMatchResult key={resultKey} summary={summary} saved={savedLabel} save={saveOnDevice} />
            </div>
          )}
        </div>

        {!hasAccount && deviceMatches.length > 0 && (
          <aside className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <h2 className="font-bold">Saved on this device</h2>
            <ul className="mt-2 divide-y divide-amber-200">
              {deviceMatches.map(({ key, summary: item }) => (
                <li key={key} className="flex items-center justify-between gap-3 py-1 text-sm">
                  <button
                    type="button"
                    onClick={() => setDeviceId(key)}
                    className="cursor-pointer rounded-md py-2 text-left font-semibold hover:underline"
                  >
                    {item.partners.map((partner) => partner.name).join(" & ")} · {item.score}/{item.maximum}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDeviceMatch(key)}
                    className="cursor-pointer p-2 text-slate-600 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
        {hasAccount && (
          <aside
            aria-labelledby="saved-matches"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4"
          >
            <h2 id="saved-matches" className="text-base font-bold text-slate-900">
              Saved matches
            </h2>
            {index.loading && (
              <p role="status" className="mt-2 text-sm text-slate-600">
                Loading saved matches…
              </p>
            )}
            {index.error && (
              <p role="alert" className="mt-2 text-sm text-red-800">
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
            {history?.data.length === 0 && (
              <p className="mt-2 text-sm text-slate-600">Your calculated matches will appear here.</p>
            )}
            <ul className="mt-2 space-y-1">
              {history?.data.map(({ id, boy_name, girl_name, score }) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={selectedId === id}
                    disabled={working}
                    onClick={() => setSelectedId(id)}
                    className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-amber-100 aria-pressed:bg-white"
                  >
                    <span className="min-w-0 wrap-break-word">
                      {boy_name} and {girl_name}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-amber-950">{score}/36</span>
                  </button>
                </li>
              ))}
            </ul>
            {history?.last_page > 1 && (
              <div className="mt-3 flex justify-between gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setHistoryPage(historyPage - 1)}
                  disabled={index.loading || historyPage <= 1}
                  className="cursor-pointer font-medium text-amber-900 disabled:cursor-default disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryPage(historyPage + 1)}
                  disabled={index.loading || historyPage >= history.last_page}
                  className="cursor-pointer font-medium text-amber-900 disabled:cursor-default disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

export default function MarriageMatch() {
  const isLoggedIn = useSelector((state) => state.userAuth.isLoggedIn);
  const hasAccount = isLoggedIn && localStorage.getItem("role_id") === "3";

  return (
    <AstrologyToolLayout
      wide
      title="Marriage Match"
      description="Enter both partners’ birth details to check their Kundli Milan score."
      icon={HeartHandshake}
    >
      <MarriageMatches key={hasAccount ? "account" : "guest"} hasAccount={hasAccount} />
    </AstrologyToolLayout>
  );
}
