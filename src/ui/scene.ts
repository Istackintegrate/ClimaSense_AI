import type { WeatherReport } from "../models/types";

/** Which animated scene sits behind the big temperature. */
export type SceneKind = "sunny" | "night" | "cloudy" | "rain" | "storm" | "snow" | "fog";

export interface Scene {
  kind: SceneKind;
  /** Extra layer for temperature extremes, shown on top of the main scene. */
  feel: "cold" | "hot" | null;
  /** 1 = light, 2 = moderate, 3 = heavy. Sets how many drops or flakes fall. */
  intensity: 1 | 2 | 3;
  /** Harmattan dust in the air: 0 none, 1 hazy, 2 heavy. */
  dust: 0 | 1 | 2;
  /** Strong wind (about 25 km/h and up). */
  windy: boolean;
}

/** Short labels shown on the hero so the weather is named, not only animated. */
export type SceneTag = "hot" | "cold" | "dust" | "windy" | "rain" | "storm";

function celsius(value: number, unit: string): number {
  return unit === "°F" ? ((value - 32) * 5) / 9 : value;
}

function kmh(value: number, unit: string): number {
  return unit === "mph" ? value * 1.609 : unit === "m/s" ? value * 3.6 : value;
}

export function sceneFor(d: WeatherReport): Scene {
  const c = d.now.conditions.toLowerCase();
  const intensity: 1 | 2 | 3 = /heavy|violent|dense/.test(c) ? 3 : /moderate/.test(c) ? 2 : 1;

  let kind: SceneKind;
  if (/thunder/.test(c)) kind = "storm";
  else if (/snow/.test(c)) kind = "snow";
  else if (/rain|drizzle|shower/.test(c) || d.now.precipitationNow > 0) kind = "rain";
  else if (/fog/.test(c)) kind = "fog";
  else if (/overcast|cloud/.test(c) || d.now.cloudCover > 65) kind = "cloudy";
  else kind = d.now.isDay ? "sunny" : "night";

  // Tuned for Northern Nigeria: 15°C already feels cold, and 33°C is properly hot.
  const feels = celsius(d.now.feelsLike, d.units.temp);
  const temp = celsius(d.now.temp, d.units.temp);
  const feel = feels <= 15 ? "cold" : feels >= 33 || temp >= 35 ? "hot" : null;

  const haze = d.local?.air?.haze;
  const dust: 0 | 1 | 2 = haze === "heavy" || haze === "very_heavy" ? 2 : haze === "light" ? 1 : 0;
  const windy = kmh(d.now.windSpeed, d.units.speed) >= 25;
  return { kind, feel, intensity, dust, windy };
}

export function sceneTags(s: Scene): SceneTag[] {
  const t: SceneTag[] = [];
  if (s.kind === "storm") t.push("storm");
  else if (s.kind === "rain") t.push("rain");
  if (s.feel) t.push(s.feel);
  if (s.dust === 2) t.push("dust");
  if (s.windy) t.push("windy");
  return t;
}

export const TAG_TEXT: Record<"en" | "ha" | "fr", Record<SceneTag, string>> = {
  en: { hot: "Hot", cold: "Cold", dust: "Harmattan dust", windy: "Windy", rain: "Rain", storm: "Thunderstorm" },
  ha: { hot: "Zafi", cold: "Sanyi", dust: "Ƙurar hunturu", windy: "Iska mai ƙarfi", rain: "Ruwan sama", storm: "Hadari" },
  fr: { hot: "Chaud", cold: "Froid", dust: "Poussière d'harmattan", windy: "Venteux", rain: "Pluie", storm: "Orage" },
};

/** Same numbers every render, so the scene never jumps when the page updates. */
export function spread(count: number, seed: number): number[] {
  const out: number[] = [];
  let x = seed % 997;
  for (let i = 0; i < count; i++) {
    x = (x * 9301 + 49297) % 233280;
    out.push(x / 233280);
  }
  return out;
}
