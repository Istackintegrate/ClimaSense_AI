import { createHmac, timingSafeEqual } from "node:crypto";

/** A short-lived admin session: "<expiry ms>.<HMAC>", signed with APP_SECRET. Nothing is stored server-side. */
const mac = (secret: string, exp: string) => createHmac("sha256", secret).update(`admin:${exp}`).digest("base64url");

export function createSession(secret: string, now: number, ttlMs = 12 * 3600_000): { token: string; expiresAt: string } {
  const exp = String(now + ttlMs);
  return { token: `${exp}.${mac(secret, exp)}`, expiresAt: new Date(Number(exp)).toISOString() };
}

export function verifySession(secret: string, token: string | null, now: number): boolean {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d{13}$/.test(exp) || Number(exp) <= now) return false;
  const a = Buffer.from(mac(secret, exp));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
