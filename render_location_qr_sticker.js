const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderWeddingCardQrStickers() {
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');

  // Exact Google Maps URL provided by user for Shivgarh Country Club
  const mapsUrl = 'https://www.google.com/maps/place/Shivgarh+Country+Club/@26.6093556,81.0099291,17z/data=!3m1!4b1!4m9!3m8!1s0x399bee7510c285dd:0xf2714c0304a6adda!5m2!4m1!1i2!8m2!3d26.6093556!4d81.0099291!16s%2Fg%2F1tdvn488?entry=ttu&g_ep=EgoyMDI2MTAyMC4wIKXMDSoASAFQAw%3D%3D';

  // Deep Royal Maroon (#4E0E12) on Warm Ivory Cream (#FAF1E2) — matches the wedding card ink & paper!
  const qrSvgMaroon = await QRCode.toString(mapsUrl, {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'H',
    color: { dark: '#4E0E12', light: '#FAF1E2' }
  });
  const qrMaroonDataUrl = `data:image/svg+xml;base64,${Buffer.from(qrSvgMaroon).toString('base64')}`;

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const artifactDir = '/Users/aviraldixit/.gemini/antigravity/brain/c46e5759-a13b-4cdf-a016-1ddf31424f36';
  const outputDir = path.join(__dirname, 'public/qr_codes_for_print');

  // Lotus Divider SVG matching the exact gold lotus ornament on the Ankita & Harshit wedding card
  const lotusDividerSvg = (width = 560) => `
    <svg viewBox="0 0 400 44" width="${width}" height="${Math.round(width * 44 / 400)}" style="display:block;">
      <!-- Left tapering line -->
      <path d="M 10 28 L 155 26.5 L 155 29.5 Z" fill="#AD7D2B"/>
      <!-- Right tapering line -->
      <path d="M 390 28 L 245 26.5 L 245 29.5 Z" fill="#AD7D2B"/>
      <!-- Left & Right tiny diamonds -->
      <polygon points="163,28 168,24 173,28 168,32" fill="#AD7D2B"/>
      <polygon points="227,28 232,24 237,28 232,32" fill="#AD7D2B"/>
      <!-- Center 5-Petal Royal Lotus (matching card divider) -->
      <!-- Center vertical petal -->
      <path d="M 200 4 C 206 12 206 21 200 27 C 194 21 194 12 200 4 Z" fill="#AD7D2B"/>
      <!-- Inner side petals -->
      <path d="M 200 27 C 205 17 214 11 219 14 C 218 21 210 26 200 27 Z" fill="#AD7D2B"/>
      <path d="M 200 27 C 195 17 186 11 181 14 C 182 21 190 26 200 27 Z" fill="#AD7D2B"/>
      <!-- Outer side petals -->
      <path d="M 202 28 C 211 22 222 20 226 24 C 222 29 212 30 202 28 Z" fill="#AD7D2B"/>
      <path d="M 198 28 C 189 22 178 20 174 24 C 178 29 188 30 198 28 Z" fill="#AD7D2B"/>
      <!-- Bottom curls / base -->
      <path d="M 188 31 Q 200 38 212 31 Q 200 34 188 31 Z" fill="#AD7D2B"/>
      <circle cx="200" cy="37" r="2.5" fill="#AD7D2B"/>
    </svg>`;

  // Center Medallion Pin SVG in Royal Maroon & Antique Gold
  const weddingPinSvg = `
    <svg viewBox="0 0 64 64" width="76" height="76">
      <path d="M32 6 C19.8 6 10 15.8 10 28 C10 44.5 32 58 32 58 C32 58 54 44.5 54 28 C54 15.8 44.2 6 32 6 Z" fill="#5A1015" stroke="#AD7D2B" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="32" cy="26.5" r="9.5" fill="#FAF1E2" stroke="#AD7D2B" stroke-width="2"/>
      <circle cx="32" cy="26.5" r="3.5" fill="#5A1015"/>
    </svg>`;

  const baseStyles = `
    @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1200px;
      height: 1440px;
      background: #F4E7D1;
      background-image: radial-gradient(circle at 50% 50%, #FAF1E2 0%, #F2E2C6 75%, #EAD6B3 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px;
      font-family: 'CinzelLocal', Georgia, serif;
      color: #5A1015;
    }
    .wedding-sticker-frame {
      width: 100%;
      height: 100%;
      border: 4.5px solid #AD7D2B;
      border-radius: 36px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 26px 26px 28px 26px;
      position: relative;
    }
    .wedding-sticker-frame::before {
      content: '';
      position: absolute;
      inset: 12px;
      border: 2px solid #C59B49;
      border-radius: 26px;
      pointer-events: none;
    }
    /* Delicate Gold Corner Ornaments */
    .c-orn {
      position: absolute;
      width: 46px;
      height: 46px;
      pointer-events: none;
    }
    .tl { top: 22px; left: 22px; border-top: 3.5px solid #AD7D2B; border-left: 3.5px solid #AD7D2B; border-top-left-radius: 10px; }
    .tr { top: 22px; right: 22px; border-top: 3.5px solid #AD7D2B; border-right: 3.5px solid #AD7D2B; border-top-right-radius: 10px; }
    .bl { bottom: 22px; left: 22px; border-bottom: 3.5px solid #AD7D2B; border-left: 3.5px solid #AD7D2B; border-bottom-left-radius: 10px; }
    .br { bottom: 22px; right: 22px; border-bottom: 3.5px solid #AD7D2B; border-right: 3.5px solid #AD7D2B; border-bottom-right-radius: 10px; }

    .header-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      text-align: center;
    }
    .scan-title {
      font-size: 36px;
      font-weight: 900;
      letter-spacing: 5px;
      color: #5A1015;
      text-transform: uppercase;
    }
    .scan-title-hi {
      font-family: 'Kohinoor Devanagari', 'ITF Devanagari', 'Devanagari Sangam MN', sans-serif;
      font-size: 44px;
      font-weight: 700;
      color: #5A1015;
      letter-spacing: 1px;
    }

    .qr-arch-frame {
      width: 1020px;
      height: 1020px;
      background: #FAF1E2;
      border: 4px solid #AD7D2B;
      border-radius: 26px;
      padding: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      box-shadow: inset 0 0 0 5px #FAF1E2, inset 0 0 0 7px rgba(173, 125, 43, 0.45);
    }
    .qr-arch-frame img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      image-rendering: pixelated;
    }
    .center-badge {
      position: absolute;
      width: 150px;
      height: 150px;
      border-radius: 50%;
      background: #FAF1E2;
      border: 4.5px solid #AD7D2B;
      box-shadow: 0 0 0 7px #FAF1E2;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .footer-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      text-align: center;
    }
    .venue-title {
      font-size: 42px;
      font-weight: 900;
      letter-spacing: 3.5px;
      color: #5A1015;
      text-transform: uppercase;
    }
    .venue-title-hi {
      font-family: 'Kohinoor Devanagari', 'ITF Devanagari', 'Devanagari Sangam MN', sans-serif;
      font-size: 48px;
      font-weight: 800;
      color: #5A1015;
      letter-spacing: 1px;
    }
  `;

  // ---------------------------------------------------------------------------
  // 1. ENGLISH WEDDING STICKER (Ivory Cream + Maroon + Antique Gold Lotus)
  // ---------------------------------------------------------------------------
  const englishWeddingHtml = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>${baseStyles}</style></head>
<body>
  <div class="wedding-sticker-frame">
    <div class="c-orn tl"></div><div class="c-orn tr"></div><div class="c-orn bl"></div><div class="c-orn br"></div>
    <div class="header-block">
      ${lotusDividerSvg(520)}
      <div class="scan-title">SCAN FOR WEDDING VENUE</div>
    </div>
    <div class="qr-arch-frame">
      <img src="${qrMaroonDataUrl}" alt="Location QR" />
      <div class="center-badge">${weddingPinSvg}</div>
    </div>
    <div class="footer-block">
      <div class="venue-title">SHIVGARH COUNTRY CLUB</div>
      <div style="transform: scaleY(-1); margin-top: 2px;">${lotusDividerSvg(460)}</div>
    </div>
  </div>
</body>
</html>`;

  // ---------------------------------------------------------------------------
  // 2. HINDI + ENGLISH WEDDING STICKER (Matches Hindi Typography on the Card)
  // ---------------------------------------------------------------------------
  const hindiWeddingHtml = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>${baseStyles}</style></head>
<body>
  <div class="wedding-sticker-frame">
    <div class="c-orn tl"></div><div class="c-orn tr"></div><div class="c-orn bl"></div><div class="c-orn br"></div>
    <div class="header-block">
      ${lotusDividerSvg(520)}
      <div class="scan-title-hi">॥ विवाह स्थल लोकेशन ॥</div>
    </div>
    <div class="qr-arch-frame">
      <img src="${qrMaroonDataUrl}" alt="Location QR" />
      <div class="center-badge">${weddingPinSvg}</div>
    </div>
    <div class="footer-block">
      <div class="venue-title-hi">शिवगढ़ कंट्री क्लब</div>
      <div style="transform: scaleY(-1); margin-top: 2px;">${lotusDividerSvg(460)}</div>
    </div>
  </div>
</body>
</html>`;

  // ---------------------------------------------------------------------------
  // 3. ULTRA-SIMPLE COMPACT SQUARE STICKER (Just QR + Small Top/Bottom Label)
  // ---------------------------------------------------------------------------
  const compactSquareHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  ${baseStyles}
  body {
    width: 1080px;
    height: 1160px;
    padding: 30px;
  }
  .wedding-sticker-frame {
    padding: 28px 34px 28px 34px;
  }
  .qr-arch-frame {
    width: 820px;
    height: 820px;
  }
  .scan-title {
    font-size: 31px;
    letter-spacing: 4px;
  }
  .venue-title {
    font-size: 34px;
    letter-spacing: 3px;
  }
</style>
</head>
<body>
  <div class="wedding-sticker-frame">
    <div class="c-orn tl"></div><div class="c-orn tr"></div><div class="c-orn bl"></div><div class="c-orn br"></div>
    <div class="header-block">
      <div class="scan-title">✦ SCAN FOR WEDDING VENUE ✦</div>
    </div>
    <div class="qr-arch-frame">
      <img src="${qrMaroonDataUrl}" alt="Location QR" />
      <div class="center-badge">${weddingPinSvg}</div>
    </div>
    <div class="footer-block">
      <div class="venue-title">SHIVGARH COUNTRY CLUB</div>
    </div>
  </div>
</body>
</html>`;

  const items = [
    { html: englishWeddingHtml, name: 'SHIVGARH_WEDDING_QR_STICKER_ENGLISH.png', w: 1200, h: 1440 },
    { html: hindiWeddingHtml,   name: 'SHIVGARH_WEDDING_QR_STICKER_HINDI.png',   w: 1200, h: 1440 },
    { html: compactSquareHtml,  name: 'SHIVGARH_WEDDING_QR_STICKER_COMPACT.png', w: 1080, h: 1160 }
  ];

  for (const item of items) {
    const tempHtml = path.join(__dirname, `temp_${item.name}.html`);
    fs.writeFileSync(tempHtml, item.html);
    const outPub = path.join(outputDir, item.name);
    const outArt = path.join(artifactDir, item.name);
    execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=2 --window-size=${item.w},${item.h} --screenshot="${outPub}" "file://${tempHtml}"`, { stdio: 'inherit' });
    fs.copyFileSync(outPub, outArt);
    fs.unlinkSync(tempHtml);
  }

  console.log('Rendered all 3 Wedding-Card Matched Shivgarh Location QR Stickers!');
}

renderWeddingCardQrStickers().catch(err => {
  console.error(err);
  process.exit(1);
});
