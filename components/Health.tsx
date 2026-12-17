import { coldLine, groupLines, HEALTH_TEXT } from "../src/i18n/health";
import type { HealthReason, Lang, WeatherReport } from "../src/models/types";
import { MoreLink } from "./LocalPanels";

const CHIP: Record<HealthReason, { en: string; ha: string; cls: string }> = {
  cold: { en: "Cold", ha: "Sanyi", cls: "bg-[#dbeafe] text-[#1e3a8a]" },
  cool: { en: "Chilly", ha: "Sanyi kaɗan", cls: "bg-[#e0f2fe] text-[#075985]" },
  heat: { en: "Heat", ha: "Zafi", cls: "bg-[#ffedd5] text-[#9a3412]" },
  air: { en: "Dust", ha: "Ƙura", cls: "bg-[#fef3c7] text-[#854d0e]" },
};

export function Health({ data, lang, more = true }: { data: WeatherReport; lang: Lang; more?: boolean }) {
  const t = HEALTH_TEXT[lang];
  const h = data.local.health;
  const tips = h.tips;
  const groups = groupLines(h, lang);
  const cold = coldLine(h, data.units, lang);

  return (
    <>
    <section aria-labelledby="h-health" className="rounded-3xl bg-panel">
      <div className="rounded-t-3xl bg-[linear-gradient(120deg,#fff1f2,#eff6ff)] px-5 py-4 sm:px-6">
        <h2 id="h-health" className="m-0 flex items-center gap-2 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 text-[#e11d48]" fill="currentColor">
            <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5c3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z" />
          </svg>
          {t.title}
        </h2>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:p-6">
        {h.stayIndoors.needed && (
          <div role="note" className="rounded-2xl border-2 border-[#1d4ed8] bg-[#eff6ff] p-4 text-[#0b1e4a] sm:p-5">
            <p className="m-0 flex items-start gap-2 text-lg font-bold leading-snug">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
            <h3 className="m-0 mb-3 text-[1rem] font-bold">{t.groupsTitle}</h3>
            <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 sm:grid-cols-2">
              {groups.map((g) => (
                <li key={g.id} className="rounded-2xl border border-line px-3.5 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[.95rem] font-bold leading-snug">{g.title}</span>
                    {h.groups
                      .find((x) => x.id === g.id)!
                      .reasons.map((r) => (
                        <span key={r} className={`rounded-full px-2 py-px text-[.75rem] font-semibold ${CHIP[r].cls}`}>
                          {CHIP[r][lang]}
                        </span>
                      ))}
                  </div>
                  <p className="m-0 mt-1 text-[.88rem] leading-snug text-ink2">{g.text}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="m-0 text-[.95rem] text-ink2">{t.allClear}</p>
        )}

        <p className="m-0 text-[.8rem] text-ink2">{t.note}</p>
        {more && <MoreLink href="/health">{lang === "ha" ? "Yadda za ka kare kanka: asma, sikila da sauransu" : "How to protect yourself: asthma, sickle cell and more"}</MoreLink>}
      </div>
    </section>

    {tips.length > 0 && (
      <section aria-labelledby="h-tips" className="rounded-3xl bg-panel p-5 sm:p-6">
        <h2 id="h-tips" className="m-0 mb-4 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">{t.tipsListTitle}</h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3">
          {tips.map((tip) => (
            <li key={tip} className="min-w-0 rounded-2xl bg-paper p-3">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="mb-1.5 size-4 text-[#e11d48]" fill="currentColor">
                <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5c3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z" />
              </svg>
              <p className="m-0 text-[.85rem] leading-snug">{t.tip[tip]}</p>
            </li>
          ))}
        </ul>
      </section>
    )}
    </>
  );
}
