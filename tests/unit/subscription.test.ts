import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import { hashToken, maskEmail, newToken, sign, verify } from "../../src/core/tokens";
import { loadConfig, ConfigError } from "../../src/core/config";
import { memoryMailer } from "../../src/repositories/mailer";
import { memoryRepo, MIGRATIONS, postgresRepo } from "../../src/repositories/subscriberRepo";
import { parseConfirm, parseSubscribe, parseUnsubscribe } from "../../src/schemas/subscription";
import { esc, morningEmail } from "../../src/services/emailTemplates";
import { createSubscriptionService, LATE_HOURS } from "../../src/services/subscriptionService";
import { buildFacts } from "../../src/services/facts";
import { buildLocalAdvice } from "../../src/services/localAdvice";
import type { WeatherInput, WeatherReport } from "../../src/models/types";
import { rawAir, rawForecast } from "../helpers/fixtures";

const SECRET = "test-secret-0123456789";
const quiet = { info() {}, warn() {}, error() {} };
const bad = (fn: () => unknown, re?: RegExp) => assert.throws(fn, (e: unknown) => e instanceof AppError && e.status === 400 && (!re || re.test(e.message)));

function report(lang: "en" | "ha" = "en", place = "Katsina, Katsina State, Nigeria"): WeatherReport {
  const raw = rawForecast();
  return {
    ...buildFacts({ name: place, region: "", country: "", lat: 12.99, lon: 7.6 }, raw, "metric"),
    summary: "Partly cloudy and dusty.",
    summarySource: "rules",
    lang,
    local: buildLocalAdvice(raw, rawAir({ dust: 305, us_aqi: 987 }), "metric"),
    source: "Open-Meteo",
  };
}

function setup(start = "2026-12-10T20:00:00Z", opts: { failMail?: boolean; unknownPlace?: boolean } = {}) {
  let clock = new Date(start);
  const repo = memoryRepo();
  const mailer = memoryMailer(opts.failMail);
  const weatherCalls: { input: WeatherInput; useAI: boolean }[] = [];
  const svc = createSubscriptionService({
    repo,
    mailer,
    appUrl: "https://climasense.test",
    appSecret: SECRET,
    log: quiet,
    now: () => clock,
    getWeather: async (input, o) => {
      weatherCalls.push({ input, useAI: o.useAI });
      if (opts.unknownPlace) throw new AppError(404, "not_found", "Couldn't find a place called \"X\".");
      return report(input.lang ?? "en");
    },
  });
  return { svc, repo, mailer, weatherCalls, setNow: (iso: string) => (clock = new Date(iso)) };
}

const linkFrom = (text: string, path: string) => {
  const m = new RegExp(`https://climasense\\.test${path.replace(/\//g, "\\/")}\\?[^\\s"<]+`).exec(text);
  assert.ok(m, `no ${path} link`);
  return new URL(m[0].replace(/&amp;/g, "&"));
};

// ---- tokens and config

test("tokens: random, hashed for storage, signatures verify and resist tampering", () => {
  const a = newToken();
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, newToken());
  assert.equal(hashToken(a).length, 64);
  const s = sign(SECRET, "id-1");
  assert.equal(verify(SECRET, "id-1", s), true);
  assert.equal(verify(SECRET, "id-2", s), false);
  assert.equal(verify("another-secret-123456", "id-1", s), false);
  assert.equal(maskEmail("isah@gmail.com"), "i***@gmail.com");
});

test("config: email alerts need complete, valid settings", () => {
  const c = loadConfig({ GMAIL_USER: "a@gmail.com", GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop", APP_SECRET: SECRET });
  assert.deepEqual(c.mail, { kind: "gmail", user: "a@gmail.com", appPassword: "abcdefghijklmnop" });
  assert.equal(loadConfig({}).mail, null);
  assert.throws(() => loadConfig({ GMAIL_USER: "a@gmail.com" }), ConfigError);
  assert.throws(() => loadConfig({ GMAIL_USER: "nope", GMAIL_APP_PASSWORD: "x" }), ConfigError);
  assert.throws(() => loadConfig({ RESEND_API_KEY: "k" }), /MAIL_FROM/);
  assert.throws(() => loadConfig({ APP_SECRET: "short" }), /16 characters/);
  assert.throws(() => loadConfig({ APP_URL: "http://evil.example" }), /https/);
  assert.equal(loadConfig({ APP_URL: "https://x.test/path?a=1" }).appUrl, "https://x.test");
  assert.equal(loadConfig({ POSTGRES_URL: "postgres://u@h/db" }).databaseUrl, "postgres://u@h/db");
});

// ---- input validation

test("schema: a valid sign-up is normalised", () => {
  assert.deepEqual(parseSubscribe({ email: "  Isah@Gmail.COM ", q: "Katsina", sendHour: "5", lang: "ha" }), {
    email: "isah@gmail.com", q: "Katsina", units: "metric", lang: "ha", sendHour: 5, bot: false,
  });
  assert.equal(parseSubscribe({ email: "a@b.co", lat: 1, lon: 2 }).sendHour, 6);
  assert.equal(parseSubscribe({ email: "a@b.co", website: "spam" }).bot, true);
});

test("schema: bad emails, hours, places and extra fields are rejected", () => {
  for (const email of [undefined, "", "no-at", "a@b", "a b@c.com", "<x>@y.com", `${"a".repeat(250)}@b.co`]) bad(() => parseSubscribe({ email }), undefined);
  bad(() => parseSubscribe({ email: "a@b.co", sendHour: 3 }), /5, 6 or 7/);
  bad(() => parseSubscribe({ email: "a@b.co", lat: 1 }), /both/);
  bad(() => parseSubscribe({ email: "a@b.co", q: "Kano", lat: 1, lon: 2 }), /not both/);
  bad(() => parseSubscribe({ email: "a@b.co", admin: true }), /Unknown field/);
  bad(() => parseSubscribe([]), /JSON object/);
  bad(() => parseSubscribe({ email: "a@b.co", lang: "fr" }), /one of/);
});

test("schema: confirmation and unsubscribe links must be well formed", () => {
  const t = newToken();
  assert.equal(parseConfirm(new URLSearchParams({ token: t })), t);
  bad(() => parseConfirm(new URLSearchParams({ token: "short" })));
  bad(() => parseConfirm(new URLSearchParams()));
  const id = "123e4567-e89b-12d3-a456-426614174000";
  assert.deepEqual(parseUnsubscribe(new URLSearchParams({ id, sig: sign(SECRET, id) })), { id, sig: sign(SECRET, id) });
  bad(() => parseUnsubscribe(new URLSearchParams({ id: "1 OR 1=1", sig: "x" })));
});

// ---- subscribe and confirm

test("subscribe: sends one confirmation email with a working link; nothing is active until confirmed", async () => {
  const { svc, repo, mailer, weatherCalls } = setup();
  await svc.subscribe({ email: "isah@gmail.com", q: "Katsina", units: "metric", lang: "en", sendHour: 6 });
  assert.equal(mailer.sent.length, 1);
  const mail = mailer.sent[0]!;
  assert.equal(mail.to, "isah@gmail.com");
  assert.match(mail.subject, /Confirm/);
  assert.match(mail.text, /6:00 AM/);
  assert.deepEqual(weatherCalls[0], { input: { q: "Katsina", units: "metric" }, useAI: false });
  const row = [...repo.rows.values()][0]!;
  assert.equal(row.status, "pending");
  assert.equal(row.timezone, "Africa/Lagos");
  const token = linkFrom(mail.text, "/api/subscriptions/confirm").searchParams.get("token")!;
  assert.notEqual(row.confirmHash, token, "only the hash is stored");
  assert.equal(row.confirmHash, hashToken(token));
  assert.deepEqual(await repo.listActive(10), []);

  await svc.confirm(token);
  const active = await repo.listActive(10);
  assert.equal(active.length, 1);
  assert.equal(active[0]!.confirmHash, null);
  await assert.rejects(svc.confirm(token), /expired or was already used/, "a link works only once");
});

test("subscribe: an unknown place is a 404 and nothing is stored or sent", async () => {
  const { svc, repo, mailer } = setup("2026-12-10T20:00:00Z", { unknownPlace: true });
  await assert.rejects(svc.subscribe({ email: "a@b.co", q: "X", units: "metric", lang: "en", sendHour: 6 }), (e: unknown) => e instanceof AppError && e.status === 404);
  assert.equal(repo.rows.size, 0);
  assert.equal(mailer.sent.length, 0);
});

test("subscribe: expired confirmation links are refused", async () => {
  const { svc, mailer, setNow } = setup();
  await svc.subscribe({ email: "a@b.co", q: "Kano", units: "metric", lang: "en", sendHour: 6 });
  const token = linkFrom(mailer.sent[0]!.text, "/api/subscriptions/confirm").searchParams.get("token")!;
  setNow("2026-12-12T20:00:01Z");
  await assert.rejects(svc.confirm(token), /expired/);
});

test("subscribe: repeated sign-ups cannot flood an inbox", async () => {
  const { svc, mailer, setNow } = setup();
  const input = { email: "victim@b.co", q: "Kano", units: "metric" as const, lang: "en" as const, sendHour: 6 as const };
  await svc.subscribe(input);
  await svc.subscribe(input);
  await svc.subscribe(input);
  assert.equal(mailer.sent.length, 1);
  setNow("2026-12-10T20:02:01Z");
  await svc.subscribe(input);
  assert.equal(mailer.sent.length, 2, "a new link after 2 minutes, and only the newest works");
});

test("subscribe: an address that is already active gets a notice, not a second subscription", async () => {
  const { svc, repo, mailer } = setup();
  await svc.subscribe({ email: "a@b.co", q: "Kano", units: "metric", lang: "en", sendHour: 6 });
  await svc.confirm(linkFrom(mailer.sent[0]!.text, "/api/subscriptions/confirm").searchParams.get("token")!);
  await svc.subscribe({ email: "a@b.co", q: "Lagos", units: "imperial", lang: "ha", sendHour: 5 });
  assert.equal(repo.rows.size, 1);
  const row = [...repo.rows.values()][0]!;
  assert.equal(row.status, "active");
  assert.equal(row.units, "metric", "an active subscription is not changed by someone else filling the form");
  assert.match(mailer.sent[1]!.subject, /Kana samun|already/);
  assert.ok(mailer.sent[1]!.headers?.["List-Unsubscribe"]);
});

// ---- unsubscribe (ownership: only the signed link for that id works)

test("unsubscribe: the signed link deletes that subscriber only; forged or swapped links fail", async () => {
  const { svc, repo, mailer } = setup();
  for (const email of ["one@b.co", "two@b.co"]) {
    await svc.subscribe({ email, q: "Kano", units: "metric", lang: "en", sendHour: 6 });
  }
  for (const m of mailer.sent) await svc.confirm(linkFrom(m.text, "/api/subscriptions/confirm").searchParams.get("token")!);
  const [one, two] = [...repo.rows.values()].sort((a, b) => (a.email < b.email ? -1 : 1));
  await assert.rejects(svc.unsubscribe(two!.id, sign(SECRET, one!.id)), /not valid/);
  await assert.rejects(svc.unsubscribe(two!.id, sign("wrong-secret-0123456789", two!.id)), /not valid/);
  assert.equal(repo.rows.size, 2);
  await svc.unsubscribe(one!.id, sign(SECRET, one!.id));
  assert.deepEqual([...repo.rows.values()].map((s) => s.email), ["two@b.co"]);
  await svc.unsubscribe(one!.id, sign(SECRET, one!.id)); // already gone: still fine
});

// ---- the morning run

async function activeSubscriber(s: ReturnType<typeof setup>, email: string, sendHour: 5 | 6 | 7, lang: "en" | "ha" = "en") {
  await s.svc.subscribe({ email, q: "Katsina", units: "metric", lang, sendHour });
  const m = s.mailer.sent[s.mailer.sent.length - 1]!;
  await s.svc.confirm(linkFrom(m.text, "/api/subscriptions/confirm").searchParams.get("token")!);
  s.mailer.sent.length = 0;
}

test("morning run: sends at the chosen local hour, once a day, with an unsubscribe link and header", async () => {
  const s = setup();
  await activeSubscriber(s, "five@b.co", 5);
  await activeSubscriber(s, "six@b.co", 6);
  await activeSubscriber(s, "seven@b.co", 7);

  s.setNow("2026-12-11T04:20:00Z"); // 5:20 AM in Katsina
  let r = await s.svc.sendDue();
  assert.deepEqual(s.mailer.sent.map((m) => m.to), ["five@b.co"]);
  assert.equal(r.sent, 1);

  s.setNow("2026-12-11T05:05:00Z"); // 6:05 AM
  r = await s.svc.sendDue();
  assert.deepEqual(s.mailer.sent.map((m) => m.to).sort(), ["five@b.co", "six@b.co"].sort(), "five is not sent twice");
  assert.equal(r.sent, 1);

  const mail = s.mailer.sent.find((m) => m.to === "six@b.co")!;
  assert.match(mail.subject, /^Katsina: 31°C, mainly clear · Heavy Harmattan dust$/);
  assert.match(mail.text, /Good morning\. Here is the weather for Katsina, Thursday, 10 Dec\./);
  const unsub = linkFrom(mail.text, "/api/subscriptions/unsubscribe");
  assert.equal(verify(SECRET, unsub.searchParams.get("id")!, unsub.searchParams.get("sig")!), true);
  assert.match(mail.headers!["List-Unsubscribe"]!, /^<https:\/\/climasense\.test\/api\/subscriptions\/unsubscribe\?id=/);
  assert.equal(mail.headers!["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.match(mail.text, /https:\/\/climasense\.test\/#q=Katsina/);

  s.setNow("2026-12-12T04:10:00Z"); // next day 5:10 AM
  await s.svc.sendDue();
  assert.equal(s.mailer.sent.filter((m) => m.to === "five@b.co").length, 2);
});

test("morning run: too early sends nothing; a missed run is caught up only within a few hours", async () => {
  const s = setup();
  await activeSubscriber(s, "a@b.co", 6);
  s.setNow("2026-12-11T04:59:00Z"); // 5:59 AM
  assert.equal((await s.svc.sendDue()).sent, 0);
  s.setNow(`2026-12-11T${String(5 + LATE_HOURS).padStart(2, "0")}:00:00Z`); // 6 AM + LATE_HOURS
  assert.equal((await s.svc.sendDue()).sent, 0, "too late in the day for a morning email");
  s.setNow("2026-12-11T07:30:00Z"); // 8:30 AM, still within the window
  assert.equal((await s.svc.sendDue()).sent, 1);
});

test("morning run: one weather lookup per place, with AI allowed; failures are counted and retried next run", async () => {
  const ok = setup();
  await activeSubscriber(ok, "a@b.co", 6);
  await activeSubscriber(ok, "b@b.co", 6);
  ok.weatherCalls.length = 0;
  ok.setNow("2026-12-11T05:10:00Z");
  await ok.svc.sendDue();
  assert.equal(ok.weatherCalls.length, 1);
  assert.equal(ok.weatherCalls[0]!.useAI, true);

  const failing = setup();
  await activeSubscriber(failing, "a@b.co", 6);
  const repo = failing.repo;
  const s2 = createSubscriptionService({
    repo,
    mailer: memoryMailer(true),
    appUrl: "https://climasense.test",
    appSecret: SECRET,
    log: quiet,
    now: () => new Date("2026-12-11T05:10:00Z"),
    getWeather: async () => report(),
  });
  const r = await s2.sendDue();
  assert.deepEqual({ sent: r.sent, failed: r.failed }, { sent: 0, failed: 1 });
  assert.equal([...repo.rows.values()][0]!.lastSentOn, null, "not marked as sent, so the next run tries again");
});

test("morning run: stops at the daily cap and clears week-old unconfirmed sign-ups", async () => {
  const s = setup();
  for (let i = 0; i < 5; i++) await activeSubscriber(s, `u${i}@b.co`, 6);
  await s.svc.subscribe({ email: "never@b.co", q: "Kano", units: "metric", lang: "en", sendHour: 6 });
  s.setNow("2026-12-18T05:10:00Z");
  const r = await s.svc.sendDue({ max: 3, batch: 2 });
  assert.equal(r.sent, 3);
  assert.equal(r.due, 5);
  assert.equal(r.removedPending, 1);
});

// ---- email content

test("email: Hausa content, and place names cannot inject HTML", () => {
  const ha = morningEmail(report("ha"), "ha", "Katsina", "https://x.test/", "https://x.test/u");
  assert.match(ha.text, /Barka da safiya/);
  assert.match(ha.text, /Ƙurar hunturu mai yawa/);
  assert.match(ha.text, /Cire rajista/);
  const evil = morningEmail(report(), "en", "<script>alert(1)</script>", "https://x.test/", "https://x.test/u");
  assert.ok(!evil.html.includes("<script>"));
  assert.ok(evil.html.includes("&lt;script&gt;"));
  assert.equal(esc(`"'<>&`), "&quot;&#39;&lt;&gt;&amp;");
});

// ---- SQL repository: every value is a parameter, never part of the SQL text

test("postgres repo: runs migrations once and keeps user values out of the SQL", async () => {
  const calls: { text: string; params: unknown[] }[] = [];
  const applied = new Set<string>();
  const repo = postgresRepo(async (text, params) => {
    calls.push({ text, params });
    if (text.startsWith("SELECT id FROM schema_migrations")) return [...applied].map((id) => ({ id }));
    if (text.startsWith("INSERT INTO schema_migrations")) applied.add(String(params[0]));
    if (text.includes("FROM subscribers WHERE email")) return [];
    return [];
  });
  await repo.migrate();
  await repo.migrate();
  const created = calls.filter((c) => c.text.includes("CREATE TABLE IF NOT EXISTS subscribers"));
  assert.equal(created.length, 1, "second run skips applied migrations");
  assert.equal(MIGRATIONS[0]!.id, "001_subscribers");

  const evil = "x'); DROP TABLE subscribers; --@b.co";
  await repo.findByEmail(evil);
  const last = calls[calls.length - 1]!;
  assert.ok(!last.text.includes("DROP"));
  assert.deepEqual(last.params, [evil]);
  await repo.listActive(10, "abc");
  assert.deepEqual(calls[calls.length - 1]!.params, ["abc", 10]);
});

test("email: the morning email carries the health section and the stay-indoors warning", () => {
  const raw = rawForecast({ apparent_temperature: 20 });
  for (let h = 26; h <= 30; h++) raw.hourly.apparent_temperature[7 * 24 + h] = 8;
  const d = { ...report(), local: buildLocalAdvice(raw, rawAir(), "metric", { lat: 12.99, lon: 7.6 }) };
  const en = morningEmail(d, "en", "Katsina", "https://x.test/", "https://x.test/u");
  assert.match(en.text, /Health and weather:\n- Stay indoors if you can\.\n- It will feel as cold as 8°C/);
  assert.match(en.html, /Stay indoors if you can/);
  const ha = morningEmail({ ...d, lang: "ha" }, "ha", "Katsina", "https://x.test/", "https://x.test/u");
  assert.match(ha.text, /Lafiya da yanayi:\n- Zauna a gida idan zai yiwu/);
});

test("postgres repo: stats is a single counting query with no parameters", async () => {
  const calls: { text: string; params: unknown[] }[] = [];
  const repo = postgresRepo(async (text, params) => {
    calls.push({ text, params });
    return [{ active: 7, places: 3 }];
  });
  assert.deepEqual(await repo.stats(), { active: 7, places: 3 });
  assert.match(calls[0]!.text, /count\(\*\).*WHERE status = 'active'/);
  assert.ok(!/email/.test(calls[0]!.text));
});
