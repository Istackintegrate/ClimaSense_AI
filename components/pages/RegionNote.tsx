import type { Lang } from "../../src/models/types";

/** Shown instead of the Northern Nigeria calendars when the chosen place is somewhere else. */
export function RegionNote({ place, lang }: { place?: string; lang: Lang }) {
  const where = place ?? (lang === "ha" ? "wannan wuri" : "this place");
  return (
    <section className="rounded-3xl border border-line bg-panel p-5 sm:p-6">
      <h2 className="m-0 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">{lang === "ha" ? `Kalandar yanayi ta ${where}` : `Seasonal calendar for ${where}`}</h2>
      <p className="m-0 mt-2 text-ink2">
        {lang === "ha"
          ? "Kalandar shekara da muke da ita ta Arewacin Najeriya ce kawai. Ga wannan wuri, bi shawarwarin yau da ke sama, waɗanda ke bin ainihin yanayin wurin."
          : "Our yearly calendar is made for Northern Nigeria only. For this place, follow today's advice above: it comes from the live weather there."}
      </p>
    </section>
  );
}
