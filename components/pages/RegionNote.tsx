import { tr } from "../../src/i18n/pick";
import type { Lang } from "../../src/models/types";

/** Shown instead of the Northern Nigeria calendars when the chosen place is somewhere else. */
export function RegionNote({ place, lang }: { place?: string; lang: Lang }) {
  const where = place ?? tr(lang, "this place", "wannan wuri", "ce lieu");
  return (
    <section className="rounded-3xl border border-line bg-panel p-5 sm:p-6">
      <h2 className="m-0 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">{tr(lang, `Seasonal calendar for ${where}`, `Kalandar yanayi ta ${where}`, `Calendrier saisonnier de ${where}`)}</h2>
      <p className="m-0 mt-2 text-ink2">
        {tr(
          lang,
          "Our yearly calendar is made for Northern Nigeria only. For this place, follow today's advice above: it comes from the live weather there.",
          "Kalandar shekara da muke da ita ta Arewacin Najeriya ce kawai. Ga wannan wuri, bi shawarwarin yau da ke sama, waɗanda ke bin ainihin yanayin wurin.",
          "Notre calendrier annuel est fait pour le nord du Nigeria seulement. Pour ce lieu, suivez les conseils du jour ci-dessus : ils viennent de la météo en direct.",
        )}
      </p>
    </section>
  );
}
