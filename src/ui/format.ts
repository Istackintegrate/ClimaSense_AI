import { sceneFor } from "./scene";
import { msg } from "../i18n/messages";
import { durationText, time12 } from "../i18n/time";
import type { Lang, WeatherReport } from "../models/types";

export type Sky = "clear-day" | "cloud-day" | "rain" | "night" | "hot" | "dust";

/** Browser toolbar colour for each sky, so the phone's address bar matches the page. */
export const SKY_COLOR: Record<Sky, string> = {
  "clear-day": "#1b4e8c",
  "cloud-day": "#3d4b5c",
  rain: "#243342",
  night: "#0c1430",
  hot: "#9a3412",
  dust: "#5b4424",
};

export const rd = (n: number): number => Math.round(n) + 0;

export function mins(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

export function duration(totalMinutes: number, lang: Lang = "en"): string {
  return durationText(totalMinutes, lang);
}

export function uvLabel(u: number, lang: Lang = "en"): string {
  const l = msg(lang).uv;
  return u < 3 ? l[0] : u < 6 ? l[1] : u < 8 ? l[2] : u < 11 ? l[3] : l[4];
}

/** "Sat, 12 Dec" / "Asabar, 12 Disamba", computed from the date itself so it never depends on the phone's settings. */
export function dateLabel(iso: string, lang: Lang = "en", long = false): string {
  const [y, mo, d] = iso.split("-").map(Number);
  const wd = new Date(Date.UTC(y!, mo! - 1, d!)).getUTCDay();
  const m = msg(lang);
  const day = lang === "en" && !long ? m.weekdays[wd]!.slice(0, 3) : m.weekdays[wd]!;
  return `${day}, ${d} ${m.months[mo! - 1]}`;
}

export function dayName(iso: string, index: number, lang: Lang = "en"): string {
  const m = msg(lang);
  if (index === 0) return m.ui.today;
  if (index === 1) return m.ui.tomorrow;
  return dateLabel(iso, lang);
}

export function skyFor(d: WeatherReport): Sky {
  const c = d.now.conditions.toLowerCase();
  if (/rain|drizzle|shower|thunder|snow|hail/.test(c)) return "rain";
  if (!d.now.isDay) return "night";
  if (/overcast|cloud|fog/.test(c) || d.now.cloudCover > 65) return "cloud-day";
  // Hot days turn the sky orange; heavy Harmattan dust turns it sandy.
  const s = sceneFor(d);
  if (s.feel === "hot") return "hot";
  if (s.dust === 2) return "dust";
  return "clear-day";
}

export interface SunInfo {
  /** 0 at sunrise, 1 at sunset; outside that range the sun is down. */
  t: number;
  up: boolean;
  message: string;
}

export function sunInfo(d: WeatherReport, lang: Lang = "en"): SunInfo {
  const m = msg(lang);
  const now = mins(d.localTime.slice(11, 16));
  const sunrise = mins(d.days[0]!.sunrise);
  const sunset = mins(d.days[0]!.sunset);
  const t = (now - sunrise) / (sunset - sunrise);
  let message: string;
  if (now < sunrise) message = m.sunriseIn(duration(sunrise - now, lang));
  else if (now <= sunset) message = m.sunsetIn(duration(sunset - now, lang));
  else message = m.sunriseIn(duration(mins((d.days[1] ?? d.days[0]!).sunrise) + 1440 - now, lang));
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

export function formatWhen(localTime: string, lang: Lang = "en"): string {
  return msg(lang).localTime(dateLabel(localTime.slice(0, 10), lang, true), time12(localTime.slice(11, 16), lang));
}
