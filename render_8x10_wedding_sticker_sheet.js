const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderWeddingStickerSheets8x10() {
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');

  // Exact Google Maps URL provided by user for Shivgarh Country Club
  const mapsUrl = 'https://www.google.com/maps/place/Shivgarh+Country+Club/@26.6093556,81.0099291,17z/data=!3m1!4b1!4m9!3m8!1s0x399bee7510c285dd:0xf2714c0304a6adda!5m2!4m1!1i2!8m2!3d26.6093556!4d81.0099291!16s%2Fg%2F1tdvn488?entry=ttu&g_ep=EgoyMDI2MTAyMC4wIKXMDSoASAFQAw%3D%3D';

  // Use errorCorrectionLevel 'Q' so modules are bold & crisp even on small 1.5" - 1.8" stickers
  const qrSvgMaroon = await QRCode.toString(mapsUrl, {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'Q',
    color: { dark: '#4E0E12', light: '#FAF1E2' }
  });
  const qrMaroonDataUrl = `data:image/svg+xml;base64,${Buffer.from(qrSvgMaroon).toString('base64')}`;

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const artifactDir = '/Users/aviraldixit/.gemini/antigravity/brain/c46e5759-a13b-4cdf-a016-1ddf31424f36';
  const outputDir = path.join(__dirname, 'public/qr_codes_for_print');

  const lotusDividerSvg = `
    <svg class="lotus-svg" viewBox="0 0 400 44" style="display:block;">
      <path d="M 10 28 L 155 26 L 155 30 Z" fill="#AD7D2B"/>
      <path d="M 390 28 L 245 26 L 245 30 Z" fill="#AD7D2B"/>
      <polygon points="163,28 168,23.5 173,28 168,32.5" fill="#AD7D2B"/>
      <polygon points="227,28 232,23.5 237,28 232,32.5" fill="#AD7D2B"/>
      <path d="M 200 4 C 206 12 206 21 200 27 C 194 21 194 12 200 4 Z" fill="#AD7D2B"/>
      <path d="M 200 27 C 205 17 214 11 219 14 C 218 21 210 26 200 27 Z" fill="#AD7D2B"/>
      <path d="M 200 27 C 195 17 186 11 181 14 C 182 21 190 26 200 27 Z" fill="#AD7D2B"/>
      <path d="M 202 28 C 211 22 222 20 226 24 C 222 29 212 30 202 28 Z" fill="#AD7D2B"/>
      <path d="M 198 28 C 189 22 178 20 174 24 C 178 29 188 30 198 28 Z" fill="#AD7D2B"/>
      <path d="M 188 31 Q 200 38 212 31 Q 200 34 188 31 Z" fill="#AD7D2B"/>
      <circle cx="200" cy="37" r="2.5" fill="#AD7D2B"/>
    </svg>`;

  const weddingPinSvg = `
    <svg class="pin-svg" viewBox="0 0 64 64">
      <path d="M32 6 C19.8 6 10 15.8 10 28 C10 44.5 32 58 32 58 C32 58 54 44.5 54 28 C54 15.8 44.2 6 32 6 Z" fill="#5A1015" stroke="#AD7D2B" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="32" cy="26.5" r="9.5" fill="#FAF1E2" stroke="#AD7D2B" stroke-width="2"/>
      <circle cx="32" cy="26.5" r="3.5" fill="#5A1015"/>
    </svg>`;

  const singleStickerMarkup = `
    <div class="sticker-cell">
      <div class="wedding-sticker-frame">
        <div class="c-orn tl"></div><div class="c-orn tr"></div><div class="c-orn bl"></div><div class="c-orn br"></div>
        <div class="header-block">
          <div class="lotus-top">${lotusDividerSvg}</div>
          <div class="scan-title">SCAN FOR WEDDING VENUE</div>
        </div>
        <div class="qr-arch-frame">
          <img src="${qrMaroonDataUrl}" alt="Location QR" />
          <div class="center-badge">${weddingPinSvg}</div>
        </div>
        <div class="footer-block">
          <div class="venue-title">SHIVGARH COUNTRY CLUB</div>
          <div class="lotus-bottom">${lotusDividerSvg}</div>
        </div>
      </div>
    </div>`;

  // Helper to build an 8 x 10 inch (2400 x 3000 px @ 300 DPI) sheet with cols x rows stickers
  function buildSheetHtml(cols, rows, scaleFactor) {
    const count = cols * rows;
    const stickersHtml = Array.from({ length: count }, () => singleStickerMarkup).join('\n');

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
  @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: 2400px 3000px; margin: 0; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  body {
    width: 2400px;
    height: 3000px;
    background: #ffffff;
    padding: 48px;
    display: grid;
    grid-template-columns: repeat(${cols}, 1fr);
    grid-template-rows: repeat(${rows}, 1fr);
    gap: 20px;
    font-family: 'CinzelLocal', Georgia, serif;
    color: #5A1015;
  }

  .sticker-cell {
    width: 100%;
    height: 100%;
    background: #F4E7D1;
    background-image: radial-gradient(circle at 50% 50%, #FAF1E2 0%, #F2E2C6 75%, #EAD6B3 100%);
    border-radius: ${Math.round(22 * scaleFactor)}px;
    padding: ${Math.round(10 * scaleFactor)}px;
    border: 1.5px dashed rgba(173, 125, 43, 0.55); /* Subtle cut line around each sticker */
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .wedding-sticker-frame {
    width: 100%;
    height: 100%;
    border: ${(2.5 * scaleFactor).toFixed(1)}px solid #AD7D2B;
    border-radius: ${Math.round(18 * scaleFactor)}px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: ${Math.round(10 * scaleFactor)}px ${Math.round(10 * scaleFactor)}px ${Math.round(10 * scaleFactor)}px ${Math.round(10 * scaleFactor)}px;
    position: relative;
  }
  .wedding-sticker-frame::before {
    content: '';
    position: absolute;
    inset: ${(5.0 * scaleFactor).toFixed(1)}px;
    border: ${(1.2 * scaleFactor).toFixed(1)}px solid #C59B49;
    border-radius: ${Math.round(13 * scaleFactor)}px;
    pointer-events: none;
  }

  .c-orn {
    position: absolute;
    width: ${Math.round(20 * scaleFactor)}px;
    height: ${Math.round(20 * scaleFactor)}px;
    pointer-events: none;
  }
  .tl { top: ${Math.round(9 * scaleFactor)}px; left: ${Math.round(9 * scaleFactor)}px; border-top: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-left: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-top-left-radius: ${Math.round(5 * scaleFactor)}px; }
  .tr { top: ${Math.round(9 * scaleFactor)}px; right: ${Math.round(9 * scaleFactor)}px; border-top: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-right: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-top-right-radius: ${Math.round(5 * scaleFactor)}px; }
  .bl { bottom: ${Math.round(9 * scaleFactor)}px; left: ${Math.round(9 * scaleFactor)}px; border-bottom: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-left: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-bottom-left-radius: ${Math.round(5 * scaleFactor)}px; }
  .br { bottom: ${Math.round(9 * scaleFactor)}px; right: ${Math.round(9 * scaleFactor)}px; border-bottom: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-right: ${(2 * scaleFactor).toFixed(1)}px solid #AD7D2B; border-bottom-right-radius: ${Math.round(5 * scaleFactor)}px; }

  .header-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${Math.round(1 * scaleFactor)}px;
    text-align: center;
    width: 100%;
  }
  .lotus-top .lotus-svg {
    width: ${Math.round(220 * scaleFactor)}px;
    height: ${Math.round(24 * scaleFactor)}px;
  }
  .scan-title {
    font-size: ${(16.2 * scaleFactor).toFixed(1)}px;
    font-weight: 900;
    letter-spacing: ${(2.0 * scaleFactor).toFixed(1)}px;
    color: #5A1015;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .qr-arch-frame {
    width: ${Math.round(476 * scaleFactor)}px;
    height: ${Math.round(476 * scaleFactor)}px;
    background: #FAF1E2;
    border: ${(2.2 * scaleFactor).toFixed(1)}px solid #AD7D2B;
    border-radius: ${Math.round(14 * scaleFactor)}px;
    padding: ${Math.round(9 * scaleFactor)}px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .qr-arch-frame img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
  }
  .center-badge {
    position: absolute;
    width: ${Math.round(66 * scaleFactor)}px;
    height: ${Math.round(66 * scaleFactor)}px;
    border-radius: 50%;
    background: #FAF1E2;
    border: ${(2.4 * scaleFactor).toFixed(1)}px solid #AD7D2B;
    box-shadow: 0 0 0 ${Math.round(3.5 * scaleFactor)}px #FAF1E2;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .pin-svg {
    width: ${Math.round(38 * scaleFactor)}px;
    height: ${Math.round(38 * scaleFactor)}px;
  }

  .footer-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${Math.round(2 * scaleFactor)}px;
    text-align: center;
    width: 100%;
  }
  .venue-title {
    font-size: ${(18.2 * scaleFactor).toFixed(1)}px;
    font-weight: 900;
    letter-spacing: ${(1.5 * scaleFactor).toFixed(1)}px;
    color: #5A1015;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .venue-sub {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: ${(12.8 * scaleFactor).toFixed(1)}px;
    color: #8C5E1A;
    letter-spacing: 0.4px;
    white-space: nowrap;
  }
  .lotus-bottom {
    transform: scaleY(-1);
    margin-top: 1px;
  }
  .lotus-bottom .lotus-svg {
    width: ${Math.round(200 * scaleFactor)}px;
    height: ${Math.round(22 * scaleFactor)}px;
  }
</style>
</head>
<body>
  ${stickersHtml}
</body>
</html>`;
  }

  // 1. 4x4 Grid = 16 Stickers on 8x10 inch Sheet (Each sticker ~ 1.85" x 2.35")
  const html16 = buildSheetHtml(4, 4, 1.0);
  // 2. 5x5 Grid = 25 Smaller Stickers on 8x10 inch Sheet (Each sticker ~ 1.48" x 1.88")
  const html25 = buildSheetHtml(5, 5, 0.78);

  const sheets = [
    { html: html16, name: 'SHIVGARH_WEDDING_QR_SHEET_8x10_16_STICKERS.png' },
    { html: html25, name: 'SHIVGARH_WEDDING_QR_SHEET_8x10_25_MINI_STICKERS.png' }
  ];

  const publicPngs = [];
  for (const s of sheets) {
    const tempHtml = path.join(__dirname, `temp_${s.name}.html`);
    fs.writeFileSync(tempHtml, s.html);
    const outPub = path.join(outputDir, s.name);
    const outArt = path.join(artifactDir, s.name);
    // 2400 x 3000 px = Exact 8 x 10 inches at 300 DPI!
    execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=1 --window-size=2400,3000 --screenshot="${outPub}" "file://${tempHtml}"`, { stdio: 'inherit' });
    fs.copyFileSync(outPub, outArt);
    fs.unlinkSync(tempHtml);
    publicPngs.push(outPub);
  }

  // Also generate 300 DPI Lossless 8x10 inch PDFs for both sheets!
  const pdf16Pub = path.join(outputDir, 'SHIVGARH_WEDDING_QR_SHEET_8x10_16_STICKERS.pdf');
  const pdf16Art = path.join(artifactDir, 'SHIVGARH_WEDDING_QR_SHEET_8x10_16_STICKERS.pdf');
  const pdf25Pub = path.join(outputDir, 'SHIVGARH_WEDDING_QR_SHEET_8x10_25_MINI_STICKERS.pdf');
  const pdf25Art = path.join(artifactDir, 'SHIVGARH_WEDDING_QR_SHEET_8x10_25_MINI_STICKERS.pdf');

  const swiftScript = path.join(__dirname, 'temp_make_8x10_pdf.swift');
  const swiftCode = `
import Foundation
import CoreGraphics

func make8x10Pdf(pngPath: String, pdfPath: String) {
  let outUrl = URL(fileURLWithPath: pdfPath)
  var mediaBox = CGRect(x: 0, y: 0, width: 576, height: 720) // 8 x 10 inches at 72 pt/inch
  guard let consumer = CGDataConsumer(url: outUrl as CFURL),
        let ctx = CGContext(consumer: consumer, mediaBox: &mediaBox, nil),
        let dp = CGDataProvider(filename: pngPath),
        let img = CGImage(pngDataProviderSource: dp, decode: nil, shouldInterpolate: true, intent: .defaultIntent) else {
    fatalError("Failed to create 8x10 PDF")
  }
  ctx.beginPDFPage(nil)
  ctx.interpolationQuality = .high
  ctx.draw(img, in: mediaBox)
  ctx.endPDFPage()
  ctx.closePDF()
}

make8x10Pdf(pngPath: "${publicPngs[0]}", pdfPath: "${pdf16Pub}")
make8x10Pdf(pngPath: "${publicPngs[1]}", pdfPath: "${pdf25Pub}")
`;
  fs.writeFileSync(swiftScript, swiftCode);
  execSync(`swift "${swiftScript}"`, { stdio: 'inherit' });
  fs.copyFileSync(pdf16Pub, pdf16Art);
  fs.copyFileSync(pdf25Pub, pdf25Art);
  fs.unlinkSync(swiftScript);

  console.log('Successfully rendered 8x10 inch (300 DPI) Wedding Sticker Sheets + PDFs!');
}

renderWeddingStickerSheets8x10().catch(err => {
  console.error(err);
  process.exit(1);
});
