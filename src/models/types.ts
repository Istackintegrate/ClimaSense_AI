export type Units = "metric" | "imperial";

export interface Place {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
}

export interface UnitLabels {
  temp: string;
  speed: string;
  precip: string;
}

export interface HourFact {
  time: string;
  temp: number;
  rainChance: number | null;
  conditions: string;
}

export interface DayFact {
  date: string;
  conditions: string;
  high: number;
  low: number;
  rainChance: number | null;
  rainTotal: number;
  uvMax: number;
  sunrise: string;
  sunset: string;
}

export interface NowFact {
  conditions: string;
  isDay: boolean;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windGusts: number;
  windFrom: string;
  cloudCover: number;
  pressure: number;
  precipitationNow: number;
}

export interface WeatherFacts {
  place: string;
  lat: number;
  lon: number;
  timezone: string;
  localTime: string;
  units: UnitLabels;
  now: NowFact;
  next6: HourFact[];
  days: DayFact[];
}

export type SummarySource = "ai" | "rules";

export interface WeatherReport extends WeatherFacts {
  summary: string;
  summarySource: SummarySource;
  source: "Open-Meteo";
}

/** Validated request input shared by the web API and the MCP tools. */
export interface WeatherInput {
  q?: string;
  lat?: number;
  lon?: number;
  units: Units;
}

/** The slice of the Open-Meteo forecast response that this app reads. */
export interface RawForecast {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: (number | null)[];
    weather_code: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: (number | null)[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
  };
}
