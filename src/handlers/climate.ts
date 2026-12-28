import type { Container } from "../container";
import { errors } from "../core/errors";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";
import { number, onlyKeys } from "../core/validate";
import { IGNORED_PARAM } from "../schemas/weather";

/** GET /api/climate?lat=&lon=: a place's typical year (last ten years), for the seasonal calendars. */
export async function handleClimate(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    const p = Object.fromEntries([...new URL(req.url).searchParams].filter(([k]) => !IGNORED_PARAM.test(k)));
    onlyKeys(p, ["lat", "lon"]);
    const lat = number(p.lat, "lat", -90, 90);
    const lon = number(p.lon, "lon", -180, 180);
    if (lat === undefined || lon === undefined) throw errors.validation('"lat" and "lon" are required.');
    const out = await c.climate.get(lat, lon);
    return jsonResponse(out, 200, requestId, { ...headers, "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}
