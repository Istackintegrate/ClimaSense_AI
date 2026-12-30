"use client";
import { tr } from "../src/i18n/pick";

import { useState, type FormEvent } from "react";
import { condition, msg } from "../src/i18n/messages";
import { time12 } from "../src/i18n/time";
import type { Lang, WeatherReport } from "../src/models/types";
import { formatWhen, rd, sunInfo } from "../src/ui/format";
import { MAX_PLACE_LENGTH } from "../src/ui/query";
import { sceneFor, sceneTags, TAG_TEXT, type SceneTag } from "../src/ui/scene";

const TAG_ICON: Record<SceneTag, string> = {
  hot: "M12 3v10.5M12 3a2 2 0 0 1 2 2v8.3a4 4 0 1 1-4 0V5a2 2 0 0 1 2-2z",
  cold: "M12 2v20M4 6l16 12M4 18L20 6",
  dust: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  windy: "M3 9h13a3 3 0 1 0-3-3M3 15h9a3 3 0 1 1-3 3",
  rain: "M7 14a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 4.5a4.5 4.5 0 0 1 .5 9H7zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
  storm: "M7 13a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 3.5a4.5 4.5 0 0 1 .5 9M13 11l-3 5h4l-3 5",
};
import { minutesBetween } from "../src/ui/clock";
import { SunArc } from "./SunArc";
import { WeatherScene } from "./WeatherScene";

interface Props {
  data: WeatherReport | null;
  label: string;
  /** The place's current local time, ticking. Falls back to the reading time. */
  clock: string | null;
  busy: boolean;
  lang: Lang;
  saved: boolean;
  motion: boolean;
  onToggleMotion(): void;
  onSearch(value: string): void;
  onLocate(): void;
  onToggleSave(): void;
}

// Every control is at least 44px tall so it is easy to hit on a phone.
const ghost =
  "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/60 bg-transparent px-3 py-2 text-white hover:bg-white/15";

export function Hero({ data, label, clock, busy, lang, saved, motion, onToggleMotion, onSearch, onLocate, onToggleSave }: Props) {
  const [value, setValue] = useState("");
  const m = msg(lang);

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (v) onSearch(v);
  }

  const live = clock ?? data?.localTime ?? "";
  const minutesOld = data && clock ? minutesBetween(data.localTime, clock) : 0;
  const sun = data ? sunInfo({ ...data, localTime: live }, lang) : null;
  // Starts from 0 on the first reading, then from the previous reading when it changes.
  const shownTemp = data ? rd(data.now.temp) : 0;
  const readingKey = data ? `${data.place}|${data.units.temp}|${data.lang}|${data.localTime}` : "none";

  return (
    <header
      data-hero
      data-motion={motion ? "on" : "off"}
      className="band relative overflow-hidden rounded-b-[2.5rem] px-4 pb-16 pt-[calc(var(--hh,7.5rem)+.5rem)] text-white sm:px-6"
    >
      {data && <WeatherScene scene={sceneFor(data)} />}
      <div className="relative mx-auto max-w-[1180px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <form
            role="search"
            onSubmit={submit}
            className="flex min-w-0 flex-[1_1_100%] flex-wrap gap-2 min-[700px]:max-w-[460px] min-[700px]:flex-[0_1_460px]"
          >
            <label htmlFor="place-search" className="sr-only">
              {m.ui.searchLabel}
            </label>
            <span id="search-hint" className="sr-only">
              {m.ui.searchHint}
            </span>
            <input
              id="place-search"
              type="search"
              value={value}
              onChange={(e: { target: { value: string } }) => setValue(e.target.value)}
              placeholder={m.ui.search}
              autoComplete="off"
              enterKeyHint="search"
              maxLength={MAX_PLACE_LENGTH}
              aria-describedby="search-hint"
              className="min-h-12 w-0 min-w-0 flex-[1_1_8rem] rounded-full border-0 bg-white px-5 py-2 text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,.45)] placeholder:text-ink2"
            />
            <button type="submit" className="min-h-12 rounded-full border-0 bg-sun px-6 py-2 font-bold text-ink">
              {m.ui.searchButton}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 min-[700px]:ml-auto">
            <button type="button" onClick={onLocate} className={ghost}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[18px]">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              {m.ui.myLocation}
            </button>
            <a href="#share" className={`${ghost} no-underline`}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              <span className="sm:hidden">{tr(lang, "Share", "Raba", "Partager")}</span>
              <span className="max-sm:hidden">{tr(lang, "Share location", "Raba wuri", "Partager la position")}</span>
            </a>
            {data && (
              <button type="button" onClick={onToggleMotion} aria-pressed={!motion} className={ghost}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-[18px]">
                  {motion ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <path d="M8 5v14l11-7z" />}
                </svg>
                <span className="max-sm:sr-only">{motion ? m.ui.pause : m.ui.play}</span>
              </button>
            )}
          </div>
        </div>

        <div className={`mt-8 grid gap-7 ${data ? "md:grid-cols-[1.15fr_1fr] md:items-end md:gap-12" : ""}`}>
          <div className={busy ? "[&_.fade]:opacity-55" : ""}>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
              <h1 className="m-0 font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight">{data ? label : busy ? m.ui.checking : m.ui.noWeather}</h1>
              {data && (
                <button type="button" aria-pressed={saved} onClick={onToggleSave} className={`${ghost} text-[.875rem] ${saved ? "border-white! bg-white/20" : ""}`}>
                  {saved ? m.ui.saved : m.ui.savePlace}
                </button>
              )}
            </div>
            {data ? (
              <>
                <p className="mt-0.5 text-[.95rem]">
                  <time dateTime={live.replace(" ", "T")}>{formatWhen(live, lang)}</time>
                </p>
                <p className="m-0 text-[.85rem] opacity-90">{m.updated(minutesOld)}</p>
                <div className="fade mt-2.5 flex items-start transition-opacity">
                  <span className="sr-only">{m.ui.temperature} </span>
                  <span aria-hidden="true" className="font-display text-[clamp(6rem,28vw,11rem)] leading-[.85] tracking-[-0.06em]">
                    {shownTemp}
                  </span>
                  <span className="sr-only">{rd(data.now.temp)}</span>
                  <span className="ml-1 mt-2 font-display text-[clamp(2rem,8vw,3.25rem)]">{data.units.temp}</span>
                </div>
                <p key={`c-${readingKey}`} className="fade mt-2.5 text-2xl font-medium tracking-[-0.01em] transition-opacity">
                  {condition(data.now.conditions, lang)}
                </p>
                {sceneTags(sceneFor(data)).length > 0 && (
                  <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-2 p-0" aria-label={tr(lang, "What it's like now", "Yanayin yanzu", "Le temps en ce moment")}>
                    {sceneTags(sceneFor(data)).map((tag) => (
                      <li key={tag} className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/18 px-3 text-[.9rem] font-bold text-white ring-1 ring-white/35">
                        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d={TAG_ICON[tag]} />
                        </svg>
                        {TAG_TEXT[lang][tag]}
                      </li>
                    ))}
                  </ul>
                )}
                <div key={`t-${readingKey}`} className="mt-3.5 flex flex-wrap gap-x-7 gap-y-2">
                  <div>
                    <span className="mr-1.5">{m.ui.feelsLike}</span>
                    <b className="font-semibold">{rd(data.now.feelsLike)}°</b>
                  </div>
                  <div>
                    <span className="mr-1.5">{m.ui.high}</span>
                    <b className="font-semibold">{rd(data.days[0]!.high)}°</b>
                  </div>
                  <div>
                    <span className="mr-1.5">{m.ui.low}</span>
                    <b className="font-semibold">{rd(data.days[0]!.low)}°</b>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-2 text-lg">{busy ? m.ui.loading : m.ui.searchToStart}</p>
            )}
          </div>
          {data && sun && (
            <SunArc
              info={sun}
              isDay={data.now.isDay}
              sunrise={time12(data.days[0]!.sunrise, lang)}
              sunset={time12(data.days[0]!.sunset, lang)}
              sunriseLabel={m.ui.sunrise}
              sunsetLabel={m.ui.sunset}
            />
          )}
        </div>
      </div>
    </header>
  );
}
