import assert from "node:assert/strict";
import { test } from "node:test";
import { handleMcp, MAX_BATCH } from "../../src/handlers/mcp";
import { containerWith, fakeFetch, get, post } from "../helpers/fixtures";

const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } };
const j = async (r: Response) => (await r.json()) as any;

test("POST /api/mcp: initialize succeeds", async () => {
  const r = await handleMcp(post("/api/mcp", init), containerWith({}, fakeFetch()));
  assert.equal(r.status, 200);
  assert.ok(r.headers.get("x-request-id"));
  assert.equal((await j(r)).result.serverInfo.name, "climasense");
});

test("POST /api/mcp: no CORS headers are ever sent", async () => {
  const r = await handleMcp(post("/api/mcp", init, { origin: "https://evil.example" }), containerWith({}, fakeFetch()));
  assert.equal(r.headers.get("access-control-allow-origin"), null);
});

test("/api/mcp: other methods get 405 with Allow: POST", async () => {
  const c = containerWith({}, fakeFetch());
  const r = await handleMcp(get("/api/mcp"), c);
  assert.equal(r.status, 405);
  assert.equal(r.headers.get("allow"), "POST");
  assert.equal((await j(r)).error.code, -32000);
  assert.equal((await handleMcp(new Request("http://localhost/api/mcp", { method: "DELETE" }), c)).status, 405);
});

test("POST /api/mcp: a notification is accepted with 202 and no body", async () => {
  const r = await handleMcp(post("/api/mcp", { jsonrpc: "2.0", method: "notifications/initialized" }), containerWith({}, fakeFetch()));
  assert.equal(r.status, 202);
  assert.equal(await r.text(), "");
});

test("POST /api/mcp: bad JSON is a 400 parse error", async () => {
  const c = containerWith({}, fakeFetch());
  for (const raw of ["{not json", "", "null", "5"]) {
    const r = await handleMcp(post("/api/mcp", raw), c);
    assert.equal(r.status, 400, raw);
    assert.equal((await j(r)).error.code, -32700);
  }
});

test("POST /api/mcp: batches work up to the cap, an empty or oversized batch is refused", async () => {
  const c = containerWith({}, fakeFetch());
  const ping = (id: number) => ({ jsonrpc: "2.0", id, method: "ping" });
  const ok = await handleMcp(post("/api/mcp", [ping(1), ping(2)]), c);
  assert.equal(ok.status, 200);
  assert.equal((await j(ok)).length, 2);
  const many = await handleMcp(post("/api/mcp", Array.from({ length: MAX_BATCH + 1 }, (_, i) => ping(i))), c);
  assert.equal(many.status, 400);
  assert.equal((await handleMcp(post("/api/mcp", []), c)).status, 400);
});

test("POST /api/mcp: a body over the size cap is 413", async () => {
  const c = containerWith({}, fakeFetch());
  const big = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping", params: { pad: "x".repeat(21_000) } });
  assert.equal((await handleMcp(post("/api/mcp", big), c)).status, 413);
});

test("POST /api/mcp: with MCP_TOKEN set, a missing or wrong token is 401 and the right one works", async () => {
  const c = containerWith({ MCP_TOKEN: "s3cret-token" }, fakeFetch());
  assert.equal((await handleMcp(post("/api/mcp", init), c)).status, 401);
  assert.equal((await handleMcp(post("/api/mcp", init, { authorization: "Bearer nope" }), c)).status, 401);
  assert.equal((await handleMcp(post("/api/mcp", init, { authorization: "Bearer s3cret-token" }), c)).status, 200);
});

test("POST /api/mcp: without MCP_TOKEN no credentials are needed", async () => {
  assert.equal((await handleMcp(post("/api/mcp", init), containerWith({}, fakeFetch()))).status, 200);
});

test("POST /api/mcp: the 121st request in a minute is limited", async () => {
  const c = containerWith({}, fakeFetch());
  const h = { "x-forwarded-for": "10.9.9.9" };
  for (let i = 0; i < 120; i++) assert.equal((await handleMcp(post("/api/mcp", { jsonrpc: "2.0", id: i, method: "ping" }, h), c)).status, 200);
  const r = await handleMcp(post("/api/mcp", init, h), c);
  assert.equal(r.status, 429);
  assert.ok(r.headers.get("retry-after"));
});

test("POST /api/mcp: a tool call returns live numbers end to end", async () => {
  const ff = fakeFetch();
  const r = await handleMcp(post("/api/mcp", { jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_current_weather", arguments: { location: "Katsina" } } }), containerWith({}, ff));
  const body = await j(r);
  assert.equal(r.status, 200);
  assert.match(body.result.content[0].text, /Temperature: 31\.4°C/);
  assert.equal(ff.calls.some((c) => c.url.includes("anthropic")), false, "tools never spend AI credit");
});

test("POST /api/mcp: a tool call with bad arguments is a tool error, not a crash", async () => {
  const r = await handleMcp(post("/api/mcp", { jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_forecast", arguments: { units: "kelvin" } } }), containerWith({}, fakeFetch()));
  const body = await j(r);
  assert.equal(r.status, 200);
  assert.equal(body.result.isError, true);
});
