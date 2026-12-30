import assert from "node:assert/strict";
import { test } from "node:test";
import { sign } from "../../src/core/tokens";
import { handleConfirm, handleMorningRun, handleSubscribe, handleSubscriptionStatus, handleUnsubscribe } from "../../src/handlers/subscriptions";
import { memoryMailer } from "../../src/repositories/mailer";
import { memoryRepo } from "../../src/repositories/subscriberRepo";
import { containerWith, fakeFetch, get, post } from "../helpers/fixtures";

const ENV = { APP_SECRET: "app-secret-0123456789", CRON_SECRET: "cron-secret-0123456789", APP_URL: "https://climasense.test" };
const j = async (r: Response) => (await r.json()) as any;

function setup(env: Record<string, string> = ENV, now = "2026-12-10T20:00:00Z") {
  const repo = memoryRepo();
  const mailer = memoryMailer();
  let clock = new Date(now);
  const c = containerWith(env, fakeFetch(), { repo, mailer, now: () => clock });
  return { c, repo, mailer, setNow: (iso: string) => (clock = new Date(iso)) };
}

test("status: off without a mail account, database and secret; on when set up", async () => {
  const off = containerWith({}, fakeFetch());
  assert.deepEqual(await j(await handleSubscriptionStatus(get("/api/subscriptions"), off)), { enabled: false });
  assert.deepEqual(await j(await handleSubscriptionStatus(get("/api/subscriptions"), setup().c)), { enabled: true });
});

test("subscribe: 503 when switched off, with the standard error shape", async () => {
  const r = await handleSubscribe(post("/api/subscriptions", { email: "a@b.co", q: "Katsina" }), containerWith({}, fakeFetch()));
  assert.equal(r.status, 503);
  assert.deepEqual(await j(r), { error: { code: "feature_disabled", message: "Email alerts are not switched on yet." } });
});

test("full flow: sign up, confirm by link, get the morning email, unsubscribe by link", async () => {
  const { c, repo, mailer, setNow } = setup();
  const r = await handleSubscribe(post("/api/subscriptions", { email: "Isah@Gmail.com", q: "Katsina", sendHour: 6 }), c);
  assert.equal(r.status, 202);
  assert.deepEqual(await j(r), { status: "check_email" });

  const confirmUrl = /https:\/\/climasense\.test\/api\/subscriptions\/confirm\?token=\S+/.exec(mailer.sent[0]!.text)![0];
  const conf = await handleConfirm(get(confirmUrl.replace("https://climasense.test", "")), c);
  assert.equal(conf.status, 303);
  assert.equal(conf.headers.get("location"), "https://climasense.test/?subscribed=1");

  setNow("2026-12-11T05:15:00Z");
  const run = await handleMorningRun(get("/api/cron/morning?slot=6", { authorization: `Bearer ${ENV.CRON_SECRET}` }), c);
  assert.equal(run.status, 200);
  assert.equal((await j(run)).sent, 1);
  assert.equal(mailer.sent[1]!.to, "isah@gmail.com");

  const unsubUrl = /https:\/\/climasense\.test\/api\/subscriptions\/unsubscribe\?id=\S+/.exec(mailer.sent[1]!.text)![0];
  const un = await handleUnsubscribe(get(unsubUrl.replace("https://climasense.test", "")), c);
  assert.equal(un.status, 303);
  assert.equal(un.headers.get("location"), "https://climasense.test/?unsubscribed=1");
  assert.equal(repo.rows.size, 0);
});

test("subscribe: validation errors are 400; wrong content type and oversized bodies are refused", async () => {
  const { c } = setup();
  assert.equal((await handleSubscribe(post("/api/subscriptions", { email: "nope" }), c)).status, 400);
  assert.equal((await handleSubscribe(post("/api/subscriptions", "{bad json"), c)).status, 400);
  const form = new Request("http://localhost/api/subscriptions", { method: "POST", headers: { "content-type": "text/plain" }, body: "email=a@b.co" });
  assert.equal((await handleSubscribe(form, c)).status, 400);
  assert.equal((await handleSubscribe(post("/api/subscriptions", { email: "a@b.co", q: "x".repeat(3000) }), c)).status, 413);
});

test("subscribe: unknown place is 404 and the bot trap answers 202 without sending", async () => {
  const repo = memoryRepo();
  const mailer = memoryMailer();
  const c = containerWith(ENV, fakeFetch({ geocode: {} }), { repo, mailer });
  assert.equal((await handleSubscribe(post("/api/subscriptions", { email: "a@b.co", q: "Nowhere" }), c)).status, 404);
  const c2 = setup();
  const r = await handleSubscribe(post("/api/subscriptions", { email: "a@b.co", q: "Katsina", website: "http://spam" }), c2.c);
  assert.equal(r.status, 202);
  assert.equal(c2.mailer.sent.length, 0);
  assert.equal(c2.repo.rows.size, 0);
});

test("subscribe: limited to a few sign-ups per hour per caller", async () => {
  const { c } = setup({ ...ENV, SUBSCRIBE_RATE_LIMIT: "2" });
  const h = { "x-forwarded-for": "10.1.1.1" };
  for (let i = 0; i < 2; i++) assert.equal((await handleSubscribe(post("/api/subscriptions", { email: `a${i}@b.co`, q: "Katsina" }, h), c)).status, 202);
  const r = await handleSubscribe(post("/api/subscriptions", { email: "z@b.co", q: "Katsina" }, h), c);
  assert.equal(r.status, 429);
  assert.ok(r.headers.get("retry-after"));
});

test("confirm: a bad or expired link sends people back to the page with a message, never an error page", async () => {
  const { c } = setup();
  const r = await handleConfirm(get("/api/subscriptions/confirm?token=" + "A".repeat(43)), c);
  assert.equal(r.status, 303);
  assert.equal(r.headers.get("location"), "https://climasense.test/?sub_error=link");
  assert.equal((await handleConfirm(get("/api/subscriptions/confirm?token=../../etc"), c)).headers.get("location"), "https://climasense.test/?sub_error=link");
});

test("confirm: redirects always go to the configured site, never to the request's Host", async () => {
  const { c } = setup();
  const req = new Request("http://evil.example/api/subscriptions/confirm?token=" + "A".repeat(43), { headers: { host: "evil.example" } });
  assert.match((await handleConfirm(req, c)).headers.get("location")!, /^https:\/\/climasense\.test\//);
});

test("unsubscribe: one-click POST works; forged signatures are rejected", async () => {
  const { c, repo, mailer } = setup();
  await handleSubscribe(post("/api/subscriptions", { email: "a@b.co", q: "Katsina" }), c);
  const id = [...repo.rows.keys()][0]!;
  const forged = await handleUnsubscribe(post(`/api/subscriptions/unsubscribe?id=${id}&sig=${sign("another-secret-0123456", id)}`, ""), c);
  assert.equal(forged.status, 400);
  assert.equal(repo.rows.size, 1);
  const ok = await handleUnsubscribe(post(`/api/subscriptions/unsubscribe?id=${id}&sig=${sign(ENV.APP_SECRET, id)}`, ""), c);
  assert.equal(ok.status, 200);
  assert.equal(repo.rows.size, 0);
  assert.equal(mailer.sent.length, 1);
});

test("morning run: only the scheduler with the right secret can start it", async () => {
  const { c } = setup();
  assert.equal((await handleMorningRun(get("/api/cron/morning"), c)).status, 401);
  assert.equal((await handleMorningRun(get("/api/cron/morning", { authorization: "Bearer wrong" }), c)).status, 401);
  const noSecret = setup({ APP_SECRET: ENV.APP_SECRET, APP_URL: ENV.APP_URL });
  assert.equal((await handleMorningRun(get("/api/cron/morning", { authorization: "Bearer " }), noSecret.c)).status, 401, "no secret configured means nobody can run it");
  assert.equal((await handleMorningRun(get("/api/cron/morning", { authorization: `Bearer ${ENV.CRON_SECRET}` }), c)).status, 200);
});

test("admin: sees who signed up (newest first, no tokens); others are refused", async () => {
  const { handleAdminSubscribers } = await import("../../src/handlers/admin");
  const { createSession } = await import("../../src/core/session");
  const env = { ...ENV, ADMIN_PASSWORD: "katsina-admin-2026" };
  const { c } = setup(env);
  await handleSubscribe(post("/api/subscriptions", { email: "isah@gmail.com", q: "Katsina" }), c);
  const req = (token?: string) => new Request("http://localhost/api/admin/subscribers", { headers: token ? { authorization: `Bearer ${token}` } : {} });
  assert.equal((await handleAdminSubscribers(req(), c)).status, 401);
  const r = await handleAdminSubscribers(req(createSession(env.APP_SECRET, Date.now()).token), c);
  assert.equal(r.status, 200);
  const body = await j(r);
  assert.equal(body.subscribers.length, 1);
  assert.equal(body.subscribers[0].email, "isah@gmail.com");
  assert.equal(body.subscribers[0].status, "pending");
  assert.ok(!/confirmHash|Hash"|token/i.test(JSON.stringify(body)), "no hashes or tokens leak");
});
