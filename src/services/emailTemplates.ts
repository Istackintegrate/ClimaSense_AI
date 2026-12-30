import { cardText, condition, msg, windowsText } from "../i18n/messages";
import { time12 } from "../i18n/time";
import type { Email } from "../repositories/mailer";
import type { Lang, WeatherReport } from "../models/types";
import { coldLine, groupLines, HEALTH_TEXT } from "../i18n/health";
import { dateLabel, rd } from "../ui/format";

type Body = Omit<Email, "to" | "headers">;

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Every value placed in HTML goes through this, so a place name can never inject markup. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]!);

const T = {
  en: {
    confirmSubject: "Confirm your ClimaSense morning weather",
    confirmIntro: (place: string, at: string) => `Tap the button to get the weather for ${place} by email every morning at about ${at}.`,
    confirmButton: "Confirm my subscription",
    confirmIgnore: "If you didn't ask for this, ignore this email and nothing will be sent. The link works for 48 hours.",
    alreadySubject: "You're already getting ClimaSense morning weather",
    alreadyBody: (place: string) => `This address already gets the morning weather for ${place}. To change the place or time, unsubscribe below and sign up again.`,
    unsubscribe: "Unsubscribe",
    openSite: "Open ClimaSense",
    footer: "You get this because you signed up on ClimaSense. Weather from Open-Meteo.",
    morningSubject: (place: string, t: string, cond: string, alert: string | null) => `${place}: ${t}, ${cond}${alert ? ` · ${alert}` : ""}`,
    goodMorning: (place: string, day: string) => `Good morning. Here is the weather for ${place}, ${day}.`,
    farm: "For farmers",
  },
  ha: {
    confirmSubject: "Tabbatar da yanayin safiya na ClimaSense",
    confirmIntro: (place: string, at: string) => `Danna maɓallin don samun yanayin ${place} ta imel kowace safiya da misalin ${at}.`,
    confirmButton: "Tabbatar da rajista",
    confirmIgnore: "Idan ba kai ne ka nema ba, ka yi watsi da wannan imel ɗin, ba za a turo komai ba. Hanyar tana aiki na awa 48.",
    alreadySubject: "Kana samun yanayin safiya na ClimaSense tuni",
    alreadyBody: (place: string) => `Wannan adireshin yana samun yanayin safiya na ${place} tuni. Don canza wuri ko lokaci, cire rajista a ƙasa sannan ka sake yin rajista.`,
    unsubscribe: "Cire rajista",
    openSite: "Buɗe ClimaSense",
    footer: "Kana samun wannan saboda ka yi rajista a ClimaSense. Bayanan yanayi daga Open-Meteo.",
    morningSubject: (place: string, t: string, cond: string, alert: string | null) => `${place}: ${t}, ${cond}${alert ? ` · ${alert}` : ""}`,
    goodMorning: (place: string, day: string) => `Barka da safiya. Ga yanayin ${place}, ${day}.`,
    farm: "Don manoma",
  },
  fr: {
    confirmSubject: "Confirmez votre météo du matin ClimaSense",
    confirmIntro: (place: string, at: string) => `Touchez le bouton pour recevoir la météo de ${place} par e-mail chaque matin vers ${at}.`,
    confirmButton: "Confirmer mon abonnement",
    confirmIgnore: "Si vous n'avez rien demandé, ignorez cet e-mail : rien ne sera envoyé. Le lien est valable 48 heures.",
    alreadySubject: "Vous recevez déjà la météo du matin ClimaSense",
    alreadyBody: (place: string) => `Cette adresse reçoit déjà la météo du matin pour ${place}. Pour changer de lieu ou d'heure, désabonnez-vous ci-dessous puis réinscrivez-vous.`,
    unsubscribe: "Se désabonner",
    openSite: "Ouvrir ClimaSense",
    footer: "Vous recevez ceci car vous vous êtes inscrit sur ClimaSense. Météo fournie par Open-Meteo.",
    morningSubject: (place: string, t: string, cond: string, alert: string | null) => `${place} : ${t}, ${cond}${alert ? ` · ${alert}` : ""}`,
    goodMorning: (place: string, day: string) => `Bonjour. Voici la météo pour ${place}, ${day}.`,
    farm: "Pour les agriculteurs",
  },
} as const;

function layout(lang: Lang, inner: string, foot: string): string {
  return `<!doctype html><html lang="${lang}"><body style="margin:0;background:#f2f5f9;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#122033">
<div style="max-width:560px;margin:0 auto;padding:20px">
<div style="background:#1b4e8c;color:#fff;border-radius:16px 16px 0 0;padding:16px 20px;font-weight:600;font-size:18px">ClimaSense</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:20px;font-size:16px;line-height:1.55">${inner}</div>
<p style="font-size:13px;color:#4a5a6e;margin:14px 4px">${foot}</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#1b4e8c;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">${esc(label)}</a></p>`;

export function confirmEmail(lang: Lang, place: string, hour: number, link: string): Body {
  const t = T[lang];
  const at = time12(`${String(hour).padStart(2, "0")}:00`, lang);
  return {
    subject: t.confirmSubject,
    text: `${t.confirmIntro(place, at)}\n\n${t.confirmButton}: ${link}\n\n${t.confirmIgnore}`,
    html: layout(lang, `<p>${esc(t.confirmIntro(place, at))}</p>${button(link, t.confirmButton)}<p style="color:#4a5a6e;font-size:14px">${esc(t.confirmIgnore)}</p>`, esc(t.footer)),
  };
}

export function alreadyEmail(lang: Lang, place: string, unsubscribeLink: string): Body {
  const t = T[lang];
  return {
    subject: t.alreadySubject,
    text: `${t.alreadyBody(place)}\n\n${t.unsubscribe}: ${unsubscribeLink}`,
    html: layout(lang, `<p>${esc(t.alreadyBody(place))}</p>${button(unsubscribeLink, t.unsubscribe)}`, esc(t.footer)),
  };
}

const LEVEL_MARK = { good: "✔", caution: "!", bad: "✖" } as const;

export function morningEmail(d: WeatherReport, lang: Lang, place: string, siteLink: string, unsubscribeLink: string): Body {
  const t = T[lang];
  const m = msg(lang);
  const u = d.units;
  const cond = condition(d.now.conditions, lang);
  const { heat, air, cards, farm } = d.local;
  const dusty = air && (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy");

  const alerts: { title: string; lines: string[] }[] = [];
  if (heat.level !== "none") {
    alerts.push({
      title: m.heat.level[heat.level],
      lines: [m.heat.feels(`${heat.maxFeelsLike}${u.temp}`, heat.day), heat.saferWindows.length ? m.heat.safer(windowsText(heat.saferWindows, lang)) : m.heat.noSafer, ...m.heat.tips.slice(0, 2)],
    });
  }
  if (air && dusty) alerts.push({ title: m.air.haze[air.haze], lines: [m.air.body(m.air.level[air.level], air.usAqi, air.dust), ...m.air.tips.slice(0, 2)] });

  const decisions = [...cards, farm.planting, farm.spraying].map((c) => ({ c, txt: cardText(c, lang, u) }));
  const ht = HEALTH_TEXT[lang];
  const health = d.local.health;
  const healthCold = coldLine(health, u, lang);
  const healthLines = [
    ...(health.stayIndoors.needed ? [`${ht.stayTitle}.`, ...(healthCold && health.stayIndoors.reasons.includes("cold") ? [healthCold] : []), ...health.stayIndoors.reasons.map((r) => ht.stay[r])] : healthCold ? [healthCold] : []),
    ...groupLines(health, lang).slice(0, 4).map((g) => `${g.title}: ${g.text}`),
    ...health.tips.slice(0, 2).map((x) => ht.tip[x]),
  ];
  const headline = alerts[0]?.title ?? null;
  const subject = t.morningSubject(place, `${rd(d.now.temp)}${u.temp}`, cond.toLowerCase(), headline);
  const day = dateLabel(d.localTime.slice(0, 10), lang, true);
  const sunrise = `${m.ui.sunrise} ${time12(d.days[0]!.sunrise, lang)}, ${m.ui.sunset.toLowerCase()} ${time12(d.days[0]!.sunset, lang)}`;

  const text = [
    t.goodMorning(place, day),
    "",
    d.summary,
    "",
    ...alerts.flatMap((a) => [`⚠ ${a.title}`, ...a.lines.map((l) => `- ${l}`), ""]),
    `${ht.title}:`,
    ...healthLines.map((l) => `- ${l}`),
    "",
    `${m.ui.decisions}:`,
    ...decisions.map(({ c, txt }) => `${LEVEL_MARK[c.level]} ${txt.title}: ${txt.verdict}. ${txt.reason}`),
    "",
    sunrise,
    "",
    `${t.openSite}: ${siteLink}`,
    `${t.unsubscribe}: ${unsubscribeLink}`,
  ].join("\n");

  const color = { good: "#14532d", caution: "#7a4a00", bad: "#8a1c12" } as const;
  const html = layout(
    lang,
    `<p style="margin:0 0 4px;color:#4a5a6e">${esc(t.goodMorning(place, day))}</p>
<p style="margin:0;font-size:40px;font-weight:300;line-height:1.1">${rd(d.now.temp)}${esc(u.temp)}</p>
<p style="margin:2px 0 14px;font-size:18px">${esc(cond)} · ${esc(m.ui.high)} ${rd(d.days[0]!.high)}° · ${esc(m.ui.low)} ${rd(d.days[0]!.low)}°</p>
<p style="margin:0 0 16px">${esc(d.summary)}</p>
${alerts
  .map(
    (a) => `<div style="border:2px solid #c2410c;border-radius:12px;padding:12px 14px;margin:0 0 12px"><p style="margin:0 0 6px;font-weight:600">${esc(a.title)}</p>${a.lines
      .map((l) => `<p style="margin:0 0 4px;font-size:15px">${esc(l)}</p>`)
      .join("")}</div>`,
  )
  .join("")}
<div style="border:2px solid ${health.stayIndoors.needed ? "#1d4ed8" : "#e5e7eb"};border-radius:12px;padding:12px 14px;margin:0 0 12px;background:${health.stayIndoors.needed ? "#eff6ff" : "#fff"}"><p style="margin:0 0 6px;font-weight:600">&#10084; ${esc(ht.title)}</p>${healthLines
      .map((l, n) => `<p style="margin:0 0 4px;font-size:15px${n === 0 && health.stayIndoors.needed ? ";font-weight:700" : ""}">${esc(l)}</p>`)
      .join("")}<p style="margin:6px 0 0;font-size:12px;color:#4a5a6e">${esc(ht.note)}</p></div>
<p style="margin:16px 0 6px;font-weight:600">${esc(m.ui.decisions)}</p>
${decisions
  .map(
    ({ c, txt }) => `<p style="margin:0 0 8px;font-size:15px"><b>${esc(txt.title)}</b> <span style="color:${color[c.level]};font-weight:600">${LEVEL_MARK[c.level]} ${esc(txt.verdict)}</span><br><span style="color:#4a5a6e">${esc(txt.reason)}</span></p>`,
  )
  .join("")}
<p style="margin:14px 0 0;font-size:14px;color:#4a5a6e">${esc(sunrise)}</p>
${button(siteLink, t.openSite)}`,
    `${esc(t.footer)} <a href="${esc(unsubscribeLink)}" style="color:#4a5a6e">${esc(t.unsubscribe)}</a>`,
  );
  return { subject, text, html };
}
