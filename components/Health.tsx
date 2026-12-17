"use client";

import { useEffect, useState } from "react";
import { coldLine, groupLines, HEALTH_TEXT } from "../src/i18n/health";
import type { HealthReason, Lang, WeatherReport } from "../src/models/types";
import { MoreLink } from "./LocalPanels";

const TIP_MS = 8000;

const CHIP: Record<HealthReason, { en: string; ha: string; cls: string }> = {
  cold: { en: "Cold", ha: "Sanyi", cls: "bg-[#dbeafe] text-[#1e3a8a] dark:bg-[#172554] dark:text-[#bfdbfe]" },
  cool: { en: "Chilly", ha: "Sanyi kaɗan", cls: "bg-[#e0f2fe] text-[#075985] dark:bg-[#0c2d48] dark:text-[#bae6fd]" },
  heat: { en: "Heat", ha: "Zafi", cls: "bg-[#ffedd5] text-[#9a3412] dark:bg-[#3b1a0a] dark:text-[#fdba74]" },
  air: { en: "Dust", ha: "Ƙura", cls: "bg-[#fef3c7] text-[#854d0e] dark:bg-[#3a2a0c] dark:text-[#fde68a]" },
};

/** A heartbeat line that draws itself each time a new tip appears. */
function Pulse({ k }: { k: number }) {
  return (
    <svg key={k} viewBox="0 0 120 24" aria-hidden="true" className="h-6 w-28 text-[#e11d48]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path className="cs-pulse" d="M0 12h34l6-9 8 18 7-14 5 5h60" />
    </svg>
  );
}

export function Health({ data, lang, more = true }: { data: WeatherReport; lang: Lang; more?: boolean }) {
  const t = HEALTH_TEXT[lang];
  const h = data.local.health;
  const tips = h.tips;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [announce, setAnnounce] = useState(false);

  // Tips move on by themselves every few seconds, unless paused or the phone asks for less motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing || tips.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % tips.length), TIP_MS);
    return () => clearInterval(id);
  }, [playing, tips.length]);
  useEffect(() => setI(0), [tips.join()]);

  const go = (step: number) => {
    setAnnounce(true);
    setI((x) => (x + step + tips.length) % tips.length);
  };

  const groups = groupLines(h, lang);
  const cold = coldLine(h, data.units, lang);
  const current = tips[i % Math.max(1, tips.length)];

  return (
    <section aria-labelledby="h-health" className="cs-rise overflow-hidden rounded-3xl bg-panel">
      <div className="flex items-center justify-between gap-3 bg-[linear-gradient(120deg,#fff1f2,#eff6ff)] px-5 py-3.5 sm:px-6 dark:bg-[linear-gradient(120deg,#2a0f17,#0f1d33)]">
        <h2 id="h-health" className="m-0 flex items-center gap-2 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 text-[#e11d48]" fill="currentColor">
            <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5c3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z" />
          </svg>
          {t.title}
        </h2>
        <Pulse k={i} />
      </div>

      <div className="grid gap-4 p-5 sm:p-6">
        {h.stayIndoors.needed && (
          <div role="note" className="relative overflow-hidden rounded-xl border-2 border-[#1d4ed8] bg-[#eff6ff] p-4 text-[#0b1e4a] dark:border-[#60a5fa] dark:bg-[#0b1a33] dark:text-[#dbeafe]">
            <p className="m-0 flex items-center gap-2 text-lg font-bold">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="cs-house size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 11l9-7 9 7" />
                <path d="M5 10v10h14V10" />
                <path d="M10 20v-6h4v6" />
              </svg>
              {t.stayTitle}
            </p>
            {cold && h.stayIndoors.reasons.includes("cold") && <p className="m-0 mt-1.5 font-semibold">{cold}</p>}
            {h.stayIndoors.reasons.map((r) => (
              <p key={r} className="m-0 mt-1.5">
                {t.stay[r]}
              </p>
            ))}
          </div>
        )}

        {!h.stayIndoors.needed && cold && (
          <p className="m-0 rounded-xl bg-paper px-3 py-2.5">
            <b className="font-semibold">{t.coldLevel[h.cold.level as Exclude<typeof h.cold.level, "none">]}.</b> {cold}
          </p>
        )}

        {groups.length > 0 ? (
          <div>
            <h3 className="m-0 mb-2 text-[.95rem] font-semibold">{t.groupsTitle}</h3>
            <ul className="m-0 grid list-none gap-2.5 p-0">
              {groups.map((g, n) => (
                <li key={g.id} className="cs-rise rounded-xl border border-line px-3 py-2.5" style={{ animationDelay: `${150 + n * 80}ms` }}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{g.title}</span>
                    {h.groups
                      .find((x) => x.id === g.id)!
                      .reasons.map((r) => (
                        <span key={r} className={`rounded-full px-2 py-px text-[.75rem] font-semibold ${CHIP[r].cls}`}>
                          {CHIP[r][lang]}
                        </span>
                      ))}
                  </div>
                  <p className="m-0 mt-1 text-[.95rem] text-ink2">{g.text}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="m-0 text-[.95rem] text-ink2">{t.allClear}</p>
        )}

        {current && (
          <div className="rounded-xl bg-paper px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-[.95rem] font-semibold">{t.tipsTitle}</h3>
              <span className="text-[.8rem] text-ink2">{t.tipOf((i % tips.length) + 1, tips.length)}</span>
            </div>
            <p key={`${current}-${i}`} aria-live={announce ? "polite" : "off"} className="cs-fade m-0 mt-1.5 min-h-[3em] text-[1.02rem]">
              {t.tip[current]}
            </p>
            {tips.length > 1 && (
              <div className="mt-2 flex items-stretch gap-2">
                <button type="button" onClick={() => go(-1)} aria-label={t.previous} className="min-h-11 min-w-11 shrink-0 rounded-lg border border-line bg-panel font-semibold">
                  ‹
                </button>
                <button type="button" onClick={() => setPlaying(!playing)} aria-pressed={!playing} className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 text-[.9rem] font-semibold leading-tight sm:flex-none">
                  {playing ? t.pause : t.play}
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t.next} className="min-h-11 min-w-11 shrink-0 rounded-lg border border-line bg-panel font-semibold">
                  ›
                </button>
                <span aria-hidden="true" className="ml-auto flex items-center gap-1">
                  {tips.map((_, n) => (
                    <i key={n} className={`block size-1.5 rounded-full ${n === i % tips.length ? "bg-[#e11d48]" : "bg-line"}`} />
                  ))}
                </span>
              </div>
            )}
          </div>
        )}

        <p className="m-0 text-[.8rem] text-ink2">{t.note}</p>
        {more && <MoreLink href="/health">{lang === "ha" ? "Yadda za ka kare kanka: asma, sikila da sauransu" : "How to protect yourself: asthma, sickle cell and more"}</MoreLink>}
      </div>
    </section>
  );
}
