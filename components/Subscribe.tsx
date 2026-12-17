"use client";

import { useEffect, useState, type FormEvent } from "react";
import { SUBSCRIBE_TEXT } from "../src/i18n/subscribe";
import { time12 } from "../src/i18n/time";
import type { Lang, Units } from "../src/models/types";
import { explain } from "../src/ui/api";
import type { Query } from "../src/ui/query";

interface Props {
  lang: Lang;
  units: Units;
  query: Query;
  place: string;
}

const field = "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-ink";

/** Sign-up for the morning email. Hidden until the server says alerts are switched on. */
export function Subscribe({ lang, units, query, place }: Props) {
  const t = SUBSCRIBE_TEXT[lang];
  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState("");
  const [hour, setHour] = useState("6");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "sending" | "sent" | "error"; text?: string }>({ kind: "idle" });

  useEffect(() => {
    fetch("/api/subscriptions")
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((j: { enabled?: boolean }) => setEnabled(j.enabled === true))
      .catch(() => setEnabled(false));
  }, []);

  if (!enabled) return null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: "sending" });
    const body: Record<string, unknown> = { email: email.trim(), units, lang, sendHour: Number(hour), website: trap };
    if (query.q) body.q = query.q;
    else if (query.lat !== undefined && query.lon !== undefined) {
      body.lat = Number(query.lat);
      body.lon = Number(query.lon);
    }
    try {
      const r = await fetch("/api/subscriptions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (r.status === 202) {
        setState({ kind: "sent", text: t.sent(email.trim()) });
        return;
      }
      const j = (await r.json().catch(() => ({}))) as { error?: { message?: string } };
      setState({ kind: "error", text: r.status === 400 ? (j.error?.message ?? t.failed) : r.status === 404 || r.status === 429 ? explain(r.status, lang).message : t.failed });
    } catch {
      setState({ kind: "error", text: t.failed });
    }
  }

  return (
    <section aria-labelledby="h-subscribe" className="rounded-3xl border-2 border-accent bg-panel p-5 sm:p-6">
      <h2 id="h-subscribe" className="m-0 mb-2.5 flex items-center gap-2 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16v12H4z" />
          <path d="M4 7l8 6 8-6" />
        </svg>
        {t.title}
      </h2>
      <p className="m-0 mb-3 text-[.95rem] text-ink2">{t.intro(place)}</p>
      {state.kind === "sent" ? (
        <p role="status" className="cs-rise m-0 flex items-start gap-2 rounded-xl bg-paper px-3 py-2.5 font-semibold">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#15803d]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path className="cs-draw" d="M5 12l4 4 10-10" />
          </svg>
          {state.text}
        </p>
      ) : (
        <form onSubmit={submit} className="grid gap-3" noValidate={false}>
          <label className="grid gap-1 text-[.9rem] font-semibold">
            {t.email}
            <input
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e: { target: { value: string } }) => setEmail(e.target.value)}
              className={field}
            />
          </label>
          <label className="grid gap-1 text-[.9rem] font-semibold">
            {t.time}
            <select value={hour} onChange={(e: { target: { value: string } }) => setHour(e.target.value)} className={field}>
              {["5", "6", "7"].map((h) => (
                <option key={h} value={h}>
                  {time12(`0${h}:00`, lang)}
                </option>
              ))}
            </select>
          </label>
          {/* Hidden from people and screen readers; bots that fill it are ignored. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e: { target: { value: string } }) => setTrap(e.target.value)} className="absolute -left-[9999px] size-px opacity-0" />
          <button type="submit" disabled={state.kind === "sending"} className="min-h-11 rounded-xl border-0 bg-accent px-4 font-semibold text-white disabled:opacity-60">
            {state.kind === "sending" ? t.sending : t.button}
          </button>
          {state.kind === "error" && (
            <p role="alert" className="m-0 text-[.95rem] font-semibold text-warn">
              {state.text}
            </p>
          )}
          <p className="m-0 text-[.85rem] text-ink2">{t.privacy}</p>
        </form>
      )}
    </section>
  );
}
