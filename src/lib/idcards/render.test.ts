import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fittedFontSizeMm } from "./render";

describe("ID card text fitting", () => {
  it("shrinks long text until it fits its available line width", () => {
    const availableWidthMm = 71.9;
    const preferredSizeMm = 5;
    const measureWidthMm = (fontSizeMm: number) => fontSizeMm * 18;
    const fittedSizeMm = fittedFontSizeMm(measureWidthMm, availableWidthMm, preferredSizeMm, 2);

    assert.ok(fittedSizeMm < preferredSizeMm);
    assert.ok(measureWidthMm(fittedSizeMm) <= availableWidthMm);
  });

  it("keeps short text at its preferred size", () => {
    const preferredSizeMm = 5;
    const fittedSizeMm = fittedFontSizeMm((fontSizeMm) => fontSizeMm * 5, 71.9, preferredSizeMm);

    assert.equal(fittedSizeMm, preferredSizeMm);
  });
});