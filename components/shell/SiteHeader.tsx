"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_TEXT } from "../../src/i18n/site";
import { msg } from "../../src/i18n/messages";
import type { Lang, Units } from "../../src/models/types";
import { useSettings } from "./Settings";

function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; text: string; name: string; lang?: string }[]; onChange(v: T): void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-full border border-white/35 bg-white/10">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.v}
          aria-label={o.name}
          onClick={() => onChange(o.v)}
          className={`min-h-11 min-w-11 border-0 px-3 text-[.9rem] font-semibold ${value === o.v ? "bg-white text-ink" : "bg-transparent text-white"}`}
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

export function SiteHeader() {
  const { lang, units, setLang, setUnits } = useSettings();
  const t = SITE_TEXT[lang];
  const m = msg(lang);
  const path = usePathname() ?? "/";
  const links = [
    { href: "/", label: t.home },
    { href: "/farmers", label: t.farmers },
    { href: "/health", label: t.health },
    { href: "/partner", label: t.partner },
  ];
  return (
    <header className="site-header band relative z-20">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 text-white no-underline">
          <Logo />
          <span className="font-display text-[1.3rem]">ClimaSense</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle<Units> label={m.ui.unitsLabel} value={units} onChange={setUnits} options={[{ v: "metric", text: "°C", name: m.ui.celsius }, { v: "imperial", text: "°F", name: m.ui.fahrenheit }]} />
          <Toggle<Lang> label={m.ui.language} value={lang} onChange={setLang} options={[{ v: "en", text: "EN", name: "English", lang: "en" }, { v: "ha", text: "HA", name: "Hausa", lang: "ha" }]} />
        </div>
        <nav aria-label={t.menu} className="order-last -mx-1 flex w-full gap-1 overflow-x-auto pb-0.5 md:order-none md:w-auto md:overflow-visible">
          {links.map((l) => {
            const on = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-full px-3 text-[.9rem] font-bold no-underline sm:px-3.5 sm:text-[.95rem] ${on ? "bg-white text-ink" : l.href === "/partner" ? "bg-sun text-ink hover:brightness-95" : "text-white hover:bg-white/15"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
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
