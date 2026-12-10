import type { Container } from "../container";
import { errors, AppError } from "../core/errors";
import { clientIp, errorResponse, jsonResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";
import { safeEqual } from "../core/tokens";
import { parseConfirm, parseSubscribe, parseUnsubscribe } from "../schemas/subscription";

export const MAX_SUBSCRIBE_BODY = 2000;

const disabled = () => new AppError(503, "feature_disabled", "Email alerts are not switched on yet.");

function redirect(to: string, requestId: string): Response {
  return new Response(null, { status: 303, headers: { location: to, "x-request-id": requestId, "cache-control": "no-store" } });
}

/** GET /api/subscriptions: tells the page whether to show the sign-up form. */
export async function handleSubscriptionStatus(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  return jsonResponse({ enabled: (await c.subscriptions().catch(() => null)) !== null }, 200, requestId);
}

/** POST /api/subscriptions: starts a subscription and sends the confirmation email. */
export async function handleSubscribe(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  let headers: Record<string, string> = {};
  try {
    const limit = c.subscribeLimiter.check(clientIp(req.headers));
    headers = rateLimitHeaders(limit);
    if (!limit.allowed) throw errors.tooManyRequests();
    if (!(req.headers.get("content-type") ?? "").includes("application/json")) throw errors.validation("Send the form as JSON.");
    const declared = Number(req.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_SUBSCRIBE_BODY) throw errors.tooLarge();
    const raw = await req.text();
    if (raw.length > MAX_SUBSCRIBE_BODY) throw errors.tooLarge();
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw errors.validation("Send a JSON object.");
    }
    const input = parseSubscribe(body);
    const svc = await c.subscriptions();
    if (!svc) throw disabled();
    // Bots that fill the hidden field get the same answer, and nothing is sent.
    if (!input.bot) {
      const { bot: _bot, ...clean } = input;
      await svc.subscribe(clean);
    }
    return jsonResponse({ status: "check_email" }, 202, requestId, headers);
  } catch (e) {
    return errorResponse(e, requestId, c.log, headers);
  }
}

/** GET /api/subscriptions/confirm?token=…: the link in the confirmation email. */
export async function handleConfirm(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  const home = c.cfg.appUrl;
  try {
    const limit = c.subscribeLimiter.check(clientIp(req.headers));
    if (!limit.allowed) throw errors.tooManyRequests();
    const token = parseConfirm(new URL(req.url).searchParams);
    const svc = await c.subscriptions();
    if (!svc) throw disabled();
    await svc.confirm(token);
    return redirect(`${home}/?subscribed=1`, requestId);
  } catch (e) {
    if (e instanceof AppError && e.status === 400) return redirect(`${home}/?sub_error=link`, requestId);
    if (!(e instanceof AppError)) c.log.error("confirm failed", { requestId, error: e instanceof Error ? e.message : String(e) });
    return redirect(`${home}/?sub_error=server`, requestId);
  }
}

/**
 * GET /api/subscriptions/unsubscribe?id=…&sig=…: the link in every email.
 * POST is the one-click unsubscribe that mail apps send (RFC 8058).
 */
export async function handleUnsubscribe(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  const home = c.cfg.appUrl;
  const oneClick = req.method === "POST";
  try {
    const { id, sig } = parseUnsubscribe(new URL(req.url).searchParams);
    const svc = await c.subscriptions();
    if (!svc) throw disabled();
    await svc.unsubscribe(id, sig);
    return oneClick ? jsonResponse({ status: "unsubscribed" }, 200, requestId) : redirect(`${home}/?unsubscribed=1`, requestId);
  } catch (e) {
    if (oneClick) return errorResponse(e, requestId, c.log);
    if (e instanceof AppError && e.status === 400) return redirect(`${home}/?sub_error=link`, requestId);
    return redirect(`${home}/?sub_error=server`, requestId);
  }
}

/** GET /api/cron/morning: run by Vercel's scheduler with "Authorization: Bearer <CRON_SECRET>". */
export async function handleMorningRun(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  try {
    const secret = c.cfg.cronSecret;
    if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) throw errors.unauthorized();
    const svc = await c.subscriptions();
    if (!svc) throw disabled();
    return jsonResponse(await svc.sendDue(), 200, requestId);
  } catch (e) {
    return errorResponse(e, requestId, c.log);
  }
}
