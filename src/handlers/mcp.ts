import type { Container } from "../container";
import { clientIp, errorResponse, requestIdFor } from "../core/http";
import { rateLimitHeaders } from "../core/rateLimit";
import { handleRpc, type JsonRpcResponse } from "../services/mcpService";

export const MAX_BODY_CHARS = 20_000;
export const MAX_BATCH = 10;

function rpcError(status: number, code: number, message: string, requestId: string, extra: Record<string, string> = {}): Response {
  const body: JsonRpcResponse = { jsonrpc: "2.0", id: null, error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "x-request-id": requestId, "cache-control": "no-store", ...extra },
  });
}

/** Constant-time comparison so the token cannot be guessed from response timing. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * POST /api/mcp: the connector Claude talks to (Streamable HTTP, stateless JSON-RPC).
 * No CORS headers on purpose: Claude calls this server to server, so other websites are not let in.
 */
export async function handleMcp(req: Request, c: Container): Promise<Response> {
  const requestId = requestIdFor(req.headers);
  c.log.info("mcp request", { requestId, method: req.method, ua: (req.headers.get("user-agent") ?? "").slice(0, 80) });

  if (req.method !== "POST") {
    return rpcError(405, -32000, "Use POST (Streamable HTTP)", requestId, { Allow: "POST" });
  }

  const limit = c.mcpLimiter.check(clientIp(req.headers));
  const rl = rateLimitHeaders(limit);
  if (!limit.allowed) return rpcError(429, -32000, "Too many requests. Please slow down and try again in a minute.", requestId, rl);

  const token = c.cfg.mcpToken;
  if (token) {
    const given = req.headers.get("authorization") ?? "";
    if (!sameSecret(given, `Bearer ${token}`)) return rpcError(401, -32001, "Unauthorized", requestId, rl);
  }

  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_CHARS) return rpcError(413, -32600, "Request too large", requestId, rl);

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_CHARS) return rpcError(413, -32600, "Request too large", requestId, rl);

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return rpcError(400, -32700, "Parse error", requestId, rl);
    }
    if (!body || typeof body !== "object") return rpcError(400, -32700, "Parse error", requestId, rl);

    const batch = Array.isArray(body);
    const messages: unknown[] = Array.isArray(body) ? body : [body];
    if (messages.length > MAX_BATCH) return rpcError(400, -32600, "Batch too large", requestId, rl);
    if (messages.length === 0) return rpcError(400, -32600, "Invalid request", requestId, rl);

    const deps = { getWeather: c.weather.getWeather };
    const out = (await Promise.all(messages.map((m) => handleRpc(m, deps)))).filter((r): r is JsonRpcResponse => r !== null);
    if (out.length === 0) return new Response(null, { status: 202, headers: { "x-request-id": requestId, ...rl } });

    return new Response(JSON.stringify(batch ? out : out[0]), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8", "x-request-id": requestId, "cache-control": "no-store", ...rl },
    });
  } catch (e) {
    return errorResponse(e, requestId, c.log, rl);
  }
}
