"use client";
import { tr } from "../src/i18n/pick";

import { ShareLocation } from "./ShareLocation";
import { SHARE_TEXT, shareErrorText } from "../src/i18n/share";
import { normaliseCode } from "../src/schemas/share";
import { fetchShare, mapsLink, ShareError } from "../src/ui/shares";
import { useCallback, useEffect, useRef, useState } from "react";
import { condition, msg } from "../src/i18n/messages";
import { time12 } from "../src/i18n/time";
import type { Lang, Units, WeatherReport } from "../src/models/types";
import { ApiError, explain, fetchWeather } from "../src/ui/api";
import { rd, shortPlace, skyFor, SKY_COLOR } from "../src/ui/format";
import { placeTime } from "../src/ui/clock";
import { fromHash, parseSearch, queryKey, toHash, type Query } from "../src/ui/query";
import { Hero } from "./Hero";
import { Alerts, Decisions, Farm } from "./LocalPanels";
import { Details, HourlyStrip, Report } from "./Panels";
import { WeekTable } from "./WeekTable";
import { ReportTools, SavedPlaces, type SavedPlace } from "./SideBits";
import { Subscribe } from "./Subscribe";
import { Health } from "./Health";
import { useSettings } from "./shell/Settings";
import { SUBSCRIBE_TEXT } from "../src/i18n/subscribe";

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

/** The last good reading per place, so the page still has something to show without a connection. */
interface Cached {
  key: string;
  units: Units;
  lang: Lang;
  data: WeatherReport;
}

function cachedFor(key: string, units: Units, lang: Lang): WeatherReport | null {
  const c = readStore<Cached | null>("cs.last", null);
  return c && c.key === key && c.units === units && c.lang === lang && c.data?.now && c.data?.local ? c.data : null;
}

export function WeatherApp() {
  const { lang, units, ready: settingsReady } = useSettings();
  const started = useRef(false);
  const queryRef = useRef<Query>({});
  const [query, setQuery] = useState<Query>({});
  const [label, setLabel] = useState<string | null>(null);
  const [data, setData] = useState<WeatherReport | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [offlineFrom, setOfflineFrom] = useState<string | null>(null);
  const [notice, setNotice] = useState<"locationFail" | "noGeo" | null>(null);
  const [shareProblem, setShareProblem] = useState<string | null>(null);
  const [sharedAt, setSharedAt] = useState<{ lat: number; lon: number } | null>(null);
  const [subNotice, setSubNotice] = useState<"subscribed" | "unsubscribed" | "badLink" | "serverError" | null>(null);
  const [busy, setBusy] = useState(true);
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [ready, setReady] = useState(false);
  const [motion, setMotion] = useState(true);
  const [now, setNow] = useState<Date | null>(null);
  const lastFetch = useRef(0);
  const inflight = useRef<AbortController | null>(null);

  const load = useCallback(async (q: Query, u: Units, l: Lang, silent = false) => {
    inflight.current?.abort();
    const ctl = new AbortController();
    inflight.current = ctl;
    if (!silent) setBusy(true);
    try {
      const d = await fetchWeather(q, u, l, ctl.signal);
      setData(d);
      lastFetch.current = Date.now();
      writeStore("cs.lastQuery", q);
      setErrorStatus(null);
      setOfflineFrom(null);
      setNotice(null);
      writeStore("cs.last", { key: queryKey(q), units: u, lang: l, data: d } satisfies Cached);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      const status = e instanceof ApiError ? e.status : 0;
      const cached = status === 0 ? cachedFor(queryKey(q), u, l) : null;
      if (cached) {
        setData(cached);
        setOfflineFrom(cached.localTime.slice(11, 16));
        setErrorStatus(null);
      } else {
        setErrorStatus(status);
      }
    } finally {
      if (inflight.current === ctl) setBusy(false);
    }
  }, []);

  // First load, once language and units are known: read the place from the address bar, then fetch.
  useEffect(() => {
    if (!settingsReady || started.current) return;
    started.current = true;
    const fromUrl = fromHash(window.location.hash);
    const u = units;
    const l = lang;
    const q = fromUrl.query ?? {};
    queryRef.current = q;
    setQuery(q);
    setSaved(validSaved(readStore<unknown>("cs.places", [])));
    setMotion(readStore<boolean>("cs.anim", true) !== false);

    // Coming back from a link in an email: show the result once, then tidy the address bar.
    const sp = new URLSearchParams(window.location.search);
    const result = sp.get("subscribed") ? "subscribed" : sp.get("unsubscribed") ? "unsubscribed" : sp.get("sub_error") === "link" ? "badLink" : sp.get("sub_error") ? "serverError" : null;
    if (result) {
      setSubNotice(result);
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.hash);
      } catch {
        // not important
      }
    }
    setReady(true);
    // A shared-location link: "/#s=KT4F7Q" (or "?s=KT4F7Q") opens that person's location.
    const sharedCode = normaliseCode(new URLSearchParams(window.location.hash.replace(/^#/, "")).get("s") ?? sp.get("s") ?? "");
    if (sharedCode) {
      void openShare(sharedCode).then((err) => {
        if (err) void load(q, u, l);
      });
      return;
    }
    void load(q, u, l);

    // Offline support: the page itself opens without a connection after the first visit.
    if ("serviceWorker" in navigator && window.location.protocol === "https:") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [settingsReady, units, lang, load]);

  useEffect(() => () => inflight.current?.abort(), []);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  // Language or units changed in the menu: fetch again in the new choice.
  const lastSettings = useRef("");
  useEffect(() => {
    const key = `${lang}|${units}`;
    if (!started.current || lastSettings.current === "") {
      lastSettings.current = key;
      return;
    }
    if (lastSettings.current === key) return;
    lastSettings.current = key;
    void load(queryRef.current, units, lang);
  }, [lang, units, load]);

  // Check again every ten minutes without flashing the page.
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => void load(query, units, lang, true), REFRESH_MS);
    return () => clearInterval(id);
  }, [ready, query, units, lang, load]);

  // The clock keeps time every second, independently of the weather reading.
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Phones pause hidden pages. When the person comes back, catch up straight away if the reading is old.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== "visible") return;
      setNow(new Date());
      if (Date.now() - lastFetch.current > 5 * 60 * 1000) void load(query, units, lang, true);
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [query, units, lang, load]);

  // Try again as soon as the phone is back online.
  useEffect(() => {
    const again = () => void load(query, units, lang, true);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [query, units, lang, load]);

  const m = msg(lang);
  const sky = data ? skyFor(data) : "clear-day";
  const currentLabel = label ?? data?.place ?? "";
  const clock = data && now ? placeTime(data.timezone, now) : null;

  // Keep the address bar, tab title, page language and phone toolbar colour in step with the screen.
  useEffect(() => {
    if (!data) return;
    document.title = `${rd(data.now.temp)}${data.units.temp} ${tr(lang, "in", "a", "à")} ${shortPlace(currentLabel)} | ClimaSense`;
    try {
      window.history.replaceState(null, "", toHash(query, units, lang) || window.location.pathname);
    } catch {
      // Some embedded browsers block this; sharing links is a convenience only.
    }
  }, [data, currentLabel, query, units, lang]);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", SKY_COLOR[sky]);
  }, [sky]);

  /** Opens someone's shared location; returns an error message to show, or null when it worked. */
  const openShare = async (code: string, banner = true): Promise<string | null> => {
    try {
      const s = await fetchShare(code);
      const q = { lat: s.lat.toFixed(2), lon: s.lon.toFixed(2) };
      setQuery(q);
      setLabel(SHARE_TEXT[lang].sharedBy(s.name, s.place));
      setSharedAt({ lat: s.lat, lon: s.lon });
      setNotice(null);
      setShareProblem(null);
      void load(q, units, lang);
      window.scrollTo({ top: 0 });
      return null;
    } catch (e) {
      const text = shareErrorText(e instanceof ShareError ? e.status : 0, lang);
      if (banner) setShareProblem(text);
      return text;
    }
  };

  const search = (value: string) => {
    // A share code like "KT4 F7Q" typed in the search box opens that person's location.
    const code = normaliseCode(value);
    if (code) {
      void openShare(code);
      return;
    }
    setShareProblem(null);
    setSharedAt(null);
    const q = parseSearch(value);
    if (!q) return;
    setQuery(q);
    setLabel(null);
    void load(q, units, lang);
  };


  const locate = () => {
    if (!navigator.geolocation) {
      setNotice("noGeo");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const q = { lat: p.coords.latitude.toFixed(4), lon: p.coords.longitude.toFixed(4) };
        setQuery(q);
        setLabel(tr(lang, "Your location", "Wurina", "Ma position"));
        void load(q, units, lang);
      },
      () => setNotice("locationFail"),
      { timeout: 10000 },
    );
  };

  const isSaved = saved.some((p) => queryKey(p.query) === queryKey(query));

  const toggleSave = () => {
    const next = isSaved ? saved.filter((p) => queryKey(p.query) !== queryKey(query)) : [...saved, { label: currentLabel, query }].slice(0, MAX_SAVED);
    setSaved(next);
    writeStore("cs.places", next);
  };

  const goSaved = (p: SavedPlace) => {
    setQuery(p.query);
    setLabel(p.label);
    void load(p.query, units, lang);
  };

  const removeSaved = (i: number) => {
    const next = saved.filter((_, idx) => idx !== i);
    setSaved(next);
    writeStore("cs.places", next);
  };

  const refresh = () => void load(query, units, lang);
  const toggleMotion = () => {
    setMotion(!motion);
    writeStore("cs.anim", !motion);
  };
  const problem = errorStatus === null ? null : explain(errorStatus, lang);
  // A new key for each new reading re-mounts the panels, so their one-time motion plays again.
  const readingKey = data ? `${data.place}|${data.units.temp}|${data.lang}|${data.localTime}` : "none";
  const noticeText = offlineFrom ? m.offline(time12(offlineFrom, lang)) : notice ? m.ui[notice] : null;

  // One short line for screen readers whenever the weather on screen changes.
  const status = busy ? m.ui.statusLoading : data ? m.status(shortPlace(currentLabel), rd(data.now.temp), condition(data.now.conditions, lang).toLowerCase()) : "";

  return (
    <div data-weather={sky} className="min-h-dvh">
      <p role="status" className="sr-only">
        {status}
      </p>
      <a href="#report" className="absolute -top-12 left-3 z-10 rounded-lg bg-white px-3 py-2 text-[#122033] focus:top-3">
        {m.ui.skip}
      </a>

      <Hero
        data={data}
        label={currentLabel}
        clock={clock}
        busy={busy}
        lang={lang}
        saved={isSaved}
        motion={motion}
        onToggleMotion={toggleMotion}
        onSearch={search}
        onLocate={locate}
        onToggleSave={toggleSave}
      />

      <main aria-busy={busy} className="relative mx-auto max-w-[1180px] px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        {data && (
          <div className="mb-6">
            <WeekTable key={`w-${readingKey}`} days={data.days} lang={lang} />
          </div>
        )}
        {subNotice && (
          <div role="status" className={`mb-6 rounded-2xl border-l-4 bg-panel px-5 py-4 font-semibold ${subNotice === "subscribed" || subNotice === "unsubscribed" ? "border-[#15803d]" : "border-warn"}`}>
            {SUBSCRIBE_TEXT[lang][subNotice]}
          </div>
        )}
        {sharedAt && queryKey(query) === queryKey({ lat: sharedAt.lat.toFixed(2), lon: sharedAt.lon.toFixed(2) }) && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-panel px-5 py-4">
            <a href={mapsLink(sharedAt.lat, sharedAt.lon)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-bold text-white no-underline">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11z" />
                <circle cx="12" cy="10" r="2.2" />
              </svg>
              {SHARE_TEXT[lang].maps}
            </a>
            <span className="text-[.88rem] text-ink2">{SHARE_TEXT[lang].mapsNote}</span>
          </div>
        )}
        {shareProblem && !problem && (
          <div role="alert" className="mb-6 rounded-2xl border-l-4 border-warn bg-panel px-5 py-4">
            <p className="m-0">{shareProblem}</p>
          </div>
        )}
        {(problem || noticeText) && (
          <div role="alert" className="mb-6 rounded-2xl border-l-4 border-warn bg-panel px-5 py-4">
            <p className="m-0 mb-1.5">{problem?.message ?? noticeText}</p>
            {problem?.canRetry && (
              <button type="button" onClick={refresh} className="min-h-11 border-0 bg-transparent px-1 font-semibold text-accent underline underline-offset-[3px]">
                {m.ui.retry}
              </button>
            )}
          </div>
        )}

        <div className="grid gap-6 min-[900px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-8">
          <div className="grid min-w-0 content-start gap-6">
            {data ? (
              <Report key={`r-${readingKey}`} data={data} lang={lang} onRefresh={refresh} tools={<ReportTools data={data} lang={lang} label={currentLabel} />} />
            ) : busy ? (
              <div aria-hidden="true" className="grid gap-6">
                <div className="cs-skeleton h-32" />
                <div className="cs-skeleton h-52" />
                <div className="cs-skeleton h-40" />
              </div>
            ) : null}
            {data && <Alerts key={`a-${readingKey}`} data={data} lang={lang} />}
            {data && <Health key={`hl-${readingKey}`} data={data} lang={lang} />}
            {data && <Decisions key={`d-${readingKey}`} data={data} lang={lang} />}
            {data && <HourlyStrip key={`h-${readingKey}`} hours={data.next6} lang={lang} />}
          </div>
          <aside className="grid min-w-0 content-start gap-6">
            {data && <Details key={`n-${readingKey}`} data={data} lang={lang} />}
            {data && <Subscribe lang={lang} units={units} query={query} place={shortPlace(currentLabel)} />}
            {data && <Farm key={`f-${readingKey}`} data={data} lang={lang} />}
            <ShareLocation lang={lang} onOpen={(c) => openShare(c, false)} />
            <SavedPlaces places={saved} current={query} lang={lang} onGo={goSaved} onRemove={removeSaved} />
          </aside>
        </div>
      </main>

    </div>
  );
}
