import type { Container } from "../container";
import { AppError, errors } from "../core/errors";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";
import { createSession, verifySession } from "../core/session";
import { safeEqual } from "../core/tokens";
import { oneOf, onlyKeys, text } from "../core/validate";

const off = () => new AppError(503, "feature_disabled", "The admin dashboard is not set up yet. Add ADMIN_PASSWORD and APP_SECRET.");

async function readJson(req: Request, max: number): Promise<Record<string, unknown>> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) throw errors.validation("Send JSON.");
  const raw = await req.text();
  if (raw.length > max) throw errors.tooLarge();
  try {
    const b = JSON.parse(raw) as unknown;
    if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error();
    return b as Record<string, unknown>;
  } catch {
    throw errors.validation("Send a JSON object.");
  }
}

/** POST /api/visit: counts one page view (country from Vercel's edge header). Always quiet: 204. */
export async function handleVisit(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    const b = await readJson(req, 300);
    onlyKeys(b, ["path", "vid"]);
    const path = text(b.path, "path", 40) ?? "";
    const vid = text(b.vid, "vid", 64) ?? "";
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(vid)) throw errors.validation('"vid" is not valid.');
    const svc = await c.visits();
    if (svc) await svc.record({ path, visitorId: vid, country: req.headers.get("x-vercel-ip-country"), userAgent: req.headers.get("user-agent") });
    return new Response(null, { status: 204, headers: { ...headers, "x-request-id": requestId, "cache-control": "no-store" } });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

/** POST /api/admin/login {password}: a 12-hour signed session token. */
export async function handleAdminLogin(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.loginLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    if (!c.cfg.adminPassword || !c.cfg.appSecret) throw off();
    const b = await readJson(req, 300);
    onlyKeys(b, ["password"]);
    const pw = typeof b.password === "string" ? b.password : "";
    if (!safeEqual(pw, c.cfg.adminPassword)) {
      c.log.warn("admin_login_failed", {});
      throw new AppError(401, "unauthorized", "Wrong password.");
    }
    return jsonResponse(createSession(c.cfg.appSecret, Date.now()), 200, requestId, { ...headers, "cache-control": "no-store" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

function requireAdmin(req: Request, c: Container): void {
  if (!c.cfg.adminPassword || !c.cfg.appSecret) throw off();
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "") || null;
  if (!verifySession(c.cfg.appSecret, token, Date.now())) throw errors.unauthorized();
}

/** GET /api/admin/subscribers: everyone who signed up for the morning email, newest first. */
export async function handleAdminSubscribers(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    requireAdmin(req, c);
    const svc = await c.subscriptions();
    const list = svc ? await svc.listForAdmin() : [];
    return jsonResponse({ subscribers: list, enabled: !!svc }, 200, requestId, { ...headers, "cache-control": "no-store" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

/** GET /api/admin/stats?days=7|30|90 with "Authorization: Bearer <session>". */
export async function handleAdminStats(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.weatherLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    if (!c.cfg.adminPassword || !c.cfg.appSecret) throw off();
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "") || null;
    if (!verifySession(c.cfg.appSecret, token, Date.now())) throw errors.unauthorized();
    const days = Number(oneOf(new URL(req.url).searchParams.get("days") ?? "30", "days", ["7", "30", "90"], "30"));
    const svc = await c.visits();
    if (!svc) throw off();
    const subs = await c.subscriptions().then((s) => (s ? s.stats() : null)).catch(() => null);
    const st = await svc.stats(days);
    return jsonResponse({ ...st, range: days, subscribers: subs?.active ?? null }, 200, requestId, { ...headers, "cache-control": "no-store" });
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}
