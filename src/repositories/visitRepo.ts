import type { Query } from "./subscriberRepo";

export interface VisitStats {
  views: number;
  visitors: number;
  days: { day: string; views: number; visitors: number }[];
  countries: { country: string; views: number; visitors: number }[];
  pages: { path: string; views: number }[];
}

/** Visit counts only: day, country and page, plus a salted hash per visitor per day for unique counts. No IPs. */
export interface VisitRepo {
  migrate(): Promise<void>;
  record(day: string, country: string, path: string, visitor: string): Promise<void>;
  stats(fromDay: string): Promise<VisitStats>;
}

const MIGRATIONS = [
  {
    id: "004_visits",
    statements: [
      `CREATE TABLE IF NOT EXISTS visits (day date NOT NULL, country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'), path text NOT NULL CHECK (length(path) <= 40), views integer NOT NULL DEFAULT 0, PRIMARY KEY (day, country, path))`,
      `CREATE TABLE IF NOT EXISTS visitor_days (day date NOT NULL, visitor text NOT NULL CHECK (length(visitor) = 64), country text NOT NULL, PRIMARY KEY (day, visitor))`,
    ],
  },
];

export function postgresVisitRepo(query: Query): VisitRepo {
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
    async record(day, country, path, visitor) {
      await query("INSERT INTO visits (day, country, path, views) VALUES ($1, $2, $3, 1) ON CONFLICT (day, country, path) DO UPDATE SET views = visits.views + 1", [day, country, path]);
      await query("INSERT INTO visitor_days (day, visitor, country) VALUES ($1, $2, $3) ON CONFLICT (day, visitor) DO NOTHING", [day, visitor, country]);
    },
    async stats(from) {
      const n = (v: unknown) => Number(v ?? 0);
      const [tot] = await query("SELECT coalesce(sum(views), 0)::int AS v FROM visits WHERE day >= $1", [from]);
      const [uniq] = await query("SELECT count(DISTINCT visitor)::int AS u FROM visitor_days WHERE day >= $1", [from]);
      const days = await query(
        `SELECT to_char(d.day, 'YYYY-MM-DD') AS day, d.v, coalesce(u.u, 0)::int AS u FROM
         (SELECT day, sum(views)::int AS v FROM visits WHERE day >= $1 GROUP BY day) d
         LEFT JOIN (SELECT day, count(*)::int AS u FROM visitor_days WHERE day >= $1 GROUP BY day) u ON u.day = d.day ORDER BY d.day`,
        [from],
      );
      const countries = await query(
        `SELECT c.country, c.v, coalesce(u.u, 0)::int AS u FROM
         (SELECT country, sum(views)::int AS v FROM visits WHERE day >= $1 GROUP BY country) c
         LEFT JOIN (SELECT country, count(DISTINCT visitor)::int AS u FROM visitor_days WHERE day >= $1 GROUP BY country) u ON u.country = c.country
         ORDER BY c.v DESC LIMIT 50`,
        [from],
      );
      const pages = await query("SELECT path, sum(views)::int AS v FROM visits WHERE day >= $1 GROUP BY path ORDER BY v DESC LIMIT 10", [from]);
      return {
        views: n(tot?.v),
        visitors: n(uniq?.u),
        days: days.map((r) => ({ day: String(r.day), views: n(r.v), visitors: n(r.u) })),
        countries: countries.map((r) => ({ country: String(r.country), views: n(r.v), visitors: n(r.u) })),
        pages: pages.map((r) => ({ path: String(r.path), views: n(r.v) })),
      };
    },
  };
}

export function memoryVisitRepo(): VisitRepo {
  const views = new Map<string, number>();
  const seen = new Map<string, string>(); // day|visitor -> country
  return {
    async migrate() {},
    async record(day, country, path, visitor) {
      const k = `${day}|${country}|${path}`;
      views.set(k, (views.get(k) ?? 0) + 1);
      if (!seen.has(`${day}|${visitor}`)) seen.set(`${day}|${visitor}`, country);
    },
    async stats(from) {
      const rows = [...views].map(([k, v]) => {
        const [day, country, path] = k.split("|") as [string, string, string];
        return { day, country, path, v };
      }).filter((r) => r.day >= from);
      const vis = [...seen].map(([k, country]) => ({ day: k.split("|")[0]!, visitor: k.split("|")[1]!, country })).filter((r) => r.day >= from);
      const sum = <T,>(xs: T[], key: (x: T) => string) => {
        const m = new Map<string, number>();
        for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + (x as { v?: number }).v!);
        return m;
      };
      const byDay = sum(rows, (r) => r.day), byCountry = sum(rows, (r) => r.country), byPath = sum(rows, (r) => r.path);
      const uniq = (f: (x: (typeof vis)[number]) => boolean) => new Set(vis.filter(f).map((x) => x.visitor)).size;
      return {
        views: rows.reduce((s, r) => s + r.v, 0),
        visitors: uniq(() => true),
        days: [...byDay].sort().map(([day, v]) => ({ day, views: v, visitors: vis.filter((x) => x.day === day).length })),
        countries: [...byCountry].sort((a, b) => b[1] - a[1]).map(([country, v]) => ({ country, views: v, visitors: uniq((x) => x.country === country) })),
        pages: [...byPath].sort((a, b) => b[1] - a[1]).map(([path, v]) => ({ path, views: v })),
      };
    },
  };
}
