"use client";
import { tr } from "../src/i18n/pick";

import { useEffect, useState } from "react";
import { msg } from "../src/i18n/messages";
import type { Lang, WeatherReport } from "../src/models/types";
import { shortPlace } from "../src/ui/format";
import { queryKey, type Query } from "../src/ui/query";
import { shareText, speechText, whatsappLink } from "../src/ui/share";
import { Panel } from "./Panels";

export interface SavedPlace {
  label: string;
  query: Query;
}

interface SavedProps {
  places: SavedPlace[];
  current: Query;
  lang: Lang;
  onGo(p: SavedPlace): void;
  onRemove(index: number): void;
}

export function SavedPlaces({ places, current, lang, onGo, onRemove }: SavedProps) {
  const m = msg(lang);
  return (
    <Panel title={m.ui.savedPlaces} id="h-saved">
      {places.length === 0 ? (
        <p className="m-0 text-[.95rem] text-ink2">{m.ui.saveHint}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {places.map((p, i) => {
            const on = queryKey(p.query) === queryKey(current);
            const name = shortPlace(p.label);
            return (
              <span key={queryKey(p.query)} className={`inline-flex overflow-hidden rounded-full border bg-paper ${on ? "border-accent" : "border-line"}`}>
                <button type="button" onClick={() => onGo(p)} aria-current={on ? "true" : undefined} className="min-h-11 border-0 bg-transparent px-3.5">
                  {name}
                </button>
                <button type="button" onClick={() => onRemove(i)} aria-label={m.remove(name)} className="min-h-11 min-w-11 border-0 bg-transparent text-lg text-ink2">
                  &times;
                </button>
              </span>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

export function ConnectorPanel({ lang }: { lang: Lang }) {
  const m = msg(lang);
  const [url, setUrl] = useState("/api/mcp");
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");

  useEffect(() => {
    setUrl(`${window.location.origin}/api/mcp`);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("ok");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <details className="rounded-3xl bg-panel p-5 sm:p-6">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{m.ui.connectorTitle}</summary>
      <p className="my-2.5 text-[.95rem] text-ink2">{m.ui.connectorBody}</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-[1_1_200px] break-words rounded-lg bg-paper px-2.5 py-2 text-[.85rem]">{url}</code>
        <button type="button" onClick={copy} aria-live="polite" className="min-h-11 rounded-lg border border-line bg-panel px-3 font-semibold">
          {state === "ok" ? m.ui.copied : state === "fail" ? m.ui.copyFail : m.ui.copy}
        </button>
      </div>
    </details>
  );
}

const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-panel px-3 font-semibold text-ink no-underline";

/** Listen (read aloud), share, and send on WhatsApp. */
export function ReportTools({ data, lang, label }: { data: WeatherReport; lang: Lang; label: string }) {
  const m = msg(lang);
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);

  useEffect(() => {
    setLink(window.location.href);
    setCanShare(typeof navigator.share === "function");
    setCanSpeak("speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [data, lang]);

  function listen() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(speechText(data, lang));
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    u.lang = tr(lang, "en-NG", "ha-NG", "fr-FR");
    setNote(lang === "ha" && !voice ? m.ui.noHausaVoice : null);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  }

  async function share() {
    try {
      await navigator.share({ title: "ClimaSense", text: shareText(data, lang, label, ""), url: link });
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {canSpeak && (
          <button type="button" onClick={listen} aria-pressed={speaking} className={pill}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="currentColor">
              {speaking ? <path d="M6 6h12v12H6z" /> : <path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" />}
            </svg>
            {speaking ? m.ui.stop : m.ui.listen}
          </button>
        )}
        <a href={whatsappLink(shareText(data, lang, label, link))} target="_blank" rel="noopener noreferrer" className={pill}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20z" />
          </svg>
          {m.ui.whatsapp}
        </a>
        {canShare && (
          <button type="button" onClick={share} className={pill}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5" />
            </svg>
            {m.ui.share}
          </button>
        )}
      </div>
      {note && <p className="m-0 mt-2 text-[.875rem] text-ink2">{note}</p>}
    </div>
  );
}
