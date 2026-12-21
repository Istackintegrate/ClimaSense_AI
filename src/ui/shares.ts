import type { PublicShare, ShareHours } from "../models/share";

/** A share made on this phone; the token lets this phone (and only it) stop the share early. */
export interface MyShare extends PublicShare {
  ownerToken: string;
}

const KEY = "cs.myShares";

export function readMyShares(now = Date.now()): MyShare[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (s): s is MyShare => !!s && typeof s.code === "string" && typeof s.ownerToken === "string" && typeof s.expiresAt === "string" && Date.parse(s.expiresAt) > now,
    );
  } catch {
    return [];
  }
}

export function writeMyShares(list: MyShare[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, 5)));
  } catch {
    // Private browsing: the share still works, it just won't be listed after a reload.
  }
}

export class ShareError extends Error {
  constructor(readonly status: number) {
    super(`share request failed: ${status}`);
  }
}

async function call(url: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ShareError(0);
  }
  if (!res.ok) throw new ShareError(res.status);
  return res;
}

export async function createShare(lat: number, lon: number, name: string, hours: ShareHours): Promise<MyShare> {
  const body: Record<string, unknown> = { lat, lon, hours };
  if (name.trim()) body.name = name.trim();
  const res = await call("/api/shares", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = (await res.json()) as { share: PublicShare; ownerToken: string };
  return { ...j.share, ownerToken: j.ownerToken };
}

export async function fetchShare(code: string): Promise<PublicShare> {
  return (await (await call(`/api/shares/${encodeURIComponent(code)}`)).json()) as PublicShare;
}

export async function stopShare(s: MyShare): Promise<void> {
  await call(`/api/shares/${encodeURIComponent(s.code)}`, { method: "DELETE", headers: { authorization: `Bearer ${s.ownerToken}` } });
}

/** "KT4F7Q" -> "KT4 F7Q": easier to read out over the phone. */
export const prettyCode = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`;

/** Google Maps at the shared (rounded, about 1 km) point. */
export const mapsLink = (lat: number, lon: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;

export const shareLink = (origin: string, code: string) => `${origin}/#s=${code}`;
