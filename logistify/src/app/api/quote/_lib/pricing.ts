import type { CostBreakdown, MarketBaseline, DeterministicPricing } from "@/lib/types";
import { getRouteProfile, getCorridorRates } from "./regional-data";

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeBreakdown(
  base: number,
  fuelPct: number,
  customsPct: number,
  insurancePct: number,
  hazmatFlat: number,
  securityFlat: number,
  tollsBordersPct = 0,
): CostBreakdown & { total: number } {
  const total = round2(
    base +
      base * (fuelPct / 100) +
      base * (customsPct / 100) +
      base * (insurancePct / 100) +
      base * (tollsBordersPct / 100) +
      hazmatFlat +
      securityFlat,
  );
  return {
    base: round2(base),
    fuel_pct: fuelPct,
    customs_pct: customsPct,
    insurance_pct: insurancePct,
    hazmat_flat: round2(hazmatFlat),
    security_flat: round2(securityFlat),
    ...(tollsBordersPct > 0 ? { tolls_borders_pct: tollsBordersPct } : {}),
    total,
  };
}

export function clampToCorridorRate(marketRate: number | null | undefined, corridorBaseline: number): number {
  if (!marketRate || marketRate === 0) return corridorBaseline;
  if (marketRate > corridorBaseline * 3) {
    console.warn(`Market rate $${marketRate}/kg exceeds 300% of corridor baseline $${corridorBaseline}/kg — falling back to corridor`);
    return corridorBaseline;
  }
  const lower = corridorBaseline * 0.7;
  const upper = corridorBaseline * 1.3;
  if (marketRate >= lower && marketRate <= upper) return marketRate;
  return marketRate < lower ? lower : upper;
}

const SERVICE_MARGIN = 0.15;

export interface SeasonalInfo {
  air: number;
  sea: number;
  ground: number;
  label: string | null;
}

export function getSeasonalMultiplier(origin: string): SeasonalInfo {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();

  const originLower = origin.toLowerCase();
  const fromChina = originLower.includes("china") || originLower.includes("cn") ||
    originLower.includes("shenzhen") || originLower.includes("shanghai") ||
    originLower.includes("guangzhou") || originLower.includes("beijing") ||
    originLower.includes("hong kong");

  // Chinese New Year: Jan 15 – Feb 28
  if (fromChina && ((month === 1 && day >= 15) || month === 2)) {
    return { air: 1.15, sea: 1.20, ground: 1.05, label: "Chinese New Year surge pricing is in effect (Jan\u2013Feb). Rates from China may be 15\u201320% higher." };
  }

  // Peak season: Aug 15 – Nov 30
  if ((month === 8 && day >= 15) || (month >= 9 && month <= 11)) {
    return { air: 1.10, sea: 1.15, ground: 1.05, label: "Peak season pricing is in effect (Aug\u2013Nov). Rates may be 10\u201320% higher than off-peak." };
  }

  return { air: 1.0, sea: 1.0, ground: 1.0, label: null };
}

export function calculatePricing(
  weightKg: number,
  volumeCbm: number,
  vanFeasible: boolean,
  seaFeasible: boolean,
  hazardFlag: boolean,
  highValue: boolean,
  market: MarketBaseline,
  origin: string,
  destination: string,
): DeterministicPricing {
  const isParcel = weightKg < 20 && volumeCbm < 0.1;
  const lane: "parcel" | "freight" = isParcel ? "parcel" : "freight";

  // Chargeable weight (freight only)
  let chargeableWeightKg = weightKg;
  let volumetricBilling = false;

  let airBillingKg = weightKg;
  let vanBillingKg = weightKg;
  let seaBillingKg = weightKg;

  if (!isParcel) {
    airBillingKg = Math.max(weightKg, volumeCbm * 167);
    vanBillingKg = Math.max(weightKg, volumeCbm * 250);
    seaBillingKg = Math.max(weightKg, volumeCbm * 1000);
    chargeableWeightKg = airBillingKg;
    volumetricBilling = chargeableWeightKg > weightKg;
  }

  const corridor = getCorridorRates(origin, destination);

  const hazmatFlat = hazardFlag ? (isParcel ? 0 : 200) : 0;

  const airMarketRate = round2(market.air_rate_per_kg * (1 + SERVICE_MARGIN));
  const vanMarketRate = round2(market.van_rate_per_kg * (1 + SERVICE_MARGIN));

  /* ─── AIR ─── */
  let airBase: number;
  let airFuelPct: number;
  let airCustomsPct: number;
  let airInsurancePct: number;
  let airDaysMin: number;
  let airDaysMax: number;

  if (isParcel) {
    const parcelRate = Math.max(10, Math.min(18, airMarketRate));
    airBase = round2(15 + weightKg * parcelRate);
    airFuelPct = 10;
    airCustomsPct = 8;
    airInsurancePct = 5;
    airDaysMin = 2;
    airDaysMax = 5;
  } else {
    const freightRate = clampToCorridorRate(airMarketRate, corridor.air);
    airBase = round2(Math.max(150, airBillingKg * freightRate));
    airFuelPct = 18;
    airCustomsPct = 22;
    airInsurancePct = 6;
    airDaysMin = 3;
    airDaysMax = 8;
  }

  const securityFlat = highValue ? round2(airBase * 0.05) : 0;

  // Apply seasonal multipliers
  const seasonal = getSeasonalMultiplier(origin);
  airBase = round2(airBase * seasonal.air);

  let airCalc = computeBreakdown(
    airBase,
    airFuelPct,
    airCustomsPct,
    airInsurancePct,
    hazmatFlat,
    securityFlat,
  );

  if (isParcel && weightKg <= 2) {
    const parcelCap = 80;
    if (airCalc.total > parcelCap) {
      const overhead = 1 + airFuelPct / 100 + airCustomsPct / 100 + airInsurancePct / 100;
      const maxBase = round2((parcelCap - hazmatFlat - securityFlat) / overhead);
      airCalc = computeBreakdown(maxBase, airFuelPct, airCustomsPct, airInsurancePct, hazmatFlat, securityFlat);
    }
  }

  /* ─── VAN (Ground Freight) ─── */
  const zeroBD: CostBreakdown = {
    base: 0, fuel_pct: 0, customs_pct: 0, insurance_pct: 0, hazmat_flat: 0, security_flat: 0,
  };

  let vanCalc = { ...zeroBD, total: 0 };
  let vanDaysMin = 0;
  let vanDaysMax = 0;

  const routeProfile = getRouteProfile(origin, destination);

  // Determine if this is an international route (for tolls & borders surcharge)
  const oCode = origin.toLowerCase();
  const dCode = destination.toLowerCase();
  const isInternational = oCode !== dCode; // simplified — AI sets van_feasible=false for ocean crossings

  if (vanFeasible) {
    vanDaysMin = routeProfile.vanDaysMin;
    vanDaysMax = routeProfile.vanDaysMax;

    const tollsBordersPct = isInternational ? 6 : 0;

    if (isParcel) {
      const parcelVanBase = round2((10 + (weightKg / 20) * 15) * seasonal.ground);
      vanCalc = computeBreakdown(parcelVanBase, 8, 8, 3, 0, 0, tollsBordersPct);
    } else {
      const freightVanRate = clampToCorridorRate(vanMarketRate, corridor.van);
      const vanBase = round2(Math.max(150, vanBillingKg * freightVanRate) * seasonal.ground);
      vanCalc = computeBreakdown(vanBase, 15, 20, 5, hazmatFlat, securityFlat, tollsBordersPct);
    }
  }

  /* ─── SEA ─── */
  const seaMarketRate = round2((market.sea_rate_per_kg ?? 0.5) * (1 + SERVICE_MARGIN));

  let seaCalc = { ...zeroBD, total: 0 };
  let seaDaysMin = 0;
  let seaDaysMax = 0;

  if (seaFeasible) {
    seaDaysMin = routeProfile.seaDaysMin;
    seaDaysMax = routeProfile.seaDaysMax;

    if (isParcel) {
      const parcelSeaBase = round2((25 + (weightKg / 20) * 12) * seasonal.sea);
      seaCalc = computeBreakdown(parcelSeaBase, 3, 10, 2, 0, 0);
    } else {
      const freightSeaRate = clampToCorridorRate(seaMarketRate, corridor.sea);
      const seaBase = round2(Math.max(200, seaBillingKg * freightSeaRate) * seasonal.sea);
      seaCalc = computeBreakdown(seaBase, 8, 18, 4, hazmatFlat, securityFlat);
    }
  }

  return {
    pricing_lane: lane,
    chargeable_weight_kg: round2(chargeableWeightKg),
    volumetric_billing: volumetricBilling,
    air_price: airCalc.total,
    air_days_min: airDaysMin,
    air_days_max: airDaysMax,
    air_breakdown: {
      base: airCalc.base, fuel_pct: airCalc.fuel_pct, customs_pct: airCalc.customs_pct,
      insurance_pct: airCalc.insurance_pct, hazmat_flat: airCalc.hazmat_flat, security_flat: airCalc.security_flat,
    },
    van_price: vanCalc.total,
    van_days_min: vanDaysMin,
    van_days_max: vanDaysMax,
    van_breakdown: {
      base: vanCalc.base, fuel_pct: vanCalc.fuel_pct, customs_pct: vanCalc.customs_pct,
      insurance_pct: vanCalc.insurance_pct, hazmat_flat: vanCalc.hazmat_flat, security_flat: vanCalc.security_flat,
      ...(vanCalc.tolls_borders_pct ? { tolls_borders_pct: vanCalc.tolls_borders_pct } : {}),
    },
    sea_price: seaCalc.total,
    sea_days_min: seaDaysMin,
    sea_days_max: seaDaysMax,
    sea_breakdown: {
      base: seaCalc.base, fuel_pct: seaCalc.fuel_pct, customs_pct: seaCalc.customs_pct,
      insurance_pct: seaCalc.insurance_pct, hazmat_flat: seaCalc.hazmat_flat, security_flat: seaCalc.security_flat,
    },
  };
}
