import { NextRequest } from "next/server";
import { saveQuote } from "@/lib/db";
import { looksLikeShipmentQuery, isValidBase64Image } from "@/lib/validation";
import {
  extractShipmentDetails,
  searchBrokers,
  searchSpotRates,
  extractBrokerContacts,
  extractMarketBaseline,
  generateFullQuote,
} from "./_lib/ai-services";

/* ─── Environment Validation ─── */

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is not set.");
}
if (!process.env.TAVILY_API_KEY) {
  throw new Error("TAVILY_API_KEY environment variable is not set.");
}

/* ─── POST Handler ─── */

export async function POST(request: NextRequest) {
  try {
    const { query, image, thumbnail } = await request.json();

    if (!query || typeof query !== "string" || !query.trim()) {
      return Response.json(
        { error: "A shipment description is required." },
        { status: 400 },
      );
    }

    if (query.length > 2000) {
      return Response.json(
        { error: "Query too long (max 2000 characters)." },
        { status: 400 },
      );
    }

    // Validate image if provided
    if (image && !isValidBase64Image(image)) {
      return Response.json(
        { error: "Invalid image format. Please upload a JPEG, PNG, or WebP image under 1MB." },
        { status: 400 },
      );
    }

    // Only run text heuristic for text-only requests
    if (!image && !looksLikeShipmentQuery(query)) {
      return Response.json(
        { error: "That doesn't look like a shipment query. Try: \"Ship 10 laptops from Shanghai to Berlin\"." },
        { status: 400 },
      );
    }

    // Step A: Extract shipment details (with optional image for vision)
    const extraction = await extractShipmentDetails(query, image);
    const isParcel = extraction.weight_kg <= 20;

    // Steps B-1 & B-2: Search for brokers AND spot rates in parallel
    const [brokerSearchResults, spotRateData] = await Promise.all([
      searchBrokers(extraction.origin, extraction.destination, extraction.cargo_type),
      searchSpotRates(extraction),
    ]);

    // Steps C-1 & C-2: Extract brokers AND market baseline in parallel
    const [brokers, market] = await Promise.all([
      extractBrokerContacts(
        brokerSearchResults,
        extraction.origin,
        extraction.destination,
        extraction.cargo_type,
        isParcel,
      ),
      extractMarketBaseline(spotRateData, extraction),
    ]);

    // Step D: Calculate pricing using market data
    const quoteData = await generateFullQuote(extraction, brokers, market);

    // Attach cargo image data if provided
    if (thumbnail && isValidBase64Image(thumbnail)) {
      quoteData.cargo_image_thumbnail = thumbnail;
    }
    if (extraction.image_analysis) {
      quoteData.image_analysis = extraction.image_analysis;
    }

    // Persist to SQLite
    const id = await saveQuote(query, quoteData);

    return Response.json({ id, ...quoteData });
  } catch (error) {
    console.error("Quote API error:", error);
    const message =
      error instanceof Error ? error.message : "An unexpected error occurred.";
    return Response.json({ error: message }, { status: 500 });
  }
}
