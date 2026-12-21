import { errors } from "../core/errors";
import { number, oneOf, onlyKeys, text } from "../core/validate";
import { SHARE_HOURS, type ShareHours } from "../models/share";

/** Share codes avoid letters and digits that are easy to confuse (0/O, 1/I/L). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
const CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Accepts "kt4f7q", "KT4-F7Q" or " #KT4F7Q ": case and separators don't matter. */
export function normaliseCode(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 20) return null;
  const c = raw.toUpperCase().replace(/[\s#-]/g, "");
  // Every code has a digit, so a six-letter town name like "Kaduna" is never mistaken for one.
  return CODE.test(c) && /\d/.test(c) ? c : null;
}

export function parseCode(raw: unknown): string {
  const c = normaliseCode(raw);
  if (!c) throw errors.validation(`A share code is ${CODE_LENGTH} letters and numbers, like KT4F7Q.`);
  return c;
}

// Letters of any language, spaces, apostrophes, dots and hyphens: enough for a name, nothing for markup or links.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;

export interface CreateShareInput {
  lat: number;
  lon: number;
  name: string;
  hours: ShareHours;
}

export function parseCreateShare(body: unknown): CreateShareInput {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw errors.validation("Send a JSON object.");
  const b = body as Record<string, unknown>;
  onlyKeys(b, ["lat", "lon", "name", "hours"]);
  const lat = number(b.lat, "lat", -90, 90);
  const lon = number(b.lon, "lon", -180, 180);
  if (lat === undefined || lon === undefined) throw errors.validation('"lat" and "lon" are required.');
  const name = text(b.name, "name", 30) ?? null;
  if (name === null) throw errors.validation("Type your name so people know whose location this is.");
  if (!NAME.test(name)) throw errors.validation('"name" can only contain letters, spaces, dots, apostrophes and hyphens.');
  const hoursRaw = b.hours === undefined ? "24" : String(b.hours);
  const hours = Number(oneOf(hoursRaw, "hours", SHARE_HOURS.map(String), "24")) as ShareHours;
  return { lat, lon, name, hours };
}

/** "Bearer <token>" from the Authorization header, or null. */
export function bearer(headers: Headers): string | null {
  const h = headers.get("authorization") ?? "";
  const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(h.trim());
  return m ? m[1]! : null;
}
