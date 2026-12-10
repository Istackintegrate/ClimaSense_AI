import { loadConfig, type Config } from "./core/config";
import { createLogger, type Logger } from "./core/logger";
import { RateLimiter } from "./core/rateLimit";
import { ReportCache } from "./repositories/reportCache";
import { createMailer, type Mailer } from "./repositories/mailer";
import { neonQuery, postgresRepo, type SubscriberRepo } from "./repositories/subscriberRepo";
import { createSubscriptionService, type SubscriptionService } from "./services/subscriptionService";
import { createReportService } from "./services/reportService";
import { createWeatherService, type WeatherService } from "./services/weatherService";

/** Everything the request handlers need, built once per server instance. */
export interface Container {
  cfg: Config;
  log: Logger;
  weather: WeatherService;
  weatherLimiter: RateLimiter;
  mcpLimiter: RateLimiter;
  subscribeLimiter: RateLimiter;
  /** Null when email alerts are not set up (no database, no mail account or no signing secret). */
  subscriptions(): Promise<SubscriptionService | null>;
}

export interface Overrides {
  repo?: SubscriberRepo;
  mailer?: Mailer;
  now?: () => Date;
}

export function buildContainer(cfg: Config, fetchImpl: typeof fetch = fetch, over: Overrides = {}): Container {
  const log = createLogger();
  const http = { fetch: fetchImpl, timeoutMs: cfg.upstreamTimeoutMs };
  const cache = new ReportCache(cfg.aiCacheTtlMs, cfg.aiMaxPerHour);
  const report = createReportService({ cfg, http, cache, log });
  const weather = createWeatherService({ http, report });
  let subs: Promise<SubscriptionService | null> | null = null;
  const subscriptions = () =>
    (subs ??= (async () => {
      const enabled = (over.repo || cfg.databaseUrl) && (over.mailer || cfg.mail) && cfg.appSecret;
      if (!enabled) return null;
      const repo = over.repo ?? postgresRepo(await neonQuery(cfg.databaseUrl!));
      const mailer = over.mailer ?? createMailer(cfg.mail!, http);
      return createSubscriptionService({ repo, mailer, getWeather: weather.getWeather, appUrl: cfg.appUrl, appSecret: cfg.appSecret!, log, ...(over.now ? { now: over.now } : {}) });
    })());
  return {
    cfg,
    log,
    weather,
    weatherLimiter: new RateLimiter(cfg.weatherRateLimit),
    mcpLimiter: new RateLimiter(cfg.mcpRateLimit),
    subscribeLimiter: new RateLimiter(cfg.subscribeRateLimit, 3600_000),
    subscriptions,
  };
}

let shared: Container | undefined;

export function getContainer(): Container {
  shared ??= buildContainer(loadConfig());
  return shared;
}
