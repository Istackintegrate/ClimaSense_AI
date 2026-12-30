import { randomUUID } from "node:crypto";
import type { SendHour, Subscriber } from "../models/subscriber";
import type { Lang, Units } from "../models/types";

export interface PendingFields {
  email: string;
  placeLabel: string;
  lat: number;
  lon: number;
  timezone: string;
  units: Units;
  lang: Lang;
  sendHour: SendHour;
  confirmHash: string;
  confirmExpiresAt: Date;
  confirmSentAt: Date;
}

/** Data access for email subscribers. Nothing here decides anything; the service does. */
export interface SubscriberRepo {
  migrate(): Promise<void>;
  findByEmail(email: string): Promise<Subscriber | null>;
  findById(id: string): Promise<Subscriber | null>;
  findByConfirmHash(hash: string): Promise<Subscriber | null>;
  /** Creates a pending subscriber, or refreshes one that is still pending. Never touches an active one. */
  savePending(f: PendingFields): Promise<Subscriber | null>;
  activate(id: string, at: Date): Promise<void>;
  remove(id: string): Promise<void>;
  /** Active subscribers in id order, a page at a time. */
  listActive(limit: number, afterId?: string): Promise<Subscriber[]>;
  markSent(id: string, localDate: string): Promise<void>;
  removePendingOlderThan(cutoff: Date): Promise<number>;
  /** Counts only: active subscribers and distinct places (rounded to about 10 km). No personal data. */
  stats(): Promise<{ active: number; places: number }>;
  /** Newest sign-ups first, confirmed or not: for the admin dashboard only. */
  listRecent(limit: number): Promise<Subscriber[]>;
}

// ---------------------------------------------------------------- Postgres

/** Parameterised query: values are always sent separately from the SQL text. */
export type Query = (text: string, params: unknown[]) => Promise<Record<string, unknown>[]>;

export const MIGRATIONS: { id: string; statements: string[] }[] = [
  {
    id: "001_subscribers",
    statements: [
      `CREATE TABLE IF NOT EXISTS subscribers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) <= 254),
        status text NOT NULL CHECK (status IN ('pending', 'active')),
        place_label text NOT NULL CHECK (length(place_label) <= 200),
        lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
        lon double precision NOT NULL CHECK (lon BETWEEN -180 AND 180),
        timezone text NOT NULL CHECK (length(timezone) <= 64),
        units text NOT NULL CHECK (units IN ('metric', 'imperial')),
        lang text NOT NULL CHECK (lang IN ('en', 'ha')),
        send_hour smallint NOT NULL CHECK (send_hour IN (5, 6, 7)),
        confirm_hash text UNIQUE,
        confirm_expires_at timestamptz,
        confirm_sent_at timestamptz,
        last_sent_on date,
        created_at timestamptz NOT NULL DEFAULT now(),
        confirmed_at timestamptz
      )`,
      `CREATE INDEX IF NOT EXISTS subscribers_status_id_idx ON subscribers (status, id)`,
    ],
  },
  {
    id: "005_subscribers_fr",
    statements: [
      `ALTER TABLE subscribers DROP CONSTRAINT IF EXISTS subscribers_lang_check`,
      `ALTER TABLE subscribers ADD CONSTRAINT subscribers_lang_check CHECK (lang IN ('en', 'ha', 'fr'))`,
    ],
  },
];

const COLUMNS =
  "id, email, status, place_label, lat, lon, timezone, units, lang, send_hour, confirm_hash, confirm_expires_at, confirm_sent_at, to_char(last_sent_on, 'YYYY-MM-DD') AS last_sent_on, created_at, confirmed_at";

const asDate = (v: unknown): Date | null => (v === null || v === undefined ? null : v instanceof Date ? v : new Date(String(v)));

function rowToSubscriber(r: Record<string, unknown>): Subscriber {
  return {
    id: String(r.id),
    email: String(r.email),
    status: r.status === "active" ? "active" : "pending",
    placeLabel: String(r.place_label),
    lat: Number(r.lat),
    lon: Number(r.lon),
    timezone: String(r.timezone),
    units: r.units === "imperial" ? "imperial" : "metric",
    lang: r.lang === "ha" || r.lang === "fr" ? r.lang : "en",
    sendHour: Number(r.send_hour) as SendHour,
    confirmHash: r.confirm_hash === null || r.confirm_hash === undefined ? null : String(r.confirm_hash),
    confirmExpiresAt: asDate(r.confirm_expires_at),
    confirmSentAt: asDate(r.confirm_sent_at),
    lastSentOn: r.last_sent_on === null || r.last_sent_on === undefined ? null : String(r.last_sent_on),
    createdAt: asDate(r.created_at) ?? new Date(0),
    confirmedAt: asDate(r.confirmed_at),
  };
}

export function postgresRepo(query: Query): SubscriberRepo {
  const one = async (text: string, params: unknown[]) => {
    const rows = await query(text, params);
    return rows[0] ? rowToSubscriber(rows[0]) : null;
  };
  return {
    async migrate() {
      await query("CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())", []);
      const done = new Set((await query("SELECT id FROM schema_migrations", [])).map((r) => String(r.id)));
      for (const m of MIGRATIONS) {
        if (done.has(m.id)) continue;
        for (const s of m.statements) await query(s, []);
        await query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING", [m.id]);
      }
    },
    findByEmail: (email) => one(`SELECT ${COLUMNS} FROM subscribers WHERE email = $1`, [email]),
    findById: (id) => one(`SELECT ${COLUMNS} FROM subscribers WHERE id = $1`, [id]),
    findByConfirmHash: (hash) => one(`SELECT ${COLUMNS} FROM subscribers WHERE confirm_hash = $1`, [hash]),
    savePending: (f) =>
      one(
        `INSERT INTO subscribers (email, status, place_label, lat, lon, timezone, units, lang, send_hour, confirm_hash, confirm_expires_at, confirm_sent_at)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (email) DO UPDATE SET
           place_label = EXCLUDED.place_label, lat = EXCLUDED.lat, lon = EXCLUDED.lon, timezone = EXCLUDED.timezone,
           units = EXCLUDED.units, lang = EXCLUDED.lang, send_hour = EXCLUDED.send_hour,
           confirm_hash = EXCLUDED.confirm_hash, confirm_expires_at = EXCLUDED.confirm_expires_at, confirm_sent_at = EXCLUDED.confirm_sent_at
         WHERE subscribers.status = 'pending'
         RETURNING ${COLUMNS}`,
        [f.email, f.placeLabel, f.lat, f.lon, f.timezone, f.units, f.lang, f.sendHour, f.confirmHash, f.confirmExpiresAt.toISOString(), f.confirmSentAt.toISOString()],
      ),
    async activate(id, at) {
      await query("UPDATE subscribers SET status = 'active', confirmed_at = $2, confirm_hash = NULL, confirm_expires_at = NULL WHERE id = $1", [id, at.toISOString()]);
    },
    async remove(id) {
      await query("DELETE FROM subscribers WHERE id = $1", [id]);
    },
    async listRecent(limit) {
      return (await query(`SELECT ${COLUMNS} FROM subscribers ORDER BY created_at DESC LIMIT $1`, [limit])).map(rowToSubscriber);
    },
    async listActive(limit, afterId) {
      const rows = afterId
        ? await query(`SELECT ${COLUMNS} FROM subscribers WHERE status = 'active' AND id > $1 ORDER BY id LIMIT $2`, [afterId, limit])
        : await query(`SELECT ${COLUMNS} FROM subscribers WHERE status = 'active' ORDER BY id LIMIT $1`, [limit]);
      return rows.map(rowToSubscriber);
    },
    async markSent(id, localDate) {
      await query("UPDATE subscribers SET last_sent_on = $2::date WHERE id = $1", [id, localDate]);
    },
    async stats() {
      const rows = await query(
        "SELECT count(*)::int AS active, count(DISTINCT (round(lat::numeric, 1), round(lon::numeric, 1)))::int AS places FROM subscribers WHERE status = 'active'",
        [],
      );
      return { active: Number(rows[0]?.active ?? 0), places: Number(rows[0]?.places ?? 0) };
    },
    async removePendingOlderThan(cutoff) {
      const rows = await query("DELETE FROM subscribers WHERE status = 'pending' AND created_at < $1 RETURNING id", [cutoff.toISOString()]);
      return rows.length;
    },
  };
}

/** Connects to Neon over HTTPS (works in serverless functions). Loaded only when a database is configured. */
export async function neonQuery(url: string): Promise<Query> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return (text, params) => sql.query(text, params) as Promise<Record<string, unknown>[]>;
}

// ---------------------------------------------------------------- In memory (tests and local development)

export function memoryRepo(): SubscriberRepo & { rows: Map<string, Subscriber> } {
  const rows = new Map<string, Subscriber>();
  const find = (pred: (s: Subscriber) => boolean) => [...rows.values()].find(pred) ?? null;
  const copy = (s: Subscriber | null) => (s ? { ...s } : null);
  return {
    rows,
    async migrate() {},
    findByEmail: async (email) => copy(find((s) => s.email === email)),
    findById: async (id) => copy(rows.get(id) ?? null),
    findByConfirmHash: async (hash) => copy(find((s) => s.confirmHash === hash)),
    async savePending(f) {
      const existing = find((s) => s.email === f.email);
      if (existing && existing.status === "active") return null;
      const s: Subscriber = {
        id: existing?.id ?? randomUUID(),
        email: f.email,
        status: "pending",
        placeLabel: f.placeLabel,
        lat: f.lat,
        lon: f.lon,
        timezone: f.timezone,
        units: f.units,
        lang: f.lang,
        sendHour: f.sendHour,
        confirmHash: f.confirmHash,
        confirmExpiresAt: f.confirmExpiresAt,
        confirmSentAt: f.confirmSentAt,
        lastSentOn: null,
        createdAt: existing?.createdAt ?? f.confirmSentAt,
        confirmedAt: null,
      };
      rows.set(s.id, s);
      return { ...s };
    },
    async activate(id, at) {
      const s = rows.get(id);
      if (s) rows.set(id, { ...s, status: "active", confirmedAt: at, confirmHash: null, confirmExpiresAt: null });
    },
    async remove(id) {
      rows.delete(id);
    },
    async listRecent(limit) {
      return [...rows.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((s) => ({ ...s }));
    },
    async listActive(limit, afterId) {
      return [...rows.values()]
        .filter((s) => s.status === "active" && (!afterId || s.id > afterId))
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .slice(0, limit)
        .map((s) => ({ ...s }));
    },
    async markSent(id, localDate) {
      const s = rows.get(id);
      if (s) rows.set(id, { ...s, lastSentOn: localDate });
    },
    async stats() {
      const active = [...rows.values()].filter((s) => s.status === "active");
      return { active: active.length, places: new Set(active.map((s) => `${s.lat.toFixed(1)},${s.lon.toFixed(1)}`)).size };
    },
    async removePendingOlderThan(cutoff) {
      let n = 0;
      for (const [id, s] of rows) if (s.status === "pending" && s.createdAt < cutoff) {
        rows.delete(id);
        n++;
      }
      return n;
    },
  };
}
