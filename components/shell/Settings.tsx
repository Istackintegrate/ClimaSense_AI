"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang, Units } from "../../src/models/types";
import { fromHash } from "../../src/ui/query";

interface Settings {
  lang: Lang;
  units: Units;
  /** False until the saved choices have been read, so pages don't fetch twice. */
  ready: boolean;
  setLang(l: Lang): void;
  setUnits(u: Units): void;
}

const Ctx = createContext<Settings>({ lang: "en", units: "metric", ready: false, setLang() {}, setUnits() {} });

function read<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; settings then last for this visit only.
  }
}

/** Language and units shared by every page, remembered on this device; a shared link can override them. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [units, setUnitsState] = useState<Units>("metric");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const h = fromHash(window.location.hash);
    const saved = read<Lang>("cs.lang", "en");
    const l = h.lang ?? (saved === "ha" || saved === "fr" ? saved : "en");
    const u = h.units ?? (read<Units>("cs.units", "metric") === "imperial" ? "imperial" : "metric");
    setLangState(l);
    setUnitsState(u);
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    write("cs.lang", l);
  }, []);
  const setUnits = useCallback((u: Units) => {
    setUnitsState(u);
    write("cs.units", u);
  }, []);

  return <Ctx.Provider value={{ lang, units, ready, setLang, setUnits }}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
