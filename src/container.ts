import { loadConfig, type Config } from "./core/config";
import { createLogger, type Logger } from "./core/logger";
import { RateLimiter } from "./core/rateLimit";
import { ReportCache } from "./repositories/reportCache";
import { createReportService } from "./services/reportService";
import { createWeatherService, type WeatherService } from "./services/weatherService";

/** Everything the request handlers need, built once per server instance. */
export interface Container {
  cfg: Config;
  log: Logger;
  weather: WeatherService;
  weatherLimiter: RateLimiter;
  mcpLimiter: RateLimiter;
}

export function buildContainer(cfg: Config, fetchImpl: typeof fetch = fetch): Container {
  const log = createLogger();
  const http = { fetch: fetchImpl, timeoutMs: cfg.upstreamTimeoutMs };
  const cache = new ReportCache(cfg.aiCacheTtlMs, cfg.aiMaxPerHour);
  const report = createReportService({ cfg, http, cache, log });
  return {
    cfg,
    log,
    weather: createWeatherService({ http, report }),
    weatherLimiter: new RateLimiter(cfg.weatherRateLimit),
    mcpLimiter: new RateLimiter(cfg.mcpRateLimit),
  };
}

let shared: Container | undefined;

export function getContainer(): Container {
  shared ??= buildContainer(loadConfig());
  return shared;
}
