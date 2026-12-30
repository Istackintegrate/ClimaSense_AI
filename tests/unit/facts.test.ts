import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFacts, compass, describe } from "../../src/services/facts";
import { H0, rawForecast } from "../helpers/fixtures";

const place = { name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 };

test("describe: known weather codes and a safe fallback", () => {
  assert.equal(describe(0), "Clear sky");
  assert.equal(describe(95), "Thunderstorm");
  assert.equal(describe(12345), "Unknown conditions");
});

test("compass: boundaries and wrap-around", () => {
  assert.equal(compass(0), "N");
  assert.equal(compass(45), "NE");
  assert.equal(compass(90), "E");
  assert.equal(compass(359), "N");
  assert.equal(compass(-90), "W");
});

test("facts: the next six hours start after the current hour", () => {
  const f = buildFacts(place, rawForecast(), "metric");
  assert.equal(f.next6.length, 6);
  assert.equal(f.next6[0]!.time, "16:00");
  assert.equal(f.next6[5]!.time, "21:00");
});

test("facts: place label, local time and units are filled in", () => {
  const f = buildFacts(place, rawForecast(), "metric");
  assert.equal(f.place, "Katsina, Katsina, Nigeria");
  assert.equal(f.localTime, "2026-12-10 15:00");
  assert.deepEqual(f.units, { temp: "°C", speed: "km/h", precip: "mm" });
  assert.equal(f.now.windFrom, "NE");
  assert.equal(f.now.isDay, true);
  assert.equal(f.days.length, 7);
  assert.equal(f.days[0]!.sunset, "18:12");
});

test("facts: imperial units change the labels only", () => {
  const f = buildFacts(place, rawForecast(), "imperial");
  assert.deepEqual(f.units, { temp: "°F", speed: "mph", precip: "in" });
});

test("facts: missing rain probability becomes null, not zero", () => {
  const raw = rawForecast();
  raw.hourly.precipitation_probability[H0 + 16] = null;
  const f = buildFacts(place, raw, "metric");
  assert.equal(f.next6[0]!.rainChance, null);
});

test("facts: a current hour that is missing from the hourly list falls back to the start", () => {
  const raw = rawForecast({ time: "2027-01-01T03:00" });
  const f = buildFacts(place, raw, "metric");
  assert.equal(f.next6[0]!.time, "01:00");
  assert.equal(f.days[0]!.date, "2026-12-03", "an unknown day falls back to the first one");
});

test("facts: the seven days shown start today, not at the start of the past-week data", () => {
  const f = buildFacts(place, rawForecast(), "metric");
  assert.deepEqual(f.days.map((d) => d.date), ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"]);
  assert.equal(f.days[0]!.high, 33.1);
});
