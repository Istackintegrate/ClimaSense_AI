import type { Lang } from "../models/types";

/** 0 = none, 1 = some, 2 = main. One value per month, January first. */
export type Intensity = 0 | 1 | 2;

export interface CropRow {
  id: string;
  name: Record<Lang, string>;
  /** Per month: "" idle, "p" planting, "g" growing, "h" harvest. */
  months: ("" | "p" | "g" | "h")[];
}

/** Typical rain-fed calendar for the Sudan savanna around Katsina. Exact dates move with the start of the rains. */
export const CROPS: CropRow[] = [
  { id: "millet", name: { en: "Millet", ha: "Gero", fr: "Mil" }, months: ["", "", "", "", "", "p", "g", "g", "h", "h", "", ""] },
  { id: "sorghum", name: { en: "Sorghum", ha: "Dawa", fr: "Sorgho" }, months: ["", "", "", "", "", "p", "p", "g", "g", "h", "h", ""] },
  { id: "maize", name: { en: "Maize", ha: "Masara", fr: "Maïs" }, months: ["", "", "", "", "", "p", "g", "g", "h", "", "", ""] },
  { id: "cowpea", name: { en: "Cowpea", ha: "Wake", fr: "Niébé" }, months: ["", "", "", "", "", "", "p", "p", "g", "h", "", ""] },
  { id: "groundnut", name: { en: "Groundnut", ha: "Gyaɗa", fr: "Arachide" }, months: ["", "", "", "", "", "p", "p", "g", "h", "h", "", ""] },
  { id: "vegetables", name: { en: "Dry-season vegetables (irrigated)", ha: "Kayan lambu na rani (ban ruwa)", fr: "Maraîchage de saison sèche (irrigué)" }, months: ["h", "h", "h", "", "", "", "", "", "", "p", "p", "g"] },
];

export interface RiskRow {
  id: string;
  name: Record<Lang, string>;
  months: Intensity[];
}

/** Typical yearly pattern of weather-related health risks in Northern Nigeria. */
export const HEALTH_RISKS: RiskRow[] = [
  { id: "cold", name: { en: "Cold nights", ha: "Dararen sanyi", fr: "Nuits froides" }, months: [2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2] },
  { id: "dust", name: { en: "Harmattan dust", ha: "Ƙurar hunturu", fr: "Poussière d'harmattan" }, months: [2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2] },
  { id: "meningitis", name: { en: "Meningitis season", ha: "Lokacin sanƙarau", fr: "Saison de la méningite" }, months: [1, 2, 2, 2, 1, 1, 0, 0, 0, 0, 0, 1] },
  { id: "heat", name: { en: "Heat stress", ha: "Zafi mai tsanani", fr: "Coups de chaleur" }, months: [0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 0] },
  { id: "malaria", name: { en: "Malaria", ha: "Zazzaɓin cizon sauro", fr: "Paludisme" }, months: [0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 1, 0] },
  { id: "cholera", name: { en: "Cholera and floods", ha: "Kwalara da ambaliya", fr: "Choléra et inondations" }, months: [0, 0, 0, 0, 0, 1, 2, 2, 2, 1, 0, 0] },
];

export const MONTHS_SHORT: Record<Lang, string[]> = {
  en: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  ha: ["J", "F", "M", "A", "M", "Y", "Y", "A", "S", "O", "N", "D"],
  fr: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
};

/** Good practice for the time of year, from standard extension advice. */
export const FARM_PRACTICE: Record<Lang, Record<"harmattan" | "preseason" | "rains" | "harvest", string[]>> = {
  en: {
    harmattan: [
      "Water dry-season crops early in the morning or late afternoon to lose less to the dry wind.",
      "Cover the soil with straw or crop leftovers (mulch) to keep moisture in.",
      "Keep stored grain dry and in airtight (hermetic) bags to stop weevils.",
    ],
    preseason: [
      "Clear and prepare land, and spread manure before the rains.",
      "Buy certified seed early, and choose early-maturing varieties if the rains are often short.",
      "Repair bunds and ridges so the first rains soak in instead of running off.",
    ],
    rains: [
      "Plant after about 20 mm of rain has soaked the soil, not after the first shower.",
      "Weed early: the first 2 to 3 weeks after planting matter most.",
      "Check maize leaves for fall armyworm every week, and ask your extension officer before spraying.",
    ],
    harvest: [
      "Dry grain well on a clean tarpaulin, not on bare ground, to prevent aflatoxin mould.",
      "Store grain in airtight bags once it is fully dry.",
      "Leave crop leftovers on the field to protect the soil through the dry season.",
    ],
  },
  ha: {
    harmattan: [
      "Yi ban ruwa ga amfanin rani da sassafe ko da yamma don rage asarar ruwa ga iska mai bushewa.",
      "Rufe ƙasa da ciyawa ko sauran kara don riƙe danshi.",
      "Ajiye hatsi a bushe a cikin buhunan da ba sa shiga iska don hana ƙwari.",
    ],
    preseason: [
      "Share gona ka shirya ta, ka zuba taki kafin damina.",
      "Sayi iri mai inganci da wuri, ka zaɓi irin da ke saurin nuna idan damina na yawan gajarta.",
      "Gyara kunyoyi don ruwan farko ya shiga ƙasa maimakon ya kwarara.",
    ],
    rains: [
      "Shuka bayan ruwa kusan mm 20 ya jiƙa ƙasa, ba bayan yayyafin farko ba.",
      "Yi noman ciyawa da wuri: makonni 2 zuwa 3 na farko bayan shuka sun fi muhimmanci.",
      "Duba ganyen masara don tsutsar fall armyworm kowane mako, ka tambayi jami'in noma kafin fesawa.",
    ],
    harvest: [
      "Shanya hatsi sosai a kan tabarma mai tsabta, ba a ƙasa ba, don hana gurɓatar aflatoxin.",
      "Ajiye hatsi a buhunan da ba sa shiga iska bayan ya bushe sosai.",
      "Bar sauran kara a gona don kare ƙasa a lokacin rani.",
    ],
  },
  fr: {
    harmattan: [
      "Arrosez les cultures de saison sèche tôt le matin ou en fin d'après-midi pour perdre moins d'eau au vent sec.",
      "Couvrez le sol de paille ou de résidus de culture (paillage) pour garder l'humidité.",
      "Gardez les grains au sec dans des sacs hermétiques pour éviter les charançons.",
    ],
    preseason: [
      "Défrichez et préparez la terre, et épandez la fumure avant les pluies.",
      "Achetez tôt des semences certifiées, et choisissez des variétés précoces si les pluies sont souvent courtes.",
      "Réparez les diguettes et les billons pour que les premières pluies s'infiltrent au lieu de ruisseler.",
    ],
    rains: [
      "Semez après environ 20 mm de pluie qui ont mouillé le sol, pas après la première averse.",
      "Désherbez tôt : les 2 à 3 premières semaines après le semis comptent le plus.",
      "Vérifiez chaque semaine les feuilles de maïs contre la chenille légionnaire, et demandez à votre agent agricole avant de traiter.",
    ],
    harvest: [
      "Séchez bien les grains sur une bâche propre, pas sur le sol nu, pour éviter les moisissures à aflatoxine.",
      "Stockez les grains dans des sacs hermétiques une fois bien secs.",
      "Laissez les résidus de culture au champ pour protéger le sol pendant la saison sèche.",
    ],
  },
};

export function farmSeason(month: number): "harmattan" | "preseason" | "rains" | "harvest" {
  if (month === 12 || month <= 2) return "harmattan";
  if (month <= 5) return "preseason";
  if (month <= 9) return "rains";
  return "harvest";
}

/** Roughly Northern Nigeria (Kwara and Niger states up to the Niger border): where these calendars hold. */
export function inNorthernNigeria(lat: number, lon: number): boolean {
  return lat >= 8.5 && lat <= 14.3 && lon >= 2.6 && lon <= 14.7;
}
