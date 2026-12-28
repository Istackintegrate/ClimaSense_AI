import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyLitres, farmGuides, GUIDE_TEXT, healthGuides } from "../../src/content/guides";
import type { WeatherReport } from "../../src/models/types";

interface Opts {
  haze?: "clear" | "light" | "heavy" | "very_heavy";
  aqi?: number;
  cold?: "none" | "cool" | "cold" | "very_cold" | "severe";
  heat?: "none" | "caution" | "danger" | "extreme";
  irrigation?: "good" | "caution" | "bad";
  planting?: "good" | "caution" | "bad";
  rainNext7?: number;
  solar?: "good" | "caution" | "bad";
  precip?: "mm" | "inch";
  et0?: number;
}

/** Only the fields the guides read; the rest of the report doesn't matter here. */
function report(o: Opts = {}): WeatherReport {
  return {
    units: { precip: o.precip ?? "mm" },
    local: {
      air: { usAqi: o.aqi ?? 40, pm10: 10, pm25: 5, dust: 10, level: "good", haze: o.haze ?? "clear" },
      heat: { level: o.heat ?? "none", maxFeelsLike: 30, day: "today", saferWindows: [] },
      health: { cold: { level: o.cold ?? "none", minFeelsLike: 20, at: "06:00", day: "today" }, stayIndoors: { needed: false, reasons: [] }, groups: [], tips: [] },
      farm: { irrigation: { id: "irrigation", level: o.irrigation ?? "good" }, planting: { id: "planting", level: o.planting ?? "bad" }, rainNext7: o.rainNext7 ?? 0, et0Next7: o.et0 ?? 35 },
      cards: [{ id: "solar", level: o.solar ?? "good" }],
    },
  } as unknown as WeatherReport;
}

test("health guides: calm weather marks nothing for today and keeps the set order", () => {
  const g = healthGuides(report(), "en");
  assert.deepEqual(g.map((x) => x.id), ["breathing", "sickle", "heart", "elderly_babies", "weather_changes"]);
  assert.ok(g.every((x) => x.today === null));
  assert.ok(g.every((x) => x.points.length >= 4));
});

test("health guides: heavy dust puts asthma first with a dust reason", () => {
  const g = healthGuides(report({ haze: "heavy" }), "en");
  assert.equal(g[0]!.id, "breathing");
  assert.match(g[0]!.today!, /dust/i);
  assert.equal(g.find((x) => x.id === "sickle")!.today, null);
});

test("health guides: unhealthy air by AQI alone also counts as dust", () => {
  assert.notEqual(healthGuides(report({ aqi: 160 }), "en").find((x) => x.id === "breathing")!.today, null);
});

test("health guides: a cold night flags sickle cell, older people and babies; a chilly one too", () => {
  for (const cold of ["cold", "cool"] as const) {
    const g = healthGuides(report({ cold }), "en");
    assert.match(g.find((x) => x.id === "sickle")!.today!, /cold/i);
    assert.match(g.find((x) => x.id === "elderly_babies")!.today!, /cold/i);
  }
  // A chilly morning alone is not enough to warn people with asthma.
  assert.equal(healthGuides(report({ cold: "cool" }), "en").find((x) => x.id === "breathing")!.today, null);
});

test("health guides: heat flags heart problems", () => {
  assert.match(healthGuides(report({ heat: "danger" }), "en").find((x) => x.id === "heart")!.today!, /hot/i);
});

test("farm guides: dry week flags watering, coming rain flags planting", () => {
  const dry = farmGuides(report({ irrigation: "bad" }), "en");
  assert.equal(dry[0]!.id, "watering");
  assert.equal(dry.find((x) => x.id === "planting")!.today, null);
  const wet = farmGuides(report({ rainNext7: 25 }), "en");
  assert.equal(wet[0]!.id, "planting");
  assert.notEqual(farmGuides(report({ planting: "good" }), "en").find((x) => x.id === "planting")!.today, null);
});

test("farm guides: dust or weak sun flags solar panels", () => {
  assert.match(farmGuides(report({ haze: "very_heavy" }), "en").find((x) => x.id === "solar")!.today!, /dust/i);
  assert.match(farmGuides(report({ solar: "caution" }), "en").find((x) => x.id === "solar")!.today!, /solar/i);
  assert.equal(farmGuides(report(), "en").find((x) => x.id === "solar")!.today, null);
});

test("farm guides: heat flags looking after yourself in the field", () => {
  assert.notEqual(farmGuides(report({ heat: "caution" }), "en").find((x) => x.id === "field_work")!.today, null);
});

test("guides: Hausa has the same guides, each with its own wording", () => {
  const en = healthGuides(report({ haze: "heavy" }), "en");
  const ha = healthGuides(report({ haze: "heavy" }), "ha");
  assert.deepEqual(ha.map((x) => x.id), en.map((x) => x.id));
  for (let i = 0; i < en.length; i++) {
    assert.notEqual(ha[i]!.title, en[i]!.title);
    assert.equal(ha[i]!.points.length, en[i]!.points.length);
  }
  assert.equal(farmGuides(report(), "ha").length, farmGuides(report(), "en").length);
});

test("litres a day: 1 mm on a square metre is 1 litre; not shown in inches", () => {
  assert.equal(dailyLitres(report({ et0: 35 })), 5);
  assert.equal(dailyLitres(report({ et0: 44.1 })), 6.3);
  assert.equal(dailyLitres(report({ precip: "inch" })), null);
  assert.match(GUIDE_TEXT.en.litres(6.3), /6\.3 litres/);
});

test("calendars: only shown for Northern Nigeria", async () => {
  const { inNorthernNigeria } = await import("../../src/content/calendars");
  assert.equal(inNorthernNigeria(12.99, 7.6), true, "Katsina");
  assert.equal(inNorthernNigeria(12.0, 8.52), true, "Kano");
  assert.equal(inNorthernNigeria(53.27, -9.05), false, "Galway, Ireland");
  assert.equal(inNorthernNigeria(6.52, 3.38), false, "Lagos is the south");
});
