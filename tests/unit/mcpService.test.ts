import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import type { WeatherInput } from "../../src/models/types";
import { handleRpc, TOOLS, type McpDeps } from "../../src/services/mcpService";
import { buildFacts } from "../../src/services/facts";
import { rawForecast } from "../helpers/fixtures";

const facts = buildFacts({ name: "Katsina", region: "Katsina", country: "Nigeria", lat: 12.99, lon: 7.6 }, rawForecast(), "metric");
const report = { ...facts, summary: "s", summarySource: "rules" as const, source: "Open-Meteo" as const };

function deps(impl?: (i: WeatherInput) => Promise<typeof report>): McpDeps & { seen: { input: WeatherInput; useAI: boolean }[] } {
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
  assert.deepEqual(r.result.tools.map((t: { name: string }) => t.name), ["get_current_weather", "get_forecast"]);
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
  assert.equal(text.split("\n").filter((l) => /^\d\d:00/.test(l)).length, 6);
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
