export type Units = "metric" | "imperial";
export type Lang = "en" | "ha" | "fr";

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

export type Level = "good" | "caution" | "bad";

/** A yes/no style answer. Text is produced from `reason` and `values` in each language. */
export interface Card {
  id: "laundry" | "solar" | "travel" | "outdoor" | "planting" | "spraying" | "drying" | "irrigation" | "livestock";
  level: Level;
  reason: string;
  values: Record<string, string | number>;
}

export interface AirFacts {
  usAqi: number;
  pm10: number;
  pm25: number;
  dust: number;
  level: "good" | "moderate" | "sensitive" | "unhealthy" | "very_unhealthy" | "hazardous";
  haze: "clear" | "light" | "heavy" | "very_heavy";
}

export interface HeatFacts {
  maxFeelsLike: number;
  /** Which day the warning is about: the rest of today, or tomorrow once today's sun is down. */
  day: "today" | "tomorrow";
  level: "none" | "caution" | "danger" | "extreme";
  /** Daylight stretches when it feels below 32°C, as "HH:MM" pairs, rest of today and tomorrow. */
  saferWindows: { from: string; to: string; day: "today" | "tomorrow" }[];
}

export interface FarmFacts {
  soilMoisturePct: number | null;
  rainPast7: number;
  rainNext7: number;
  planting: Card;
  spraying: Card;
  drying: Card;
  /** Water crops will lose over the next 7 days, and rain minus that loss (negative means a deficit). */
  et0Next7: number;
  waterBalance7: number;
  irrigation: Card;
  /** Temperature-humidity index for cattle, goats and poultry, at its peak in the next 24 hours. */
  livestockThi: number;
  livestock: Card;
}

export type HealthGroup = "ill" | "elderly" | "children" | "breathing" | "sickle" | "heart" | "pregnant";
export type HealthReason = "cold" | "cool" | "heat" | "air";
export type HealthTip =
  | "warm_layers" | "warm_drinks" | "cover_head" | "check_neighbours"
  | "water_often" | "shade_midday" | "light_clothes"
  | "mask_dust" | "close_windows" | "inhaler_ready"
  | "dry_skin" | "nosebleed" | "eyes_dust" | "fever_neck"
  | "mosquito_net" | "clean_water" | "see_health_worker";

export interface HealthFacts {
  /** How cold it will feel at the coldest point in the next 24 hours. */
  cold: { level: "none" | "cool" | "cold" | "very_cold" | "severe"; minFeelsLike: number; at: string; day: "today" | "tomorrow" };
  /** Shown as a banner when someone vulnerable should not go out. */
  stayIndoors: { needed: boolean; reasons: ("cold" | "heat" | "air")[] };
  groups: { id: HealthGroup; reasons: HealthReason[] }[];
  /** Tips for now and for the season, shown one at a time on the page. */
  tips: HealthTip[];
}

export interface LocalAdvice {
  air: AirFacts | null;
  heat: HeatFacts;
  cards: Card[];
  farm: FarmFacts;
  health: HealthFacts;
}

export interface WeatherReport extends WeatherFacts {
  summary: string;
  summarySource: SummarySource;
  lang: Lang;
  local: LocalAdvice;
  source: "Open-Meteo";
}

export interface RawAir {
  current: { time: string; us_aqi: number; pm10: number; pm2_5: number; dust: number };
}

/** Validated request input shared by the web API and the MCP tools. */
export interface WeatherInput {
  q?: string;
  lat?: number;
  lon?: number;
  units: Units;
  lang?: Lang;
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
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    precipitation: number[];
    visibility: number[];
    soil_moisture_0_to_1cm: (number | null)[];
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
    sunshine_duration: number[];
    shortwave_radiation_sum: number[];
    /** Reference evapotranspiration (FAO-56): water a crop loses per day. */
    et0_fao_evapotranspiration: number[];
  };
}
