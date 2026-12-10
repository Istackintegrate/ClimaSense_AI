export interface Config {
  anthropicApiKey: string | undefined;
  anthropicModel: string;
  mcpToken: string | undefined;
  weatherRateLimit: number;
  mcpRateLimit: number;
  aiMaxPerHour: number;
  aiCacheTtlMs: number;
  upstreamTimeoutMs: number;
}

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
  };
}
