import type { IdCardData } from "./api";
import {
  CARD_BG,
  CARD_H,
  CARD_W,
  GREEN,
  HEADER_TEXT,
  LAYOUT,
  YELLOW,
  loadCardImages,
  type CardImages,
  type LoadedImage,
} from "./pdf";

export interface IdCardImageUrls {
  logo?: string | null;
  photo?: string | null;
  signature?: string | null;
}

const RENDER_SCALE = 15;
const FONT_FAMILY = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';

export function fittedFontSizeMm(
  measureWidthMm: (fontSizeMm: number) => number,
  maxWidthMm: number,
  preferredSizeMm: number,
  minSizeMm = 1.6,
): number {
  if (maxWidthMm <= 0) return minSizeMm;
  let size = preferredSizeMm;
  while (size > minSizeMm && measureWidthMm(size) > maxWidthMm) {
    const measured = measureWidthMm(size);
    const ratio = maxWidthMm / Math.max(measured, Number.EPSILON);
    size = Math.max(minSizeMm, size * Math.min(0.98, ratio));
  }
  return size;
}

function setFont(ctx: CanvasRenderingContext2D, sizeMm: number, weight: 400 | 700): void {
  // The drawing context is scaled so one canvas unit represents one millimeter.
  // Use the millimeter-sized font directly; converting to CSS pixels here would
  // apply that conversion again when the canvas is drawn and enlarge the text.
  ctx.font = `${weight} ${sizeMm}px ${FONT_FAMILY}`;
}

function drawFitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  xMm: number,
  baselineMm: number,
  preferredSizeMm: number,
  maxWidthMm: number,
  color: string,
  weight: 400 | 700,
  align: CanvasTextAlign = "left",
  minSizeMm = 1.6,
): number {
  if (!text) return preferredSizeMm;
  const fittedSize = fittedFontSizeMm(
    (sizeMm) => {
      setFont(ctx, sizeMm, weight);
      return ctx.measureText(text).width;
    },
    maxWidthMm,
    preferredSizeMm,
    minSizeMm,
  );
  setFont(ctx, fittedSize, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, xMm, baselineMm, maxWidthMm);
  return fittedSize;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
  lineWidth = 0,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

async function imageElement(image: LoadedImage | null | undefined): Promise<HTMLImageElement | null> {
  if (!image) return null;
  return new Promise((resolve) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => resolve(null);
    element.src = image.dataUrl;
  });
}

async function toElements(images: CardImages): Promise<{
  logo: HTMLImageElement | null;
  photo: HTMLImageElement | null;
  signature: HTMLImageElement | null;
}> {
  const [logo, photo, signature] = await Promise.all([
    imageElement(images.logo),
    imageElement(images.photo),
    imageElement(images.signature),
  ]);
  return { logo, photo, signature };
}

function drawContain(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  box: { x: number; y: number; w: number; h: number },
): void {
  const ratio = image.naturalWidth / image.naturalHeight || 1;
  let width = box.w;
  let height = width / ratio;
  if (height > box.h) {
    height = box.h;
    width = height * ratio;
  }
  ctx.drawImage(image, box.x + (box.w - width) / 2, box.y + (box.h - height) / 2, width, height);
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  box: { x: number; y: number; w: number; h: number },
): void {
  const scale = Math.max(box.w / image.naturalWidth, box.h / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 0.6);
  ctx.clip();
  ctx.drawImage(image, box.x + (box.w - width) / 2, box.y + (box.h - height) / 2, width, height);
  ctx.restore();
}

export async function renderIdCardCanvas(
  canvas: HTMLCanvasElement,
  data: IdCardData,
  urls: IdCardImageUrls,
): Promise<void> {
  const [images, fontsReady] = await Promise.all([
    loadCardImages(urls),
    document.fonts?.ready ?? Promise.resolve(),
  ]);
  await fontsReady;
  const elements = await toElements(images);

  canvas.width = Math.round(CARD_W * RENDER_SCALE);
  canvas.height = Math.round(CARD_H * RENDER_SCALE);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot render the ID card.");
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.clearRect(0, 0, CARD_W, CARD_H);

  drawRoundedRect(ctx, 0, 0, CARD_W, CARD_H, 2.2, CARD_BG);

  const companyBox = {
    x: LAYOUT.companyNameX,
    y: 0,
    w: CARD_W - LAYOUT.companyNameX - LAYOUT.pad,
    h: 11.5,
  };
  drawFitText(
    ctx,
    data.companyName || "Company Name",
    companyBox.x + companyBox.w / 2,
    7.6,
    LAYOUT.companyNameSize,
    companyBox.w,
    HEADER_TEXT,
    700,
    "center",
    2,
  );

  if (elements.logo) drawContain(ctx, elements.logo, LAYOUT.logoBox);

  const badge = LAYOUT.badge;
  drawRoundedRect(ctx, badge.x, badge.y, badge.w, badge.h, 0.6, GREEN);
  drawFitText(
    ctx,
    data.badgeText || "STAFF ID CARD",
    badge.x + badge.w / 2,
    badge.y + badge.h * 0.68,
    LAYOUT.badgeTextSize,
    badge.w - 1.6,
    YELLOW,
    700,
    "center",
    2,
  );

  const photo = LAYOUT.photo;
  drawRoundedRect(ctx, photo.x, photo.y, photo.w, photo.h, 1.4, "#ffffff", GREEN, 0.55);
  const photoInset = 0.9;
  const photoBox = {
    x: photo.x + photoInset,
    y: photo.y + photoInset,
    w: photo.w - photoInset * 2,
    h: photo.h - photoInset * 2,
  };
  if (elements.photo) {
    drawCover(ctx, elements.photo, photoBox);
  } else {
    ctx.fillStyle = "#e8f5ec";
    ctx.fillRect(photoBox.x, photoBox.y, photoBox.w, photoBox.h);
    drawFitText(ctx, "Photo", photoBox.x + photoBox.w / 2, photoBox.y + photoBox.h / 2 + 1, 2.6, photoBox.w - 2, "#7ba289", 400, "center");
  }

  drawFitText(ctx, data.fullName || "Full Name", LAYOUT.nameX, LAYOUT.nameBaseline, LAYOUT.nameSize, 50, HEADER_TEXT, 700);

  const fields = data.fields.slice(0, 4);
  fields.forEach((field, index) => {
    const baseline = LAYOUT.fieldFirstBaseline + index * LAYOUT.fieldPitch;
    drawFitText(ctx, field.label || "", LAYOUT.fieldLabelX, baseline, LAYOUT.fieldLabelSize, 14, HEADER_TEXT, 400);
    drawFitText(ctx, ":", LAYOUT.fieldColonX, baseline, LAYOUT.fieldLabelSize, 1.8, HEADER_TEXT, 400);
    drawFitText(ctx, field.value || "", LAYOUT.fieldValueX, baseline, LAYOUT.fieldValueSize, 34.2, HEADER_TEXT, 700);
  });

  const signatureBaseline = Math.min(
    LAYOUT.fieldFirstBaseline + fields.length * LAYOUT.fieldPitch,
    44.4,
  );
  const signatureLabelSize = drawFitText(
    ctx,
    data.signatureLabel || "",
    LAYOUT.fieldLabelX,
    signatureBaseline,
    LAYOUT.fieldLabelSize,
    32,
    HEADER_TEXT,
    400,
  );
  if (elements.signature) {
    setFont(ctx, signatureLabelSize, 400);
    const labelWidth = ctx.measureText(data.signatureLabel || "").width;
    drawContain(ctx, elements.signature, {
      x: LAYOUT.fieldLabelX + labelWidth + 1.2,
      y: signatureBaseline - LAYOUT.sigImageH,
      w: Math.min(LAYOUT.sigImageW, 52 - labelWidth - 1.2),
      h: LAYOUT.sigImageH,
    });
  }

  const footerTop = LAYOUT.footerTop;
  ctx.fillStyle = GREEN;
  ctx.fillRect(0, footerTop, CARD_W, CARD_H - footerTop);
  drawFitText(ctx, data.footerLine1 || "", CARD_W / 2, LAYOUT.footerLine1Baseline, LAYOUT.footerTextSize, CARD_W - 4, YELLOW, 700, "center");
  drawFitText(ctx, data.footerLine2 || "", CARD_W / 2, LAYOUT.footerLine2Baseline, LAYOUT.footerTextSize, CARD_W - 4, YELLOW, 700, "center");
}