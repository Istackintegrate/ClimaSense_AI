import assert from "node:assert/strict";
import { test } from "node:test";
import { coldLine, groupLines, HEALTH_TEXT } from "../../src/i18n/health";
import { healthFacts } from "../../src/services/healthAdvice";
import { airFacts, heatFacts } from "../../src/services/localAdvice";
import type { HealthGroup } from "../../src/models/types";
import { H0, rawAir, rawForecast } from "../helpers/fixtures";

const KATSINA = { lat: 12.99, lon: 7.6 };
const LONDON = { lat: 51.5, lon: -0.1 };

/** Sets the feels-like temperature for hours (relative to midnight today). */
function feels(f: ReturnType<typeof rawForecast>, from: number, to: number, v: number) {
  for (let h = from; h <= to; h++) f.hourly.apparent_temperature[H0 + h] = v;
}
const ids = (h: ReturnType<typeof healthFacts>) => h.groups.map((g) => g.id);

function forecast(over = {}, rain = 10) {
  const f = rawForecast(over, rain);
  feels(f, 15, 47, 24); // mild by default, overridden per test
  return f;
}

test("health: a mild day has no warnings and says so", () => {
  const f = forecast({ apparent_temperature: 24, relative_humidity_2m: 40 });
  const h = healthFacts(f, "metric", null, heatFacts(f, "metric"), LONDON);
  assert.equal(h.cold.level, "none");
  assert.equal(h.stayIndoors.needed, false);
  assert.deepEqual(h.groups, []);
  assert.deepEqual(h.tips, ["see_health_worker"]);
});

test("health: a cold Harmattan night tells the ill, elderly and babies to stay indoors, with when it is coldest", () => {
  const f = forecast({ apparent_temperature: 22 });
  feels(f, 24 + 2, 24 + 6, 9); // 2 to 6 AM tomorrow feels 9°C
  f.hourly.apparent_temperature[H0 + 24 + 5] = 8;
  const h = healthFacts(f, "metric", null, heatFacts(f, "metric"), KATSINA);
  assert.deepEqual(h.cold, { level: "cold", minFeelsLike: 8, at: "05:00", day: "tomorrow" });
  assert.deepEqual(h.stayIndoors, { needed: true, reasons: ["cold"] });
  for (const g of ["ill", "elderly", "children", "sickle", "heart", "breathing"] as HealthGroup[]) assert.ok(ids(h).includes(g), g);
  assert.ok(h.tips.includes("warm_layers") && h.tips.includes("check_neighbours"));
  assert.equal(coldLine(h, { temp: "°C" }, "en"), "It will feel as cold as 8°C at 5:00 AM tomorrow.");
  assert.equal(coldLine(h, { temp: "°C" }, "ha"), "Gobe sanyi zai kai 8°C da 5:00 na safe.");
  assert.match(HEALTH_TEXT.en.stay.cold, /ill, elderly, caring for a baby, or you can't bear the cold, stay indoors/);
});

test("health: a chilly (not cold) morning advises wrapping up but no stay-indoors banner", () => {
  const f = forecast({ apparent_temperature: 22 });
  feels(f, 24 + 5, 24 + 6, 15);
  const h = healthFacts(f, "metric", null, heatFacts(f, "metric"), KATSINA);
  assert.equal(h.cold.level, "cool");
  assert.equal(h.stayIndoors.needed, false);
  assert.deepEqual(ids(h), ["ill", "elderly", "children", "sickle"]);
});

test("health: cold levels follow the thresholds, also in Fahrenheit", () => {
  const level = (v: number, units: "metric" | "imperial" = "metric") => {
    const mild = units === "metric" ? 25 : 77;
    const f = forecast({ apparent_temperature: mild });
    feels(f, 15, 47, mild);
    feels(f, 24 + 4, 24 + 4, v);
    return healthFacts(f, units, null, heatFacts(f, units), KATSINA).cold.level;
  };
  assert.equal(level(17.9), "cool");
  assert.equal(level(11.9), "cold");
  assert.equal(level(4), "very_cold");
  assert.equal(level(-12), "severe");
  assert.equal(level(45, "imperial"), "cold", "45°F is about 7°C");
});

test("health: dangerous heat adds the heat groups and a stay-indoors reason", () => {
  const f = forecast({ apparent_temperature: 44 });
  feels(f, 15, 18, 44);
  const heat = heatFacts(f, "metric");
  const h = healthFacts(f, "metric", null, heat, KATSINA);
  assert.equal(heat.level, "danger");
  assert.ok(h.stayIndoors.reasons.includes("heat"));
  assert.ok(ids(h).includes("pregnant") && ids(h).includes("heart"));
  assert.ok(h.tips.includes("water_often"));
});

test("health: hazardous dust tells everyone to stay in, and adds asthma advice", () => {
  const f = forecast({ apparent_temperature: 24 });
  const h = healthFacts(f, "metric", airFacts(rawAir({ us_aqi: 987, dust: 305 })), heatFacts(f, "metric"), KATSINA);
  assert.deepEqual(h.stayIndoors.reasons, ["air"]);
  assert.equal(h.groups.find((g) => g.id === "breathing")!.reasons.join(), "air");
  assert.ok(h.tips.includes("mask_dust") && h.tips.includes("inhaler_ready"));
});

test("health: season tips for the Sahel only (Harmattan in December), none elsewhere", () => {
  const f = forecast({ apparent_temperature: 24, relative_humidity_2m: 40 });
  const sahel = healthFacts(f, "metric", null, heatFacts(f, "metric"), KATSINA);
  assert.deepEqual(sahel.tips, ["dry_skin", "nosebleed", "eyes_dust", "fever_neck", "see_health_worker"]);
  const elsewhere = healthFacts(f, "metric", null, heatFacts(f, "metric"), LONDON);
  assert.deepEqual(elsewhere.tips, ["see_health_worker"]);
  const rainy = forecast({ time: "2026-12-10T15:00", apparent_temperature: 26, relative_humidity_2m: 80 }, 70);
  assert.ok(healthFacts(rainy, "metric", null, heatFacts(rainy, "metric"), LONDON).tips.includes("mosquito_net"));
});

test("health: group lines combine every reason, in both languages, with no gaps", () => {
  const f = forecast({ apparent_temperature: 22 });
  feels(f, 24 + 3, 24 + 5, 7);
  const h = healthFacts(f, "metric", airFacts(rawAir({ us_aqi: 160, dust: 200 })), heatFacts(f, "metric"), KATSINA);
  for (const lang of ["en", "ha", "fr"] as const) {
    for (const g of groupLines(h, lang)) assert.ok(g.text.length > 10, `${lang} ${g.id}`);
  }
  const breathing = groupLines(h, "en").find((g) => g.id === "breathing")!;
  assert.match(breathing.text, /Cold air can bring on an attack.*Dust can bring on an attack/);
});

test("health text: Hausa has every key English has", () => {
  const { en, ha } = HEALTH_TEXT;
  assert.deepEqual(Object.keys(ha.tip).sort(), Object.keys(en.tip).sort());
  assert.deepEqual(Object.keys(ha.group).sort(), Object.keys(en.group).sort());
  for (const g of Object.keys(en.reason) as HealthGroup[]) assert.deepEqual(Object.keys(ha.reason[g]).sort(), Object.keys(en.reason[g]).sort(), g);
  assert.deepEqual(Object.keys(ha.stay).sort(), Object.keys(en.stay).sort());
});

test("health text: French has every key English has", () => {
  const { en, fr } = HEALTH_TEXT;
  assert.deepEqual(Object.keys(fr.tip).sort(), Object.keys(en.tip).sort());
  assert.deepEqual(Object.keys(fr.group).sort(), Object.keys(en.group).sort());
  for (const g of Object.keys(en.reason) as HealthGroup[]) assert.deepEqual(Object.keys(fr.reason[g]).sort(), Object.keys(en.reason[g]).sort(), g);
  assert.deepEqual(Object.keys(fr.stay).sort(), Object.keys(en.stay).sort());
});
