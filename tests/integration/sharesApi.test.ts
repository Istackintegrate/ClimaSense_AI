import assert from "node:assert/strict";
import { test } from "node:test";
import { handleCreateShare, handleGetShare, handleStopShare } from "../../src/handlers/shares";
import { memoryShareRepo } from "../../src/repositories/shareRepo";
import { containerWith, fakeFetch, get, post } from "../helpers/fixtures";

const make = (env: Record<string, string> = {}) => containerWith(env, fakeFetch(), { shareRepo: memoryShareRepo() });
const del = (code: string, token?: string) => new Request(`http://localhost/api/shares/${code}`, { method: "DELETE", headers: token ? { authorization: `Bearer ${token}` } : {} });

test("shares API: create, look up by code, stop", async () => {
  const c = make();
  const r = await handleCreateShare(post("/api/shares", { lat: 12.9908, lon: 7.6017, name: "Isah" }), c);
  assert.equal(r.status, 201);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const { share, ownerToken } = (await r.json()) as { share: { code: string; lat: number; name: string }; ownerToken: string };
  assert.match(share.code, /^[A-Z2-9]{6}$/);
  assert.equal(share.lat, 12.9908);

  const g = await handleGetShare(get(`/api/shares/${share.code.toLowerCase()}`), c, share.code.toLowerCase());
  assert.equal(g.status, 200, "codes are not case sensitive");
  const seen = (await g.json()) as Record<string, unknown>;
  assert.equal(seen.name, "Isah");
  assert.ok(!("ownerToken" in seen) && !("ownerHash" in seen));

  assert.equal((await handleStopShare(del(share.code, "wrong-token-wrong-token-1"), c, share.code)).status, 403);
  assert.equal((await handleStopShare(del(share.code), c, share.code)).status, 401);
  const s = await handleStopShare(del(share.code, ownerToken), c, share.code);
  assert.equal(s.status, 204);
  assert.equal((await handleGetShare(get(`/api/shares/${share.code}`), c, share.code)).status, 404);
});

test("shares API: errors keep the standard shape", async () => {
  const c = make();
  const bad = await handleGetShare(get("/api/shares/nope"), c, "nope");
  assert.equal(bad.status, 400);
  const body = (await bad.json()) as { error: { code: string; message: string } };
  assert.equal(body.error.code, "validation_error");
  assert.ok(body.error.message.length > 0);
  const missing = await handleGetShare(get("/api/shares/ZZZZ99"), c, "ZZZZ99");
  assert.equal(missing.status, 404);
  assert.equal(((await missing.json()) as { error: { code: string } }).error.code, "not_found");
});

test("shares API: rejects bad bodies, wrong content type and oversized requests", async () => {
  const c = make();
  assert.equal((await handleCreateShare(post("/api/shares", { lat: 200, lon: 0, name: "Isah" }), c)).status, 400);
  assert.equal((await handleCreateShare(post("/api/shares", { lat: 1, lon: 1, name: "Isah", admin: true }), c)).status, 400);
  const text = new Request("http://localhost/api/shares", { method: "POST", body: "lat=1", headers: { "content-type": "text/plain" } });
  assert.equal((await handleCreateShare(text, c)).status, 400);
  const big = post("/api/shares", { lat: 1, lon: 1, name: "a".repeat(600) });
  assert.equal((await handleCreateShare(big, c)).status, 413);
  const broken = new Request("http://localhost/api/shares", { method: "POST", body: "{", headers: { "content-type": "application/json" } });
  assert.equal((await handleCreateShare(broken, c)).status, 400);
});

test("shares API: creating shares is rate limited per address", async () => {
  const c = make({ SHARE_RATE_LIMIT: "2" });
  for (let i = 0; i < 2; i++) assert.equal((await handleCreateShare(post("/api/shares", { lat: 1, lon: 1, name: "Isah" }), c)).status, 201);
  const r = await handleCreateShare(post("/api/shares", { lat: 1, lon: 1, name: "Isah" }), c);
  assert.equal(r.status, 429);
  assert.ok(r.headers.get("retry-after") || r.headers.get("x-ratelimit-remaining") !== null);
});
