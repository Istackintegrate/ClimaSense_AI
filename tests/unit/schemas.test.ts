import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import { parseToolArguments, parseWeatherQuery } from "../../src/schemas/weather";

const q = (s: string) => parseWeatherQuery(new URLSearchParams(s));
const bad = (fn: () => unknown, re?: RegExp) =>
  assert.throws(fn, (e: unknown) => e instanceof AppError && e.status === 400 && e.code === "validation_error" && (!re || re.test(e.message)));

test("query: a city name is accepted and units default to metric", () => {
  assert.deepEqual(q("q=Kano"), { q: "Kano", units: "metric" });
});

test("query: coordinates are parsed to numbers", () => {
  assert.deepEqual(q("lat=12.99&lon=7.6&units=imperial"), { lat: 12.99, lon: 7.6, units: "imperial" });
});

test("query: no place at all is fine (the service uses the default)", () => {
  assert.deepEqual(q(""), { units: "metric" });
  assert.deepEqual(q("q=%20%20"), { units: "metric" });
});

test("query: unknown and repeated parameters are rejected", () => {
  bad(() => q("q=Kano&admin=1"), /Unknown parameter/);
  bad(() => q("q=a&q=b"), /more than once/);
});

test("query: tracking extras from shared links are ignored, other unknowns still rejected", () => {
  assert.deepEqual(q("q=Kano&utm_source=whatsapp&utm_medium=social&fbclid=x&gclid=y&_vercel_share=z&ref=home"), { q: "Kano", units: "metric" });
  bad(() => q("q=Kano&utm_source=a&admin=1"), /Unknown parameter: admin/);
  bad(() => q("q=Kano&utmsource=a"), /Unknown parameter/);
});

test("query: too long, control characters and wrong types are rejected", () => {
  bad(() => q(`q=${"a".repeat(101)}`), /at most 100/);
  bad(() => q("q=Ka%00no"), /not allowed/);
  bad(() => q("lat=abc&lon=1"), /number/);
  bad(() => q("lat=1e2&lon=1"), /number/);
});

test("query: coordinates must be in range and come as a pair", () => {
  bad(() => q("lat=91&lon=0"), /between -90 and 90/);
  bad(() => q("lat=0&lon=181"), /between -180 and 180/);
  bad(() => q("lat=5"), /both/);
  bad(() => q("lon=5"), /both/);
});

test("query: a place and coordinates together are ambiguous and rejected", () => {
  bad(() => q("q=Kano&lat=1&lon=2"), /not both/);
});

test("query: units must be known", () => {
  bad(() => q("units=kelvin"), /one of/);
});

test("tool arguments: same rules with the tool's field names", () => {
  assert.deepEqual(parseToolArguments({ location: "Kano", units: "imperial" }), { q: "Kano", units: "imperial" });
  assert.deepEqual(parseToolArguments({ latitude: 12, longitude: 7 }), { lat: 12, lon: 7, units: "metric" });
  assert.deepEqual(parseToolArguments(undefined), { units: "metric" });
});

test("tool arguments: unknown fields, wrong shapes and bad values are rejected", () => {
  bad(() => parseToolArguments({ location: "Kano", extra: 1 }), /Unknown field/);
  bad(() => parseToolArguments([]), /object/);
  bad(() => parseToolArguments("Kano"), /object/);
  bad(() => parseToolArguments({ location: 5 }), /text/);
  bad(() => parseToolArguments({ latitude: 200, longitude: 1 }), /between/);
  bad(() => parseToolArguments({ location: "x".repeat(101) }), /at most/);
});

test("language: en is the default, ha and fr are accepted, anything else is rejected", () => {
  assert.deepEqual(q("q=Kano&lang=ha"), { q: "Kano", units: "metric", lang: "ha" });
  assert.deepEqual(q("q=Kano&lang=en"), { q: "Kano", units: "metric" });
  assert.deepEqual(q("q=Kano&lang=fr"), { q: "Kano", units: "metric", lang: "fr" });
  bad(() => q("lang=yo"), /one of: en, ha, fr/);
  assert.equal(parseToolArguments({ language: "ha" }).lang, "ha");
  bad(() => parseToolArguments({ language: "yo" }), /one of/);
});
