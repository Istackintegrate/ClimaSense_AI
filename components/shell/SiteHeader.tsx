"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  "/partner": "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 2.7-5 6-5s6 2 6 5m-2-4.6c1-.3 2.3-.4 4-.4 3.3 0 6 2 6 5",
};

export function SiteHeader() {
  const { lang, units, setLang, setUnits } = useSettings();
  const t = SITE_TEXT[lang];
  const m = msg(lang);
  const path = usePathname() ?? "/";
  const isOn = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const links = [
    { href: "/", label: t.home },
    { href: "/farmers", label: t.farmers },
    { href: "/health", label: t.health },
    { href: "/partner", label: t.partner },
  ];
  return (
    <>
      <header className="site-header band relative z-20">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 md:gap-x-6">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-white no-underline">
            <Logo />
            <span className="font-display text-[1.15rem] sm:text-[1.3rem]">ClimaSense</span>
          </Link>

          {/* Large screens: the pages sit in the bar, Partners is the yellow button on the right. */}
          <nav aria-label={t.menu} className="hidden flex-1 items-center justify-center gap-1 md:flex">
            {links.slice(0, 3).map((l) => (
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

          <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <Toggle<Units> label={m.ui.unitsLabel} value={units} onChange={setUnits} options={[{ v: "metric", text: "°C", name: m.ui.celsius }, { v: "imperial", text: "°F", name: m.ui.fahrenheit }]} />
            <Toggle<Lang> label={m.ui.language} value={lang} onChange={setLang} options={[{ v: "en", text: "EN", name: "English", lang: "en" }, { v: "ha", text: "HA", name: "Hausa", lang: "ha" }]} />
            <Link
              href="/partner"
              aria-current={isOn("/partner") ? "page" : undefined}
              className="hidden min-h-11 items-center rounded-full bg-sun px-5 font-bold text-ink no-underline hover:brightness-95 md:inline-flex"
            >
              {t.partner}
            </Link>
          </div>
        </div>
      </header>

      {/* Phones: an app-style tab bar fixed to the bottom of the screen, easy to reach with a thumb. */}
      <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,37,80,.25)] backdrop-blur md:hidden">
        <ul className="m-0 grid list-none grid-cols-4 p-0">
          {links.map((l) => {
            const on = isOn(l.href);
            return (
              <li key={l.href} className="min-w-0">
                <Link
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-center text-[.75rem] font-bold leading-tight no-underline ${on ? "text-accent" : "text-ink2"}`}
                >
                  <span className={`grid h-7 w-12 place-items-center rounded-full ${on ? "bg-frost" : ""}`}>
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5">
        <span className="flex items-center gap-2 font-display text-[1.1rem] text-accent">
          <Logo /> <span className="text-ink">ClimaSense</span>
        </span>
        <span>{t.tagline}</span>
      </div>
      <p className="m-0 mt-2">{t.sources}</p>
      <p className="m-0 mt-1">
        {t.footer}{" "}
        <Link href="/partner" className="inline-flex min-h-11 items-center text-accent">
          {t.partner}
        </Link>
      </p>
    </footer>
  );
}
