"use client";

import { useEffect, useState } from "react";
import { arcPoint, type SunInfo } from "../src/ui/format";

// The sun slides to its place once when the page first loads, never again.
let introPlayed = false;

interface Props {
  info: SunInfo;
  isDay: boolean;
  sunrise: string;
  sunset: string;
  sunriseLabel: string;
  sunsetLabel: string;
}

export function SunArc({ info, isDay, sunrise, sunset, sunriseLabel, sunsetLabel }: Props) {
  const [k, setK] = useState(introPlayed ? 1 : 0);

  useEffect(() => {
    if (introPlayed) {
      setK(1);
      return;
    }
    introPlayed = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setK(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      setK(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const target = Math.max(0, Math.min(1, info.t));
  const t = target * k;
  const p = arcPoint(t);
  const showSun = isDay && info.up;

  return (
    <figure className="m-0 w-full max-w-[440px] justify-self-end">
      <svg viewBox="0 0 320 120" role="img" aria-label={`${info.message}. ${sunriseLabel} ${sunrise}, ${sunsetLabel} ${sunset}.`} className="block h-auto w-full overflow-visible">
        <line x1="6" y1="104" x2="314" y2="104" stroke="rgba(255,255,255,.45)" strokeWidth="1.5" />
        <path d="M20 104 A140 88 0 0 1 300 104" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path
          d="M20 104 A140 88 0 0 1 300 104"
          fill="none"
          stroke="#ffd36b"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${info.up ? t : 0} 2`}
          opacity={info.up && t > 0.002 ? 1 : 0}
        />
        <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
          {showSun ? (
            <>
              <circle r="20" fill="#fff" opacity=".2" />
              <circle r="11" fill="#ffd36b" />
            </>
          ) : (
            <>
              <mask id="crescent" maskUnits="userSpaceOnUse" x="-20" y="-20" width="40" height="40">
                <rect x="-20" y="-20" width="40" height="40" fill="#fff" />
                <circle cx="6" cy="-3" r="9" fill="#000" />
              </mask>
              <circle r="11" fill="#eef2ff" mask="url(#crescent)" />
            </>
          )}
        </g>
      </svg>
      <figcaption className="mt-1.5 flex flex-wrap justify-between gap-x-2 gap-y-1 text-[.9rem]">
        <span>
          {sunriseLabel} {sunrise}
        </span>
        <strong className="text-center font-semibold">{info.message}</strong>
        <span>
          {sunsetLabel} {sunset}
        </span>
      </figcaption>
    </figure>
  );
}
