"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SITE_TEXT } from "../../src/i18n/site";
import { msg } from "../../src/i18n/messages";
import type { Lang, Units } from "../../src/models/types";
import { useSettings } from "./Settings";

function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; text: string; name: string; lang?: string }[]; onChange(v: T): void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-full bg-white/15">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.v}
          aria-label={o.name}
          onClick={() => onChange(o.v)}
          className={`min-h-11 min-w-11 rounded-full border-0 px-2 text-[.85rem] font-bold ${value === o.v ? "bg-white text-ink" : "bg-transparent text-white"}`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true" className="size-7 shrink-0">
      <circle cx="13" cy="13" r="12" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M3 15c3-4 6-4 10 0s7 4 10 0" fill="none" stroke="#ffd23f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const ICONS: Record<string, string> = {
  "/": "M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 .5 9H7z",
  "/farmers": "M12 21V10m0 0C12 6 9 4 5 4c0 4 3 6 7 6zm0 0c0-4 3-6 7-6 0 4-3 6-7 6zM6 21h12",
  "/health": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
};

export function SiteHeader() {
  const { lang, units, setLang, setUnits } = useSettings();
  const t = SITE_TEXT[lang];
  const m = msg(lang);
  const path = usePathname() ?? "/";
  // The header sits on top of each page's blue area, so that area pads itself by the header's height.
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--hh", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const isOn = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const links = [
    { href: "/", label: t.home },
    { href: "/farmers", label: t.farmers },
    { href: "/health", label: t.health },
  ];
  return (
    <>
      <header ref={ref} className="site-header absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-2.5 pt-[max(.625rem,env(safe-area-inset-top))] sm:px-6 md:gap-x-6">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-white no-underline">
            <Logo />
            <span className="font-display text-[1.15rem] sm:text-[1.3rem]">ClimaSense</span>
          </Link>

          {/* Large screens: the pages sit in the bar, Partners is the yellow button on the right. */}
          <nav aria-label={t.menu} className="ml-auto hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isOn(l.href) ? "page" : undefined}
                className={`relative flex min-h-11 items-center px-3.5 text-[1rem] font-bold text-white no-underline after:absolute after:inset-x-3.5 after:bottom-1 after:h-[3px] after:rounded-full ${isOn(l.href) ? "after:bg-sun" : "opacity-85 after:bg-transparent hover:opacity-100"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 md:ml-2">
            <Toggle<Units> label={m.ui.unitsLabel} value={units} onChange={setUnits} options={[{ v: "metric", text: "°C", name: m.ui.celsius }, { v: "imperial", text: "°F", name: m.ui.fahrenheit }]} />
            <Toggle<Lang> label={m.ui.language} value={lang} onChange={setLang} options={[{ v: "en", text: "EN", name: "English", lang: "en" }, { v: "ha", text: "HA", name: "Hausa", lang: "ha" }, { v: "fr", text: "FR", name: "Français", lang: "fr" }]} />
          </div>
        </div>

      </header>

      {/* Phones: an app-style tab bar at the bottom of the screen, easy to reach with a thumb. The page is padded so nothing ends up behind it. */}
      <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,37,80,.25)] md:hidden">
        <ul className="m-0 grid list-none grid-cols-3 p-0">
          {links.map((l) => {
            const on = isOn(l.href);
            return (
              <li key={l.href} className="min-w-0">
                <Link
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-center text-[.78rem] font-bold leading-tight no-underline [overflow-wrap:normal] ${on ? "text-accent" : "text-ink2"}`}
                >
                  <span className={`grid h-7 w-14 place-items-center rounded-full ${on ? "bg-frost" : ""}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d={ICONS[l.href]} />
                    </svg>
                  </span>
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

    </>
  );
}

export function SiteFooter() {
  const { lang } = useSettings();
  const t = SITE_TEXT[lang];
  return (
    <footer className="mx-auto max-w-[1180px] px-4 pb-10 pt-4 text-[.875rem] text-ink2 sm:px-6">
      <a
        href="https://istackintegrated.com/?utm_source=climasense&utm_medium=footer"
        target="_blank"
        rel="noopener"
        className="group mb-8 flex flex-col gap-4 rounded-[28px] bg-accent p-6 text-white no-underline shadow-[0_18px_40px_-24px_rgba(27,78,140,.6)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun/60 sm:flex-row sm:items-center sm:justify-between sm:p-7"
      >
        <span className="min-w-0">
          <span className="block text-[.85rem] font-semibold text-white/70">{t.madeBy}</span>
          <span className="mt-0.5 block font-display text-[1.3rem] leading-tight tracking-[-0.02em]">{t.studio}</span>
          <span className="mt-2 block max-w-[60ch] text-[.95rem] leading-relaxed text-white/85">{t.studioText}</span>
        </span>
        <span className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-sun px-5 font-bold text-[#122033] sm:self-center">
          {t.visit}
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg>
        </span>
      </a>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5">
        <span className="flex items-center gap-2 font-display text-[1.1rem] text-accent">
          <Logo /> <span className="text-ink">ClimaSense</span>
        </span>
        <span>{t.tagline}</span>
      </div>
      <p className="m-0 mt-2">{t.sources}</p>
      <p className="m-0 mt-1">{t.footer}</p>
    </footer>
  );
}
