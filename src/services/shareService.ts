import { randomInt } from "node:crypto";
import { AppError, errors } from "../core/errors";
import type { Logger } from "../core/logger";
import { hashToken, newToken, safeEqual } from "../core/tokens";
import type { PublicShare, Share } from "../models/share";
import type { ShareRepo } from "../repositories/shareRepo";
import { CODE_ALPHABET, CODE_LENGTH, type CreateShareInput } from "../schemas/share";

/** About 1.1 km at the equator: close enough for the weather, not precise enough to find a house. */
export const SHARE_DECIMALS = 2;

export interface ShareService {
  /** Returns the public share plus the owner's secret token (shown once, kept on the sharer's phone). */
  create(input: CreateShareInput): Promise<{ share: PublicShare; ownerToken: string }>;
  get(code: string): Promise<PublicShare>;
  /** Only the person who created the share (holding its token) can stop it. */
  stop(code: string, ownerToken: string | null): Promise<void>;
}

const round = (n: number) => Math.round(n * 10 ** SHARE_DECIMALS) / 10 ** SHARE_DECIMALS + 0;

/** Six easy-to-read characters with at least one digit, e.g. "KT4F7Q". */
export function randomCode(): string {
  for (;;) {
    let c = "";
    for (let i = 0; i < CODE_LENGTH; i++) c += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    if (/\d/.test(c)) return c;
  }
}

function toPublic(s: Share): PublicShare {
  return { code: s.code, lat: s.lat, lon: s.lon, name: s.name, place: s.place, expiresAt: s.expiresAt.toISOString() };
}

export function createShareService(deps: { repo: ShareRepo; log: Logger; now?: () => Date; code?: () => string; reverse?: (lat: number, lon: number) => Promise<string | null> }): ShareService {
  const { repo, log } = deps;
  const now = deps.now ?? (() => new Date());
  const code = deps.code ?? randomCode;
  let migrated: Promise<void> | null = null;
  const ready = () =>
    (migrated ??= repo.migrate().catch((e) => {
      migrated = null;
      throw e;
    }));
  const notFound = () => errors.notFound("That share code doesn't exist or has expired. Ask for a new one.");

  return {
    async create(input) {
      await ready();
      const at = now();
      // Tidy up old shares now and then, so expired locations don't linger.
      if (randomInt(20) === 0) await repo.removeExpired(at).catch((e) => log.warn("share_cleanup_failed", { error: String(e) }));
      const ownerToken = newToken();
      const lat = round(input.lat);
      const lon = round(input.lon);
      // Name the town and state once, so whoever opens the code sees where the person is.
      const place = deps.reverse ? await deps.reverse(lat, lon).catch(() => null) : null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const s: Share = {
          code: code(),
          lat,
          lon,
          name: input.name,
          place,
          ownerHash: hashToken(ownerToken),
          createdAt: at,
          expiresAt: new Date(at.getTime() + input.hours * 3600_000),
        };
        if (await repo.insert(s)) {
          log.info("share_created", { hours: input.hours });
          return { share: toPublic(s), ownerToken };
        }
      }
      throw new AppError(503, "busy", "Couldn't make a share code just now. Try again.");
    },
    async get(c) {
      await ready();
      const s = await repo.findLive(c, now());
      if (!s) throw notFound();
      return toPublic(s);
    },
    async stop(c, ownerToken) {
      await ready();
      if (!ownerToken) throw errors.unauthorized();
      const s = await repo.findLive(c, now());
      if (!s) throw notFound();
      if (!safeEqual(hashToken(ownerToken), s.ownerHash)) throw new AppError(403, "forbidden", "Only the person who shared this location can stop sharing it.");
      await repo.remove(c);
      log.info("share_stopped", {});
    },
  };
}
