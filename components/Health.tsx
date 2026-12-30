import { tr } from "../src/i18n/pick";
import { coldLine, groupLines, HEALTH_TEXT } from "../src/i18n/health";
import type { HealthReason, HealthTip, Lang, WeatherReport } from "../src/models/types";
import { MoreLink } from "./LocalPanels";

const CHIP: Record<HealthReason, { en: string; ha: string; fr: string; cls: string }> = {
  cold: { en: "Cold", ha: "Sanyi", fr: "Froid", cls: "bg-[#dbeafe] text-[#1e3a8a]" },
  cool: { en: "Chilly", ha: "Sanyi kaɗan", fr: "Fraîcheur", cls: "bg-[#e0f2fe] text-[#075985]" },
  heat: { en: "Heat", ha: "Zafi", fr: "Chaleur", cls: "bg-[#ffedd5] text-[#9a3412]" },
  air: { en: "Dust", ha: "Ƙura", fr: "Poussière", cls: "bg-[#fef3c7] text-[#854d0e]" },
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
        {more && <MoreLink href="/health">{tr(lang, "How to protect yourself: asthma, sickle cell and more", "Yadda za ka kare kanka: asma, sikila da sauransu", "Comment vous protéger : asthme, drépanocytose et plus")}</MoreLink>}
      </div>
    </section>

    {tips.length > 0 && <TipsCard tips={tips} lang={lang} place={data.place} title={t.tipsListTitle} text={t.tip} />}
    </>
  );
}

type Topic = "warm" | "water" | "heat" | "dust" | "skin" | "care" | "rain" | "clinic";

/** Each tip belongs to a topic with its own colour and picture, so the list can be scanned at a glance. */
const TIP_TOPIC: Record<HealthTip, Topic> = {
  warm_layers: "warm", warm_drinks: "warm", cover_head: "warm",
  water_often: "water", clean_water: "water",
  shade_midday: "heat", light_clothes: "heat",
  mask_dust: "dust", close_windows: "dust", inhaler_ready: "dust", eyes_dust: "dust",
  dry_skin: "skin", nosebleed: "skin",
  check_neighbours: "care",
  mosquito_net: "rain",
  fever_neck: "clinic", see_health_worker: "clinic",
};

const TOPICS: Record<Topic, { en: string; ha: string; fr: string; tile: string; badge: string; label: string; icon: string }> = {
  warm: { en: "Keep warm", ha: "Ji ɗumi", fr: "Restez au chaud", tile: "border-[#bfdbfe] bg-[#eff6ff]", badge: "bg-[#2563eb] text-white", label: "text-[#1d4ed8]", icon: "M12 3v10.5M12 3a2 2 0 0 1 2 2v8.3a4 4 0 1 1-4 0V5a2 2 0 0 1 2-2zM12 17.5v.01" },
  water: { en: "Drink water", ha: "Sha ruwa", fr: "Buvez de l'eau", tile: "border-[#a5f3fc] bg-[#ecfeff]", badge: "bg-[#0e7490] text-white", label: "text-[#0e7490]", icon: "M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" },
  heat: { en: "Beat the heat", ha: "Guji zafi", fr: "Contre la chaleur", tile: "border-[#fed7aa] bg-[#fff7ed]", badge: "bg-[#c2410c] text-white", label: "text-[#c2410c]", icon: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" },
  dust: { en: "Dust and breathing", ha: "Ƙura da numfashi", fr: "Poussière et respiration", tile: "border-[#fde68a] bg-[#fffbeb]", badge: "bg-[#a16207] text-white", label: "text-[#92400e]", icon: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" },
  skin: { en: "Dry air", ha: "Busasshiyar iska", fr: "Air sec", tile: "border-[#fbcfe8] bg-[#fdf2f8]", badge: "bg-[#be185d] text-white", label: "text-[#be185d]", icon: "M12 21c4-3 7-6.5 7-10.5A7 7 0 0 0 5 10.5C5 14.5 8 18 12 21zM9.5 10.5c.5-1.2 1.5-2 2.5-2" },
  care: { en: "Look out for others", ha: "Kula da juna", fr: "Veillez sur les autres", tile: "border-[#ddd6fe] bg-[#f5f3ff]", badge: "bg-[#6d28d9] text-white", label: "text-[#6d28d9]", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 2.7-5 6-5s6 2 6 5m-2-4.6c1-.3 2.3-.4 4-.4 3.3 0 6 2 6 5" },
  rain: { en: "Rainy season", ha: "Damina", fr: "Saison des pluies", tile: "border-[#bbf7d0] bg-[#f0fdf4]", badge: "bg-[#15803d] text-white", label: "text-[#15803d]", icon: "M7 15a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 5.5a4.5 4.5 0 0 1 .5 9H7zM8 19l-1 2M12 19l-1 2M16 19l-1 2" },
  clinic: { en: "When to see a health worker", ha: "Lokacin zuwa asibiti", fr: "Quand consulter un agent de santé", tile: "border-[#fecaca] bg-[#fef2f2]", badge: "bg-[#dc2626] text-white", label: "text-[#b91c1c]", icon: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" },
};
const ORDER: Topic[] = ["warm", "heat", "water", "dust", "skin", "rain", "care", "clinic"];

/** Today's health tips as colourful topic tiles (keep warm, water, dust...), with the "see a health worker" tile last and full width. */
function TipsCard({ tips, lang, place, title, text }: { tips: HealthTip[]; lang: Lang; place: string; title: string; text: Record<HealthTip, string> }) {
  // One tile per topic, holding all of that topic's tips; topics in a fixed order, health-worker advice last.
  const groups = ORDER.map((topic) => [topic, tips.filter((tip) => TIP_TOPIC[tip] === topic)] as const).filter(([, list]) => list.length > 0);
  const town = place.split(",")[0];
  const sub = tr(lang, `${tips.length} tips picked for today's weather in ${town}`, `Shawarwari ${tips.length} da aka zaɓa don yanayin ${town} a yau`, `${tips.length} conseils choisis pour la météo du jour à ${town}`);
  return (
    <section aria-labelledby="h-tips" className="rounded-3xl bg-panel">
      <div className="flex items-center gap-3.5 rounded-t-3xl bg-[linear-gradient(120deg,#fff1f2,#eff6ff)] px-5 py-4 sm:px-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#e11d48] text-white shadow-[0_8px_18px_-8px_rgba(225,29,72,.7)]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="currentColor">
            <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5c3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z" />
          </svg>
        </span>
        <div className="min-w-0">
          <h2 id="h-tips" className="m-0 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">{title}</h2>
          <p className="m-0 mt-0.5 text-[.88rem] text-ink2">{sub}</p>
        </div>
      </div>
      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-5 sm:grid-cols-2 sm:p-6">
        {groups.map(([topic, list]) => {
          const k = TOPICS[topic];
          return (
            <li key={topic} className={`min-w-0 rounded-2xl border p-4 ${k.tile} ${topic === "clinic" ? "sm:col-span-2" : ""}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${k.badge}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={k.icon} />
                  </svg>
                </span>
                <h3 className={`m-0 text-[1rem] font-bold leading-snug ${k.label}`}>{k[lang]}</h3>
              </div>
              <ul className="m-0 mt-3 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
                {list.map((tip) => (
                  <li key={tip} className="flex gap-2.5 text-[.92rem] leading-snug text-ink">
                    <span aria-hidden="true" className={`mt-[.45em] size-2 shrink-0 rounded-full ${k.badge.split(" ")[0]}`} />
                    <span className="min-w-0">{text[tip]}</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
