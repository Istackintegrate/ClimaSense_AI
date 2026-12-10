import { errors } from "../core/errors";
import { number, oneOf, onlyKeys, strictParams, text } from "../core/validate";
import type { WeatherInput } from "../models/types";

export const MAX_PLACE_LENGTH = 100;
const UNITS = ["metric", "imperial"] as const;

function build(raw: { q?: unknown; lat?: unknown; lon?: unknown; units?: unknown }): WeatherInput {
  const q = text(raw.q, "q", MAX_PLACE_LENGTH);
  const lat = number(raw.lat, "lat", -90, 90);
  const lon = number(raw.lon, "lon", -180, 180);
  const units = oneOf(raw.units, "units", UNITS, "metric");

  if ((lat === undefined) !== (lon === undefined)) throw errors.validation('Give both "lat" and "lon", or neither.');
  if (q !== undefined && lat !== undefined) throw errors.validation('Give either "q" or "lat" and "lon", not both.');

  const out: WeatherInput = { units };
  if (q !== undefined) out.q = q;
  if (lat !== undefined && lon !== undefined) {
    out.lat = lat;
    out.lon = lon;
  }
  return out;
}

/** GET /api/weather?q=Katsina&units=metric  or  ?lat=12.99&lon=7.6 */
export function parseWeatherQuery(params: URLSearchParams): WeatherInput {
  const p = strictParams(params, ["q", "lat", "lon", "units"]);
  return build(p);
}

/** Arguments of the MCP tools. Same rules, different field names. */
export function parseToolArguments(args: unknown): WeatherInput {
  if (args === undefined || args === null) return build({});
  if (typeof args !== "object" || Array.isArray(args)) throw errors.validation("Tool arguments must be an object.");
  const a = args as Record<string, unknown>;
  onlyKeys(a, ["location", "latitude", "longitude", "units"]);
  return build({ q: a.location, lat: a.latitude, lon: a.longitude, units: a.units });
}
