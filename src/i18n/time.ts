import type { Lang } from "../models/types";

/** "18:12" -> { h: 6, m: "12", period: "PM" } in English or "na yamma" in Hausa. */
export function parts(hhmm: string, lang: Lang): { h: number; m: string; period: string } {
  const [hs, ms = "00"] = hhmm.split(":");
  const h24 = Number(hs);
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  if (lang === "ha") {
    // Hausa speaks of the part of the day: morning, midday, evening, night.
    const period = h24 >= 5 && h24 < 12 ? "na safe" : h24 >= 12 && h24 < 16 ? "na rana" : h24 >= 16 && h24 < 19 ? "na yamma" : "na dare";
    return { h, m: ms, period };
  }
  if (lang === "fr") {
    // French on the 12-hour clock: "du matin", "de l'après-midi", "du soir".
    const period = h24 < 12 ? "du matin" : h24 < 18 ? "de l'après-midi" : "du soir";
    return { h, m: ms, period };
  }
  return { h, m: ms, period: h24 < 12 ? "AM" : "PM" };
}

/** Full 12-hour time: "6:12 PM" or "6:12 na yamma". */
export function time12(hhmm: string, lang: Lang = "en"): string {
  const p = parts(hhmm, lang);
  return `${p.h}:${p.m} ${p.period}`;
}

/** Hour only, for tight spaces: "4 PM". */
export function hour12(hhmm: string, lang: Lang = "en"): string {
  const p = parts(hhmm, lang);
  return p.m === "00" ? `${p.h} ${p.period}` : `${p.h}:${p.m} ${p.period}`;
}

export function durationText(totalMinutes: number, lang: Lang = "en"): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (lang === "ha") return h ? `awa ${h} da minti ${m}` : `minti ${m}`;
  if (lang === "fr") return h ? `${h} h ${m} min` : `${m} min`;
  return h ? `${h}h ${m}m` : `${m}m`;
}
