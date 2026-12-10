const assert = require("assert");
const handler = require("../api/mcp.js");

const geo = { results: [{ name: "Katsina", admin1: "Katsina", country: "Nigeria", latitude: 12.99, longitude: 7.6 }] };
const hours = Array.from({ length: 72 }, (_, i) => `2026-12-${String(10 + Math.floor(i / 24)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00`);
const fc = {
  timezone: "Africa/Lagos",
  current: { time: "2026-12-10T19:45", temperature_2m: 24.1, relative_humidity_2m: 18, apparent_temperature: 22.5, is_day: 0, precipitation: 0, weather_code: 1, cloud_cover: 10, pressure_msl: 1012, wind_speed_10m: 14, wind_direction_10m: 45, wind_gusts_10m: 25 },
  hourly: { time: hours, temperature_2m: hours.map(() => 23), precipitation_probability: hours.map(() => 0), weather_code: hours.map(() => 0) },
  daily: { time: ["2026-12-10", "2026-12-11", "2026-12-12"], weather_code: [1, 0, 0], temperature_2m_max: [32, 33, 33], temperature_2m_min: [16, 15, 16], precipitation_sum: [0, 0, 0], precipitation_probability_max: [0, 0, 0], sunrise: ["2026-12-10T06:55", "2026-12-11T06:55", "2026-12-12T06:56"], sunset: ["2026-12-10T18:03", "2026-12-11T18:03", "2026-12-12T18:04"], uv_index_max: [8, 8, 8] },
};
global.fetch = async (url) => ({ ok: true, json: async () => (String(url).includes("geocoding") ? geo : fc) });
delete process.env.MCP_TOKEN;

async function rpc(body, method = "POST") {
  let status, out;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(b) { out = b; return this; }, end() { return this; } };
  await handler({ method, headers: {}, body }, res);
  return { status, out };
}

(async () => {
  let r = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.strictEqual(r.out.result.serverInfo.name, "climasense");
  assert.strictEqual(r.out.result.protocolVersion, "2025-06-18");

  r = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.strictEqual(r.status, 202);

  r = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepStrictEqual(r.out.result.tools.map((t) => t.name), ["get_current_weather", "get_forecast"]);

  r = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_current_weather", arguments: { location: "Katsina" } } });
  assert.ok(r.out.result.content[0].text.includes("Temperature: 24.1°C"));
  assert.strictEqual(r.out.result.structuredContent.now.windFrom, "NE");

  r = await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_forecast", arguments: { latitude: 12.99, longitude: 7.6, units: "imperial" } } });
  assert.ok(r.out.result.content[0].text.includes("Next 6 hours"));

  r = await rpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "get_current_weather", arguments: { latitude: 999, longitude: 1 } } });
  assert.strictEqual(r.out.result.isError, true);

  r = await rpc({ jsonrpc: "2.0", id: 6, method: "nope" });
  assert.strictEqual(r.out.error.code, -32601);

  r = await rpc(null, "GET");
  assert.strictEqual(r.status, 405);

  process.env.MCP_TOKEN = "secret";
  r = await rpc({ jsonrpc: "2.0", id: 7, method: "ping" });
  assert.strictEqual(r.status, 401);

  console.log("MCP tests passed");
})();
