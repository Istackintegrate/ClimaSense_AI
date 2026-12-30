import type { Lang } from "../models/types";

export const SITE_TEXT: Record<Lang, { home: string; farmers: string; health: string; menu: string; tagline: string; footer: string; sources: string }> = {
  en: {
    home: "Weather",
    farmers: "Farmers",
    health: "Health",
    menu: "Main menu",
    tagline: "Climate, farm and health intelligence for anywhere in the world: search any place to see its weather and advice",
    footer: "Built in Katsina by Istack Integrated Solutions.",
    sources: "Data: Open-Meteo (CC BY 4.0), ECMWF and national weather models, CAMS air quality.",
  },
  ha: {
    home: "Yanayi",
    farmers: "Manoma",
    health: "Lafiya",
    menu: "Babban menu",
    tagline: "Bayanan yanayi, noma da lafiya na ko'ina a duniya: nemi kowane wuri don ganin yanayinsa da shawarwari",
    footer: "An gina a Katsina ta Istack Integrated Solutions.",
    sources: "Bayanai: Open-Meteo (CC BY 4.0), samfuran yanayi na ECMWF da na ƙasashe, ingancin iska na CAMS.",
  },
  fr: {
    home: "Météo",
    farmers: "Agriculteurs",
    health: "Santé",
    menu: "Menu principal",
    tagline: "Informations climat, agriculture et santé pour partout dans le monde : cherchez n'importe quel lieu pour voir sa météo et des conseils",
    footer: "Conçu à Katsina par Istack Integrated Solutions.",
    sources: "Données : Open-Meteo (CC BY 4.0), modèles météo de l'ECMWF et nationaux, qualité de l'air CAMS.",
  },
};
