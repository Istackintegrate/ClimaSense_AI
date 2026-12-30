import { tr } from "../i18n/pick";
import { cardText, condition, msg, windowsText } from "../i18n/messages";
import type { Lang, WeatherReport } from "../models/types";
import { rd, shortPlace } from "./format";
import { coldLine, HEALTH_TEXT } from "../i18n/health";

/** The few lines worth sending to a friend: now, any warning, and today's yes/no answers. */
export function shareText(d: WeatherReport, lang: Lang, label: string, link: string): string {
  const m = msg(lang);
  const lines = [`${shortPlace(label)}: ${rd(d.now.temp)}${d.units.temp}, ${condition(d.now.conditions, lang).toLowerCase()} (${m.ui.feelsLike.toLowerCase()} ${rd(d.now.feelsLike)}°)`];
  const { heat, air } = d.local;
  if (heat.level !== "none") lines.push(`${m.heat.level[heat.level]}. ${heat.saferWindows.length ? m.heat.safer(windowsText(heat.saferWindows, lang)) : m.heat.noSafer}`);
  if (air && (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy")) lines.push(`${m.air.haze[air.haze]}. ${m.air.tips[0]}`);
  const hs = d.local.health;
  if (hs.stayIndoors.needed) {
    const cl = coldLine(hs, d.units, lang);
    lines.push(`${HEALTH_TEXT[lang].stayTitle}${cl && hs.stayIndoors.reasons.includes("cold") ? `: ${cl}` : "."}`);
  }
  for (const c of d.local.cards.slice(0, 3)) {
    const t = cardText(c, lang, d.units);
    lines.push(`${t.title}: ${t.verdict}`);
  }
  lines.push(`ClimaSense ${link}`);
  return lines.join("\n");
}

/** What the Listen button reads: the report, then any warning, then the decisions. */
export function speechText(d: WeatherReport, lang: Lang): string {
  const m = msg(lang);
  const parts = [d.summary];
  const { heat, air } = d.local;
  if (heat.level !== "none") parts.push(`${m.heat.level[heat.level]}. ${heat.saferWindows.length ? m.heat.safer(windowsText(heat.saferWindows, lang)) : m.heat.noSafer}`);
  if (air && (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy")) parts.push(`${m.air.haze[air.haze]}. ${m.air.tips.join(" ")}`);
  const hs = d.local.health;
  if (hs.stayIndoors.needed) {
    const cl = coldLine(hs, d.units, lang);
    parts.push(`${HEALTH_TEXT[lang].stayTitle}.`, ...(cl && hs.stayIndoors.reasons.includes("cold") ? [cl] : []), ...hs.stayIndoors.reasons.map((r) => HEALTH_TEXT[lang].stay[r]));
  }
  for (const c of d.local.cards) {
    const t = cardText(c, lang, d.units);
    parts.push(`${t.title}: ${t.verdict}. ${t.reason}`);
  }
  // Read units as words so speech engines do not spell them out.
  return parts
    .join(" ")
    .replace(/°C/g, tr(lang, " degrees", " digiri", " degrés"))
    .replace(/°F/g, tr(lang, " degrees Fahrenheit", " digiri F", " degrés Fahrenheit"))
    .replace(/km\/h/g, tr(lang, " kilometres per hour", " kilomita a awa", " kilomètres par heure"))
    .replace(/µg\/m³/g, "");
}

/** Only links built here: the WhatsApp share address with the text encoded. */
export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
