import type { ReactNode } from "react";
import type { DayFact, HourFact, WeatherReport } from "../src/models/types";
import { dayName, rd, uvLabel, windArrowDegrees } from "../src/ui/format";

export function Panel({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl bg-panel px-[18px] py-4">
      <h2 id={id} className="m-0 mb-3 text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Report({ data, onRefresh }: { data: WeatherReport; onRefresh(): void }) {
  return (
    <section id="report" aria-labelledby="h-report" className="border-l-4 border-accent py-0.5 pl-[18px]">
      <h2 id="h-report" className="m-0 mb-1.5 text-base font-semibold">
        In short
      </h2>
      <p aria-live="polite" className="m-0 max-w-[62ch] text-[1.2rem] leading-[1.6]">
        {data.summary}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[.875rem] text-ink2">
        <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-semibold text-ink">{data.summarySource === "ai" ? "AI report" : "Auto report"}</span>
        <span>Reading taken at {data.localTime.slice(11)} local time</span>
        <button type="button" onClick={onRefresh} className="border-0 bg-transparent py-1 font-semibold text-accent underline underline-offset-[3px]">
          Refresh
        </button>
      </div>
    </section>
  );
}

export function HourlyStrip({ hours }: { hours: HourFact[] }) {
  const temps = hours.map((h) => h.temp);
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const span = hi - lo || 1;
  return (
    <Panel title="Next 6 hours" id="h-hours">
      <div className="grid grid-cols-6 gap-1.5 text-center">
        {hours.map((h) => {
          const rain = h.rainChance ?? 0;
          return (
            <div key={h.time} title={h.conditions} className="grid justify-items-center gap-1.5 text-[.875rem]">
              <span className="text-ink2">{h.time}</span>
              <span className="text-base font-semibold">{rd(h.temp)}°</span>
              <span className="flex h-[84px] items-end">
                <i className="block w-[26px] rounded-t-lg rounded-b bg-accent opacity-85" style={{ height: `${(18 + (62 * (h.temp - lo)) / span).toFixed(0)}px` }} />
              </span>
              <span className={rain >= 40 ? "font-semibold text-accent" : "text-ink2"}>
                {rain}%<span className="sr-only"> chance of rain</span>
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function DailyRange({ days }: { days: DayFact[] }) {
  const gmin = Math.min(...days.map((d) => d.low));
  const gmax = Math.max(...days.map((d) => d.high));
  const gs = gmax - gmin || 1;
  return (
    <Panel title="Next 3 days" id="h-days">
      <div>
        {days.map((d, i) => {
          const left = (100 * (d.low - gmin)) / gs;
          const width = Math.max(6, (100 * (d.high - d.low)) / gs);
          return (
            <div key={d.date} className="grid grid-cols-[minmax(5.2rem,6.5rem)_1fr_auto] items-center gap-3 border-t border-line py-2.5 first:border-t-0 first:pt-0">
              <div className="font-semibold">
                {dayName(d.date, i)}
                <small className="block text-[.8rem] font-normal leading-tight text-ink2">{d.conditions}</small>
              </div>
              <div className="flex items-center gap-2 font-semibold">
                <b className="w-[2.4rem] text-center font-semibold">{rd(d.low)}°</b>
                <span className="relative h-2 flex-1 rounded bg-line">
                  <i className="absolute inset-y-0 rounded bg-[linear-gradient(90deg,#4aa3df,#f2a33a)]" style={{ left: `${left.toFixed(1)}%`, width: `${width.toFixed(1)}%` }} />
                </span>
                <b className="w-[2.4rem] text-center font-semibold">{rd(d.high)}°</b>
              </div>
              <div className="min-w-[2.6rem] text-right text-[.9rem] text-ink2">
                {d.rainChance ?? 0}%<span className="sr-only"> chance of rain</span>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Row({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 first:border-t-0 first:pt-0">
      <dt className="text-ink2">{label}</dt>
      <dd className="m-0 text-right font-semibold">
        {value}
        {sub && <small className="block text-[.85rem] font-normal text-ink2">{sub}</small>}
      </dd>
    </div>
  );
}

export function Details({ data }: { data: WeatherReport }) {
  const n = data.now;
  const u = data.units;
  const d0 = data.days[0]!;
  return (
    <Panel title="Right now" id="h-now">
      <dl className="m-0">
        <Row label="Temperature" value={`${n.temp}${u.temp}`} sub={`Feels like ${n.feelsLike}${u.temp}`} />
        <Row
          label="Wind"
          value={
            <>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="mr-1.5 inline-block size-4 fill-current align-[-2px]" style={{ transform: `rotate(${windArrowDegrees(n.windFrom)}deg)` }}>
                <path d="M12 3l6 10h-4.5v8h-3v-8H6z" />
              </svg>
              {`${n.windSpeed} ${u.speed} from ${n.windFrom}`}
            </>
          }
          sub={`Gusts up to ${n.windGusts} ${u.speed}`}
        />
        <Row label="Humidity" value={`${n.humidity}%`} />
        <Row label="Rain" value={n.precipitationNow > 0 ? `${n.precipitationNow} ${u.precip} now` : "None right now"} sub={`Chance today ${d0.rainChance ?? 0}%`} />
        <Row label="Cloud cover" value={`${n.cloudCover}%`} />
        <Row label="Pressure" value={`${n.pressure} hPa`} />
        <Row label="UV index today" value={`${uvLabel(d0.uvMax)} (${d0.uvMax})`} />
      </dl>
    </Panel>
  );
}
