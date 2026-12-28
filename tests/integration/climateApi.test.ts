import assert from "node:assert/strict";
import { test } from "node:test";
import { handleClimate } from "../../src/handlers/climate";
import { containerWith, fakeFetch, get } from "../helpers/fixtures";

test("climate API: returns twelve months and caches each place", async () => {
  const f = fakeFetch();
  const c = containerWith({}, f);
  const r = await handleClimate(get("/api/climate?lat=12.99&lon=7.6&fbclid=abc&utm_source=wa"), c);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control") ?? "", /s-maxage/);
  assert.equal(((await r.json()) as { months: unknown[] }).months.length, 12);
  await handleClimate(get("/api/climate?lat=12.98&lon=7.61"), c);
  assert.equal(f.calls.filter((x) => x.url.includes("archive-api")).length, 1, "nearby point reuses the cached year");
});

test("climate API: validates input with the standard error shape", async () => {
  const c = containerWith({}, fakeFetch());
  for (const q of ["", "?lat=100&lon=0", "?lat=1", "?lat=1&lon=1&x=2"]) {
    const r = await handleClimate(get(`/api/climate${q}`), c);
    assert.equal(r.status, 400, q);
    assert.equal(((await r.json()) as { error: { code: string } }).error.code, "validation_error");
  }
});

test("climate API: an archive outage is a 502, not a crash", async () => {
  const r = await handleClimate(get("/api/climate?lat=1&lon=1"), containerWith({}, fakeFetch({ fail: "all" })));
  assert.equal(r.status, 502);
});
