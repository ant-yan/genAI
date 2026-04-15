# Logistify

**AI-Powered Freight Routing & Quote Platform**

> Describe your shipment in plain English, get instant air, ground, and sea quotes powered by AI.

---

## What Is Logistify?

Logistify is a web application that makes freight shipping quotes instant and transparent. Instead of calling multiple brokers and waiting days for pricing, a user simply types what they want to ship and where — for example, *"10 laptops from Shanghai to Berlin"* — and the platform:

- Uses AI to understand the shipment details
- Searches real-time market rates across shipping modes
- Returns a full cost comparison for **Air**, **Ground (Van)**, and **Sea** freight
- Recommends the best option based on cost, transit time, and environmental impact
- Matches the user with real regional broker specialists

Optionally, users can upload a **photo of the cargo** — the AI will visually inspect it to detect cargo type, hazardous materials, quantity, and packaging.

---

## The Problem It Solves

Getting freight quotes is traditionally slow and opaque:
- Requires calling multiple brokers, filling out forms, and waiting days for responses
- Prices across shipping modes are hard to compare side by side
- Small businesses and individuals have no easy access to logistics market intelligence

Logistify makes it **instant, transparent, and accessible** to anyone.

---

## Key Features

- **Natural language input** — describe the shipment in plain text, no forms to fill
- **Image upload with AI vision** — GPT-4o analyzes cargo photos to detect type, hazards, and quantity
- **3-mode price comparison** — Air, Ground (Van), and Sea with full cost breakdowns
- **AI recommendation** — selects the best mode with a clear reason (cost savings, speed, CO₂ impact)
- **Real broker contacts** — 3 matched regional logistics specialists with email and phone per route
- **Interactive route map** — Leaflet.js map with a curved shipping path visualization
- **Delivery timeline** — 5-stage milestone breakdown (Pickup → Origin Customs → In Transit → Destination Customs → Delivery)
- **Quote history** — searchable, paginated archive of all past quotes
- **Export** — download as CSV, print as PDF, or copy a shareable link
- **Dark mode** — persistent theme preference
- **Rate limiting** — protects the API from abuse (5 requests/minute per IP)

---

## How It Works

When a user submits a quote, the backend runs a **7-step AI pipeline**:

1. **Input validation** — verifies query length and image format/size
2. **AI extraction** — GPT-4o-mini (text) or GPT-4o (text + image) extracts: origin, destination, cargo type, weight, volume, hazard flags, and which shipping modes are feasible
3. **Parallel web search** — Tavily API simultaneously searches for regional broker specialists and current spot market rates
4. **Parallel AI parsing** — GPT-4o-mini extracts 3 verified broker contacts and real-world price baselines from the search results
5. **Deterministic pricing** — calculates exact prices using weight, volume, seasonal multipliers, and surcharges (hazmat +$200, security fee, border tolls, 15% service margin)
6. **AI recommendation** — selects the best shipping mode with savings amount, percentage, and CO₂ impact
7. **Persistence** — saves the full quote (including compressed image thumbnail) to a SQLite database

Steps 3 and 4 run **in parallel** to minimize total response time.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router + API Routes) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Database | SQLite 3 (file-based, no server needed) |
| AI / LLM | OpenAI GPT-4o (vision) & GPT-4o-mini |
| Web Search | Tavily API (real-time broker & rate discovery) |
| Maps | Leaflet.js + react-leaflet |
| Testing | Vitest |

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Home: shipment input + image upload
│   ├── dashboard/[id]/           # Quote result page
│   │   ├── DashboardView.tsx     # Main layout with all sections
│   │   └── components/           # CargoProfile, PricingCard, BrokerList, RouteMap, etc.
│   ├── history/                  # Searchable quote archive
│   └── api/
│       ├── quote/route.ts        # POST: 7-step AI pipeline
│       ├── quote/[id]/route.ts   # GET / DELETE single quote
│       ├── quotes/route.ts       # GET: paginated list
│       └── quote/_lib/
│           ├── ai-services.ts    # OpenAI + Tavily integration
│           ├── pricing.ts        # Deterministic pricing calculations
│           └── regional-data.ts  # Broker DB, landlocked countries, port corridors
├── components/                   # Navbar, ThemeProvider, Toast
├── lib/                          # DB connection, types, validation
└── proxy.ts                      # Rate limiting (Next.js 16 proxy convention)
```

---

## How to Run

```bash
# Install dependencies
npm install

# Create a .env.local file with your API keys
OPENAI_API_KEY=sk-...
TAVILY_API_KEY=tvly-...

# Start the development server
npm run dev
# → http://localhost:3000

# Run tests
npm run test:run
```

The SQLite database is created automatically at `data/logistify.db` on first run.

---

## Example Use Case

> *"I want to ship 50 car parts from Yerevan, Armenia to Frankfurt, Germany. They weigh about 200kg."*

Logistify will:
- Detect that Armenia is **landlocked** → route sea freight via the Poti/Batumi port corridor (Georgia)
- Confirm **ground route feasibility** via Georgia and Turkey
- Return three options:
  - **Air** — ~$1,800 · 4–8 days
  - **Van (Ground)** — ~$420 · 14–22 days
  - **Sea** — ~$190 · 30–45 days
- Recommend **Sea** with: *"74% savings vs Air — suitable for non-urgent, heavy cargo"*
- List 3 matched brokers: Onex, Globbing, DHL Armenia

---

## Technical Highlights

- **AI + deterministic hybrid** — GPT-4o handles fuzzy natural language and image understanding; a separate deterministic pricing engine handles exact cost calculations, keeping pricing consistent and auditable.
- **Parallel async pipeline** — broker search and rate search run simultaneously via `Promise.all`, significantly reducing response time.
- **Edge case handling** — landlocked country detection (60+ countries), port corridor mapping, hazardous material classification (IATA DG classes), volumetric billing, and seasonal price multipliers (Chinese New Year, peak season).
- **Image pipeline** — client-side canvas compression produces two versions: an API-quality image (1024px) for GPT-4o and a storage thumbnail (256px) saved in SQLite.
- **Zero external database** — SQLite runs as a local file, making the project fully self-contained with no infrastructure setup.

---

## API Reference

### POST /api/quote
Generate a new shipping quote.

**Request:**
```json
{ "query": "Ship 10 laptops from Shanghai to Berlin" }
```

**Error Codes:** `400` invalid input | `429` rate limited | `500` server error

---

### GET /api/quote/:id
Retrieve a saved quote by UUID.

**Error Codes:** `400` invalid UUID | `404` not found | `500` server error

---

### DELETE /api/quote/:id
Delete a quote permanently.

---

### GET /api/quotes
List quotes with pagination. Query params: `limit` (max 100, default 20), `offset` (default 0).

---

## Database

SQLite at `data/logistify.db` (auto-created on first run).

```sql
CREATE TABLE quotes (
  id           TEXT PRIMARY KEY,
  query        TEXT NOT NULL,
  data         TEXT NOT NULL,      -- Full JSON QuoteData
  origin       TEXT NOT NULL,
  destination  TEXT NOT NULL,
  item_name    TEXT NOT NULL,
  air_price    REAL NOT NULL,
  van_price    REAL NOT NULL,
  sea_price    REAL NOT NULL,
  created_at   TEXT NOT NULL       -- ISO timestamp
);
```

---

## Known Limitations

- No user authentication — quotes are accessible by URL
- Rate limiting is in-memory (resets on server restart)
- Broker contacts are AI-extracted and may not always be verified
- Route coordinates are city-level approximations
- SQLite is not suited for horizontal scaling
