import type { Share } from "../models/share";
import type { Query } from "./subscriberRepo";

/** Data access for shared locations. Nothing here decides anything; the service does. */
export interface ShareRepo {
  migrate(): Promise<void>;
  /** Inserts a new share; returns false if the code is already taken, so the service can pick another. */
  insert(s: Share): Promise<boolean>;
  /** The share, only while it has not expired. */
  findLive(code: string, now: Date): Promise<Share | null>;
  remove(code: string): Promise<void>;
  removeExpired(now: Date): Promise<number>;
}

export const SHARE_MIGRATIONS: { id: string; statements: string[] }[] = [
  {
    id: "002_shares",
    statements: [
      `CREATE TABLE IF NOT EXISTS shares (
        code text PRIMARY KEY CHECK (code ~ '^[A-Z2-9]{6}$'),
        lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
        lon double precision NOT NULL CHECK (lon BETWEEN -180 AND 180),
        name text CHECK (name IS NULL OR length(name) <= 30),
        owner_hash text NOT NULL CHECK (length(owner_hash) = 64),
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS shares_expires_at_idx ON shares (expires_at)`,
    ],
  },
  { id: "003_shares_place", statements: [`ALTER TABLE shares ADD COLUMN IF NOT EXISTS place text CHECK (place IS NULL OR length(place) <= 120)`] },
];

const COLS = "code, lat, lon, name, place, owner_hash, created_at, expires_at";
const asDate = (v: unknown) => (v instanceof Date ? v : new Date(String(v)));

function toShare(r: Record<string, unknown>): Share {
  return {
    code: String(r.code),
    lat: Number(r.lat),
    lon: Number(r.lon),
    name: r.name === null || r.name === undefined ? null : String(r.name),
    place: r.place === null || r.place === undefined ? null : String(r.place),
    ownerHash: String(r.owner_hash),
    createdAt: asDate(r.created_at),
    expiresAt: asDate(r.expires_at),
  };
}

export function postgresShareRepo(query: Query): ShareRepo {
  return {
    async migrate() {
      await query("CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())", []);
      const done = new Set((await query("SELECT id FROM schema_migrations", [])).map((r) => String(r.id)));
      for (const m of SHARE_MIGRATIONS) {
        if (done.has(m.id)) continue;
        for (const s of m.statements) await query(s, []);
        await query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING", [m.id]);
      }
    },
    async insert(s) {
      const rows = await query(
        `INSERT INTO shares (code, lat, lon, name, place, owner_hash, created_at, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (code) DO NOTHING RETURNING code`,
        [s.code, s.lat, s.lon, s.name, s.place, s.ownerHash, s.createdAt.toISOString(), s.expiresAt.toISOString()],
      );
      return rows.length === 1;
    },
    async findLive(code, now) {
      const rows = await query(`SELECT ${COLS} FROM shares WHERE code = $1 AND expires_at > $2`, [code, now.toISOString()]);
      return rows[0] ? toShare(rows[0]) : null;
    },
    async remove(code) {
      await query("DELETE FROM shares WHERE code = $1", [code]);
    },
    async removeExpired(now) {
      const rows = await query("DELETE FROM shares WHERE expires_at <= $1 RETURNING code", [now.toISOString()]);
      return rows.length;
    },
  };
}

/** In memory: tests, and local development without a database. */
export function memoryShareRepo(): ShareRepo & { rows: Map<string, Share> } {
  const rows = new Map<string, Share>();
  return {
    rows,
    async migrate() {},
    async insert(s) {
      if (rows.has(s.code)) return false;
      rows.set(s.code, { ...s });
      return true;
    },
    async findLive(code, now) {
      const s = rows.get(code);
      return s && s.expiresAt > now ? { ...s } : null;
    },
    async remove(code) {
      rows.delete(code);
    },
    async removeExpired(now) {
      let n = 0;
      for (const [code, s] of rows) if (s.expiresAt <= now) {
        rows.delete(code);
        n++;
      }
      return n;
    },
  };
}
