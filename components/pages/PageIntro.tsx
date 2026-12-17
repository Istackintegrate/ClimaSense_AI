"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { PAGE_TEXT } from "../../src/i18n/pages";
import type { Lang } from "../../src/models/types";
import { shortPlace } from "../../src/ui/format";

/** Title, one-line purpose, the place being shown and a small form to change it. */
export function PageIntro({ title, intro, lang, place, onSearch, children }: { title: string; intro: string; lang: Lang; place?: string; onSearch(v: string): void; children?: ReactNode }) {
  const t = PAGE_TEXT[lang];
  const [value, setValue] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };
  return (
    <section data-band className="band relative overflow-hidden rounded-b-[2.5rem] px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
      <Decor />
      <div className="relative mx-auto max-w-[1180px]">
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

/** Floating outline shapes in the band: a ring, a rounded square and a sun dot. Decoration only. */
export function Decor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
      <span className="cs-float absolute right-[8%] top-10 size-20 rounded-full border-[10px] border-white/25" />
      <span className="cs-float absolute right-[22%] top-[55%] size-14 rounded-2xl border-[8px] border-sun/80 [--r:18deg] [animation-delay:-2s]" />
      <span className="cs-float absolute right-[4%] bottom-8 size-6 rounded-full bg-sun [animation-delay:-4s]" />
    </div>
  );
}
