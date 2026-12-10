import type { Units, WeatherReport } from "../models/types";
import { toApiParams, type Query } from "./query";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Plain-language message and whether trying again could help. */
export function explain(status: number): { message: string; canRetry: boolean } {
  if (status === 404) return { message: "We couldn't find that place. Check the spelling or try a nearby city.", canRetry: false };
  if (status === 429) return { message: "Too many requests. Wait a minute, then tap Retry.", canRetry: true };
  if (status === 400) return { message: "That search isn't valid. Use a city name of up to 100 characters.", canRetry: false };
  return { message: "We can't reach the weather service right now. Check your connection, then tap Retry.", canRetry: true };
}

export async function fetchWeather(query: Query, units: Units, signal?: AbortSignal): Promise<WeatherReport> {
  let res: Response;
  try {
    res = await fetch(`/api/weather?${toApiParams(query, units)}`, signal ? { signal } : undefined);
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "network");
  }
  if (!res.ok) throw new ApiError(res.status, "request failed");
  return (await res.json()) as WeatherReport;
}
