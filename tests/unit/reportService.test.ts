import assert from "node:assert/strict";
import { test } from "node:test";
import { REPORT_SYSTEM_PROMPT } from "../../src/repositories/anthropic";
import { ReportCache } from "../../src/repositories/reportCache";
import { createReportService, checkGrounding, ruleReport } from "../../src/services/reportService";
import { buildFacts } from "../../src/services/facts";
import { anthropicReply, fakeFetch, rawForecast, testConfig } from "../helpers/fixtures";

const place = { name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 };
const facts = buildFacts(place, rawForecast(), "metric");
const quiet = { info() {}, warn() {}, error() {} };

function service(env: Record<string, string | undefined>, ff = fakeFetch()) {
  const cfg = testConfig(env);
  const cache = new ReportCache(cfg.aiCacheTtlMs, cfg.aiMaxPerHour);
  return { svc: createReportService({ cfg, http: { fetch: ff.fetch, timeoutMs: 1000 }, cache, log: quiet }), ff };
}

const GOOD =
  "It is 31.4°C in Katsina right now, mainly clear, and it feels like 29.8°C. Humidity is 18% with a 14.5 km/h wind from the NE. " +
  "Today reaches 33.1°C with a 10% chance of rain and UV up to 8.4. Drink water and wear sunscreen.";

test("rule report: states the live numbers with units", () => {
  const r = ruleReport(facts);
  for (const s of ["31.4°C", "29.8°C", "18%", "14.5 km/h", "NE", "33.1°C", "17.6°C", "6:12 PM", "3:00 PM"]) assert.ok(r.includes(s), `missing ${s}`);
  assert.ok(!r.includes("18:12"), "times are on the 12-hour clock");
});

test("rule report: says so when it is raining now", () => {
  const wet = buildFacts(place, rawForecast({ precipitation: 2.4, weather_code: 63 }), "metric");
  assert.match(ruleReport(wet), /raining now: 2\.4 mm/);
});

test("grounding: numbers from the data pass, including rounding", () => {
  assert.equal(checkGrounding("About 31°C, feels like 30°C, humidity 18%.", facts).ok, true);
  assert.equal(checkGrounding(GOOD, facts).ok, true);
});

test("grounding: an invented number is caught", () => {
  const g = checkGrounding("It is 41°C and humidity is 18%.", facts);
  assert.equal(g.ok, false);
  assert.deepEqual(g.unknown, [41]);
});

test("grounding: clock times must match the data in 24- or 12-hour form, and their digits do not excuse other numbers", () => {
  assert.equal(checkGrounding("Sunset is at 18:12 and rain is unlikely.", facts).ok, true);
  assert.equal(checkGrounding("Sunset is at 6:12 PM; the next reading is at 4 PM.", facts).ok, true);
  assert.equal(checkGrounding("Faɗuwar rana 6:12 na yamma.", facts).ok, true);
  const wrongTime = checkGrounding("Sunset is at 7:45 PM.", facts);
  assert.equal(wrongTime.ok, false);
  assert.deepEqual(wrongTime.unknown, ["7:45"]);
  assert.equal(checkGrounding("It is 41°C.", facts).ok, false, "41 appears only inside the 06:41 sunrise time");
});

test("grounding: structural counts like 'next 6 hours' are allowed, in English and Hausa", () => {
  assert.equal(checkGrounding("Over the next 6 hours it stays dry, and the 3-day outlook is mild.", facts).ok, true);
  assert.equal(checkGrounding("A awa 6 masu zuwa babu ruwa, kwana 3 masu zuwa ma.", facts).ok, true);
});

test("report: no API key means the rule report and no model call", async () => {
  const { svc, ff } = service({});
  const r = await svc.build(facts, true);
  assert.equal(r.source, "rules");
  assert.equal(ff.calls.length, 0);
});

test("report: useAI false never calls the model even with a key", async () => {
  const { svc, ff } = service({ ANTHROPIC_API_KEY: "k" });
  const r = await svc.build(facts, false);
  assert.equal(r.source, "rules");
  assert.equal(ff.calls.length, 0);
});

test("report: a grounded model answer is used and sent with the strict prompt", async () => {
  const ff = fakeFetch({ anthropic: anthropicReply(GOOD) });
  const { svc } = service({ ANTHROPIC_API_KEY: "k" }, ff);
  const r = await svc.build(facts, true);
  assert.equal(r.source, "ai");
  assert.equal(r.text, GOOD);
  const sent = JSON.parse(String(ff.calls[0]!.init!.body));
  assert.equal(sent.system, REPORT_SYSTEM_PROMPT);
  assert.equal(sent.model, "claude-haiku-5-5");
  assert.equal(JSON.parse(sent.messages[0].content).now.temp, 31.4);
  const headers = ff.calls[0]!.init!.headers as Record<string, string>;
  assert.equal(headers["x-api-key"], "k");
});

test("report: a model answer with an invented number is rejected", async () => {
  const ff = fakeFetch({ anthropic: anthropicReply("It is 41°C in Katsina right now and humidity is 18% with light wind from the NE today.") });
  const { svc } = service({ ANTHROPIC_API_KEY: "k" }, ff);
  const r = await svc.build(facts, true);
  assert.equal(r.source, "rules");
  assert.ok(r.text.includes("31.4°C"));
});

test("report: too short, too long or empty answers are rejected", async () => {
  for (const text of ["Hot.", "x".repeat(1300), ""]) {
    const { svc } = service({ ANTHROPIC_API_KEY: "k" }, fakeFetch({ anthropic: anthropicReply(text) }));
    assert.equal((await svc.build(facts, true)).source, "rules", `length ${text.length}`);
  }
});

test("report: a model error or timeout falls back to rules", async () => {
  const failing = fakeFetch({ anthropic: () => new Response("{}", { status: 500 }) });
  assert.equal((await service({ ANTHROPIC_API_KEY: "k" }, failing).svc.build(facts, true)).source, "rules");
  const down = fakeFetch({ anthropic: () => { throw new TypeError("boom"); } });
  assert.equal((await service({ ANTHROPIC_API_KEY: "k" }, down).svc.build(facts, true)).source, "rules");
});

test("report: a second request for the same place is served from the cache", async () => {
  const ff = fakeFetch({ anthropic: anthropicReply(GOOD) });
  const { svc } = service({ ANTHROPIC_API_KEY: "k" }, ff);
  await svc.build(facts, true);
  const again = await svc.build(facts, true);
  assert.equal(again.source, "ai");
  assert.equal(ff.calls.length, 1);
});

test("report: once the hourly budget is spent the rule report is used", async () => {
  const ff = fakeFetch({ anthropic: anthropicReply(GOOD) });
  const { svc } = service({ ANTHROPIC_API_KEY: "k", AI_MAX_PER_HOUR: "0" }, ff);
  const r = await svc.build(facts, true);
  assert.equal(r.source, "rules");
  assert.equal(ff.calls.length, 0);
});

test("report: Hausa rule report is grounded, and Hausa AI requests carry the language note", async () => {
  assert.ok(checkGrounding(ruleReport(facts, "ha"), facts).ok);
  const ff = fakeFetch({ anthropic: anthropicReply(GOOD) });
  const { svc } = service({ ANTHROPIC_API_KEY: "k" }, ff);
  await svc.build(facts, true, "ha");
  const sent = JSON.parse(String(ff.calls[0]!.init!.body));
  assert.match(sent.system, /Hausa/);
  await svc.build(facts, true, "en");
  assert.equal(ff.calls.length, 2, "each language is cached separately");
});
