import type { Lang, Units } from "../models/types";

/** What the page asks the API for: a city name, or coordinates, or nothing (the default place). */
export interface Query {
  q?: string;
  lat?: string;
  lon?: string;
}

export const MAX_PLACE_LENGTH = 100;

const COORDS = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

/** What someone typed in the search box: "12.99, 7.60" becomes coordinates, anything else a place name. */
export function parseSearch(text: string): Query | null {
  const t = text.trim().slice(0, MAX_PLACE_LENGTH);
  if (!t) return null;
  const m = COORDS.exec(t);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat: lat.toFixed(4), lon: lon.toFixed(4) };
  }
  return { q: t };
}

export function queryKey(q: Query): string {
  if (q.q) return `q:${q.q.toLowerCase()}`;
  if (q.lat !== undefined && q.lon !== undefined) return `c:${Number(q.lat).toFixed(2)},${Number(q.lon).toFixed(2)}`;
  return "default";
}

export function toApiParams(q: Query, units: Units, lang: Lang = "en"): URLSearchParams {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  else if (q.lat !== undefined && q.lon !== undefined) {
    p.set("lat", q.lat);
    p.set("lon", q.lon);
  }
  p.set("units", units);
  if (lang !== "en") p.set("lang", lang);
  return p;
}

/** The address-bar state, e.g. "#q=Kano&u=imperial", so a place can be shared as a link. */
export function toHash(q: Query, units: Units, lang: Lang = "en"): string {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  else if (q.lat !== undefined && q.lon !== undefined) {
    p.set("lat", q.lat);
    p.set("lon", q.lon);
  }
  if (units === "imperial") p.set("u", "imperial");
  if (lang !== "en") p.set("l", lang);
  const s = p.toString();
  return s ? `#${s}` : "";
}

export function fromHash(hash: string): { query: Query | null; units: Units | null; lang: Lang | null } {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const u = p.get("u");
  const units: Units | null = u === "imperial" || u === "metric" ? u : null;
  const l = p.get("l");
  const lang: Lang | null = l === "ha" || l === "en" || l === "fr" ? l : null;
  const q = p.get("q");
  if (q) return { query: { q: q.slice(0, MAX_PLACE_LENGTH) }, units, lang };
  const lat = p.get("lat");
  const lon = p.get("lon");
  if (lat && lon && Number.isFinite(Number(lat)) && Number.isFinite(Number(lon))) return { query: { lat, lon }, units, lang };
  return { query: null, units, lang };
}
