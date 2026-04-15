import { describe, it, expect } from "vitest";
import { round2, computeBreakdown, calculatePricing, clampToCorridorRate } from "@/app/api/quote/_lib/pricing";
import type { MarketBaseline } from "@/lib/types";

const defaultMarket: MarketBaseline = {
  air_rate_per_kg: 5.0,
  van_rate_per_kg: 2.5,
  sea_rate_per_kg: 0.5,
  source_url: "",
  source_name: "",
};

describe("round2", () => {
  it("rounds to 2 decimal places", () => {
    expect(round2(1.006)).toBe(1.01);
    expect(round2(1.004)).toBe(1);
    expect(round2(100)).toBe(100);
    expect(round2(3.14159)).toBe(3.14);
  });
});

describe("computeBreakdown", () => {
  it("computes total from base + percentage surcharges + flat fees", () => {
    const result = computeBreakdown(1000, 10, 20, 5, 200, 50);
    // 1000 + 100(fuel) + 200(customs) + 50(insurance) + 200(hazmat) + 50(security) = 1600
    expect(result.total).toBe(1600);
    expect(result.base).toBe(1000);
    expect(result.fuel_pct).toBe(10);
    expect(result.hazmat_flat).toBe(200);
    expect(result.security_flat).toBe(50);
  });

  it("handles zero surcharges", () => {
    const result = computeBreakdown(500, 0, 0, 0, 0, 0);
    expect(result.total).toBe(500);
  });
});

describe("calculatePricing", () => {
  it("assigns parcel lane for items < 20kg and < 0.1 CBM", () => {
    const result = calculatePricing(10, 0, false, false, false, false, defaultMarket, "Shanghai", "Berlin");
    expect(result.pricing_lane).toBe("parcel");
  });

  it("assigns freight lane for items > 20kg", () => {
    const result = calculatePricing(500, 0, false, false, false, false, defaultMarket, "Shanghai", "Berlin");
    expect(result.pricing_lane).toBe("freight");
  });

  it("applies hazmat surcharge for freight", () => {
    const noHazmat = calculatePricing(500, 0, false, false, false, false, defaultMarket, "Shanghai", "Berlin");
    const withHazmat = calculatePricing(500, 0, false, false, true, false, defaultMarket, "Shanghai", "Berlin");
    expect(withHazmat.air_price).toBeGreaterThan(noHazmat.air_price);
    expect(withHazmat.air_breakdown.hazmat_flat).toBe(200);
    expect(noHazmat.air_breakdown.hazmat_flat).toBe(0);
  });

  it("does not apply hazmat surcharge for parcel", () => {
    const result = calculatePricing(5, 0, false, false, true, false, defaultMarket, "Shanghai", "Berlin");
    expect(result.air_breakdown.hazmat_flat).toBe(0);
  });

  it("applies high-value security surcharge", () => {
    const noSecurity = calculatePricing(500, 0, false, false, false, false, defaultMarket, "Shanghai", "Berlin");
    const withSecurity = calculatePricing(500, 0, false, false, false, true, defaultMarket, "Shanghai", "Berlin");
    expect(withSecurity.air_price).toBeGreaterThan(noSecurity.air_price);
    expect(withSecurity.air_breakdown.security_flat).toBeGreaterThan(0);
  });

  it("returns zero van pricing when van is infeasible", () => {
    const result = calculatePricing(500, 0, false, false, false, false, defaultMarket, "Shanghai", "New York");
    expect(result.van_price).toBe(0);
    expect(result.van_days_min).toBe(0);
    expect(result.van_days_max).toBe(0);
  });

  it("returns non-zero van pricing when van is feasible", () => {
    const result = calculatePricing(500, 0, true, false, false, false, defaultMarket, "Shanghai", "Berlin");
    expect(result.van_price).toBeGreaterThan(0);
    expect(result.van_days_min).toBeGreaterThan(0);
    expect(result.van_days_max).toBeGreaterThan(result.van_days_min);
  });

  it("always returns positive air pricing", () => {
    const result = calculatePricing(1, 0, false, false, false, false, defaultMarket, "Shanghai", "Berlin");
    expect(result.air_price).toBeGreaterThan(0);
    expect(result.air_days_min).toBeGreaterThan(0);
  });
});

describe("chargeable weight", () => {
  it("uses volumetric weight when it exceeds actual weight (freight)", () => {
    // 500kg actual, 120 CBM → volumetric = 120 * 167 = 20,040 kg
    const result = calculatePricing(500, 120, true, true, false, false, defaultMarket, "Shanghai", "Hamburg");
    expect(result.chargeable_weight_kg).toBe(round2(120 * 167));
    expect(result.volumetric_billing).toBe(true);
  });

  it("uses actual weight when it exceeds volumetric weight (freight)", () => {
    // 500kg actual, 0.5 CBM → volumetric = 0.5 * 167 = 83.5 kg < 500
    const result = calculatePricing(500, 0.5, true, true, false, false, defaultMarket, "Shanghai", "Hamburg");
    expect(result.chargeable_weight_kg).toBe(500);
    expect(result.volumetric_billing).toBe(false);
  });

  it("skips volumetric billing for parcels", () => {
    // 5kg, 0.05 CBM → parcel (< 20kg and < 0.1 CBM)
    const result = calculatePricing(5, 0.05, false, false, false, false, defaultMarket, "Yerevan", "Berlin");
    expect(result.pricing_lane).toBe("parcel");
    expect(result.volumetric_billing).toBe(false);
    expect(result.chargeable_weight_kg).toBe(5);
  });

  it("routes to freight lane when volume >= 0.1 CBM even if weight < 20kg", () => {
    // 10kg but 0.5 CBM → NOT a parcel (volume too large)
    const result = calculatePricing(10, 0.5, true, true, false, false, defaultMarket, "Shanghai", "Hamburg");
    expect(result.pricing_lane).toBe("freight");
    expect(result.volumetric_billing).toBe(true);
    expect(result.chargeable_weight_kg).toBe(round2(0.5 * 167));
  });
});

describe("corridor-based clamping", () => {
  it("accepts market rate within ±30% of corridor baseline", () => {
    // corridor baseline = 5.0, rate = 5.5 (within 3.5–6.5 range)
    expect(clampToCorridorRate(5.5, 5.0)).toBe(5.5);
  });

  it("clamps market rate above 130% of corridor to upper boundary", () => {
    // corridor = 5.0, upper = 6.5, rate = 8.0 (above 130% but below 300%)
    expect(clampToCorridorRate(8.0, 5.0)).toBe(6.5);
  });

  it("clamps market rate below 70% of corridor to lower boundary", () => {
    // corridor = 5.0, lower = 3.5, rate = 2.0
    expect(clampToCorridorRate(2.0, 5.0)).toBe(3.5);
  });

  it("falls back to corridor baseline when market rate is zero", () => {
    expect(clampToCorridorRate(0, 5.0)).toBe(5.0);
  });

  it("falls back to corridor baseline when market rate is null", () => {
    expect(clampToCorridorRate(null, 5.0)).toBe(5.0);
  });

  it("falls back to corridor baseline when market rate exceeds 300%", () => {
    // corridor = 5.0, 300% = 15.0, rate = 20.0
    expect(clampToCorridorRate(20.0, 5.0)).toBe(5.0);
  });
});
