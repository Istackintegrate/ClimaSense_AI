"use client";

import { useState, type FormEvent } from "react";
import { condition, msg } from "../src/i18n/messages";
import { time12 } from "../src/i18n/time";
import type { Lang, Units, WeatherReport } from "../src/models/types";
import { formatWhen, rd, sunInfo } from "../src/ui/format";
import { MAX_PLACE_LENGTH } from "../src/ui/query";
import { sceneFor } from "../src/ui/scene";
import { minutesBetween } from "../src/ui/clock";
import { SunArc } from "./SunArc";
import { WeatherScene } from "./WeatherScene";
import { useCountUp } from "../hooks/useCountUp";

interface Props {
  data: WeatherReport | null;
  label: string;
  /** The place's current local time, ticking. Falls back to the reading time. */
  clock: string | null;
  busy: boolean;
  units: Units;
  lang: Lang;
  saved: boolean;
  motion: boolean;
  onToggleMotion(): void;
  onSearch(value: string): void;
  onLocate(): void;
  onUnits(u: Units): void;
  onLang(l: Lang): void;
  onToggleSave(): void;
}

// Every control is at least 44px tall so it is easy to hit on a phone.
const ghost =
  "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/60 bg-transparent px-3 py-2 text-white hover:bg-white/15";

interface Option<T> {
  v: T;
  text: string;
  name: string;
  lang?: string;
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Option<T>[]; onChange(v: T): void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-xl border border-white/60">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.v}
          aria-label={o.name}
          onClick={() => onChange(o.v)}
          className={`min-h-11 min-w-11 border-0 px-3 py-2 font-semibold ${value === o.v ? "bg-white text-[#122033]" : "bg-transparent text-white"}`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

export function Hero({ data, label, clock, busy, units, lang, saved, motion, onToggleMotion, onSearch, onLocate, onUnits, onLang, onToggleSave }: Props) {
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
  const shownTemp = useCountUp(data ? rd(data.now.temp) : 0);
  const readingKey = data ? `${data.place}|${data.units.temp}|${data.lang}|${data.localTime}` : "none";

  return (
    <header
      data-hero
      data-motion={motion ? "on" : "off"}
      className="relative overflow-hidden rounded-b-[28px] bg-[linear-gradient(170deg,var(--sky-top),var(--sky-bot))] px-4 pb-8 pt-[max(14px,env(safe-area-inset-top))] text-white sm:px-5"
    >
      {data && <WeatherScene scene={sceneFor(data)} />}
      <div className="relative mx-auto max-w-[1080px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="mr-auto flex items-center gap-2 text-[1.1rem] font-semibold tracking-[-0.01em] min-[860px]:mr-0">
            <svg viewBox="0 0 26 26" aria-hidden="true" className="size-[26px]">
              <circle cx="13" cy="13" r="12" fill="none" stroke="#fff" strokeWidth="2" />
              <path d="M3 15c3-4 6-4 10 0s7 4 10 0" fill="none" stroke="#ffd36b" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            ClimaSense
          </div>

          <form
            role="search"
            onSubmit={submit}
            className="order-3 flex min-w-0 flex-[1_1_100%] flex-wrap gap-2 min-[860px]:order-none min-[860px]:ml-3 min-[860px]:max-w-[380px] min-[860px]:flex-[0_1_380px]"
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
              className="min-h-11 w-0 min-w-0 flex-[1_1_8rem] rounded-xl border-2 border-white bg-white px-3.5 py-2 text-[#122033] placeholder:text-[#4a5a6e]"
            />
            <button type="submit" className="min-h-11 rounded-xl border-2 border-white bg-[#122033] px-4 py-2 font-semibold text-white">
              {m.ui.searchButton}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 min-[860px]:ml-auto">
            <button type="button" onClick={onLocate} className={ghost}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[18px]">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              {m.ui.myLocation}
            </button>
            {data && (
              <button type="button" onClick={onToggleMotion} aria-pressed={!motion} className={ghost}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-[18px]">
                  {motion ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <path d="M8 5v14l11-7z" />}
                </svg>
                <span className="max-sm:sr-only">{motion ? m.ui.pause : m.ui.play}</span>
              </button>
            )}
            <Segmented
              label={m.ui.unitsLabel}
              value={units}
              onChange={onUnits}
              options={[
                { v: "metric", text: "°C", name: m.ui.celsius },
                { v: "imperial", text: "°F", name: m.ui.fahrenheit },
              ]}
            />
            <Segmented
              label={m.ui.language}
              value={lang}
              onChange={onLang}
              options={[
                { v: "en", text: "EN", name: "English", lang: "en" },
                { v: "ha", text: "HA", name: "Hausa", lang: "ha" },
              ]}
            />
          </div>
        </div>

        <div className={`mt-8 grid gap-7 ${data ? "md:grid-cols-[1.15fr_1fr] md:items-end md:gap-12" : ""}`}>
          <div className={busy ? "[&_.fade]:opacity-55" : ""}>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
              <h1 className="m-0 text-[1.35rem] font-semibold tracking-[-0.01em]">{data ? label : busy ? m.ui.checking : m.ui.noWeather}</h1>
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
                  <span aria-hidden="true" className="text-[clamp(5rem,24vw,9.75rem)] font-extralight leading-[.88] tracking-[-0.045em]">
                    {shownTemp}
                  </span>
                  <span className="sr-only">{rd(data.now.temp)}</span>
                  <span className="ml-1 mt-1.5 text-[clamp(1.75rem,7vw,2.75rem)] font-light">{data.units.temp}</span>
                </div>
                <p key={`c-${readingKey}`} className="fade cs-fade mt-2.5 text-2xl font-medium tracking-[-0.01em] transition-opacity">
                  {condition(data.now.conditions, lang)}
                </p>
                <div key={`t-${readingKey}`} className="cs-rise mt-3.5 flex flex-wrap gap-x-7 gap-y-2" style={{ animationDelay: "150ms" }}>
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
