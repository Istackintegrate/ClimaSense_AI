export interface Config {
  anthropicApiKey: string | undefined;
  anthropicModel: string;
  mcpToken: string | undefined;
  weatherRateLimit: number;
  mcpRateLimit: number;
  aiMaxPerHour: number;
  aiCacheTtlMs: number;
  upstreamTimeoutMs: number;
  /** Postgres connection string (Neon). Email alerts are off without it. */
  databaseUrl: string | undefined;
  mail: MailConfig | null;
  /** Secret for signing unsubscribe links. */
  appSecret: string | undefined;
  /** Vercel sends this as a Bearer token when it runs the scheduled jobs. */
  cronSecret: string | undefined;
  /** Password for the /admin dashboard; the dashboard is off until it is set. */
  adminPassword: string | undefined;
  /** Public address used in email links. Never taken from the request, so links cannot be redirected. */
  appUrl: string;
  subscribeRateLimit: number;
  /** Shares created or stopped per hour from one address. */
  shareRateLimit: number;
}

export type MailConfig =
  | { kind: "gmail"; user: string; appPassword: string }
  | { kind: "resend"; apiKey: string; from: string };

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type Env = Record<string, string | undefined>;

function intFrom(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ConfigError(`${name} must be a whole number between ${min} and ${max}, got "${raw}".`);
  }
  return n;
}

function textFrom(env: Env, name: string): string | undefined {
  const raw = env[name]?.trim();
  return raw ? raw : undefined;
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

function secretFrom(env: Env, name: string): string | undefined {
  const v = textFrom(env, name);
  if (v !== undefined && v.length < 16) throw new ConfigError(`${name} must be at least 16 characters.`);
  return v;
}

function urlFrom(env: Env, name: string, fallback: string): string {
  const v = textFrom(env, name) ?? fallback;
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    throw new ConfigError(`${name} must be a full https:// address.`);
  }
  if (u.protocol !== "https:" && u.hostname !== "localhost") throw new ConfigError(`${name} must use https.`);
  return u.origin;
}

function mailFrom(env: Env): MailConfig | null {
  const gUser = textFrom(env, "GMAIL_USER");
  const gPass = textFrom(env, "GMAIL_APP_PASSWORD");
  if (gUser || gPass) {
    if (!gUser || !gPass) throw new ConfigError("Set both GMAIL_USER and GMAIL_APP_PASSWORD, or neither.");
    if (!EMAIL.test(gUser)) throw new ConfigError("GMAIL_USER must be an email address.");
    return { kind: "gmail", user: gUser, appPassword: gPass.replace(/\s+/g, "") };
  }
  const key = textFrom(env, "RESEND_API_KEY");
  if (key) {
    const from = textFrom(env, "MAIL_FROM");
    if (!from) throw new ConfigError("MAIL_FROM is required with RESEND_API_KEY.");
    return { kind: "resend", apiKey: key, from };
  }
  return null;
}

/** Reads and validates every setting in one place so a bad value fails at startup, not mid-request. */
export function loadConfig(env: Env = process.env): Config {
  const model = textFrom(env, "ANTHROPIC_MODEL") ?? "claude-haiku-5-5";
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(model)) {
    throw new ConfigError("ANTHROPIC_MODEL contains characters that are not allowed.");
  }
  return {
    anthropicApiKey: textFrom(env, "ANTHROPIC_API_KEY"),
    anthropicModel: model,
    mcpToken: textFrom(env, "MCP_TOKEN"),
    weatherRateLimit: intFrom(env, "WEATHER_RATE_LIMIT", 60, 1, 10000),
    mcpRateLimit: intFrom(env, "MCP_RATE_LIMIT", 120, 1, 10000),
    aiMaxPerHour: intFrom(env, "AI_MAX_PER_HOUR", 200, 0, 100000),
    aiCacheTtlMs: intFrom(env, "AI_CACHE_TTL_SECONDS", 600, 0, 86400) * 1000,
    upstreamTimeoutMs: intFrom(env, "UPSTREAM_TIMEOUT_MS", 8000, 500, 60000),
    databaseUrl: textFrom(env, "DATABASE_URL") ?? textFrom(env, "POSTGRES_URL"),
    mail: mailFrom(env),
    appSecret: secretFrom(env, "APP_SECRET"),
    cronSecret: secretFrom(env, "CRON_SECRET"),
    adminPassword: (() => {
      const v = textFrom(env, "ADMIN_PASSWORD");
      if (v !== undefined && v.length < 10) throw new ConfigError("ADMIN_PASSWORD must be at least 10 characters.");
      return v;
    })(),
    appUrl: urlFrom(env, "APP_URL", "https://climasense-ai-theta.vercel.app"),
    subscribeRateLimit: intFrom(env, "SUBSCRIBE_RATE_LIMIT", 5, 1, 1000),
    shareRateLimit: intFrom(env, "SHARE_RATE_LIMIT", 20, 1, 1000),
  };
}
