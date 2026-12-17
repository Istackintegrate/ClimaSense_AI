import { healthFacts } from "./healthAdvice";
import type { AirFacts, Card, FarmFacts, HeatFacts, LocalAdvice, RawAir, RawForecast, Units } from "../models/types";

/**
 * Practical advice for daily life in the Sahel: heat, Harmattan dust, everyday decisions and farming.
 * Everything here is a plain rule on the live readings (thresholds below), so it is predictable,
 * testable and never invents a value. Decisions are made in metric; values keep the caller's units.
 */

export const HEAT = { caution: 32, danger: 41, extreme: 54 } as const; // feels-like, °C
export const DUST = { light: 50, heavy: 150, veryHeavy: 400 } as const; // µg/m³
const STORM_CODES = new Set([95, 96, 99]);

interface Conv {
  c(v: number): number; // to °C
  kmh(v: number): number; // to km/h
  mm(v: number): number; // to mm
}

function conv(units: Units): Conv {
  const imp = units === "imperial";
  return {
    c: (v) => (imp ? ((v - 32) * 5) / 9 : v),
    kmh: (v) => (imp ? v * 1.609344 : v),
    mm: (v) => (imp ? v * 25.4 : v),
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const hhmm = (iso: string) => iso.slice(11, 16);

export function airFacts(raw: RawAir | null): AirFacts | null {
  if (!raw) return null;
  const { us_aqi: usAqi, pm10, pm2_5: pm25, dust } = raw.current;
  const level: AirFacts["level"] =
    usAqi <= 50 ? "good" : usAqi <= 100 ? "moderate" : usAqi <= 150 ? "sensitive" : usAqi <= 200 ? "unhealthy" : usAqi <= 300 ? "very_unhealthy" : "hazardous";
  const haze: AirFacts["haze"] = dust < DUST.light ? "clear" : dust < DUST.heavy ? "light" : dust < DUST.veryHeavy ? "heavy" : "very_heavy";
  return { usAqi: Math.round(usAqi), pm10: r1(pm10), pm25: r1(pm25), dust: Math.round(dust), level, haze };
}

/** Index of the current hour in the hourly arrays (the provider's times are local to the place). */
function nowIndex(f: RawForecast): number {
  const i = f.hourly.time.findIndex((t) => t.slice(0, 13) === f.current.time.slice(0, 13));
  return i < 0 ? 0 : i;
}

function window(f: RawForecast, from: number, hours: number): number[] {
  const out: number[] = [];
  for (let i = from; i < Math.min(f.hourly.time.length, from + hours); i++) out.push(i);
  return out;
}

function isDaylight(f: RawForecast, i: number): boolean {
  const t = f.hourly.time[i]!;
  const d = f.daily.time.indexOf(t.slice(0, 10));
  if (d < 0) return false;
  return t >= f.daily.sunrise[d]! && t <= f.daily.sunset[d]!;
}

export function heatFacts(f: RawForecast, units: Units): HeatFacts {
  const k = conv(units);
  const i0 = nowIndex(f);
  const today = f.current.time.slice(0, 10);
  const t0 = f.daily.time.indexOf(today);
  const tomorrow = t0 >= 0 ? f.daily.time[t0 + 1] : undefined;
  // From now to the end of tomorrow, daylight hours only.
  const span = window(f, i0, 48).filter((i) => {
    const d = f.hourly.time[i]!.slice(0, 10);
    return (d === today || d === tomorrow) && isDaylight(f, i);
  });
  const todayLeft = span.filter((i) => f.hourly.time[i]!.startsWith(today));
  const day: HeatFacts["day"] = todayLeft.length ? "today" : "tomorrow";
  const pool = day === "today" ? todayLeft : span.filter((i) => tomorrow && f.hourly.time[i]!.startsWith(tomorrow));
  const values = pool.map((i) => f.hourly.apparent_temperature[i]!);
  const maxFeels = Math.max(...(day === "today" ? [f.current.apparent_temperature] : []), ...values, -Infinity);
  const m = Number.isFinite(maxFeels) ? k.c(maxFeels) : -Infinity;
  const level: HeatFacts["level"] = m >= HEAT.extreme ? "extreme" : m >= HEAT.danger ? "danger" : m >= HEAT.caution ? "caution" : "none";

  const saferWindows: HeatFacts["saferWindows"] = [];
  if (level !== "none") {
    let run: number[] = [];
    const flush = () => {
      if (run.length) {
        const first = f.hourly.time[run[0]!]!;
        saferWindows.push({ from: hhmm(first), to: hhmm(f.hourly.time[run[run.length - 1]!]!), day: first.startsWith(today) ? "today" : "tomorrow" });
      }
      run = [];
    };
    for (const i of span) {
      const cool = k.c(f.hourly.apparent_temperature[i]!) < HEAT.caution;
      if (cool && (run.length === 0 || i === run[run.length - 1]! + 1)) run.push(i);
      else {
        flush();
        if (cool) run.push(i);
      }
    }
    flush();
  }
  return { maxFeelsLike: Number.isFinite(maxFeels) ? r1(maxFeels) : r1(f.current.apparent_temperature), day, level, saferWindows: saferWindows.slice(0, 3) };
}

function firstHour(f: RawForecast, idx: number[], test: (i: number) => boolean): string | null {
  const i = idx.find(test);
  return i === undefined ? null : hhmm(f.hourly.time[i]!);
}

const card = (id: Card["id"], level: Card["level"], reason: string, values: Card["values"] = {}): Card => ({ id, level, reason, values });

export function laundryCard(f: RawForecast, air: AirFacts | null): Card {
  const next6 = window(f, nowIndex(f) + 1, 6);
  const rainSoon = firstHour(f, next6, (i) => (f.hourly.precipitation_probability[i] ?? 0) >= 50 || f.hourly.precipitation[i]! > 0);
  if (f.current.precipitation > 0) return card("laundry", "bad", "raining");
  if (rainSoon) return card("laundry", "bad", "rain_coming", { at: rainSoon });
  const t0 = f.daily.time.indexOf(f.current.time.slice(0, 10));
  const sunset = t0 >= 0 ? f.daily.sunset[t0]! : null;
  if (!f.current.is_day || (sunset && f.current.time >= sunset)) return card("laundry", "caution", "after_dark");
  if (air && (air.haze === "heavy" || air.haze === "very_heavy")) return card("laundry", "caution", "dusty", { dust: air.dust });
  if (f.current.relative_humidity_2m >= 75) return card("laundry", "caution", "humid", { humidity: f.current.relative_humidity_2m });
  const showers = firstHour(f, next6, (i) => (f.hourly.precipitation_probability[i] ?? 0) >= 30);
  return card("laundry", "good", "dry_until", { until: showers ?? (sunset ? hhmm(sunset) : "") });
}

export function solarCard(f: RawForecast, air: AirFacts | null): Card {
  const t0 = Math.max(0, f.daily.time.indexOf(f.current.time.slice(0, 10)));
  const energy = r1(f.daily.shortwave_radiation_sum[t0] ?? 0);
  const sun = r1((f.daily.sunshine_duration[t0] ?? 0) / 3600);
  const values = { energy, sun };
  if (energy < 12) return card("solar", "bad", "weak", values);
  if (energy < 20) return card("solar", "caution", "fair", values);
  if (air && (air.haze === "heavy" || air.haze === "very_heavy")) return card("solar", "caution", "dust_dims", values);
  return card("solar", "good", "strong", values);
}

export function travelCard(f: RawForecast, air: AirFacts | null, units: Units): Card {
  const k = conv(units);
  const next6 = window(f, nowIndex(f), 6);
  if (next6.some((i) => STORM_CODES.has(f.hourly.weather_code[i]!))) return card("travel", "bad", "storm");
  const minVis = Math.min(...next6.map((i) => f.hourly.visibility[i] ?? 99999));
  if (minVis < 1000) return card("travel", "bad", "low_visibility", { km: r1(minVis / 1000) });
  if (air && (air.haze === "heavy" || air.haze === "very_heavy")) return card("travel", "caution", "haze", { dust: air.dust });
  if (minVis < 5000) return card("travel", "caution", "haze_visibility", { km: r1(minVis / 1000) });
  if (next6.some((i) => k.mm(f.hourly.precipitation[i]!) >= 5)) return card("travel", "caution", "heavy_rain");
  const gust = Math.max(...next6.map((i) => f.hourly.wind_gusts_10m[i]!));
  if (k.kmh(gust) >= 60) return card("travel", "caution", "wind", { gust: r1(gust) });
  return card("travel", "good", "clear");
}

export function outdoorCard(heat: HeatFacts, air: AirFacts | null): Card {
  const w = heat.saferWindows[0];
  const values: Card["values"] = w ? { from: w.from, to: w.to } : {};
  if (air && air.usAqi > 150) return card("outdoor", "bad", "air", { aqi: air.usAqi });
  if (heat.level === "danger" || heat.level === "extreme") return card("outdoor", "bad", w ? "heat_window" : "heat", values);
  if (heat.level === "caution") return card("outdoor", "caution", w ? "heat_window" : "heat", values);
  if (air && air.usAqi > 100) return card("outdoor", "caution", "air_sensitive", { aqi: air.usAqi });
  return card("outdoor", "good", "fine");
}

export function farmFacts(f: RawForecast, units: Units): FarmFacts {
  const k = conv(units);
  const d = f.daily;
  const t0 = Math.max(0, d.time.indexOf(f.current.time.slice(0, 10)));
  const sum = (from: number, to: number) => d.precipitation_sum.slice(Math.max(0, from), to).reduce((a, b) => a + (b ?? 0), 0);
  const rainPast7 = r1(sum(t0 - 7, t0));
  const rainNext7 = r1(sum(t0, t0 + 7));
  const past = k.mm(rainPast7);
  const next = k.mm(rainNext7);
  const values = { past: rainPast7, next: rainNext7 };

  // A common Sahel rule of thumb: plant after about 20 mm of rain, if more rain is still coming.
  let planting: Card;
  if (past >= 20 && next >= 10) planting = card("planting", "good", "ready", values);
  else if (past >= 20) planting = card("planting", "caution", "dry_spell", values);
  else if (next >= 20) planting = card("planting", "caution", "wait_rain", values);
  else planting = card("planting", "bad", "too_dry", values);

  const i = nowIndex(f);
  const next4 = window(f, i, 4);
  let spraying: Card;
  if (next4.some((j) => (f.hourly.precipitation_probability[j] ?? 0) >= 40)) spraying = card("spraying", "bad", "rain");
  else if (k.kmh(f.current.wind_speed_10m) > 15 || k.kmh(f.current.wind_gusts_10m) > 25)
    spraying = card("spraying", "bad", "wind", { wind: f.current.wind_speed_10m });
  else if (k.c(f.current.temperature_2m) >= 32) spraying = card("spraying", "caution", "heat");
  else spraying = card("spraying", "good", "now");

  const next24 = window(f, i, 24);
  const maxRain = Math.max(0, ...next24.map((j) => f.hourly.precipitation_probability[j] ?? 0));
  let drying: Card;
  if (maxRain >= 20) drying = card("drying", "bad", "rain", { chance: maxRain });
  else if (f.current.relative_humidity_2m >= 60) drying = card("drying", "caution", "humid", { humidity: f.current.relative_humidity_2m });
  else drying = card("drying", "good", "good");

  // Water balance: rain expected minus what crops will lose to the air (FAO-56 reference ET).
  const et0Next7 = r1((d.et0_fao_evapotranspiration ?? []).slice(t0, t0 + 7).reduce((a, b) => a + (b ?? 0), 0));
  const waterBalance7 = r1(rainNext7 - et0Next7);
  const deficit = -k.mm(waterBalance7);
  let irrigation: Card;
  if (deficit <= 0) irrigation = card("irrigation", "good", "enough_rain", { balance: waterBalance7 });
  else if (deficit < 15) irrigation = card("irrigation", "caution", "light_deficit", { deficit: r1(-waterBalance7) });
  else irrigation = card("irrigation", "bad", "deficit", { deficit: r1(-waterBalance7), et0: et0Next7 });

  // Livestock heat stress: THI = 0.8·T + RH/100·(T − 14.4) + 46.4 (T in °C), peak over the next 24 hours.
  let thi = 0;
  for (const j of next24) {
    const tc = k.c(f.hourly.temperature_2m[j]!);
    const rh = f.hourly.relative_humidity_2m[j]!;
    thi = Math.max(thi, 0.8 * tc + (rh / 100) * (tc - 14.4) + 46.4);
  }
  const livestockThi = Math.round(thi);
  const livestock =
    livestockThi >= 84 ? card("livestock", "bad", "emergency", { thi: livestockThi })
    : livestockThi >= 79 ? card("livestock", "bad", "danger", { thi: livestockThi })
    : livestockThi >= 72 ? card("livestock", "caution", "alert", { thi: livestockThi })
    : card("livestock", "good", "normal", { thi: livestockThi });

  const soil = f.hourly.soil_moisture_0_to_1cm[i];
  return { soilMoisturePct: typeof soil === "number" ? Math.round(soil * 100) : null, rainPast7, rainNext7, planting, spraying, drying, et0Next7, waterBalance7, irrigation, livestockThi, livestock };
}

export function buildLocalAdvice(f: RawForecast, rawAir: RawAir | null, units: Units, place: { lat: number; lon: number } = { lat: 0, lon: 0 }): LocalAdvice {
  const air = airFacts(rawAir);
  const heat = heatFacts(f, units);
  return {
    health: healthFacts(f, units, air, heat, place),
    air,
    heat,
    cards: [laundryCard(f, air), outdoorCard(heat, air), travelCard(f, air, units), solarCard(f, air)],
    farm: farmFacts(f, units),
  };
}
