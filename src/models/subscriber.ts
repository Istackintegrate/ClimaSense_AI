import type { Lang, Units } from "./types";

export const SEND_HOURS = [5, 6, 7] as const;
export type SendHour = (typeof SEND_HOURS)[number];

export interface Subscriber {
  id: string;
  email: string;
  status: "pending" | "active";
  placeLabel: string;
  lat: number;
  lon: number;
  timezone: string;
  units: Units;
  lang: Lang;
  sendHour: SendHour;
  /** SHA-256 of the confirmation token; the token itself is only ever in the email. */
  confirmHash: string | null;
  confirmExpiresAt: Date | null;
  confirmSentAt: Date | null;
  /** Local date (YYYY-MM-DD in the subscriber's time zone) of the last morning email. */
  lastSentOn: string | null;
  createdAt: Date;
  confirmedAt: Date | null;
}

export interface SubscribeInput {
  email: string;
  q?: string;
  lat?: number;
  lon?: number;
  units: Units;
  lang: Lang;
  sendHour: SendHour;
}
