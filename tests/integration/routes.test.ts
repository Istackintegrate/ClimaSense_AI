import assert from "node:assert/strict";
import { test } from "node:test";
import * as health from "../../app/api/health/route";
import * as mcp from "../../app/api/mcp/route";
import * as weather from "../../app/api/weather/route";
import { get, post } from "../helpers/fixtures";

// These load the real route files (and the real container) but only use requests that need no network.

test("route /api/health: ok with no configuration details", async () => {
  const r = health.GET(get("/api/health"));
  assert.equal(r.status, 200);
  const j = (await r.json()) as Record<string, unknown>;
  assert.equal(j.status, "ok");
  assert.deepEqual(Object.keys(j).sort(), ["service", "status", "time"]);
});

test("route /api/weather: validation runs before anything else", async () => {
  const r = await weather.GET(get("/api/weather?lat=999&lon=1"));
  assert.equal(r.status, 400);
});

test("route /api/mcp: POST initialize works, GET is 405", async () => {
  const ok = await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 1, method: "initialize", params: {} }));
  assert.equal(ok.status, 200);
  const no = await mcp.GET(get("/api/mcp"));
  assert.equal(no.status, 405);
  assert.equal(no.headers.get("allow"), "POST");
});
