import assert from "node:assert/strict";
import { test } from "node:test";
import { handleWeather } from "../../src/handlers/weather";
import { containerWith, fakeFetch, get } from "../helpers/fixtures";

const body = async (r: Response) => (await r.json()) as any;

test("GET /api/weather: valid request returns the report with safe headers", async () => {
  const c = containerWith({}, fakeFetch());
  const r = await handleWeather(get("/api/weather?q=Katsina"), c);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control")!, /s-maxage=300/);
  assert.ok(r.headers.get("x-request-id"));
  assert.equal(r.headers.get("x-ratelimit-limit"), "60");
  const j = await body(r);
  assert.equal(j.place, "Katsina, Katsina, Nigeria");
  assert.equal(j.now.temp, 31.4);
  assert.equal(j.summarySource, "rules");
  assert.ok(j.summary.includes("31.4°C"));
});

test("GET /api/weather: no parameters falls back to the default place", async () => {
  const r = await handleWeather(get("/api/weather"), containerWith({}, fakeFetch()));
  assert.equal(r.status, 200);
});

test("GET /api/weather: validation failures are 400 with the standard error shape", async () => {
  const c = containerWith({}, fakeFetch());
  for (const path of ["/api/weather?lat=95&lon=1", "/api/weather?q=a&q=b", "/api/weather?hack=1", `/api/weather?q=${"x".repeat(101)}`, "/api/weather?units=kelvin", "/api/weather?lat=1"]) {
    const r = await handleWeather(get(path), c);
    assert.equal(r.status, 400, path);
    const j = await body(r);
    assert.equal(j.error.code, "validation_error");
    assert.equal(typeof j.error.message, "string");
    assert.deepEqual(Object.keys(j), ["error"]);
  }
});

test("GET /api/weather: an unknown place is 404", async () => {
  const r = await handleWeather(get("/api/weather?q=Nowhereville"), containerWith({}, fakeFetch({ geocode: {} })));
  assert.equal(r.status, 404);
  assert.equal((await body(r)).error.code, "not_found");
});

test("GET /api/weather: provider outage is 502 and leaks no internals", async () => {
  const r = await handleWeather(get("/api/weather?q=Katsina"), containerWith({}, fakeFetch({ fail: "all" })));
  assert.equal(r.status, 502);
  const text = JSON.stringify(await body(r));
  assert.ok(!/network down|TypeError|stack/i.test(text));
});

test("GET /api/weather: an unexpected crash is a generic 500", async () => {
  const c = containerWith({}, fakeFetch());
  c.weather.getWeather = async () => { throw new Error("db password is hunter2"); };
  const r = await handleWeather(get("/api/weather?q=Katsina"), c);
  assert.equal(r.status, 500);
  const j = await body(r);
  assert.equal(j.error.code, "internal_error");
  assert.ok(!JSON.stringify(j).includes("hunter2"));
});

test("GET /api/weather: the 61st request in a minute is limited, other callers are not", async () => {
  const c = containerWith({}, fakeFetch());
  const ip = { "x-forwarded-for": "10.0.0.1" };
  for (let i = 0; i < 60; i++) assert.equal((await handleWeather(get("/api/weather", ip), c)).status, 200);
  const limited = await handleWeather(get("/api/weather", ip), c);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) >= 1);
  assert.equal((await body(limited)).error.code, "rate_limited");
  assert.equal((await handleWeather(get("/api/weather", { "x-forwarded-for": "10.0.0.2" }), c)).status, 200);
});

test("GET /api/weather: the limit can be tuned from the environment", async () => {
  const c = containerWith({ WEATHER_RATE_LIMIT: "2" }, fakeFetch());
  assert.equal((await handleWeather(get("/api/weather"), c)).status, 200);
  assert.equal((await handleWeather(get("/api/weather"), c)).status, 200);
  assert.equal((await handleWeather(get("/api/weather"), c)).status, 429);
});

test("GET /api/weather: an AI report with a made-up number never reaches the caller", async () => {
  const ff = fakeFetch({ anthropic: () => new Response(JSON.stringify({ content: [{ type: "text", text: "It is a scorching 45°C in Katsina right now with 18% humidity and wind from the NE." }] })) });
  const r = await handleWeather(get("/api/weather?q=Katsina"), containerWith({ ANTHROPIC_API_KEY: "k" }, ff));
  const j = await body(r);
  assert.equal(j.summarySource, "rules");
  assert.ok(!j.summary.includes("45"));
});
