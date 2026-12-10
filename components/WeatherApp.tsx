"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Units, WeatherReport } from "../src/models/types";
import { ApiError, explain, fetchWeather } from "../src/ui/api";
import { rd, shortPlace, skyFor, SKY_COLOR } from "../src/ui/format";
import { fromHash, parseSearch, queryKey, toHash, type Query } from "../src/ui/query";
import { DailyRange, Details, HourlyStrip, Report } from "./Panels";
import { Hero } from "./Hero";
import { ConnectorPanel, SavedPlaces, type SavedPlace } from "./SideBits";

const REFRESH_MS = 10 * 60 * 1000;
const MAX_SAVED = 12;

function readStore<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked (private mode); the page still works without it.
  }
}

function validSaved(list: unknown): SavedPlace[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p): p is SavedPlace => !!p && typeof p.label === "string" && !!p.query && typeof p.query === "object")
    .slice(0, MAX_SAVED);
}

export function WeatherApp() {
  const [units, setUnits] = useState<Units>("metric");
  const [query, setQuery] = useState<Query>({});
  const [label, setLabel] = useState<string | null>(null);
  const [data, setData] = useState<WeatherReport | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [ready, setReady] = useState(false);
  const [motion, setMotion] = useState(true);
  const inflight = useRef<AbortController | null>(null);

  const load = useCallback(async (q: Query, u: Units, silent = false) => {
    inflight.current?.abort();
    const ctl = new AbortController();
    inflight.current = ctl;
    if (!silent) setBusy(true);
    try {
      const d = await fetchWeather(q, u, ctl.signal);
      setData(d);
      setErrorStatus(null);
      setNotice(null);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setErrorStatus(e instanceof ApiError ? e.status : 0);
    } finally {
      if (inflight.current === ctl) setBusy(false);
    }
  }, []);

  // First load: read the address bar and this device's saved settings, then fetch.
  useEffect(() => {
    const fromUrl = fromHash(window.location.hash);
    const storedUnits = readStore<Units>("cs.units", "metric");
    const u: Units = fromUrl.units ?? (storedUnits === "imperial" ? "imperial" : "metric");
    const q = fromUrl.query ?? {};
    setUnits(u);
    setQuery(q);
    setSaved(validSaved(readStore<unknown>("cs.places", [])));
    setMotion(readStore<boolean>("cs.motion", true) !== false);
    setReady(true);
    void load(q, u);
    return () => inflight.current?.abort();
  }, [load]);

  // Check again every ten minutes without flashing the page.
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => void load(query, units, true), REFRESH_MS);
    return () => clearInterval(id);
  }, [ready, query, units, load]);

  // Keep the address bar, tab title and phone toolbar colour in step with what is on screen.
  const sky = data ? skyFor(data) : "clear-day";
  useEffect(() => {
    if (!data) return;
    document.title = `${rd(data.now.temp)}${data.units.temp} in ${shortPlace(label ?? data.place)} | ClimaSense`;
    try {
      window.history.replaceState(null, "", toHash(query, units) || window.location.pathname);
    } catch {
      // Some embedded browsers block this; sharing links is a convenience only.
    }
  }, [data, label, query, units]);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", SKY_COLOR[sky]);
  }, [sky]);

  const search = (value: string) => {
    const q = parseSearch(value);
    if (!q) return;
    setQuery(q);
    setLabel(null);
    void load(q, units);
  };

  const changeUnits = (u: Units) => {
    if (u === units) return;
    setUnits(u);
    writeStore("cs.units", u);
    void load(query, u);
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setNotice("Your browser can't share your location. Search for a city instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const q = { lat: p.coords.latitude.toFixed(4), lon: p.coords.longitude.toFixed(4) };
        setQuery(q);
        setLabel("Your location");
        void load(q, units);
      },
      () => setNotice("We couldn't get your location. Allow location access for this site, or search for a city instead."),
      { timeout: 10000 },
    );
  };

  const currentLabel = label ?? data?.place ?? "";
  const isSaved = saved.some((p) => queryKey(p.query) === queryKey(query));

  const toggleSave = () => {
    const next = isSaved ? saved.filter((p) => queryKey(p.query) !== queryKey(query)) : [...saved, { label: currentLabel, query }].slice(0, MAX_SAVED);
    setSaved(next);
    writeStore("cs.places", next);
  };

  const goSaved = (p: SavedPlace) => {
    setQuery(p.query);
    setLabel(p.label);
    void load(p.query, units);
  };

  const removeSaved = (i: number) => {
    const next = saved.filter((_, idx) => idx !== i);
    setSaved(next);
    writeStore("cs.places", next);
  };

  const refresh = () => void load(query, units);
  const toggleMotion = () => {
    setMotion(!motion);
    writeStore("cs.motion", !motion);
  };
  const problem = errorStatus === null ? null : explain(errorStatus);

  // One short line for screen readers whenever the weather on screen changes.
  const status = busy
    ? "Loading the weather."
    : data
      ? `Showing weather for ${shortPlace(currentLabel)}: ${rd(data.now.temp)} degrees, ${data.now.conditions.toLowerCase()}.`
      : "";

  return (
    <div data-sky={sky} className="min-h-dvh">
      <p role="status" className="sr-only">
        {status}
      </p>
      <a href="#report" className="absolute -top-12 left-3 z-10 rounded-lg bg-white px-3 py-2 text-[#122033] focus:top-3">
        Skip to the report
      </a>

      <Hero data={data} label={currentLabel} busy={busy} units={units} saved={isSaved} motion={motion} onToggleMotion={toggleMotion} onSearch={search} onLocate={locate} onUnits={changeUnits} onToggleSave={toggleSave} />

      <main aria-busy={busy} className="mx-auto max-w-[1080px] px-4 pb-14 pt-6 sm:px-5">
        {(problem || notice) && (
          <div role="alert" className="mb-5 rounded-r-xl border-l-4 border-warn bg-panel px-4 py-3">
            <p className="m-0 mb-1.5">{problem?.message ?? notice}</p>
            {problem?.canRetry && (
              <button type="button" onClick={refresh} className="min-h-11 border-0 bg-transparent px-1 font-semibold text-accent underline underline-offset-[3px]">
                Retry
              </button>
            )}
          </div>
        )}

        <div className="grid gap-6 min-[900px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-8">
          <div className="grid content-start gap-5">
            {data ? <Report data={data} onRefresh={refresh} /> : busy ? <p className="m-0 text-[1.2rem] text-ink2">Loading the latest readings.</p> : null}
            {data && <HourlyStrip hours={data.next6} />}
            {data && <DailyRange days={data.days} />}
          </div>
          <aside className="grid content-start gap-5">
            {data && <Details data={data} />}
            <SavedPlaces places={saved} current={query} onGo={goSaved} onRemove={removeSaved} />
            <ConnectorPanel />
          </aside>
        </div>
      </main>

      <footer className="mx-auto max-w-[1080px] px-5 pb-9 text-[.875rem] text-ink2">
        Live readings from{" "}
        <a href="https://open-meteo.com" rel="noopener" className="text-inherit">
          Open-Meteo
        </a>
        . The page checks again every 10 minutes.
      </footer>
    </div>
  );
}
