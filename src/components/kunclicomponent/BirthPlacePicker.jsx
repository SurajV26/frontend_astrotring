import { useEffect, useId, useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { fetchBirthLocations } from "@/lib/personalAstrology";

export default function BirthPlacePicker({ label = "Birthplace", value, onChange }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(null);
  const term = value ? "" : query.trim();
  const display = typeof value === "string" ? value : value?.displayName || value?.place || query;

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetchBirthLocations(term, controller.signal)
        .then((data) => {
          const places = data.filter((place) =>
            (place.displayName || place.place) && [place.latitude, place.longitude, place.timezone]
              .every((value) => value != null && value !== "" && Number.isFinite(Number(value))),
          );
          if (!controller.signal.aborted) setSearch({ term, places });
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearch({ term, error: "Could not load birthplace suggestions. Please try again." });
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const result = search?.term === term ? search : null;
  const searching = term.length >= 2 && !result;

  return (
    <div className="grid min-w-0 gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium text-slate-700">{label}</label>
      <Input
        id={id}
        type="search"
        value={display}
        maxLength={100}
        autoComplete="off"
        placeholder="Search for a city"
        aria-describedby={`${id}-status`}
        onChange={(event) => {
          setQuery(event.target.value);
          onChange(null);
        }}
        className="h-11 rounded-xl border-amber-200/90 bg-white text-slate-900"
      />
      <p id={`${id}-status`} role="status" className="text-xs text-slate-600">
        {searching && "Finding places…"}
        {result?.error}
        {result?.places?.length === 0 && "No matching places found."}
        {result?.places?.length > 0 && "Choose a matching city below."}
        {value && typeof value === "object" && "Birthplace selected."}
      </p>
      {result?.places?.length > 0 && (
        <ul aria-label="Birthplace suggestions" className="max-h-52 divide-y divide-amber-100 overflow-auto rounded-xl border border-amber-200 bg-white">
          {result.places.map((place) => (
            <li key={`${place.displayName}-${place.latitude}-${place.longitude}`}>
              <button
                type="button"
                onClick={() => onChange(place)}
                className="flex min-h-10 w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs text-slate-800 hover:bg-amber-50 focus-visible:bg-amber-50"
              >
                <MapPin aria-hidden="true" className="size-4 shrink-0 text-amber-800" />
                {place.displayName || place.place}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
