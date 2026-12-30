import { createHash } from "node:crypto";
import type { VisitRepo, VisitStats } from "../repositories/visitRepo";

/** Only real pages are counted; anything else is ignored rather than stored. */
export const COUNTED_PATHS = ["/", "/farmers", "/health"] as const;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|monitor|lighthouse|headless/i;

export interface VisitService {
  record(input: { path: string; visitorId: string; country: string | null; userAgent: string | null }): Promise<boolean>;
  stats(days: number): Promise<VisitStats & { from: string }>;
}

const dayOf = (d: Date) => d.toISOString().slice(0, 10);

export function createVisitService(deps: { repo: VisitRepo; salt: string; now?: () => Date }): VisitService {
  const now = deps.now ?? (() => new Date());
  let ready: Promise<void> | null = null;
  const migrate = () =>
    (ready ??= deps.repo.migrate().catch((e) => {
      ready = null;
      throw e;
    }));
  return {
    async record({ path, visitorId, country, userAgent }) {
      if (!(COUNTED_PATHS as readonly string[]).includes(path) || BOT.test(userAgent ?? "")) return false;
      await migrate();
      const day = dayOf(now());
      const c = country && /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : "XX";
      // A random id from the visitor's browser, hashed with a secret and the day: counts unique visitors without tracking anyone.
      const visitor = createHash("sha256").update(`${deps.salt}:${day}:${visitorId}`).digest("hex");
      await deps.repo.record(day, c, path, visitor);
      return true;
    },
    async stats(days) {
      await migrate();
      const from = dayOf(new Date(now().getTime() - (days - 1) * 864e5));
      return { ...(await deps.repo.stats(from)), from };
    },
  };
}
