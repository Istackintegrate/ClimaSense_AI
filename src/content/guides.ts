import type { Lang, WeatherReport } from "../models/types";

/**
 * Practical care guides shown on the Health and Farmers pages.
 * Each guide is general guidance, never a diagnosis; the live weather decides which ones are marked "today"
 * and opened first. The Hausa should be reviewed by a native speaker, a health worker and an extension officer.
 */
export type GuideId = "breathing" | "sickle" | "heart" | "elderly_babies" | "weather_changes" | "watering" | "planting" | "solar" | "field_work";

export interface Guide {
  id: GuideId;
  title: string;
  /** Why it matters today, when the weather makes it relevant. */
  today: string | null;
  points: string[];
}

type Text = Record<GuideId, { title: string; points: string[] }>;

const EN: Text = {
  breathing: {
    title: "Asthma and chest problems",
    points: [
      "Outside on dusty days, cover your nose and mouth with a mask or a clean, damp cloth. Change it when it gets dirty.",
      "Carry your reliever inhaler every day, and keep taking your preventer medicine as your health worker told you.",
      "Keep away from smoke: cooking fires, burning rubbish and bush burning can all bring on an attack.",
      "On cold mornings, breathe through a scarf until the air warms up.",
      "When dust blows, close windows and doors, and wipe surfaces with a damp cloth instead of sweeping dust into the air.",
      "Get help at once if your inhaler isn't helping, you can't speak in full sentences, or your lips turn grey or blue.",
    ],
  },
  sickle: {
    title: "Sickle cell",
    points: [
      "Drink water often through the day: dry Harmattan air and heat both dry the body out.",
      "Keep warm in the cold hours with layers, socks and a cap, and avoid cold baths.",
      "Rest, and avoid hard work in the hottest and the coldest hours.",
      "Go to a clinic quickly for pain that won't settle, fever, chest pain or trouble breathing.",
    ],
  },
  heart: {
    title: "Heart problems and high blood pressure",
    points: [
      "Keep taking your medicines every day, even when you feel well.",
      "Avoid heavy work in the cold early morning and in the midday heat.",
      "Drink water through the day, unless a health worker has told you to limit it.",
      "Get urgent help for chest pain, sudden breathlessness, or weakness on one side of the body.",
    ],
  },
  elderly_babies: {
    title: "Older people, babies and young children",
    points: [
      "On cold nights, dress babies in layers with a cap and socks. Feel their chest or back, not their hands, to check they're warm.",
      "Give older people and children water often: they may not feel thirsty even when they need it.",
      "Keep them indoors when the dust is heavy or the heat is dangerous.",
      "Check on older neighbours and anyone who lives alone.",
    ],
  },
  weather_changes: {
    title: "When the weather changes: for everyone",
    points: [
      "Harmattan days start cold and end hot. Wear layers you can take off as the day warms.",
      "Protect your eyes from dust. Rinse them with clean water and don't rub them.",
      "Use shea butter or petroleum jelly on dry skin and cracked lips.",
      "In storms, shelter in a solid building, keep away from tall trees and metal poles, and never walk or drive through flood water.",
      "Drink clean water and wash your hands with soap, above all in the rainy season.",
    ],
  },
  watering: {
    title: "Watering crops",
    points: [
      "Water early in the morning or late in the afternoon, never at midday, so less is lost to heat and wind.",
      "Push a finger into the soil. If it's dry down to the second knuckle, it's time to water.",
      "Water the roots, not the leaves. Drip lines and furrows waste less than splashing.",
      "Cover the soil with mulch (dry grass, millet stalks or leaves) to hold the moisture in.",
      "On windy, dusty days water a little more, because the soil dries faster.",
    ],
  },
  planting: {
    title: "Planting seeds",
    points: [
      "Wait until the rains are established: about 20 mm of rain over one to three days, and soil moist to a hand's depth. One early shower is not enough.",
      "Use good, certified seed, and treat it against pests if you can.",
      "Plant at the right depth, about 3 to 5 cm for millet, sorghum and maize, and cover the seed gently.",
      "Plant in rows with good spacing so the plants don't compete for water.",
      "For dry-season vegetables, raise seedlings in a shaded nursery and transplant them in the cool of the evening.",
      "If a dry spell follows planting, be ready to fill the gaps or replant.",
    ],
  },
  solar: {
    title: "Solar panels and solar pumps",
    points: [
      "Harmattan dust can cut solar power a lot. Wipe panels with a soft cloth and clean water early in the morning, while they're cool.",
      "Don't use sand, soap powder or hard brushes, and never pour cold water on hot panels: the glass can crack.",
      "Angle panels towards the south so dust and rain run off.",
      "Keep batteries and controllers in the shade with air around them: heat shortens battery life.",
      "Before a storm, check that the frames and cables are tight.",
      "Run solar pumps around midday, when the sun is strongest, and store water for the evening.",
    ],
  },
  field_work: {
    title: "Looking after yourself in the field",
    points: [
      "In hot weather, start early and rest in the shade from about 12 noon to 4 PM.",
      "Drink water every 20 to 30 minutes while you work, even if you don't feel thirsty.",
      "Wear a wide hat and long, loose sleeves, and cover your nose and mouth in dust.",
      "When spraying, wear gloves and a mask, keep the wind behind you, and wash well afterwards.",
      "Stop and move into the shade if you feel dizzy or confused, or stop sweating in the heat.",
    ],
  },
};

const HA: Text = {
  breathing: {
    title: "Asma da ciwon ƙirji",
    points: [
      "Idan kana waje a ranar ƙura, rufe hanci da baki da takunkumi ko tsumma mai tsabta da aka jiƙa. Canza shi idan ya yi datti.",
      "Riƙa ɗaukar inhaler ɗinka kullum, kuma ka ci gaba da shan maganin kariya kamar yadda ma'aikacin lafiya ya faɗa.",
      "Ka guji hayaƙi: wutar girki, ƙona shara da ƙona daji duk na iya tayar da asma.",
      "A safiya mai sanyi, ka yi numfashi ta cikin gyale har iska ta yi ɗumi.",
      "Idan ƙura na tashi, rufe tagogi da ƙofofi, ka goge ƙura da tsumma mai ɗanshi maimakon share ta ta tashi.",
      "Nemi taimako nan da nan idan inhaler ba ya taimakawa, ba ka iya magana sosai, ko leɓunanka sun yi toka ko shuɗi.",
    ],
  },
  sickle: {
    title: "Sikila",
    points: [
      "Sha ruwa akai-akai cikin yini: busasshiyar iskar hunturu da zafi duk suna busar da jiki.",
      "Ka ji ɗumi a lokacin sanyi da riguna da yawa, safa da hula, kuma ka guji wanka da ruwan sanyi.",
      "Ka huta, ka guji aiki mai wuya a lokacin zafi ko sanyi mafi tsanani.",
      "Je asibiti da wuri idan ciwo bai lafa ba, ko akwai zazzaɓi, ciwon ƙirji ko wahalar numfashi.",
    ],
  },
  heart: {
    title: "Ciwon zuciya da hawan jini",
    points: [
      "Ci gaba da shan magungunanka kullum, ko da kana jin daɗi.",
      "Ka guji aiki mai nauyi a sanyin safiya da kuma zafin rana.",
      "Sha ruwa cikin yini, sai dai idan ma'aikacin lafiya ya ce ka rage.",
      "Nemi taimako cikin gaggawa idan akwai ciwon ƙirji, rashin numfashi kwatsam, ko rauni a gefe ɗaya na jiki.",
    ],
  },
  elderly_babies: {
    title: "Tsofaffi, jarirai da ƙananan yara",
    points: [
      "A daren sanyi, sa wa jarirai riguna da yawa da hula da safa. Taɓa ƙirjinsu ko bayansu, ba hannunsu ba, don ka ji ko suna da ɗumi.",
      "Ba tsofaffi da yara ruwa akai-akai: ƙila ba za su ji ƙishirwa ba ko da suna buƙata.",
      "Ka bar su a gida idan ƙura ta yi yawa ko zafi ya yi haɗari.",
      "Duba tsofaffin maƙwabta da duk wanda ke zaune shi kaɗai.",
    ],
  },
  weather_changes: {
    title: "Idan yanayi ya canza: ga kowa",
    points: [
      "Kwanakin hunturu suna farawa da sanyi su ƙare da zafi. Sa riguna da za ka iya cirewa yayin da rana ke ɗumi.",
      "Kare idanunka daga ƙura. Wanke su da ruwa mai tsabta, kada ka murza su.",
      "Shafa man kaɗe ko vaseline a fata mai bushewa da leɓuna masu tsagewa.",
      "Lokacin hadari, fake a gini mai ƙarfi, ka nisanci dogayen bishiyoyi da sanduna na ƙarfe, kuma kada ka bi ta ruwan ambaliya a ƙafa ko a mota.",
      "Sha ruwa mai tsabta kuma ka wanke hannu da sabulu, musamman a lokacin damina.",
    ],
  },
  watering: {
    title: "Ban ruwan amfanin gona",
    points: [
      "Yi ban ruwa da sassafe ko da yamma, ba tsakar rana ba, don zafi da iska kada su ɗauke ruwan.",
      "Tura yatsa cikin ƙasa. Idan ta bushe har zuwa gaɓa ta biyu, lokacin ban ruwa ya yi.",
      "Ka ba saiwa ruwa, ba ganye ba. Ban ruwa ta bututu ko kwarya ba ya ɓata ruwa kamar yayyafawa.",
      "Rufe ƙasa da ciyawa busasshiya, kara ko ganye don riƙe danshi.",
      "A ranakun iska da ƙura, ƙara ruwa kaɗan, domin ƙasa na bushewa da sauri.",
    ],
  },
  planting: {
    title: "Shuka iri",
    points: [
      "Jira har damina ta kama: kimanin 20 mm na ruwa cikin kwana ɗaya zuwa uku, ƙasa kuma ta jiƙe har zurfin tafin hannu. Ruwan farko guda ɗaya bai isa ba.",
      "Yi amfani da iri mai kyau da aka tabbatar, ka kuma yi masa maganin ƙwari idan za ka iya.",
      "Shuka a zurfin da ya dace, kimanin santimita 3 zuwa 5 ga gero, dawa da masara, ka rufe iri a hankali.",
      "Shuka a layi da tazara mai kyau don tsirrai kada su yi gasar ruwa.",
      "Ga kayan lambun rani, yi renon iri a inuwa, ka dasa su da yamma lokacin sanyi.",
      "Idan fari ya biyo bayan shuka, ka shirya cike gurbi ko sake shuka.",
    ],
  },
  solar: {
    title: "Fitilun sola da famfon sola",
    points: [
      "Ƙurar hunturu na rage wutar sola sosai. Goge fale-falen da tsumma mai laushi da ruwa mai tsabta da sassafe, lokacin da suke sanyi.",
      "Kada ka yi amfani da yashi, omo ko burushi mai tauri, kuma kada ka zuba ruwan sanyi a kan fale-falen da ke da zafi: gilashin na iya tsagewa.",
      "Karkata fale-falen zuwa kudu don ƙura da ruwan sama su zube.",
      "Ajiye batura da na'urorin sarrafa su a inuwa mai iska: zafi na rage tsawon rayuwar batir.",
      "Kafin hadari, duba cewa firam da wayoyi sun matse sosai.",
      "Yi amfani da famfon sola da tsakar rana lokacin da rana ta fi ƙarfi, ka ajiye ruwa don yamma.",
    ],
  },
  field_work: {
    title: "Kula da kanka a gona",
    points: [
      "A lokacin zafi, fara aiki da sassafe ka huta a inuwa daga kimanin ƙarfe 12 na rana zuwa 4 na yamma.",
      "Sha ruwa duk bayan minti 20 zuwa 30 yayin aiki, ko ba ka jin ƙishirwa.",
      "Sa hula mai faɗi da riga mai dogon hannu mai sakewa, ka rufe hanci da baki lokacin ƙura.",
      "Lokacin feshin magani, sa safar hannu da takunkumi, iska ta kasance a bayanka, ka wanke jiki sosai bayan haka.",
      "Tsaya ka koma inuwa idan kana jin jiri ko ruɗani, ko gumi ya daina fita a lokacin zafi.",
    ],
  },
};

const FR: Text = {
  breathing: {
    title: "Asthme et problèmes de poitrine",
    points: [
      "Dehors les jours de poussière, couvrez le nez et la bouche avec un masque ou un tissu propre et humide. Changez-le quand il est sale.",
      "Gardez votre inhalateur de secours sur vous chaque jour, et continuez votre traitement de fond comme l'a dit votre agent de santé.",
      "Évitez la fumée : feux de cuisine, ordures brûlées et feux de brousse peuvent déclencher une crise.",
      "Les matins froids, respirez à travers une écharpe jusqu'à ce que l'air se réchauffe.",
      "Quand la poussière souffle, fermez portes et fenêtres, et essuyez avec un chiffon humide au lieu de balayer.",
      "Demandez de l'aide tout de suite si l'inhalateur n'agit pas, si vous ne pouvez plus finir vos phrases ou si vos lèvres deviennent grises ou bleues.",
    ],
  },
  sickle: {
    title: "Drépanocytose",
    points: [
      "Buvez souvent toute la journée : l'air sec de l'harmattan et la chaleur déshydratent le corps.",
      "Restez au chaud aux heures froides avec plusieurs couches, des chaussettes et un bonnet, et évitez les bains froids.",
      "Reposez-vous et évitez les gros efforts aux heures les plus chaudes et les plus froides.",
      "Allez vite au centre de santé en cas de douleur qui ne passe pas, de fièvre, de douleur à la poitrine ou de gêne respiratoire.",
    ],
  },
  heart: {
    title: "Problèmes cardiaques et hypertension",
    points: [
      "Prenez vos médicaments chaque jour, même quand vous vous sentez bien.",
      "Évitez les gros efforts tôt le matin quand il fait froid et à midi quand il fait chaud.",
      "Buvez de l'eau dans la journée, sauf si un agent de santé vous a dit de limiter.",
      "Demandez une aide urgente en cas de douleur à la poitrine, d'essoufflement soudain ou de faiblesse d'un côté du corps.",
    ],
  },
  elderly_babies: {
    title: "Personnes âgées, bébés et jeunes enfants",
    points: [
      "Les nuits froides, habillez les bébés en couches avec bonnet et chaussettes. Touchez leur poitrine ou leur dos, pas leurs mains, pour vérifier qu'ils ont chaud.",
      "Donnez souvent de l'eau aux personnes âgées et aux enfants : ils peuvent ne pas sentir la soif.",
      "Gardez-les à l'intérieur quand la poussière est forte ou la chaleur dangereuse.",
      "Prenez des nouvelles des voisins âgés et des personnes qui vivent seules.",
    ],
  },
  weather_changes: {
    title: "Quand le temps change : pour tous",
    points: [
      "Les journées d'harmattan commencent froides et finissent chaudes. Portez des couches que vous pouvez enlever en journée.",
      "Protégez vos yeux de la poussière. Rincez-les à l'eau propre et ne les frottez pas.",
      "Mettez du beurre de karité ou de la vaseline sur la peau sèche et les lèvres gercées.",
      "Pendant l'orage, abritez-vous dans un bâtiment solide, éloignez-vous des grands arbres et des poteaux métalliques, et ne traversez jamais l'eau d'une inondation à pied ou en voiture.",
      "Buvez de l'eau propre et lavez-vous les mains au savon, surtout en saison des pluies.",
    ],
  },
  watering: {
    title: "Arroser les cultures",
    points: [
      "Arrosez tôt le matin ou en fin d'après-midi, jamais à midi, pour perdre moins d'eau à la chaleur et au vent.",
      "Enfoncez un doigt dans le sol. S'il est sec jusqu'à la deuxième phalange, il est temps d'arroser.",
      "Arrosez les racines, pas les feuilles. Le goutte-à-goutte et les sillons gaspillent moins que l'aspersion.",
      "Couvrez le sol d'un paillis (herbe sèche, tiges de mil ou feuilles) pour garder l'humidité.",
      "Les jours de vent et de poussière, arrosez un peu plus, car le sol sèche plus vite.",
    ],
  },
  planting: {
    title: "Semer",
    points: [
      "Attendez que les pluies soient installées : environ 20 mm en un à trois jours, et un sol humide sur une profondeur de main. Une seule averse précoce ne suffit pas.",
      "Utilisez de bonnes semences certifiées, traitées contre les ravageurs si possible.",
      "Semez à la bonne profondeur, environ 3 à 5 cm pour le mil, le sorgho et le maïs, et recouvrez doucement.",
      "Semez en lignes bien espacées pour que les plantes ne se disputent pas l'eau.",
      "Pour le maraîchage de saison sèche, faites des plants en pépinière ombragée et repiquez à la fraîche, le soir.",
      "Si une période sèche suit le semis, soyez prêt à combler les vides ou à ressemer.",
    ],
  },
  solar: {
    title: "Panneaux et pompes solaires",
    points: [
      "La poussière d'harmattan peut réduire beaucoup l'énergie solaire. Essuyez les panneaux avec un chiffon doux et de l'eau propre tôt le matin, quand ils sont frais.",
      "N'utilisez ni sable, ni lessive en poudre, ni brosse dure, et ne versez jamais d'eau froide sur des panneaux chauds : le verre peut se fendre.",
      "Orientez les panneaux vers le sud pour que la poussière et la pluie glissent.",
      "Gardez batteries et régulateurs à l'ombre et bien aérés : la chaleur raccourcit la vie des batteries.",
      "Avant un orage, vérifiez que les supports et les câbles sont bien serrés.",
      "Faites tourner les pompes solaires vers midi, quand le soleil est le plus fort, et stockez l'eau pour le soir.",
    ],
  },
  field_work: {
    title: "Prendre soin de soi au champ",
    points: [
      "Par temps chaud, commencez tôt et reposez-vous à l'ombre de midi à 16 h environ.",
      "Buvez de l'eau toutes les 20 à 30 minutes pendant le travail, même sans soif.",
      "Portez un chapeau large et des manches longues et amples, et couvrez nez et bouche dans la poussière.",
      "Pour traiter, portez des gants et un masque, gardez le vent dans le dos, et lavez-vous bien après.",
      "Arrêtez-vous et mettez-vous à l'ombre si vous avez des vertiges, si vous êtes confus ou si vous ne transpirez plus dans la chaleur.",
    ],
  },
};

type Reason = "dust" | "cold" | "heat" | "dry" | "rain" | "weakSun" | "always";
const TODAY: Record<Lang, Record<Reason, string>> = {
  en: {
    dust: "Dust in the air today.",
    cold: "Cold hours ahead.",
    heat: "Hot weather ahead.",
    dry: "Crops are short of water this week.",
    rain: "Rain is coming: a chance to plant.",
    weakSun: "Solar power is lower than usual today.",
    always: "",
  },
  ha: {
    dust: "Akwai ƙura a iska yau.",
    cold: "Akwai sanyi a gaba.",
    heat: "Akwai zafi a gaba.",
    dry: "Amfanin gona na buƙatar ruwa a wannan mako.",
    rain: "Ruwa na zuwa: dama ce ta shuka.",
    weakSun: "Wutar sola ba ta da ƙarfi kamar yadda aka saba yau.",
    always: "",
  },
  fr: {
    dust: "Poussière dans l'air aujourd'hui.",
    cold: "Heures froides à venir.",
    heat: "Temps chaud à venir.",
    dry: "Les cultures manquent d'eau cette semaine.",
    rain: "La pluie arrive : occasion de semer.",
    weakSun: "L'énergie solaire est plus faible que d'habitude aujourd'hui.",
    always: "",
  },
};

/** What today's weather says, reduced to the few signals the guides need. */
function signals(d: WeatherReport) {
  const air = d.local.air;
  const dust = !!air && (air.haze === "heavy" || air.haze === "very_heavy" || air.usAqi > 100);
  const coldLevel = d.local.health.cold.level;
  const cold = coldLevel === "cold" || coldLevel === "very_cold" || coldLevel === "severe";
  const cool = coldLevel === "cool";
  const heat = d.local.heat.level !== "none";
  const f = d.local.farm;
  const dry = f.irrigation.level !== "good";
  const rain = f.rainNext7 >= 20 || f.planting.level === "good";
  const solar = d.local.cards.find((c) => c.id === "solar");
  const weakSun = dust || (!!solar && solar.level !== "good");
  return { dust, cold, cool, heat, dry, rain, weakSun };
}

function pick(lang: Lang, ids: GuideId[], why: (id: GuideId) => string | null): Guide[] {
  const text = lang === "ha" ? HA : lang === "fr" ? FR : EN;
  const list = ids.map((id) => ({ id, title: text[id].title, today: why(id), points: text[id].points }));
  // Guides that matter today come first; the rest keep their order.
  return [...list.filter((g) => g.today), ...list.filter((g) => !g.today)];
}

export function healthGuides(d: WeatherReport, lang: Lang): Guide[] {
  const s = signals(d);
  const t = TODAY[lang];
  const first = (...c: [boolean, string][]) => c.find(([on]) => on)?.[1] ?? null;
  return pick(lang, ["breathing", "sickle", "heart", "elderly_babies", "weather_changes"], (id) => {
    switch (id) {
      case "breathing":
        return first([s.dust, t.dust], [s.cold, t.cold]);
      case "sickle":
        return first([s.cold || s.cool, t.cold], [s.heat, t.heat]);
      case "heart":
        return first([s.heat, t.heat], [s.cold, t.cold], [s.dust, t.dust]);
      case "elderly_babies":
        return first([s.cold || s.cool, t.cold], [s.heat, t.heat], [s.dust, t.dust]);
      default:
        return first([s.dust, t.dust], [s.cold || s.cool, t.cold], [s.heat, t.heat]);
    }
  });
}

export function farmGuides(d: WeatherReport, lang: Lang): Guide[] {
  const s = signals(d);
  const t = TODAY[lang];
  return pick(lang, ["watering", "planting", "solar", "field_work"], (id) => {
    if (id === "watering") return s.dry ? t.dry : null;
    if (id === "planting") return s.rain ? t.rain : null;
    if (id === "solar") return s.weakSun ? (s.dust ? t.dust : t.weakSun) : null;
    return s.heat ? t.heat : s.dust ? t.dust : null;
  });
}

/** Daily crop water loss as litres per square metre (1 mm of water on 1 m² is 1 litre). Metric only. */
export function dailyLitres(d: WeatherReport): number | null {
  if (d.units.precip !== "mm") return null;
  return Math.round((d.local.farm.et0Next7 / 7) * 10) / 10;
}

export const GUIDE_TEXT: Record<Lang, { healthTitle: string; farmTitle: string; today: string; litres(n: number): string; note: string }> = {
  en: {
    healthTitle: "How to protect yourself",
    farmTitle: "Farm guides",
    today: "Today",
    litres: (n) => `This week your crops lose about ${n} litres of water a day for every square metre of field.`,
    note: "General guidance. Follow your health worker's or extension officer's advice for your own case.",
  },
  ha: {
    healthTitle: "Yadda za ka kare kanka",
    farmTitle: "Jagororin noma",
    today: "Yau",
    litres: (n) => `A wannan mako amfanin gonarka na rasa kimanin lita ${n} na ruwa a kullum ga kowane murabba'in mita na gona.`,
    note: "Shawara ce ta gaba ɗaya. Bi shawarar ma'aikacin lafiya ko jami'in gona game da halin da kake ciki.",
  },
  fr: {
    healthTitle: "Comment vous protéger",
    farmTitle: "Guides agricoles",
    today: "Aujourd'hui",
    litres: (n) => `Cette semaine, vos cultures perdent environ ${n} litres d'eau par jour et par mètre carré de champ.`,
    note: "Conseils généraux. Suivez l'avis de votre agent de santé ou de votre agent agricole pour votre propre cas.",
  },
};
