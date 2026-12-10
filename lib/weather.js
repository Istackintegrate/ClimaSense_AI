// ClimaSense AI - shared weather core (used by /api/weather and the MCP server).
// Flow: geocode city -> fetch live data from Open-Meteo -> AI writes the report
// using ONLY those numbers. Without ANTHROPIC_API_KEY it falls back to a
// rule-based report built from the same data.

const WMO = {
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

const describe = (code) => WMO[code] || "Unknown conditions";

const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
const compass = (deg) => COMPASS[Math.round((deg % 360) / 22.5) % 16];

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Upstream ${r.status} for ${new URL(url).hostname}`);
  return r.json();
}

async function geocode(q) {
  const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`;
  const d = await getJson(u);
  const p = d.results && d.results[0];
  if (!p) return null;
  return { name: p.name, region: p.admin1 || "", country: p.country || "", lat: p.latitude, lon: p.longitude };
}

async function reverseName(lat, lon) {
  // Open-Meteo has no reverse geocoder; label coordinates instead.
  return { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, region: "", country: "", lat, lon };
}

function forecastUrl(lat, lon, units) {
  const imperial = units === "imperial";
  const p = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,uv_index_max",
    timezone: "auto",
    forecast_days: "3",
    wind_speed_unit: imperial ? "mph" : "kmh",
    temperature_unit: imperial ? "fahrenheit" : "celsius",
    precipitation_unit: imperial ? "inch" : "mm",
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

function buildFacts(place, f, units) {
  const imperial = units === "imperial";
  const u = {
    temp: imperial ? "°F" : "°C",
    speed: imperial ? "mph" : "km/h",
    precip: imperial ? "in" : "mm",
  };
  const c = f.current;
  const d = f.daily;

  // Next 6 hours, starting from the current hour (times are local to the place).
  const hourStart = c.time.slice(0, 13);
  let i0 = f.hourly.time.findIndex((t) => t.slice(0, 13) === hourStart);
  if (i0 < 0) i0 = 0;
  const next6 = [];
  for (let i = i0 + 1; i <= i0 + 6 && i < f.hourly.time.length; i++) {
    next6.push({
      time: f.hourly.time[i].slice(11, 16),
      temp: f.hourly.temperature_2m[i],
      rainChance: f.hourly.precipitation_probability[i],
      conditions: describe(f.hourly.weather_code[i]),
    });
  }

  const days = d.time.map((date, i) => ({
    date,
    conditions: describe(d.weather_code[i]),
    high: d.temperature_2m_max[i],
    low: d.temperature_2m_min[i],
    rainChance: d.precipitation_probability_max[i],
    rainTotal: d.precipitation_sum[i],
    uvMax: d.uv_index_max[i],
    sunrise: d.sunrise[i].slice(11, 16),
    sunset: d.sunset[i].slice(11, 16),
  }));

  return {
    place: [place.name, place.region, place.country].filter(Boolean).join(", "),
    lat: place.lat,
    lon: place.lon,
    timezone: f.timezone,
    localTime: c.time.replace("T", " "),
    units: u,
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

function ruleSummary(x) {
  const n = x.now, u = x.units, today = x.days[0];
  const rainSoon = Math.max(0, ...x.next6.map((h) => h.rainChance ?? 0));
  const parts = [
    `Right now in ${x.place} (${x.localTime.slice(11)} local): ${n.conditions.toLowerCase()}, ${n.temp}${u.temp}, feels like ${n.feelsLike}${u.temp}.`,
    `Humidity ${n.humidity}%, wind ${n.windSpeed} ${u.speed} from the ${n.windFrom} (gusts ${n.windGusts} ${u.speed}), cloud cover ${n.cloudCover}%.`,
    n.precipitationNow > 0
      ? `It is raining/precipitating now: ${n.precipitationNow} ${u.precip}.`
      : `No precipitation at the moment; peak rain chance over the next 6 hours is ${rainSoon}%.`,
    `Today: high ${today.high}${u.temp}, low ${today.low}${u.temp}, rain chance up to ${today.rainChance}%, UV index up to ${today.uvMax}. Sunset ${today.sunset}.`,
  ];
  return parts.join(" ");
}

async function aiSummary(facts) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 400,
      system:
        "You are ClimaSense, a precise weather assistant. You receive live measurements as JSON. " +
        "Tell the user exactly what the weather is right now, then what to expect over the next few hours and today. " +
        "Use ONLY numbers and conditions present in the JSON, with their units; never guess or invent values. " +
        "If something is not in the data, say you don't have it. Be direct, 4-6 sentences, end with one practical tip " +
        "(umbrella, sunscreen, hydration, etc.) only if the data supports it.",
      messages: [{ role: "user", content: JSON.stringify(facts) }],
    }),
  });
  if (!r.ok) throw new Error(`Anthropic ${r.status}`);
  const j = await r.json();
  return j.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim() || null;
}

// Cost guard: cache AI reports per place for 10 min and cap AI calls per hour (per warm instance).
const aiCache = new Map();
let aiWindowStart = 0, aiCalls = 0;
const AI_TTL_MS = 10 * 60 * 1000, AI_MAX_PER_HOUR = 200;

async function cachedAiSummary(facts) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const key = `${facts.lat.toFixed(2)},${facts.lon.toFixed(2)},${facts.units.temp}`;
  const now = Date.now();
  const hit = aiCache.get(key);
  if (hit && now - hit.t < AI_TTL_MS) return hit.text;
  if (now - aiWindowStart > 3600000) { aiWindowStart = now; aiCalls = 0; }
  if (aiCalls >= AI_MAX_PER_HOUR) return null; // over budget: fall back to the rule-based report
  aiCalls++;
  const text = await aiSummary(facts);
  if (text) {
    aiCache.set(key, { t: now, text });
    if (aiCache.size > 200) aiCache.delete(aiCache.keys().next().value);
  }
  return text;
}

async function getWeather({ q, lat, lon, units, useAI = true } = {}) {
  units = units === "imperial" ? "imperial" : "metric";
  let place;
  if (lat !== undefined && lat !== null && lon !== undefined && lon !== null) {
    lat = Number(lat); lon = Number(lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw Object.assign(new Error("Invalid coordinates"), { status: 400 });
    }
    place = await reverseName(lat, lon);
  } else {
    const name = String(q || "").trim().slice(0, 100) || "Katsina";
    place = await geocode(name);
    if (!place) throw Object.assign(new Error(`Couldn't find a place called "${name}"`), { status: 404 });
  }

  const f = await getJson(forecastUrl(place.lat, place.lon, units));
  const facts = buildFacts(place, f, units);

  let summary = null, summarySource = "rules";
  if (useAI) {
    try {
      summary = await cachedAiSummary(facts);
      if (summary) summarySource = "ai";
    } catch (e) {
      console.error("AI summary failed, using rules:", e.message);
    }
  }
  if (!summary) summary = ruleSummary(facts);
  return { ...facts, summary, summarySource, source: "Open-Meteo" };
}

module.exports = { getWeather, buildFacts, ruleSummary, describe, compass };
