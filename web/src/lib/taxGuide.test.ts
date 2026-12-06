import { describe, expect, it } from "vitest";
import { GUIDES } from "@/data/taxGuides";
import { COUNTRY_CODES, countryOptions, filterCountries, findGuide, flagOf } from "./taxGuide";

describe("country list", () => {
  it("has every code once, as two capital letters", () => {
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
    for (const code of COUNTRY_CODES) expect(code).toMatch(/^[A-Z]{2}$/);
    expect(COUNTRY_CODES.length).toBeGreaterThan(240);
  });
  it("names countries in English, sorted, with a flag", () => {
    const options = countryOptions("en");
    const names = options.map((option) => option.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    const india = options.find((option) => option.code === "IN");
    expect(india?.name).toBe("India");
    expect(india?.flag).toBe(flagOf("IN"));
  });
  it("searches by every word of the name or by exact code", () => {
    const options = countryOptions("en");
    expect(filterCountries(options, "united").map((o) => o.code)).toEqual(expect.arrayContaining(["US", "GB", "AE"]));
    expect(filterCountries(options, "south africa").map((o) => o.code)).toEqual(["ZA"]);
    expect(filterCountries(options, "zzzz")).toEqual([]);
    expect(filterCountries(options, "")).toHaveLength(options.length);
  });
});

describe("guide data", () => {
  it("only describes real countries, once each", () => {
    const codes = GUIDES.map((guide) => guide.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(COUNTRY_CODES).toContain(code);
  });
  it("gives every guide a date, a summary and at least one https source", () => {
    for (const guide of GUIDES) {
      expect(guide.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.summary.length).toBeGreaterThan(20);
      expect(guide.sources.length).toBeGreaterThan(0);
      for (const source of guide.sources) expect(source.url).toMatch(/^https:\/\//);
    }
  });
  it("never lists a rate without saying what it applies to", () => {
    for (const guide of GUIDES) for (const rate of guide.rates) expect(rate.appliesTo.length).toBeGreaterThan(0);
  });
  it("finds a guide by code, in any case", () => {
    expect(findGuide(GUIDES, "in")?.code).toBe("IN");
    expect(findGuide(GUIDES, "FR")).toBeNull();
    expect(findGuide(GUIDES, null)).toBeNull();
  });
});
