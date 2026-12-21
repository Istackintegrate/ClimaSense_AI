import type { CSSProperties } from "react";
import { spread, type Scene } from "../src/ui/scene";

/**
 * Animated weather behind the hero: each kind of weather has its own picture, so you can tell what it
 * is like outside at a glance. Hot days blaze with rising heat waves, Harmattan days blow dust across,
 * cold days frost over, windy days gust, rain falls and splashes, storms flash with lightning, and nights
 * show the moon and stars. Purely decorative (hidden from screen readers), transform and opacity only so
 * it stays smooth on cheap phones, stops under "reduce motion", and can be paused with the button.
 */
export function WeatherScene({ scene }: { scene: Scene }) {
  const { kind, feel, intensity, dust, windy } = scene;
  const hot = feel === "hot";
  return (
    <div aria-hidden="true" className="ws pointer-events-none absolute inset-0 overflow-hidden">
      {hot && <span className="ws-glow absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(120%_80%_at_70%_100%,rgba(255,170,60,.45),transparent_70%)]" />}
      {kind === "sunny" && <Sun hot={hot} dim={dust === 2} />}
      {kind === "night" && (
        <>
          <Stars />
          <Moon />
        </>
      )}
      {(kind === "cloudy" || kind === "rain" || kind === "storm" || kind === "snow") && <Clouds dark={kind !== "cloudy"} fast={windy} />}
      {(kind === "rain" || kind === "storm") && <Rain count={[34, 60, 90][intensity - 1]!} />}
      {(kind === "rain" || kind === "storm") && <Splashes />}
      {kind === "storm" && <Lightning />}
      {kind === "snow" && <Flakes count={[25, 40, 60][intensity - 1]!} />}
      {kind === "fog" && <Fog />}
      {dust > 0 && <Dust heavy={dust === 2} />}
      {windy && <Gusts />}
      {feel === "cold" && kind !== "snow" && <Frost />}
      {hot && <HeatWaves />}
    </div>
  );
}

const at = (style: CSSProperties) => style;

/** A bright sun; on hot days it is bigger, orange and pulses; behind Harmattan dust it is pale. */
function Sun({ hot, dim }: { hot: boolean; dim: boolean }) {
  const ray = hot ? "rgba(255,200,90,.55)" : "rgba(255,236,170,.45)";
  return (
    <div className={`absolute -right-24 top-[34%] sm:-right-12 sm:-top-16 ${hot ? "size-80 sm:size-96" : "size-72 sm:size-80"} ${dim ? "opacity-60" : ""}`}>
      <span className={`absolute inset-0 rounded-full ${hot ? "ws-blaze bg-[radial-gradient(circle,rgba(255,170,50,.75),rgba(255,120,40,0)_65%)]" : "ws-glow bg-[radial-gradient(circle,rgba(255,226,120,.55),rgba(255,226,120,0)_65%)]"}`} />
      <svg viewBox="-100 -100 200 200" className={`absolute inset-0 size-full ${hot ? "ws-spin-fast" : "ws-spin"}`}>
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="0" y1="-50" x2="0" y2={i % 2 ? -76 : -88} stroke={ray} strokeWidth="6" strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
      </svg>
      <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id={hot ? "sun-hot" : "sun"} cx="40%" cy="38%">
            <stop offset="0%" stopColor={hot ? "#fff3b0" : "#fffbe0"} />
            <stop offset="60%" stopColor={hot ? "#ffb52e" : "#ffd84a"} />
            <stop offset="100%" stopColor={hot ? "#f97316" : "#ffc21a"} />
          </radialGradient>
        </defs>
        <circle r="38" fill={`url(#${hot ? "sun-hot" : "sun"})`} />
      </svg>
    </div>
  );
}

/** Wavy lines that rise and fade, like air shimmering over hot ground. */
function HeatWaves() {
  const r = spread(16, 31);
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 120 30"
          className="ws-heat absolute bottom-0 w-28 text-[rgba(255,214,150,.6)] sm:w-40"
          style={at({ left: `${r[i * 2]! * 92}%`, animationDuration: `${3.2 + r[i * 2 + 1]! * 2}s`, animationDelay: `${-r[i * 2 + 1]! * 5}s` })}
        >
          <path d="M0 15 Q15 3 30 15 T60 15 T90 15 T120 15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ))}
    </>
  );
}

function Stars() {
  const r = spread(44, 7);
  return (
    <>
      {Array.from({ length: 22 }, (_, i) => (
        <span
          key={i}
          className="ws-twinkle absolute rounded-full bg-white"
          style={at({ left: `${r[i * 2]! * 100}%`, top: `${r[i * 2 + 1]! * 70}%`, width: i % 4 ? 2 : 3, height: i % 4 ? 2 : 3, animationDelay: `${(i % 6) * 0.7}s` })}
        />
      ))}
    </>
  );
}

/** A crescent moon with a soft halo. */
function Moon() {
  return (
    <div className="absolute -right-6 top-[38%] size-44 sm:right-10 sm:top-8 sm:size-52">
      <span className="ws-glow absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(220,232,255,.35),rgba(220,232,255,0)_65%)]" />
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 size-full">
        <defs>
          <mask id="moon-cut">
            <rect x="-50" y="-50" width="100" height="100" fill="white" />
            <circle cx="12" cy="-8" r="20" fill="black" />
          </mask>
        </defs>
        <circle r="22" fill="#f4f1de" mask="url(#moon-cut)" />
      </svg>
    </div>
  );
}

function Cloud({ className, style }: { className: string; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 90" className={`ws-drift absolute ${className}`} style={style}>
      <path d="M40 80h120a30 30 0 0 0 0-60 40 40 0 0 0-75-8A32 32 0 0 0 40 80z" fill="currentColor" />
    </svg>
  );
}

function Clouds({ dark, fast }: { dark: boolean; fast: boolean }) {
  const tone = dark ? "text-white/25" : "text-white/35";
  const k = fast ? 0.35 : 1;
  return (
    <>
      <Cloud className={`top-[6%] w-56 ${tone}`} style={{ animationDuration: `${70 * k}s`, animationDelay: "-10s" }} />
      <Cloud className={`top-[30%] w-72 ${tone}`} style={{ animationDuration: `${95 * k}s`, animationDelay: "-60s" }} />
      <Cloud className={`top-[58%] w-44 ${tone}`} style={{ animationDuration: `${60 * k}s`, animationDelay: "-35s" }} />
      <Cloud className={`top-[16%] w-40 ${tone}`} style={{ animationDuration: `${80 * k}s`, animationDelay: "-48s" }} />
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
          className="ws-rain absolute -top-10 h-9 w-[1.5px] rounded-full bg-gradient-to-b from-white/0 to-white/75"
          style={at({ left: `${r[i * 2]! * 105}%`, animationDuration: `${0.55 + r[i * 2 + 1]! * 0.45}s`, animationDelay: `${-r[i * 2 + 1]! * 2}s` })}
        />
      ))}
    </>
  );
}

/** Small rings where drops hit the ground. */
function Splashes() {
  const r = spread(20, 41);
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="ws-splash absolute bottom-3 h-2 w-6 rounded-[50%] border border-white/60"
          style={at({ left: `${r[i * 2]! * 95}%`, animationDelay: `${-r[i * 2 + 1]! * 1.2}s` })}
        />
      ))}
    </>
  );
}

/** A jagged bolt that strikes now and then, with a flash of the whole sky. */
function Lightning() {
  return (
    <>
      <span className="ws-flash absolute inset-0 bg-white" />
      <svg viewBox="0 0 60 140" className="ws-bolt absolute right-[18%] top-0 h-48 text-[#fff6c2] drop-shadow-[0_0_12px_rgba(255,246,194,.9)] sm:h-64">
        <path d="M34 0 L12 70 H30 L18 140 L52 52 H33 L46 0 Z" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 60 140" className="ws-bolt-late absolute left-[22%] top-0 h-32 text-[#fff6c2] drop-shadow-[0_0_10px_rgba(255,246,194,.8)]">
        <path d="M34 0 L12 70 H30 L18 140 L52 52 H33 L46 0 Z" fill="currentColor" />
      </svg>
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
            className={`ws-snow absolute -top-3 rounded-full bg-white ${faint ? "opacity-50" : "opacity-80"}`}
            style={at({ left: `${r[i * 2]! * 100}%`, width: size, height: size, animationDuration: `${6 + r[i * 2 + 1]! * 6}s`, animationDelay: `${-r[i * 2]! * 12}s` })}
          />
        );
      })}
    </>
  );
}

/** Harmattan: a sandy haze rolling across, with dust grains blowing sideways. */
function Dust({ heavy }: { heavy: boolean }) {
  const count = heavy ? 60 : 28;
  const r = spread(count * 3, 53);
  return (
    <>
      <span className={`ws-haze absolute -inset-x-1/4 inset-y-0 bg-[linear-gradient(100deg,transparent_0%,rgba(222,184,135,.35)_30%,rgba(210,170,120,.15)_55%,rgba(222,184,135,.35)_80%,transparent_100%)] ${heavy ? "" : "opacity-60"}`} />
      {Array.from({ length: count }, (_, i) => {
        const size = 2 + Math.round(r[i * 3 + 2]! * 3);
        return (
          <span
            key={i}
            className="ws-dust absolute left-0 rounded-full bg-[#f3d9a8]"
            style={at({ top: `${r[i * 3]! * 100}%`, width: size, height: size, opacity: 0.5 + r[i * 3 + 2]! * 0.4, animationDuration: `${3 + r[i * 3 + 1]! * 4}s`, animationDelay: `${-r[i * 3 + 1]! * 7}s` })}
          />
        );
      })}
    </>
  );
}

/** Streaks of wind sweeping across. */
function Gusts() {
  const r = spread(14, 61);
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 200 20"
          className="ws-gust absolute left-0 w-48 text-white/55 sm:w-64"
          style={at({ top: `${10 + r[i * 2]! * 75}%`, animationDuration: `${2.2 + r[i * 2 + 1]! * 1.6}s`, animationDelay: `${-r[i * 2 + 1]! * 4}s` })}
        >
          <path d={i % 2 ? "M0 10 H150 q20 0 20 -6" : "M0 10 H170"} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ))}
    </>
  );
}

/** Cold: icy edges, a slowly turning snow crystal and drifting ice sparkles. */
function Frost() {
  const r = spread(24, 71);
  return (
    <>
      <span className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[rgba(220,240,255,.35)] to-transparent" />
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[rgba(220,240,255,.35)] to-transparent" />
      <svg viewBox="-50 -50 100 100" className="ws-spin-slow absolute -left-12 bottom-[8%] size-40 text-white/40 sm:-left-6 sm:bottom-4 sm:size-52">
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 60})`} stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <line x1="0" y1="0" x2="0" y2="-42" />
            <line x1="0" y1="-26" x2="-10" y2="-36" />
            <line x1="0" y1="-26" x2="10" y2="-36" />
            <line x1="0" y1="-12" x2="-7" y2="-19" />
            <line x1="0" y1="-12" x2="7" y2="-19" />
          </g>
        ))}
      </svg>
      {Array.from({ length: 12 }, (_, i) => (
        <svg
          key={i}
          viewBox="-10 -10 20 20"
          className="ws-crystal absolute -top-4 size-3.5 text-white/80"
          style={at({ left: `${r[i * 2]! * 100}%`, animationDuration: `${7 + r[i * 2 + 1]! * 6}s`, animationDelay: `${-r[i * 2]! * 13}s` })}
        >
          <path d="M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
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
          className="ws-fog absolute -left-1/4 h-16 w-[150%] rounded-full bg-white/25 blur-xl"
          style={at({ top: `${top}%`, animationDuration: `${24 + i * 8}s`, animationDelay: `${-i * 6}s` })}
        />
      ))}
    </>
  );
}
