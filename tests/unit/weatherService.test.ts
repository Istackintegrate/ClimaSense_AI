import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import { ReportCache } from "../../src/repositories/reportCache";
import { createReportService } from "../../src/services/reportService";
import { createWeatherService } from "../../src/services/weatherService";
import { fakeFetch, rawAir, rawForecast, testConfig, type FakeFetch } from "../helpers/fixtures";

const quiet = { info() {}, warn() {}, error() {} };

function svc(ff: FakeFetch) {
  const cfg = testConfig({});
  const http = { fetch: ff.fetch, timeoutMs: 1000 };
  const report = createReportService({ cfg, http, cache: new ReportCache(1000, 10), log: quiet });
  return createWeatherService({ http, report });
}

test("weather: a city name is geocoded, then forecast and report are built", async () => {
  const ff = fakeFetch();
  const r = await svc(ff).getWeather({ q: "Katsina", units: "metric" });
  assert.equal(r.place, "Katsina, Katsina, Nigeria");
  assert.equal(r.now.temp, 31.4);
  assert.equal(r.summarySource, "rules");
  assert.equal(r.source, "Open-Meteo");
  assert.match(ff.calls[0]!.url, /geocoding-api\.open-meteo\.com.*name=Katsina/);
  assert.match(ff.calls[1]!.url, /api\.open-meteo\.com.*latitude=12\.99.*temperature_unit=celsius/);
});

test("weather: no place given uses Katsina", async () => {
  const ff = fakeFetch();
  await svc(ff).getWeather({ units: "metric" });
  assert.match(ff.calls[0]!.url, /name=Katsina/);
});

test("weather: coordinates skip the geocoder and imperial units reach the provider", async () => {
  const ff = fakeFetch();
  const r = await svc(ff).getWeather({ lat: 6.52, lon: 3.38, units: "imperial" });
  assert.equal(r.place, "6.52, 3.38");
  assert.equal(ff.calls.filter((c) => c.url.includes("geocoding")).length, 0);
  assert.match(ff.calls[0]!.url, /temperature_unit=fahrenheit.*|wind_speed_unit=mph/);
  assert.equal(r.units.temp, "°F");
});

test("weather: a place that does not exist is a 404", async () => {
  const ff = fakeFetch({ geocode: {} });
  await assert.rejects(svc(ff).getWeather({ q: "Nowhereville", units: "metric" }), (e: unknown) => e instanceof AppError && e.status === 404 && /Nowhereville/.test(e.message));
});

test("weather: the user's text is URL-encoded, never placed into the host or path", async () => {
  const ff = fakeFetch();
  await svc(ff).getWeather({ q: "a&b=c/../x", units: "metric" });
  const u = new URL(ff.calls[0]!.url);
  assert.equal(u.hostname, "geocoding-api.open-meteo.com");
  assert.equal(u.searchParams.get("name"), "a&b=c/../x");
});

test("weather: provider failures become a clean 502", async () => {
  for (const fail of ["geocode", "forecast", "all"] as const) {
    await assert.rejects(svc(fakeFetch({ fail })).getWeather({ q: "Katsina", units: "metric" }), (e: unknown) => e instanceof AppError && e.status === 502 && e.code === "upstream_unavailable", fail);
  }
});

test("weather: a malformed provider answer is a 502, not a crash", async () => {
  const bogus = { ...rawForecast(), daily: undefined } as unknown as ReturnType<typeof rawForecast>;
  await assert.rejects(svc(fakeFetch({ forecast: bogus })).getWeather({ q: "Katsina", units: "metric" }), (e: unknown) => e instanceof AppError && e.status === 502);
});

test("weather: local advice is included, and an air-quality outage does not break the page", async () => {
  const ok = await svc(fakeFetch({ air: rawAir({ dust: 305, us_aqi: 987 }) })).getWeather({ q: "Katsina", units: "metric" });
  assert.equal(ok.local.air!.haze, "heavy");
  assert.equal(ok.local.cards.length, 4);
  assert.equal(ok.lang, "en");
  const down = await svc(fakeFetch({ air: "fail" })).getWeather({ q: "Katsina", units: "metric" });
  assert.equal(down.local.air, null);
  assert.equal(down.now.temp, 31.4);
});

test("weather: the forecast asks for a week back and a week ahead, the air query uses a fixed host", async () => {
  const ff = fakeFetch();
  await svc(ff).getWeather({ q: "Katsina", units: "metric", lang: "ha" });
  const fc = new URL(ff.calls.find((c) => c.url.includes("api.open-meteo.com/v1/forecast"))!.url);
  assert.equal(fc.searchParams.get("past_days"), "7");
  assert.equal(fc.searchParams.get("forecast_days"), "7");
  assert.ok(ff.calls.some((c) => new URL(c.url).hostname === "air-quality-api.open-meteo.com"));
});
