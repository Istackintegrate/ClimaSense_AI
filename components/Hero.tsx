"use client";

import { useState, type FormEvent } from "react";
import type { Units, WeatherReport } from "../src/models/types";
import { MAX_PLACE_LENGTH } from "../src/ui/query";
import { formatWhen, rd, sunInfo } from "../src/ui/format";
import { SunArc } from "./SunArc";

interface Props {
  data: WeatherReport | null;
  label: string;
  busy: boolean;
  units: Units;
  saved: boolean;
  onSearch(value: string): void;
  onLocate(): void;
  onUnits(u: Units): void;
  onToggleSave(): void;
}

const ghost =
  "inline-flex items-center gap-1.5 rounded-xl border border-white/40 bg-transparent px-3 py-[9px] text-white hover:bg-white/15";

export function Hero({ data, label, busy, units, saved, onSearch, onLocate, onUnits, onToggleSave }: Props) {
  const [value, setValue] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (v) onSearch(v);
  }

  const sun = data ? sunInfo(data) : null;

  return (
    <header
      data-hero
      className="rounded-b-[28px] bg-[linear-gradient(170deg,var(--sky-top),var(--sky-bot))] px-5 pb-8 pt-[max(14px,env(safe-area-inset-top))] text-white"
    >
      <div className="mx-auto max-w-[1080px]">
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
            className="order-3 flex min-w-0 flex-[1_1_100%] gap-2 min-[860px]:order-none min-[860px]:ml-3 min-[860px]:max-w-[380px] min-[860px]:flex-[0_1_380px]"
          >
            <label htmlFor="place-search" className="sr-only">
              City or place
            </label>
            <input
              id="place-search"
              type="search"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Search a city"
              autoComplete="off"
              enterKeyHint="search"
              maxLength={MAX_PLACE_LENGTH}
              className="w-0 min-w-0 flex-[1_1_0] rounded-xl border border-white/40 bg-white/15 px-3.5 py-[11px] text-white placeholder:text-white/90 focus:border-white focus:bg-white/25"
            />
            <button type="submit" className="rounded-xl border-0 bg-white px-4 py-[11px] font-semibold text-[#122033]">
              Search
            </button>
          </form>

          <div className="flex items-center gap-2 min-[860px]:ml-auto">
            <button type="button" onClick={onLocate} className={ghost}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[18px]">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              My location
            </button>
            <div role="group" aria-label="Units" className="inline-flex overflow-hidden rounded-xl border border-white/40">
              {(["metric", "imperial"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={units === u}
                  onClick={() => onUnits(u)}
                  className={`border-0 px-[13px] py-[9px] font-semibold ${units === u ? "bg-white text-[#122033]" : "bg-transparent text-white"}`}
                >
                  {u === "metric" ? "°C" : "°F"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`mt-8 grid gap-7 ${data ? "md:grid-cols-[1.15fr_1fr] md:items-end md:gap-12" : ""}`}>
          <div className={busy ? "[&_.fade]:opacity-55" : ""}>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
              <h1 className="m-0 text-[1.35rem] font-semibold tracking-[-0.01em]">{data ? label : busy ? "Checking the weather" : "No weather to show"}</h1>
              {data && (
                <button type="button" aria-pressed={saved} onClick={onToggleSave} className={`${ghost} px-2.5! py-[5px]! text-[.875rem] ${saved ? "border-white! bg-white/20" : ""}`}>
                  {saved ? "Saved" : "Save place"}
                </button>
              )}
            </div>
            {data ? (
              <>
                <p className="mt-0.5 text-[.95rem]">{formatWhen(data.localTime)}</p>
                <div className="fade mt-2.5 flex items-start transition-opacity">
                  <span className="text-[clamp(96px,24vw,156px)] font-extralight leading-[.88] tracking-[-0.045em]">{rd(data.now.temp)}</span>
                  <span className="ml-1 mt-1.5 text-[clamp(28px,7vw,44px)] font-light">{data.units.temp}</span>
                </div>
                <p className="fade mt-2.5 text-2xl font-medium tracking-[-0.01em] transition-opacity">{data.now.conditions}</p>
                <div className="mt-3.5 flex flex-wrap gap-x-7 gap-y-2">
                  <div>
                    <span className="mr-1.5">Feels like</span>
                    <b className="font-semibold">{rd(data.now.feelsLike)}°</b>
                  </div>
                  <div>
                    <span className="mr-1.5">High</span>
                    <b className="font-semibold">{rd(data.days[0]!.high)}°</b>
                  </div>
                  <div>
                    <span className="mr-1.5">Low</span>
                    <b className="font-semibold">{rd(data.days[0]!.low)}°</b>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-2 text-lg">{busy ? "Loading the latest readings." : "Search for a city to get started."}</p>
            )}
          </div>
          {data && sun && <SunArc info={sun} isDay={data.now.isDay} sunrise={data.days[0]!.sunrise} sunset={data.days[0]!.sunset} />}
        </div>
      </div>
    </header>
  );
}
