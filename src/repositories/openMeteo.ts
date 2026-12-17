import { errors } from "../core/errors";
import type { Place, RawAir, RawForecast, Units } from "../models/types";

// Fixed hosts only: nothing the caller sends is ever used to pick where a request goes (no SSRF).
const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

export interface HttpDeps {
  fetch: typeof fetch;
  timeoutMs: number;
}

async function getJson(url: string, deps: HttpDeps): Promise<unknown> {
  let res: Response;
  try {
    res = await deps.fetch(url, { signal: AbortSignal.timeout(deps.timeoutMs) });
  } catch {
    throw errors.upstream();
  }
  if (!res.ok) throw errors.upstream();
  try {
    return await res.json();
  } catch {
    throw errors.upstream();
  }
}

interface GeocodeResponse {
  results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[];
}

export async function geocode(name: string, deps: HttpDeps): Promise<Place | null> {
  const params = new URLSearchParams({ name, count: "1", language: "en", format: "json" });
  const data = (await getJson(`${GEOCODE_URL}?${params}`, deps)) as GeocodeResponse;
  const p = data.results?.[0];
  if (!p || typeof p.latitude !== "number" || typeof p.longitude !== "number") return null;
  return { name: p.name, region: p.admin1 ?? "", country: p.country ?? "", lat: p.latitude, lon: p.longitude };
}

/** Open-Meteo has no reverse geocoder, so coordinates are labelled with themselves. */
export function coordinatePlace(lat: number, lon: number): Place {
  return { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, region: "", country: "", lat, lon };
}

export function forecastUrl(lat: number, lon: number, units: Units): string {
  const imperial = units === "imperial";
  const p = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly:
      "temperature_2m,precipitation_probability,weather_code,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation,visibility,soil_moisture_0_to_1cm",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,uv_index_max,sunshine_duration,shortwave_radiation_sum,et0_fao_evapotranspiration",
    timezone: "auto",
    // A week back for farm rain totals, a week ahead for planting outlook. The page shows 3 days.
    past_days: "7",
    forecast_days: "7",
    wind_speed_unit: imperial ? "mph" : "kmh",
    temperature_unit: imperial ? "fahrenheit" : "celsius",
    precipitation_unit: imperial ? "inch" : "mm",
  });
  return `${FORECAST_URL}?${p}`;
}

function looksLikeForecast(d: unknown): d is RawForecast {
  const f = d as Partial<RawForecast> | null;
  return !!f && typeof f === "object" && !!f.current && !!f.hourly && Array.isArray(f.hourly.time) && !!f.daily && Array.isArray(f.daily.time) && f.daily.time.length > 0;
}

export async function fetchForecast(lat: number, lon: number, units: Units, deps: HttpDeps): Promise<RawForecast> {
  const data = await getJson(forecastUrl(lat, lon, units), deps);
  if (!looksLikeForecast(data)) throw errors.upstream();
  return data;
}

/** Dust and air quality. Optional extra: callers treat a failure as "no air data", not an error. */
export async function fetchAir(lat: number, lon: number, deps: HttpDeps): Promise<RawAir | null> {
  const p = new URLSearchParams({ latitude: String(lat), longitude: String(lon), current: "us_aqi,pm10,pm2_5,dust", timezone: "auto" });
  try {
    const d = (await getJson(`${AIR_URL}?${p}`, deps)) as Partial<RawAir> | null;
    const c = d?.current;
    if (!c || ![c.us_aqi, c.pm10, c.pm2_5, c.dust].every((v) => typeof v === "number" && Number.isFinite(v))) return null;
    return { current: c };
  } catch {
    return null;
  }
}
