import { AppError } from "../core/errors";
import type { ClimateMonth, ClimateReport } from "../models/climate";
import type { HttpDeps } from "../repositories/openMeteo";

export interface RawDaily {
  time: string[];
  temperature_2m_mean: (number | null)[];
  temperature_2m_min: (number | null)[];
  temperature_2m_max: (number | null)[];
  precipitation_sum: (number | null)[];
  et0_fao_evapotranspiration: (number | null)[];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Turns ten years of daily records into a typical year, month by month, with simple farm and health flags. */
export function summarise(d: RawDaily, lat: number, lon: number): ClimateReport {
  const acc = Array.from({ length: 12 }, () => ({ t: 0, tn: 0, tx: 0, n: 0, rain: 0, et0: 0, frost: 0, hot: 0, years: new Set<string>() }));
  d.time.forEach((day, i) => {
    const t = d.temperature_2m_mean[i], tn = d.temperature_2m_min[i], tx = d.temperature_2m_max[i];
    if (t == null || tn == null || tx == null) return;
    const a = acc[Number(day.slice(5, 7)) - 1]!;
    a.t += t; a.tn += tn; a.tx += tx; a.n++;
    a.rain += d.precipitation_sum[i] ?? 0;
    a.et0 += d.et0_fao_evapotranspiration[i] ?? 0;
    if (tn < 0) a.frost++;
    if (tx >= 35) a.hot++;
    a.years.add(day.slice(0, 4));
  });
  if (acc.some((a) => a.n === 0)) throw new AppError(502, "upstream_error", "Not enough past weather records for this place.");
  const base = acc.map((a, i) => {
    const y = a.years.size;
    return { month: i + 1, tempMean: r1(a.t / a.n), tempMin: r1(a.tn / a.n), tempMax: r1(a.tx / a.n), rain: r1(a.rain / y), et0: r1(a.et0 / y), frostDays: r1(a.frost / y), hotDays: r1(a.hot / y) };
  });
  const yearRain = base.reduce((s, m) => s + m.rain, 0);
  const months: ClimateMonth[] = base.map((m) => {
    const growing = m.tempMean >= 10;
    return {
      ...m,
      growing,
      needsWater: growing && m.rain < m.et0 * 0.5,
      frost: m.frostDays >= 2,
      heat: m.hotDays >= 5,
      wet: m.rain >= 50 && m.rain >= (yearRain / 12) * 1.4,
      mosquito: m.tempMean >= 20 && m.rain >= 60,
      cold: m.tempMin <= 5,
    };
  });
  const years = [...new Set(d.time.map((t) => t.slice(0, 4)))].sort();
  return { lat, lon, years: `${years[0]}-${years.at(-1)}`, months };
}

export interface ClimateService {
  get(lat: number, lon: number): Promise<ClimateReport>;
}

/** Past ten full years from Open-Meteo's historical archive, cached per place (to 0.1°, about 10 km) for a week. */
export function createClimateService(http: HttpDeps, now: () => Date = () => new Date()): ClimateService {
  const cache = new Map<string, { at: number; value: ClimateReport }>();
  return {
    async get(lat, lon) {
      const la = Math.round(lat * 10) / 10, lo = Math.round(lon * 10) / 10;
      const key = `${la},${lo}`;
      const hit = cache.get(key);
      if (hit && now().getTime() - hit.at < 7 * 864e5) return hit.value;
      const end = now().getUTCFullYear() - 1;
      const url =
        `https://archive-api.open-meteo.com/v1/archive?latitude=${la}&longitude=${lo}&start_date=${end - 9}-01-01&end_date=${end}-12-31` +
        "&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max,precipitation_sum,et0_fao_evapotranspiration&timezone=UTC";
      let res: Response;
      try {
        res = await http.fetch(url, { signal: AbortSignal.timeout(Math.max(http.timeoutMs, 15000)) });
      } catch {
        throw new AppError(502, "upstream_error", "The past-weather service didn't answer. Try again shortly.");
      }
      if (!res.ok) throw new AppError(502, "upstream_error", "The past-weather service had a problem. Try again shortly.");
      const body = (await res.json()) as { daily?: RawDaily };
      if (!body.daily?.time?.length) throw new AppError(502, "upstream_error", "No past weather records for this place.");
      const value = summarise(body.daily, la, lo);
      if (cache.size > 500) cache.clear();
      cache.set(key, { at: now().getTime(), value });
      return value;
    },
  };
}
