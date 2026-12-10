"use client";

import { useEffect, useState } from "react";
import { shortPlace } from "../src/ui/format";
import { queryKey, type Query } from "../src/ui/query";
import { Panel } from "./Panels";

export interface SavedPlace {
  label: string;
  query: Query;
}

interface SavedProps {
  places: SavedPlace[];
  current: Query;
  onGo(p: SavedPlace): void;
  onRemove(index: number): void;
}

export function SavedPlaces({ places, current, onGo, onRemove }: SavedProps) {
  return (
    <Panel title="Saved places" id="h-saved">
      {places.length === 0 ? (
        <p className="m-0 text-[.95rem] text-ink2">Save a place to check it in one tap.</p>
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
                <button type="button" onClick={() => onRemove(i)} aria-label={`Remove ${name}`} className="min-h-11 min-w-11 border-0 bg-transparent text-lg text-ink2">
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

export function ConnectorPanel() {
  const [url, setUrl] = useState("/api/mcp");
  const [label, setLabel] = useState("Copy");

  useEffect(() => {
    setUrl(`${window.location.origin}/api/mcp`);
  }, []);

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      ok = false;
    }
    setLabel(ok ? "Copied" : "Press and hold the address to copy");
    setTimeout(() => setLabel("Copy"), 2000);
  }

  return (
    <details className="rounded-2xl bg-panel px-[18px] py-4">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Use ClimaSense in Claude</summary>
      <p className="my-2.5 text-[.95rem] text-ink2">Add this address as a custom connector in Claude, then ask for the weather in any city.</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-[1_1_200px] break-words rounded-lg bg-paper px-2.5 py-2 text-[.85rem]">{url}</code>
        <button type="button" onClick={copy} aria-live="polite" className="min-h-11 rounded-lg border border-line bg-panel px-3 font-semibold">
          {label}
        </button>
      </div>
    </details>
  );
}
