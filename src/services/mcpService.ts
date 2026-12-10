import { AppError } from "../core/errors";
import type { WeatherInput, WeatherReport } from "../models/types";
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
];

function currentText(d: WeatherReport): string {
  const n = d.now;
  const u = d.units;
  const t = d.days[0]!;
  return [
    `${d.place} — ${d.localTime} local (${d.timezone})`,
    `Conditions: ${n.conditions} (${n.isDay ? "day" : "night"})`,
    `Temperature: ${n.temp}${u.temp} (feels like ${n.feelsLike}${u.temp})`,
    `Humidity: ${n.humidity}%`,
    `Wind: ${n.windSpeed} ${u.speed} from ${n.windFrom}, gusts ${n.windGusts} ${u.speed}`,
    `Cloud cover: ${n.cloudCover}%   Pressure: ${n.pressure} hPa`,
    `Precipitation now: ${n.precipitationNow} ${u.precip}`,
    `Today: high ${t.high}${u.temp}, low ${t.low}${u.temp}, rain chance ${t.rainChance ?? 0}%, UV max ${t.uvMax}, sunrise ${t.sunrise}, sunset ${t.sunset}`,
    `Source: Open-Meteo (live)`,
  ].join("\n");
}

function forecastText(d: WeatherReport): string {
  const u = d.units;
  const hours = d.next6.map((h) => `${h.time}  ${h.temp}${u.temp}  ${h.conditions}  rain ${h.rainChance ?? 0}%`).join("\n");
  const days = d.days
    .map((x) => `${x.date}  ${x.conditions}  ${x.high}${u.temp}/${x.low}${u.temp}  rain ${x.rainChance ?? 0}% (${x.rainTotal} ${u.precip})  UV ${x.uvMax}`)
    .join("\n");
  return `${d.place} — as of ${d.localTime} local\n\nNext 6 hours:\n${hours}\n\n3-day outlook:\n${days}\n\nSource: Open-Meteo (live)`;
}

type ToolOutcome = { result: unknown } | { code: number; message: string };

async function callTool(name: unknown, args: unknown, deps: McpDeps): Promise<ToolOutcome> {
  if (name !== "get_current_weather" && name !== "get_forecast") {
    return { code: -32602, message: `Unknown tool: ${String(name).slice(0, 60)}` };
  }
  try {
    const input = parseToolArguments(args);
    const d = await deps.getWeather(input, { useAI: false });
    const text = name === "get_current_weather" ? currentText(d) : forecastText(d);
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
        serverInfo: { name: "climasense", title: "ClimaSense AI", version: "2.0.0" },
        instructions:
          "Use get_current_weather for exactly what the weather is right now, and get_forecast for what's coming. Report the returned numbers as-is with their units.",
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
