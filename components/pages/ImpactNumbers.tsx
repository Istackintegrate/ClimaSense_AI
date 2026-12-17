"use client";

import { useEffect, useState } from "react";
import { useCountUp } from "../../hooks/useCountUp";

interface Stats {
  activeSubscribers: number | null;
  placesCovered: number | null;
}

function Num({ value, label, note }: { value: number | null; label: string; note: string }) {
  const shown = useCountUp(value ?? 0, 1100);
  return (
    <div className="rounded-3xl border border-line bg-panel px-6 py-5">
      <p className="m-0 font-display text-[3.4rem] leading-none text-accent">{value === null ? "–" : shown}</p>
      <p className="m-0 mt-2 font-semibold">{label}</p>
      <p className="m-0 mt-0.5 text-[.85rem] text-ink2">{note}</p>
    </div>
  );
}

/** Live numbers from the service itself. Nothing here is estimated or made up. */
export function ImpactNumbers() {
  const [s, setS] = useState<Stats>({ activeSubscribers: null, placesCovered: null });
  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Stats | null) => j && setS(j))
      .catch(() => undefined);
  }, []);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Num value={s.activeSubscribers} label="Morning-alert subscribers" note="Confirmed email sign-ups, live" />
      <Num value={s.placesCovered} label="Places receiving alerts" note="Distinct towns and villages, live" />
      <Num value={2} label="Languages" note="Hausa and English, every screen" />
      <Num value={16} label="Daily decisions and health groups" note="9 field and life decisions, 7 health groups" />
    </div>
  );
}
