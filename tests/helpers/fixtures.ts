import { buildContainer, type Container, type Overrides } from "../../src/container";
import { loadConfig, type Config } from "../../src/core/config";
import type { RawAir, RawForecast } from "../../src/models/types";

type Env = Record<string, string | undefined>;

export function testConfig(env: Env = {}): Config {
  return loadConfig(env);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export const DAYS = ["03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16"].map((d) => `2026-12-${d}`);
/** Index of "today" (2026-12-10) in the daily arrays, and of 00:00 today in the hourly arrays. */
export const TODAY = 7;
export const H0 = TODAY * 24;

/**
 * A realistic Open-Meteo response: 7 past days and 7 coming days, "now" being 2026-12-10 15:00.
 * The three days shown on the page keep fixed values so tests can assert on them.
 */
export function rawForecast(over: Partial<RawForecast["current"]> = {}, rain = 10): RawForecast {
  const hours: string[] = [];
  for (const day of DAYS) for (let h = 0; h < 24; h++) hours.push(`${day}T${pad(h)}:00`);
  const shown = { code: [1, 2, 3], max: [33.1, 32.4, 31.9], min: [17.6, 18.2, 18.9], sum: [0, 0.4, 1.2], prob: [rain, 20, 35], uv: [8.4, 8.1, 7.6] };
  const daily = (shownValues: (number | null)[], fill: number | null) => DAYS.map((_, i) => (i >= TODAY && i < TODAY + 3 ? shownValues[i - TODAY]! : fill));
  return {
    timezone: "Africa/Lagos",
    current: {
      time: "2026-12-10T15:00",
      temperature_2m: 31.4,
      relative_humidity_2m: 18,
      apparent_temperature: 29.8,
      is_day: 1,
      precipitation: 0,
      weather_code: 1,
      cloud_cover: 12,
      pressure_msl: 1011.2,
      wind_speed_10m: 14.5,
      wind_direction_10m: 45,
      wind_gusts_10m: 26.3,
      ...over,
    },
    hourly: {
      time: hours,
      temperature_2m: hours.map((_, i) => 20 + (i % 24) / 2),
      precipitation_probability: hours.map(() => rain),
      weather_code: hours.map(() => 1),
      apparent_temperature: hours.map((_, i) => 20 + (i % 24) / 2),
      relative_humidity_2m: hours.map(() => 18),
      wind_speed_10m: hours.map(() => 10),
      wind_gusts_10m: hours.map(() => 20),
      precipitation: hours.map(() => 0),
      visibility: hours.map(() => 20000),
      soil_moisture_0_to_1cm: hours.map(() => 0.08),
    },
    daily: {
      time: DAYS,
      weather_code: daily(shown.code, 1) as number[],
      temperature_2m_max: daily(shown.max, 33) as number[],
      temperature_2m_min: daily(shown.min, 18) as number[],
      precipitation_sum: daily(shown.sum, 0) as number[],
      precipitation_probability_max: daily(shown.prob, 10),
      sunrise: DAYS.map((d) => `${d}T06:41`),
      sunset: DAYS.map((d) => `${d}T18:12`),
      uv_index_max: daily(shown.uv, 8) as number[],
      sunshine_duration: DAYS.map(() => 39600),
      shortwave_radiation_sum: DAYS.map(() => 21.5),
      et0_fao_evapotranspiration: DAYS.map(() => 5.2),
    },
  };
}

export function rawAir(over: Partial<RawAir["current"]> = {}): RawAir {
  return { current: { time: "2026-12-10T15:00", us_aqi: 42, pm10: 20.4, pm2_5: 8.1, dust: 12, ...over } };
}

export interface Call {
  url: string;
  init?: RequestInit | undefined;
}

type Responder = (url: string, init?: RequestInit) => Response | Promise<Response>;

export interface FakeFetch {
  fetch: typeof fetch;
  calls: Call[];
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const katsina = { results: [{ name: "Katsina", admin1: "Katsina", country: "Nigeria", latitude: 12.99, longitude: 7.6 }] };

/** A stand-in for the network: geocoder, forecast and Anthropic each answer from fixtures. */
export function fakeFetch(
  opts: { forecast?: RawForecast; geocode?: unknown; air?: RawAir | "fail"; anthropic?: Responder; fail?: "forecast" | "geocode" | "all" } = {},
): FakeFetch {
  const calls: Call[] = [];
  const f = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    calls.push({ url, init });
    if (opts.fail === "all") throw new TypeError("network down");
    if (url.startsWith("https://geocoding-api.open-meteo.com/")) {
      if (opts.fail === "geocode") return json({}, 500);
      return json(opts.geocode ?? katsina);
    }
    if (url.startsWith("https://air-quality-api.open-meteo.com/")) {
      if (opts.air === "fail") return json({}, 503);
      return json(opts.air ?? rawAir());
    }
    if (url.startsWith("https://archive-api.open-meteo.com/")) return json({ daily: archiveDaily() });
    if (url.startsWith("https://api.open-meteo.com/")) {
      if (opts.fail === "forecast") return json({}, 500);
      return json(opts.forecast ?? rawForecast());
    }
    if (url.startsWith("https://api.anthropic.com/")) {
      if (!opts.anthropic) throw new Error("unexpected Anthropic call");
      return opts.anthropic(url, init);
    }
    throw new Error(`unexpected request to ${url}`);
  };
  return { fetch: f as typeof fetch, calls };
}

export function anthropicReply(text: string): Responder {
  return () => json({ content: [{ type: "text", text }] });
}

export function containerWith(env: Env, ff: FakeFetch, over: Overrides = {}): Container {
  const c = buildContainer(testConfig(env), ff.fetch, over);
  // Keep test output quiet.
  return { ...c, log: { info() {}, warn() {}, error() {} } };
}

export function get(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, { headers });
}

export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Two years of daily records for a Sahel-like place: hot and dry, with rain June to September. */
export function archiveDaily() {
  const time: string[] = [], t: number[] = [], tn: number[] = [], tx: number[] = [], p: number[] = [], e: number[] = [];
  for (const y of [2024, 2025]) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) {
    time.push(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    const hot = m >= 3 && m <= 5, wet = m >= 6 && m <= 9, cold = m === 12 || m === 1;
    t.push(cold ? 22 : hot ? 32 : 27); tn.push(cold ? 12 : hot ? 24 : 21); tx.push(cold ? 31 : hot ? 39 : 33);
    p.push(wet ? 5 : 0); e.push(5);
  }
  return { time, temperature_2m_mean: t, temperature_2m_min: tn, temperature_2m_max: tx, precipitation_sum: p, et0_fao_evapotranspiration: e };
}
