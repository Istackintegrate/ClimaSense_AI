import type { Messages } from "./messages";
import { time12 } from "./time";

/** "du nord", but "de l'est" before a vowel. */
const from = (dir: string) => (/^[aeiouéèêh]/i.test(dir) ? `de l'${dir}` : `du ${dir}`);

const t = (hhmm: unknown) => (typeof hhmm === "string" && hhmm ? time12(hhmm, "fr") : "");

/** French wording. French is a working language in Niger and across francophone West Africa. */
export const fr: Messages = {
  langName: "Français",
  ui: {
    search: "Chercher une ville", searchButton: "Chercher", searchLabel: "Ville ou lieu", searchHint: "Vous pouvez aussi saisir des coordonnées, comme 12.99, 7.60, ou un code de partage, comme KT4 F7Q",
    myLocation: "Ma position", pause: "Mettre en pause l'animation", play: "Lancer l'animation", unitsLabel: "Unité de température", celsius: "Celsius", fahrenheit: "Fahrenheit",
    language: "Langue", savePlace: "Enregistrer le lieu", saved: "Enregistré", checking: "Vérification de la météo", noWeather: "Aucune météo à afficher",
    searchToStart: "Cherchez une ville pour commencer.", loading: "Chargement des dernières mesures.", feelsLike: "Ressenti", high: "Max", low: "Min",
    sunrise: "Lever du soleil", sunset: "Coucher du soleil", inShort: "En bref", aiReport: "Rapport IA", autoReport: "Rapport automatique",
    aiTitle: "Rédigé par l'IA à partir des mesures en direct", autoTitle: "Rédigé automatiquement à partir des mesures en direct", refresh: "Actualiser", retry: "Réessayer",
    next6: "6 prochaines heures", next3: "7 prochains jours", today: "Aujourd'hui", tomorrow: "Demain", rightNow: "En ce moment", temperature: "Température",
    wind: "Vent", humidity: "Humidité", rain: "Pluie", noneNow: "Aucune pour l'instant", cloud: "Nébulosité", pressure: "Pression", uvToday: "Indice UV aujourd'hui",
    savedPlaces: "Lieux enregistrés", saveHint: "Enregistrez un lieu pour le consulter en un geste.", connectorTitle: "Utiliser ClimaSense dans Claude",
    connectorBody: "Ajoutez cette adresse comme connecteur personnalisé dans Claude, puis demandez la météo de n'importe quelle ville.", copy: "Copier", copied: "Copié",
    copyFail: "Appuyez longuement sur l'adresse pour la copier", footerBefore: "Mesures en direct de", footerAfter: ". La page se met à jour toutes les 10 minutes.",
    skip: "Aller au rapport", listen: "Écouter", stop: "Arrêter", noHausaVoice: "Ce téléphone n'a pas de voix haoussa, la voix par défaut lit le texte.",
    share: "Partager", whatsapp: "Envoyer sur WhatsApp", decisions: "Décisions du jour", farmTitle: "Pour les agriculteurs", soil: "Humidité du sol",
    rainPast: "Pluie, 7 derniers jours", rainNext: "Pluie prévue, 7 prochains jours",
    farmNote: "Conseils généraux tirés des données météo. Demandez à votre agent agricole pour votre culture.", statusLoading: "Chargement de la météo.",
    yes: "Oui", takeCare: "Prudence", no: "Non", locationFail: "Impossible d'obtenir votre position. Autorisez la localisation pour ce site, ou cherchez une ville.",
    noGeo: "Votre navigateur ne peut pas partager votre position. Cherchez une ville.", airTitle: "Air et poussière", heatTitle: "Chaleur", unknown: "Conditions inconnues",
  },
  localTime: (day, time) => `${day} à ${time}, heure locale`,
  readingAt: (time) => `Mesure prise à ${time}, heure locale`,
  updated: (n) => (n < 1 ? "Météo mise à jour à l'instant" : n === 1 ? "Météo mise à jour il y a 1 minute" : `Météo mise à jour il y a ${n} minutes`),
  sunriseIn: (d) => `Lever du soleil dans ${d}`,
  sunsetIn: (d) => `Coucher du soleil dans ${d}`,
  windFrom: (speed, dir) => `${speed} ${from(dir)}`,
  gusts: (v) => `Rafales jusqu'à ${v}`,
  rainNow: (v) => `${v} en ce moment`,
  chanceToday: (n) => `Probabilité aujourd'hui ${n} %`,
  rainChanceSr: (n) => `${n} % de risque de pluie`,
  remove: (name) => `Retirer ${name}`,
  offline: (time) => `Vous êtes hors ligne. Mesure de ${time} affichée.`,
  status: (place, temp, cond) => `Météo pour ${place} : ${temp} degrés, ${cond}.`,
  errors: {
    notFound: "Lieu introuvable. Vérifiez l'orthographe ou essayez une ville proche.",
    tooMany: "Trop de demandes. Attendez une minute, puis touchez Réessayer.",
    invalid: "Recherche non valide. Saisissez un nom de ville de 100 caractères au plus.",
    other: "Le service météo est injoignable pour le moment. Vérifiez votre connexion, puis touchez Réessayer.",
  },
  uv: ["Faible", "Modéré", "Élevé", "Très élevé", "Extrême"],
  conditions: {
    "Clear sky": "Ciel dégagé", "Mainly clear": "Plutôt dégagé", "Partly cloudy": "Partiellement nuageux", Overcast: "Couvert",
    Fog: "Brouillard", "Depositing rime fog": "Brouillard givrant", "Light drizzle": "Bruine légère", "Moderate drizzle": "Bruine", "Dense drizzle": "Bruine dense",
    "Light freezing drizzle": "Bruine verglaçante légère", "Dense freezing drizzle": "Bruine verglaçante dense", "Slight rain": "Pluie faible",
    "Moderate rain": "Pluie modérée", "Heavy rain": "Forte pluie", "Light freezing rain": "Pluie verglaçante légère", "Heavy freezing rain": "Forte pluie verglaçante",
    "Slight snow": "Neige faible", "Moderate snow": "Neige modérée", "Heavy snow": "Forte neige", "Snow grains": "Neige en grains",
    "Slight rain showers": "Averses faibles", "Moderate rain showers": "Averses", "Violent rain showers": "Averses violentes",
    "Slight snow showers": "Averses de neige faibles", "Heavy snow showers": "Fortes averses de neige", Thunderstorm: "Orage",
    "Thunderstorm with slight hail": "Orage avec grêle faible", "Thunderstorm with heavy hail": "Orage avec forte grêle", "Unknown conditions": "Conditions inconnues",
  },
  compass: {
    N: "nord", NNE: "nord-nord-est", NE: "nord-est", ENE: "est-nord-est", E: "est", ESE: "est-sud-est", SE: "sud-est", SSE: "sud-sud-est",
    S: "sud", SSW: "sud-sud-ouest", SW: "sud-ouest", WSW: "ouest-sud-ouest", W: "ouest", WNW: "ouest-nord-ouest", NW: "nord-ouest", NNW: "nord-nord-ouest",
  },
  weekdays: ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
  months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  heat: {
    level: { caution: "Chaleur : prudence", danger: "Chaleur dangereuse", extreme: "Chaleur extrême" },
    feels: (x, day) => `Le ressenti montera jusqu'à ${x} ${day === "today" ? "aujourd'hui" : "demain"}.`,
    safer: (w) => `Heures plus fraîches pour sortir : ${w}.`,
    noSafer: "Pas d'heure fraîche en journée aujourd'hui. Restez à l'ombre.",
    tips: ["Buvez souvent, même sans soif.", "Restez à l'ombre à midi.", "Prenez des nouvelles des personnes âgées et des jeunes enfants.", "Ne laissez jamais personne dans une voiture garée."],
  },
  air: {
    haze: { clear: "Air pur", light: "Légère brume de poussière", heavy: "Forte poussière d'harmattan", very_heavy: "Poussière très dense" },
    level: { good: "bonne", moderate: "moyenne", sensitive: "mauvaise pour les personnes sensibles", unhealthy: "mauvaise", very_unhealthy: "très mauvaise", hazardous: "dangereuse" },
    body: (level, aqi, dust) => `Qualité de l'air ${level} (indice ${aqi}). Poussière ${dust} µg/m³.`,
    tips: ["Couvrez votre nez et votre bouche dehors.", "Gardez à l'intérieur les personnes asthmatiques ou souffrant de la poitrine.", "Fermez les fenêtres et couvrez l'eau de boisson."],
    drivingTip: "Roulez phares allumés.",
  },
  cards: {
    laundry: {
      title: "Sécher le linge dehors",
      reasons: {
        raining: () => "Il pleut en ce moment.",
        rain_coming: (v) => `Pluie probable à partir de ${t(v.at)}.`,
        after_dark: () => "Le soleil est couché. Attendez le matin.",
        dusty: () => "La poussière dans l'air salira le linge propre.",
        humid: (v) => `L'air est humide (${v.humidity} %), le séchage sera lent.`,
        dry_until: (v) => (v.until ? `Sec et ensoleillé jusqu'à ${t(v.until)}.` : "Sec pour les 6 prochaines heures."),
      },
    },
    outdoor: {
      title: "Travail ou sport dehors",
      reasons: {
        air: (v) => `L'air est mauvais (indice ${v.aqi}). Limitez les efforts dehors.`,
        heat_window: (v) => `Trop chaud à midi. Mieux de ${t(v.from)} à ${t(v.to)}.`,
        heat: () => "Trop chaud toute la journée. Reposez-vous à l'ombre.",
        air_sensitive: (v) => `Correct pour la plupart. Les asthmatiques doivent ménager leurs efforts (indice ${v.aqi}).`,
        fine: () => "Bonnes conditions.",
      },
    },
    travel: {
      title: "Voyage sur la route",
      reasons: {
        storm: () => "Orage prévu. Reportez le voyage si possible.",
        low_visibility: (v) => `Visibilité réduite à ${v.km} km. Évitez de conduire.`,
        haze: () => "Brume de poussière. Roulez lentement, phares allumés.",
        haze_visibility: (v) => `Visibilité ${v.km} km. Roulez lentement, phares allumés.`,
        heavy_rain: () => "Fortes pluies prévues. Les routes peuvent être inondées.",
        wind: (v, u) => `Fortes rafales jusqu'à ${v.gust} ${u.speed}.`,
        clear: () => "Beau temps pour la route.",
      },
    },
    solar: {
      title: "Panneaux solaires",
      reasons: {
        strong: (v) => `Fort ensoleillement : environ ${v.sun} heures de soleil.`,
        dust_dims: () => "Bon soleil, mais la poussière ternit les panneaux. Nettoyez-les.",
        fair: () => "Moyen : moins d'énergie que d'habitude.",
        weak: () => "Faible : les nuages réduiront fortement l'énergie.",
      },
    },
    planting: {
      title: "Semis",
      reasons: {
        ready: (v, u) => `${v.past} ${u.precip} de pluie la semaine passée et d'autres à venir. Bon moment pour semer.`,
        dry_spell: (v, u) => `Bonne pluie la semaine passée (${v.past} ${u.precip}), mais peu de pluie prévue. Risque de période sèche.`,
        wait_rain: (v, u) => `La pluie arrive (${v.next} ${u.precip} cette semaine). Semez après qu'elle a mouillé le sol.`,
        too_dry: (v, u) => `Trop sec pour semer : ${v.past} ${u.precip} la semaine passée, ${v.next} ${u.precip} prévus.`,
      },
    },
    spraying: {
      title: "Traitement des cultures",
      reasons: {
        rain: () => "La pluie arrive bientôt et laverait le produit.",
        wind: (v, u) => `Trop de vent (${v.wind} ${u.speed}). Le produit va dériver.`,
        heat: () => "Il fait chaud. Traitez tôt le matin ou le soir.",
        now: () => "Calme et sec : bon moment pour traiter.",
      },
    },
    irrigation: {
      title: "Arrosage des cultures",
      reasons: {
        enough_rain: () => "La pluie prévue couvre ce que les cultures perdront cette semaine. Pas besoin d'arroser en plus.",
        light_deficit: (v, u) => `Il manquera environ ${v.deficit} ${u.precip} d'eau aux cultures cette semaine. Arrosez légèrement le matin ou le soir.`,
        deficit: (v, u) => `Les cultures perdront environ ${v.et0} ${u.precip} cette semaine et la pluie ne suffira pas (${v.deficit} ${u.precip} de déficit). Arrosez régulièrement les cultures de saison sèche et paillez le sol.`,
      },
    },
    livestock: {
      title: "Chaleur pour le bétail",
      reasons: {
        normal: () => "Pas de stress thermique pour les bovins, chèvres ou volailles.",
        alert: (v) => `Léger stress thermique (indice ${v.thi}). Donnez de l'ombre et beaucoup d'eau propre à midi.`,
        danger: (v) => `Stress thermique (indice ${v.thi}). Faites paître tôt et tard, gardez les animaux à l'ombre à midi et donnez plus d'eau.`,
        emergency: (v) => `Stress thermique sévère (indice ${v.thi}). Ne déplacez pas et ne faites pas travailler les animaux dans la chaleur ; ombre et eau toute la journée.`,
      },
    },
    drying: {
      title: "Séchage de la récolte",
      reasons: {
        rain: (v) => `Jusqu'à ${v.chance} % de risque de pluie dans les 24 heures. Gardez la récolte couverte.`,
        humid: (v) => `Air humide (${v.humidity} %), le séchage sera lent.`,
        good: () => "Air sec et pas de pluie prévue : bon pour le séchage.",
      },
    },
  },
  report: (x) =>
    [
      `En ce moment à ${x.place} (${x.time}, heure locale) : ${x.cond.toLowerCase()}, ${x.temp}, ressenti ${x.feels}.`,
      `Humidité ${x.humidity} %, vent ${x.wind} ${from(x.windFrom)} (rafales ${x.gusts}), nébulosité ${x.cloud} %.`,
      x.rainNow ? `Il pleut en ce moment : ${x.rainNow}.` : `Pas de pluie pour l'instant ; risque maximal de pluie dans les 6 prochaines heures : ${x.rainSoon} %.`,
      `Aujourd'hui : max ${x.high}, min ${x.low}, risque de pluie jusqu'à ${x.rainToday} %, indice UV jusqu'à ${x.uv}. Coucher du soleil à ${x.sunset}.`,
    ].join(" "),
};
