import { buildContainer, type Container } from "../../src/container";
import { loadConfig, type Config } from "../../src/core/config";
import type { RawForecast } from "../../src/models/types";

type Env = Record<string, string | undefined>;

export function testConfig(env: Env = {}): Config {
  return loadConfig(env);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** A realistic Open-Meteo response for 3 days starting 2026-12-10, "now" being 15:00. */
export function rawForecast(over: Partial<RawForecast["current"]> = {}, rain = 10): RawForecast {
  const hours: string[] = [];
  for (let d = 10; d <= 12; d++) for (let h = 0; h < 24; h++) hours.push(`2026-12-${d}T${pad(h)}:00`);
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
    },
    daily: {
      time: ["2026-12-10", "2026-12-11", "2026-12-12"],
      weather_code: [1, 2, 3],
      temperature_2m_max: [33.1, 32.4, 31.9],
      temperature_2m_min: [17.6, 18.2, 18.9],
      precipitation_sum: [0, 0.4, 1.2],
      precipitation_probability_max: [rain, 20, 35],
      sunrise: ["2026-12-10T06:41", "2026-12-11T06:42", "2026-12-12T06:42"],
      sunset: ["2026-12-10T18:12", "2026-12-11T18:12", "2026-12-12T18:13"],
      uv_index_max: [8.4, 8.1, 7.6],
    },
  };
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
export function fakeFetch(opts: { forecast?: RawForecast; geocode?: unknown; anthropic?: Responder; fail?: "forecast" | "geocode" | "all" } = {}): FakeFetch {
  const calls: Call[] = [];
  const f = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    calls.push({ url, init });
    if (opts.fail === "all") throw new TypeError("network down");
    if (url.startsWith("https://geocoding-api.open-meteo.com/")) {
      if (opts.fail === "geocode") return json({}, 500);
      return json(opts.geocode ?? katsina);
    }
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

export function containerWith(env: Env, ff: FakeFetch): Container {
  const c = buildContainer(testConfig(env), ff.fetch);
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
