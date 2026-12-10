import { errors } from "../core/errors";
import type { WeatherInput, WeatherReport } from "../models/types";
import { coordinatePlace, fetchForecast, geocode, type HttpDeps } from "../repositories/openMeteo";
import { buildFacts } from "./facts";
import type { ReportService } from "./reportService";

export const DEFAULT_PLACE = "Katsina";

export interface WeatherDeps {
  http: HttpDeps;
  report: ReportService;
}

export interface WeatherService {
  getWeather(input: WeatherInput, opts?: { useAI?: boolean }): Promise<WeatherReport>;
}

export function createWeatherService(deps: WeatherDeps): WeatherService {
  return {
    async getWeather(input, opts = {}) {
      const useAI = opts.useAI ?? true;
      let place;
      if (input.lat !== undefined && input.lon !== undefined) {
        place = coordinatePlace(input.lat, input.lon);
      } else {
        const name = input.q ?? DEFAULT_PLACE;
        place = await geocode(name, deps.http);
        if (!place) throw errors.notFound(`Couldn't find a place called "${name}".`);
      }

      const forecast = await fetchForecast(place.lat, place.lon, input.units, deps.http);
      const facts = buildFacts(place, forecast, input.units);
      const report = await deps.report.build(facts, useAI);
      return { ...facts, summary: report.text, summarySource: report.source, source: "Open-Meteo" };
    },
  };
}
