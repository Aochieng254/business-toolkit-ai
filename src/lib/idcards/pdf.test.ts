import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateIdCardPDF } from "./pdf";
import { DEFAULT_ID_CARD } from "./api";

describe("ID card PDF dimensions", () => {
  it("creates a card-sized PDF at exactly 85.6 × 54 mm", async () => {
    const pdf = await generateIdCardPDF(DEFAULT_ID_CARD, {});

    assert.equal(Number(pdf.internal.pageSize.getWidth().toFixed(1)), 85.6);
    assert.equal(Number(pdf.internal.pageSize.getHeight().toFixed(1)), 54);
  });
});