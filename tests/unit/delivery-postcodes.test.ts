import { describe, expect, it } from "vitest";
import { parseFrenchDeliveryPostcodes } from "@/lib/delivery/postcodes";

describe("French delivery postcode parsing", () => {
  it("accepts comma, semicolon and whitespace separated postcodes", () => {
    expect(parseFrenchDeliveryPostcodes("67300, 67000; 67200\n67100")).toEqual([
      "67300",
      "67000",
      "67200",
      "67100",
    ]);
  });

  it("rejects empty input", () => {
    expect(() => parseFrenchDeliveryPostcodes("  ")).toThrow(
      "Ajoutez au moins un code postal.",
    );
  });

  it("rejects non-French postcode formats", () => {
    expect(() => parseFrenchDeliveryPostcodes("6730, ABCDE")).toThrow(
      "exactement 5 chiffres",
    );
  });

  it("rejects duplicate postcodes", () => {
    expect(() => parseFrenchDeliveryPostcodes("67300, 67300")).toThrow(
      "une seule fois",
    );
  });

  it("limits each zone to 100 postcodes", () => {
    const postcodes = Array.from({ length: 101 }, (_, index) =>
      String(index).padStart(5, "0"),
    ).join(",");
    expect(() => parseFrenchDeliveryPostcodes(postcodes)).toThrow(
      "100 codes postaux",
    );
  });
});
