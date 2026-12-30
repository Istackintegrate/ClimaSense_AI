import type { AirFacts, Card, HeatFacts, Lang } from "../models/types";
import { fr } from "./messages.fr";
import { durationText, time12 } from "./time";

type V = Card["values"];
type Units = { temp: string; speed: string; precip: string };
type ReasonText = (v: V, u: Units, lang: Lang) => string;

/** Every word the page and the reports show, in English, Hausa and French. Hausa wording should be reviewed by a native speaker. */
export interface Messages {
  langName: string;
  ui: Record<
    | "search" | "searchButton" | "searchLabel" | "searchHint" | "myLocation" | "pause" | "play" | "unitsLabel" | "celsius" | "fahrenheit"
    | "language" | "savePlace" | "saved" | "checking" | "noWeather" | "searchToStart" | "loading" | "feelsLike" | "high" | "low"
    | "sunrise" | "sunset" | "inShort" | "aiReport" | "autoReport" | "aiTitle" | "autoTitle" | "refresh" | "retry" | "next6" | "next3"
    | "today" | "tomorrow" | "rightNow" | "temperature" | "wind" | "humidity" | "rain" | "noneNow" | "cloud" | "pressure" | "uvToday"
    | "savedPlaces" | "saveHint" | "connectorTitle" | "connectorBody" | "copy" | "copied" | "copyFail" | "footerBefore" | "footerAfter"
    | "skip" | "listen" | "stop" | "noHausaVoice" | "share" | "whatsapp" | "decisions" | "farmTitle" | "soil" | "rainPast" | "rainNext"
    | "farmNote" | "statusLoading" | "yes" | "takeCare" | "no" | "locationFail" | "noGeo" | "airTitle" | "heatTitle" | "unknown",
    string
  >;
  localTime(day: string, time: string): string;
  readingAt(time: string): string;
  updated(minutes: number): string;
  sunriseIn(d: string): string;
  sunsetIn(d: string): string;
  windFrom(speed: string, dir: string): string;
  gusts(v: string): string;
  rainNow(v: string): string;
  chanceToday(n: number): string;
  rainChanceSr(n: number): string;
  remove(name: string): string;
  offline(time: string): string;
  status(place: string, temp: number, cond: string): string;
  errors: { notFound: string; tooMany: string; invalid: string; other: string };
  uv: [string, string, string, string, string];
  conditions: Record<string, string>;
  compass: Record<string, string>;
  weekdays: string[];
  months: string[];
  heat: { level: Record<Exclude<HeatFacts["level"], "none">, string>; feels(t: string, day: HeatFacts["day"]): string; safer(w: string): string; noSafer: string; tips: string[] };
  air: { haze: Record<AirFacts["haze"], string>; level: Record<AirFacts["level"], string>; body(level: string, aqi: number, dust: number): string; tips: string[]; drivingTip: string };
  cards: Record<Card["id"], { title: string; reasons: Record<string, ReasonText> }>;
  report(x: ReportInput): string;
}

export interface ReportInput {
  place: string;
  time: string;
  cond: string;
  temp: string;
  feels: string;
  humidity: number;
  wind: string;
  windFrom: string;
  gusts: string;
  cloud: number;
  rainNow: string | null;
  rainSoon: number;
  high: string;
  low: string;
  rainToday: number;
  uv: number;
  sunset: string;
}

const t = (hhmm: unknown, lang: Lang) => (typeof hhmm === "string" && hhmm ? time12(hhmm, lang) : "");

const en: Messages = {
  langName: "English",
  ui: {
    search: "Search a city", searchButton: "Search", searchLabel: "City or place", searchHint: "You can also type coordinates, like 12.99, 7.60, or a share code, like KT4 F7Q",
    myLocation: "My location", pause: "Pause animation", play: "Play animation", unitsLabel: "Temperature units", celsius: "Celsius", fahrenheit: "Fahrenheit",
    language: "Language", savePlace: "Save place", saved: "Saved", checking: "Checking the weather", noWeather: "No weather to show",
    searchToStart: "Search for a city to get started.", loading: "Loading the latest readings.", feelsLike: "Feels like", high: "High", low: "Low",
    sunrise: "Sunrise", sunset: "Sunset", inShort: "In short", aiReport: "AI report", autoReport: "Auto report",
    aiTitle: "Written by AI from the live readings", autoTitle: "Written automatically from the live readings", refresh: "Refresh", retry: "Retry",
    next6: "Next 6 hours", next3: "Next 7 days", today: "Today", tomorrow: "Tomorrow", rightNow: "Right now", temperature: "Temperature",
    wind: "Wind", humidity: "Humidity", rain: "Rain", noneNow: "None right now", cloud: "Cloud cover", pressure: "Pressure", uvToday: "UV index today",
    savedPlaces: "Saved places", saveHint: "Save a place to check it in one tap.", connectorTitle: "Use ClimaSense in Claude",
    connectorBody: "Add this address as a custom connector in Claude, then ask for the weather in any city.", copy: "Copy", copied: "Copied",
    copyFail: "Press and hold the address to copy", footerBefore: "Live readings from", footerAfter: ". The page checks again every 10 minutes.",
    skip: "Skip to the report", listen: "Listen", stop: "Stop", noHausaVoice: "This phone has no Hausa voice, so the default voice is reading.",
    share: "Share", whatsapp: "Send on WhatsApp", decisions: "Today's decisions", farmTitle: "For farmers", soil: "Topsoil moisture",
    rainPast: "Rain, last 7 days", rainNext: "Rain expected, next 7 days",
    farmNote: "General guidance from weather data. Ask your local extension officer about your crop.", statusLoading: "Loading the weather.",
    yes: "Yes", takeCare: "Take care", no: "No", locationFail: "We couldn't get your location. Allow location access for this site, or search for a city instead.",
    noGeo: "Your browser can't share your location. Search for a city instead.", airTitle: "Air and dust", heatTitle: "Heat", unknown: "Unknown conditions",
  },
  localTime: (day, time) => `${day} at ${time} local time`,
  readingAt: (time) => `Reading taken at ${time} local time`,
  updated: (n) => (n < 1 ? "Weather updated just now" : n === 1 ? "Weather updated 1 minute ago" : `Weather updated ${n} minutes ago`),
  sunriseIn: (d) => `Sunrise in ${d}`,
  sunsetIn: (d) => `Sunset in ${d}`,
  windFrom: (speed, dir) => `${speed} from ${dir}`,
  gusts: (v) => `Gusts up to ${v}`,
  rainNow: (v) => `${v} now`,
  chanceToday: (n) => `Chance today ${n}%`,
  rainChanceSr: (n) => `${n}% chance of rain`,
  remove: (name) => `Remove ${name}`,
  offline: (time) => `You're offline. Showing the reading from ${time}.`,
  status: (place, temp, cond) => `Showing weather for ${place}: ${temp} degrees, ${cond}.`,
  errors: {
    notFound: "We couldn't find that place. Check the spelling or try a nearby city.",
    tooMany: "Too many requests. Wait a minute, then tap Retry.",
    invalid: "That search isn't valid. Use a city name of up to 100 characters.",
    other: "We can't reach the weather service right now. Check your connection, then tap Retry.",
  },
  uv: ["Low", "Moderate", "High", "Very high", "Extreme"],
  conditions: {},
  compass: {},
  weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  heat: {
    level: { caution: "Hot: take care", danger: "Dangerous heat", extreme: "Extreme heat" },
    feels: (x, day) => `It will feel up to ${x} ${day}.`,
    safer: (w) => `Cooler hours to be outside: ${w}.`,
    noSafer: "No cool daylight hours today. Stay in the shade.",
    tips: ["Drink water often, even if you are not thirsty.", "Stay in the shade at midday.", "Check on elderly people and small children.", "Never leave anyone in a parked car."],
  },
  air: {
    haze: { clear: "Clear air", light: "Light dust haze", heavy: "Heavy Harmattan dust", very_heavy: "Very heavy dust" },
    level: { good: "good", moderate: "moderate", sensitive: "unhealthy for sensitive people", unhealthy: "unhealthy", very_unhealthy: "very unhealthy", hazardous: "hazardous" },
    body: (level, aqi, dust) => `Air quality is ${level} (index ${aqi}). Dust ${dust} µg/m³.`,
    tips: ["Cover your nose and mouth outside.", "Keep people with asthma or chest problems indoors.", "Close windows and cover drinking water."],
    drivingTip: "Drive with headlights on.",
  },
  cards: {
    laundry: {
      title: "Dry clothes outside",
      reasons: {
        raining: () => "It is raining now.",
        rain_coming: (v, _u, l) => `Rain likely from ${t(v.at, l)}.`,
        after_dark: () => "The sun is down. Wait for morning.",
        dusty: () => "Heavy dust in the air will soil clean clothes.",
        humid: (v) => `The air is damp (${v.humidity}% humidity), so drying will be slow.`,
        dry_until: (v, _u, l) => (v.until ? `Dry and sunny until ${t(v.until, l)}.` : "Dry for the next 6 hours."),
      },
    },
    outdoor: {
      title: "Work or exercise outside",
      reasons: {
        air: (v) => `The air is unhealthy (index ${v.aqi}). Keep outdoor effort short.`,
        heat_window: (v, _u, l) => `Too hot at midday. Best from ${t(v.from, l)} to ${t(v.to, l)}.`,
        heat: () => "Too hot all day. Rest in the shade.",
        air_sensitive: (v) => `Fine for most people. Those with asthma should go easy (index ${v.aqi}).`,
        fine: () => "Good conditions.",
      },
    },
    travel: {
      title: "Road travel",
      reasons: {
        storm: () => "Thunderstorm expected. Delay travel if you can.",
        low_visibility: (v) => `Visibility down to ${v.km} km. Avoid driving.`,
        haze: () => "Dust haze. Drive slowly with headlights on.",
        haze_visibility: (v) => `Visibility ${v.km} km. Drive slowly with headlights on.`,
        heavy_rain: () => "Heavy rain expected. Roads may flood.",
        wind: (v, u) => `Strong gusts up to ${v.gust} ${u.speed}.`,
        clear: () => "Good weather for the road.",
      },
    },
    solar: {
      title: "Solar panels",
      reasons: {
        strong: (v) => `Strong sun: about ${v.sun} hours of sunshine.`,
        dust_dims: () => "Good sun, but dust dims the panels. Wipe them clean.",
        fair: () => "Fair: expect less power than usual.",
        weak: () => "Weak: clouds will cut power a lot.",
      },
    },
    planting: {
      title: "Planting",
      reasons: {
        ready: (v, u) => `${v.past} ${u.precip} of rain in the last week and more coming. Good time to plant.`,
        dry_spell: (v, u) => `Good rain last week (${v.past} ${u.precip}), but little is forecast. Risk of a dry spell.`,
        wait_rain: (v, u) => `Rain is coming (${v.next} ${u.precip} this week). Plant after it soaks the soil.`,
        too_dry: (v, u) => `Too dry to plant: ${v.past} ${u.precip} last week, ${v.next} ${u.precip} expected.`,
      },
    },
    spraying: {
      title: "Spraying crops",
      reasons: {
        rain: () => "Rain is likely soon and would wash the spray off.",
        wind: (v, u) => `Too windy (${v.wind} ${u.speed}). The spray will drift.`,
        heat: () => "Hot now. Spray in the early morning or evening.",
        now: () => "Calm and dry: a good time to spray.",
      },
    },
    irrigation: {
      title: "Watering crops",
      reasons: {
        enough_rain: () => "Expected rain covers what crops will lose this week. No extra watering needed.",
        light_deficit: (v, u) => `Crops will be about ${v.deficit} ${u.precip} short of water this week. Water lightly in the morning or evening.`,
        deficit: (v, u) => `Crops will lose about ${v.et0} ${u.precip} this week and rain won't cover it (${v.deficit} ${u.precip} short). Water dry-season crops regularly and mulch the soil.`,
      },
    },
    livestock: {
      title: "Livestock heat",
      reasons: {
        normal: () => "No heat stress for cattle, goats or poultry.",
        alert: (v) => `Mild heat stress (index ${v.thi}). Give shade and plenty of clean water at midday.`,
        danger: (v) => `Heat stress (index ${v.thi}). Graze early and late, keep animals in shade at midday, and give extra water.`,
        emergency: (v) => `Severe heat stress (index ${v.thi}). Don't move or work animals in the heat; shade and water all day.`,
      },
    },
    drying: {
      title: "Drying harvest",
      reasons: {
        rain: (v) => `Up to ${v.chance}% chance of rain in the next 24 hours. Keep the harvest covered.`,
        humid: (v) => `Damp air (${v.humidity}%), so drying will be slow.`,
        good: () => "Dry air and no rain expected: good for drying.",
      },
    },
  },
  report: (x) =>
    [
      `Right now in ${x.place} (${x.time} local): ${x.cond.toLowerCase()}, ${x.temp}, feels like ${x.feels}.`,
      `Humidity ${x.humidity}%, wind ${x.wind} from the ${x.windFrom} (gusts ${x.gusts}), cloud cover ${x.cloud}%.`,
      x.rainNow ? `It is raining now: ${x.rainNow}.` : `No rain at the moment; peak rain chance over the next 6 hours is ${x.rainSoon}%.`,
      `Today: high ${x.high}, low ${x.low}, rain chance up to ${x.rainToday}%, UV index up to ${x.uv}. Sunset ${x.sunset}.`,
    ].join(" "),
};

const ha: Messages = {
  langName: "Hausa",
  ui: {
    search: "Nemi gari", searchButton: "Nema", searchLabel: "Gari ko wuri", searchHint: "Kana iya rubuta wurin da lambobi, kamar 12.99, 7.60, ko lambar rabawa, kamar KT4 F7Q",
    myLocation: "Wurina", pause: "Dakatar da motsi", play: "Kunna motsi", unitsLabel: "Ma'aunin zafi", celsius: "Selshiyas", fahrenheit: "Faranhit",
    language: "Harshe", savePlace: "Ajiye wuri", saved: "An ajiye", checking: "Ana duba yanayi", noWeather: "Babu bayanin yanayi",
    searchToStart: "Nemi gari don farawa.", loading: "Ana ɗauko sabbin bayanai.", feelsLike: "Yana ji kamar", high: "Mafi zafi", low: "Mafi sanyi",
    sunrise: "Fitowar rana", sunset: "Faɗuwar rana", inShort: "A taƙaice", aiReport: "Rahoton AI", autoReport: "Rahoto na kai-tsaye",
    aiTitle: "AI ce ta rubuta daga bayanan yanzu", autoTitle: "An rubuta kai-tsaye daga bayanan yanzu", refresh: "Sabunta", retry: "Sake gwadawa",
    next6: "Awa 6 masu zuwa", next3: "Kwana 7 masu zuwa", today: "Yau", tomorrow: "Gobe", rightNow: "Yanzu haka", temperature: "Zafin yanayi",
    wind: "Iska", humidity: "Danshi", rain: "Ruwan sama", noneNow: "Babu yanzu", cloud: "Gajimare", pressure: "Matsin iska", uvToday: "Hasken UV yau",
    savedPlaces: "Wuraren da aka ajiye", saveHint: "Ajiye wuri don duba shi da taɓawa ɗaya.", connectorTitle: "Yi amfani da ClimaSense a Claude",
    connectorBody: "Ƙara wannan adireshin a matsayin custom connector a Claude, sannan ka tambayi yanayin kowane gari.", copy: "Kwafa", copied: "An kwafa",
    copyFail: "Danna ka riƙe adireshin don kwafa", footerBefore: "Bayanai kai-tsaye daga", footerAfter: ". Shafin yana sake dubawa duk bayan minti 10.",
    skip: "Tsallaka zuwa rahoto", listen: "Saurara", stop: "Tsaya", noHausaVoice: "Wayarka ba ta da muryar Hausa, don haka muryar da ke akwai ce ke karantawa.",
    share: "Raba", whatsapp: "Tura ta WhatsApp", decisions: "Shawarwarin yau", farmTitle: "Don manoma", soil: "Danshin ƙasa",
    rainPast: "Ruwan sama, kwana 7 da suka wuce", rainNext: "Ruwan da ake sa rai, kwana 7 masu zuwa",
    farmNote: "Shawara ce ta gaba ɗaya daga bayanan yanayi. Tuntuɓi jami'in noma na yankinku game da amfanin gonarka.", statusLoading: "Ana ɗauko yanayi.",
    yes: "Ee", takeCare: "A kula", no: "A'a", locationFail: "Ba mu sami wurinka ba. Ba wa shafin izinin sanin wuri, ko ka nemi gari.",
    noGeo: "Burauzarka ba ta iya bayar da wurinka ba. Nemi gari maimakon haka.", airTitle: "Iska da ƙura", heatTitle: "Zafi", unknown: "Ba a sani ba",
  },
  localTime: (day, time) => `${day}, ${time} agogon wurin`,
  readingAt: (time) => `An ɗauki bayani da ${time} agogon wurin`,
  updated: (n) => (n < 1 ? "An sabunta yanayi yanzu-yanzu" : `An sabunta yanayi minti ${n} da suka wuce`),
  sunriseIn: (d) => `Fitowar rana nan da ${d}`,
  sunsetIn: (d) => `Faɗuwar rana nan da ${d}`,
  windFrom: (speed, dir) => `${speed} daga ${dir}`,
  gusts: (v) => `Gugar iska har ${v}`,
  rainNow: (v) => `${v} yanzu`,
  chanceToday: (n) => `Yiwuwar yau ${n}%`,
  rainChanceSr: (n) => `yiwuwar ruwan sama ${n}%`,
  remove: (name) => `Cire ${name}`,
  offline: (time) => `Babu intanet. Ana nuna bayanan da aka ɗauka da ${time}.`,
  status: (place, temp, cond) => `Ana nuna yanayin ${place}: digiri ${temp}, ${cond}.`,
  errors: {
    notFound: "Ba mu sami wannan wurin ba. Duba rubutun ko ka gwada wani gari kusa.",
    tooMany: "Buƙatu sun yi yawa. Jira minti ɗaya, sannan ka danna Sake gwadawa.",
    invalid: "Wannan binciken bai dace ba. Rubuta sunan gari mai haruffa 100 ko ƙasa da haka.",
    other: "Ba mu iya kaiwa ga sabis ɗin yanayi yanzu ba. Duba intanet ɗinka, sannan ka danna Sake gwadawa.",
  },
  uv: ["Ƙasa", "Matsakaici", "Babba", "Babba sosai", "Mai haɗari sosai"],
  conditions: {
    "Clear sky": "Sararin sama a fili", "Mainly clear": "Galibi a fili", "Partly cloudy": "Gajimare kaɗan", Overcast: "Gajimare ya rufe",
    Fog: "Hazo", "Depositing rime fog": "Hazo mai sanyi", "Light drizzle": "Yayyafi kaɗan", "Moderate drizzle": "Yayyafi", "Dense drizzle": "Yayyafi mai yawa",
    "Light freezing drizzle": "Yayyafi mai daskarewa", "Dense freezing drizzle": "Yayyafi mai daskarewa sosai", "Slight rain": "Ruwan sama kaɗan",
    "Moderate rain": "Ruwan sama", "Heavy rain": "Ruwan sama mai yawa", "Light freezing rain": "Ruwa mai daskarewa", "Heavy freezing rain": "Ruwa mai daskarewa sosai",
    "Slight snow": "Dusar ƙanƙara kaɗan", "Moderate snow": "Dusar ƙanƙara", "Heavy snow": "Dusar ƙanƙara mai yawa", "Snow grains": "Ƙananan ƙanƙara",
    "Slight rain showers": "Yayyafin ruwa kaɗan", "Moderate rain showers": "Yayyafin ruwa", "Violent rain showers": "Ruwa mai ƙarfi sosai",
    "Slight snow showers": "Dusar ƙanƙara kaɗan", "Heavy snow showers": "Dusar ƙanƙara mai yawa", Thunderstorm: "Tsawa da ruwa",
    "Thunderstorm with slight hail": "Tsawa da ƙanƙara kaɗan", "Thunderstorm with heavy hail": "Tsawa da ƙanƙara mai yawa", "Unknown conditions": "Ba a sani ba",
  },
  compass: {
    N: "Arewa", NNE: "Arewa", NE: "Arewa maso Gabas", ENE: "Gabas", E: "Gabas", ESE: "Gabas", SE: "Kudu maso Gabas", SSE: "Kudu",
    S: "Kudu", SSW: "Kudu", SW: "Kudu maso Yamma", WSW: "Yamma", W: "Yamma", WNW: "Yamma", NW: "Arewa maso Yamma", NNW: "Arewa",
  },
  weekdays: ["Lahadi", "Litinin", "Talata", "Laraba", "Alhamis", "Juma'a", "Asabar"],
  months: ["Janairu", "Fabrairu", "Maris", "Afrilu", "Mayu", "Yuni", "Yuli", "Agusta", "Satumba", "Oktoba", "Nuwamba", "Disamba"],
  heat: {
    level: { caution: "Zafi: a kula", danger: "Zafi mai haɗari", extreme: "Zafi mai tsanani sosai" },
    feels: (x, day) => `${day === "today" ? "Yau" : "Gobe"} zai ji har ${x}.`,
    safer: (w) => `Lokutan da suka fi sanyi don fita: ${w}.`,
    noSafer: "Babu lokacin sanyi da rana yau. Zauna a inuwa.",
    tips: ["Sha ruwa akai-akai, ko ba ka jin ƙishirwa.", "Zauna a inuwa da tsakar rana.", "Duba tsofaffi da ƙananan yara.", "Kada ka bar kowa a cikin mota da aka ajiye."],
  },
  air: {
    haze: { clear: "Iska mai tsabta", light: "Ƙura kaɗan", heavy: "Ƙurar hunturu mai yawa", very_heavy: "Ƙura mai tsanani sosai" },
    level: { good: "mai kyau", moderate: "matsakaici", sensitive: "ba ta da kyau ga masu rauni", unhealthy: "ba ta da kyau", very_unhealthy: "ba ta da kyau ko kaɗan", hazardous: "mai haɗari" },
    body: (level, aqi, dust) => `Ingancin iska: ${level} (ma'auni ${aqi}). Ƙura ${dust} µg/m³.`,
    tips: ["Rufe hanci da baki idan za ka fita.", "Masu ciwon asma ko na ƙirji su zauna a gida.", "Rufe tagogi kuma ka rufe ruwan sha."],
    drivingTip: "Kunna fitilun mota yayin tuƙi.",
  },
  cards: {
    laundry: {
      title: "Shanya tufafi a waje",
      reasons: {
        raining: () => "Ana ruwan sama yanzu.",
        rain_coming: (v, _u, l) => `Akwai yiwuwar ruwa daga ${t(v.at, l)}.`,
        after_dark: () => "Rana ta faɗi. Jira safe.",
        dusty: () => "Ƙura mai yawa a iska za ta ɓata tufafi masu tsabta.",
        humid: (v) => `Iska tana da danshi (${v.humidity}%), don haka bushewa za ta yi jinkiri.`,
        dry_until: (v, _u, l) => (v.until ? `Babu ruwa, rana tana haskawa har ${t(v.until, l)}.` : "Babu ruwa a awa 6 masu zuwa."),
      },
    },
    outdoor: {
      title: "Aiki ko motsa jiki a waje",
      reasons: {
        air: (v) => `Iska ba ta da kyau (ma'auni ${v.aqi}). Rage aiki a waje.`,
        heat_window: (v, _u, l) => `Zafi ya yi yawa da tsakar rana. Ya fi kyau daga ${t(v.from, l)} zuwa ${t(v.to, l)}.`,
        heat: () => "Zafi duk yini. Huta a inuwa.",
        air_sensitive: (v) => `Babu laifi ga yawancin mutane. Masu asma su rage (ma'auni ${v.aqi}).`,
        fine: () => "Yanayi mai kyau.",
      },
    },
    travel: {
      title: "Tafiya a hanya",
      reasons: {
        storm: () => "Ana sa ran tsawa da ruwa. Jinkirta tafiya idan zai yiwu.",
        low_visibility: (v) => `Gani ya ragu zuwa km ${v.km}. Guji tuƙi.`,
        haze: () => "Hazon ƙura. Yi tuƙi a hankali, ka kunna fitila.",
        haze_visibility: (v) => `Ana gani har km ${v.km}. Yi tuƙi a hankali, ka kunna fitila.`,
        heavy_rain: () => "Ana sa ran ruwa mai yawa. Hanyoyi na iya cika da ruwa.",
        wind: (v, u) => `Iska mai ƙarfi har ${v.gust} ${u.speed}.`,
        clear: () => "Yanayi mai kyau don tafiya.",
      },
    },
    solar: {
      title: "Fanalan sola",
      reasons: {
        strong: (v) => `Rana mai ƙarfi: kusan awa ${v.sun} na hasken rana.`,
        dust_dims: () => "Rana tana da kyau, amma ƙura tana rage ƙarfin fanalan. Goge su.",
        fair: () => "Matsakaici: wuta za ta ragu kaɗan.",
        weak: () => "Rauni: gajimare zai rage wuta sosai.",
      },
    },
    planting: {
      title: "Shuka",
      reasons: {
        ready: (v, u) => `An yi ruwa ${v.past} ${u.precip} a makon nan kuma akwai ƙari. Lokaci ne mai kyau na shuka.`,
        dry_spell: (v, u) => `An yi ruwa mai kyau (${v.past} ${u.precip}), amma ba a sa ran ruwa sosai ba. Akwai haɗarin fari.`,
        wait_rain: (v, u) => `Ruwa na zuwa (${v.next} ${u.precip} a makon nan). Shuka bayan ya jiƙa ƙasa.`,
        too_dry: (v, u) => `Ƙasa ta bushe sosai: ruwa ${v.past} ${u.precip} makon jiya, ${v.next} ${u.precip} ake sa rai.`,
      },
    },
    spraying: {
      title: "Fesa magani a gona",
      reasons: {
        rain: () => "Ruwa na iya sauka nan ba da daɗewa ba, zai wanke maganin.",
        wind: (v, u) => `Iska ta yi ƙarfi (${v.wind} ${u.speed}). Maganin zai watse.`,
        heat: () => "Zafi yanzu. Fesa da sassafe ko da yamma.",
        now: () => "Babu iska sosai kuma babu ruwa: lokaci mai kyau na fesawa.",
      },
    },
    irrigation: {
      title: "Ban ruwa ga amfanin gona",
      reasons: {
        enough_rain: () => "Ruwan da ake sa rai zai isa abin da amfanin gona zai rasa a makon nan. Ba a buƙatar ƙarin ban ruwa.",
        light_deficit: (v, u) => `Amfanin gona zai rasa ruwa kusan ${v.deficit} ${u.precip} a makon nan. Yi ban ruwa kaɗan da safe ko da yamma.`,
        deficit: (v, u) => `Amfanin gona zai rasa ruwa kusan ${v.et0} ${u.precip} a makon nan, ruwan sama ba zai isa ba (gibin ${v.deficit} ${u.precip}). Yi ban ruwa akai-akai ga amfanin rani, ka rufe ƙasa da ciyawa.`,
      },
    },
    livestock: {
      title: "Zafi ga dabbobi",
      reasons: {
        normal: () => "Babu matsalar zafi ga shanu, awaki ko kaji.",
        alert: (v) => `Zafi kaɗan ga dabbobi (ma'auni ${v.thi}). Ba su inuwa da ruwa mai tsabta da tsakar rana.`,
        danger: (v) => `Zafi ga dabbobi (ma'auni ${v.thi}). Yi kiwo da sassafe da yamma, a ajiye su a inuwa da tsakar rana, a ƙara musu ruwa.`,
        emergency: (v) => `Zafi mai tsanani ga dabbobi (ma'auni ${v.thi}). Kada a yi tafiya ko aiki da su cikin zafi; inuwa da ruwa duk yini.`,
      },
    },
    drying: {
      title: "Shanya amfanin gona",
      reasons: {
        rain: (v) => `Yiwuwar ruwa har ${v.chance}% a cikin awa 24. Rufe amfanin gona.`,
        humid: (v) => `Iska tana da danshi (${v.humidity}%), bushewa za ta yi jinkiri.`,
        good: () => "Iska ta bushe kuma ba a sa ran ruwa: yana da kyau don shanya.",
      },
    },
  },
  report: (x) =>
    [
      `A yanzu a ${x.place} (${x.time} agogon wurin): ${x.cond.toLowerCase()}, ${x.temp}, yana ji kamar ${x.feels}.`,
      `Danshi ${x.humidity}%, iska ${x.wind} daga ${x.windFrom} (gugar iska ${x.gusts}), gajimare ${x.cloud}%.`,
      x.rainNow ? `Ana ruwan sama yanzu: ${x.rainNow}.` : `Babu ruwa yanzu; yiwuwar ruwa a awa 6 masu zuwa ta kai ${x.rainSoon}%.`,
      `Yau: mafi zafi ${x.high}, mafi sanyi ${x.low}, yiwuwar ruwa har ${x.rainToday}%, hasken UV har ${x.uv}. Faɗuwar rana ${x.sunset}.`,
    ].join(" "),
};

export const MESSAGES: Record<Lang, Messages> = { en, ha, fr };

export function msg(lang: Lang): Messages {
  return MESSAGES[lang] ?? en;
}

export function condition(text: string, lang: Lang): string {
  return lang === "en" ? text : (MESSAGES[lang].conditions[text] ?? text);
}

export function direction(code: string, lang: Lang): string {
  return lang === "en" ? code : (MESSAGES[lang].compass[code] ?? code);
}

/** Card text for a language: title, the yes/take care/no verdict, and the reason. */
export function cardText(c: Card, lang: Lang, units: Units): { title: string; verdict: string; reason: string } {
  const m = msg(lang);
  const def = m.cards[c.id];
  const r = def.reasons[c.reason];
  return {
    title: def.title,
    verdict: c.level === "good" ? m.ui.yes : c.level === "caution" ? m.ui.takeCare : m.ui.no,
    reason: r ? r(c.values, units, lang) : "",
  };
}

export function windowsText(w: HeatFacts["saferWindows"], lang: Lang): string {
  const joiner = lang === "ha" ? " da " : lang === "fr" ? " et " : " and ";
  const to = lang === "ha" ? " zuwa " : lang === "fr" ? " à " : " to ";
  const tomorrow = lang === "ha" ? "gobe " : lang === "fr" ? "demain " : "tomorrow ";
  return w.map((x) => `${x.day === "tomorrow" ? tomorrow : ""}${time12(x.from, lang)}${to}${time12(x.to, lang)}`).join(joiner);
}

export { durationText, time12 };
