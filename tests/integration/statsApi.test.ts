import assert from "node:assert/strict";
import { test } from "node:test";
import { handleStats } from "../../src/handlers/stats";
import { memoryMailer } from "../../src/repositories/mailer";
import { memoryRepo } from "../../src/repositories/subscriberRepo";
import { containerWith, fakeFetch, get } from "../helpers/fixtures";

const ENV = { APP_SECRET: "app-secret-0123456789", APP_URL: "https://climasense.test" };

test("stats: counts active subscribers and distinct places only, never emails", async () => {
  const repo = memoryRepo();
  const base = { placeLabel: "x", timezone: "Africa/Lagos", units: "metric" as const, lang: "en" as const, sendHour: 6 as const, confirmHash: "h", confirmExpiresAt: new Date(), confirmSentAt: new Date() };
  for (const [email, lat, lon] of [["a@b.co", 12.99, 7.6], ["b@b.co", 12.98, 7.61], ["c@b.co", 11.5, 7.3], ["d@b.co", 10, 8]] as const) {
    const s = await repo.savePending({ ...base, email, lat, lon, confirmHash: email });
    if (email !== "d@b.co") await repo.activate(s!.id, new Date());
  }
  const c = containerWith(ENV, fakeFetch(), { repo, mailer: memoryMailer() });
  const r = await handleStats(get("/api/stats"), c);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control")!, /s-maxage=600/);
  const j = (await r.json()) as Record<string, unknown>;
  assert.equal(j.activeSubscribers, 3, "the pending one is not counted");
  assert.equal(j.placesCovered, 2, "two Katsina addresses round to one place");
  assert.deepEqual(j.languages, ["en", "ha", "fr"]);
  assert.ok(!JSON.stringify(j).includes("@"));
});

test("stats: when email alerts are off the numbers are null, not an error", async () => {
  const r = await handleStats(get("/api/stats"), containerWith({}, fakeFetch()));
  assert.equal(r.status, 200);
  const j = (await r.json()) as Record<string, unknown>;
  assert.equal(j.activeSubscribers, null);
});

test("stats: rate limited like the weather endpoint", async () => {
  const c = containerWith({ WEATHER_RATE_LIMIT: "1" }, fakeFetch());
  assert.equal((await handleStats(get("/api/stats"), c)).status, 200);
  assert.equal((await handleStats(get("/api/stats"), c)).status, 429);
});
