import { describe, it, expect } from "vitest";
import { looksLikeShipmentQuery, isValidUUID } from "@/lib/validation";

describe("looksLikeShipmentQuery", () => {
  it("accepts valid shipment queries", () => {
    expect(looksLikeShipmentQuery("Ship 500kg of electronics from Shanghai to Berlin")).toBe(true);
    expect(looksLikeShipmentQuery("Send package to New York")).toBe(true);
    expect(looksLikeShipmentQuery("5 pallets of machinery from Germany to China")).toBe(true);
  });

  it("rejects too-short input", () => {
    expect(looksLikeShipmentQuery("hi")).toBe(false);
    expect(looksLikeShipmentQuery("abc")).toBe(false);
  });

  it("rejects single-word input", () => {
    expect(looksLikeShipmentQuery("shipping")).toBe(false);
  });

  it("rejects non-letter-heavy input", () => {
    expect(looksLikeShipmentQuery("12345 67890")).toBe(false);
    expect(looksLikeShipmentQuery("!@#$% ^&*()")).toBe(false);
  });

  it("rejects input without real words (3+ letters)", () => {
    expect(looksLikeShipmentQuery("ab cd ef")).toBe(false);
  });
});

describe("isValidUUID", () => {
  it("accepts valid v4 UUIDs", () => {
    expect(isValidUUID("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidUUID("6ba7b810-9dad-41d0-80b4-00c04fd430c8")).toBe(true);
  });

  it("rejects invalid UUIDs", () => {
    expect(isValidUUID("not-a-uuid")).toBe(false);
    expect(isValidUUID("")).toBe(false);
    expect(isValidUUID("550e8400-e29b-51d4-a716-446655440000")).toBe(false); // v5, not v4
    expect(isValidUUID("550e8400-e29b-41d4-c716-446655440000")).toBe(false); // bad variant
  });
});
