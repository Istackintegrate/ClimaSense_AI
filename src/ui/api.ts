import { msg } from "../i18n/messages";
import type { Lang, Units, WeatherReport } from "../models/types";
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
export function explain(status: number, lang: Lang = "en"): { message: string; canRetry: boolean } {
  const e = msg(lang).errors;
  if (status === 404) return { message: e.notFound, canRetry: false };
  if (status === 429) return { message: e.tooMany, canRetry: true };
  if (status === 400) return { message: e.invalid, canRetry: false };
  return { message: e.other, canRetry: true };
}

export async function fetchWeather(query: Query, units: Units, lang: Lang, signal?: AbortSignal): Promise<WeatherReport> {
  let res: Response;
  try {
    res = await fetch(`/api/weather?${toApiParams(query, units, lang)}`, signal ? { signal } : undefined);
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "network");
  }
  if (!res.ok) throw new ApiError(res.status, "request failed");
  return (await res.json()) as WeatherReport;
}
