import type { Lang } from "../models/types";

export interface ShareText {
  title: string;
  intro: string;
  nameLabel: string;
  namePlaceholder: string;
  howLong: string;
  hours: Record<1 | 24 | 72, string>;
  share: string;
  needName: string;
  sharing: string;
  yourCode: string;
  until(time: string): string;
  copyCode: string;
  copyLink: string;
  maps: string;
  mapsNote: string;
  copied: string;
  whatsapp: string;
  message(name: string | null, code: string, link: string, map: string): string;
  stop: string;
  privacy: string;
  openTitle: string;
  openLabel: string;
  open: string;
  openHint: string;
  sharedBy(name: string | null, place?: string | null): string;
  errors: { location: string; notFound: string; badCode: string; tooMany: string; off: string; other: string };
}

const en: ShareText = {
  title: "Share your location",
  intro: "Get a code a friend or family member can type here to see the weather where you are.",
  nameLabel: "Your name",
  namePlaceholder: "e.g. Aisha",
  howLong: "Share for",
  hours: { 1: "1 hour", 24: "1 day", 72: "3 days" },
  share: "Share my location",
  needName: "Type your name first, so people know whose location this is.",
  sharing: "Getting your location…",
  yourCode: "Your share code",
  until: (t) => `Shared until ${t}`,
  copyCode: "Copy code",
  copyLink: "Copy link",
  maps: "Open in Google Maps",
  mapsNote: "The map shows the exact spot that was shared.",
  copied: "Copied",
  whatsapp: "Send on WhatsApp",
  message: (name, code, link, map) => `${name ? `${name} shared` : "I shared"} a location on ClimaSense. Open ${link} or type the code ${code} in the search box to see the weather there. Map: ${map}`,
  stop: "Stop sharing",
  privacy: "Your exact location is shared with anyone who has the code, until the time runs out or you stop sharing.",
  openTitle: "Open a shared location",
  openLabel: "Share code",
  open: "Open",
  openHint: "You can also type a code in the search box at the top.",
  sharedBy: (name, place) => (place ? (name ? `${name} in ${place}` : `Shared location: ${place}`) : name ? `${name}'s location` : "Shared location"),
  errors: {
    location: "We couldn't get your location. Allow location access for this site and try again.",
    notFound: "That code doesn't exist or has expired. Ask for a new one.",
    badCode: "A share code is 6 letters and numbers, like KT4 F7Q.",
    tooMany: "Too many shares just now. Try again in a little while.",
    off: "Location sharing isn't switched on yet.",
    other: "Something went wrong. Try again.",
  },
};

const ha: ShareText = {
  title: "Raba wurinka",
  intro: "Sami lamba da aboki ko ɗan uwa zai rubuta a nan don ganin yanayin inda kake.",
  nameLabel: "Sunanka",
  namePlaceholder: "misali Aisha",
  howLong: "Raba na",
  hours: { 1: "Awa 1", 24: "Kwana 1", 72: "Kwana 3" },
  share: "Raba wurina",
  needName: "Rubuta sunanka tukuna, don a san wurin wane ne.",
  sharing: "Ana neman wurinka…",
  yourCode: "Lambar rabawarka",
  until: (t) => `An raba har ${t}`,
  copyCode: "Kwafi lamba",
  copyLink: "Kwafi mahaɗa",
  maps: "Buɗe a Google Maps",
  mapsNote: "Taswirar tana nuna ainihin wurin da aka raba.",
  copied: "An kwafa",
  whatsapp: "Aika ta WhatsApp",
  message: (name, code, link, map) => `${name ? `${name} ya raba` : "Na raba"} wuri a ClimaSense. Buɗe ${link} ko rubuta lamba ${code} a akwatin nema don ganin yanayin wurin. Taswira: ${map}`,
  stop: "Daina rabawa",
  privacy: "Ainihin wurinka ana raba shi da duk wanda ke da lambar, har lokaci ya ƙare ko ka daina rabawa.",
  openTitle: "Buɗe wurin da aka raba",
  openLabel: "Lambar rabawa",
  open: "Buɗe",
  openHint: "Za ka iya rubuta lamba a akwatin nema a sama.",
  sharedBy: (name, place) => (place ? (name ? `${name} a ${place}` : `Wurin da aka raba: ${place}`) : name ? `Wurin ${name}` : "Wurin da aka raba"),
  errors: {
    location: "Ba mu sami wurinka ba. Ba wa shafin izinin sanin wuri ka sake gwadawa.",
    notFound: "Wannan lambar ba ta nan ko ta ƙare. Nemi sabuwa.",
    badCode: "Lambar rabawa haruffa da lambobi 6 ce, kamar KT4 F7Q.",
    tooMany: "An yi rabawa da yawa yanzu. Sake gwadawa nan gaba kaɗan.",
    off: "Ba a kunna raba wuri ba tukuna.",
    other: "Wani abu ya faru. Sake gwadawa.",
  },
};

const fr: ShareText = {
  title: "Partager votre position",
  intro: "Obtenez un code qu'un ami ou un proche peut saisir ici pour voir la météo là où vous êtes.",
  nameLabel: "Votre nom",
  namePlaceholder: "ex. Aïcha",
  howLong: "Partager pendant",
  hours: { 1: "1 heure", 24: "1 jour", 72: "3 jours" },
  share: "Partager ma position",
  needName: "Saisissez d'abord votre nom, pour qu'on sache à qui est cette position.",
  sharing: "Recherche de votre position…",
  yourCode: "Votre code de partage",
  until: (t) => `Partagé jusqu'à ${t}`,
  copyCode: "Copier le code",
  copyLink: "Copier le lien",
  maps: "Ouvrir dans Google Maps",
  mapsNote: "La carte montre l'endroit exact qui a été partagé.",
  copied: "Copié",
  whatsapp: "Envoyer sur WhatsApp",
  message: (name, code, link, map) => `${name ? `${name} a partagé` : "J'ai partagé"} une position sur ClimaSense. Ouvrez ${link} ou saisissez le code ${code} dans la recherche pour voir la météo là-bas. Carte : ${map}`,
  stop: "Arrêter le partage",
  privacy: "Votre position exacte est visible par toute personne qui a le code, jusqu'à la fin du délai ou jusqu'à ce que vous arrêtiez.",
  openTitle: "Ouvrir une position partagée",
  openLabel: "Code de partage",
  open: "Ouvrir",
  openHint: "Vous pouvez aussi saisir un code dans la recherche en haut.",
  sharedBy: (name, place) => (place ? (name ? `${name} à ${place}` : `Position partagée : ${place}`) : name ? `Position de ${name}` : "Position partagée"),
  errors: {
    location: "Impossible d'obtenir votre position. Autorisez la localisation pour ce site et réessayez.",
    notFound: "Ce code n'existe pas ou a expiré. Demandez-en un nouveau.",
    badCode: "Un code de partage a 6 lettres et chiffres, comme KT4F7Q.",
    tooMany: "Trop de partages pour le moment. Réessayez un peu plus tard.",
    off: "Le partage de position n'est pas encore activé.",
    other: "Un problème est survenu. Réessayez.",
  },
};

export const SHARE_TEXT: Record<Lang, ShareText> = { en, ha, fr };

export function shareErrorText(status: number, lang: Lang): string {
  const e = SHARE_TEXT[lang].errors;
  if (status === 404) return e.notFound;
  if (status === 400) return e.badCode;
  if (status === 429) return e.tooMany;
  if (status === 503) return e.off;
  return e.other;
}
