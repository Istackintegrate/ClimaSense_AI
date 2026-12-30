"use client";
import { tr } from "../src/i18n/pick";

import { useEffect, useState } from "react";
import { SHARE_TEXT, shareErrorText } from "../src/i18n/share";
import { SHARE_HOURS, type ShareHours } from "../src/models/share";
import type { Lang } from "../src/models/types";
import { normaliseCode } from "../src/schemas/share";
import { mapsLink, createShare, prettyCode, readMyShares, ShareError, shareLink, stopShare, writeMyShares, type MyShare } from "../src/ui/shares";
import { whatsappLink } from "../src/ui/share";

const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 font-bold";

function untilText(iso: string, lang: Lang): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString(tr(lang, "en-NG", "ha-NG", "fr-FR"), { hour: "numeric", minute: "2-digit", hour12: true });
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay ? time : `${d.toLocaleDateString(tr(lang, "en-NG", "ha-NG", "fr-FR"), { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}

/**
 * Share your rounded location as a short code, and open someone else's code.
 * Two people can each share and each open the other's code to see the weather where the other is.
 */
export function ShareLocation({ lang, onOpen }: { lang: Lang; onOpen: (code: string) => Promise<string | null> }) {
  const t = SHARE_TEXT[lang];
  const [mine, setMine] = useState<MyShare[]>([]);
  const [name, setName] = useState("");
  const [hours, setHours] = useState<ShareHours>(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [openError, setOpenError] = useState<string | null>(null);

  useEffect(() => setMine(readMyShares()), []);

  const save = (list: MyShare[]) => {
    setMine(list);
    writeMyShares(list);
  };

  const share = () => {
    setError(null);
    if (!name.trim()) {
      setError(t.needName);
      document.getElementById("share-name")?.focus();
      return;
    }
    if (!navigator.geolocation) {
      setError(t.errors.location);
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try {
          const s = await createShare(p.coords.latitude, p.coords.longitude, name, hours);
          save([s, ...mine.filter((m) => m.code !== s.code)]);
        } catch (e) {
          setError(shareErrorText(e instanceof ShareError ? e.status : 0, lang));
        } finally {
          setBusy(false);
        }
      },
      () => {
        setBusy(false);
        setError(t.errors.location);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };

  const stop = async (s: MyShare) => {
    try {
      await stopShare(s);
    } catch (e) {
      // Already gone on the server: just tidy up this phone.
      if (!(e instanceof ShareError && e.status === 404)) {
        setError(shareErrorText(e instanceof ShareError ? e.status : 0, lang));
        return;
      }
    }
    save(mine.filter((m) => m.code !== s.code));
  };

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((k) => (k === key ? null : k)), 2000);
    } catch {
      // Clipboard blocked: the code is on screen to copy by hand.
    }
  };

  const open = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    const c = normaliseCode(code);
    if (!c) {
      setOpenError(t.errors.badCode);
      return;
    }
    setOpenError(await onOpen(c));
  };

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <section id="share" aria-labelledby="h-share" className="scroll-mt-4 rounded-3xl bg-panel">
      <div className="flex items-center gap-3.5 rounded-t-3xl bg-[linear-gradient(120deg,#e8f0ff,#ecfeff)] px-5 py-4 sm:px-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-white shadow-[0_8px_18px_-8px_rgba(29,90,216,.7)]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11z" />
            <circle cx="12" cy="10" r="2.2" />
          </svg>
        </span>
        <div className="min-w-0">
          <h2 id="h-share" className="m-0 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">{t.title}</h2>
          <p className="m-0 mt-0.5 text-[.88rem] text-ink2">{t.intro}</p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:p-6">
        {mine.map((s) => {
          const link = shareLink(origin, s.code);
          return (
            <div key={s.code} className="rounded-2xl border-2 border-accent bg-[#f5f9ff] p-4">
              <p className="m-0 text-[.85rem] font-bold text-ink2">{t.yourCode}</p>
              <p className="m-0 mt-1 font-display text-[2.4rem] leading-none tracking-[.06em] text-accent" aria-label={s.code.split("").join(" ")}>
                {prettyCode(s.code)}
              </p>
              <p className="m-0 mt-2 text-[.88rem] text-ink2">{t.until(untilText(s.expiresAt, lang))}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={whatsappLink(t.message(s.name, prettyCode(s.code), link, mapsLink(s.lat, s.lon)))} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#15803d] text-white no-underline`}>
                  {t.whatsapp}
                </a>
                <a href={mapsLink(s.lat, s.lon)} target="_blank" rel="noopener noreferrer" className={`${btn} border border-line bg-white text-ink no-underline`}>
                  {t.maps}
                </a>
                <button type="button" onClick={() => copy(s.code, `c-${s.code}`)} className={`${btn} border border-line bg-white text-ink`}>
                  {copied === `c-${s.code}` ? t.copied : t.copyCode}
                </button>
                <button type="button" onClick={() => copy(link, `l-${s.code}`)} className={`${btn} border border-line bg-white text-ink`}>
                  {copied === `l-${s.code}` ? t.copied : t.copyLink}
                </button>
                <button type="button" onClick={() => void stop(s)} className={`${btn} border border-warn bg-white text-warn`}>
                  {t.stop}
                </button>
              </div>
            </div>
          );
        })}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <label className="grid gap-1.5">
            <span className="text-[.9rem] font-bold">{t.nameLabel}</span>
            <input
              id="share-name"
              required
              aria-required="true"
              value={name}
              onChange={(e: { target: { value: string } }) => setName(e.target.value)}
              maxLength={30}
              autoComplete="given-name"
              placeholder={t.namePlaceholder}
              className="min-h-12 rounded-full border border-line bg-white px-5 text-ink placeholder:text-ink2"
            />
          </label>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1.5 p-0 text-[.9rem] font-bold">{t.howLong}</legend>
            <div className="grid grid-cols-3 gap-2">
              {SHARE_HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={hours === h}
                  onClick={() => setHours(h)}
                  className={`min-h-11 rounded-full border font-bold ${hours === h ? "border-accent bg-accent text-white" : "border-line bg-white text-ink"}`}
                >
                  {t.hours[h]}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" onClick={share} disabled={busy} className={`${btn} min-h-12 bg-sun text-ink disabled:opacity-70`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11z" />
              <circle cx="12" cy="10" r="2.2" />
            </svg>
            {busy ? t.sharing : t.share}
          </button>
          {error && (
            <p role="alert" className="m-0 rounded-2xl border-l-4 border-warn bg-paper px-4 py-3 text-[.92rem]">
              {error}
            </p>
          )}
          <p className="m-0 text-[.82rem] text-ink2">{t.privacy}</p>
        </div>

        <form onSubmit={open} className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl bg-paper p-4">
          <h3 className="m-0 text-[1rem] font-bold">{t.openTitle}</h3>
          <label htmlFor="share-code" className="sr-only">
            {t.openLabel}
          </label>
          <div className="flex gap-2">
            <input
              id="share-code"
              value={code}
              onChange={(e: { target: { value: string } }) => setCode(e.target.value)}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="KT4 F7Q"
              className="min-h-12 w-0 min-w-0 flex-1 rounded-full border border-line bg-white px-5 font-bold uppercase tracking-[.08em] text-ink placeholder:font-normal placeholder:text-ink2"
            />
            <button type="submit" className={`${btn} min-h-12 bg-accent px-6 text-white`}>
              {t.open}
            </button>
          </div>
          {openError && (
            <p role="alert" className="m-0 text-[.9rem] font-semibold text-warn">
              {openError}
            </p>
          )}
          <p className="m-0 text-[.82rem] text-ink2">{t.openHint}</p>
        </form>
      </div>
    </section>
  );
}
