import type { CSSProperties } from "react";
import { spread, type Scene } from "../src/ui/scene";

/**
 * Animated weather behind the hero. Purely decorative (hidden from screen readers), uses only
 * transform and opacity so it stays smooth on cheap phones, stops under "reduce motion", and can
 * be paused with the button in the header.
 */
export function WeatherScene({ scene }: { scene: Scene }) {
  const { kind, feel, intensity } = scene;
  return (
    <div aria-hidden="true" className="ws pointer-events-none absolute inset-0 overflow-hidden">
      {kind === "sunny" && <Sun />}
      {kind === "night" && <Stars />}
      {(kind === "cloudy" || kind === "rain" || kind === "storm" || kind === "snow") && <Clouds dark={kind !== "cloudy"} />}
      {(kind === "rain" || kind === "storm") && <Rain count={[30, 55, 85][intensity - 1]!} />}
      {kind === "storm" && <span className="ws-flash absolute inset-0 bg-white" />}
      {kind === "snow" && <Flakes count={[25, 40, 60][intensity - 1]!} />}
      {kind === "fog" && <Fog />}
      {feel === "cold" && kind !== "snow" && <Frost />}
      {feel === "hot" && <Heat />}
    </div>
  );
}

const at = (style: CSSProperties) => style;

function Sun() {
  return (
    <div className="absolute -right-28 top-[38%] size-72 sm:-right-16 sm:-top-20 sm:size-80">
      <span className="ws-glow absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,226,140,.4),rgba(255,226,140,0)_65%)]" />
      <svg viewBox="-100 -100 200 200" className="ws-spin absolute inset-0 size-full">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="0" y1="-48" x2="0" y2="-82" stroke="rgba(255,236,170,.3)" strokeWidth="5" strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="34" fill="rgba(255,214,107,.35)" />
      </svg>
    </div>
  );
}

function Stars() {
  const r = spread(36, 7);
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className="ws-twinkle absolute rounded-full bg-white"
          style={at({ left: `${r[i * 2]! * 100}%`, top: `${r[i * 2 + 1]! * 70}%`, width: i % 4 ? 2 : 3, height: i % 4 ? 2 : 3, animationDelay: `${(i % 6) * 0.7}s` })}
        />
      ))}
    </>
  );
}

function Cloud({ className, style }: { className: string; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 90" className={`ws-drift absolute ${className}`} style={style}>
      <path d="M40 80h120a30 30 0 0 0 0-60 40 40 0 0 0-75-8A32 32 0 0 0 40 80z" fill="currentColor" />
    </svg>
  );
}

function Clouds({ dark }: { dark: boolean }) {
  const tone = dark ? "text-white/20" : "text-white/30";
  return (
    <>
      <Cloud className={`top-[6%] w-56 ${tone}`} style={{ animationDuration: "70s", animationDelay: "-10s" }} />
      <Cloud className={`top-[30%] w-72 ${tone}`} style={{ animationDuration: "95s", animationDelay: "-60s" }} />
      <Cloud className={`top-[58%] w-44 ${tone}`} style={{ animationDuration: "60s", animationDelay: "-35s" }} />
    </>
  );
}

function Rain({ count }: { count: number }) {
  const r = spread(count * 2, 11);
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="ws-rain absolute -top-10 h-8 w-px bg-gradient-to-b from-white/0 to-white/60"
          style={at({ left: `${r[i * 2]! * 105}%`, animationDuration: `${0.6 + r[i * 2 + 1]! * 0.5}s`, animationDelay: `${-r[i * 2 + 1]! * 2}s` })}
        />
      ))}
    </>
  );
}

function Flakes({ count, faint = false }: { count: number; faint?: boolean }) {
  const r = spread(count * 2, 23);
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const size = 3 + Math.round(r[i * 2 + 1]! * 4);
        return (
          <span
            key={i}
            className={`ws-snow absolute -top-3 rounded-full bg-white ${faint ? "opacity-40" : "opacity-70"}`}
            style={at({ left: `${r[i * 2]! * 100}%`, width: size, height: size, animationDuration: `${6 + r[i * 2 + 1]! * 6}s`, animationDelay: `${-r[i * 2]! * 12}s` })}
          />
        );
      })}
    </>
  );
}

function Frost() {
  return (
    <>
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-sky-100/25 to-transparent" />
      <svg viewBox="-50 -50 100 100" className="ws-spin-slow absolute -right-10 top-[42%] size-40 text-white/20 sm:top-6">
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 60})`} stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <line x1="0" y1="0" x2="0" y2="-42" />
            <line x1="0" y1="-26" x2="-9" y2="-35" />
            <line x1="0" y1="-26" x2="9" y2="-35" />
          </g>
        ))}
      </svg>
      <Flakes count={14} faint />
    </>
  );
}

function Heat() {
  return (
    <>
      {[20, 45, 70].map((top, i) => (
        <svg key={top} viewBox="0 0 400 20" preserveAspectRatio="none" className="ws-shimmer absolute left-0 h-5 w-[200%] text-white/20" style={at({ top: `${top}%`, animationDelay: `${-i * 2}s` })}>
          <path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 T250 10 T300 10 T350 10 T400 10" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      ))}
    </>
  );
}

function Fog() {
  return (
    <>
      {[18, 42, 66].map((top, i) => (
        <span
          key={top}
          className="ws-fog absolute -left-1/4 h-16 w-[150%] rounded-full bg-white/20 blur-xl"
          style={at({ top: `${top}%`, animationDuration: `${24 + i * 8}s`, animationDelay: `${-i * 6}s` })}
        />
      ))}
    </>
  );
}
