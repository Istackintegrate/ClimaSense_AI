// Abuse protection shared by all API routes (no dependencies).
// Per-IP fixed-window rate limit held in memory. On serverless each warm instance
// keeps its own counters, so this is a best-effort shield on top of Vercel's own DDoS protection.

const buckets = new Map();

function clientIp(req) {
  const h = req.headers || {};
  const raw = h["x-vercel-forwarded-for"] || h["x-real-ip"] || h["x-forwarded-for"] || (req.socket && req.socket.remoteAddress) || "unknown";
  return String(raw).split(",")[0].trim().slice(0, 64);
}

function rateLimit(req, res, { limit = 60, windowMs = 60000 } = {}) {
  const now = Date.now();
  const ip = clientIp(req);
  let b = buckets.get(ip);
  if (!b || now - b.start >= windowMs) {
    b = { start: now, n: 0 };
    buckets.set(ip, b);
  }
  b.n++;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now - v.start >= windowMs) buckets.delete(k);
  }
  res.setHeader("X-RateLimit-Limit", String(limit));
  res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - b.n)));
  if (b.n > limit) {
    res.setHeader("Retry-After", String(Math.max(1, Math.ceil((b.start + windowMs - now) / 1000))));
    res.status(429).json({ error: "Too many requests. Please slow down and try again in a minute." });
    return false;
  }
  return true;
}

function _reset() { buckets.clear(); }

module.exports = { rateLimit, clientIp, _reset };
