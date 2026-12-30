"use client";
import { tr } from "../../src/i18n/pick";

import { useEffect, useState } from "react";
import { MONTHS_SHORT } from "../../src/content/calendars";
import type { ClimateMonth, ClimateReport } from "../../src/models/climate";
import type { Lang, Units } from "../../src/models/types";
import { RegionNote } from "./RegionNote";

type Row = { key: keyof ClimateMonth; label: Record<Lang, string>; color: string };

const FARM: Row[] = [
  { key: "growing", label: { en: "Warm enough to grow", ha: "Lokacin noma", fr: "Assez chaud pour cultiver" }, color: "bg-[#15803d]" },
  { key: "needsWater", label: { en: "Needs watering", ha: "Ana buƙatar ban ruwa", fr: "Arrosage nécessaire" }, color: "bg-[#d9730d]" },
  { key: "wet", label: { en: "Rainy months", ha: "Watannin ruwa", fr: "Mois pluvieux" }, color: "bg-accent" },
  { key: "frost", label: { en: "Frost", ha: "Ƙanƙara", fr: "Gel" }, color: "bg-[#7dd3fc]" },
  { key: "heat", label: { en: "Very hot", ha: "Zafi sosai", fr: "Très chaud" }, color: "bg-[#dc2626]" },
];
const HEALTH: Row[] = [
  { key: "cold", label: { en: "Cold", ha: "Sanyi", fr: "Froid" }, color: "bg-accent" },
  { key: "heat", label: { en: "Heat", ha: "Zafi", fr: "Chaleur" }, color: "bg-[#dc2626]" },
  { key: "mosquito", label: { en: "Mosquito season", ha: "Lokacin sauro", fr: "Saison des moustiques" }, color: "bg-[#7c3aed]" },
  { key: "wet", label: { en: "Rainy months", ha: "Watannin ruwa", fr: "Mois pluvieux" }, color: "bg-[#0e7490]" },
];

/** A typical year for any place, worked out from its last ten years of weather. */
export function ClimateCalendar({ lat, lon, place, lang, units, kind }: { lat: number; lon: number; place: string; lang: Lang; units: Units; kind: "farm" | "health" }) {
  const [data, setData] = useState<ClimateReport | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setData(null);
    setFailed(false);
    fetch(`/api/climate?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: ClimateReport) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [lat, lon]);

  if (failed) return <RegionNote place={place} lang={lang} />;
  const now = new Date().getMonth() + 1;
  const rows = kind === "farm" ? FARM : HEALTH;
  const months = MONTHS_SHORT[lang];
  const temp = (c: number) => Math.round(units === "imperial" ? (c * 9) / 5 + 32 : c);
  const rain = (mm: number) => (units === "imperial" ? (mm / 25.4).toFixed(1) : Math.round(mm));
  const maxRain = data ? Math.max(1, ...data.months.map((m) => m.rain)) : 1;
  const title = tr(lang, `The year in ${place}`, `Yanayin shekara a ${place}`, `L'année à ${place}`);

  return (
    <section aria-labelledby={`h-climate-${kind}`} className="rounded-3xl bg-panel p-5 sm:p-6">
      <h2 id={`h-climate-${kind}`} className="m-0 mb-1 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      <p className="m-0 mb-4 text-[.88rem] text-ink2">
        {data ? tr(lang, `Typical weather, averaged over ${data.years}.`, `Matsakaicin yanayi na shekarun ${data.years}.`, `Météo habituelle, moyenne sur ${data.years}.`) : tr(lang, "Loading the past ten years of weather…", "Ana loda yanayin shekarun baya…", "Chargement des dix dernières années de météo…")}
      </p>
      {data && (
        <div className="relative overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-[.8rem]">
            <thead>
              <tr>
                <th scope="col" className="w-[34%] pb-2" />
                {months.map((m, i) => (
                  <th key={i} scope="col" className={`pb-2 text-center font-bold ${i + 1 === now ? "rounded-t-md bg-frost text-accent" : "text-ink2"}`}>
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <th scope="row" className="py-2 pr-2 text-left font-semibold leading-tight">
                  {tr(lang, "Rain", "Ruwan sama", "Pluie")} ({units === "imperial" ? "in" : "mm"})
                </th>
                {data.months.map((m) => (
                  <td key={m.month} className={`h-14 px-px align-bottom ${m.month === now ? "bg-frost" : ""}`}>
                    <span className="block rounded-t bg-accent/80" style={{ height: `${Math.max(2, (m.rain / maxRain) * 40)}px` }} title={`${rain(m.rain)}`} />
                    <span className="block text-center text-[.65rem] text-ink2 max-sm:sr-only">{rain(m.rain)}</span>
                  </td>
                ))}
              </tr>
              <tr className="border-t border-line">
                <th scope="row" className="py-2 pr-2 text-left font-semibold leading-tight">
                  {tr(lang, "Temp", "Ɗumi", "Temp.")} ({units === "imperial" ? "°F" : "°C"})
                </th>
                {data.months.map((m) => (
                  <td key={m.month} className={`py-2 text-center text-[.72rem] font-bold ${m.month === now ? "bg-frost" : ""}`}>
                    {temp(m.tempMean)}
                  </td>
                ))}
              </tr>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-line">
                  <th scope="row" className="py-2 pr-2 text-left font-semibold leading-tight">
                    {r.label[lang]}
                  </th>
                  {data.months.map((m) => (
                    <td key={m.month} className={`px-0.5 py-2 ${m.month === now ? "bg-frost" : ""}`}>
                      {m[r.key] ? <span className={`mx-auto block h-3.5 rounded ${r.color}`} title={r.label[lang]} /> : <span className="sr-only">-</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="m-0 mt-3 text-[.82rem] text-ink2">
        {tr(
          lang,
          "Worked out from the last 10 years of weather. Every year differs, so follow today's live advice above.",
          "An lissafa daga yanayin shekaru 10 da suka wuce. Kowace shekara daban ce, don haka bi shawarwarin yau da ke sama.",
          "Calculé à partir des 10 dernières années de météo. Chaque année est différente : suivez les conseils du jour ci-dessus.",
        )}
      </p>
    </section>
  );
}
