import type { RegionalLeaders, RouteProfile } from "@/lib/types";

export const REGIONAL_LEADERS: Record<string, RegionalLeaders> = {
  AM: {
    express: ["Onex", "Globbing", "Buy.am", "Haypost"],
    freight: ["Onex", "Globbing", "DHL Express"],
  },
  US: {
    express: ["FedEx", "UPS", "DHL Express", "USPS"],
    freight: ["FedEx Freight", "UPS Freight", "Hub Group", "XPO Logistics"],
  },
  CN: {
    express: ["SF Express", "Cainiao", "ZTO Express", "YTO Express"],
    freight: ["Sinotrans", "COSCO Logistics", "SF Express", "Cainiao"],
  },
  RU: {
    express: ["CDEK", "Boxberry", "DPD Russia", "Почта России"],
    freight: ["PEC (ПЭК)", "Деловые Линии", "CDEK", "ЖелДорЭкспедиция"],
  },
  DE: {
    express: ["DHL Express", "DB Schenker", "Hermes", "DPD"],
    freight: ["DB Schenker", "Kuehne+Nagel", "DHL Global Forwarding", "DSV"],
  },
  FR: {
    express: ["Chronopost", "DHL Express", "DPD France", "Colissimo"],
    freight: ["Geodis", "Kuehne+Nagel", "DB Schenker", "DSV"],
  },
  GB: {
    express: ["Royal Mail", "DHL Express", "DPD UK", "Parcelforce"],
    freight: ["Kuehne+Nagel", "DB Schenker", "DSV", "DHL Global Forwarding"],
  },
  NL: {
    express: ["PostNL", "DHL Express", "DPD", "UPS"],
    freight: ["Kuehne+Nagel", "DSV", "DB Schenker", "DHL Global Forwarding"],
  },
  GE: {
    express: ["Georgian Post", "DHL Express", "Fargo Express", "Onex"],
    freight: ["Pace Logistics", "DHL Global Forwarding", "Maersk", "COSCO"],
  },
  EU: {
    express: ["DHL Express", "DPD", "UPS", "FedEx"],
    freight: ["DB Schenker", "Kuehne+Nagel", "DSV", "DHL Global Forwarding"],
  },
};

export const EU_COUNTRY_CODES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR",
  "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE",
];

export function detectCountryCode(location: string): string {
  const lower = location.toLowerCase();
  const mapping: Record<string, string[]> = {
    AM: ["armenia", "yerevan", "gyumri", "vanadzor"],
    US: ["usa", "united states", "new york", "los angeles", "chicago", "houston", "phoenix", "philadelphia", "san antonio", "san diego", "dallas", "san francisco", "seattle", "boston", "miami", "atlanta", "denver", "washington"],
    CN: ["china", "beijing", "shanghai", "shenzhen", "guangzhou", "chengdu", "hangzhou", "wuhan", "chongqing", "nanjing"],
    RU: ["russia", "moscow", "saint petersburg", "novosibirsk", "yekaterinburg", "kazan"],
    DE: ["germany", "berlin", "munich", "hamburg", "frankfurt", "cologne", "düsseldorf", "stuttgart"],
    FR: ["france", "paris", "marseille", "lyon", "toulouse", "nice"],
    GB: ["united kingdom", "uk", "london", "manchester", "birmingham", "liverpool", "edinburgh", "glasgow", "england", "scotland", "wales"],
    NL: ["netherlands", "amsterdam", "rotterdam", "the hague", "utrecht"],
    GE: ["georgia", "tbilisi", "batumi", "kutaisi", "poti"],
    IT: ["italy", "rome", "milan", "naples", "turin", "florence"],
    ES: ["spain", "madrid", "barcelona", "valencia", "seville"],
    JP: ["japan", "tokyo", "osaka", "kyoto", "yokohama"],
    KR: ["south korea", "korea", "seoul", "busan", "incheon"],
    IN: ["india", "mumbai", "delhi", "bangalore", "chennai", "kolkata", "hyderabad"],
    AU: ["australia", "sydney", "melbourne", "brisbane", "perth"],
    CA: ["canada", "toronto", "vancouver", "montreal", "calgary", "ottawa"],
    TR: ["turkey", "türkiye", "istanbul", "ankara", "izmir"],
    AE: ["uae", "united arab emirates", "dubai", "abu dhabi"],
    IR: ["iran", "tehran", "isfahan", "mashhad", "tabriz", "shiraz"],
    PL: ["poland", "warsaw", "krakow", "wroclaw", "gdansk"],
  };

  for (const [code, keywords] of Object.entries(mapping)) {
    if (keywords.some((kw) => lower.includes(kw))) return code;
  }
  return "";
}

export function getRegionalLeaders(location: string, isParcel: boolean): string[] {
  const code = detectCountryCode(location);
  const entry = REGIONAL_LEADERS[code]
    ?? (EU_COUNTRY_CODES.includes(code) ? REGIONAL_LEADERS.EU : null);
  if (!entry) return [];
  return isParcel ? entry.express : entry.freight;
}

/* ─── Sea Freight: Landlocked Countries & Port Corridors ─── */

export const LANDLOCKED_COUNTRIES = new Set([
  "AD", "AM", "AT", "AZ", "BY", "BT", "BO", "BW", "BF", "BI",
  "CF", "TD", "CZ", "ET", "HU", "KZ", "XK", "KG", "LA", "LS",
  "LI", "LU", "MW", "ML", "MD", "MN", "NP", "NE", "MK", "PY",
  "RW", "RS", "SK", "SS", "SZ", "CH", "TJ", "TM", "UG", "UZ",
  "ZM", "ZW",
]);

/** Extra overland days for landlocked countries with port corridor access */
const PORT_CORRIDOR: Record<string, number> = {
  AM: 3,   // via Poti/Batumi, Georgia
  AZ: 3,   // via Baku (Caspian) or Poti
  AT: 1,   // via Hamburg/Rotterdam
  CH: 1,   // via Rotterdam/Genoa
  CZ: 2,   // via Hamburg/Gdansk
  HU: 2,   // via Hamburg/Gdansk
  SK: 2,   // via Hamburg/Gdansk
  BY: 2,   // via Gdansk/Klaipeda
  LU: 1,   // via Rotterdam/Antwerp
  RS: 2,   // via Bar, Montenegro or Thessaloniki
  MD: 2,   // via Odessa/Constanta
  KZ: 3,   // via Aktau (Caspian) or Russian ports
  UZ: 4,   // via Bandar Abbas, Iran
  MN: 3,   // via Tianjin, China
  PY: 2,   // via Buenos Aires/Santos
  BO: 3,   // via Arica, Chile / Ilo, Peru
};

export function getSeaOverlandDays(location: string): number {
  const code = detectCountryCode(location);
  return PORT_CORRIDOR[code] ?? 0;
}

export function isSeaFeasible(origin: string, destination: string): boolean {
  const oCode = detectCountryCode(origin);
  const dCode = detectCountryCode(destination);

  const originAccessible = !LANDLOCKED_COUNTRIES.has(oCode) || oCode in PORT_CORRIDOR;
  const destAccessible = !LANDLOCKED_COUNTRIES.has(dCode) || dCode in PORT_CORRIDOR;

  return originAccessible && destAccessible;
}

const REGIONAL_ROUTES: Array<{ cities: string[]; daysMin: number; daysMax: number }> = [
  { cities: ["yerevan", "tbilisi"], daysMin: 1, daysMax: 2 },
  { cities: ["yerevan", "batumi"], daysMin: 1, daysMax: 3 },
  { cities: ["yerevan", "poti"], daysMin: 2, daysMax: 3 },
  { cities: ["yerevan", "kutaisi"], daysMin: 1, daysMax: 3 },
  { cities: ["tbilisi", "batumi"], daysMin: 1, daysMax: 2 },
  { cities: ["tbilisi", "poti"], daysMin: 1, daysMax: 2 },
  { cities: ["moscow", "saint petersburg"], daysMin: 1, daysMax: 2 },
  { cities: ["berlin", "warsaw"], daysMin: 1, daysMax: 2 },
  { cities: ["berlin", "prague"], daysMin: 1, daysMax: 2 },
  { cities: ["paris", "brussels"], daysMin: 1, daysMax: 2 },
  { cities: ["amsterdam", "brussels"], daysMin: 1, daysMax: 1 },
  { cities: ["amsterdam", "frankfurt"], daysMin: 1, daysMax: 2 },
];

/* ─── Corridor Rate Table (freight $/kg baselines) ─── */

export interface CorridorRates {
  air: number;
  van: number;
  sea: number;
}

const CORRIDOR_RATES: Record<string, CorridorRates> = {
  "CN->EU":            { air: 5.50, van: 2.80, sea: 0.45 },
  "EU->CN":            { air: 4.80, van: 2.50, sea: 0.40 },
  "US->EU":            { air: 4.50, van: 0,    sea: 0.35 },
  "EU->US":            { air: 4.20, van: 0,    sea: 0.32 },
  "CN->US":            { air: 6.00, van: 0,    sea: 0.50 },
  "US->CN":            { air: 5.00, van: 0,    sea: 0.42 },
  "AM->GE":            { air: 3.50, van: 2.20, sea: 0.60 },
  "AM->EU":            { air: 5.00, van: 3.00, sea: 0.55 },
  "GE->EU":            { air: 4.80, van: 2.80, sea: 0.50 },
  "intra-EU":          { air: 3.00, van: 1.80, sea: 0.28 },
  "intra-CN":          { air: 2.50, van: 1.30, sea: 0.20 },
  "intra-US":          { air: 3.50, van: 1.80, sea: 0.25 },
  "ME->EU":            { air: 4.50, van: 2.50, sea: 0.38 },
  "Asia->US":          { air: 5.80, van: 0,    sea: 0.48 },
  "Asia->EU":          { air: 5.20, van: 2.60, sea: 0.42 },
  "regional-caucasus": { air: 3.00, van: 1.80, sea: 0.55 },
  "default":           { air: 5.00, van: 2.50, sea: 0.45 },
};

export function getCorridorRates(origin: string, destination: string): CorridorRates {
  const oCode = detectCountryCode(origin);
  const dCode = detectCountryCode(destination);

  // Exact country-pair match
  const directKey = `${oCode}->${dCode}`;
  if (CORRIDOR_RATES[directKey]) return CORRIDOR_RATES[directKey];

  // Intra-country / intra-region
  if (oCode && oCode === dCode) {
    if (oCode === "CN") return CORRIDOR_RATES["intra-CN"];
    if (oCode === "US" || oCode === "CA") return CORRIDOR_RATES["intra-US"];
    if (EU_COUNTRY_CODES.includes(oCode)) return CORRIDOR_RATES["intra-EU"];
  }

  // Caucasus cluster
  const _caucasus = ["AM", "GE", "AZ"];
  if (_caucasus.includes(oCode) && _caucasus.includes(dCode))
    return CORRIDOR_RATES["regional-caucasus"];

  // Caucasus ↔ EU
  if (_caucasus.includes(oCode) && EU_COUNTRY_CODES.includes(dCode))
    return CORRIDOR_RATES["AM->EU"];
  if (EU_COUNTRY_CODES.includes(oCode) && _caucasus.includes(dCode))
    return CORRIDOR_RATES["AM->EU"];

  // Asia ↔ EU, Asia ↔ US
  const _asia = ["CN", "KR", "IN", "JP"];
  const _europe = [...EU_COUNTRY_CODES, "GB", "CH", "NO"];
  const _americas = ["US", "CA"];
  const _middleEast = ["AE", "IR", "TR"];

  if (_asia.includes(oCode) && _europe.includes(dCode)) return CORRIDOR_RATES["Asia->EU"];
  if (_europe.includes(oCode) && _asia.includes(dCode)) return CORRIDOR_RATES["Asia->EU"];
  if (_asia.includes(oCode) && _americas.includes(dCode)) return CORRIDOR_RATES["Asia->US"];
  if (_americas.includes(oCode) && _asia.includes(dCode)) return CORRIDOR_RATES["Asia->US"];
  if (_middleEast.includes(oCode) && _europe.includes(dCode)) return CORRIDOR_RATES["ME->EU"];
  if (_europe.includes(oCode) && _middleEast.includes(dCode)) return CORRIDOR_RATES["ME->EU"];

  // EU ↔ US
  if (_europe.includes(oCode) && _americas.includes(dCode)) return CORRIDOR_RATES["EU->US"];
  if (_americas.includes(oCode) && _europe.includes(dCode)) return CORRIDOR_RATES["US->EU"];

  return CORRIDOR_RATES["default"];
}

export function getRouteProfile(origin: string, destination: string): RouteProfile {
  const oLow = origin.toLowerCase();
  const dLow = destination.toLowerCase();
  const overlandDays = getSeaOverlandDays(origin) + getSeaOverlandDays(destination);

  for (const route of REGIONAL_ROUTES) {
    const matchA = route.cities.some((c) => oLow.includes(c));
    const matchB = route.cities.some((c) => dLow.includes(c));
    if (matchA && matchB) {
      return { category: "regional", vanDaysMin: route.daysMin, vanDaysMax: route.daysMax, seaDaysMin: 3 + overlandDays, seaDaysMax: 7 + overlandDays };
    }
  }

  const oCode = detectCountryCode(origin);
  const dCode = detectCountryCode(destination);

  if (oCode && oCode === dCode) {
    return { category: "regional", vanDaysMin: 1, vanDaysMax: 3, seaDaysMin: 3 + overlandDays, seaDaysMax: 7 + overlandDays };
  }

  const caucasus = ["AM", "GE", "AZ"];
  const centralEU = ["DE", "FR", "NL", "BE", "AT", "CZ", "PL", "CH"];
  const baltics = ["LT", "LV", "EE"];
  const nordic = ["SE", "NO", "DK", "FI"];

  const sameCluster = [caucasus, centralEU, baltics, nordic].some(
    (cluster) => cluster.includes(oCode) && cluster.includes(dCode),
  );
  if (sameCluster) {
    return { category: "regional", vanDaysMin: 2, vanDaysMax: 4, seaDaysMin: 3 + overlandDays, seaDaysMax: 7 + overlandDays };
  }

  const asia = ["CN", "KR", "IN", "JP"];
  const europe = [...EU_COUNTRY_CODES, "GB", "CH", "NO"];
  const americas = ["US", "CA"];
  const oceania = ["AU"];
  const middleEast = ["AE", "IR", "TR"];

  const isAsiaEuropeTranscontinental =
    (asia.includes(oCode) && europe.includes(dCode)) ||
    (europe.includes(oCode) && asia.includes(dCode));
  if (isAsiaEuropeTranscontinental) {
    return { category: "transcontinental", vanDaysMin: 14, vanDaysMax: 22, seaDaysMin: 25 + overlandDays, seaDaysMax: 45 + overlandDays };
  }

  // Americas/Oceania ↔ Asia/Europe/Middle East = transcontinental (ocean crossing)
  const westHem = [...americas, ...oceania];
  const eastHem = [...asia, ...europe, ...middleEast, ...caucasus];
  const isCrossOcean =
    (westHem.includes(oCode) && eastHem.includes(dCode)) ||
    (eastHem.includes(oCode) && westHem.includes(dCode)) ||
    (oceania.includes(oCode) && americas.includes(dCode)) ||
    (americas.includes(oCode) && oceania.includes(dCode));
  if (isCrossOcean) {
    // Van not feasible across oceans (handled by AI), but sea is the key mode here
    return { category: "transcontinental", vanDaysMin: 0, vanDaysMax: 0, seaDaysMin: 25 + overlandDays, seaDaysMax: 45 + overlandDays };
  }

  return { category: "continental", vanDaysMin: 3, vanDaysMax: 7, seaDaysMin: 10 + overlandDays, seaDaysMax: 20 + overlandDays };
}
