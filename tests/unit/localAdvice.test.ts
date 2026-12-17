import assert from "node:assert/strict";
import { test } from "node:test";
import { airFacts, buildLocalAdvice, farmFacts, heatFacts, laundryCard, outdoorCard, solarCard, travelCard } from "../../src/services/localAdvice";
import { H0, TODAY, rawAir, rawForecast } from "../helpers/fixtures";

const setHours = (f: ReturnType<typeof rawForecast>, key: keyof ReturnType<typeof rawForecast>["hourly"], from: number, to: number, value: number) => {
  for (let h = from; h <= to; h++) (f.hourly[key] as (number | null)[])[H0 + h] = value;
};

test("air: bands follow the US AQI and dust levels", () => {
  assert.equal(airFacts(null), null);
  assert.deepEqual(
    { ...airFacts(rawAir({ us_aqi: 987, dust: 305 }))! },
    { usAqi: 987, pm10: 20.4, pm25: 8.1, dust: 305, level: "hazardous", haze: "heavy" },
  );
  assert.equal(airFacts(rawAir({ us_aqi: 50, dust: 49 }))!.level, "good");
  assert.equal(airFacts(rawAir({ us_aqi: 51 }))!.level, "moderate");
  assert.equal(airFacts(rawAir({ us_aqi: 151 }))!.level, "unhealthy");
  assert.equal(airFacts(rawAir({ dust: 50 }))!.haze, "light");
  assert.equal(airFacts(rawAir({ dust: 400 }))!.haze, "very_heavy");
});

test("heat: no warning on a mild day", () => {
  const h = heatFacts(rawForecast(), "metric");
  assert.equal(h.level, "none");
  assert.deepEqual(h.saferWindows, []);
});

test("heat: dangerous afternoon, with the cooler daylight hours listed", () => {
  const f = rawForecast({ apparent_temperature: 38 });
  setHours(f, "apparent_temperature", 15, 17, 43); // 3 to 5 PM very hot
  setHours(f, "apparent_temperature", 18, 23, 30);
  setHours(f, "apparent_temperature", 24 + 7, 24 + 9, 28); // tomorrow 7 to 9 AM cool
  setHours(f, "apparent_temperature", 24 + 10, 24 + 14, 40);
  const h = heatFacts(f, "metric");
  assert.equal(h.level, "danger");
  assert.equal(h.maxFeelsLike, 43);
  assert.equal(h.day, "today");
  assert.deepEqual(h.saferWindows, [
    { from: "18:00", to: "18:00", day: "today" },
    { from: "07:00", to: "09:00", day: "tomorrow" },
    { from: "15:00", to: "18:00", day: "tomorrow" },
  ]);
});

test("heat: after sunset the warning is about tomorrow, and covers all of tomorrow's daylight", () => {
  const f = rawForecast({ time: "2026-12-10T21:00", is_day: 0, apparent_temperature: 30 });
  setHours(f, "apparent_temperature", 24 + 11, 24 + 17, 44);
  const h = heatFacts(f, "metric");
  assert.equal(h.day, "tomorrow");
  assert.equal(h.level, "danger");
  assert.deepEqual(h.saferWindows, [
    { from: "07:00", to: "10:00", day: "tomorrow" },
    { from: "18:00", to: "18:00", day: "tomorrow" },
  ]);
});

test("heat: thresholds work in Fahrenheit too", () => {
  const f = rawForecast({ apparent_temperature: 110 });
  assert.equal(heatFacts(f, "imperial").level, "danger", "110°F is about 43°C");
  assert.equal(heatFacts(rawForecast({ apparent_temperature: 80 }), "imperial").level, "none");
});

test("laundry: dry, rain coming, raining, dusty, humid, after dark", () => {
  assert.deepEqual(laundryCard(rawForecast(), null), { id: "laundry", level: "good", reason: "dry_until", values: { until: "18:12" } });
  const wet = rawForecast();
  setHours(wet, "precipitation_probability", 17, 17, 70);
  assert.deepEqual(laundryCard(wet, null).values, { at: "17:00" });
  assert.equal(laundryCard(rawForecast({ precipitation: 1 }), null).reason, "raining");
  assert.equal(laundryCard(rawForecast(), airFacts(rawAir({ dust: 305 }))).reason, "dusty");
  assert.equal(laundryCard(rawForecast({ relative_humidity_2m: 80 }), null).reason, "humid");
  assert.equal(laundryCard(rawForecast({ time: "2026-12-10T21:00", is_day: 0 }), null).reason, "after_dark");
});

test("travel: storm and fog are 'no', dust is 'take care', otherwise clear", () => {
  const storm = rawForecast();
  storm.hourly.weather_code[H0 + 17] = 95;
  assert.equal(travelCard(storm, null, "metric").reason, "storm");
  const fog = rawForecast();
  setHours(fog, "visibility", 16, 16, 600);
  assert.deepEqual(travelCard(fog, null, "metric"), { id: "travel", level: "bad", reason: "low_visibility", values: { km: 0.6 } });
  assert.equal(travelCard(rawForecast(), airFacts(rawAir({ dust: 200 })), "metric").level, "caution");
  assert.equal(travelCard(rawForecast(), null, "metric").reason, "clear");
});

test("solar: strong, dimmed by dust, fair and weak", () => {
  const f = rawForecast();
  assert.deepEqual(solarCard(f, null), { id: "solar", level: "good", reason: "strong", values: { energy: 21.5, sun: 11 } });
  assert.equal(solarCard(f, airFacts(rawAir({ dust: 305 }))).reason, "dust_dims");
  f.daily.shortwave_radiation_sum[TODAY] = 15;
  assert.equal(solarCard(f, null).reason, "fair");
  f.daily.shortwave_radiation_sum[TODAY] = 8;
  assert.equal(solarCard(f, null).level, "bad");
});

test("outdoor: bad air beats everything, heat suggests a window", () => {
  const mild = heatFacts(rawForecast(), "metric");
  assert.equal(outdoorCard(mild, airFacts(rawAir({ us_aqi: 987 }))).reason, "air");
  assert.equal(outdoorCard(mild, airFacts(rawAir({ us_aqi: 120 }))).reason, "air_sensitive");
  assert.equal(outdoorCard(mild, null).reason, "fine");
  const hot = { maxFeelsLike: 45, day: "today" as const, level: "danger" as const, saferWindows: [{ from: "07:00", to: "09:00", day: "today" as const }] };
  assert.deepEqual(outdoorCard(hot, null), { id: "outdoor", level: "bad", reason: "heat_window", values: { from: "07:00", to: "09:00" } });
});

test("farm: planting follows rain in the last and next week", () => {
  const f = rawForecast();
  assert.equal(farmFacts(f, "metric").planting.reason, "too_dry");
  for (let d = TODAY - 3; d < TODAY; d++) f.daily.precipitation_sum[d] = 9; // 27 mm last week
  assert.equal(farmFacts(f, "metric").planting.reason, "dry_spell");
  f.daily.precipitation_sum[TODAY + 3] = 12;
  const ready = farmFacts(f, "metric");
  assert.equal(ready.planting.level, "good");
  assert.deepEqual(ready.planting.values, { past: 27, next: 13.6 });
  const coming = rawForecast();
  coming.daily.precipitation_sum[TODAY + 4] = 25;
  assert.equal(farmFacts(coming, "metric").planting.reason, "wait_rain");
});

test("farm: spraying needs calm, dry and not too hot; drying needs no rain and dry air", () => {
  assert.equal(farmFacts(rawForecast({ wind_speed_10m: 8, wind_gusts_10m: 15, temperature_2m: 26 }), "metric").spraying.reason, "now");
  assert.equal(farmFacts(rawForecast({ wind_speed_10m: 22 }), "metric").spraying.reason, "wind");
  assert.equal(farmFacts(rawForecast({ wind_speed_10m: 8, wind_gusts_10m: 15, temperature_2m: 34 }), "metric").spraying.reason, "heat");
  assert.equal(farmFacts(rawForecast({}, 60), "metric").spraying.reason, "rain");
  assert.equal(farmFacts(rawForecast(), "metric").drying.reason, "good");
  assert.equal(farmFacts(rawForecast({}, 30), "metric").drying.reason, "rain");
  assert.equal(farmFacts(rawForecast({ relative_humidity_2m: 70 }, 5), "metric").drying.reason, "humid");
  assert.equal(farmFacts(rawForecast(), "metric").soilMoisturePct, 8);
});

test("all together: four decision cards and the farm block", () => {
  const a = buildLocalAdvice(rawForecast(), null, "metric");
  assert.deepEqual(a.cards.map((c) => c.id), ["laundry", "outdoor", "travel", "solar"]);
  assert.equal(a.air, null);
  assert.ok(a.farm.planting && a.farm.spraying && a.farm.drying);
});

test("farm: water balance compares the week's rain with what crops lose", () => {
  const f = rawForecast();
  const dry = farmFacts(f, "metric");
  assert.equal(dry.et0Next7, 36.4, "7 days × 5.2 mm");
  assert.equal(dry.waterBalance7, Number((dry.rainNext7 - 36.4).toFixed(1)));
  assert.equal(dry.irrigation.reason, "deficit");
  for (let d = TODAY; d < TODAY + 7; d++) f.daily.precipitation_sum[d] = 6;
  assert.equal(farmFacts(f, "metric").irrigation.reason, "enough_rain");
  for (let d = TODAY; d < TODAY + 7; d++) f.daily.precipitation_sum[d] = 4;
  const light = farmFacts(f, "metric");
  assert.equal(light.irrigation.reason, "light_deficit");
  assert.deepEqual(light.irrigation.values, { deficit: 8.4 });
});

test("farm: livestock heat stress uses the temperature-humidity index bands", () => {
  const at = (t: number, rh: number) => {
    const f = rawForecast();
    f.hourly.temperature_2m = f.hourly.temperature_2m.map(() => t);
    f.hourly.relative_humidity_2m = f.hourly.relative_humidity_2m.map(() => rh);
    return farmFacts(f, "metric");
  };
  assert.equal(at(20, 30).livestock.reason, "normal");
  const a = at(30, 30);
  assert.equal(a.livestockThi, 75);
  assert.equal(a.livestock.reason, "alert");
  assert.equal(at(33, 50).livestock.reason, "danger");
  assert.equal(at(38, 60).livestock.reason, "emergency");
});
