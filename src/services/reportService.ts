import type { Config } from "../core/config";
import type { Logger } from "../core/logger";
import type { SummarySource, WeatherFacts } from "../models/types";
import { requestReport } from "../repositories/anthropic";
import type { HttpDeps } from "../repositories/openMeteo";
import type { ReportCache } from "../repositories/reportCache";

export function ruleReport(x: WeatherFacts): string {
  const n = x.now;
  const u = x.units;
  const today = x.days[0]!;
  const rainSoon = Math.max(0, ...x.next6.map((h) => h.rainChance ?? 0));
  return [
    `Right now in ${x.place} (${x.localTime.slice(11)} local): ${n.conditions.toLowerCase()}, ${n.temp}${u.temp}, feels like ${n.feelsLike}${u.temp}.`,
    `Humidity ${n.humidity}%, wind ${n.windSpeed} ${u.speed} from the ${n.windFrom} (gusts ${n.windGusts} ${u.speed}), cloud cover ${n.cloudCover}%.`,
    n.precipitationNow > 0
      ? `It is raining/precipitating now: ${n.precipitationNow} ${u.precip}.`
      : `No precipitation at the moment; peak rain chance over the next 6 hours is ${rainSoon}%.`,
    `Today: high ${today.high}${u.temp}, low ${today.low}${u.temp}, rain chance up to ${today.rainChance ?? 0}%, UV index up to ${today.uvMax}. Sunset ${today.sunset}.`,
  ].join(" ");
}

// ---- grounding: an AI report may only state numbers that are in the data ----

const NUMBER = /\d+(?:\.\d+)?/g;
// Plain structural counts such as "next 6 hours" or "3-day outlook" are not measurements.
const STRUCTURAL = /\b(?:[1-6]|24)[ -](?:hours?|days?)\b/gi;

const TIME = /\b\d{1,2}:\d{2}\b/g;
const padTime = (t: string): string => (t.length === 4 ? `0${t}` : t);

interface Allowed {
  numbers: Set<number>;
  times: Set<string>;
}

// Clock times are compared whole ("18:12"), so their digits cannot vouch for unrelated numbers.
function collect(value: unknown, into: Allowed): void {
  if (typeof value === "number" && Number.isFinite(value)) {
    const a = Math.abs(value);
    into.numbers.add(a);
    into.numbers.add(Math.round(a));
    into.numbers.add(Number(a.toFixed(1)));
  } else if (typeof value === "string") {
    for (const t of value.match(TIME) ?? []) into.times.add(padTime(t));
    for (const m of value.replace(TIME, " ").match(NUMBER) ?? []) into.numbers.add(Number(m));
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
  for (const t of new Set((text.match(TIME) ?? []).map(padTime))) if (!allowed.times.has(t)) unknown.push(t);

  const rest = text.replace(TIME, " ").replace(STRUCTURAL, " ");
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
  build(facts: WeatherFacts, useAI: boolean): Promise<Report>;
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
    async build(facts, useAI) {
      const fallback: Report = { text: ruleReport(facts), source: "rules" };
      if (!useAI || !cfg.anthropicApiKey) return fallback;

      const key = `${facts.lat.toFixed(2)},${facts.lon.toFixed(2)},${facts.units.temp},${facts.localTime.slice(0, 13)}`;
      const hit = cache.get(key);
      if (hit) return { text: hit, source: "ai" };
      if (!cache.tryUseBudget()) {
        log.warn("ai budget spent, using rules");
        return fallback;
      }

      try {
        const text = await requestReport(facts, { apiKey: cfg.anthropicApiKey, model: cfg.anthropicModel }, http);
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
