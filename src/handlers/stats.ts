import type { Container } from "../container";
import { errors } from "../core/errors";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";

/** GET /api/stats: public impact numbers for the Partner page. Counts only, never personal data. */
export async function handleStats(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    const svc = await c.subscriptions().catch(() => null);
    const s = svc ? await svc.stats() : null;
    return jsonResponse(
      { activeSubscribers: s?.active ?? null, placesCovered: s?.places ?? null, languages: ["en", "ha", "fr"], updatedAt: new Date().toISOString() },
      200,
      requestId,
      { ...headers, "cache-control": "public, s-maxage=600, stale-while-revalidate=600" },
    );
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}
