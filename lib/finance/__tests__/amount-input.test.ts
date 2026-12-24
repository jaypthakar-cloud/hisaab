import { describe, expect, it } from "vitest";
import { parseRupeeInput } from "../amount-input";

describe("broker rupee entry", () => {
  it.each([
    ["20000", 2000000], ["₹ 20,000.50", 2000050],
    ["1,20,000", 12000000], ["123,456.7", 12345670],
    ["૨૦,૦૦૦", 2000000], ["२०,०००.५०", 2000050], ["0", 0],
  ])("parses %s exactly", (text, paise) => expect(parseRupeeInput(text as string)).toBe(paise));
  it.each(["", " ", "1e4", "1e", "20,00", "2,00,00", "1.001", "-1", "abc", "NaN", "99999999999999999999"])(
    "rejects ambiguous or unsafe %s",
    text => expect(parseRupeeInput(text)).toBeNull(),
  );
});
