import assert from "node:assert/strict";
import { test } from "node:test";
import { createSession, verifySession } from "../../src/core/session";
import { handleAdminLogin, handleAdminStats, handleVisit } from "../../src/handlers/admin";
import { memoryVisitRepo } from "../../src/repositories/visitRepo";
import { containerWith, fakeFetch, get } from "../helpers/fixtures";

const ENV = { APP_SECRET: "s".repeat(32), ADMIN_PASSWORD: "katsina-admin-2026" };
const make = (env: Record<string, string> = ENV) => containerWith(env, fakeFetch(), { visitRepo: memoryVisitRepo() });
const visit = (path: string, vid: string, country = "NG", ua = "Mozilla/5.0") =>
  new Request("http://localhost/api/visit", { method: "POST", body: JSON.stringify({ path, vid }), headers: { "content-type": "application/json", "x-vercel-ip-country": country, "user-agent": ua } });
const login = (password: string) => new Request("http://localhost/api/admin/login", { method: "POST", body: JSON.stringify({ password }), headers: { "content-type": "application/json" } });
const stats = (token: string | null, q = "") => new Request(`http://localhost/api/admin/stats${q}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });

test("sessions: signed, expire, and can't be forged", () => {
  const { token } = createSession("k".repeat(32), 1_000_000_000_000, 1000);
  assert.ok(verifySession("k".repeat(32), token, 1_000_000_000_500));
  assert.ok(!verifySession("k".repeat(32), token, 1_000_000_001_001), "expired");
  assert.ok(!verifySession("x".repeat(32), token, 1_000_000_000_500), "other secret");
  assert.ok(!verifySession("k".repeat(32), "9999999999999.abc", 0), "made-up token");
  assert.ok(!verifySession("k".repeat(32), null, 0));
});

test("admin: counts views, unique visitors, countries and pages; ignores bots and unknown pages", async () => {
  const c = make();
  const ids = ["a".repeat(20), "b".repeat(20)];
  for (const r of [visit("/", ids[0]!), visit("/farmers", ids[0]!), visit("/", ids[1]!, "IE"), visit("/", ids[1]!, "IE", "Googlebot/2.1"), visit("/admin", ids[0]!), visit("/", "c".repeat(20), "")]) {
    assert.equal((await handleVisit(r, c)).status, 204);
  }
  const l = await handleAdminLogin(login(ENV.ADMIN_PASSWORD), c);
  assert.equal(l.status, 200);
  const { token } = (await l.json()) as { token: string };
  const s = await handleAdminStats(stats(token, "?days=7"), c);
  assert.equal(s.status, 200);
  const body = (await s.json()) as { views: number; visitors: number; range: number; countries: { country: string; views: number; visitors: number }[]; pages: { path: string; views: number }[] };
  assert.equal(body.views, 4, "bot and /admin not counted");
  assert.equal(body.visitors, 3);
  assert.equal(body.range, 7);
  assert.deepEqual(body.countries.find((x) => x.country === "NG"), { country: "NG", views: 2, visitors: 1 });
  assert.ok(body.countries.some((x) => x.country === "XX"), "unknown country kept as XX");
  assert.equal(body.pages[0]!.path, "/");
});

test("admin: wrong password, missing or bad token are refused", async () => {
  const c = make();
  assert.equal((await handleAdminLogin(login("nope"), c)).status, 401);
  assert.equal((await handleAdminStats(stats(null), c)).status, 401);
  assert.equal((await handleAdminStats(stats("1234567890123.forged"), c)).status, 401);
  const r = await handleAdminStats(stats(createSession(ENV.APP_SECRET, Date.now()).token, "?days=5"), c);
  assert.equal(r.status, 400, "only 7, 30 or 90 days");
});

test("admin: off until a password is set; login is rate limited; visit input validated", async () => {
  assert.equal((await handleAdminLogin(login("x"), make({ APP_SECRET: "s".repeat(32) }))).status, 503);
  const c = make();
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await handleAdminLogin(login("wrong-password"), c)).status;
  assert.equal(last, 429);
  const bad = new Request("http://localhost/api/visit", { method: "POST", body: JSON.stringify({ path: "/", vid: "<x>" }), headers: { "content-type": "application/json" } });
  assert.equal((await handleVisit(bad, c)).status, 400);
  void get;
});
