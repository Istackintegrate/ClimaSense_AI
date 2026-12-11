import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import type { WeatherInput, WeatherReport } from "../../src/models/types";
import { handleRpc, TOOLS, type McpDeps } from "../../src/services/mcpService";
import { buildFacts } from "../../src/services/facts";
import { rawAir, rawForecast } from "../helpers/fixtures";
import { buildLocalAdvice } from "../../src/services/localAdvice";

const facts = buildFacts({ name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 }, rawForecast(), "metric");
const report: WeatherReport = { ...facts, summary: "s", summarySource: "rules", lang: "en", local: buildLocalAdvice(rawForecast(), rawAir({ dust: 305, us_aqi: 987 }), "metric"), source: "Open-Meteo" };

function deps(impl?: (i: WeatherInput) => Promise<WeatherReport>): McpDeps & { seen: { input: WeatherInput; useAI: boolean }[] } {
  const seen: { input: WeatherInput; useAI: boolean }[] = [];
  return {
    seen,
    getWeather: async (input, opts) => {
      seen.push({ input, useAI: opts.useAI });
      return impl ? impl(input) : report;
    },
  };
}

const call = (name: string, args?: unknown) => ({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name, arguments: args } });
type Res = { result?: any; error?: { code: number; message: string }; id: unknown };

test("initialize: echoes a supported protocol version and names the server", async () => {
  const r = (await handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, deps())) as Res;
  assert.equal(r.id, 1);
  assert.equal(r.result.protocolVersion, "2025-06-18");
  assert.equal(r.result.serverInfo.name, "climasense");
  assert.deepEqual(r.result.capabilities, { tools: { listChanged: false } });
});

test("initialize: an unknown version gets the default one", async () => {
  const r = (await handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "1999-01-01" } }, deps())) as Res;
  assert.equal(r.result.protocolVersion, "2025-03-26");
});

test("tools/list: both tools, read-only, with closed schemas", async () => {
  const r = (await handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" }, deps())) as Res;
  assert.deepEqual(r.result.tools.map((t: { name: string }) => t.name), ["get_current_weather", "get_forecast", "get_local_advice"]);
  for (const t of TOOLS) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.inputSchema.additionalProperties, false);
  }
});

test("tools/call: current weather returns text with the exact numbers plus structured data", async () => {
  const d = deps();
  const r = (await handleRpc(call("get_current_weather", { location: "Katsina" }), d)) as Res;
  const text: string = r.result.content[0].text;
  assert.ok(text.includes("31.4°C") && text.includes("feels like 29.8°C") && text.includes("18%"));
  assert.equal(r.result.structuredContent.now.temp, 31.4);
  assert.deepEqual(d.seen[0], { input: { q: "Katsina", units: "metric" }, useAI: false });
});

test("tools/call: forecast lists six hours and three days", async () => {
  const r = (await handleRpc(call("get_forecast"), deps())) as Res;
  const text: string = r.result.content[0].text;
  assert.match(text, /Next 6 hours:/);
  assert.match(text, /3-day outlook:/);
  assert.equal(text.split("\n").filter((l) => /^\d{1,2} (AM|PM)/.test(l)).length, 6);
  assert.match(text, /^4 PM  /m, "hours are on the 12-hour clock");
});

test("tools/call: local advice covers heat, dust, decisions and farming, with 12-hour times", async () => {
  const d = deps();
  const r = (await handleRpc(call("get_local_advice", { location: "Katsina", language: "en" }), d)) as Res;
  const text: string = r.result.content[0].text;
  for (const s of ["Heat:", "Air and dust: Heavy Harmattan dust", "index 987", "Cover your nose and mouth", "Dry clothes outside:", "Road travel:", "Solar panels:", "For farmers:", "Planting:", "Spraying crops:", "Drying harvest:"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
  assert.ok(text.includes("3:00 PM"));
  assert.ok(!/\b1[3-9]:\d\d\b|\b2[0-3]:\d\d\b/.test(text), "no 24-hour times");
  assert.deepEqual(d.seen[0]!.input, { q: "Katsina", units: "metric" });
  assert.deepEqual(r.result.structuredContent.local.air.haze, "heavy");
});

test("tools/call: Hausa is passed through to the service", async () => {
  const d = deps(async () => ({ ...report, lang: "ha" as const }));
  const r = (await handleRpc(call("get_local_advice", { location: "Kano", language: "ha" }), d)) as Res;
  assert.equal(d.seen[0]!.input.lang, "ha");
  assert.match(r.result.content[0].text, /Don manoma/);
});

test("tools/call: unknown tool is a JSON-RPC error", async () => {
  const r = (await handleRpc(call("delete_everything"), deps())) as Res;
  assert.equal(r.error!.code, -32602);
});

test("tools/call: invalid arguments come back as a tool error, and the service is not called", async () => {
  const d = deps();
  const r = (await handleRpc(call("get_current_weather", { latitude: 500, longitude: 1 }), d)) as Res;
  assert.equal(r.result.isError, true);
  assert.match(r.result.content[0].text, /between -90 and 90/);
  assert.equal(d.seen.length, 0);
});

test("tools/call: a known service error shows its message, an unknown one is hidden", async () => {
  const notFound = deps(async () => { throw new AppError(404, "not_found", 'Couldn\'t find a place called "X".'); });
  const a = (await handleRpc(call("get_current_weather", { location: "X" }), notFound)) as Res;
  assert.equal(a.result.isError, true);
  assert.match(a.result.content[0].text, /Couldn't find a place/);

  const boom = deps(async () => { throw new Error("secret stack detail"); });
  const b = (await handleRpc(call("get_current_weather"), boom)) as Res;
  assert.equal(b.result.isError, true);
  assert.ok(!b.result.content[0].text.includes("secret"));
});

test("notifications get no reply; unknown requests get method-not-found", async () => {
  assert.equal(await handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, deps()), null);
  const r = (await handleRpc({ jsonrpc: "2.0", id: 3, method: "nope" }, deps())) as Res;
  assert.equal(r.error!.code, -32601);
});

test("ping works and malformed messages are invalid requests", async () => {
  const p = (await handleRpc({ jsonrpc: "2.0", id: 4, method: "ping" }, deps())) as Res;
  assert.deepEqual(p.result, {});
  for (const bad of [null, 5, "x", [], { id: 1 }, { id: 1, method: 5 }]) {
    const r = (await handleRpc(bad, deps())) as Res;
    assert.equal(r.error!.code, -32600, JSON.stringify(bad));
  }
});

test("tools/call: local advice includes the health section with the stay-indoors line when needed", async () => {
  const raw = rawForecast({ apparent_temperature: 20 });
  for (let h = 26; h <= 30; h++) raw.hourly.apparent_temperature[7 * 24 + h] = 8;
  const local = buildLocalAdvice(raw, rawAir(), "metric", { lat: 12.99, lon: 7.6 });
  const d = deps(async () => ({ ...report, local }));
  const r = (await handleRpc(call("get_local_advice", { location: "Katsina" }), d)) as Res;
  const text: string = r.result.content[0].text;
  assert.match(text, /Health and weather:/);
  assert.match(text, /STAY INDOORS IF YOU CAN/);
  assert.match(text, /It will feel as cold as 8°C at 2:00 AM tomorrow/);
  assert.match(text, /People with sickle cell: Cold can trigger a crisis/);
});
