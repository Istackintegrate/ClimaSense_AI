import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeatherReport } from "../../src/models/types";
import { buildFacts } from "../../src/services/facts";
import { arcPoint, dateLabel, duration, formatWhen, mins, shortPlace, skyFor, sunInfo, uvLabel, windArrowDegrees } from "../../src/ui/format";
import { explain } from "../../src/ui/api";
import { fromHash, parseSearch, queryKey, toApiParams, toHash } from "../../src/ui/query";
import { rawAir, rawForecast } from "../helpers/fixtures";
import { buildLocalAdvice } from "../../src/services/localAdvice";

const place = { name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 };
const report = (over = {}): WeatherReport => ({ ...buildFacts(place, rawForecast(over), "metric"), summary: "s", summarySource: "rules", lang: "en", local: buildLocalAdvice(rawForecast(over), rawAir(), "metric"), source: "Open-Meteo" });

test("format: dates come from the date itself, in either language", () => {
  assert.equal(dateLabel("2026-12-12"), "Sat, 12 Dec");
  assert.equal(dateLabel("2026-12-12", "ha"), "Asabar, 12 Disamba");
  assert.equal(formatWhen("2026-12-10 15:00"), "Thursday, 10 Dec at 3:00 PM local time");
  assert.equal(formatWhen("2026-12-10 15:00", "ha"), "Alhamis, 10 Disamba, 3:00 na rana agogon wurin");
});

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
  assert.equal(night.message, "Sunrise in 7h 41m");
  assert.equal(sunInfo(report({ time: "2026-12-10T05:00" })).message, "Sunrise in 1h 41m");
  assert.equal(sunInfo(report(), "ha").message, "Faɗuwar rana nan da awa 3 da minti 12");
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
  assert.deepEqual(fromHash("#q=Kano&u=imperial"), { query: { q: "Kano" }, units: "imperial", lang: null });
  assert.deepEqual(fromHash("#lat=1.5&lon=2.5&l=ha"), { query: { lat: "1.5", lon: "2.5" }, units: null, lang: "ha" });
  assert.equal(toHash({ q: "Kano" }, "metric", "ha"), "#q=Kano&l=ha");
  assert.equal(toApiParams({ q: "Kano" }, "metric", "ha").toString(), "q=Kano&units=metric&lang=ha");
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
  assert.match(explain(404, "ha").message, /Ba mu sami/);
});

import { sceneFor, sceneTags, spread } from "../../src/ui/scene";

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

test("scene: hot and cold are tuned for Northern Nigeria", () => {
  assert.equal(sceneFor(report({ apparent_temperature: 14 })).feel, "cold", "14°C feels cold here");
  assert.equal(sceneFor(report({ apparent_temperature: 30, temperature_2m: 35.5 })).feel, "hot", "a 35°C day is hot even if it feels a bit cooler");
  assert.equal(sceneFor(report({ apparent_temperature: 33 })).feel, "hot");
});

test("scene: Harmattan dust and strong wind add their own layers and labels", () => {
  const d = { ...report({ wind_speed_10m: 30 }), local: buildLocalAdvice(rawForecast(), rawAir({ dust: 900, us_aqi: 400 }), "metric") };
  const s = sceneFor(d);
  assert.equal(s.dust, 2);
  assert.equal(s.windy, true);
  assert.deepEqual(sceneTags(s).filter((t) => t === "dust" || t === "windy"), ["dust", "windy"]);
  const calm = sceneFor(report({ wind_speed_10m: 8 }));
  assert.equal(calm.dust, 0, "no air data means no dust layer");
  assert.equal(calm.windy, false);
  assert.deepEqual(sceneTags(sceneFor(report({ weather_code: 95, apparent_temperature: 36 }))), ["storm", "hot"]);
});

test("scene: positions are stable between renders and inside 0..1", () => {
  assert.deepEqual(spread(5, 3), spread(5, 3));
  assert.ok(spread(200, 11).every((v) => v >= 0 && v < 1));
});

import { shareText, speechText, whatsappLink } from "../../src/ui/share";

test("share: short message with warnings and decisions, safely encoded for WhatsApp", () => {
  const d = { ...report(), local: buildLocalAdvice(rawForecast(), rawAir({ dust: 305, us_aqi: 987 }), "metric") };
  const t = shareText(d, "en", "Katsina, Katsina, Nigeria", "https://x.test/#q=Katsina");
  assert.match(t, /^Katsina: 31°C, mainly clear/);
  assert.match(t, /Heavy Harmattan dust/);
  assert.match(t, /Dry clothes outside: Take care/);
  assert.match(t, /ClimaSense https:\/\/x\.test/);
  const link = whatsappLink(t);
  assert.ok(link.startsWith("https://wa.me/?text="));
  assert.equal(decodeURIComponent(link.slice(20)), t);
  assert.match(shareText(d, "ha", "Katsina", ""), /Ƙurar hunturu mai yawa/);
});

test("speech: reads units as words", () => {
  const r = { ...report(), summary: "It is 31.4°C, wind 14.5 km/h." };
  const s = speechText(r, "en");
  assert.ok(!s.includes("°C") && s.includes("31.4 degrees") && s.includes("kilometres per hour"));
  assert.ok(speechText(r, "ha").includes("digiri"));
});

import { minutesBetween, placeTime } from "../../src/ui/clock";

test("clock: shows the place's own time, whatever the phone's time zone", () => {
  const instant = new Date("2026-12-10T21:50:30Z");
  assert.equal(placeTime("Africa/Lagos", instant), "2026-12-10 22:50");
  assert.equal(placeTime("Asia/Tokyo", instant), "2026-12-11 06:50");
  assert.equal(placeTime("Not/AZone", instant), null);
});

test("clock: minutes since the reading, across midnight, never negative", () => {
  assert.equal(minutesBetween("2026-12-10 22:45", "2026-12-10 22:50"), 5);
  assert.equal(minutesBetween("2026-12-10 23:45", "2026-12-11 00:10"), 25);
  assert.equal(minutesBetween("2026-12-10 22:50", "2026-12-10 22:45"), 0);
});

test("updated line reads naturally", async () => {
  const { msg } = await import("../../src/i18n/messages");
  assert.equal(msg("en").updated(0), "Weather updated just now");
  assert.equal(msg("en").updated(1), "Weather updated 1 minute ago");
  assert.equal(msg("en").updated(7), "Weather updated 7 minutes ago");
  assert.equal(msg("ha").updated(7), "An sabunta yanayi minti 7 da suka wuce");
});
