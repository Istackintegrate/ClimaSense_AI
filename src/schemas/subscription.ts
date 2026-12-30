import { errors } from "../core/errors";
import { number, oneOf, onlyKeys, text } from "../core/validate";
import { SEND_HOURS, type SendHour, type SubscribeInput } from "../models/subscriber";
import { MAX_PLACE_LENGTH } from "./weather";

const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function normaliseEmail(value: unknown): string {
  const e = text(value, "email", 254);
  if (!e) throw errors.validation('"email" is required.');
  const lower = e.toLowerCase();
  if (!EMAIL.test(lower)) throw errors.validation("Enter a valid email address.");
  return lower;
}

/** POST /api/subscriptions body. `website` is a hidden field that only bots fill in. */
export function parseSubscribe(body: unknown): SubscribeInput & { bot: boolean } {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw errors.validation("Send a JSON object.");
  const b = body as Record<string, unknown>;
  onlyKeys(b, ["email", "q", "lat", "lon", "units", "lang", "sendHour", "website"]);
  const email = normaliseEmail(b.email);
  const q = text(b.q, "q", MAX_PLACE_LENGTH);
  const lat = number(b.lat, "lat", -90, 90);
  const lon = number(b.lon, "lon", -180, 180);
  if ((lat === undefined) !== (lon === undefined)) throw errors.validation('Give both "lat" and "lon", or neither.');
  if (q !== undefined && lat !== undefined) throw errors.validation('Give either "q" or "lat" and "lon", not both.');
  const units = oneOf(b.units, "units", ["metric", "imperial"] as const, "metric");
  const lang = oneOf(b.lang, "lang", ["en", "ha", "fr"] as const, "en");
  const hourRaw = typeof b.sendHour === "string" ? Number(b.sendHour) : b.sendHour;
  if (hourRaw !== undefined && !SEND_HOURS.includes(hourRaw as SendHour)) throw errors.validation('"sendHour" must be 5, 6 or 7.');
  const sendHour = (hourRaw ?? 6) as SendHour;
  const out: SubscribeInput & { bot: boolean } = { email, units, lang, sendHour, bot: typeof b.website === "string" && b.website.trim() !== "" };
  if (q !== undefined) out.q = q;
  if (lat !== undefined && lon !== undefined) {
    out.lat = lat;
    out.lon = lon;
  }
  return out;
}

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SIG = /^[A-Za-z0-9_-]{43}$/;

export function parseConfirm(params: URLSearchParams): string {
  const t = params.get("token") ?? "";
  if (!TOKEN.test(t)) throw errors.validation("This confirmation link is not valid.");
  return t;
}

export function parseUnsubscribe(params: URLSearchParams): { id: string; sig: string } {
  const id = params.get("id") ?? "";
  const sig = params.get("sig") ?? "";
  if (!UUID.test(id) || !SIG.test(sig)) throw errors.validation("This unsubscribe link is not valid.");
  return { id, sig };
}
