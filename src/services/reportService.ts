import type { Config } from "../core/config";
import type { Logger } from "../core/logger";
import { condition, direction, msg, time12 } from "../i18n/messages";
import type { Lang, SummarySource, WeatherFacts } from "../models/types";
import { requestReport } from "../repositories/anthropic";
import type { HttpDeps } from "../repositories/openMeteo";
import type { ReportCache } from "../repositories/reportCache";

export function ruleReport(x: WeatherFacts, lang: Lang = "en"): string {
  const n = x.now;
  const u = x.units;
  const today = x.days[0]!;
  const rainSoon = Math.max(0, ...x.next6.map((h) => h.rainChance ?? 0));
  return msg(lang).report({
    place: x.place,
    time: time12(x.localTime.slice(11, 16), lang),
    cond: condition(n.conditions, lang),
    temp: `${n.temp}${u.temp}`,
    feels: `${n.feelsLike}${u.temp}`,
    humidity: n.humidity,
    wind: `${n.windSpeed} ${u.speed}`,
    windFrom: direction(n.windFrom, lang),
    gusts: `${n.windGusts} ${u.speed}`,
    cloud: n.cloudCover,
    rainNow: n.precipitationNow > 0 ? `${n.precipitationNow} ${u.precip}` : null,
    rainSoon,
    high: `${today.high}${u.temp}`,
    low: `${today.low}${u.temp}`,
    rainToday: today.rainChance ?? 0,
    uv: today.uvMax,
    sunset: time12(today.sunset, lang),
  });
}

// ---- grounding: an AI report may only state numbers that are in the data ----

const NUMBER = /\d+(?:\.\d+)?/g;
// Plain structural counts such as "next 6 hours" or "3-day outlook" are not measurements.
const STRUCTURAL = /\b(?:[1-7]|24)[ -](?:hours?|days?)\b|\b(?:awa|kwana)\s(?:[1-7]|24)\b/gi;

// Clock times in any of the forms a report may use: "18:12", "6:12 PM", "6 PM", "6:12 na yamma".
const TIME_12 = /\b(\d{1,2})(?::(\d{2}))?\s?(?:AM|PM|am|pm|a\.m\.|p\.m\.)/g;
const TIME_24 = /\b(\d{1,2}):(\d{2})\b/g;

/** Compares times on a 12-hour dial ("18:12" and "6:12 PM" are the same key), since reports may use either. */
const dialKey = (h: string, m = "00") => `${Number(h) % 12 === 0 ? 12 : Number(h) % 12}:${m}`;

interface Allowed {
  numbers: Set<number>;
  times: Set<string>;
}

function stripTimes(text: string, onTime: (key: string) => void): string {
  return text
    .replace(TIME_12, (_m, h: string, mm?: string) => {
      onTime(dialKey(h, mm ?? "00"));
      return " ";
    })
    .replace(TIME_24, (_m, h: string, mm: string) => {
      onTime(dialKey(h, mm));
      return " ";
    });
}

// Clock times are compared whole, so their digits cannot vouch for unrelated numbers.
function collect(value: unknown, into: Allowed): void {
  if (typeof value === "number" && Number.isFinite(value)) {
    const a = Math.abs(value);
    into.numbers.add(a);
    into.numbers.add(Math.round(a));
    into.numbers.add(Number(a.toFixed(1)));
  } else if (typeof value === "string") {
    const rest = stripTimes(value, (k) => into.times.add(k));
    for (const m of rest.match(NUMBER) ?? []) into.numbers.add(Number(m));
  } else if (Array.isArray(value)) {
    for (const v of value) collect(v, into);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collect(v, into);
  }
}

export interface GroundingResult {
  ok: boolean;
  unknown: (number | string)[];
}

/** Lists every number or clock time in `text` that does not appear in `facts` (rounding allowed). */
export function checkGrounding(text: string, facts: WeatherFacts): GroundingResult {
  const allowed: Allowed = { numbers: new Set(), times: new Set() };
  collect(facts, allowed);

  const unknown: (number | string)[] = [];
  const seen = new Set<string>();
  const rest = stripTimes(text, (k) => {
    if (!allowed.times.has(k) && !seen.has(k)) unknown.push(k);
    seen.add(k);
  }).replace(STRUCTURAL, " ");
  for (const n of new Set((rest.match(NUMBER) ?? []).map(Number))) if (!allowed.numbers.has(n)) unknown.push(n);
  return { ok: unknown.length === 0, unknown };
}

const MIN_LENGTH = 40;
const MAX_LENGTH = 1200;

export interface Report {
  text: string;
  source: SummarySource;
}

export interface ReportService {
  build(facts: WeatherFacts, useAI: boolean, lang?: Lang): Promise<Report>;
}

export interface ReportDeps {
  cfg: Config;
  http: HttpDeps;
  cache: ReportCache;
  log: Logger;
}

/**
 * Writes the report. The AI is tried first and its text is accepted only if it passes the grounding
 * check; on any failure, missing key, spent budget or invented number the rule-based report is used.
 */
export function createReportService(deps: ReportDeps): ReportService {
  const { cfg, http, cache, log } = deps;

  return {
    async build(facts, useAI, lang = "en") {
      const fallback: Report = { text: ruleReport(facts, lang), source: "rules" };
      if (!useAI || !cfg.anthropicApiKey) return fallback;

      const key = `${facts.lat.toFixed(2)},${facts.lon.toFixed(2)},${facts.units.temp},${facts.localTime.slice(0, 13)},${lang}`;
      const hit = cache.get(key);
      if (hit) return { text: hit, source: "ai" };
      if (!cache.tryUseBudget()) {
        log.warn("ai budget spent, using rules");
        return fallback;
      }

      try {
        const text = await requestReport(facts, { apiKey: cfg.anthropicApiKey, model: cfg.anthropicModel }, http, lang);
        if (!text || text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
          log.warn("ai report rejected: length");
          return fallback;
        }
        const g = checkGrounding(text, facts);
        if (!g.ok) {
          log.warn("ai report rejected: numbers not in the data", { unknown: g.unknown.slice(0, 5) });
          return fallback;
        }
        cache.set(key, text);
        return { text, source: "ai" };
      } catch (e) {
        log.warn("ai report failed, using rules", { error: e instanceof Error ? e.message : String(e) });
        return fallback;
      }
    },
  };
}
