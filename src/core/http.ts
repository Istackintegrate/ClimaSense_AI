import { randomUUID } from "node:crypto";
import { AppError, errorBody } from "./errors";
import type { Logger } from "./logger";

const REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Reuses a well-formed incoming request id so logs line up across systems; otherwise makes one. */
export function requestIdFor(headers: Headers): string {
  const given = headers.get("x-request-id");
  return given && REQUEST_ID.test(given) ? given : randomUUID();
}

/** Platform headers first (they cannot be forged by the caller), then the generic ones. */
export function clientIp(headers: Headers): string {
  const raw = headers.get("x-vercel-forwarded-for") || headers.get("x-real-ip") || headers.get("x-forwarded-for") || "unknown";
  return raw.split(",")[0]!.trim().slice(0, 64);
}

export function jsonResponse(body: unknown, status: number, requestId: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "x-request-id": requestId, "cache-control": "no-store", ...extra },
  });
}

/** Turns any thrown value into the standard error shape. Unknown errors never leak details. */
export function errorResponse(e: unknown, requestId: string, log: Logger, extra: Record<string, string> = {}): Response {
  if (e instanceof AppError) {
    return jsonResponse(errorBody(e), e.status, requestId, extra);
  }
  log.error("unhandled error", { error: e instanceof Error ? e.message : String(e) });
  return jsonResponse({ error: { code: "internal_error", message: "Something went wrong on our side." } }, 500, requestId, extra);
}
