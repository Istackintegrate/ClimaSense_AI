"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { PAGE_TEXT } from "../../src/i18n/pages";
import type { Lang } from "../../src/models/types";
import { shortPlace } from "../../src/ui/format";

/** Title, one-line purpose, the place being shown and a small form to change it. */
export function PageIntro({ title, intro, lang, place, onSearch, children, scene }: { title: string; intro: string; lang: Lang; place?: string; onSearch(v: string): void; children?: ReactNode; scene?: "farm" | "health" }) {
  const t = PAGE_TEXT[lang];
  const [value, setValue] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };
  return (
    <section data-band className="band relative overflow-hidden rounded-b-[2.5rem] px-4 pb-10 pt-[calc(var(--hh,7.5rem)+1rem)] sm:px-6 sm:pt-[calc(var(--hh,5rem)+2rem)]">
      {scene && <PageScene kind={scene} />}
      <div className="relative z-10 mx-auto max-w-[1180px]">
      <h1 className="m-0 max-w-[16ch] font-display text-[clamp(2.6rem,9vw,5rem)] leading-[.98] text-white">{title}</h1>
      <p className="m-0 mt-4 max-w-[58ch] text-[1.15rem] text-white">{intro}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {place && (
          <span className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/35 bg-white/12 px-4 font-bold text-white">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 text-sun" fill="currentColor">
              <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
            </svg>
            {shortPlace(place)}
          </span>
        )}
        <form role="search" onSubmit={submit} className="flex min-w-0 flex-[1_1_16rem] gap-2 sm:max-w-[380px]">
          <label htmlFor="page-place" className="sr-only">
            {t.placeLabel}
          </label>
          <input
            id="page-place"
            type="search"
            value={value}
            onChange={(e: { target: { value: string } }) => setValue(e.target.value)}
            placeholder={t.changePlace}
            maxLength={100}
            className="min-h-12 w-0 min-w-0 flex-1 rounded-full border-0 bg-white px-5 text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,.45)] placeholder:text-ink2"
          />
          <button type="submit" className="min-h-12 rounded-full border-0 bg-sun px-6 font-bold text-ink">
            {t.go}
          </button>
        </form>
      </div>
      {children}
      </div>
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-3xl bg-white px-5 py-4 text-ink shadow-[0_18px_40px_-20px_rgba(0,0,0,.5)]">
      <p className="m-0 text-[.85rem] font-medium text-ink2">{label}</p>
      <p className="m-0 mt-1.5 font-display text-[2.2rem] leading-none text-accent">{value}</p>
      {note && <p className="m-0 mt-1 text-[.8rem] text-ink2">{note}</p>}
    </div>
  );
}


/**
 * Gentle moving picture in the blue area. Farmers: a warm sun and a row of crops swaying in the breeze.
 * Health: a heartbeat line tracing across with soft hearts and crosses drifting up. Decoration only.
 */
function PageScene({ kind }: { kind: "farm" | "health" }) {
  const r = [0.08, 0.2, 0.33, 0.46, 0.59, 0.72, 0.85, 0.97];
  if (kind === "farm") {
    return (
      <div aria-hidden="true" className="ws pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-10 size-48 opacity-80 sm:right-8 sm:top-[18%] sm:size-56 sm:opacity-100">
          <span className="ws-glow absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,226,120,.5),rgba(255,226,120,0)_65%)]" />
          <svg viewBox="-100 -100 200 200" className="ws-spin absolute inset-0 size-full">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="0" y1="-48" x2="0" y2={i % 2 ? -70 : -80} stroke="rgba(255,236,170,.45)" strokeWidth="6" strokeLinecap="round" transform={`rotate(${i * 30})`} />
            ))}
          </svg>
          <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full"><circle r="34" fill="#ffd84a" /></svg>
        </div>
        <div className="absolute right-4 top-[200px] hidden h-28 w-[300px] md:block lg:right-10">
          <svg viewBox="0 0 300 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-6 w-full text-white/15"><path d="M0 30V14Q75 2 150 12T300 10V30z" fill="currentColor" /></svg>
          {[0.04, 0.2, 0.36, 0.52, 0.68, 0.84].map((x, i) => (
            <svg key={i} viewBox="0 0 40 90" className="ws-sway absolute bottom-2 h-24 text-[#9be7a5] opacity-90" style={{ left: `${x * 100}%`, animationDelay: `${-i * 0.45}s`, animationDuration: `${4 + (i % 3) * 0.8}s` }}>
              <path d="M20 90V30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M20 58C10 54 6 46 6 38c9 2 14 8 14 20zM20 46c10-4 14-12 14-20-9 2-14 8-14 20z" fill="currentColor" />
              <ellipse cx="20" cy="22" rx="5" ry="12" fill="#f4d35e" />
            </svg>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="ws pointer-events-none absolute inset-0">
      <svg viewBox="0 0 600 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-3 h-16 w-full sm:bottom-6 sm:h-24">
        <path className="ws-trace" d="M0 60H180L205 60 220 25 240 100 258 40 272 60H600" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength={100} />
      </svg>
      {r.map((x, i) => (
        <svg key={i} viewBox="0 0 24 24" className="ws-float-up absolute bottom-0 size-6 text-white/35" style={{ left: `${x * 100}%`, animationDelay: `${-i * 1.3}s`, animationDuration: `${8 + (i % 3) * 2}s` }}>
          {i % 2 ? <path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5c3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z" fill="currentColor" /> : <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" fill="currentColor" />}
        </svg>
      ))}
    </div>
  );
}
