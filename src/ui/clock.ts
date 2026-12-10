/**
 * The live clock of the place being shown. The weather reading has its own timestamp (the provider
 * publishes a new one every 15 minutes); the clock on screen must not wait for it.
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat | null {
  let f = formatters.get(timeZone);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    } catch {
      return null;
    }
    formatters.set(timeZone, f);
  }
  return f;
}

/** "YYYY-MM-DD HH:MM" in the place's time zone, or null if the zone is unknown to this phone. */
export function placeTime(timeZone: string, now: Date): string | null {
  const f = formatter(timeZone);
  if (!f) return null;
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

function toMinutes(local: string): number {
  const [d, t] = local.split(" ");
  const [y, mo, da] = d!.split("-").map(Number);
  const [h, mi] = t!.split(":").map(Number);
  return Date.UTC(y!, mo! - 1, da!, h!, mi!) / 60000;
}

/** Whole minutes between two place-local times, never negative. */
export function minutesBetween(earlier: string, later: string): number {
  return Math.max(0, Math.round(toMinutes(later) - toMinutes(earlier)));
}
