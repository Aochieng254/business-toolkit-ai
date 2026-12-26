/**
 * ID card PDF generator.
 * Places the browser-rendered card artwork on A4 at its exact physical CR80 size.
 */
import jsPDF from "jspdf";

export const CARD_W = 85.6;
export const CARD_H = 54;

export const GREEN = "#00a651";
export const YELLOW = "#f5e625";
export const CARD_BG = "#f6fbf7";
export const HEADER_TEXT = "#16213e";

// Measured from the reference card (mm)
export const LAYOUT = {
  pad: 2.2,
  logoBox: { x: 2, y: 2.6, w: 8.5, h: 8.5 },
  companyNameX: 11.5,
  companyNameBaseline: 8.7,
  companyNameSize: 5.0, // mm
  badge: { x: 20, y: 13.2, w: 31, h: 5.2 },
  badgeTextSize: 3.6,
  photo: { x: 55.2, y: 12.8, w: 28, h: 29.2 },
  nameX: 3,
  nameBaseline: 24.5,
  nameSize: 4.4,
  fieldLabelX: 3,
  fieldColonX: 17,
  fieldValueX: 18.8,
  fieldFirstBaseline: 28.2,
  fieldPitch: 4.3,
  fieldLabelSize: 3.4,
  fieldValueSize: 3.8,
  sigImageW: 18,
  sigImageH: 6.6,
  footerTop: 45.6,
  footerLine1Baseline: 48.9,
  footerLine2Baseline: 52.2,
  footerTextSize: 2.55,
};

export interface LoadedImage {
  dataUrl: string;
  w: number;
  h: number;
}

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface CardImages {
  logo?: LoadedImage | null;
  photo?: LoadedImage | null;
  signature?: LoadedImage | null;
}

export async function loadCardImages(images: {
  logo?: string | null;
  photo?: string | null;
  signature?: string | null;
}): Promise<CardImages> {
  const out: CardImages = {};
  for (const key of ["logo", "photo", "signature"] as const) {
    const url = images[key];
    if (!url) {
      out[key] = null;
      continue;
    }
    const dataUrl = await toDataUrl(url);
    if (!dataUrl) {
      out[key] = null;
      continue;
    }
    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.width, h: img.height });
      img.onerror = () => resolve({ w: 0, h: 0 });
      img.src = dataUrl;
    });
    out[key] = dims.w > 0 ? { dataUrl, ...dims } : null;
  }
  return out;
}

/** Small crop marks sit outside the card artwork and never cover its edges. */
function drawCutMarks(doc: jsPDF, x: number, y: number): void {
  const offset = 0.8;
  const length = 2;
  const right = x + CARD_W;
  const bottom = y + CARD_H;

  doc.setDrawColor("#202020");
  doc.setLineWidth(0.2);
  doc.line(x - offset - length, y, x - offset, y);
  doc.line(x, y - offset - length, x, y - offset);
  doc.line(right + offset, y, right + offset + length, y);
  doc.line(right, y - offset - length, right, y - offset);
  doc.line(x - offset - length, bottom, x - offset, bottom);
  doc.line(x, bottom + offset, x, bottom + offset + length);
  doc.line(right + offset, bottom, right + offset + length, bottom);
  doc.line(right, bottom + offset, right, bottom + offset + length);
}

/** Single card on a centered A4 page, retaining its exact physical CR80 size. */
export async function generateIdCardPDF(
  renderedCard: string,
): Promise<jsPDF> {
  if (!renderedCard.startsWith("data:image/png;base64,")) {
    throw new Error("The rendered ID card image is required to preserve the preview.");
  }
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const x = (doc.internal.pageSize.getWidth() - CARD_W) / 2;
  const y = (doc.internal.pageSize.getHeight() - CARD_H) / 2;
  doc.addImage(renderedCard, "PNG", x, y, CARD_W, CARD_H);
  drawCutMarks(doc, x, y);
  return doc;
}

/** A4 print sheet with the card repeated in a cut-out grid. */
export async function generateIdCardPrintSheet(
  renderedCard: string,
  copies: number,
): Promise<jsPDF> {
  if (!renderedCard.startsWith("data:image/png;base64,")) {
    throw new Error("The rendered ID card image is required to preserve the preview.");
  }
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const safeCopies = Math.max(1, Math.min(50, Number.isFinite(copies) ? Math.trunc(copies) : 1));
  const gap = 3;
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const maxColumns = Math.max(1, Math.floor((pageW - 12 + gap) / (CARD_W + gap)));
  const maxRows = Math.max(1, Math.floor((pageH - 12 + gap) / (CARD_H + gap)));
  const perPage = maxColumns * maxRows;

  for (let pageStart = 0; pageStart < safeCopies; pageStart += perPage) {
    if (pageStart > 0) doc.addPage();
    const copiesOnPage = Math.min(perPage, safeCopies - pageStart);
    const columns = Math.min(maxColumns, copiesOnPage);
    const rows = Math.ceil(copiesOnPage / columns);
    const gridW = columns * CARD_W + (columns - 1) * gap;
    const gridH = rows * CARD_H + (rows - 1) * gap;
    const startX = (pageW - gridW) / 2;
    const startY = (pageH - gridH) / 2;

    for (let index = 0; index < copiesOnPage; index++) {
      const row = Math.floor(index / columns);
      const col = index % columns;
      const x = startX + col * (CARD_W + gap);
      const y = startY + row * (CARD_H + gap);
      doc.addImage(renderedCard, "PNG", x, y, CARD_W, CARD_H);
      drawCutMarks(doc, x, y);
    }
  }
  return doc;
}
