import { tr } from "../src/i18n/pick";
import { condition, msg } from "../src/i18n/messages";
import type { DayFact, Lang } from "../src/models/types";
import { dayName, rd } from "../src/ui/format";

type Kind = "sun" | "partly" | "cloud" | "rain" | "storm" | "fog";

function kindOf(c: string): Kind {
  const s = c.toLowerCase();
  if (/thunder/.test(s)) return "storm";
  if (/rain|drizzle|shower|snow/.test(s)) return "rain";
  if (/fog/.test(s)) return "fog";
  if (/overcast/.test(s)) return "cloud";
  if (/partly|cloud/.test(s)) return "partly";
  return "sun";
}

/** A small moving picture of the day's weather: a turning sun, a drifting cloud, falling rain, a flash of lightning. */
function DayIcon({ kind }: { kind: Kind }) {
  const sun = (
    <g className="ws-spin-day" style={{ transformOrigin: "20px 18px" }}>
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1="20" y1="5" x2="20" y2="9" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${i * 45} 20 18)`} />
      ))}
      <circle cx="20" cy="18" r="7" fill="#fbbf24" />
    </g>
  );
  const cloud = (fill: string) => (
    <path className="ws-bob" d="M12 34h18a7 7 0 0 0 0-14 9 9 0 0 0-17-2 6.5 6.5 0 0 0-1 16z" fill={fill} />
  );
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true" className="size-11">
      {kind === "sun" && sun}
      {kind === "partly" && (
        <>
          <g transform="translate(-4 -4)">{sun}</g>
          {cloud("#cbd5e1")}
        </>
      )}
      {kind === "cloud" && cloud("#94a3b8")}
      {kind === "fog" && (
        <>
          {cloud("#cbd5e1")}
          <path className="ws-bob" d="M8 38h28M12 42h20" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {(kind === "rain" || kind === "storm") && (
        <>
          {cloud("#64748b")}
          {[14, 21, 28].map((x, i) => (
            <line key={x} className="ws-drop" x1={x} y1="36" x2={x - 2} y2="41" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
        </>
      )}
      {kind === "storm" && <path className="ws-zap" d="M23 30l-4 7h4l-3 6 7-9h-4l3-4z" fill="#facc15" />}
    </svg>
  );
}

/** The week ahead as a timetable: one column per day, today highlighted, temperatures and chance of rain. */
export function WeekTable({ days, lang }: { days: DayFact[]; lang: Lang }) {
  const m = msg(lang);
  return (
    <section aria-labelledby="h-week" className="rounded-3xl bg-panel p-5 sm:p-6">
      <h2 id="h-week" className="m-0 mb-4 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {m.ui.next3}
      </h2>
      {/* Phones: one clear row per day. Wider screens: a timetable with one column per day. */}
      <ol className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 sm:grid-cols-7 sm:gap-3">
        {days.map((d, i) => {
          const cond = condition(d.conditions, lang);
          const today = i === 0;
          return (
            <li
              key={d.date}
              className={`ws-in grid min-w-0 grid-cols-[minmax(0,1fr)_2.75rem_auto_2.9rem] items-center gap-2 rounded-2xl px-3.5 py-2.5 sm:flex sm:flex-col sm:gap-1 sm:px-2 sm:py-4 sm:text-center ${today ? "bg-accent text-white shadow-[0_12px_24px_-12px_rgba(29,90,216,.8)]" : "bg-paper"}`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="min-w-0">
                <span className="block whitespace-nowrap text-[.9rem] font-bold leading-tight [overflow-wrap:normal] sm:text-[.85rem]">{dayName(d.date, i, lang)}</span>
                <span className={`block truncate text-[.78rem] sm:hidden ${today ? "text-white/85" : "text-ink2"}`}>{cond}</span>
              </span>
              <span className={`grid size-11 place-items-center rounded-full ${today ? "bg-white/90" : ""}`}>
                <DayIcon kind={kindOf(d.conditions)} />
              </span>
              <span className="sr-only">{cond}</span>
              <span className="flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-0.5">
                <span className="font-display text-[1.25rem] leading-none">{rd(d.high)}°</span>
                <span className={`text-[.9rem] ${today ? "text-white/85" : "text-ink2"}`}>{rd(d.low)}°</span>
              </span>
              <span className={`inline-flex items-center justify-end gap-0.5 text-[.8rem] font-bold sm:mt-1 sm:justify-center ${today ? "text-white" : "text-[#1d4ed8]"}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3" fill="currentColor"><path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" /></svg>
                {d.rainChance ?? 0}%
                <span className="sr-only"> {tr(lang, "chance of rain", "damar ruwa", "risque de pluie")}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
