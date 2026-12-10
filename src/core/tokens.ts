import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** 32 random bytes, URL-safe: what goes in the confirmation email. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only the hash is stored, so a database leak does not expose working links. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Stable signature for unsubscribe links, so links in every past email keep working. */
export function sign(secret: string, value: string): string {
  return createHmac("sha256", secret).update(`unsubscribe:${value}`).digest("base64url");
}

export function verify(secret: string, value: string, sig: string): boolean {
  const a = Buffer.from(sign(secret, value));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** "isah@gmail.com" -> "i***@gmail.com", for logs. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}***@${domain}`;
}

/** Constant-time string comparison for secrets. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
