import assert from "node:assert/strict";
import { test } from "node:test";
import { summarise, type RawDaily } from "../../src/services/climateService";
import { archiveDaily } from "../helpers/fixtures";

test("climate: a Sahel year has rainy, hot and needs-water months in the right places", () => {
  const r = summarise(archiveDaily(), 12.99, 7.6);
  assert.equal(r.months.length, 12);
  assert.equal(r.years, "2024-2025");
  const m = (n: number) => r.months[n - 1]!;
  assert.equal(m(7).rain, 140, "28 days x 5 mm, averaged per year");
  assert.ok(m(7).wet && m(7).mosquito && !m(7).needsWater, "July: wet, mosquito season, rain covers crops");
  assert.ok(m(4).heat && m(4).needsWater && !m(4).wet, "April: hot and dry");
  assert.ok(!m(1).frost && !m(1).cold, "Katsina's January is cool, not frosty");
});

test("climate: a cold northern place has frost, cold months and a short growing season", () => {
  const time: string[] = [], t: number[] = [], tn: number[] = [], tx: number[] = [], p: number[] = [], e: number[] = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) {
    time.push(`2025-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    const winter = m <= 3 || m >= 11;
    t.push(winter ? 3 : 14); tn.push(winter ? -3 : 8); tx.push(winter ? 7 : 19); p.push(3); e.push(winter ? 0.5 : 3);
  }
  const d: RawDaily = { time, temperature_2m_mean: t, temperature_2m_min: tn, temperature_2m_max: tx, precipitation_sum: p, et0_fao_evapotranspiration: e };
  const r = summarise(d, 53.27, -9.05);
  assert.ok(r.months[0]!.frost && r.months[0]!.cold && !r.months[0]!.growing, "January in Galway-like weather");
  assert.ok(r.months[6]!.growing && !r.months[6]!.heat && !r.months[6]!.mosquito, "July grows, no heat or mosquito season");
});

test("climate: missing months are an upstream error, not a made-up calendar", () => {
  const d = archiveDaily();
  const keep = d.time.map((x) => !x.includes("-02-"));
  const f = <T,>(a: T[]) => a.filter((_, i) => keep[i]);
  assert.throws(() => summarise({ time: f(d.time), temperature_2m_mean: f(d.temperature_2m_mean), temperature_2m_min: f(d.temperature_2m_min), temperature_2m_max: f(d.temperature_2m_max), precipitation_sum: f(d.precipitation_sum), et0_fao_evapotranspiration: f(d.et0_fao_evapotranspiration) }, 0, 0));
});
