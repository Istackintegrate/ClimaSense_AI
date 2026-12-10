import assert from "node:assert/strict";
import { test } from "node:test";
import { loadConfig, ConfigError } from "../../src/core/config";
import { createLogger, redact } from "../../src/core/logger";
import { RateLimiter } from "../../src/core/rateLimit";
import { ReportCache } from "../../src/repositories/reportCache";
import { clientIp, requestIdFor } from "../../src/core/http";

test("config: defaults apply when nothing is set", () => {
  const c = loadConfig({});
  assert.equal(c.anthropicApiKey, undefined);
  assert.equal(c.anthropicModel, "claude-haiku-5-5");
  assert.equal(c.weatherRateLimit, 60);
  assert.equal(c.mcpRateLimit, 120);
  assert.equal(c.aiCacheTtlMs, 600_000);
});

test("config: blank key counts as no key and values are trimmed", () => {
  assert.equal(loadConfig({ ANTHROPIC_API_KEY: "   " }).anthropicApiKey, undefined);
  assert.equal(loadConfig({ ANTHROPIC_API_KEY: " k " }).anthropicApiKey, "k");
});

test("config: a bad number fails fast with a clear message", () => {
  assert.throws(() => loadConfig({ WEATHER_RATE_LIMIT: "abc" }), (e: unknown) => e instanceof ConfigError && /WEATHER_RATE_LIMIT/.test(e.message));
  assert.throws(() => loadConfig({ MCP_RATE_LIMIT: "0" }), ConfigError);
  assert.throws(() => loadConfig({ UPSTREAM_TIMEOUT_MS: "5" }), ConfigError);
});

test("config: a model name with odd characters is refused", () => {
  assert.throws(() => loadConfig({ ANTHROPIC_MODEL: "x; drop" }), ConfigError);
});

test("logger: credentials are masked, other fields kept", () => {
  assert.deepEqual(redact({ apiKey: "sk-1", authorization: "Bearer x", city: "Kano" }), { apiKey: "[redacted]", authorization: "[redacted]", city: "Kano" });
  const lines: string[] = [];
  createLogger({ svc: "t" }, (l) => lines.push(l)).info("hi", { token: "abc", n: 1 });
  const row = JSON.parse(lines[0]!);
  assert.equal(row.token, "[redacted]");
  assert.equal(row.n, 1);
  assert.equal(row.svc, "t");
});

test("rate limit: blocks after the limit and frees up when the window passes", () => {
  let t = 1000;
  const rl = new RateLimiter(2, 60_000, () => t);
  assert.equal(rl.check("a").allowed, true);
  assert.equal(rl.check("a").allowed, true);
  const third = rl.check("a");
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
  assert.ok(third.retryAfterSec >= 1 && third.retryAfterSec <= 60);
  assert.equal(rl.check("b").allowed, true, "other callers are unaffected");
  t += 60_001;
  assert.equal(rl.check("a").allowed, true);
});

test("report cache: entries expire and the hourly budget is enforced", () => {
  let t = 0;
  const c = new ReportCache(1000, 2, () => t);
  c.set("k", "text");
  assert.equal(c.get("k"), "text");
  t = 1001;
  assert.equal(c.get("k"), undefined);
  assert.equal(c.tryUseBudget(), true);
  assert.equal(c.tryUseBudget(), true);
  assert.equal(c.tryUseBudget(), false);
  t += 3_600_001;
  assert.equal(c.tryUseBudget(), true);
});

test("http: request id is reused only when well formed", () => {
  assert.equal(requestIdFor(new Headers({ "x-request-id": "abc-12345678" })), "abc-12345678");
  const made = requestIdFor(new Headers({ "x-request-id": "bad id with spaces" }));
  assert.match(made, /^[0-9a-f-]{36}$/);
});

test("http: client ip prefers the platform header and takes the first address", () => {
  assert.equal(clientIp(new Headers({ "x-vercel-forwarded-for": "1.2.3.4, 5.6.7.8", "x-forwarded-for": "9.9.9.9" })), "1.2.3.4");
  assert.equal(clientIp(new Headers()), "unknown");
});
