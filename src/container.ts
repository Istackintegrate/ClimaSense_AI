import { loadConfig, type Config } from "./core/config";
import { createLogger, type Logger } from "./core/logger";
import { RateLimiter } from "./core/rateLimit";
import { ReportCache } from "./repositories/reportCache";
import { createMailer, type Mailer } from "./repositories/mailer";
import { createClimateService, type ClimateService } from "./services/climateService";
import { memoryVisitRepo, postgresVisitRepo, type VisitRepo } from "./repositories/visitRepo";
import { createVisitService, type VisitService } from "./services/visitService";
import { reverseGeocode } from "./repositories/reverseGeocode";
import { memoryShareRepo, postgresShareRepo, type ShareRepo } from "./repositories/shareRepo";
import { neonQuery, postgresRepo, type SubscriberRepo } from "./repositories/subscriberRepo";
import { createShareService, type ShareService } from "./services/shareService";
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
  shareCreateLimiter: RateLimiter;
  climate: ClimateService;
  loginLimiter: RateLimiter;
  /** Visit counting for the admin dashboard (database in production, memory elsewhere). */
  visits(): Promise<VisitService | null>;
  /** Location sharing. Uses the database when there is one; in memory only outside production. */
  shares(): Promise<ShareService | null>;
}

export interface Overrides {
  repo?: SubscriberRepo;
  shareRepo?: ShareRepo;
  visitRepo?: VisitRepo;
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
  let visitSvc: Promise<VisitService | null> | null = null;
  const visits = () =>
    (visitSvc ??= (async () => {
      let repo = over.visitRepo;
      if (!repo && cfg.databaseUrl) repo = postgresVisitRepo(await neonQuery(cfg.databaseUrl));
      if (!repo && process.env.NODE_ENV !== "production") repo = memoryVisitRepo();
      if (!repo) return null;
      return createVisitService({ repo, salt: cfg.appSecret ?? "dev-salt", ...(over.now ? { now: over.now } : {}) });
    })());
  let shareSvc: Promise<ShareService | null> | null = null;
  const shares = () =>
    (shareSvc ??= (async () => {
      let repo = over.shareRepo;
      if (!repo && cfg.databaseUrl) repo = postgresShareRepo(await neonQuery(cfg.databaseUrl));
      if (!repo && process.env.NODE_ENV !== "production") repo = memoryShareRepo();
      if (!repo) return null;
      return createShareService({ repo, log, reverse: (lat, lon) => reverseGeocode(lat, lon, http), ...(over.now ? { now: over.now } : {}) });
    })());
  return {
    cfg,
    log,
    weather,
    weatherLimiter: new RateLimiter(cfg.weatherRateLimit),
    mcpLimiter: new RateLimiter(cfg.mcpRateLimit),
    subscribeLimiter: new RateLimiter(cfg.subscribeRateLimit, 3600_000),
    subscriptions,
    shareCreateLimiter: new RateLimiter(cfg.shareRateLimit, 3600_000),
    shares,
    climate: createClimateService(http, over.now),
    loginLimiter: new RateLimiter(10, 3600_000),
    visits,
  };
}

let shared: Container | undefined;

export function getContainer(): Container {
  shared ??= buildContainer(loadConfig());
  return shared;
}
