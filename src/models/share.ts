/** A location someone chose to share for a limited time. Coordinates are rounded before they are stored. */
export interface Share {
  code: string;
  lat: number;
  lon: number;
  /** Optional first name or nickname the sharer typed, shown as "Aisha's location". */
  name: string | null;
  /** Town, state and country, looked up once when the share is made; null if the lookup failed. */
  place: string | null;
  /** SHA-256 of the owner's secret token; the token itself is never stored. */
  ownerHash: string;
  createdAt: Date;
  expiresAt: Date;
}

/** What anyone with the code may see. */
export interface PublicShare {
  code: string;
  lat: number;
  lon: number;
  name: string | null;
  place: string | null;
  expiresAt: string;
}

export const SHARE_HOURS = [1, 24, 72] as const;
export type ShareHours = (typeof SHARE_HOURS)[number];
