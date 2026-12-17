"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_TEXT } from "../../src/i18n/site";
import { msg } from "../../src/i18n/messages";
import type { Lang, Units } from "../../src/models/types";
import { useSettings } from "./Settings";

function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; text: string; name: string; lang?: string }[]; onChange(v: T): void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-full border border-line bg-panel">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.v}
          aria-label={o.name}
          onClick={() => onChange(o.v)}
          className={`min-h-11 min-w-11 border-0 px-3 text-[.9rem] font-semibold ${value === o.v ? "bg-frost text-[#0a1330]" : "bg-transparent text-ink"}`}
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
      <circle cx="13" cy="13" r="12" fill="none" stroke="#dcecff" strokeWidth="2" />
      <path d="M3 15c3-4 6-4 10 0s7 4 10 0" fill="none" stroke="#ffd36b" strokeWidth="2.4" strokeLinecap="round" />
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
    <header className="relative z-20 border-b border-line bg-[rgba(8,16,38,.55)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 text-ink no-underline">
          <Logo />
          <span className="text-[1.15rem] font-semibold tracking-[-0.01em]">ClimaSense</span>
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
                className={`flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-[.95rem] font-semibold no-underline ${on ? "bg-frost text-[#0a1330]" : "text-ink hover:bg-panel"}`}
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
        <span className="flex items-center gap-2 font-semibold text-ink">
          <Logo /> ClimaSense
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
