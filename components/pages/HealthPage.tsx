"use client";

import { useLastPlaceWeather } from "../../hooks/useLastPlaceWeather";
import { HEALTH_RISKS, MONTHS_SHORT } from "../../src/content/calendars";
import { PAGE_TEXT } from "../../src/i18n/pages";
import { explain } from "../../src/ui/api";
import { Health } from "../Health";
import { Alerts } from "../LocalPanels";
import { Panel } from "../Panels";
import { PageIntro } from "./PageIntro";

const LEVEL = ["bg-white/[.06]", "bg-[#f59e0b]/55", "bg-[#f43f5e]/80"];

export function HealthPage() {
  const { data, error, busy, lang, search } = useLastPlaceWeather();
  const t = PAGE_TEXT[lang];
  const month = data ? Number(data.localTime.slice(5, 7)) : new Date().getMonth() + 1;
  const words = [t.low, t.some, t.high];

  return (
    <main>
      <PageIntro title={t.healthTitle} intro={t.healthIntro} lang={lang} place={data?.place} onSearch={search} />
      <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-12 sm:px-6 min-[900px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[900px]:items-start">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {error !== null && !data && (
            <p role="alert" className="m-0 rounded-xl border-l-4 border-warn bg-panel px-4 py-3">
              {explain(error, lang).message}
            </p>
          )}
          {busy && !data && <div aria-hidden="true" className="cs-skeleton h-80" />}
          {data && <Health data={data} lang={lang} />}
        </div>
        <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {data && <Alerts data={data} lang={lang} />}
          <Panel title={t.riskTitle} id="h-risks">
            <div className="relative overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-[.85rem]">
                <thead>
                  <tr>
                    <th scope="col" className="w-[38%]" />
                    {MONTHS_SHORT[lang].map((mo, i) => (
                      <th key={i} scope="col" className={`pb-2 text-center font-semibold ${i + 1 === month ? "text-sun" : "text-ink2"}`}>
                        {mo}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HEALTH_RISKS.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <th scope="row" className="py-2 pr-2 text-left text-[.8rem] font-semibold leading-tight sm:text-[.85rem]">
                        {r.name[lang]}
                      </th>
                      {r.months.map((v, i) => (
                        <td key={i} className={`px-[2px] py-2 ${i + 1 === month ? "outline outline-1 outline-sun/60" : ""}`}>
                          <span className={`block h-4 rounded-sm ${LEVEL[v]}`} title={words[v]} />
                          <span className="sr-only">{words[v]}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[.85rem] text-ink2">
              {words.map((w, i) => (
                <span key={w} className="flex items-center gap-1.5">
                  <i className={`block h-3 w-5 rounded-sm ${LEVEL[i]}`} /> {w}
                </span>
              ))}
            </div>
            <p className="m-0 mt-2 text-[.85rem] text-ink2">{t.riskNote}</p>
          </Panel>
        </aside>
      </div>
    </main>
  );
}
