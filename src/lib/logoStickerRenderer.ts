import { HM_BRAND_LOGO_PATH, bakeAbsoluteSvgPath } from "./stickerRenderer";

export type LogoStickerShape = "pill" | "circle" | "shield";

export interface LogoStickerSpec {
  id: LogoStickerShape;
  label: string;
  sizeLabel: string;
  wMm: number;
  hMm: number;
  maxPer13x19: number;
}

export const LOGO_STICKER_SPECS: Record<LogoStickerShape, LogoStickerSpec> = {
  pill: {
    id: "pill",
    label: "Horizontal Pill",
    sizeLabel: "1.5 × 0.56 in (38.1 × 14.3 mm)",
    wMm: 38.1,
    hMm: 14.3,
    maxPer13x19: 196,
  },
  circle: {
    id: "circle",
    label: "Circle Medallion",
    sizeLabel: "1.0 × 1.0 in (25.4 × 25.4 mm)",
    wMm: 25.4,
    hMm: 25.4,
    maxPer13x19: 187,
  },
  shield: {
    id: "shield",
    label: "Shield Crest",
    sizeLabel: "1.03 × 1.2 in (26.1 × 30.5 mm)",
    wMm: 26.1,
    hMm: 30.5,
    maxPer13x19: 154,
  },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rw: number,
  rh: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + rw, y, x + rw, y + rh, r);
  ctx.arcTo(x + rw, y + rh, x, y + rh, r);
  ctx.arcTo(x, y + rh, x, y, r);
  ctx.arcTo(x, y, x + rw, y, r);
  ctx.closePath();
}

function createBrushedGoldGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#EBD078");
  g.addColorStop(0.28, "#C89B2B");
  g.addColorStop(0.58, "#F5DC84");
  g.addColorStop(0.82, "#CFA335");
  g.addColorStop(1, "#B6871E");
  return g;
}

/**
 * Extracts the emblem silhouette from /logo.png (removing its black background)
 * and fills it with the exact same brushed metallic gold gradient used on borders & text.
 */
function drawBrushedGoldEmblem(
  targetCtx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  dx: number,
  dy: number,
  size: number
) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (!octx) return;

  const pad = logoImg.width * 0.14;
  octx.drawImage(
    logoImg,
    pad,
    pad,
    logoImg.width - pad * 2,
    logoImg.height - pad * 2,
    0,
    0,
    size,
    size
  );

  // Convert dark background pixels to transparent alpha
  const imgData = octx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    if (lum < 45) {
      d[i + 3] = 0;
    } else if (lum < 95) {
      d[i + 3] = Math.round(((lum - 45) / 50) * 255);
    }
  }
  octx.putImageData(imgData, 0, 0);

  // Fill emblem silhouette with brushed metallic gold gradient
  octx.globalCompositeOperation = "source-in";
  octx.fillStyle = createBrushedGoldGrad(octx, 0, 0, size, size);
  octx.fillRect(0, 0, size, size);

  targetCtx.drawImage(off, dx, dy, size, size);
}

const FONT_STACK =
  '"Avenir Next", "Montserrat", "Inter", "Helvetica Neue", Arial, sans-serif';

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: "left" | "center"
) {
  const chars = text.split("");
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((a, b) => a + b, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;
  let curX = align === "center" ? x - totalW / 2 : x;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX, y);
    curX += widths[i] + letterSpacing;
  }
  return totalW;
}

export function buildLogoShieldCutPathMm(
  ox: number,
  oy: number,
  wMm: number,
  hMm: number
): string {
  const sx = wMm / 1200;
  const sy = hMm / 1400;
  const px = (x: number) => (ox + x * sx).toFixed(2);
  const py = (y: number) => (oy + y * sy).toFixed(2);

  const left = 32;
  const right = 1168;
  const topPeakY = 32;
  const shoulderY = 140;
  const shoulderR = 24;
  const waistY = 770;
  const waistInset = 16;
  const bottomY = 1368;
  const tipRound = 16;
  const cx = 600;

  return [
    `M ${px(cx)} ${py(topPeakY)}`,
    `Q ${px(940)} ${py(topPeakY + 20)} ${px(right - shoulderR)} ${py(shoulderY - 6)}`,
    `Q ${px(right)} ${py(shoulderY)} ${px(right)} ${py(shoulderY + shoulderR)}`,
    `L ${px(right - waistInset)} ${py(waistY)}`,
    `C ${px(right - waistInset - 16)} ${py(1060)} ${px(cx + 250)} ${py(1250)} ${px(cx + tipRound)} ${py(bottomY - 6)}`,
    `Q ${px(cx)} ${py(bottomY + 4)} ${px(cx - tipRound)} ${py(bottomY - 6)}`,
    `C ${px(cx - 250)} ${py(1250)} ${px(left + waistInset + 16)} ${py(1060)} ${px(left + waistInset)} ${py(waistY)}`,
    `L ${px(left)} ${py(shoulderY + shoulderR)}`,
    `Q ${px(left)} ${py(shoulderY)} ${px(left + shoulderR)} ${py(shoulderY - 6)}`,
    `Q ${px(260)} ${py(topPeakY + 20)} ${px(cx)} ${py(topPeakY)}`,
    "Z",
  ].join(" ");
}

export async function renderLogoStickerDataUrl(
  shape: LogoStickerShape
): Promise<string> {
  const logoImg = await loadImage("/logo.png");

  if (shape === "pill") {
    // 2x Hi-DPI: 1600 x 600
    const w = 1600;
    const h = 600;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const goldGrad = createBrushedGoldGrad(ctx, 80, 40, w - 80, h - 40);
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
    bodyGrad.addColorStop(0, "#1c1c20");
    bodyGrad.addColorStop(1, "#111114");

    ctx.clearRect(0, 0, w, h);
    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, (h - 16) / 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Tighter, bolder brushed gold border
    drawRoundedRect(ctx, 36, 36, w - 72, h - 72, (h - 72) / 2);
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 13;
    ctx.stroke();

    // Measure text width first so emblem + text are centered cleanly
    ctx.font = `800 124px ${FONT_STACK}`;
    const wLine2 = ctx.measureText("MILESTONES").width + 9 * 4;
    const logoSize = 370;
    const logoGap = 48;
    const totalW = logoSize + logoGap + wLine2;
    const startX = (w - totalW) / 2;
    const logoY = (h - logoSize) / 2;

    if (logoImg) {
      drawBrushedGoldEmblem(ctx, logoImg, startX, logoY, logoSize);
    }

    ctx.fillStyle = goldGrad;
    ctx.font = `800 132px ${FONT_STACK}`;
    drawSpacedText(
      ctx,
      "HEALING",
      startX + logoSize + logoGap,
      h / 2 - 22,
      8,
      "left"
    );
    ctx.font = `800 124px ${FONT_STACK}`;
    drawSpacedText(
      ctx,
      "MILESTONES",
      startX + logoSize + logoGap,
      h / 2 + 114,
      4,
      "left"
    );

    return canvas.toDataURL("image/png");
  }

  if (shape === "circle") {
    // 2x Hi-DPI: 1200 x 1200
    const w = 1200;
    const h = 1200;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const goldGrad = createBrushedGoldGrad(ctx, 120, 120, w - 120, h - 120);
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
    bodyGrad.addColorStop(0, "#1c1c20");
    bodyGrad.addColorStop(1, "#111114");

    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 14, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Tighter, bolder brushed gold ring
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 52, 0, Math.PI * 2);
    ctx.closePath();
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 15;
    ctx.stroke();

    // Large brushed-gold emblem in upper half
    const logoSize = 480;
    const logoX = (w - logoSize) / 2;
    const logoY = 148;
    if (logoImg) {
      drawBrushedGoldEmblem(ctx, logoImg, logoX, logoY, logoSize);
    }

    // Matched-width bold stacked "HEALING / MILESTONES"
    ctx.fillStyle = goldGrad;
    ctx.font = `800 132px ${FONT_STACK}`;
    drawSpacedText(ctx, "HEALING", w / 2, 780, 14, "center");
    ctx.font = `800 102px ${FONT_STACK}`;
    drawSpacedText(ctx, "MILESTONES", w / 2, 902, 6, "center");

    return canvas.toDataURL("image/png");
  }

  // Shield Crest (2x Hi-DPI: 1200 x 1400)
  const w = 1200;
  const h = 1400;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const goldGrad = createBrushedGoldGrad(ctx, 120, 80, w - 120, h - 80);
  const bodyGrad = ctx.createLinearGradient(0, 32, 0, h - 32);
  bodyGrad.addColorStop(0, "#1c1c20");
  bodyGrad.addColorStop(1, "#111114");

  const drawShield = (inset: number) => {
    const left = 32 + inset;
    const right = w - 32 - inset;
    const topPeakY = 32 + inset * 1.05;
    const shoulderY = 140 + inset * 0.72;
    const shoulderR = Math.max(12, 24 - inset * 0.25);
    const waistY = 770 - inset * 0.2;
    const waistInset = 16;
    const bottomY = h - 32 - inset * 1.15;
    const tipRound = 16;

    ctx.beginPath();
    ctx.moveTo(w / 2, topPeakY);
    ctx.quadraticCurveTo(940, topPeakY + 20, right - shoulderR, shoulderY - 6);
    ctx.quadraticCurveTo(right, shoulderY, right, shoulderY + shoulderR);
    ctx.lineTo(right - waistInset, waistY);
    ctx.bezierCurveTo(
      right - waistInset - 16,
      1060 - inset * 0.4,
      w / 2 + 250 - inset * 0.35,
      1250 - inset * 0.7,
      w / 2 + tipRound,
      bottomY - 6
    );
    ctx.quadraticCurveTo(w / 2, bottomY + 4, w / 2 - tipRound, bottomY - 6);
    ctx.bezierCurveTo(
      w / 2 - 250 + inset * 0.35,
      1250 - inset * 0.7,
      left + waistInset + 16,
      1060 - inset * 0.4,
      left + waistInset,
      waistY
    );
    ctx.lineTo(left, shoulderY + shoulderR);
    ctx.quadraticCurveTo(left, shoulderY, left + shoulderR, shoulderY - 6);
    ctx.quadraticCurveTo(260, topPeakY + 20, w / 2, topPeakY);
    ctx.closePath();
  };

  ctx.clearRect(0, 0, w, h);
  drawShield(0);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  drawShield(36);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 15;
  ctx.stroke();

  const logoSize = 510;
  const logoX = (w - logoSize) / 2;
  const logoY = 168;
  if (logoImg) {
    drawBrushedGoldEmblem(ctx, logoImg, logoX, logoY, logoSize);
  }

  ctx.fillStyle = goldGrad;
  ctx.font = `800 132px ${FONT_STACK}`;
  drawSpacedText(ctx, "HEALING", w / 2, 834, 14, "center");
  ctx.font = `800 102px ${FONT_STACK}`;
  drawSpacedText(ctx, "MILESTONES", w / 2, 956, 6, "center");

  return canvas.toDataURL("image/png");
}

function buildLogoShieldPath1200(inset: number): string {
  const w = 1200;
  const h = 1400;
  const left = 32 + inset;
  const right = w - 32 - inset;
  const topPeakY = 32 + inset * 1.05;
  const shoulderY = 140 + inset * 0.72;
  const shoulderR = Math.max(12, 24 - inset * 0.25);
  const waistY = 770 - inset * 0.2;
  const waistInset = 16;
  const bottomY = h - 32 - inset * 1.15;
  const tipRound = 16;
  const f = (n: number) => n.toFixed(2);

  return [
    `M ${f(w / 2)} ${f(topPeakY)}`,
    `Q ${f(940)} ${f(topPeakY + 20)} ${f(right - shoulderR)} ${f(shoulderY - 6)}`,
    `Q ${f(right)} ${f(shoulderY)} ${f(right)} ${f(shoulderY + shoulderR)}`,
    `L ${f(right - waistInset)} ${f(waistY)}`,
    `C ${f(right - waistInset - 16)} ${f(1060 - inset * 0.4)} ${f(w / 2 + 250 - inset * 0.35)} ${f(1250 - inset * 0.7)} ${f(w / 2 + tipRound)} ${f(bottomY - 6)}`,
    `Q ${f(w / 2)} ${f(bottomY + 4)} ${f(w / 2 - tipRound)} ${f(bottomY - 6)}`,
    `C ${f(w / 2 - 250 + inset * 0.35)} ${f(1250 - inset * 0.7)} ${f(left + waistInset + 16)} ${f(1060 - inset * 0.4)} ${f(left + waistInset)} ${f(waistY)}`,
    `L ${f(left)} ${f(shoulderY + shoulderR)}`,
    `Q ${f(left)} ${f(shoulderY)} ${f(left + shoulderR)} ${f(shoulderY - 6)}`,
    `Q ${f(260)} ${f(topPeakY + 20)} ${f(w / 2)} ${f(topPeakY)}`,
    "Z",
  ].join(" ");
}

function buildBakedEmblemPath(
  cx: number,
  cy: number,
  size: number,
  fillHex: string,
  mapPt: (x: number, y: number) => [number, number]
): string {
  const s = size / 66;
  const tx = cx - 49 * s;
  const ty = cy - 49 * s;
  const d = bakeAbsoluteSvgPath(HM_BRAND_LOGO_PATH, (lx, ly) =>
    mapPt(tx + lx * s, ty + ly * s)
  );
  return `<path d="${d}" fill="${fillHex}" fill-rule="evenodd" />`;
}

export function buildLogoVectorDefs(): string {
  return "";
}

/**
 * Generates 100% pure-vector, transform-free SVG markup with exact baked mm
 * coordinates so CorelDRAW never locks stickers on import.
 */
export function buildPureVectorLogoStickerSvgGroup(params: {
  shape: LogoStickerShape;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}): string {
  const { shape, xMm, yMm, wMm, hMm } = params;
  const bodyHex = "#141417";
  const borderGold = "#E6C34A";
  const textGold = "#FCE181";
  const f = (n: number) => n.toFixed(3);

  if (shape === "pill") {
    const w = 1600;
    const h = 600;
    const sx = wMm / w;
    const sy = hMm / h;
    const avgS = (sx + sy) / 2;
    const mapPt = (x: number, y: number): [number, number] => [
      xMm + x * sx,
      yMm + y * sy,
    ];
    const logoSize = 340;
    const emblemCx = 330;
    const emblemCy = h / 2;
    const textX = 545;

    return `
    <g>
      <rect x="${f(xMm + 8 * sx)}" y="${f(yMm + 8 * sy)}" width="${f((w - 16) * sx)}" height="${f((h - 16) * sy)}" rx="${f(((h - 16) / 2) * avgS)}" ry="${f(((h - 16) / 2) * avgS)}" fill="${bodyHex}" />
      <rect x="${f(xMm + 36 * sx)}" y="${f(yMm + 36 * sy)}" width="${f((w - 72) * sx)}" height="${f((h - 72) * sy)}" rx="${f(((h - 72) / 2) * avgS)}" ry="${f(((h - 72) / 2) * avgS)}" fill="none" stroke="${borderGold}" stroke-width="${f(13 * avgS)}" />
      ${buildBakedEmblemPath(emblemCx, emblemCy, logoSize, borderGold, mapPt)}
      <text x="${f(xMm + textX * sx)}" y="${f(yMm + (h / 2 - 20) * sy)}" font-family="sans-serif" font-size="${f(130 * avgS)}" font-weight="bold" letter-spacing="${f(6 * avgS)}" fill="${textGold}">HEALING</text>
      <text x="${f(xMm + textX * sx)}" y="${f(yMm + (h / 2 + 114) * sy)}" font-family="sans-serif" font-size="${f(122 * avgS)}" font-weight="bold" letter-spacing="${f(3 * avgS)}" fill="${textGold}">MILESTONES</text>
    </g>`;
  }

  if (shape === "circle") {
    const w = 1200;
    const h = 1200;
    const sx = wMm / w;
    const sy = hMm / h;
    const avgS = (sx + sy) / 2;
    const mapPt = (x: number, y: number): [number, number] => [
      xMm + x * sx,
      yMm + y * sy,
    ];

    return `
    <g>
      <circle cx="${f(xMm + (w / 2) * sx)}" cy="${f(yMm + (h / 2) * sy)}" r="${f((w / 2 - 14) * avgS)}" fill="${bodyHex}" />
      <circle cx="${f(xMm + (w / 2) * sx)}" cy="${f(yMm + (h / 2) * sy)}" r="${f((w / 2 - 52) * avgS)}" fill="none" stroke="${borderGold}" stroke-width="${f(15 * avgS)}" />
      ${buildBakedEmblemPath(w / 2, 388, 450, borderGold, mapPt)}
      <text x="${f(xMm + (w / 2) * sx)}" y="${f(yMm + 782 * sy)}" text-anchor="middle" font-family="sans-serif" font-size="${f(130 * avgS)}" font-weight="bold" letter-spacing="${f(10 * avgS)}" fill="${textGold}">HEALING</text>
      <text x="${f(xMm + (w / 2) * sx)}" y="${f(yMm + 904 * sy)}" text-anchor="middle" font-family="sans-serif" font-size="${f(100 * avgS)}" font-weight="bold" letter-spacing="${f(5 * avgS)}" fill="${textGold}">MILESTONES</text>
    </g>`;
  }

  // Shield Crest (1200 x 1400)
  const w = 1200;
  const h = 1400;
  const sx = wMm / w;
  const sy = hMm / h;
  const avgS = (sx + sy) / 2;
  const mapPt = (x: number, y: number): [number, number] => [
    xMm + x * sx,
    yMm + y * sy,
  ];
  const outerD = bakeAbsoluteSvgPath(buildLogoShieldPath1200(0), mapPt);
  const innerD = bakeAbsoluteSvgPath(buildLogoShieldPath1200(36), mapPt);

  return `
    <g>
      <path d="${outerD}" fill="${bodyHex}" />
      <path d="${innerD}" fill="none" stroke="${borderGold}" stroke-width="${f(15 * avgS)}" />
      ${buildBakedEmblemPath(w / 2, 420, 480, borderGold, mapPt)}
      <text x="${f(xMm + (w / 2) * sx)}" y="${f(yMm + 836 * sy)}" text-anchor="middle" font-family="sans-serif" font-size="${f(130 * avgS)}" font-weight="bold" letter-spacing="${f(10 * avgS)}" fill="${textGold}">HEALING</text>
      <text x="${f(xMm + (w / 2) * sx)}" y="${f(yMm + 958 * sy)}" text-anchor="middle" font-family="sans-serif" font-size="${f(100 * avgS)}" font-weight="bold" letter-spacing="${f(5 * avgS)}" fill="${textGold}">MILESTONES</text>
    </g>`;
}
