import type { DayFact, HourFact, Place, RawForecast, Units, WeatherFacts } from "../models/types";

const WMO: Record<number, string> = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Depositing rime fog",
  51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
  56: "Light freezing drizzle", 57: "Dense freezing drizzle",
  61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
  66: "Light freezing rain", 67: "Heavy freezing rain",
  71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
  85: "Slight snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail",
};

export function describe(code: number): string {
  return WMO[code] ?? "Unknown conditions";
}

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

export function compass(deg: number): string {
  const i = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return COMPASS[i]!;
}

/** Turns the raw provider response into the plain facts the rest of the app (and the AI) is allowed to use. */
export function buildFacts(place: Place, f: RawForecast, units: Units): WeatherFacts {
  const imperial = units === "imperial";
  const c = f.current;
  const d = f.daily;

  // Next 6 hours, starting after the current hour (provider times are local to the place).
  const hourStart = c.time.slice(0, 13);
  let i0 = f.hourly.time.findIndex((t) => t.slice(0, 13) === hourStart);
  if (i0 < 0) i0 = 0;
  const next6: HourFact[] = [];
  for (let i = i0 + 1; i <= i0 + 6 && i < f.hourly.time.length; i++) {
    next6.push({
      time: f.hourly.time[i]!.slice(11, 16),
      temp: f.hourly.temperature_2m[i]!,
      rainChance: f.hourly.precipitation_probability[i] ?? null,
      conditions: describe(f.hourly.weather_code[i]!),
    });
  }

  const today = c.time.slice(0, 10);
  let t0 = d.time.indexOf(today);
  if (t0 < 0) t0 = 0;
  const days: DayFact[] = d.time.slice(t0, t0 + 3).map((date, j) => {
    const i = t0 + j;
    return {
    date,
    conditions: describe(d.weather_code[i]!),
    high: d.temperature_2m_max[i]!,
    low: d.temperature_2m_min[i]!,
    rainChance: d.precipitation_probability_max[i] ?? null,
    rainTotal: d.precipitation_sum[i]!,
    uvMax: d.uv_index_max[i]!,
    sunrise: d.sunrise[i]!.slice(11, 16),
    sunset: d.sunset[i]!.slice(11, 16),
    };
  });

  return {
    place: [place.name, place.region, place.country].filter(Boolean).join(", "),
    lat: place.lat,
    lon: place.lon,
    timezone: f.timezone,
    localTime: c.time.replace("T", " "),
    units: {
      temp: imperial ? "°F" : "°C",
      speed: imperial ? "mph" : "km/h",
      precip: imperial ? "in" : "mm",
    },
    now: {
      conditions: describe(c.weather_code),
      isDay: !!c.is_day,
      temp: c.temperature_2m,
      feelsLike: c.apparent_temperature,
      humidity: c.relative_humidity_2m,
      windSpeed: c.wind_speed_10m,
      windGusts: c.wind_gusts_10m,
      windFrom: compass(c.wind_direction_10m),
      cloudCover: c.cloud_cover,
      pressure: c.pressure_msl,
      precipitationNow: c.precipitation,
    },
    next6,
    days,
  };
}
