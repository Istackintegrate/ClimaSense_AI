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
    <section className="relative mx-auto max-w-[1180px] px-4 pb-6 pt-10 sm:px-6">
      <h1 className="m-0 font-display text-[clamp(2.6rem,9vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.01em] text-frost">{title}</h1>
      <p className="m-0 mt-3 max-w-[60ch] text-[1.1rem] text-ink2">{intro}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {place && (
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-panel px-4 font-semibold">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 text-accent" fill="currentColor">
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
            className="min-h-11 w-0 min-w-0 flex-1 rounded-full border border-line bg-panel px-4 text-ink placeholder:text-ink2"
          />
          <button type="submit" className="min-h-11 rounded-full border-0 bg-frost px-4 font-semibold text-[#0a1330]">
            {t.go}
          </button>
        </form>
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3">
      <p className="m-0 text-[.85rem] text-ink2">{label}</p>
      <p className="m-0 mt-1 font-display text-[2.1rem] leading-none text-frost">{value}</p>
      {note && <p className="m-0 mt-1 text-[.8rem] text-ink2">{note}</p>}
    </div>
  );
}
