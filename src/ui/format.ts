import type { WeatherReport } from "../models/types";

export type Sky = "clear-day" | "cloud-day" | "rain" | "night";

/** Browser toolbar colour for each sky, so the phone's address bar matches the page. */
export const SKY_COLOR: Record<Sky, string> = {
  "clear-day": "#1b4e8c",
  "cloud-day": "#3d4b5c",
  rain: "#243342",
  night: "#0c1430",
};

export const rd = (n: number): number => Math.round(n) + 0;

export function mins(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

export function duration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function uvLabel(u: number): string {
  return u < 3 ? "Low" : u < 6 ? "Moderate" : u < 8 ? "High" : u < 11 ? "Very high" : "Extreme";
}

export function dayName(iso: string, index: number, locale?: string): string {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
}

export function skyFor(d: WeatherReport): Sky {
  const c = d.now.conditions.toLowerCase();
  if (/rain|drizzle|shower|thunder|snow|hail/.test(c)) return "rain";
  if (!d.now.isDay) return "night";
  if (/overcast|cloud|fog/.test(c) || d.now.cloudCover > 65) return "cloud-day";
  return "clear-day";
}

export interface SunInfo {
  /** 0 at sunrise, 1 at sunset; outside that range the sun is down. */
  t: number;
  up: boolean;
  message: string;
}

export function sunInfo(d: WeatherReport): SunInfo {
  const now = mins(d.localTime.slice(11, 16));
  const sunrise = mins(d.days[0]!.sunrise);
  const sunset = mins(d.days[0]!.sunset);
  const t = (now - sunrise) / (sunset - sunrise);
  let message: string;
  if (now < sunrise) message = `Sunrise in ${duration(sunrise - now)}`;
  else if (now <= sunset) message = `Sunset in ${duration(sunset - now)}`;
  else message = `Sunrise in ${duration(mins((d.days[1] ?? d.days[0]!).sunrise) + 1440 - now)}`;
  return { t, up: t >= 0 && t <= 1, message };
}

/** A point on the sun's arc in the 320x120 drawing; t runs 0 (left) to 1 (right). */
export function arcPoint(t: number): { x: number; y: number } {
  return { x: 160 - 140 * Math.cos(Math.PI * t), y: 104 - 88 * Math.sin(Math.PI * t) };
}

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

/** Arrow rotation: wind blowing FROM the north points down the page (south). */
export function windArrowDegrees(windFrom: string): number {
  const i = COMPASS.indexOf(windFrom);
  return ((i < 0 ? 0 : i) * 22.5 + 180) % 360;
}

export function shortPlace(label: string): string {
  return label.split(",")[0]!.trim();
}

export function formatWhen(localTime: string, locale?: string): string {
  const dt = new Date(localTime.replace(" ", "T"));
  return `${dt.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short" })} at ${localTime.slice(11)} local time`;
}
