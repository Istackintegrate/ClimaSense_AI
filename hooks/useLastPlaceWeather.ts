"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../components/shell/Settings";
import type { WeatherReport } from "../src/models/types";
import { ApiError, fetchWeather } from "../src/ui/api";
import { parseSearch, type Query } from "../src/ui/query";

function readQuery(): Query {
  try {
    const v = window.localStorage.getItem("cs.lastQuery");
    const q = v ? (JSON.parse(v) as Query) : {};
    return q && typeof q === "object" ? q : {};
  } catch {
    return {};
  }
}

/** The weather for the place last viewed on any page (Katsina if none), in the chosen language and units. */
export function useLastPlaceWeather() {
  const { lang, units, ready } = useSettings();
  const [query, setQuery] = useState<Query | null>(null);
  const [data, setData] = useState<WeatherReport | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  // Bumped every ten minutes and when the phone comes back to this tab, so the advice stays current by itself.
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 10 * 60 * 1000);
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) setTick((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const inflight = useRef<AbortController | null>(null);

  useEffect(() => {
    if (ready && query === null) setQuery(readQuery());
  }, [ready, query]);

  useEffect(() => {
    if (!ready || query === null) return;
    inflight.current?.abort();
    const ctl = new AbortController();
    inflight.current = ctl;
    setBusy(true);
    fetchWeather(query, units, lang, ctl.signal)
      .then((d) => {
        setData(d);
        setError(null);
        try {
          window.localStorage.setItem("cs.lastQuery", JSON.stringify(query));
        } catch {
          // fine
        }
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof ApiError ? e.status : 0);
      })
      .finally(() => {
        if (inflight.current === ctl) setBusy(false);
      });
    return () => ctl.abort();
  }, [ready, query, units, lang, tick]);

  const search = useCallback((text: string) => {
    const q = parseSearch(text);
    if (q) setQuery(q);
  }, []);

  return { data, error, busy, lang, units, search };
}
