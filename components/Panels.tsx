import type { ReactNode } from "react";
import { condition, direction, msg } from "../src/i18n/messages";
import { parts, time12 } from "../src/i18n/time";
import type { DayFact, HourFact, Lang, WeatherReport } from "../src/models/types";
import { dayName, rd, uvLabel, windArrowDegrees } from "../src/ui/format";

export function Panel({ title, id, children, className = "" }: { title: string; id: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`rounded-3xl bg-panel p-5 sm:p-6 ${className}`}>
      <h2 id={id} className="m-0 mb-4 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Report({ data, lang, onRefresh, tools }: { data: WeatherReport; lang: Lang; onRefresh(): void; tools?: ReactNode }) {
  const m = msg(lang);
  return (
    <section id="report" aria-labelledby="h-report" className="rounded-3xl border-t-4 border-accent bg-panel p-5 sm:p-6">
      <h2 id="h-report" className="m-0 mb-2.5 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {m.ui.inShort}
      </h2>
      <p lang={data.lang} className="cs-fade m-0 max-w-[62ch] text-[1.2rem] leading-[1.6]">
        {data.summary}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[.875rem] text-ink2">
        <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-semibold text-ink" title={data.summarySource === "ai" ? m.ui.aiTitle : m.ui.autoTitle}>
          {data.summarySource === "ai" ? m.ui.aiReport : m.ui.autoReport}
        </span>
        <span>{m.readingAt(time12(data.localTime.slice(11, 16), lang))}</span>
        <button type="button" onClick={onRefresh} className="min-h-11 border-0 bg-transparent px-1 font-semibold text-accent underline underline-offset-[3px]">
          {m.ui.refresh}
        </button>
      </div>
      {tools}
    </section>
  );
}

export function HourlyStrip({ hours, lang }: { hours: HourFact[]; lang: Lang }) {
  const m = msg(lang);
  const temps = hours.map((h) => h.temp);
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const span = hi - lo || 1;
  return (
    <Panel title={m.ui.next6} id="h-hours">
      <div className="@container">
        <ol className="m-0 grid list-none grid-cols-3 gap-x-1 gap-y-4 p-0 text-center @min-[18rem]:grid-cols-6">
          {hours.map((h) => {
            const rain = h.rainChance ?? 0;
            const p = parts(h.time, lang);
            return (
              <li key={h.time} className="grid min-w-0 justify-items-center gap-1.5 text-[.875rem]">
                <span className="sr-only">{`${time12(h.time, lang)}: ${rd(h.temp)}°, ${condition(h.conditions, lang).toLowerCase()}, ${m.rainChanceSr(rain)}`}</span>
                <span aria-hidden="true" className="grid leading-tight text-ink2">
                  <span>{p.m === "00" ? p.h : `${p.h}:${p.m}`}</span>
                  <span className="text-[.7rem]">{p.period}</span>
                </span>
                <span aria-hidden="true" className="text-base font-semibold">
                  {rd(h.temp)}°
                </span>
                <span aria-hidden="true" className="flex h-[84px] w-full items-end justify-center">
                  <i
                    data-bar
                    className="cs-grow-y block w-full max-w-[26px] rounded-t-lg rounded-b bg-accent opacity-85"
                    style={{ height: `${(18 + (62 * (h.temp - lo)) / span).toFixed(0)}px`, animationDelay: `${hours.indexOf(h) * 70}ms` }}
                  />
                </span>
                <span aria-hidden="true" className={rain >= 40 ? "font-semibold text-accent" : "text-ink2"}>
                  {rain}%
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Panel>
  );
}

export function DailyRange({ days, lang }: { days: DayFact[]; lang: Lang }) {
  const m = msg(lang);
  const gmin = Math.min(...days.map((d) => d.low));
  const gmax = Math.max(...days.map((d) => d.high));
  const gs = gmax - gmin || 1;
  return (
    <Panel title={m.ui.next3} id="h-days">
      <ol className="m-0 list-none p-0">
        {days.map((d, i) => {
          const left = (100 * (d.low - gmin)) / gs;
          const width = Math.max(6, (100 * (d.high - d.low)) / gs);
          const cond = condition(d.conditions, lang);
          return (
            <li key={d.date} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-2.5 first:border-t-0 first:pt-0">
              <span className="sr-only">{`${dayName(d.date, i, lang)}: ${cond.toLowerCase()}, ${m.ui.low.toLowerCase()} ${rd(d.low)}°, ${m.ui.high.toLowerCase()} ${rd(d.high)}°, ${m.rainChanceSr(d.rainChance ?? 0)}`}</span>
              <div aria-hidden="true" className="min-w-0 flex-[1_1_5rem] font-semibold">
                {dayName(d.date, i, lang)}
                <small className="block text-[.8rem] leading-tight text-ink2">{cond}</small>
              </div>
              <div aria-hidden="true" className="flex min-w-0 flex-[3_1_9rem] items-center gap-1.5 font-semibold sm:gap-2">
                <b className="min-w-[2.4rem] text-center font-semibold">{rd(d.low)}°</b>
                <span data-track-bg className="relative h-2 min-w-6 flex-1 rounded bg-line">
                  <i
                    data-track
                    className="cs-grow-x absolute inset-y-0 rounded bg-[linear-gradient(90deg,#4aa3df,#f2a33a)]"
                    style={{ left: `${left.toFixed(1)}%`, width: `${width.toFixed(1)}%`, animationDelay: `${200 + i * 120}ms` }}
                  />
                </span>
                <b className="min-w-[2.4rem] text-center font-semibold">{rd(d.high)}°</b>
              </div>
              <div aria-hidden="true" className="min-w-[2.2rem] text-right text-[.9rem] text-ink2">
                {d.rainChance ?? 0}%
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

export function Row({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-line py-2.5 first:border-t-0 first:pt-0">
      <dt className="text-ink2">{label}</dt>
      <dd className="m-0 text-right font-semibold">
        {value}
        {sub && <small className="block text-[.85rem] font-normal text-ink2">{sub}</small>}
      </dd>
    </div>
  );
}

export function Details({ data, lang }: { data: WeatherReport; lang: Lang }) {
  const m = msg(lang);
  const n = data.now;
  const u = data.units;
  const d0 = data.days[0]!;
  return (
    <Panel title={m.ui.rightNow} id="h-now">
      <dl className="m-0">
        <Row label={m.ui.temperature} value={`${n.temp}${u.temp}`} sub={`${m.ui.feelsLike} ${n.feelsLike}${u.temp}`} />
        <Row
          label={m.ui.wind}
          value={
            <>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="cs-turn mr-1.5 inline-block size-4 fill-current align-[-2px]"
                style={{ transform: `rotate(${windArrowDegrees(n.windFrom)}deg)`, ["--to" as string]: `${windArrowDegrees(n.windFrom)}deg`, ["--from" as string]: `${windArrowDegrees(n.windFrom) - 180}deg` }}
              >
                <path d="M12 3l6 10h-4.5v8h-3v-8H6z" />
              </svg>
              {m.windFrom(`${n.windSpeed} ${u.speed}`, direction(n.windFrom, lang))}
            </>
          }
          sub={m.gusts(`${n.windGusts} ${u.speed}`)}
        />
        <Row label={m.ui.humidity} value={`${n.humidity}%`} />
        <Row label={m.ui.rain} value={n.precipitationNow > 0 ? m.rainNow(`${n.precipitationNow} ${u.precip}`) : m.ui.noneNow} sub={m.chanceToday(d0.rainChance ?? 0)} />
        <Row label={m.ui.cloud} value={`${n.cloudCover}%`} />
        <Row label={m.ui.pressure} value={`${n.pressure} hPa`} />
        <Row label={m.ui.uvToday} value={`${uvLabel(d0.uvMax, lang)} (${d0.uvMax})`} />
      </dl>
    </Panel>
  );
}
