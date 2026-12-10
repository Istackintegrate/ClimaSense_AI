/**
 * Pre-deployment evaluation of the AI report.
 *
 * Claude's model cannot be trained or fine-tuned from here, so "training" means three things we CAN do:
 *   1. pin the prompt that steers the model (the contract),
 *   2. check, on varied weather scenes, that whatever text is shown only states numbers from the data,
 *   3. prove that a model which misbehaves (invents values, errors, rambles) can never reach the user.
 * Run with `npm run eval`.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { REPORT_SYSTEM_PROMPT } from "../../src/repositories/anthropic";
import { ReportCache } from "../../src/repositories/reportCache";
import type { WeatherFacts } from "../../src/models/types";
import { buildFacts } from "../../src/services/facts";
import { checkGrounding, createReportService, ruleReport } from "../../src/services/reportService";
import { anthropicReply, fakeFetch, rawForecast, testConfig } from "../helpers/fixtures";

const quiet = { info() {}, warn() {}, error() {} };
const place = (name: string) => ({ name, region: "", country: "", lat: 10, lon: 8 });

interface Scene {
  name: string;
  facts: WeatherFacts;
}

const scenes: Scene[] = [
  { name: "hot dry day (Katsina)", facts: buildFacts(place("Katsina"), rawForecast(), "metric") },
  { name: "heavy rain now", facts: buildFacts(place("Lagos"), rawForecast({ precipitation: 6.8, weather_code: 65, relative_humidity_2m: 94, cloud_cover: 100 }, 90), "metric") },
  { name: "night, clear", facts: buildFacts(place("Kano"), rawForecast({ time: "2026-12-10T23:00", is_day: 0, temperature_2m: 19.2, apparent_temperature: 18.1 }), "metric") },
  { name: "thunderstorm, gusty", facts: buildFacts(place("Abuja"), rawForecast({ weather_code: 95, wind_gusts_10m: 61.4, wind_speed_10m: 33.3 }, 70), "metric") },
  { name: "imperial units", facts: buildFacts(place("Houston"), rawForecast({ temperature_2m: 88.7, apparent_temperature: 94.1 }), "imperial") },
  { name: "freezing, negative temperature", facts: buildFacts(place("Oslo"), rawForecast({ temperature_2m: -7.3, apparent_temperature: -12.8, weather_code: 73 }), "metric") },
];

test("eval: the prompt keeps its safety rules", () => {
  for (const rule of [/ONLY numbers and conditions present in the JSON/, /never guess, convert or invent/, /If something is not in the data, say you don't have it/, /no markdown/]) {
    assert.match(REPORT_SYSTEM_PROMPT, rule);
  }
});

test("eval: the rule report is fully grounded and complete on every scene", () => {
  const rows: string[] = [];
  for (const s of scenes) {
    const text = ruleReport(s.facts);
    const g = checkGrounding(text, s.facts);
    assert.equal(g.ok, true, `${s.name}: invented ${g.unknown.join(",")}`);
    for (const must of [`${s.facts.now.temp}${s.facts.units.temp}`, `${s.facts.now.feelsLike}${s.facts.units.temp}`, `${s.facts.now.humidity}%`, `${s.facts.now.windSpeed} ${s.facts.units.speed}`]) {
      assert.ok(text.includes(must), `${s.name}: missing "${must}"`);
    }
    assert.ok(text.length > 80 && text.length < 800, `${s.name}: length ${text.length}`);
    rows.push(`  ok  ${s.name}`);
  }
  console.log(`\nrule report scorecard (${scenes.length}/${scenes.length} grounded)\n${rows.join("\n")}`);
});

test("eval: faithful model answers are accepted on every scene", async () => {
  for (const s of scenes) {
    const faithful =
      `Right now in ${s.facts.place} it is ${s.facts.now.temp}${s.facts.units.temp}, ${s.facts.now.conditions.toLowerCase()}, and it feels like ${s.facts.now.feelsLike}${s.facts.units.temp}. ` +
      `Humidity is ${s.facts.now.humidity}% and wind is ${s.facts.now.windSpeed} ${s.facts.units.speed} from the ${s.facts.now.windFrom}. ` +
      `Today's high is ${s.facts.days[0]!.high}${s.facts.units.temp} with up to ${s.facts.days[0]!.rainChance}% chance of rain.`;
    const svc = createReportService({ cfg: testConfig({ ANTHROPIC_API_KEY: "k" }), http: { fetch: fakeFetch({ anthropic: anthropicReply(faithful) }).fetch, timeoutMs: 1000 }, cache: new ReportCache(1000, 10), log: quiet });
    const r = await svc.build(s.facts, true);
    assert.equal(r.source, "ai", s.name);
  }
});

test("eval: a misbehaving model never reaches the user", async () => {
  const s = scenes[0]!;
  const rambling = "x".repeat(2000);
  const invented = `It is ${s.facts.now.temp + 7}${s.facts.units.temp} in ${s.facts.place} right now, with humidity at ${s.facts.now.humidity}% and calm wind from the ${s.facts.now.windFrom}.`;
  const converted = `It is 88.5°F in ${s.facts.place} right now and the humidity is ${s.facts.now.humidity}% under mostly clear skies.`;
  const cases: Record<string, ReturnType<typeof anthropicReply>> = {
    "invented temperature": anthropicReply(invented),
    "unit conversion": anthropicReply(converted),
    "rambling": anthropicReply(rambling),
    "empty": anthropicReply(""),
    "server error": () => new Response("{}", { status: 529 }),
    "network failure": () => { throw new TypeError("down"); },
  };
  let blocked = 0;
  for (const [name, reply] of Object.entries(cases)) {
    const svc = createReportService({ cfg: testConfig({ ANTHROPIC_API_KEY: "k" }), http: { fetch: fakeFetch({ anthropic: reply }).fetch, timeoutMs: 1000 }, cache: new ReportCache(1000, 10), log: quiet });
    const r = await svc.build(s.facts, true);
    assert.equal(r.source, "rules", name);
    assert.ok(checkGrounding(r.text, s.facts).ok, name);
    blocked++;
  }
  console.log(`\nguard scorecard: ${blocked}/${Object.keys(cases).length} bad model outputs blocked`);
});
