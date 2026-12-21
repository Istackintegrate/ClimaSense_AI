import type { Container } from "../container";
import { AppError, errors } from "../core/errors";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";
import { bearer, parseCode, parseCreateShare } from "../schemas/share";

export const MAX_SHARE_BODY = 500;

const disabled = () => new AppError(503, "feature_disabled", "Location sharing is not switched on yet.");

/** POST /api/shares: share my (rounded) location for a while; returns a code and a secret to stop it. */
export async function handleCreateShare(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.shareCreateLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    if (!(req.headers.get("content-type") ?? "").includes("application/json")) throw errors.validation("Send the location as JSON.");
    const declared = Number(req.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_SHARE_BODY) throw errors.tooLarge();
    const raw = await req.text();
    if (raw.length > MAX_SHARE_BODY) throw errors.tooLarge();
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw errors.validation("Send a JSON object.");
    }
    const input = parseCreateShare(body);
    const svc = await c.shares();
    if (!svc) throw disabled();
    const out = await svc.create(input);
    return jsonResponse(out, 201, requestId, { ...headers, "cache-control": "no-store" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

/** GET /api/shares/{code}: anyone with the code sees the shared place until it expires. */
export async function handleGetShare(req: Request, c: Container, rawCode: string): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    const code = parseCode(rawCode);
    const svc = await c.shares();
    if (!svc) throw disabled();
    return jsonResponse(await svc.get(code), 200, requestId, { ...headers, "cache-control": "no-store" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

/** DELETE /api/shares/{code} with "Authorization: Bearer <ownerToken>": stop sharing now. */
export async function handleStopShare(req: Request, c: Container, rawCode: string): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.shareCreateLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    const code = parseCode(rawCode);
    const svc = await c.shares();
    if (!svc) throw disabled();
    await svc.stop(code, bearer(req.headers));
    return new Response(null, { status: 204, headers: { ...headers, "x-request-id": requestId, "cache-control": "no-store" } });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}
