// ClimaSense MCP server: remote connector over Streamable HTTP (stateless JSON-RPC, no dependencies).
// Add to Claude as a custom connector with URL: https://<your-domain>/api/mcp
// Optional: set MCP_TOKEN in Vercel to require "Authorization: Bearer <token>".

const { getWeather } = require("../lib/weather");
const { rateLimit } = require("../lib/guard");

const PROTOCOL = "2025-03-26";
const SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];

const LOCATION_PROPS = {
  location: { type: "string", description: "City or place name, e.g. 'Katsina' or 'Kano, Nigeria'. Defaults to Katsina." },
  latitude: { type: "number", description: "Latitude (use with longitude instead of location)." },
  longitude: { type: "number", description: "Longitude (use with latitude instead of location)." },
  units: { type: "string", enum: ["metric", "imperial"], description: "metric = °C, km/h, mm (default). imperial = °F, mph, in." },
};

const TOOLS = [
  {
    name: "get_current_weather",
    description:
      "Get the exact live weather right now for a place: temperature, feels-like, conditions, humidity, wind, gusts, pressure, cloud cover, rain, plus today's high/low, UV, sunrise and sunset. Real measurements from Open-Meteo.",
    inputSchema: { type: "object", properties: LOCATION_PROPS },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_forecast",
    description:
      "Get the weather outlook for a place: hourly detail for the next 6 hours and a 3-day forecast (conditions, high/low, rain chance and totals, UV, sunrise/sunset).",
    inputSchema: { type: "object", properties: LOCATION_PROPS },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

function toWeatherArgs(a = {}) {
  return { q: typeof a.location === "string" ? a.location : undefined, lat: a.latitude, lon: a.longitude, units: a.units, useAI: false };
}

function currentText(d) {
  const n = d.now, u = d.units;
  return [
    `${d.place} — ${d.localTime} local (${d.timezone})`,
    `Conditions: ${n.conditions} (${n.isDay ? "day" : "night"})`,
    `Temperature: ${n.temp}${u.temp} (feels like ${n.feelsLike}${u.temp})`,
    `Humidity: ${n.humidity}%`,
    `Wind: ${n.windSpeed} ${u.speed} from ${n.windFrom}, gusts ${n.windGusts} ${u.speed}`,
    `Cloud cover: ${n.cloudCover}%   Pressure: ${n.pressure} hPa`,
    `Precipitation now: ${n.precipitationNow} ${u.precip}`,
    `Today: high ${d.days[0].high}${u.temp}, low ${d.days[0].low}${u.temp}, rain chance ${d.days[0].rainChance}%, UV max ${d.days[0].uvMax}, sunrise ${d.days[0].sunrise}, sunset ${d.days[0].sunset}`,
    `Source: Open-Meteo (live)`,
  ].join("\n");
}

function forecastText(d) {
  const u = d.units;
  const hours = d.next6.map((h) => `${h.time}  ${h.temp}${u.temp}  ${h.conditions}  rain ${h.rainChance ?? 0}%`).join("\n");
  const days = d.days
    .map((x) => `${x.date}  ${x.conditions}  ${x.high}${u.temp}/${x.low}${u.temp}  rain ${x.rainChance ?? 0}% (${x.rainTotal} ${u.precip})  UV ${x.uvMax}`)
    .join("\n");
  return `${d.place} — as of ${d.localTime} local\n\nNext 6 hours:\n${hours}\n\n3-day outlook:\n${days}\n\nSource: Open-Meteo (live)`;
}

async function callTool(name, args) {
  if (name !== "get_current_weather" && name !== "get_forecast") {
    return { code: -32602, message: `Unknown tool: ${name}` };
  }
  try {
    const d = await getWeather(toWeatherArgs(args));
    const text = name === "get_current_weather" ? currentText(d) : forecastText(d);
    return { result: { content: [{ type: "text", text }], structuredContent: d } };
  } catch (e) {
    const msg = e.status ? e.message : "Weather service unavailable. Try again shortly.";
    return { result: { isError: true, content: [{ type: "text", text: msg }] } };
  }
}

async function handleRpc(msg) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const err = (code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

  switch (method) {
    case "initialize": {
      const v = params && SUPPORTED.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOL;
      return ok({
        protocolVersion: v,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "climasense", title: "ClimaSense AI", version: "1.0.0" },
        instructions: "Use get_current_weather for exactly what the weather is right now, and get_forecast for what's coming. Report the returned numbers as-is with their units.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const r = await callTool(params && params.name, params && params.arguments);
      return r.code ? err(r.code, r.message) : ok(r.result);
    }
    default:
      if (isNotification) return null; // notifications/initialized etc.
      return err(-32601, `Method not found: ${method}`);
  }
}

module.exports = async (req, res) => {
  const h = req.headers || {};
  console.log(JSON.stringify({ mcp: true, method: req.method, url: req.url, ua: String(h["user-agent"] || "").slice(0, 80), accept: String(h.accept || "").slice(0, 80) }));
  // No CORS headers on purpose: Claude calls this server-to-server, so browsers on other sites are not allowed in.
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Use POST (Streamable HTTP)" } });
  }

  if (!rateLimit(req, res, { limit: 120 })) return;
  if (Number(req.headers && req.headers["content-length"]) > 20000) {
    return res.status(413).json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } });
  }

  const token = process.env.MCP_TOKEN;
  if (token && req.headers.authorization !== `Bearer ${token}`) {
    return res.status(401).json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unauthorized" } });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = undefined; }
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }

  const batch = Array.isArray(body);
  if (batch && body.length > 10) {
    return res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Batch too large" } });
  }
  const out = (await Promise.all((batch ? body : [body]).map(handleRpc))).filter(Boolean);
  if (out.length === 0) return res.status(202).end();
  return res.status(200).json(batch ? out : out[0]);
};

module.exports._test = { handleRpc, TOOLS };
