import { errors } from "./errors";

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/** Rejects unknown or repeated query parameters, then returns the single value for each. */
export function strictParams(params: URLSearchParams, allowed: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of new Set(params.keys())) {
    if (!allowed.includes(key)) throw errors.validation(`Unknown parameter: ${key.slice(0, 40)}`);
    const all = params.getAll(key);
    if (all.length > 1) throw errors.validation(`Parameter "${key}" was given more than once.`);
    out[key] = all[0]!;
  }
  return out;
}

export function text(value: unknown, field: string, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw errors.validation(`"${field}" must be text.`);
  const t = value.trim();
  if (t === "") return undefined;
  if (t.length > max) throw errors.validation(`"${field}" must be at most ${max} characters.`);
  if (CONTROL_CHARS.test(t)) throw errors.validation(`"${field}" contains characters that are not allowed.`);
  return t;
}

export function number(value: unknown, field: string, min: number, max: number): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : NaN;
  if (!Number.isFinite(n)) throw errors.validation(`"${field}" must be a number.`);
  if (n < min || n > max) throw errors.validation(`"${field}" must be between ${min} and ${max}.`);
  return n;
}

export function oneOf<T extends string>(value: unknown, field: string, allowed: readonly T[], fallback: T): T {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw errors.validation(`"${field}" must be one of: ${allowed.join(", ")}.`);
  }
  return value as T;
}

export function onlyKeys(obj: Record<string, unknown>, allowed: readonly string[]): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) throw errors.validation(`Unknown field: ${key.slice(0, 40)}`);
  }
}
