import type { Container } from "../container";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { errors } from "../core/errors";
import { rateLimitHeaders } from "../core/rateLimit";
import { parseWeatherQuery } from "../schemas/weather";

/** GET /api/weather: thin on purpose. It checks the caller, validates input, calls the service, returns JSON. */
export async function handleWeather(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  const log = c.log;
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();

    const input = parseWeatherQuery(new URL(req.url).searchParams);
    const report = await c.weather.getWeather(input, { useAI: true });
    log.info("weather ok", { requestId, source: report.summarySource });
    return jsonResponse(report, 200, requestId, { ...headers, "cache-control": "public, s-maxage=300, stale-while-revalidate=60" });
  } catch (e) {
    return errorResponse(e, requestId, log, headers);
  }
}
