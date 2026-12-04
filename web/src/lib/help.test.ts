import { describe, expect, it } from "vitest";
import { FAQS, HELP_TOPICS, searchFaqs } from "./help";

describe("help content", () => {
  it("has unique ids and only known topics", () => {
    expect(new Set(FAQS.map((f) => f.id)).size).toBe(FAQS.length);
    for (const faq of FAQS) expect(HELP_TOPICS).toContain(faq.topic);
  });
  it("only links to routes that exist", () => {
    const known = ["/connections", "/profile", "/settings", "/exceptions", "/tax"];
    for (const faq of FAQS) if (faq.link) expect(known).toContain(faq.link.to);
  });
});

describe("searchFaqs", () => {
  it("returns everything for an empty search", () => expect(searchFaqs(FAQS, "  ")).toHaveLength(FAQS.length));
  it("needs every word to match, ignoring case", () => {
    const hits = searchFaqs(FAQS, "TDS informational");
    expect(hits.map((f) => f.id)).toEqual(["tds"]);
  });
  it("finds nothing for nonsense", () => expect(searchFaqs(FAQS, "zzzzqq")).toEqual([]));
});
