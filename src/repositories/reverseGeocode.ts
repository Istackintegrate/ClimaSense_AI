import type { HttpDeps } from "./openMeteo";

/**
 * Town, state and country for a (rounded) point, from OpenStreetMap's Nominatim. Called once per share,
 * never per page view, so it stays well inside Nominatim's usage policy. Returns null on any failure.
 */
export async function reverseGeocode(lat: number, lon: number, deps: HttpDeps): Promise<string | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=en&lat=${lat}&lon=${lon}`;
  try {
    const res = await deps.fetch(url, { signal: AbortSignal.timeout(deps.timeoutMs), headers: { "user-agent": "ClimaSense/1.0 (climasense-ai-theta.vercel.app)" } });
    if (!res.ok) return null;
    return placeFromAddress(((await res.json()) as { address?: Record<string, string> }).address);
  } catch {
    return null;
  }
}

/** "Dutsin-Ma, Katsina State, Nigeria": the nearest town (or area), the state and the country. */
export function placeFromAddress(a: Record<string, string> | undefined): string | null {
  if (!a) return null;
  const town = a.city ?? a.town ?? a.village ?? a.county ?? a.municipality ?? null;
  const parts = [town, a.state ?? a.region ?? null, a.country ?? null].filter((p): p is string => !!p && p.length <= 60);
  const unique = parts.filter((p, i) => parts.indexOf(p) === i);
  return unique.length ? unique.join(", ").slice(0, 120) : null;
}
