import type { Lang } from "../models/types";

export const SITE_TEXT: Record<Lang, { home: string; farmers: string; health: string; partner: string; menu: string; tagline: string; footer: string; sources: string }> = {
  en: {
    home: "Weather",
    farmers: "Farmers",
    health: "Health",
    partner: "Partners",
    menu: "Main menu",
    tagline: "Climate, farm and health intelligence for Northern Nigeria",
    footer: "Built in Katsina by Istack Integrated Solutions.",
    sources: "Data: Open-Meteo (CC BY 4.0), ECMWF and national weather models, CAMS air quality.",
  },
  ha: {
    home: "Yanayi",
    farmers: "Manoma",
    health: "Lafiya",
    partner: "Abokan hulɗa",
    menu: "Babban menu",
    tagline: "Bayanan yanayi, noma da lafiya don Arewacin Najeriya",
    footer: "An gina a Katsina ta Istack Integrated Solutions.",
    sources: "Bayanai: Open-Meteo (CC BY 4.0), samfuran yanayi na ECMWF da na ƙasashe, ingancin iska na CAMS.",
  },
};
