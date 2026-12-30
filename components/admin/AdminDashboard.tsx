"use client";

import { useCallback, useEffect, useState } from "react";

interface Stats {
  views: number;
  visitors: number;
  range: number;
  from: string;
  subscribers: number | null;
  days: { day: string; views: number; visitors: number }[];
  countries: { country: string; views: number; visitors: number }[];
  pages: { path: string; views: number }[];
}

const KEY = "cs.admin";

interface Sub {
  email: string;
  status: "pending" | "active";
  place: string;
  lang: "en" | "ha" | "fr";
  sendHour: number;
  createdAt: string;
  confirmedAt: string | null;
  lastSentOn: string | null;
}
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const PAGE_NAME: Record<string, string> = { "/": "Weather", "/farmers": "Farmers", "/health": "Health" };
const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (c: string) => (c === "XX" ? "Unknown" : (regionNames?.of(c) ?? c));
/** Flag emoji from a two-letter country code. */
const flag = (c: string) => (c === "XX" ? "🌐" : String.fromCodePoint(...[...c].map((ch) => 0x1f1a5 + ch.charCodeAt(0))));

export function AdminDashboard() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);
  const [subs, setSubs] = useState<Sub[] | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { token: string; expiresAt: string } | null;
      if (saved && Date.parse(saved.expiresAt) > Date.now()) setToken(saved.token);
    } catch {}
  }, []);

  const load = useCallback(async (t: string, days: number) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/stats?days=${days}`, { headers: { authorization: `Bearer ${t}` }, cache: "no-store" });
      if (r.status === 401) {
        sessionStorage.removeItem(KEY);
        setToken(null);
        setError("Your session ended. Sign in again.");
        return;
      }
      if (!r.ok) throw new Error();
      setStats((await r.json()) as Stats);
      const s = await fetch("/api/admin/subscribers", { headers: { authorization: `Bearer ${t}` }, cache: "no-store" });
      if (s.ok) setSubs(((await s.json()) as { subscribers: Sub[] }).subscribers);
      setError(null);
    } catch {
      setError("Couldn't load the numbers. Try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (token) void load(token, range);
  }, [token, range, load]);

  const signIn = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setError(null);
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => null);
    if (!r) return setError("No connection. Try again.");
    if (r.status === 401) return setError("Wrong password.");
    if (r.status === 429) return setError("Too many tries. Wait an hour and try again.");
    if (r.status === 503) return setError("The dashboard isn't set up yet: add ADMIN_PASSWORD in Vercel.");
    if (!r.ok) return setError("Something went wrong. Try again.");
    const s = (await r.json()) as { token: string; expiresAt: string };
    sessionStorage.setItem(KEY, JSON.stringify(s));
    setPassword("");
    setToken(s.token);
  };

  const signOut = () => {
    sessionStorage.removeItem(KEY);
    setToken(null);
    setStats(null);
  };

  const band = "band rounded-b-[2.5rem] px-4 pb-10 pt-[calc(var(--hh,7.5rem)+1rem)] text-white sm:px-6";

  if (!token) {
    return (
      <main>
        <section className={band}>
          <div className="mx-auto max-w-[480px]">
            <h1 className="m-0 font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-none">Admin</h1>
            <p className="m-0 mt-3 text-white">Sign in to see visitors and where they come from.</p>
            <form onSubmit={signIn} className="mt-6 grid gap-3">
              <label htmlFor="admin-pw" className="font-bold">Password</label>
              <div className="relative">
                <input id="admin-pw" type={showPw ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e: { target: { value: string } }) => setPassword(e.target.value)} className="min-h-12 w-full rounded-full border-0 bg-white pl-5 pr-14 text-ink" required />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  aria-pressed={showPw}
                  className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink2 hover:bg-paper"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPw && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              </div>
              <button type="submit" className="min-h-12 rounded-full bg-sun px-6 font-bold text-ink">Sign in</button>
              {error && <p role="alert" className="m-0 rounded-2xl bg-white px-4 py-3 font-semibold text-warn">{error}</p>}
            </form>
          </div>
        </section>
      </main>
    );
  }

  const maxDay = Math.max(1, ...(stats?.days.map((d) => d.views) ?? [1]));
  const maxCountry = Math.max(1, ...(stats?.countries.map((c) => c.views) ?? [1]));
  const card = "rounded-3xl bg-panel p-5 sm:p-6";

  return (
    <main>
      <section className={band}>
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="m-0 font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-none">Admin dashboard</h1>
            <p className="m-0 mt-2 text-white">Visitors to ClimaSense{stats ? ` since ${stats.from}` : ""}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[7, 30, 90].map((d) => (
              <button key={d} type="button" aria-pressed={range === d} onClick={() => setRange(d)} className={`min-h-11 rounded-full px-4 font-bold ${range === d ? "bg-white text-accent" : "bg-white/15 text-white"}`}>
                {d} days
              </button>
            ))}
            <button type="button" onClick={signOut} className="min-h-11 rounded-full border-2 border-white px-4 font-bold text-white">Sign out</button>
          </div>
        </div>
      </section>

      <div aria-busy={busy} className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-16 pt-8 sm:px-6">
        {error && <p role="alert" className="m-0 rounded-2xl border-l-4 border-warn bg-panel px-5 py-4">{error}</p>}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Page views", stats?.views],
            ["Visitors", stats?.visitors],
            ["Countries", stats?.countries.filter((c) => c.country !== "XX").length],
            ["Email subscribers", stats?.subscribers ?? "–"],
          ].map(([label, value]) => (
            <div key={String(label)} className={card}>
              <p className="m-0 text-[.9rem] font-medium text-ink2">{label}</p>
              <p className="m-0 mt-1.5 font-display text-[2.4rem] leading-none text-accent">{value ?? "…"}</p>
            </div>
          ))}
        </div>

        <section aria-labelledby="h-daily" className={card}>
          <h2 id="h-daily" className="m-0 mb-4 font-display text-[1.2rem] tracking-[-0.02em]">Views per day</h2>
          {stats && stats.days.length > 0 ? (
            <div className="flex h-44 items-end gap-1" role="img" aria-label={`Page views per day: ${stats.days.map((d) => `${d.day} ${d.views}`).join(", ")}`}>
              {stats.days.map((d) => (
                <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${d.day}: ${d.views} views, ${d.visitors} visitors`}>
                  <span className="block rounded-t bg-accent" style={{ height: `${(d.views / maxDay) * 100}%` }} />
                </div>
              ))}
            </div>
          ) : (
            <p className="m-0 text-ink2">No visits yet in this period.</p>
          )}
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section aria-labelledby="h-countries" className={card}>
            <h2 id="h-countries" className="m-0 mb-4 font-display text-[1.2rem] tracking-[-0.02em]">Where visitors come from</h2>
            {stats && stats.countries.length > 0 ? (
              <ul className="m-0 grid list-none gap-3 p-0">
                {stats.countries.map((c) => (
                  <li key={c.country} className="grid grid-cols-[1.8rem_minmax(0,1fr)_auto] items-center gap-3">
                    <span aria-hidden="true" className="text-[1.3rem]">{flag(c.country)}</span>
                    <span className="min-w-0">
                      <span className="block font-bold">{countryName(c.country)}</span>
                      <span className="mt-1 block h-2 rounded-full bg-paper"><span className="block h-2 rounded-full bg-accent" style={{ width: `${(c.views / maxCountry) * 100}%` }} /></span>
                    </span>
                    <span className="text-right text-[.9rem]"><b>{c.visitors}</b> visitors<br /><span className="text-ink2">{c.views} views</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-ink2">No visits yet.</p>
            )}
          </section>
          <section aria-labelledby="h-pages" className={card}>
            <h2 id="h-pages" className="m-0 mb-4 font-display text-[1.2rem] tracking-[-0.02em]">Pages</h2>
            <ul className="m-0 grid list-none gap-2 p-0">
              {stats?.pages.map((p) => (
                <li key={p.path} className="flex justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
                  <span className="font-bold">{PAGE_NAME[p.path] ?? p.path}</span>
                  <span>{p.views}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section aria-labelledby="h-subs" className={card}>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="h-subs" className="m-0 font-display text-[1.2rem] tracking-[-0.02em]">Email subscribers</h2>
            {subs && (
              <p className="m-0 text-[.9rem] text-ink2">
                <b className="text-ink">{subs.filter((x) => x.status === "active").length}</b> confirmed, <b className="text-ink">{subs.filter((x) => x.status === "pending").length}</b> waiting to confirm
              </p>
            )}
          </div>
          {subs === null ? (
            <p className="m-0 text-ink2">Loading…</p>
          ) : subs.length === 0 ? (
            <p className="m-0 text-ink2">No one has signed up yet.</p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 md:grid-cols-2">
              {subs.map((x) => (
                <li key={x.email} className="min-w-0 rounded-2xl border border-line px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a href={`mailto:${x.email}`} className="min-w-0 break-all font-bold text-ink">{x.email}</a>
                    <span className={`rounded-full px-2.5 py-0.5 text-[.75rem] font-bold ${x.status === "active" ? "bg-[#dcfce7] text-[#166534]" : "bg-[#fef3c7] text-[#92400e]"}`}>
                      {x.status === "active" ? "Confirmed" : "Not confirmed yet"}
                    </span>
                  </div>
                  <p className="m-0 mt-1 text-[.85rem] text-ink2">
                    {x.place}, {x.lang === "ha" ? "Hausa" : x.lang === "fr" ? "French" : "English"}, at {x.sendHour}:00 AM
                  </p>
                  <p className="m-0 mt-0.5 text-[.8rem] text-ink2">
                    Signed up {shortDate(x.createdAt)}
                    {x.lastSentOn ? `, last email ${x.lastSentOn}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="m-0 text-[.85rem] text-ink2">Counts only: no names or IP addresses are stored. Countries come from Vercel; bots are not counted.</p>
      </div>
    </main>
  );
}
