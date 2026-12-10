import { jsonResponse, requestIdFor } from "../core/http";

/** GET /api/health: liveness check. It reports nothing about configuration. */
export function handleHealth(req: Request, now: () => Date = () => new Date()): Response {
  return jsonResponse({ status: "ok", service: "climasense", time: now().toISOString() }, 200, requestIdFor(req.headers));
}
