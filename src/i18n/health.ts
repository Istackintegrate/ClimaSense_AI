import type { HealthFacts, HealthGroup, HealthReason, HealthTip, Lang } from "../models/types";
import { time12 } from "./time";

/** Health wording. General guidance only; Hausa should be reviewed by a native speaker and a health worker. */
export interface HealthText {
  title: string;
  coldLevel: Record<Exclude<HealthFacts["cold"]["level"], "none">, string>;
  coldest(feels: string, time: string, day: "today" | "tomorrow"): string;
  stayTitle: string;
  stay: Record<"cold" | "heat" | "air", string>;
  groupsTitle: string;
  group: Record<HealthGroup, string>;
  reason: Record<HealthGroup, Partial<Record<HealthReason, string>>>;
  tipsTitle: string;
  tipsListTitle: string;
  tip: Record<HealthTip, string>;
  pause: string;
  play: string;
  next: string;
  previous: string;
  tipOf(n: number, total: number): string;
  note: string;
  allClear: string;
}

const en: HealthText = {
  title: "Health and weather",
  coldLevel: { cool: "Chilly morning", cold: "Cold: take care", very_cold: "Very cold", severe: "Dangerous cold" },
  coldest: (feels, time, day) => `It will feel as cold as ${feels} at ${time} ${day}.`,
  stayTitle: "Stay indoors if you can",
  stay: {
    cold: "If you are ill, elderly, caring for a baby, or you can't bear the cold, stay indoors in the cold hours and keep warm. Go out only when the sun is up and the air has warmed.",
    heat: "If you are ill, elderly, pregnant or caring for young children, stay indoors in the shade through the hottest hours.",
    air: "The air is unhealthy. Everyone should stay indoors as much as possible, above all people with asthma, chest or heart problems.",
  },
  groupsTitle: "Who should take care today",
  group: {
    ill: "People who are ill",
    elderly: "Older people",
    children: "Babies and young children",
    breathing: "People with asthma or chest problems",
    sickle: "People with sickle cell",
    heart: "People with heart problems",
    pregnant: "Pregnant women",
  },
  reason: {
    ill: { cold: "Cold makes the body work harder to recover. Stay warm and rest indoors.", cool: "Wrap up warmly in the early morning.", heat: "Heat can worsen illness. Drink water and rest in the shade." },
    elderly: { cold: "Older bodies lose heat fast. Wear layers and keep the room warm.", cool: "Wear a sweater or wrapper in the morning chill.", heat: "Drink water often, even without feeling thirsty.", air: "Dust can strain the lungs. Stay inside when it is heavy." },
    children: { cold: "Babies cannot warm themselves. Dress them in layers with a cap and socks.", cool: "Keep babies covered in the early morning.", heat: "Give water often and keep them out of the midday sun.", air: "Keep children indoors when the dust is heavy." },
    breathing: { cold: "Cold air can bring on an attack. Cover your nose and mouth outside.", air: "Dust can bring on an attack. Stay inside and keep your inhaler close." },
    sickle: { cold: "Cold can trigger a crisis. Keep warm and drink plenty of water.", cool: "Keep warm and drink water through the morning chill.", heat: "Drink plenty of water; losing water can trigger a crisis." },
    heart: { cold: "Cold makes the heart work harder. Keep warm and avoid hard work early in the day.", heat: "Heat strains the heart. Rest in the shade and drink water.", air: "Polluted air strains the heart. Limit time outside." },
    pregnant: { heat: "Rest in the shade and drink water often.", air: "Limit time outside while the dust is heavy." },
  },
  tipsTitle: "Health tip",
  tipsListTitle: "Health tips for this weather",
  tip: {
    warm_layers: "Several thin layers keep you warmer than one thick one.",
    warm_drinks: "Warm drinks and hot meals help the body stay warm.",
    cover_head: "Cover your head, hands and feet: they lose heat fastest.",
    check_neighbours: "Check on elderly neighbours and anyone living alone during cold nights.",
    water_often: "Drink water through the day, even if you don't feel thirsty.",
    shade_midday: "Stay out of the sun between about 12 noon and 4 PM.",
    light_clothes: "Light, loose, light-coloured clothes help you stay cool.",
    mask_dust: "Cover your nose and mouth with a mask or cloth outside.",
    close_windows: "Keep windows closed and cover drinking water and food from dust.",
    inhaler_ready: "If you use an inhaler, keep it with you today.",
    dry_skin: "Dry air cracks skin and lips. Use shea butter or petroleum jelly.",
    nosebleed: "Dry air can cause nosebleeds. Drink water and a little petroleum jelly inside the nose helps.",
    eyes_dust: "Dust irritates the eyes. Rinse them with clean water; don't rub them.",
    fever_neck: "In the dry season, high fever with a stiff neck needs a clinic straight away.",
    mosquito_net: "Rain brings mosquitoes. Sleep under a treated net to prevent malaria.",
    clean_water: "Boil or treat drinking water in the rainy season to prevent cholera and typhoid.",
    see_health_worker: "If you feel very unwell, don't wait for the weather to change: see a health worker.",
  },
  pause: "Pause tips",
  play: "Play tips",
  next: "Next tip",
  previous: "Previous tip",
  tipOf: (n, total) => `Tip ${n} of ${total}`,
  note: "General advice from the weather, not a diagnosis. For any health worry, see a health worker.",
  allClear: "No weather risks to health right now. Keep drinking water and enjoy the day.",
};

const ha: HealthText = {
  title: "Lafiya da yanayi",
  coldLevel: { cool: "Sanyin safiya", cold: "Sanyi: a kula", very_cold: "Sanyi sosai", severe: "Sanyi mai haɗari" },
  coldest: (feels, time, day) => `${day === "today" ? "Yau" : "Gobe"} sanyi zai kai ${feels} da ${time}.`,
  stayTitle: "Zauna a gida idan zai yiwu",
  stay: {
    cold: "Idan kana rashin lafiya, tsoho ne, kana kula da jariri, ko ba ka iya jure sanyi, zauna a gida a lokacin sanyi ka ji ɗumi. Fita sai rana ta fito iska ta yi ɗumi.",
    heat: "Idan kana rashin lafiya, tsoho ne, mai ciki, ko kana kula da ƙananan yara, zauna a gida a inuwa a lokacin zafi mafi tsanani.",
    air: "Iska ba ta da kyau. Kowa ya zauna a gida gwargwadon iko, musamman masu asma, ciwon ƙirji ko na zuciya.",
  },
  groupsTitle: "Waɗanda ya kamata su kula yau",
  group: {
    ill: "Marasa lafiya",
    elderly: "Tsofaffi",
    children: "Jarirai da ƙananan yara",
    breathing: "Masu asma ko ciwon ƙirji",
    sickle: "Masu sikila",
    heart: "Masu ciwon zuciya",
    pregnant: "Mata masu ciki",
  },
  reason: {
    ill: { cold: "Sanyi yana sa jiki ya sha wahala wajen samun sauƙi. Ji ɗumi ka huta a gida.", cool: "Lulluɓe jiki da kyau da sassafe.", heat: "Zafi na iya ƙara rashin lafiya. Sha ruwa ka huta a inuwa." },
    elderly: { cold: "Jikin tsofaffi yana rasa ɗumi da sauri. Sanya tufafi da yawa, a kuma ɗumama ɗaki.", cool: "Sanya suwaita ko zani a sanyin safiya.", heat: "Sha ruwa akai-akai, ko ba a jin ƙishirwa.", air: "Ƙura na iya wahalar da huhu. Zauna a ciki idan ta yi yawa." },
    children: { cold: "Jarirai ba sa iya ɗumama kansu. Sanya musu tufafi da yawa da hula da safa.", cool: "Rufe jarirai da kyau da sassafe.", heat: "Ba su ruwa akai-akai, a hana su rana da tsakar rana.", air: "A bar yara a gida idan ƙura ta yi yawa." },
    breathing: { cold: "Iska mai sanyi na iya tayar da asma. Rufe hanci da baki a waje.", air: "Ƙura na iya tayar da asma. Zauna a ciki, ka riƙe maganin shaƙa kusa." },
    sickle: { cold: "Sanyi na iya tayar da ciwon sikila. Ji ɗumi ka sha ruwa sosai.", cool: "Ji ɗumi ka sha ruwa a sanyin safiya.", heat: "Sha ruwa sosai; ƙarancin ruwa a jiki na iya tayar da ciwo." },
    heart: { cold: "Sanyi yana sa zuciya ta yi aiki tuƙuru. Ji ɗumi, ka guji aiki mai nauyi da sassafe.", heat: "Zafi yana wahalar da zuciya. Huta a inuwa ka sha ruwa.", air: "Gurɓatacciyar iska na wahalar da zuciya. Rage zama a waje." },
    pregnant: { heat: "Huta a inuwa ki sha ruwa akai-akai.", air: "Rage zama a waje lokacin da ƙura ta yi yawa." },
  },
  tipsTitle: "Shawarar lafiya",
  tipsListTitle: "Shawarwarin lafiya na wannan yanayi",
  tip: {
    warm_layers: "Tufafi siriri da yawa sun fi riƙe ɗumi fiye da guda ɗaya mai kauri.",
    warm_drinks: "Abin sha mai ɗumi da abinci mai zafi suna taimaka wa jiki ya ji ɗumi.",
    cover_head: "Rufe kai, hannaye da ƙafafu: su ne ke rasa ɗumi da sauri.",
    check_neighbours: "Duba tsofaffin maƙwabta da masu zama su kaɗai a dararen sanyi.",
    water_often: "Sha ruwa duk yini, ko ba ka jin ƙishirwa.",
    shade_midday: "Guji rana daga misalin ƙarfe 12 na rana zuwa 4 na yamma.",
    light_clothes: "Tufafi masu sauƙi, faɗaɗɗu, masu haske suna taimaka maka ka ji sanyi.",
    mask_dust: "Rufe hanci da baki da takunkumi ko zane a waje.",
    close_windows: "Rufe tagogi, ka rufe ruwan sha da abinci daga ƙura.",
    inhaler_ready: "Idan kana amfani da maganin shaƙa, riƙe shi tare da kai yau.",
    dry_skin: "Busasshiyar iska tana fasa fata da leɓe. Shafa man kaɗanya ko vaseline.",
    nosebleed: "Busasshiyar iska na iya sa jini ya fito daga hanci. Sha ruwa, vaseline kaɗan a cikin hanci yana taimakawa.",
    eyes_dust: "Ƙura tana damun ido. Wanke su da ruwa mai tsabta; kada ka murza su.",
    fever_neck: "A lokacin rani, zazzaɓi mai tsanani tare da taurin wuya yana buƙatar asibiti nan take.",
    mosquito_net: "Ruwan sama yana kawo sauro. Kwana cikin gidan sauro mai magani don hana zazzaɓin cizon sauro.",
    clean_water: "Tafasa ko tace ruwan sha a lokacin damina don hana kwalara da taifod.",
    see_health_worker: "Idan ba ka da lafiya sosai, kada ka jira yanayi ya canza: ga jami'in lafiya.",
  },
  pause: "Dakatar da shawarwari",
  play: "Kunna shawarwari",
  next: "Shawara ta gaba",
  previous: "Shawarar da ta wuce",
  tipOf: (n, total) => `Shawara ${n} cikin ${total}`,
  note: "Shawara ce ta gaba ɗaya daga yanayi, ba bincike ba ne. Don kowace damuwa ta lafiya, ga jami'in lafiya.",
  allClear: "Babu haɗarin yanayi ga lafiya yanzu. Ci gaba da shan ruwa, ka ji daɗin yini.",
};

const fr: HealthText = {
  title: "Santé et météo",
  coldLevel: { cool: "Matinée fraîche", cold: "Froid : prudence", very_cold: "Très froid", severe: "Froid dangereux" },
  coldest: (feels, time, day) => `Le ressenti descendra jusqu'à ${feels} à ${time} ${day === "today" ? "aujourd'hui" : "demain"}.`,
  stayTitle: "Restez à l'intérieur si possible",
  stay: {
    cold: "Si vous êtes malade, âgé, si vous gardez un bébé ou si vous supportez mal le froid, restez à l'intérieur aux heures froides et couvrez-vous. Sortez seulement quand le soleil est levé et que l'air s'est réchauffé.",
    heat: "Si vous êtes malade, âgé, enceinte ou si vous gardez de jeunes enfants, restez à l'intérieur, à l'ombre, aux heures les plus chaudes.",
    air: "L'air est mauvais. Tout le monde devrait rester à l'intérieur autant que possible, surtout les personnes asthmatiques ou souffrant du cœur ou de la poitrine.",
  },
  groupsTitle: "Qui doit faire attention aujourd'hui",
  group: {
    ill: "Les personnes malades",
    elderly: "Les personnes âgées",
    children: "Les bébés et jeunes enfants",
    breathing: "Les personnes asthmatiques ou souffrant de la poitrine",
    sickle: "Les personnes drépanocytaires",
    heart: "Les personnes cardiaques",
    pregnant: "Les femmes enceintes",
  },
  reason: {
    ill: { cold: "Le froid oblige le corps à travailler plus pour guérir. Restez au chaud et reposez-vous à l'intérieur.", cool: "Couvrez-vous bien tôt le matin.", heat: "La chaleur peut aggraver la maladie. Buvez de l'eau et reposez-vous à l'ombre." },
    elderly: { cold: "Le corps âgé perd vite sa chaleur. Superposez les vêtements et gardez la pièce chaude.", cool: "Portez un pull ou un pagne dans la fraîcheur du matin.", heat: "Buvez souvent, même sans soif.", air: "La poussière fatigue les poumons. Restez à l'intérieur quand elle est forte." },
    children: { cold: "Les bébés ne peuvent pas se réchauffer seuls. Habillez-les en couches avec bonnet et chaussettes.", cool: "Gardez les bébés couverts tôt le matin.", heat: "Donnez-leur souvent de l'eau et gardez-les à l'abri du soleil de midi.", air: "Gardez les enfants à l'intérieur quand la poussière est forte." },
    breathing: { cold: "L'air froid peut déclencher une crise. Couvrez votre nez et votre bouche dehors.", air: "La poussière peut déclencher une crise. Restez à l'intérieur et gardez votre inhalateur à portée." },
    sickle: { cold: "Le froid peut déclencher une crise. Restez au chaud et buvez beaucoup d'eau.", cool: "Restez au chaud et buvez de l'eau pendant la fraîcheur du matin.", heat: "Buvez beaucoup d'eau : la déshydratation peut déclencher une crise." },
    heart: { cold: "Le froid fait travailler le cœur. Restez au chaud et évitez les gros efforts tôt le matin.", heat: "La chaleur fatigue le cœur. Reposez-vous à l'ombre et buvez de l'eau.", air: "L'air pollué fatigue le cœur. Limitez le temps passé dehors." },
    pregnant: { heat: "Reposez-vous à l'ombre et buvez souvent.", air: "Limitez le temps dehors quand la poussière est forte." },
  },
  tipsTitle: "Conseil santé",
  tipsListTitle: "Conseils santé pour cette météo",
  tip: {
    warm_layers: "Plusieurs couches fines tiennent plus chaud qu'une seule épaisse.",
    warm_drinks: "Les boissons chaudes et les repas chauds aident le corps à rester au chaud.",
    cover_head: "Couvrez la tête, les mains et les pieds : ce sont eux qui perdent la chaleur le plus vite.",
    check_neighbours: "Prenez des nouvelles des voisins âgés et des personnes seules pendant les nuits froides.",
    water_often: "Buvez de l'eau toute la journée, même sans soif.",
    shade_midday: "Évitez le soleil entre midi et 16 h environ.",
    light_clothes: "Des vêtements légers, amples et clairs aident à rester au frais.",
    mask_dust: "Couvrez votre nez et votre bouche avec un masque ou un tissu dehors.",
    close_windows: "Gardez les fenêtres fermées et couvrez l'eau et la nourriture contre la poussière.",
    inhaler_ready: "Si vous utilisez un inhalateur, gardez-le sur vous aujourd'hui.",
    dry_skin: "L'air sec gerce la peau et les lèvres. Utilisez du beurre de karité ou de la vaseline.",
    nosebleed: "L'air sec peut faire saigner du nez. Buvez de l'eau ; un peu de vaseline dans le nez aide.",
    eyes_dust: "La poussière irrite les yeux. Rincez-les à l'eau propre ; ne les frottez pas.",
    fever_neck: "En saison sèche, une forte fièvre avec la nuque raide exige d'aller tout de suite au centre de santé.",
    mosquito_net: "La pluie amène les moustiques. Dormez sous une moustiquaire imprégnée contre le paludisme.",
    clean_water: "Faites bouillir ou traitez l'eau de boisson en saison des pluies contre le choléra et la typhoïde.",
    see_health_worker: "Si vous vous sentez très mal, n'attendez pas que le temps change : consultez un agent de santé.",
  },
  pause: "Mettre en pause",
  play: "Lancer les conseils",
  next: "Conseil suivant",
  previous: "Conseil précédent",
  tipOf: (n, total) => `Conseil ${n} sur ${total}`,
  note: "Conseils généraux selon la météo, pas un diagnostic. Pour tout souci de santé, consultez un agent de santé.",
  allClear: "Aucun risque météo pour la santé en ce moment. Continuez à boire de l'eau et bonne journée.",
};

export const HEALTH_TEXT: Record<Lang, HealthText> = { en, ha, fr };

/** One line per group: "People with sickle cell: Cold can trigger a crisis…". */
export function groupLines(h: HealthFacts, lang: Lang): { id: HealthGroup; title: string; text: string }[] {
  const t = HEALTH_TEXT[lang];
  return h.groups.map((g) => ({
    id: g.id,
    title: t.group[g.id],
    text: g.reasons.map((r) => t.reason[g.id][r]).filter(Boolean).join(" "),
  }));
}

export function coldLine(h: HealthFacts, units: { temp: string }, lang: Lang): string | null {
  if (h.cold.level === "none") return null;
  return HEALTH_TEXT[lang].coldest(`${h.cold.minFeelsLike}${units.temp}`, time12(h.cold.at, lang), h.cold.day);
}
