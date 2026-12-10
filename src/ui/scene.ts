import type { WeatherReport } from "../models/types";

/** Which animated scene sits behind the big temperature. */
export type SceneKind = "sunny" | "night" | "cloudy" | "rain" | "storm" | "snow" | "fog";

export interface Scene {
  kind: SceneKind;
  /** Extra layer for temperature extremes, shown on top of the main scene. */
  feel: "cold" | "hot" | null;
  /** 1 = light, 2 = moderate, 3 = heavy. Sets how many drops or flakes fall. */
  intensity: 1 | 2 | 3;
}

function celsius(value: number, unit: string): number {
  return unit === "°F" ? ((value - 32) * 5) / 9 : value;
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

  const feels = celsius(d.now.feelsLike, d.units.temp);
  const feel = feels <= 10 ? "cold" : feels >= 35 ? "hot" : null;
  return { kind, feel, intensity };
}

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
