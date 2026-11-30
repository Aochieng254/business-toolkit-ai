import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateIdCardPDF } from "./pdf";
import { DEFAULT_ID_CARD } from "./api";

describe("ID card PDF dimensions", () => {
  it("places the unchanged-size card on an A4 portrait page", async () => {
    const pdf = await generateIdCardPDF(DEFAULT_ID_CARD, {});

    assert.equal(Number(pdf.internal.pageSize.getWidth().toFixed(1)), 210);
    assert.equal(Number(pdf.internal.pageSize.getHeight().toFixed(1)), 297);
  });
});