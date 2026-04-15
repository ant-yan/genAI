export interface Broker {
  name: string;
  email: string;
  phone: string;
  is_market_leader: boolean;
}

export interface CostBreakdown {
  base: number;
  fuel_pct: number;
  customs_pct: number;
  insurance_pct: number;
  hazmat_flat: number;
  security_flat: number;
  tolls_borders_pct?: number;
}

export interface Recommendation {
  mode: "air" | "van" | "sea";
  savings: number;
  savings_pct: number;
  reason: string;
}

export interface ImageAnalysis {
  cargo_description: string;
  reference_objects: string[];
  estimated_dimensions: string;
  packaging_note: string;
  confidence: {
    cargo_identification: number;
    quantity_estimate: number;
    hazard_detection: number;
    size_estimate: number;
  };
  confidence_notes: string;
}

export interface QuoteData {
  origin: string;
  destination: string;
  cargo_type: string;
  item_name: string;
  quantity: number;
  weight_kg: number;
  volume_cbm: number;
  chargeable_weight_kg: number;
  volumetric_billing: boolean;
  hazard_flag: boolean;
  hazard_reason: string;
  high_value: boolean;
  van_feasible: boolean;
  pricing_lane: "parcel" | "freight";
  air_price: number;
  air_days_min: number;
  air_days_max: number;
  air_breakdown: CostBreakdown;
  van_price: number;
  van_days_min: number;
  van_days_max: number;
  van_breakdown: CostBreakdown;
  sea_feasible: boolean;
  sea_price: number;
  sea_days_min: number;
  sea_days_max: number;
  sea_breakdown: CostBreakdown;
  co2_saved_pct: number;
  recommendation: Recommendation;
  market_source_url: string;
  market_source_name: string;
  brokers: Broker[];
  origin_coords: [number, number];
  destination_coords: [number, number];
  cargo_image_thumbnail?: string;
  image_analysis?: ImageAnalysis;
  quote_valid_until: string;
  estimated_duty_pct: number;
  market_data_date: string;
}

/* ─── Internal API types (used by quote pipeline modules) ─── */

export interface RegionalLeaders {
  express: string[];
  freight: string[];
}

export interface ExtractionResult {
  origin: string;
  destination: string;
  cargo_type: string;
  item_name: string;
  quantity: number;
  weight_kg: number;
  volume_cbm: number;
  hazard_flag: boolean;
  hazard_reason: string;
  high_value: boolean;
  van_feasible: boolean;
  sea_feasible: boolean;
  origin_coords: [number, number];
  destination_coords: [number, number];
  image_analysis_used?: boolean;
  image_analysis?: ImageAnalysis;
  estimated_duty_pct?: number;
}

export interface SpotRateSearchResult {
  snippets: string;
  best_source_url: string;
  best_source_name: string;
}

export interface MarketBaseline {
  air_rate_per_kg: number;
  van_rate_per_kg: number;
  sea_rate_per_kg: number;
  source_url: string;
  source_name: string;
}

export interface RouteProfile {
  category: "regional" | "continental" | "transcontinental";
  vanDaysMin: number;
  vanDaysMax: number;
  seaDaysMin: number;
  seaDaysMax: number;
}

export interface DeterministicPricing {
  pricing_lane: "parcel" | "freight";
  chargeable_weight_kg: number;
  volumetric_billing: boolean;
  air_price: number;
  air_days_min: number;
  air_days_max: number;
  air_breakdown: CostBreakdown;
  van_price: number;
  van_days_min: number;
  van_days_max: number;
  van_breakdown: CostBreakdown;
  sea_price: number;
  sea_days_min: number;
  sea_days_max: number;
  sea_breakdown: CostBreakdown;
}

export interface QuoteSummary {
  id: string;
  query: string;
  origin: string;
  destination: string;
  item_name: string;
  air_price: number;
  van_price: number;
  sea_price: number;
  created_at: string;
}
