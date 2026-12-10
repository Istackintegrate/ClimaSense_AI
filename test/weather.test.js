const assert = require("assert");
const handler = require("../api/weather.js");

const geo = { results: [{ name: "Katsina", admin1: "Katsina", country: "Nigeria", latitude: 12.99, longitude: 7.6 }] };
const hours = Array.from({ length: 72 }, (_, i) => `2026-12-${String(10 + Math.floor(i / 24)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00`);
const fc = {
  timezone: "Africa/Lagos",
  current: { time: "2026-12-10T19:45", temperature_2m: 24.1, relative_humidity_2m: 18, apparent_temperature: 22.5, is_day: 0, precipitation: 0, weather_code: 1, cloud_cover: 10, pressure_msl: 1012, wind_speed_10m: 14, wind_direction_10m: 45, wind_gusts_10m: 25 },
  hourly: { time: hours, temperature_2m: hours.map(() => 23), precipitation_probability: hours.map(() => 0), weather_code: hours.map(() => 0) },
  daily: { time: ["2026-12-10", "2026-12-11", "2026-12-12"], weather_code: [1, 0, 0], temperature_2m_max: [32, 33, 33], temperature_2m_min: [16, 15, 16], precipitation_sum: [0, 0, 0], precipitation_probability_max: [0, 0, 0], sunrise: ["2026-12-10T06:55", "2026-12-11T06:55", "2026-12-12T06:56"], sunset: ["2026-12-10T18:03", "2026-12-11T18:03", "2026-12-12T18:04"], uv_index_max: [8, 8, 8] },
};

global.fetch = async (url) => ({ ok: true, json: async () => (String(url).includes("geocoding") ? geo : fc) });
delete process.env.ANTHROPIC_API_KEY;

(async () => {
  let status, body;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(b) { body = b; } };
  await handler({ method: "GET", headers: {}, url: "/api/weather?q=Katsina" }, res);
  assert.strictEqual(status, 200);
  assert.strictEqual(body.now.temp, 24.1);
  assert.strictEqual(body.now.conditions, "Mainly clear");
  assert.strictEqual(body.now.windFrom, "NE");
  assert.strictEqual(body.next6.length, 6);
  assert.strictEqual(body.next6[0].time, "20:00");
  assert.strictEqual(body.summarySource, "rules");
  assert.ok(body.summary.includes("24.1°C"));
  await handler({ method: "GET", headers: {}, url: "/api/weather?lat=999&lon=1" }, res);
  assert.strictEqual(status, 400);
  console.log("All tests passed");
})();

// Rate limiting: the 61st request in a minute from one IP is refused.
(async () => {
  await new Promise((r) => setTimeout(r, 50));
  require("../lib/guard")._reset();
  let status;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json() { return this; } };
  for (let i = 0; i < 61; i++) await handler({ method: "GET", headers: { "x-real-ip": "1.2.3.4" }, url: "/api/weather?q=Katsina" }, res);
  assert.strictEqual(status, 429);
  const r2 = { setHeader() {}, status(s) { status = s; return this; }, json() { return this; } };
  await handler({ method: "POST", headers: {}, url: "/api/weather" }, r2);
  assert.strictEqual(status, 405);
  console.log("Guard tests passed");
})();
