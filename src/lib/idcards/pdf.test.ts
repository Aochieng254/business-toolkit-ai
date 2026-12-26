import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateIdCardPDF } from "./pdf";
import { DEFAULT_ID_CARD } from "./api";

describe("ID card PDF dimensions", () => {
  const renderedCard =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lrcAAAAASUVORK5CYII=";

  it("places the unchanged-size card on an A4 portrait page", async () => {
    const pdf = await generateIdCardPDF(renderedCard);

    assert.equal(Number(pdf.internal.pageSize.getWidth().toFixed(1)), 210);
    assert.equal(Number(pdf.internal.pageSize.getHeight().toFixed(1)), 297);
  });

  it("requires the same rendered card image used by the preview", async () => {
    await assert.rejects(generateIdCardPDF(""), /rendered ID card image is required/i);
  });
});