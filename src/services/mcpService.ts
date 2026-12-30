import { AppError } from "../core/errors";
import type { WeatherInput, WeatherReport } from "../models/types";
import { cardText, condition, direction, msg, time12, windowsText } from "../i18n/messages";
import { hour12 } from "../i18n/time";
import { coldLine, groupLines, HEALTH_TEXT } from "../i18n/health";
import { parseToolArguments } from "../schemas/weather";

export const DEFAULT_PROTOCOL = "2025-03-26";
export const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

export interface JsonRpcMessage {
  jsonrpc?: unknown;
  id?: unknown;
  method?: unknown;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface McpDeps {
  getWeather(input: WeatherInput, opts: { useAI: boolean }): Promise<WeatherReport>;
}

const LOCATION_PROPS = {
  location: { type: "string", maxLength: 100, description: "City or place name, e.g. 'Katsina' or 'Kano, Nigeria'. Defaults to Katsina." },
  latitude: { type: "number", minimum: -90, maximum: 90, description: "Latitude (use with longitude instead of location)." },
  longitude: { type: "number", minimum: -180, maximum: 180, description: "Longitude (use with latitude instead of location)." },
  units: { type: "string", enum: ["metric", "imperial"], description: "metric = °C, km/h, mm (default). imperial = °F, mph, in." },
  language: { type: "string", enum: ["en", "ha", "fr"], description: "Answer language: en = English (default), ha = Hausa, fr = French." },
};

export const TOOLS = [
  {
    name: "get_current_weather",
    description:
      "Get the exact live weather right now for a place: temperature, feels-like, conditions, humidity, wind, gusts, pressure, cloud cover, rain, plus today's high/low, UV, sunrise and sunset. Real measurements from Open-Meteo.",
    inputSchema: { type: "object", properties: LOCATION_PROPS, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_forecast",
    description:
      "Get the weather outlook for a place: hourly detail for the next 6 hours and a 3-day forecast (conditions, high/low, rain chance and totals, UV, sunrise/sunset).",
    inputSchema: { type: "object", properties: LOCATION_PROPS, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_local_advice",
    description:
      "Practical advice for the day from live readings: health (who should stay indoors in cold, heat or dust, advice for people who are ill, elderly, children, asthma, sickle cell, heart, pregnancy, seasonal health tips), heat safety with cooler hours, Harmattan dust and air quality, yes/no answers for drying clothes, outdoor work, road travel and solar panels, and farming advice (planting, spraying, drying harvest, rain last and next 7 days, soil moisture). Built for Northern Nigeria and the Sahel, works anywhere.",
    inputSchema: { type: "object", properties: LOCATION_PROPS, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

function currentText(d: WeatherReport): string {
  const n = d.now;
  const u = d.units;
  const t = d.days[0]!;
  const L = d.lang;
  const m = msg(L);
  return [
    `${d.place} — ${time12(d.localTime.slice(11, 16), L)} (${d.localTime.slice(0, 10)}, ${d.timezone})`,
    `${condition(n.conditions, L)} (${n.isDay ? "day" : "night"})`,
    `${m.ui.temperature}: ${n.temp}${u.temp} (${m.ui.feelsLike.toLowerCase()} ${n.feelsLike}${u.temp})`,
    `${m.ui.humidity}: ${n.humidity}%`,
    `${m.ui.wind}: ${m.windFrom(`${n.windSpeed} ${u.speed}`, direction(n.windFrom, L))}, ${m.gusts(`${n.windGusts} ${u.speed}`).toLowerCase()}`,
    `${m.ui.cloud}: ${n.cloudCover}%   ${m.ui.pressure}: ${n.pressure} hPa`,
    `${m.ui.rain}: ${n.precipitationNow} ${u.precip}`,
    `${m.ui.today}: ${m.ui.high.toLowerCase()} ${t.high}${u.temp}, ${m.ui.low.toLowerCase()} ${t.low}${u.temp}, ${m.chanceToday(t.rainChance ?? 0).toLowerCase()}, UV ${t.uvMax}, ${m.ui.sunrise.toLowerCase()} ${time12(t.sunrise, L)}, ${m.ui.sunset.toLowerCase()} ${time12(t.sunset, L)}`,
    `Source: Open-Meteo (live)`,
  ].join("\n");
}

function forecastText(d: WeatherReport): string {
  const u = d.units;
  const L = d.lang;
  const hours = d.next6.map((h) => `${hour12(h.time, L)}  ${h.temp}${u.temp}  ${condition(h.conditions, L)}  rain ${h.rainChance ?? 0}%`).join("\n");
  const days = d.days
    .map((x) => `${x.date}  ${condition(x.conditions, L)}  ${x.high}${u.temp}/${x.low}${u.temp}  rain ${x.rainChance ?? 0}% (${x.rainTotal} ${u.precip})  UV ${x.uvMax}`)
    .join("\n");
  return `${d.place} — as of ${time12(d.localTime.slice(11, 16), L)} local\n\nNext 6 hours:\n${hours}\n\n7-day outlook:\n${days}\n\nSource: Open-Meteo (live)`;
}

function adviceText(d: WeatherReport): string {
  const L = d.lang;
  const m = msg(L);
  const { air, heat, cards, farm } = d.local;
  const line = (c: (typeof cards)[number]) => {
    const t = cardText(c, L, d.units);
    return `- ${t.title}: ${t.verdict}. ${t.reason}`;
  };
  const out: string[] = [`${d.place} — ${time12(d.localTime.slice(11, 16), L)}`];
  out.push(`\n${m.ui.heatTitle}: ${heat.level === "none" ? "—" : m.heat.level[heat.level]}. ${m.heat.feels(`${heat.maxFeelsLike}${d.units.temp}`, heat.day)}`);
  if (heat.level !== "none") {
    out.push(heat.saferWindows.length ? m.heat.safer(windowsText(heat.saferWindows, L)) : m.heat.noSafer);
    out.push(...m.heat.tips.map((x) => `- ${x}`));
  }
  if (air) {
    out.push(`\n${m.ui.airTitle}: ${m.air.haze[air.haze]}. ${m.air.body(m.air.level[air.level], air.usAqi, air.dust)}`);
    if (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy") out.push(...m.air.tips.map((x) => `- ${x}`));
  }
  const ht = HEALTH_TEXT[L];
  const health = d.local.health;
  const hc = coldLine(health, d.units, L);
  out.push(`\n${ht.title}:`);
  if (health.stayIndoors.needed) out.push(`${ht.stayTitle.toUpperCase()}.`, ...(hc && health.stayIndoors.reasons.includes("cold") ? [hc] : []), ...health.stayIndoors.reasons.map((r) => ht.stay[r]));
  else if (hc) out.push(hc);
  out.push(...groupLines(health, L).map((g) => `- ${g.title}: ${g.text}`), ...health.tips.map((x) => `* ${ht.tip[x]}`), ht.note);
  out.push(`\n${m.ui.decisions}:`, ...cards.map(line));
  out.push(
    `\n${m.ui.farmTitle}:`,
    `${m.ui.rainPast}: ${farm.rainPast7} ${d.units.precip}. ${m.ui.rainNext}: ${farm.rainNext7} ${d.units.precip}.` +
      (farm.soilMoisturePct === null ? "" : ` ${m.ui.soil}: ${farm.soilMoisturePct}%.`),
    line(farm.planting),
    line(farm.spraying),
    line(farm.drying),
    m.ui.farmNote,
  );
  out.push("\nSource: Open-Meteo (live)");
  return out.join("\n");
}

const TOOL_TEXT: Record<string, (d: WeatherReport) => string> = {
  get_current_weather: currentText,
  get_forecast: forecastText,
  get_local_advice: adviceText,
};

type ToolOutcome = { result: unknown } | { code: number; message: string };

async function callTool(name: unknown, args: unknown, deps: McpDeps): Promise<ToolOutcome> {
  if (typeof name !== "string" || !Object.hasOwn(TOOL_TEXT, name)) {
    return { code: -32602, message: `Unknown tool: ${String(name).slice(0, 60)}` };
  }
  try {
    const input = parseToolArguments(args);
    const d = await deps.getWeather(input, { useAI: false });
    const text = TOOL_TEXT[name]!(d);
    return { result: { content: [{ type: "text", text }], structuredContent: d } };
  } catch (e) {
    // Messages from AppError are written for callers; anything else is hidden.
    const msg = e instanceof AppError ? e.message : "Weather service unavailable. Try again shortly.";
    return { result: { isError: true, content: [{ type: "text", text: msg }] } };
  }
}

function asId(id: unknown): string | number | null {
  return typeof id === "string" || typeof id === "number" ? id : null;
}

/** Handles one JSON-RPC message. Returns null for notifications, which get no reply. */
export async function handleRpc(msg: unknown, deps: McpDeps): Promise<JsonRpcResponse | null> {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } };
  }
  const { id, method, params } = msg as JsonRpcMessage;
  const isNotification = id === undefined || id === null;
  const ok = (result: unknown): JsonRpcResponse => ({ jsonrpc: "2.0", id: asId(id), result });
  const err = (code: number, message: string): JsonRpcResponse => ({ jsonrpc: "2.0", id: asId(id), error: { code, message } });

  if (typeof method !== "string") return err(-32600, "Invalid request");
  const p = (params && typeof params === "object" ? params : {}) as Record<string, unknown>;

  switch (method) {
    case "initialize": {
      const wanted = typeof p.protocolVersion === "string" ? p.protocolVersion : "";
      return ok({
        protocolVersion: SUPPORTED_PROTOCOLS.includes(wanted) ? wanted : DEFAULT_PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "climasense", title: "ClimaSense AI", version: "3.0.0" },
        instructions:
          "Use get_current_weather for exactly what the weather is right now, get_forecast for what's coming, and get_local_advice for practical decisions (heat, Harmattan dust, laundry, travel, solar, farming). Report the returned numbers as-is with their units. Times are on the 12-hour clock.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const r = await callTool(p.name, p.arguments, deps);
      return "code" in r ? err(r.code, r.message) : ok(r.result);
    }
    default:
      if (isNotification) return null;
      return err(-32601, `Method not found: ${method.slice(0, 60)}`);
  }
}
