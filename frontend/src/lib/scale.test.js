import { describe, expect, it } from "vitest";
import { formatAmount, scaleQuantity } from "./scale";

describe("scaleQuantity", () => {
  it("scales plain numbers and keeps the unit", () => {
    expect(scaleQuantity("200 g", 2)).toBe("400 g");
    expect(scaleQuantity("3", 2)).toBe("6");
    expect(scaleQuantity("2 tbsp", 0.5)).toBe("1 tbsp");
  });

  it("understands fractions and mixed numbers", () => {
    expect(scaleQuantity("1/2 cup", 2)).toBe("1 cup");
    expect(scaleQuantity("1 1/2 tsp", 2)).toBe("3 tsp");
    expect(scaleQuantity("1 1/2 cups", 0.5)).toBe("3/4 cups");
    expect(scaleQuantity("½ cup", 3)).toBe("1 1/2 cup");
  });

  it("understands decimals with a dot or a comma", () => {
    expect(scaleQuantity("2.5 dl", 2)).toBe("5 dl");
    expect(scaleQuantity("2,5 dl", 2)).toBe("5 dl");
  });

  it("scales both ends of a range", () => {
    expect(scaleQuantity("3-4 tbsp", 2)).toBe("6-8 tbsp");
  });

  it("leaves text without a number alone", () => {
    expect(scaleQuantity("a pinch", 2)).toBe("a pinch");
    expect(scaleQuantity("to taste", 4)).toBe("to taste");
  });

  it("returns the original text when nothing changes", () => {
    expect(scaleQuantity("1 1/2 cups", 1)).toBe("1 1/2 cups");
    expect(scaleQuantity("", 2)).toBe("");
    expect(scaleQuantity(null, 2)).toBe("");
  });

  it("rounds large amounts to whole numbers", () => {
    expect(scaleQuantity("250 g", 1.5)).toBe("375 g");
    expect(scaleQuantity("333 g", 1.5)).toBe("500 g");
  });
});

describe("formatAmount", () => {
  it("uses simple fractions when they are close", () => {
    expect(formatAmount(0.33)).toBe("1/3");
    expect(formatAmount(2.5)).toBe("2 1/2");
    expect(formatAmount(1.99)).toBe("2");
  });

  it("falls back to one decimal", () => {
    expect(formatAmount(0.55)).toBe("0.6");
  });
});
