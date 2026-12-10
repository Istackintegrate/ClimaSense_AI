import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeatherReport } from "../../src/models/types";
import { buildFacts } from "../../src/services/facts";
import { arcPoint, duration, mins, shortPlace, skyFor, sunInfo, uvLabel, windArrowDegrees } from "../../src/ui/format";
import { explain } from "../../src/ui/api";
import { fromHash, parseSearch, queryKey, toApiParams, toHash } from "../../src/ui/query";
import { rawForecast } from "../helpers/fixtures";

const place = { name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 };
const report = (over = {}): WeatherReport => ({ ...buildFacts(place, rawForecast(over), "metric"), summary: "s", summarySource: "rules", source: "Open-Meteo" });

test("format: time helpers", () => {
  assert.equal(mins("06:41"), 401);
  assert.equal(duration(125), "2h 5m");
  assert.equal(duration(9), "9m");
  assert.equal(uvLabel(2), "Low");
  assert.equal(uvLabel(8.4), "Very high");
  assert.equal(uvLabel(12), "Extreme");
  assert.equal(shortPlace("Katsina, Katsina, Nigeria"), "Katsina");
});

test("sky: picks the scene from the conditions", () => {
  assert.equal(skyFor(report()), "clear-day");
  assert.equal(skyFor(report({ weather_code: 63 })), "rain");
  assert.equal(skyFor(report({ weather_code: 3, cloud_cover: 100 })), "cloud-day");
  assert.equal(skyFor(report({ is_day: 0 })), "night");
});

test("sun: counts down to sunset by day and to the next sunrise at night", () => {
  assert.equal(sunInfo(report()).message, "Sunset in 3h 12m");
  assert.equal(sunInfo(report()).up, true);
  const night = sunInfo(report({ time: "2026-12-10T23:00" }));
  assert.equal(night.up, false);
  assert.equal(night.message, "Sunrise in 7h 42m");
  assert.equal(sunInfo(report({ time: "2026-12-10T05:00" })).message, "Sunrise in 1h 41m");
});

test("sun arc: runs from the left end to the right end through the top", () => {
  assert.deepEqual(arcPoint(0), { x: 20, y: 104 });
  const mid = arcPoint(0.5);
  assert.ok(Math.abs(mid.x - 160) < 1e-9 && Math.abs(mid.y - 16) < 1e-9);
  assert.ok(Math.abs(arcPoint(1).x - 300) < 1e-9);
});

test("wind arrow: points the way the wind is blowing", () => {
  assert.equal(windArrowDegrees("N"), 180);
  assert.equal(windArrowDegrees("S"), 0);
  assert.equal(windArrowDegrees("nonsense"), 180);
});

test("query: keys, api params and the address bar round-trip", () => {
  assert.equal(queryKey({ q: "Kano" }), "q:kano");
  assert.equal(queryKey({ lat: "12.9901", lon: "7.6" }), "c:12.99,7.60");
  assert.equal(queryKey({}), "default");
  assert.equal(toApiParams({ q: "Kano" }, "imperial").toString(), "q=Kano&units=imperial");
  assert.equal(toApiParams({ lat: "1", lon: "2" }, "metric").toString(), "lat=1&lon=2&units=metric");
  assert.equal(toHash({ q: "Kano" }, "imperial"), "#q=Kano&u=imperial");
  assert.equal(toHash({}, "metric"), "");
  assert.deepEqual(fromHash("#q=Kano&u=imperial"), { query: { q: "Kano" }, units: "imperial" });
  assert.deepEqual(fromHash("#lat=1.5&lon=2.5"), { query: { lat: "1.5", lon: "2.5" }, units: null });
});

test("query: a hostile address-bar value cannot smuggle anything through", () => {
  assert.equal(fromHash(`#q=${"a".repeat(500)}`).query!.q!.length, 100);
  assert.equal(fromHash("#lat=abc&lon=2").query, null);
  assert.equal(fromHash("#u=kelvin").units, null);
});

test("search box: coordinates are recognised, everything else is a place name", () => {
  assert.deepEqual(parseSearch("12.99, 7.6"), { lat: "12.9900", lon: "7.6000" });
  assert.deepEqual(parseSearch(" -33.9 18.42 "), { lat: "-33.9000", lon: "18.4200" });
  assert.deepEqual(parseSearch("Kano, NG"), { q: "Kano, NG" });
  assert.deepEqual(parseSearch("95, 10"), { q: "95, 10" }, "out of range stays text so the API explains it");
  assert.equal(parseSearch("   "), null);
  assert.equal(parseSearch("a".repeat(300))!.q!.length, 100);
});

test("errors: each failure gets a plain message and the right retry advice", () => {
  assert.equal(explain(404).canRetry, false);
  assert.equal(explain(400).canRetry, false);
  assert.equal(explain(429).canRetry, true);
  assert.equal(explain(502).canRetry, true);
  assert.equal(explain(0).canRetry, true);
});

import { sceneFor, spread } from "../../src/ui/scene";

test("scene: each kind of weather gets its own animation", () => {
  assert.equal(sceneFor(report()).kind, "sunny");
  assert.equal(sceneFor(report({ is_day: 0 })).kind, "night");
  assert.equal(sceneFor(report({ weather_code: 3, cloud_cover: 100 })).kind, "cloudy");
  assert.equal(sceneFor(report({ weather_code: 61 })).kind, "rain");
  assert.equal(sceneFor(report({ weather_code: 65 })).intensity, 3);
  assert.equal(sceneFor(report({ weather_code: 95 })).kind, "storm");
  assert.equal(sceneFor(report({ weather_code: 73 })).kind, "snow");
  assert.equal(sceneFor(report({ weather_code: 45 })).kind, "fog");
  assert.equal(sceneFor(report({ weather_code: 1, precipitation: 0.6 })).kind, "rain", "measured rain wins over a clear code");
});

test("scene: cold and hot layers follow the feels-like temperature, in either unit", () => {
  assert.equal(sceneFor(report({ apparent_temperature: 6 })).feel, "cold");
  assert.equal(sceneFor(report({ apparent_temperature: 38 })).feel, "hot");
  assert.equal(sceneFor(report({ apparent_temperature: 24 })).feel, null);
  const f = { ...report({ apparent_temperature: 41 }), units: { temp: "°F", speed: "mph", precip: "in" } };
  assert.equal(sceneFor(f).feel, "cold", "41°F is 5°C");
});

test("scene: positions are stable between renders and inside 0..1", () => {
  assert.deepEqual(spread(5, 3), spread(5, 3));
  assert.ok(spread(200, 11).every((v) => v >= 0 && v < 1));
});
