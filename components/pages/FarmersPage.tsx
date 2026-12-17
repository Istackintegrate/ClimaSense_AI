"use client";

import { useLastPlaceWeather } from "../../hooks/useLastPlaceWeather";
import { CROPS, FARM_PRACTICE, farmSeason, MONTHS_SHORT } from "../../src/content/calendars";
import { PAGE_TEXT } from "../../src/i18n/pages";
import { explain } from "../../src/ui/api";
import { CardRow } from "../LocalPanels";
import { Panel } from "../Panels";
import { PageIntro, Stat } from "./PageIntro";

const CELL: Record<string, string> = { p: "bg-[#8ec5ff]", g: "bg-[#5aa0e6]/60", h: "bg-[#ffd36b]", "": "bg-transparent" };

export function FarmersPage() {
  const { data, error, busy, lang, search } = useLastPlaceWeather();
  const t = PAGE_TEXT[lang];
  const month = data ? Number(data.localTime.slice(5, 7)) : new Date().getMonth() + 1;
  const f = data?.local.farm;
  const u = data?.units;
  const loss = f ? f.et0Next7 : 0;
  const gain = f ? f.rainNext7 : 0;
  const scale = Math.max(loss, gain, 1);

  return (
    <main>
      <PageIntro title={t.farmTitle} intro={t.farmIntro} lang={lang} place={data?.place} onSearch={search}>
        {f && u && (
          <div className="cs-rise mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label={t.rainPast} value={`${f.rainPast7} ${u.precip}`} />
            <Stat label={t.rainNext} value={`${f.rainNext7} ${u.precip}`} />
            <Stat label={t.cropLoss} value={`${f.et0Next7} ${u.precip}`} />
            <Stat label={t.soil} value={f.soilMoisturePct === null ? "–" : `${f.soilMoisturePct}%`} />
          </div>
        )}
      </PageIntro>

      <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-12 sm:px-6 min-[900px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-[900px]:items-start">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {error !== null && !data && (
            <p role="alert" className="m-0 rounded-xl border-l-4 border-warn bg-panel px-4 py-3">
              {explain(error, lang).message}
            </p>
          )}
          {busy && !data && <div aria-hidden="true" className="cs-skeleton h-64" />}
          {data && f && (
            <Panel title={t.decisionsTitle} id="h-field">
              <ul className="m-0 list-none p-0">
                {[f.planting, f.irrigation, f.spraying, f.drying, f.livestock].map((c, i) => (
                  <CardRow key={c.id} card={c} data={data} lang={lang} order={i} />
                ))}
              </ul>
            </Panel>
          )}

          <Panel title={t.calendarTitle} id="h-calendar">
            <div className="relative overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-[.85rem]">
                <thead>
                  <tr>
                    <th scope="col" className="w-[36%] pb-2 text-left font-semibold text-ink2" />
                    {MONTHS_SHORT[lang].map((mo, i) => (
                      <th key={i} scope="col" className={`pb-2 text-center font-semibold ${i + 1 === month ? "text-sun" : "text-ink2"}`}>
                        {mo}
                        {i + 1 === month && <span className="sr-only"> ({t.nowMonth})</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CROPS.map((c) => (
                    <tr key={c.id} className="border-t border-line">
                      <th scope="row" className="py-2 pr-2 text-left text-[.8rem] font-semibold leading-tight sm:text-[.85rem]">
                        {c.name[lang]}
                      </th>
                      {c.months.map((v, i) => (
                        <td key={i} className={`px-[2px] py-2 ${i + 1 === month ? "bg-white/5" : ""}`}>
                          <span className={`block h-3.5 rounded-sm ${CELL[v]}`} title={v === "p" ? t.planting : v === "g" ? t.growing : v === "h" ? t.harvest : ""} />
                          <span className="sr-only">{v === "p" ? t.planting : v === "g" ? t.growing : v === "h" ? t.harvest : ""}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[.85rem] text-ink2">
              <span className="flex items-center gap-1.5"><i className="block h-3 w-5 rounded-sm bg-[#8ec5ff]" /> {t.planting}</span>
              <span className="flex items-center gap-1.5"><i className="block h-3 w-5 rounded-sm bg-[#5aa0e6]/60" /> {t.growing}</span>
              <span className="flex items-center gap-1.5"><i className="block h-3 w-5 rounded-sm bg-[#ffd36b]" /> {t.harvest}</span>
            </div>
            <p className="m-0 mt-2 text-[.85rem] text-ink2">{t.calendarNote}</p>
          </Panel>
        </div>

        <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {f && u && (
            <Panel title={t.waterTitle} id="h-water">
              <div className="grid gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[.9rem]"><span>{t.rainNext}</span><b>{gain} {u.precip}</b></div>
                  <span className="block h-3 rounded-full bg-line"><i className="cs-grow-x block h-3 rounded-full bg-[#8ec5ff]" style={{ width: `${(100 * gain) / scale}%` }} /></span>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[.9rem]"><span>{t.cropLoss}</span><b>{loss} {u.precip}</b></div>
                  <span className="block h-3 rounded-full bg-line"><i className="cs-grow-x block h-3 rounded-full bg-[#ffd36b]" style={{ width: `${(100 * loss) / scale}%`, animationDelay: "150ms" }} /></span>
                </div>
                <p className="m-0 text-[1.05rem] font-semibold">
                  {t.balance}: {Math.abs(f.waterBalance7)} {u.precip} {f.waterBalance7 < 0 ? t.balanceShort : t.balanceOk}
                </p>
                <p className="m-0 text-[.85rem] text-ink2">{t.waterNote}</p>
              </div>
            </Panel>
          )}
          <Panel title={t.practiceTitle} id="h-practice">
            <ol className="m-0 grid gap-2.5 pl-5">
              {FARM_PRACTICE[lang][farmSeason(month)].map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
            <p className="m-0 mt-3 text-[.85rem] text-ink2">{t.practiceNote}</p>
          </Panel>
        </aside>
      </div>
    </main>
  );
}
