import QRCodeLib from "qrcode";

export type StickerTheme = "dark" | "light" | "shield";
export type StickerVehicleSize = "car" | "bike";

export interface RenderStickerOptions {
  tagCode: string;
  qrUrl?: string;
  theme: StickerTheme;
  vehicleSize?: StickerVehicleSize;
  headlineOverride?: string;
}

export async function renderStickerCardDataUrl({
  tagCode,
  qrUrl,
  theme,
  vehicleSize = "car",
  headlineOverride,
}: RenderStickerOptions): Promise<string> {
  const isDark = theme === "dark";
  const isShield = theme === "shield";

  const qrDataUrl = qrUrl
    ? await QRCodeLib.toDataURL(qrUrl, {
        width: 420,
        margin: 1,
        errorCorrectionLevel: "H",
        color: { dark: "#09090b", light: "#ffffff" },
      })
    : null;

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const [qrImg, logoImg] = await Promise.all([
    qrDataUrl ? loadImage(qrDataUrl) : Promise.resolve(null),
    loadImage("/logo.png"),
  ]);

  const w = 720;
  const h = 880;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return qrDataUrl || "";

  const roundRect = (
    x: number,
    y: number,
    rw: number,
    rh: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, r);
    ctx.arcTo(x + rw, y + rh, x, y + rh, r);
    ctx.arcTo(x, y + rh, x, y, r);
    ctx.arcTo(x, y, x + rw, y, r);
    ctx.closePath();
  };

  // Brushed metallic gold linear gradient (shared across Shield, Dark Gold, Light Pearl)
  const goldGrad = ctx.createLinearGradient(80, 40, w - 80, h - 40);
  goldGrad.addColorStop(0, "#E7C664");
  goldGrad.addColorStop(0.32, "#C79C2E");
  goldGrad.addColorStop(0.65, "#F2D779");
  goldGrad.addColorStop(1, "#BA8D24");

  // Solid print-safe luminous gold for text (avoids CorelDRAW / CMYK text gradient issues)
  const solidDarkTextGold = "#FCE181";
  const solidLightTextGold = "#C28B16";

  // Print-bright luminous champagne gold for decorative rings
  const brightGoldTextGrad = ctx.createLinearGradient(120, 60, w - 120, 240);
  brightGoldTextGrad.addColorStop(0, "#FFF4B8");
  brightGoldTextGrad.addColorStop(0.35, "#FFE07D");
  brightGoldTextGrad.addColorStop(0.7, "#FFF8D1");
  brightGoldTextGrad.addColorStop(1, "#F5CA4C");

  const drawEnhancedLogoBadge = (
    dx: number,
    dy: number,
    size: number,
    ringColor: string
  ) => {
    const cx = dx + size / 2;
    const cy = dy + size / 2;
    const r = size / 2;

    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.filter = "brightness(1.12) contrast(1.08) saturate(1.15)";
      ctx.drawImage(logoImg, dx, dy, size, size);
      ctx.filter = "none";
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.25, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ringColor;
    ctx.stroke();
    ctx.restore();
  };

  const drawCenterCallBadge = (
    cx: number,
    cy: number,
    haloR: number,
    circleR: number,
    iconScale: number,
    ringStyle: string
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
    ctx.fillStyle = "#141418";
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = ringStyle;
    ctx.stroke();

    ctx.translate(cx, cy);
    ctx.scale(iconScale, iconScale);
    ctx.beginPath();
    ctx.moveTo(-4.2, -4.5);
    ctx.bezierCurveTo(-4.2, 0.8, -0.8, 4.2, 4.5, 4.2);
    ctx.lineTo(5.8, 2.9);
    ctx.bezierCurveTo(6.2, 2.5, 6.2, 1.9, 5.7, 1.6);
    ctx.lineTo(3.9, 0.4);
    ctx.bezierCurveTo(3.5, 0.1, 3.0, 0.2, 2.7, 0.5);
    ctx.lineTo(2.0, 1.2);
    ctx.bezierCurveTo(0.6, 0.5, -0.5, -0.6, -1.2, -2.0);
    ctx.lineTo(-0.5, -2.7);
    ctx.bezierCurveTo(-0.2, -3.0, -0.1, -3.5, -0.4, -3.9);
    ctx.lineTo(-1.6, -5.7);
    ctx.bezierCurveTo(-1.9, -6.2, -2.5, -6.2, -2.9, -5.8);
    ctx.closePath();
    ctx.fillStyle = "#F3D572";
    ctx.fill();
    ctx.restore();
  };

  // Slightly deeper metallic gold for high contrast on Light Pearl background
  const lightGoldGrad = ctx.createLinearGradient(80, 40, w - 80, h - 40);
  lightGoldGrad.addColorStop(0, "#CE9518");
  lightGoldGrad.addColorStop(0.4, "#AD790C");
  lightGoldGrad.addColorStop(0.7, "#DEA728");
  lightGoldGrad.addColorStop(1, "#A16E0A");

  if (isShield) {
    // Option 2 Vector Crest Shield matching the approved brushed-gold mockup:
    // gentle arched top, slight inward side taper, and smooth sweeping bottom point.
    const drawShieldPath = (inset: number) => {
      const left = 26 + inset;
      const right = w - 26 - inset;
      const topPeakY = 26 + inset * 1.05;
      const shoulderY = 92 + inset * 0.72;
      const shoulderR = Math.max(8, 14 - inset * 0.25);
      const waistY = 485 - inset * 0.2;
      const waistInset = 10;
      const bottomY = h - 24 - inset * 1.15;
      const tipRound = 9;

      ctx.beginPath();
      ctx.moveTo(w / 2, topPeakY);
      ctx.quadraticCurveTo(
        w * 0.78,
        topPeakY + 12,
        right - shoulderR,
        shoulderY - 4
      );
      ctx.quadraticCurveTo(right, shoulderY, right, shoulderY + shoulderR);
      ctx.lineTo(right - waistInset, waistY);
      ctx.bezierCurveTo(
        right - waistInset - 10,
        665 - inset * 0.4,
        w / 2 + 150 - inset * 0.35,
        782 - inset * 0.7,
        w / 2 + tipRound,
        bottomY - 4
      );
      ctx.quadraticCurveTo(w / 2, bottomY + 3, w / 2 - tipRound, bottomY - 4);
      ctx.bezierCurveTo(
        w / 2 - 150 + inset * 0.35,
        782 - inset * 0.7,
        left + waistInset + 10,
        665 - inset * 0.4,
        left + waistInset,
        waistY
      );
      ctx.lineTo(left, shoulderY + shoulderR);
      ctx.quadraticCurveTo(left, shoulderY, left + shoulderR, shoulderY - 4);
      ctx.quadraticCurveTo(w * 0.22, topPeakY + 12, w / 2, topPeakY);
      ctx.closePath();
    };

    ctx.clearRect(0, 0, w, h);
    drawShieldPath(0);
    const bodyGrad = ctx.createLinearGradient(0, 26, 0, h - 24);
    bodyGrad.addColorStop(0, "#19191c");
    bodyGrad.addColorStop(1, "#101013");
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Uniform inset metallic gold border
    drawShieldPath(20);
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // Centered Header: Larger Logo + 2-Line Stacked "HEALING / MILESTONES"
    ctx.font = "bold 32px sans-serif";
    const line1 = "HEALING";
    const line2 = "MILESTONES";
    const textW = Math.max(
      ctx.measureText(line1).width,
      ctx.measureText(line2).width
    );
    const logoSize = 70;
    const logoGap = 16;
    const headerTotalW = logoSize + logoGap + textW;
    const headerStartX = (w - headerTotalW) / 2;
    const headerY = 72;

    drawEnhancedLogoBadge(headerStartX, headerY, logoSize, "#E6C34A");
    ctx.textAlign = "left";
    ctx.fillStyle = solidDarkTextGold;
    ctx.fillText(line1, headerStartX + logoSize + logoGap, headerY + 29);
    ctx.fillText(line2, headerStartX + logoSize + logoGap, headerY + 62);

    // Two-tone centered headline: "CALL " (white) + "VEHICLE OWNER" (solid print-safe gold)
    const part1 = "CALL ";
    const part2 = headlineOverride || "VEHICLE OWNER";
    ctx.font = "bold 46px sans-serif";
    const w1 = ctx.measureText(part1).width;
    const w2 = ctx.measureText(part2).width;
    const headStartX = (w - (w1 + w2)) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(part1, headStartX, 198);
    ctx.fillStyle = solidDarkTextGold;
    ctx.fillText(part2, headStartX + w1, 198);

    // Balanced Crisp White QR Card Container (430px — ~5% smaller for extra breathing room)
    const qrBoxSize = 430;
    const qrBoxX = (w - qrBoxSize) / 2;
    const qrBoxY = 228;
    roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    if (qrImg) {
      ctx.drawImage(
        qrImg,
        qrBoxX + 16,
        qrBoxY + 16,
        qrBoxSize - 32,
        qrBoxSize - 32
      );

      // Center Call Icon Badge (safe with errorCorrectionLevel: "H")
      drawCenterCallBadge(
        qrBoxX + qrBoxSize / 2,
        qrBoxY + qrBoxSize / 2,
        42,
        36,
        3.4,
        "#E6C34A"
      );
    } else {
      ctx.save();
      roundRect(qrBoxX + 20, qrBoxY + 20, qrBoxSize - 40, qrBoxSize - 40, 24);
      ctx.strokeStyle = "rgba(113, 113, 122, 0.55)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.textAlign = "center";
      ctx.fillStyle = "#71717a";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("QR DATA", w / 2, qrBoxY + qrBoxSize / 2 - 8);
      ctx.fillText("MERGE SLOT", w / 2, qrBoxY + qrBoxSize / 2 + 24);
    }

    // Smaller, sleeker Brushed Metallic Gold Tag Code Pill
    const pillW = 220;
    const pillH = 38;
    const pillX = (w - pillW) / 2;
    const pillY = 678;
    roundRect(pillX, pillY, pillW, pillH, 19);
    ctx.fillStyle = goldGrad;
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#111114";
    ctx.font = "bold 20px monospace";
    ctx.fillText(tagCode, w / 2, pillY + 26);

    // Footer Use Cases (with clean side padding inside shield curve)
    ctx.textAlign = "center";
    ctx.fillStyle = solidDarkTextGold;
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("Parking  •  Lights  •  Emergency", w / 2, 748);

    return canvas.toDataURL("image/png");
  }

  // Dark Gold / Light Pearl Vector Brushed-Gold Rectangular Cards
  const activeGold = isDark ? goldGrad : lightGoldGrad;
  ctx.clearRect(0, 0, w, h);

  roundRect(0, 0, w, h, 42);
  const rectBodyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isDark) {
    rectBodyGrad.addColorStop(0, "#19191c");
    rectBodyGrad.addColorStop(1, "#101013");
  } else {
    rectBodyGrad.addColorStop(0, "#ffffff");
    rectBodyGrad.addColorStop(1, "#f3f1eb");
  }
  ctx.fillStyle = rectBodyGrad;
  ctx.fill();

  // Uniform inset brushed metallic gold border
  roundRect(20, 20, w - 40, h - 40, 28);
  ctx.strokeStyle = activeGold;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Centered Header: Circular Logo + 2-Line Stacked "HEALING / MILESTONES"
  ctx.font = "bold 30px sans-serif";
  const rLine1 = "HEALING";
  const rLine2 = "MILESTONES";
  const rTextW = Math.max(
    ctx.measureText(rLine1).width,
    ctx.measureText(rLine2).width
  );
  const rLogoSize = 64;
  const rLogoGap = 16;
  const rHeaderTotalW = rLogoSize + rLogoGap + rTextW;
  const rHeaderStartX = (w - rHeaderTotalW) / 2;
  const rHeaderY = 44;

  const solidTextGold = isDark ? solidDarkTextGold : solidLightTextGold;
  const solidRingGold = isDark ? "#E6C34A" : solidLightTextGold;
  drawEnhancedLogoBadge(rHeaderStartX, rHeaderY, rLogoSize, solidRingGold);
  ctx.textAlign = "left";
  ctx.fillStyle = solidTextGold;
  ctx.fillText(rLine1, rHeaderStartX + rLogoSize + rLogoGap, rHeaderY + 27);
  ctx.fillText(rLine2, rHeaderStartX + rLogoSize + rLogoGap, rHeaderY + 59);

  // Two-tone centered headline: "CALL " + "VEHICLE OWNER" (solid print-safe gold)
  const rPart1 = "CALL ";
  const rPart2 =
    headlineOverride && headlineOverride !== "Scan to Contact Owner"
      ? headlineOverride.toUpperCase()
      : "VEHICLE OWNER";
  ctx.font = "bold 50px sans-serif";
  const rw1 = ctx.measureText(rPart1).width;
  const rw2 = ctx.measureText(rPart2).width;
  const rHeadStartX = (w - (rw1 + rw2)) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = isDark ? "#ffffff" : "#111114";
  ctx.fillText(rPart1, rHeadStartX, 164);
  ctx.fillStyle = solidTextGold;
  ctx.fillText(rPart2, rHeadStartX + rw1, 164);

  // Balanced Crisp White QR Container (516px — ~5% smaller for crisp side margins)
  const rQrSize = 516;
  const rQrX = (w - rQrSize) / 2;
  const rQrY = 198;
  roundRect(rQrX, rQrY, rQrSize, rQrSize, 34);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = isDark
    ? "rgba(212, 175, 55, 0.35)"
    : "rgba(184, 138, 30, 0.35)";
  ctx.lineWidth = 3;
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, rQrX + 18, rQrY + 18, rQrSize - 36, rQrSize - 36);
    drawCenterCallBadge(
      rQrX + rQrSize / 2,
      rQrY + rQrSize / 2,
      46,
      39,
      3.7,
      solidRingGold
    );
  } else {
    ctx.save();
    roundRect(rQrX + 20, rQrY + 20, rQrSize - 40, rQrSize - 40, 24);
    ctx.strokeStyle = "rgba(113, 113, 122, 0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#71717a";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("QR DATA", w / 2, rQrY + rQrSize / 2 - 8);
    ctx.fillText("MERGE SLOT", w / 2, rQrY + rQrSize / 2 + 26);
  }

  // Smaller, sleeker Brushed Metallic Gold Tag Code Pill
  const rPillW = 224;
  const rPillH = 38;
  const rPillX = (w - rPillW) / 2;
  const rPillY = 738;
  roundRect(rPillX, rPillY, rPillW, rPillH, 19);
  ctx.fillStyle = goldGrad;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#111114";
  ctx.font = "bold 20px monospace";
  ctx.fillText(tagCode, w / 2, rPillY + 26);

  // Use cases strip
  ctx.textAlign = "center";
  ctx.fillStyle = solidTextGold;
  ctx.font = "bold 21px sans-serif";
  ctx.fillText("Parking  •  Lights  •  Emergency", w / 2, 818);

  return canvas.toDataURL("image/png");
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildShieldPath720(inset: number): string {
  const w = 720;
  const h = 880;
  const left = 26 + inset;
  const right = w - 26 - inset;
  const topPeakY = 26 + inset * 1.05;
  const shoulderY = 92 + inset * 0.72;
  const shoulderR = Math.max(8, 14 - inset * 0.25);
  const waistY = 485 - inset * 0.2;
  const waistInset = 10;
  const bottomY = h - 24 - inset * 1.15;
  const tipRound = 9;
  const f = (n: number) => n.toFixed(2);
  return [
    `M ${f(w / 2)} ${f(topPeakY)}`,
    `Q ${f(w * 0.78)} ${f(topPeakY + 12)} ${f(right - shoulderR)} ${f(shoulderY - 4)}`,
    `Q ${f(right)} ${f(shoulderY)} ${f(right)} ${f(shoulderY + shoulderR)}`,
    `L ${f(right - waistInset)} ${f(waistY)}`,
    `C ${f(right - waistInset - 10)} ${f(665 - inset * 0.4)} ${f(w / 2 + 150 - inset * 0.35)} ${f(782 - inset * 0.7)} ${f(w / 2 + tipRound)} ${f(bottomY - 4)}`,
    `Q ${f(w / 2)} ${f(bottomY + 3)} ${f(w / 2 - tipRound)} ${f(bottomY - 4)}`,
    `C ${f(w / 2 - 150 + inset * 0.35)} ${f(782 - inset * 0.7)} ${f(left + waistInset + 10)} ${f(665 - inset * 0.4)} ${f(left + waistInset)} ${f(waistY)}`,
    `L ${f(left)} ${f(shoulderY + shoulderR)}`,
    `Q ${f(left)} ${f(shoulderY)} ${f(left + shoulderR)} ${f(shoulderY - 4)}`,
    `Q ${f(w * 0.22)} ${f(topPeakY + 12)} ${f(w / 2)} ${f(topPeakY)}`,
    "Z",
  ].join(" ");
}

export function bakeAbsoluteSvgPath(
  d: string,
  mapPt: (x: number, y: number) => [number, number]
): string {
  const tokens = d.match(/[MLQCZmlqcz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return d;
  const out: string[] = [];
  let i = 0;
  let cmd = "";
  const f = (n: number) => n.toFixed(3);
  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[MLQCZmlqcz]$/.test(t)) {
      cmd = t.toUpperCase();
      out.push(cmd);
      i++;
      if (cmd === "Z") continue;
    }
    const pairs = cmd === "C" ? 3 : cmd === "Q" ? 2 : 1;
    for (let p = 0; p < pairs && i + 1 < tokens.length; p++) {
      const x = parseFloat(tokens[i]);
      const y = parseFloat(tokens[i + 1]);
      const [nx, ny] = mapPt(x, y);
      out.push(`${f(nx)} ${f(ny)}`);
      i += 2;
    }
  }
  return out.join(" ");
}

function buildVectorQrPathBaked(
  qrUrl: string,
  boxX: number,
  boxY: number,
  boxSize: number,
  mapPt: (x: number, y: number) => [number, number]
): string {
  const qr = QRCodeLib.create(qrUrl, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const marginModules = 1;
  const totalModules = count + marginModules * 2;
  const cell = boxSize / totalModules;
  const f = (n: number) => n.toFixed(3);
  const parts: string[] = [];

  for (let r = 0; r < count; r++) {
    let c = 0;
    while (c < count) {
      if (!qr.modules.get(r, c)) {
        c++;
        continue;
      }
      const startC = c;
      while (c < count && qr.modules.get(r, c)) {
        c++;
      }
      const runLen = c - startC;
      const x1 = boxX + (startC + marginModules) * cell;
      const y1 = boxY + (r + marginModules) * cell;
      const x2 = x1 + runLen * cell;
      const y2 = y1 + cell;
      const [ax, ay] = mapPt(x1, y1);
      const [bx, by] = mapPt(x2, y1);
      const [cx, cy] = mapPt(x2, y2);
      const [dx, dy] = mapPt(x1, y2);
      parts.push(
        `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}L${f(cx)} ${f(cy)}L${f(dx)} ${f(dy)}Z`
      );
    }
  }
  return parts.join("");
}

// Exact pure-vector trace of public/logo.png (normalized to 0..100 viewBox)
export const HM_BRAND_LOGO_PATH =
  "M48.59 17.46 L54.23 17.39 L56.48 17.53 L59.86 18.12 L61.97 18.73 L63.66 19.37 L67.32 21.27 L70.00 23.24 L72.40 25.49 L74.03 27.46 L75.96 30.42 L77.22 32.96 L78.35 36.34 L79.08 40.85 L79.15 52.11 L78.87 52.25 L59.30 52.25 L57.61 51.96 L55.77 51.03 L54.79 50.14 L53.90 48.87 L53.19 46.62 L53.17 37.61 L52.87 36.20 L55.21 32.25 L55.99 30.28 L56.62 27.75 L56.76 24.79 L54.93 26.62 L53.66 28.45 L52.61 30.56 L51.41 34.43 L50.07 33.80 L50.75 30.14 L50.89 27.04 L50.62 24.79 L50.19 23.10 L49.44 21.32 L48.59 23.24 L47.88 27.04 L47.98 30.42 L48.57 33.94 L47.32 34.43 L46.25 30.85 L45.40 29.01 L43.24 25.92 L42.25 24.93 L41.98 24.93 L42.06 27.32 L42.77 30.42 L43.76 32.68 L45.86 36.20 L45.56 37.61 L45.49 80.35 L41.97 79.58 L39.01 78.58 L36.76 77.60 L34.23 76.20 L31.13 74.08 L29.30 72.54 L25.77 68.72 L24.04 66.34 L22.63 63.94 L21.37 61.27 L20.24 58.17 L19.25 53.66 L18.97 50.56 L18.97 47.61 L19.58 42.68 L20.71 38.59 L21.55 36.49 L22.54 34.37 L24.22 31.55 L27.61 27.32 L30.00 25.03 L31.83 23.57 L33.80 22.20 L37.18 20.37 L39.86 19.25 L42.11 18.55 L46.20 17.70 Z M58.59 60.56 L73.38 60.52 L75.63 61.13 L77.05 62.11 L78.22 63.52 L79.06 65.63 L79.15 80.70 L53.24 80.77 L53.17 66.76 L53.45 64.93 L54.37 63.10 L55.78 61.69 L57.18 60.94 Z";

const PHONE_HANDSET_PATH =
  "M -4.2 -4.5 C -4.2 0.8 -0.8 4.2 4.5 4.2 L 5.8 2.9 C 6.2 2.5 6.2 1.9 5.7 1.6 L 3.9 0.4 C 3.5 0.1 3.0 0.2 2.7 0.5 L 2.0 1.2 C 0.6 0.5 -0.5 -0.6 -1.2 -2.0 L -0.5 -2.7 C -0.2 -3.0 -0.1 -3.5 -0.4 -3.9 L -1.6 -5.7 C -1.9 -6.2 -2.5 -6.2 -2.9 -5.8 Z";

function measureHeaderWidth(
  font: string,
  line1: string,
  line2: string,
  fallbackW: number
): number {
  if (typeof document === "undefined") return fallbackW;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  if (!ctx) return fallbackW;
  ctx.font = font;
  return Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width);
}

export function buildCorelVectorDefs(): string {
  return "";
}

export function buildPureVectorStickerSvgGroup(params: {
  tagCode: string;
  qrUrl: string;
  theme: StickerTheme;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  rotated?: boolean;
}): string {
  const { tagCode, qrUrl, theme, xMm, yMm, wMm, hMm, rotated } = params;
  const safeCode = escapeXml(tagCode);
  const w = 720;
  const h = 880;
  const origWMm = rotated ? hMm : wMm;
  const origHMm = rotated ? wMm : hMm;
  const sx = origWMm / w;
  const sy = origHMm / h;
  const avgS = (sx + sy) / 2;
  const f = (n: number) => n.toFixed(3);

  // Bake all design coordinates directly into final mm coordinates (zero <g transform="scale(...)">!)
  const mapPt = (x: number, y: number): [number, number] =>
    rotated
      ? [xMm + (h - y) * sy, yMm + x * sx]
      : [xMm + x * sx, yMm + y * sy];

  const makeRect = (
    x: number,
    y: number,
    rw: number,
    rh: number,
    r: number,
    attrs: string
  ): string => {
    const rm = f(r * avgS);
    if (rotated) {
      const rxMm = xMm + (h - (y + rh)) * sy;
      const ryMm = yMm + x * sx;
      return `<rect x="${f(rxMm)}" y="${f(ryMm)}" width="${f(rh * sy)}" height="${f(rw * sx)}" rx="${rm}" ry="${rm}" ${attrs} />`;
    }
    return `<rect x="${f(xMm + x * sx)}" y="${f(yMm + y * sy)}" width="${f(rw * sx)}" height="${f(rh * sy)}" rx="${rm}" ry="${rm}" ${attrs} />`;
  };

  const makeText = (
    x: number,
    y: number,
    fontSize: number,
    attrs: string,
    inner: string
  ): string => {
    const [tx, ty] = mapPt(x, y);
    const rotAttr = rotated ? ` transform="rotate(90 ${f(tx)} ${f(ty)})"` : "";
    return `<text x="${f(tx)}" y="${f(ty)}" font-size="${f(fontSize * avgS)}"${rotAttr} ${attrs}>${inner}</text>`;
  };

  const makeLogoBadge = (
    dx: number,
    dy: number,
    size: number,
    ringColor: string
  ): string => {
    const [cx, cy] = mapPt(dx + size / 2, dy + size / 2);
    const r = (size / 2 - 1.25) * avgS;
    const s = size / 100;
    const logoD = bakeAbsoluteSvgPath(HM_BRAND_LOGO_PATH, (lx, ly) =>
      mapPt(dx + lx * s, dy + ly * s)
    );
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#0e0e0e" stroke="${ringColor}" stroke-width="${f(2.5 * avgS)}" />
      <path d="${logoD}" fill="#E6C34A" fill-rule="evenodd" />`;
  };

  const makeCenterCallBadge = (
    cx0: number,
    cy0: number,
    haloR: number,
    circleR: number,
    iconScale: number,
    ringColor: string
  ): string => {
    const [cx, cy] = mapPt(cx0, cy0);
    const phoneD = bakeAbsoluteSvgPath(PHONE_HANDSET_PATH, (px, py) =>
      mapPt(cx0 + px * iconScale, cy0 + py * iconScale)
    );
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(haloR * avgS)}" fill="#ffffff" />
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(circleR * avgS)}" fill="#141418" stroke="${ringColor}" stroke-width="${f(3.2 * avgS)}" />
      <path d="${phoneD}" fill="#F3D572" />`;
  };

  if (theme === "shield") {
    const qrBoxSize = 430;
    const qrBoxX = (w - qrBoxSize) / 2;
    const qrBoxY = 228;
    const qrPath = buildVectorQrPathBaked(
      qrUrl,
      qrBoxX + 16,
      qrBoxY + 16,
      qrBoxSize - 32,
      mapPt
    );
    const pillW = 220;
    const pillH = 38;
    const pillX = (w - pillW) / 2;
    const pillY = 678;
    const logoSize = 70;
    const logoGap = 16;
    const textW = measureHeaderWidth(
      "bold 32px sans-serif",
      "HEALING",
      "MILESTONES",
      228
    );
    const headerStartX = (w - (logoSize + logoGap + textW)) / 2;
    const headerY = 72;

    const outerShieldD = bakeAbsoluteSvgPath(buildShieldPath720(0), mapPt);
    const innerShieldD = bakeAbsoluteSvgPath(buildShieldPath720(20), mapPt);

    return `
    <g>
      <path d="${outerShieldD}" fill="#141417" />
      <path d="${innerShieldD}" fill="none" stroke="#E6C34A" stroke-width="${f(6.5 * avgS)}" />
      ${makeLogoBadge(headerStartX, headerY, logoSize, "#E6C34A")}
      ${makeText(headerStartX + logoSize + logoGap, headerY + 29, 32, 'font-family="sans-serif" font-weight="bold" fill="#FCE181"', "HEALING")}
      ${makeText(headerStartX + logoSize + logoGap, headerY + 62, 32, 'font-family="sans-serif" font-weight="bold" fill="#FCE181"', "MILESTONES")}
      ${makeText(w / 2, 198, 46, 'text-anchor="middle" font-family="sans-serif" font-weight="bold"', '<tspan font-weight="bold" fill="#ffffff">CALL </tspan><tspan font-weight="bold" fill="#FCE181">VEHICLE OWNER</tspan>')}
      ${makeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36, 'fill="#ffffff"')}
      <path d="${qrPath}" fill="#09090b" />
      ${makeCenterCallBadge(qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize / 2, 42, 36, 3.4, "#E6C34A")}
      ${makeRect(pillX, pillY, pillW, pillH, 19, 'fill="#E6C34A"')}
      ${makeText(w / 2, pillY + 26, 20, 'text-anchor="middle" font-family="monospace" font-weight="bold" fill="#111114"', safeCode)}
      ${makeText(w / 2, 748, 16, 'text-anchor="middle" font-family="sans-serif" font-weight="bold" fill="#FCE181"', "Parking  •  Lights  •  Emergency")}
    </g>`;
  }

  const isDark = theme === "dark";
  const bodyFillHex = isDark ? "#141417" : "#ffffff";
  const borderStrokeHex = isDark ? "#E6C34A" : "#C28B16";
  const solidTextGoldHex = isDark ? "#FCE181" : "#C28B16";
  const solidRingGoldHex = isDark ? "#E6C34A" : "#C28B16";
  const callColor = isDark ? "#ffffff" : "#111114";
  const qrStroke = isDark ? "#D4AF37" : "#B88A1E";
  const rQrSize = 516;
  const rQrX = (w - rQrSize) / 2;
  const rQrY = 198;
  const qrPath = buildVectorQrPathBaked(
    qrUrl,
    rQrX + 18,
    rQrY + 18,
    rQrSize - 36,
    mapPt
  );
  const rPillW = 224;
  const rPillH = 38;
  const rPillX = (w - rPillW) / 2;
  const rPillY = 738;
  const rLogoSize = 64;
  const rLogoGap = 16;
  const rTextW = measureHeaderWidth(
    "bold 30px sans-serif",
    "HEALING",
    "MILESTONES",
    214
  );
  const rHeaderStartX = (w - (rLogoSize + rLogoGap + rTextW)) / 2;
  const rHeaderY = 44;

  return `
    <g>
      ${makeRect(0, 0, w, h, 42, `fill="${bodyFillHex}"`)}
      ${makeRect(20, 20, w - 40, h - 40, 28, `fill="none" stroke="${borderStrokeHex}" stroke-width="${f(6 * avgS)}"`)}
      ${makeLogoBadge(rHeaderStartX, rHeaderY, rLogoSize, solidRingGoldHex)}
      ${makeText(rHeaderStartX + rLogoSize + rLogoGap, rHeaderY + 27, 30, `font-family="sans-serif" font-weight="bold" fill="${solidTextGoldHex}"`, "HEALING")}
      ${makeText(rHeaderStartX + rLogoSize + rLogoGap, rHeaderY + 59, 30, `font-family="sans-serif" font-weight="bold" fill="${solidTextGoldHex}"`, "MILESTONES")}
      ${makeText(w / 2, 164, 50, 'text-anchor="middle" font-family="sans-serif" font-weight="bold"', `<tspan font-weight="bold" fill="${callColor}">CALL </tspan><tspan font-weight="bold" fill="${solidTextGoldHex}">VEHICLE OWNER</tspan>`)}
      ${makeRect(rQrX, rQrY, rQrSize, rQrSize, 34, `fill="#ffffff" stroke="${qrStroke}" stroke-opacity="0.35" stroke-width="${f(3 * avgS)}"`)}
      <path d="${qrPath}" fill="#09090b" />
      ${makeCenterCallBadge(rQrX + rQrSize / 2, rQrY + rQrSize / 2, 46, 39, 3.7, solidRingGoldHex)}
      ${makeRect(rPillX, rPillY, rPillW, rPillH, 19, 'fill="#E6C34A"')}
      ${makeText(w / 2, rPillY + 26, 20, 'text-anchor="middle" font-family="monospace" font-weight="bold" fill="#111114"', safeCode)}
      ${makeText(w / 2, 818, 21, `text-anchor="middle" font-family="sans-serif" font-weight="bold" fill="${solidTextGoldHex}"`, "Parking  •  Lights  •  Emergency")}
    </g>`;
}
