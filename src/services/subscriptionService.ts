import { errors } from "../core/errors";
import type { Logger } from "../core/logger";
import { hashToken, maskEmail, newToken, sign, verify } from "../core/tokens";
import type { SubscribeInput, Subscriber } from "../models/subscriber";
import type { WeatherInput, WeatherReport } from "../models/types";
import type { Mailer } from "../repositories/mailer";
import type { SubscriberRepo } from "../repositories/subscriberRepo";
import { placeTime } from "../ui/clock";
import { shortPlace } from "../ui/format";
import { toHash } from "../ui/query";
import { alreadyEmail, confirmEmail, morningEmail } from "./emailTemplates";

export const CONFIRM_TTL_MS = 48 * 3600_000;
/** One confirmation email per address per 2 minutes, so nobody can flood someone's inbox. */
export const RESEND_GAP_MS = 2 * 60_000;
/** If a morning run was missed, still send up to this many hours late; after that, skip the day. */
export const LATE_HOURS = 4;
const PENDING_MAX_AGE_MS = 7 * 24 * 3600_000;

export interface SubscriptionDeps {
  repo: SubscriberRepo;
  mailer: Mailer;
  getWeather(input: WeatherInput, opts: { useAI: boolean }): Promise<WeatherReport>;
  appUrl: string;
  appSecret: string;
  log: Logger;
  now?: () => Date;
}

export interface SendResult {
  checked: number;
  due: number;
  sent: number;
  failed: number;
  removedPending: number;
}

export function createSubscriptionService(deps: SubscriptionDeps) {
  const { repo, mailer, log, appUrl, appSecret } = deps;
  const now = deps.now ?? (() => new Date());
  let migrated: Promise<void> | null = null;
  const ready = () => (migrated ??= repo.migrate().catch((e) => {
    migrated = null;
    throw e;
  }));

  const unsubscribeLink = (id: string) => `${appUrl}/api/subscriptions/unsubscribe?id=${id}&sig=${sign(appSecret, id)}`;
  // Link back to the page for the same place: by name when there is one, otherwise by coordinates.
  const siteLink = (s: Subscriber) => {
    const named = !/^-?\d+\.\d+, -?\d+\.\d+$/.test(s.placeLabel);
    const q = named ? { q: shortPlace(s.placeLabel) } : { lat: s.lat.toFixed(4), lon: s.lon.toFixed(4) };
    return `${appUrl}/${toHash(q, s.units, s.lang)}`;
  };
  const listHeaders = (id: string) => ({
    "List-Unsubscribe": `<${unsubscribeLink(id)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  });

  return {
    /**
     * Starts a subscription. Always answers the same way whatever the address's state, so the form
     * cannot be used to find out who is subscribed.
     */
    async subscribe(input: SubscribeInput): Promise<void> {
      await ready();
      const t = now();
      // Resolves the place (404 if unknown) and learns its time zone, without spending AI credit.
      const weatherInput: WeatherInput = { units: input.units };
      if (input.q !== undefined) weatherInput.q = input.q;
      if (input.lat !== undefined && input.lon !== undefined) {
        weatherInput.lat = input.lat;
        weatherInput.lon = input.lon;
      }
      const w = await deps.getWeather(weatherInput, { useAI: false });
      const placeLabel = w.place.slice(0, 200);

      const existing = await repo.findByEmail(input.email);
      if (existing?.status === "active") {
        await mailer.send({ to: input.email, ...alreadyEmail(input.lang, shortPlace(existing.placeLabel), unsubscribeLink(existing.id)), headers: listHeaders(existing.id) });
        log.info("subscribe: already active", { email: maskEmail(input.email) });
        return;
      }
      if (existing?.confirmSentAt && t.getTime() - existing.confirmSentAt.getTime() < RESEND_GAP_MS) {
        log.info("subscribe: confirmation sent recently, skipped", { email: maskEmail(input.email) });
        return;
      }

      const token = newToken();
      const saved = await repo.savePending({
        email: input.email,
        placeLabel,
        lat: w.lat,
        lon: w.lon,
        timezone: w.timezone,
        units: input.units,
        lang: input.lang,
        sendHour: input.sendHour,
        confirmHash: hashToken(token),
        confirmExpiresAt: new Date(t.getTime() + CONFIRM_TTL_MS),
        confirmSentAt: t,
      });
      if (!saved) return; // became active in the meantime
      await mailer.send({ to: input.email, ...confirmEmail(input.lang, shortPlace(placeLabel), input.sendHour, `${appUrl}/api/subscriptions/confirm?token=${token}`) });
      log.info("subscribe: confirmation sent", { email: maskEmail(input.email), id: saved.id });
    },

    async confirm(token: string): Promise<void> {
      await ready();
      const s = await repo.findByConfirmHash(hashToken(token));
      if (!s || !s.confirmExpiresAt || s.confirmExpiresAt.getTime() < now().getTime()) {
        throw errors.validation("This confirmation link has expired or was already used. Sign up again to get a new one.");
      }
      await repo.activate(s.id, now());
      log.info("subscribe: confirmed", { id: s.id });
    },

    /** Deletes the subscriber. A wrong signature is rejected; an already-removed address is fine. */
    async unsubscribe(id: string, sig: string): Promise<void> {
      if (!verify(appSecret, id, sig)) throw errors.validation("This unsubscribe link is not valid.");
      await ready();
      await repo.remove(id);
      log.info("unsubscribed", { id });
    },

    /** Public impact numbers: counts only. */
    async stats(): Promise<{ active: number; places: number }> {
      await ready();
      return repo.stats();
    },

    /** Admin only: who signed up, newest first, without any tokens or hashes. */
    async listForAdmin(limit = 500) {
      await ready();
      return (await repo.listRecent(limit)).map((s) => ({
        email: s.email,
        status: s.status,
        place: s.placeLabel,
        lang: s.lang,
        sendHour: s.sendHour,
        createdAt: s.createdAt.toISOString(),
        confirmedAt: s.confirmedAt?.toISOString() ?? null,
        lastSentOn: s.lastSentOn,
      }));
    },

    /** Sends the morning email to everyone whose local time has reached their chosen hour today. */
    async sendDue(opts: { batch?: number; max?: number } = {}): Promise<SendResult> {
      await ready();
      const batch = opts.batch ?? 200;
      const max = opts.max ?? 450; // stays under Gmail's daily sending limit
      const t = now();
      const result: SendResult = { checked: 0, due: 0, sent: 0, failed: 0, removedPending: await repo.removePendingOlderThan(new Date(t.getTime() - PENDING_MAX_AGE_MS)) };
      const weatherCache = new Map<string, Promise<WeatherReport>>();

      let after: string | undefined;
      for (;;) {
        const page = await repo.listActive(batch, after);
        if (page.length === 0) break;
        after = page[page.length - 1]!.id;
        for (const s of page) {
          result.checked++;
          const local = placeTime(s.timezone, t);
          if (!local) continue;
          const date = local.slice(0, 10);
          const hour = Number(local.slice(11, 13));
          if (s.lastSentOn === date || hour < s.sendHour || hour >= s.sendHour + LATE_HOURS) continue;
          result.due++;
          if (result.sent + result.failed >= max) continue;

          const key = `${s.lat.toFixed(2)},${s.lon.toFixed(2)},${s.units},${s.lang}`;
          try {
            let p = weatherCache.get(key);
            if (!p) {
              p = deps.getWeather({ lat: s.lat, lon: s.lon, units: s.units, lang: s.lang }, { useAI: true });
              weatherCache.set(key, p);
            }
            const w = await p;
            await mailer.send({ to: s.email, ...morningEmail(w, s.lang, shortPlace(s.placeLabel), siteLink(s), unsubscribeLink(s.id)), headers: listHeaders(s.id) });
            await repo.markSent(s.id, date);
            result.sent++;
          } catch (e) {
            result.failed++;
            log.warn("morning email failed", { id: s.id, error: e instanceof Error ? e.message : String(e) });
          }
        }
        if (page.length < batch) break;
      }
      log.info("morning run", { ...result });
      return result;
    },
  };
}

export type SubscriptionService = ReturnType<typeof createSubscriptionService>;
