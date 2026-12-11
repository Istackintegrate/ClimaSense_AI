import type { AirFacts, HealthFacts, HealthGroup, HealthReason, HealthTip, HeatFacts, RawForecast, Units } from "../models/types";

/**
 * How the weather may affect health, written for people in the Sahel who feel the Harmattan cold.
 * Plain rules on the live readings, never a diagnosis. Thresholds are feels-like °C.
 */
export const COLD = { cool: 18, cold: 12, veryCold: 5, severe: -10 } as const;

const toC = (v: number, units: Units) => (units === "imperial" ? ((v - 32) * 5) / 9 : v);
const r1 = (n: number) => Math.round(n * 10) / 10;

function coldest(f: RawForecast, units: Units): HealthFacts["cold"] {
  let i0 = f.hourly.time.findIndex((t) => t.slice(0, 13) === f.current.time.slice(0, 13));
  if (i0 < 0) i0 = 0;
  let min = f.current.apparent_temperature;
  let at = f.current.time;
  for (let i = i0; i < Math.min(f.hourly.time.length, i0 + 24); i++) {
    const v = f.hourly.apparent_temperature[i]!;
    if (v < min) {
      min = v;
      at = f.hourly.time[i]!;
    }
  }
  const c = toC(min, units);
  const level: HealthFacts["cold"]["level"] =
    c < COLD.severe ? "severe" : c < COLD.veryCold ? "very_cold" : c < COLD.cold ? "cold" : c < COLD.cool ? "cool" : "none";
  return { level, minFeelsLike: r1(min), at: at.slice(11, 16), day: at.slice(0, 10) === f.current.time.slice(0, 10) ? "today" : "tomorrow" };
}

/** West African Sahel and savanna, where the dry Harmattan and rainy seasons apply. */
function inSahel(lat: number, lon: number): boolean {
  return lat >= 7 && lat <= 18 && lon >= -18 && lon <= 25;
}

function seasonalTips(month: number): HealthTip[] {
  if (month === 11 || month === 12 || month <= 2) return ["dry_skin", "nosebleed", "eyes_dust", "fever_neck"]; // Harmattan
  if (month <= 5) return ["water_often", "fever_neck"]; // hot dry season
  if (month <= 9) return ["mosquito_net", "clean_water"]; // rains
  return ["mosquito_net"];
}

export function healthFacts(f: RawForecast, units: Units, air: AirFacts | null, heat: HeatFacts, place: { lat: number; lon: number }): HealthFacts {
  const cold = coldest(f, units);
  const groups = new Map<HealthGroup, Set<HealthReason>>();
  const add = (reason: HealthReason, ...ids: HealthGroup[]) => {
    for (const id of ids) (groups.get(id) ?? groups.set(id, new Set()).get(id)!).add(reason);
  };
  const tips: HealthTip[] = [];
  const tip = (...t: HealthTip[]) => {
    for (const x of t) if (!tips.includes(x)) tips.push(x);
  };

  const coldRisk = cold.level === "cold" || cold.level === "very_cold" || cold.level === "severe";
  if (coldRisk) {
    add("cold", "ill", "elderly", "children", "sickle", "heart", "breathing");
    tip("warm_layers", "cover_head", "warm_drinks", "check_neighbours");
  } else if (cold.level === "cool") {
    add("cool", "ill", "elderly", "children", "sickle");
    tip("warm_layers", "warm_drinks");
  }

  const hot = heat.level !== "none";
  if (hot) {
    add("heat", "elderly", "children", "ill", "heart", "pregnant", "sickle");
    tip("water_often", "shade_midday", "light_clothes");
  }

  const badAir = !!air && (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy");
  if (badAir) {
    add("air", "breathing", "children", "elderly", "heart", "pregnant");
    tip("mask_dust", "close_windows", "inhaler_ready");
  }

  const humidity = f.current.relative_humidity_2m;
  if (humidity <= 25) tip("dry_skin", "nosebleed", "water_often");
  const rainSoon = Math.max(0, ...f.hourly.precipitation_probability.slice(0, 48).map((v) => v ?? 0));
  if (rainSoon >= 40 && toC(f.current.temperature_2m, units) >= 20) tip("mosquito_net");

  if (inSahel(place.lat, place.lon)) tip(...seasonalTips(Number(f.current.time.slice(5, 7))));
  tip("see_health_worker");

  const reasons: HealthFacts["stayIndoors"]["reasons"] = [];
  if (coldRisk) reasons.push("cold");
  if (heat.level === "danger" || heat.level === "extreme") reasons.push("heat");
  if (air && air.usAqi > 150) reasons.push("air");

  const order: HealthGroup[] = ["ill", "elderly", "children", "breathing", "sickle", "heart", "pregnant"];
  return {
    cold,
    stayIndoors: { needed: reasons.length > 0, reasons },
    groups: order.filter((g) => groups.has(g)).map((id) => ({ id, reasons: [...groups.get(id)!] })),
    tips,
  };
}
