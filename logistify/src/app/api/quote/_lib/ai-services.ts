import OpenAI from "openai";
import { tavily } from "@tavily/core";
import type { Broker, Recommendation, QuoteData, ExtractionResult, SpotRateSearchResult, MarketBaseline, DeterministicPricing } from "@/lib/types";
import { getRegionalLeaders, isSeaFeasible } from "./regional-data";
import { round2, calculatePricing } from "./pricing";

/* ─── Clients ─── */

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY! });

/* ─── Reliability Utilities ─── */

async function withTimeout<T>(fn: () => Promise<T>, ms = 30_000): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Request timed out after 30 seconds.")), ms),
    ),
  ]);
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1000));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

/* ─── CO2 Savings Calculation ─── */

function computeCO2SavedPct(
  originCoords: [number, number],
  destinationCoords: [number, number],
): number {
  const R = 6371;
  const [lat1, lon1] = originCoords;
  const [lat2, lon2] = destinationCoords;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Ground freight saves 60-70% CO2 vs air; sea saves slightly more
  if (distKm < 500) return 60;
  if (distKm < 3000) return 65;
  return 70;
}

/* ─── Step A: Extract Shipment Details ─── */

export async function extractShipmentDetails(
  query: string,
  image?: string,
): Promise<ExtractionResult> {
  const model = image ? "gpt-4o" : "gpt-4o-mini";

  const systemContent = `You are a Senior Logistics Analyst with deep knowledge of cargo specifications. Extract shipment details from natural language queries and assess geographic feasibility.

Return a JSON object with these exact fields:
- origin: string (city, country format)
- destination: string (city, country format)
- cargo_type: string (descriptive, e.g. "Electronics (Phones)", "Household Appliances", "Vehicles")
- item_name: string (the specific item being shipped, e.g. "iPhones", "Refrigerators", "Sedans")
- quantity: number (number of items/units, estimate 1 if not specified)
- weight_kg: number (estimate using Real-World Category Standards below if not specified)
- volume_cbm: number (estimate using Real-World Category Standards below if not specified)
- hazard_flag: boolean (see Battery & Hazard Enforcement below)
- hazard_reason: string (explanation if hazard_flag is true, empty string if false)
- high_value: boolean (true for items like smartphones, tablets, jewelry, luxury goods, high-end electronics)
- van_feasible: boolean (see Road Network Connectivity Check below)
- sea_feasible: boolean (see Port Access Check below)
- origin_coords: [lat, lng] (approximate geographic coordinates of the origin city)
- destination_coords: [lat, lng] (approximate geographic coordinates of the destination city)
- estimated_duty_pct: number (estimated import duty percentage based on cargo type and destination country; 0 if origin and destination are in the same country)

═══ REAL-WORLD CATEGORY STANDARDS ═══
Use these defaults when specific data is missing:

Personal Electronics (Phones, Tablets):
  ~0.5 kg per unit, ~0.003 CBM per unit. Packaging: Small Box.

IT Hardware (Laptops):
  ~3 kg per unit, ~0.01 CBM per unit.

IT Hardware (Desktop Computers):
  ~10 kg per unit, ~0.05 CBM per unit.

Household Appliances (Fridges, Washers):
  ~60-120 kg per unit, ~1.0-1.5 CBM per unit.

Vehicles (Cars, Sedans):
  ~1,500-2,500 kg per unit, ~12-15 CBM per unit.

Wine/Spirits (per bottle):
  ~1.5 kg per bottle, ~0.002 CBM per bottle.

General Rule of Thumb:
  If the user says "X boxes" without specifying the item, assume a standard box = 0.1 CBM and 15 kg per box.

Always multiply per-unit estimates by quantity. Never return 0 for weight or volume.

═══ PACKAGING INTELLIGENCE ═══
CRITICAL: Always estimate weight and volume for the SHIPPING-READY (packed/boxed) form, NOT the assembled/displayed form.

Common packaging scenarios:
- Furniture (tables, chairs, desks, shelving): Ships flat-pack/disassembled in rectangular boxes. Estimate the BOX dimensions, not assembled dimensions. A kitchen table that's 120×80×75cm assembled typically ships in a box ~140×85×20cm.
- Appliances (coffee machines, blenders, toasters): Ships in retail box with foam padding. Add ~20% to item dimensions for packaging.
- Electronics (TVs, monitors): Ships in retail box with styrofoam. Add ~25-30% to item dimensions.
- Clothing/textiles: Ships compressed in bags or boxes. Use compressed volume, not laid-out volume.
- Fragile items (ceramics, glassware): Ships with bubble wrap/padding. Add ~40-50% to item dimensions.

When an image shows an ASSEMBLED or UNBOXED item:
1. State in cargo_description: "Image shows [item] in assembled/unboxed form"
2. Estimate weight_kg and volume_cbm for the PACKED/BOXED version
3. Set size_estimate confidence to 50-65 (significant inference from assembled to packed)
4. Add to confidence_notes: "Dimensions estimated for shipping-ready (packed) form, not as displayed"

═══ BATTERY & HAZARD ENFORCEMENT ═══
MANDATORY: Any electronics containing batteries MUST trigger hazard_flag: true.
- Phones, Tablets, Laptops, Smartwatches → hazard_flag: true, hazard_reason: "Contains Lithium-ion batteries — IATA DG Class 9."
- Electric/Hybrid Vehicles → hazard_flag: true, hazard_reason: "Contains Lithium-ion batteries — IATA DG Class 9."
- Also flag: liquids, chemicals, flammable materials, explosives, other DG goods.

═══ EXPANDED HAZMAT DETECTION ═══
Beyond lithium batteries, flag these commonly misclassified items:

AEROSOLS (IATA DG Class 2.1/2.2):
- Perfumes, colognes, body sprays → hazard_flag: true, hazard_reason: "Aerosol/pressurized product — IATA DG Class 2.1/2.2."
- Spray paints, deodorants, hairspray → hazard_flag: true
- Compressed gas canisters → hazard_flag: true

FLAMMABLE LIQUIDS (IATA DG Class 3):
- Nail polish, nail polish remover → hazard_flag: true, hazard_reason: "Flammable liquid — IATA DG Class 3."
- Paint, paint thinner, solvents → hazard_flag: true
- Alcohol-based sanitizers (>24% alcohol) → hazard_flag: true
- Essential oils in bulk → hazard_flag: true

OTHER COMMON HAZMAT:
- Dry ice (CO2 solid) → hazard_flag: true, hazard_reason: "Dry ice — IATA DG Class 9."
- Magnetized materials → hazard_flag: true, hazard_reason: "Magnetized material — IATA DG Class 9."
- Vehicle parts with fuel residue → hazard_flag: true, hazard_reason: "Fuel residue — IATA DG Class 3."
- Power tools with fuel engines → hazard_flag: true, hazard_reason: "Fuel-powered equipment — IATA DG Class 3."
- Fireworks, ammunition → hazard_flag: true, hazard_reason: "Explosive/pyrotechnic — IATA DG Class 1. May be prohibited on some routes."

═══ HIGH-VALUE ITEM DETECTION ═══
Set high_value: true for:
- Smartphones (iPhones, Samsung Galaxy, etc.), Tablets, Smartwatches
- Jewelry, precious metals, gemstones
- Luxury goods (designer items, high-end fashion)
- Medical devices, pharmaceuticals
- Art, antiques

═══ ROAD NETWORK CONNECTIVITY CHECK ═══
Strict Rule: If the route crosses an ocean, set van_feasible: false. No exceptions.

van_feasible = true ONLY for:
  - Routes within the same continent connected by highway corridors and road networks
  - Routes within the Eurasian landmass (e.g. China→Europe, Germany→Russia, India→Bangladesh, Korea→Europe via road networks)
  - Russia → Middle East / Central Asia / Caucasus (e.g. Moscow→Tehran, Russia→Turkey, Russia→Georgia)
  - Middle East → Europe or Central Asia when connected by road (e.g. Iran→Turkey→Europe)
  - Intra-continental routes in the Americas (e.g. USA domestic, USA→Canada, USA→Mexico)
  - Any route where both origin and destination are on the same connected landmass with no ocean crossing

van_feasible = false for:
  - ANY route crossing an ocean (USA→Europe, Asia→Americas, Australia→anywhere, Japan→mainland, UK→continental Europe)
  - Island nations to/from anywhere
  - When in doubt about ocean crossings, set false. But if both countries share a landmass, set true.

NOTE: Cross-border ground routes face customs checkpoints, weather disruptions, and variable border processing times. These are accounted for in transit time estimates.

═══ PORT ACCESS CHECK (SEA FREIGHT) ═══
sea_feasible = true if BOTH origin and destination have port access — either directly (coastal country) or via a known port corridor.

Landlocked countries WITH port corridors (sea_feasible = true):
  - Armenia → via Poti/Batumi, Georgia
  - Azerbaijan → via Baku (Caspian) or Poti
  - Austria → via Hamburg/Rotterdam
  - Switzerland → via Rotterdam/Genoa
  - Czech Republic, Hungary, Slovakia → via Hamburg/Gdansk
  - Belarus → via Gdansk/Klaipeda
  - Luxembourg → via Rotterdam/Antwerp
  - Serbia → via Bar or Thessaloniki
  - Moldova → via Odessa/Constanta
  - Kazakhstan → via Aktau or Russian ports
  - Uzbekistan → via Bandar Abbas, Iran
  - Mongolia → via Tianjin, China
  - Paraguay → via Buenos Aires/Santos
  - Bolivia → via Arica/Ilo

Truly landlocked (no corridor, sea_feasible = false):
  - Nepal, Bhutan, Laos, Kyrgyzstan, Tajikistan, Turkmenistan, Ethiopia, Chad, Niger, Mali, Burkina Faso, Central African Republic, Rwanda, Burundi, Uganda, South Sudan, Malawi, Zambia, Zimbabwe, Botswana, Lesotho, Eswatini, North Macedonia, Liechtenstein, Andorra, Kosovo

sea_feasible = false if EITHER side is truly landlocked with no port corridor.` + (image ? `

═══ VISUAL CARGO INSPECTION (ENHANCED) ═══
You are also a Visual Logistics Inspector. Analyze the provided image:

1. CARGO IDENTIFICATION: Identify cargo type, packaging, visible labels/markings.
2. HAZARD DETECTION: Detect hazard symbols, battery indicators, fragile stickers, DG markings.
3. QUANTITY ESTIMATION: Count visible items/units. If stacked or partially hidden, estimate range.
4. REFERENCE OBJECT SIZE ESTIMATION: Look for objects that provide scale:
   - Human hands (~19cm), arms, full body (~170cm)
   - Standard pallets (120x80cm EUR, 120x100cm US)
   - Rulers, tape measures, or measurement markings
   - Common objects: doors (~200cm), forklifts (~240cm length), shipping containers
   - Floor tiles (~30-60cm), A4 paper (21x29.7cm)
   Use any visible reference to estimate cargo dimensions. If no reference is found, state that.
5. Override or refine text description if image contradicts it.

If image shows hazard markings, set hazard_flag: true and prefix hazard_reason with "Visual inspection: ".
If no hazard markings visible, still apply the standard Battery & Hazard Enforcement rules from the text description.

ADDITIONAL JSON FIELD to include when an image is provided:
- image_analysis: object with:
  - cargo_description: string (what you see in the image, 1-2 sentences)
  - reference_objects: string[] (list of reference objects used for scale, empty array if none)
  - estimated_dimensions: string (dimension estimate for PACKED/BOXED form, or "No reference objects available" if none)
  - packaging_note: string (e.g., "Estimated as flat-pack box, not assembled dimensions" or "Retail packaging with foam" or "" if item is already boxed/packaged)
  - confidence: object with cargo_identification (0-100), quantity_estimate (0-100), hazard_detection (0-100), size_estimate (0-100)
  - confidence_notes: string (1 sentence explaining confidence level)

Confidence scoring guide:
- 90-100: Clear, well-lit image with visible labels/markings/reference objects
- 70-89: Good image, some inference required
- 50-69: Partial view, significant inference
- Below 50: Poor image quality, heavy guessing` : "");

  const userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] = image
    ? [
        { type: "text", text: query },
        { type: "image_url", image_url: { url: image, detail: "high" } },
      ]
    : [{ type: "text", text: query }];

  const completion = await withRetry(() => withTimeout(() => openai.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemContent },
      { role: "user", content: userContent },
    ],
  })));

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Failed to extract shipment details from your query.");
  }
  const extracted = JSON.parse(content) as ExtractionResult;

  // Validate extraction — reject nonsense queries
  const hasValidOrigin =
    typeof extracted.origin === "string" && extracted.origin.trim().length > 1;
  const hasValidDest =
    typeof extracted.destination === "string" &&
    extracted.destination.trim().length > 1;
  const hasValidItem =
    typeof extracted.item_name === "string" &&
    extracted.item_name.trim().length > 0;
  const hasValidWeight =
    typeof extracted.weight_kg === "number" && extracted.weight_kg > 0;
  const hasValidCoords =
    Array.isArray(extracted.origin_coords) &&
    extracted.origin_coords.length === 2 &&
    Number.isFinite(extracted.origin_coords[0]) &&
    Number.isFinite(extracted.origin_coords[1]) &&
    Array.isArray(extracted.destination_coords) &&
    extracted.destination_coords.length === 2 &&
    Number.isFinite(extracted.destination_coords[0]) &&
    Number.isFinite(extracted.destination_coords[1]) &&
    !(
      extracted.origin_coords[0] === 0 &&
      extracted.origin_coords[1] === 0 &&
      extracted.destination_coords[0] === 0 &&
      extracted.destination_coords[1] === 0
    );

  if (
    !hasValidOrigin ||
    !hasValidDest ||
    !hasValidItem ||
    !hasValidWeight ||
    !hasValidCoords
  ) {
    throw new Error(
      "We couldn't understand that query. Please describe a real shipment — e.g. \"Ship 10 laptops from Shanghai to Berlin\".",
    );
  }

  if (image) {
    extracted.image_analysis_used = true;
  }

  return extracted;
}

/* ─── Step B-1: Search for Brokers via Tavily ─── */

export async function searchBrokers(
  origin: string,
  destination: string,
  cargoType: string,
): Promise<string> {
  const searchQuery = `Who are the top 3 most trusted logistics companies specializing in shipping ${cargoType} from ${origin} to ${destination} 2026?`;

  const response = await withRetry(() => withTimeout(() => tvly.search(searchQuery, {
    searchDepth: "advanced",
    maxResults: 5,
    topic: "general",
    includeAnswer: true,
  })));

  let combined = "";
  if (response.answer) {
    combined += `Summary: ${response.answer}\n\n`;
  }
  if (response.results && response.results.length > 0) {
    combined += response.results
      .map(
        (r: { title: string; content: string; url: string }) =>
          `Source: ${r.title}\nContent: ${r.content}\nURL: ${r.url}`,
      )
      .join("\n\n");
  }
  return combined;
}

/* ─── Step B-2: Search for Spot Rates via Tavily ─── */

function buildSpotRateQuery(extraction: ExtractionResult): string {
  const { origin, destination, item_name, weight_kg } = extraction;
  const lower = item_name.toLowerCase();

  const isVehicle =
    lower.includes("car") ||
    lower.includes("sedan") ||
    lower.includes("suv") ||
    lower.includes("truck") ||
    lower.includes("vehicle");
  const isParcel = weight_kg <= 20;

  if (isVehicle) {
    return `RORO car shipping cost ${origin} to ${destination} or Poti Georgia March 2026`;
  }
  if (isParcel) {
    return `DHL FedEx express shipping rates per kg ${origin} to ${destination} March 2026`;
  }
  return `Current air freight spot rates per kg ${origin} to ${destination} March 2026`;
}

export async function searchSpotRates(
  extraction: ExtractionResult,
): Promise<SpotRateSearchResult> {
  const query = buildSpotRateQuery(extraction);

  const response = await withRetry(() => withTimeout(() => tvly.search(query, {
    searchDepth: "advanced",
    maxResults: 5,
    topic: "general",
    includeAnswer: true,
  })));

  let snippets = "";
  if (response.answer) {
    snippets += `Summary: ${response.answer}\n\n`;
  }

  let bestUrl = "";
  let bestName = "";

  if (response.results && response.results.length > 0) {
    snippets += response.results
      .map(
        (r: { title: string; content: string; url: string }) =>
          `Source: ${r.title}\nContent: ${r.content}\nURL: ${r.url}`,
      )
      .join("\n\n");

    bestUrl = response.results[0].url;
    bestName = response.results[0].title;
  }

  return { snippets, best_source_url: bestUrl, best_source_name: bestName };
}

/* ─── Step C-1: Extract Broker Contacts with Regional Intelligence ─── */

export async function extractBrokerContacts(
  searchResults: string,
  origin: string,
  destination: string,
  cargoType: string,
  isParcel: boolean,
): Promise<Broker[]> {
  const destLeaders = getRegionalLeaders(destination, isParcel);
  const originLeaders = getRegionalLeaders(origin, isParcel);

  const allLeaders = [...destLeaders];
  for (const name of originLeaders) {
    if (!allLeaders.some((n) => n.toLowerCase() === name.toLowerCase())) {
      allLeaders.push(name);
    }
  }

  const categoryHint = isParcel
    ? "Express Couriers & Parcel Delivery Services (door-to-door, tracked, fast)"
    : "Heavy Freight Carriers & Freight Forwarders (FCL, LCL, RORO, industrial logistics)";

  const regionalDirective = allLeaders.length > 0
    ? `
═══ REGIONAL MARKET LEADERS (HIGHEST PRIORITY) ═══
For this route, these are the verified market leaders. You MUST prioritize them:
${allLeaders.map((n, i) => `${i + 1}. ${n}`).join("\n")}

RULE: Select at least 2 of the above companies. Only use a company NOT on this list if it was explicitly mentioned in the search results as a major player for this specific route.`
    : `
═══ GLOBAL FALLBACK ═══
No specific regional leaders found. Use these global freight forwarders:
- DHL Express / DHL Global Forwarding
- FedEx / FedEx Freight
- Kuehne+Nagel`;

  const completion = await withRetry(() => withTimeout(() => openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are an elite logistics broker matchmaker. Your job is to return the 3 BEST logistics companies for a specific route and cargo type.

Category: ${categoryHint}

Return a JSON object with a "brokers" array containing exactly 3 objects, each with:
- name: string (the COMPANY name — NOT a person's name)
- email: string (the company's general or sales inquiry email, e.g. "info@onex.am", "sales@fedex.com")
- phone: string (the company's office phone number with correct country code for their ${destination} office)
- is_market_leader: boolean (true if the company is a recognized industry leader or appears in the Regional Market Leaders list below)

${regionalDirective}

═══ CONTACT DETAILS RULES ═══
- Use official company domains for email (e.g. info@onex.am, support@globbing.com, info@dhl.com)
- Phone numbers must include correct country code for the ${destination} region
- Do NOT return individual people's names or personal contact info
- Do NOT invent fake company names — only return real, established logistics companies`,
      },
      {
        role: "user",
        content: `Route: ${origin} → ${destination}
Cargo: ${cargoType}
Shipping category: ${isParcel ? "Express Parcel (≤20kg)" : "Industrial Freight (>20kg)"}

Search results:\n\n${searchResults}`,
      },
    ],
  })));

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Failed to extract broker information.");
  }
  const parsed = JSON.parse(content);

  const leaderSet = new Set(allLeaders.map((n) => n.toLowerCase()));
  const brokers = (parsed.brokers as Broker[]).map((b) => ({
    ...b,
    is_market_leader:
      b.is_market_leader ||
      leaderSet.has(b.name.toLowerCase()) ||
      allLeaders.some((leader) => b.name.toLowerCase().includes(leader.toLowerCase())),
  }));

  return brokers;
}

/* ─── Step C-2: Extract Market Baseline from Spot Rate Snippets ─── */

export async function extractMarketBaseline(
  spotData: SpotRateSearchResult,
  extraction: ExtractionResult,
): Promise<MarketBaseline> {
  const completion = await withRetry(() => withTimeout(() => openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are a freight rate analyst. Your job is to find the "Market Baseline" — the current per-kg shipping rate — from web search snippets.

Return a JSON object with:
- air_rate_per_kg: number (the best air freight rate per kg in USD you can extract)
- van_rate_per_kg: number (the best ground/road freight rate per kg in USD you can extract)
- sea_rate_per_kg: number (the best ocean/sea freight rate per kg in USD you can extract)

═══ INSTRUCTIONS ═══
1. Look for specific dollar amounts ($) or rates per kg mentioned in the snippets.
2. Prioritize rates from 2025-2026 data. Prefer rates that mention the specific route (${extraction.origin} → ${extraction.destination}).
3. If multiple rates are found, use the median/average.
4. Convert any per-lb rates to per-kg (multiply by 2.205).
5. Convert any total shipment costs to per-kg by dividing by a reasonable weight estimate.

═══ FALLBACK DEFAULTS ═══
If NO specific rate can be confidently extracted from the snippets:
- air_rate_per_kg: 6.50 (global average air freight benchmark)
- van_rate_per_kg: 2.50 (ground/road freight benchmark)
- sea_rate_per_kg: 0.50 (global average ocean freight benchmark)

IMPORTANT: Only use the fallback if you truly cannot find any rate data. Even approximate rates from the snippets are better than the fallback.`,
      },
      {
        role: "user",
        content: `Route: ${extraction.origin} → ${extraction.destination}
Cargo: ${extraction.cargo_type} (${extraction.item_name})
Weight: ${extraction.weight_kg} kg

Search snippets:\n\n${spotData.snippets}`,
      },
    ],
  })));

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    return {
      air_rate_per_kg: 6.5,
      van_rate_per_kg: 2.5,
      sea_rate_per_kg: 0.5,
      source_url: spotData.best_source_url,
      source_name: spotData.best_source_name,
    };
  }

  const parsed = JSON.parse(content);
  return {
    air_rate_per_kg: parsed.air_rate_per_kg ?? 6.5,
    van_rate_per_kg: parsed.van_rate_per_kg ?? 2.5,
    sea_rate_per_kg: parsed.sea_rate_per_kg ?? 0.5,
    source_url: spotData.best_source_url,
    source_name: spotData.best_source_name,
  };
}

/* ─── Step D-2: Consultant Recommendation Engine ─── */

async function generateRecommendation(
  extraction: ExtractionResult,
  pricing: DeterministicPricing,
  co2SavedPct: number,
  seaFeasible: boolean,
): Promise<Recommendation> {
  const { van_feasible, hazard_flag, hazard_reason, high_value, item_name } = extraction;
  const { pricing_lane, air_price, van_price, air_days_min, air_days_max, van_days_min, van_days_max, sea_price, sea_days_min, sea_days_max } = pricing;
  const vanAvailable = van_feasible && van_price > 0;
  const seaAvailable = seaFeasible && sea_price > 0;

  const prices = [air_price];
  if (vanAvailable) prices.push(van_price);
  if (seaAvailable) prices.push(sea_price);
  const cheapest = Math.min(...prices);
  const mostExpensive = Math.max(...prices);
  const savings = round2(mostExpensive - cheapest);
  const savingsPct = mostExpensive > 0
    ? Math.round((savings / mostExpensive) * 100)
    : 0;

  const modeCount = 1 + (vanAvailable ? 1 : 0) + (seaAvailable ? 1 : 0);
  const validModes = `"air"${vanAvailable ? ', "van"' : ""}${seaAvailable ? ', "sea"' : ""}`;

  const completion = await withRetry(() => withTimeout(() => openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are a senior logistics consultant writing a transparent, comparative recommendation. Return JSON: { "mode": ${validModes}, "reason": string }.

The "reason" must be 2-3 sentences comparing ALL available modes, like a consultant briefing a client.

═══ SHIPMENT CONTEXT ═══
- Item: ${item_name}
- Pricing lane: ${pricing_lane}
- Air price: $${air_price} (${air_days_min}–${air_days_max} days) — ALWAYS AVAILABLE
- Ground price: $${van_price} (${van_days_min}–${van_days_max} days) ${vanAvailable ? "— AVAILABLE" : "— NOT AVAILABLE"}
- Sea price: $${sea_price} (${sea_days_min}–${sea_days_max} days) ${seaAvailable ? "— AVAILABLE" : "— NOT AVAILABLE"}
- Max savings: $${savings} (${savingsPct}%)
- Hazardous: ${hazard_flag}${hazard_reason ? ` (${hazard_reason})` : ""}
- High-value: ${high_value}

═══ CONSULTANT COMPARISON RULES ═══
When referring to ground/van mode, always call it "Ground Freight" (not "Van Freight").
Ground Freight's key advantage is direct door-to-door service without terminal transfer delays.

${modeCount >= 3 ? `THREE MODES AVAILABLE (Air + Ground + Sea):
For heavy, non-urgent bulk cargo (freight lane):
  → Recommend "sea". Sea is the cheapest option. Mention ground as a middle-ground with door-to-door convenience and air for urgent needs.
For medium-priority freight:
  → Recommend "van". Ground Freight balances cost and speed with direct door-to-door service without terminal transfer delays. Mention sea for max savings and air for urgency.
For high-value or urgent parcels:
  → Recommend "air". Air provides speed and security. Mention ground and sea as cost-saving alternatives.` : ""}

${modeCount === 2 && vanAvailable ? `TWO MODES (Air + Ground):
For high-value parcels: recommend "air".
For non-urgent bulk freight where ground is cheaper: recommend "van" — highlight direct door-to-door service without terminal transfer delays.
For parcels where ground is slower: recommend "air".` : ""}

${modeCount === 2 && seaAvailable && !vanAvailable ? `TWO MODES (Air + Sea):
For heavy, non-urgent cargo: recommend "sea" — cheapest option with longest transit.
For high-value or urgent items: recommend "air" — fast and secure.` : ""}

${modeCount === 1 ? `ONLY AIR AVAILABLE:
  → Recommend "air". Write: "Air Freight is your only viable mode for this route. We've optimized your quote at $${air_price} for the best available rates."` : ""}

${hazard_flag ? `ALWAYS include at the end: "Certified DG handling is included for: ${hazard_reason}."` : ""}
${high_value ? 'ALWAYS include: "A security surcharge has been applied to protect this high-value shipment."' : ""}`,
      },
      {
        role: "user",
        content: "Generate the consultant recommendation.",
      },
    ],
  })));

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    return {
      mode: "air",
      savings: 0,
      savings_pct: 0,
      reason: "Air freight recommended as the default shipping mode.",
    };
  }

  const rec = JSON.parse(content);
  let mode: "air" | "van" | "sea" = "air";
  if (rec.mode === "van" && vanAvailable) mode = "van";
  if (rec.mode === "sea" && seaAvailable) mode = "sea";

  return {
    mode,
    savings,
    savings_pct: savingsPct,
    reason: rec.reason,
  };
}

/* ─── Assemble Full Quote ─── */

export async function generateFullQuote(
  extraction: ExtractionResult,
  brokers: Broker[],
  market: MarketBaseline,
): Promise<QuoteData> {
  // Determine sea feasibility from AI extraction + deterministic check
  const seaFeasibleFromExtraction = extraction.sea_feasible ?? isSeaFeasible(extraction.origin, extraction.destination);

  const pricing = calculatePricing(
    extraction.weight_kg,
    extraction.volume_cbm,
    extraction.van_feasible,
    seaFeasibleFromExtraction,
    extraction.hazard_flag,
    extraction.high_value,
    market,
    extraction.origin,
    extraction.destination,
  );

  const vanFeasible = extraction.van_feasible && pricing.van_price > 0;
  const seaFeasible = seaFeasibleFromExtraction && pricing.sea_price > 0;

  // CO2 savings: ground saves ~60-70% vs air, sea saves ~70-85% vs air
  const hasAltMode = vanFeasible || seaFeasible;
  const co2SavedPct = hasAltMode ? computeCO2SavedPct(extraction.origin_coords, extraction.destination_coords) : 0;

  const recommendation = await generateRecommendation(extraction, pricing, co2SavedPct, seaFeasible);

  const quoteValidUntil = new Date(Date.now() + 14 * 86400000).toISOString();
  const marketDataDate = new Date().toISOString().slice(0, 10);

  const quoteData: QuoteData = {
    origin: extraction.origin,
    destination: extraction.destination,
    cargo_type: extraction.cargo_type,
    item_name: extraction.item_name,
    quantity: extraction.quantity,
    weight_kg: extraction.weight_kg,
    volume_cbm: extraction.volume_cbm,
    chargeable_weight_kg: pricing.chargeable_weight_kg,
    volumetric_billing: pricing.volumetric_billing,
    hazard_flag: extraction.hazard_flag,
    hazard_reason: extraction.hazard_reason,
    high_value: extraction.high_value,
    van_feasible: vanFeasible,
    sea_feasible: seaFeasible,
    pricing_lane: pricing.pricing_lane,
    origin_coords: extraction.origin_coords,
    destination_coords: extraction.destination_coords,
    air_price: pricing.air_price,
    air_days_min: pricing.air_days_min,
    air_days_max: pricing.air_days_max,
    air_breakdown: pricing.air_breakdown,
    van_price: pricing.van_price,
    van_days_min: pricing.van_days_min,
    van_days_max: pricing.van_days_max,
    van_breakdown: pricing.van_breakdown,
    sea_price: pricing.sea_price,
    sea_days_min: pricing.sea_days_min,
    sea_days_max: pricing.sea_days_max,
    sea_breakdown: pricing.sea_breakdown,
    co2_saved_pct: co2SavedPct,
    recommendation,
    market_source_url: market.source_url,
    market_source_name: market.source_name,
    brokers,
    quote_valid_until: quoteValidUntil,
    estimated_duty_pct: extraction.estimated_duty_pct ?? 0,
    market_data_date: marketDataDate,
  };

  return quoteData;
}

