import { tr } from "../src/i18n/pick";
import Link from "next/link";
import type { ReactNode } from "react";
import { cardText, msg, windowsText } from "../src/i18n/messages";
import type { Card, Lang, Level, WeatherReport } from "../src/models/types";
import { Panel, Row } from "./Panels";

// Colour is never the only signal: every verdict also has a word and an icon shape.
const LEVEL_STYLE: Record<Level, { badge: string; icon: string }> = {
  good: { badge: "bg-[#e3f4e8] text-[#14532d] dark:bg-[#123222] dark:text-[#9be2b1]", icon: "M5 12l4 4 10-10" },
  caution: { badge: "bg-[#fff1d6] text-[#7a4a00] dark:bg-[#3a2a0c] dark:text-[#ffd68a]", icon: "M12 7v6M12 17h.01" },
  bad: { badge: "bg-[#fde4e1] text-[#8a1c12] dark:bg-[#3d1612] dark:text-[#ffb4aa]", icon: "M7 7l10 10M17 7L7 17" },
};

function Verdict({ level, text, order = 0 }: { level: Level; text: string; order?: number }) {
  const s = LEVEL_STYLE[level];
  return (
    <span className={`cs-pop inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[.85rem] font-semibold ${s.badge}`} style={{ animationDelay: `${250 + order * 110}ms` }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d={s.icon} />
      </svg>
      {text}
    </span>
  );
}

export function CardRow({ card, data, lang, order = 0 }: { card: Card; data: WeatherReport; lang: Lang; order?: number }) {
  const t = cardText(card, lang, data.units);
  return (
    <li className="border-t border-line py-3 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base font-semibold">{t.title}</h3>
        <Verdict level={card.level} text={t.verdict} order={order} />
      </div>
      <p className="m-0 mt-1 text-[.95rem] text-ink2">{t.reason}</p>
    </li>
  );
}

/** Heat and dust warnings. Shown only when there is something to act on. */
export function Alerts({ data, lang }: { data: WeatherReport; lang: Lang }) {
  const m = msg(lang);
  const { heat, air } = data.local;
  const dusty = air && (air.usAqi > 100 || air.haze === "heavy" || air.haze === "very_heavy");
  if (heat.level === "none" && !dusty) return null;
  return (
    <div className="grid gap-3">
      {heat.level !== "none" && (
        <section aria-labelledby="h-heat" className="rounded-3xl border-2 border-[#c2410c] bg-panel p-5 sm:p-6">
          <h2 id="h-heat" className="m-0 flex items-center gap-2 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="cs-thermo size-5 text-[#c2410c]" fill="currentColor">
              <path d="M12 2a3 3 0 0 0-3 3v8.3a5 5 0 1 0 6 0V5a3 3 0 0 0-3-3zm0 18a3 3 0 0 1-1-5.8V5a1 1 0 0 1 2 0v9.2A3 3 0 0 1 12 20z" />
            </svg>
            {m.heat.level[heat.level]}
          </h2>
          <p className="m-0 mt-1.5">{m.heat.feels(`${heat.maxFeelsLike}${data.units.temp}`, heat.day)}</p>
          <p className="m-0 mt-1 font-semibold">{heat.saferWindows.length ? m.heat.safer(windowsText(heat.saferWindows, lang)) : m.heat.noSafer}</p>
          <ul className="m-0 mt-2 grid gap-1 pl-5 text-[.95rem]">
            {m.heat.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}
      {air && dusty && (
        <section aria-labelledby="h-dust" className="rounded-3xl border-2 border-[#a16207] bg-panel p-5 sm:p-6">
          <h2 id="h-dust" className="m-0 flex items-center gap-2 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="cs-gust size-5 text-[#a16207]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7" />
            </svg>
            {m.air.haze[air.haze]}
          </h2>
          <p className="m-0 mt-1.5">{m.air.body(m.air.level[air.level], air.usAqi, air.dust)}</p>
          <ul className="m-0 mt-2 grid gap-1 pl-5 text-[.95rem]">
            {[...m.air.tips, m.air.drivingTip].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function Decisions({ data, lang }: { data: WeatherReport; lang: Lang }) {
  return (
    <Panel title={msg(lang).ui.decisions} id="h-decisions">
      <ul className="m-0 list-none p-0">
        {data.local.cards.map((c, i) => (
          <CardRow key={c.id} card={c} data={data} lang={lang} order={i} />
        ))}
      </ul>
    </Panel>
  );
}

/** A clear link from a home-page card to the page with the full guides. */
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-frost px-4 font-bold text-accent no-underline hover:brightness-95">
      {children}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  );
}

export function Farm({ data, lang }: { data: WeatherReport; lang: Lang }) {
  const m = msg(lang);
  const f = data.local.farm;
  const u = data.units;
  return (
    <Panel title={m.ui.farmTitle} id="h-farm">
      <dl className="m-0 mb-3">
        <Row label={m.ui.rainPast} value={`${f.rainPast7} ${u.precip}`} />
        <Row label={m.ui.rainNext} value={`${f.rainNext7} ${u.precip}`} />
        {f.soilMoisturePct !== null && <Row label={m.ui.soil} value={`${f.soilMoisturePct}%`} />}
      </dl>
      <ul className="m-0 list-none border-t border-line p-0 pt-3">
        {[f.planting, f.spraying, f.drying].map((c, i) => (
          <CardRow key={c.id} card={c} data={data} lang={lang} order={i} />
        ))}
      </ul>
      <p className="m-0 mt-2 text-[.85rem] text-ink2">{m.ui.farmNote}</p>
      <MoreLink href="/farmers">{tr(lang, "Watering, planting and solar guides", "Jagororin ban ruwa, shuka da sola", "Guides arrosage, semis et solaire")}</MoreLink>
    </Panel>
  );
}
