const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderTwinEaselBoards() {
  const logoPath = path.join(__dirname, 'public/logo.png');
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  const gvBase64 = fs.readFileSync(path.join(__dirname, 'fonts/GreatVibes.ttf')).toString('base64');
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');
  const psBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PinyonScript.ttf')).toString('base64');

  const launchUrl = 'https://healingmilestones.in';
  const launchQrSvg = await QRCode.toString(launchUrl, {
    type: 'svg',
    margin: 1,
    errorCorrectionLevel: 'H',
    color: { dark: '#0a0a0a', light: '#ffffff' }
  });
  const launchQrDataUrl = `data:image/svg+xml;base64,${Buffer.from(launchQrSvg).toString('base64')}`;

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const artifactDir = '/Users/aviraldixit/.gemini/antigravity/brain/c46e5759-a13b-4cdf-a016-1ddf31424f36';
  const outputDir = path.join(__dirname, 'public/qr_codes_for_print');

  const sharedCss = `
    @font-face { font-family: 'GreatVibesLocal'; src: url('data:font/ttf;base64,${gvBase64}') format('truetype'); }
    @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'PinyonLocal'; src: url('data:font/ttf;base64,${psBase64}') format('truetype'); }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: 2400px 3600px; margin: 0; }
    html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

    body {
      width: 2400px;
      height: 3600px;
      background: #050403;
      background-image:
        radial-gradient(circle at 50% 22%, rgba(180, 83, 9, 0.24) 0%, transparent 52%),
        radial-gradient(circle at 50% 68%, rgba(146, 64, 14, 0.20) 0%, transparent 56%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 150px 180px 155px 180px;
      font-family: 'CinzelLocal', Georgia, serif;
      position: relative;
      overflow: hidden;
      color: #ffffff;
    }

    /* Royal Double Poster Border */
    .poster-outer-border {
      position: absolute;
      inset: 46px 54px;
      border: 6px solid #fbbf24;
      border-radius: 36px;
      pointer-events: none;
      box-shadow: inset 0 0 30px rgba(251, 191, 36, 0.35), 0 0 30px rgba(251, 191, 36, 0.35);
      z-index: 2;
    }
    .poster-inner-border {
      position: absolute;
      inset: 68px 76px;
      border: 2.5px solid #fef08a;
      border-radius: 26px;
      opacity: 0.85;
      pointer-events: none;
      z-index: 2;
    }

    /* Corner Flourishes */
    .corner-flourish {
      position: absolute;
      width: 92px;
      height: 92px;
      pointer-events: none;
      z-index: 5;
    }
    .c-tl { top: 82px; left: 90px; }
    .c-tr { top: 82px; right: 90px; transform: scaleX(-1); }
    .c-bl { bottom: 82px; left: 90px; transform: scaleY(-1); }
    .c-br { bottom: 82px; right: 90px; transform: scale(-1, -1); }

    /* High-Visibility Footer Unit — Inset well clear of corner flourishes */
    .footer-unit {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      width: 88%;
      padding-top: 28px;
      border-top: 3px solid rgba(251, 191, 36, 0.65);
      z-index: 10;
      text-align: center;
    }
    .footer-quote {
      font-family: 'PlayfairLocal', Georgia, serif;
      font-size: 42px;
      font-style: italic;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 1.5px;
      text-shadow: 0 4px 14px rgba(0,0,0,0.95), 0 0 18px rgba(251, 191, 36, 0.35);
    }
    .footer-web-tag {
      font-family: 'CinzelLocal', Georgia, serif;
      font-size: 36px;
      font-weight: 800;
      letter-spacing: 7px;
      color: #fde047;
      text-shadow: 0 0 18px rgba(251, 191, 36, 0.75);
    }
  `;

  const cornersHtml = `
    <div class="poster-outer-border"></div>
    <div class="poster-inner-border"></div>
    <svg class="corner-flourish c-tl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
    <svg class="corner-flourish c-tr" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
    <svg class="corner-flourish c-bl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
    <svg class="corner-flourish c-br" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  `;

  // =========================================================================
  // BOARD 1: GIANT CENTER LOGO + BRAND NAME + TAGLINE + MONUMENTAL MAIN QR
  // =========================================================================
  const board1Html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  ${sharedCss}

  /* Giant Hero Brand Centerpiece (Upper Half of Board 1) */
  .b1-brand-hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
    z-index: 10;
    margin-top: 20px;
  }

  .b1-kicker-pill {
    display: inline-flex;
    align-items: center;
    gap: 20px;
    padding: 14px 52px;
    border-radius: 50px;
    border: 2.5px solid rgba(251, 191, 36, 0.75);
    background: rgba(20, 14, 9, 0.92);
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 32px;
    font-weight: 800;
    letter-spacing: 9px;
    color: #fde047;
    text-transform: uppercase;
    margin-bottom: 48px;
  }

  .b1-giant-crest-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 48px;
    width: 100%;
    margin-bottom: 44px;
    position: relative;
  }
  .b1-wing {
    flex: 1;
    max-width: 520px;
    display: flex;
    align-items: center;
    gap: 16px;
    z-index: 3;
  }
  .b1-wing-line {
    flex: 1;
    height: 4px;
    background: linear-gradient(90deg, transparent, #fbbf24 55%, #fef08a 100%);
  }
  .b1-wing.right .b1-wing-line {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 45%, transparent 100%);
  }
  .b1-wing-diamond {
    font-size: 34px;
    color: #fde047;
  }

  /* Mathematically Perfect Round Radial Glow Wrapper */
  .b1-logo-halo-wrap {
    width: 680px;
    height: 680px;
    margin: -110px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(251, 191, 36, 0.65) 0%,
      rgba(251, 191, 36, 0.50) 46%,
      rgba(251, 191, 36, 0.24) 55%,
      rgba(251, 191, 36, 0.08) 63%,
      rgba(251, 191, 36, 0.02) 69%,
      transparent 74%
    );
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    flex-shrink: 0;
    z-index: 2;
  }

  .b1-giant-logo-medallion {
    width: 460px;
    height: 460px;
    border-radius: 50%;
    background: #0b0806;
    border: 10px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    flex-shrink: 0;
  }
  .b1-giant-logo-medallion::before {
    content: '';
    position: absolute;
    inset: 12px;
    border: 3.5px solid #fef08a;
    border-radius: 50%;
    opacity: 0.9;
    pointer-events: none;
    z-index: 4;
  }
  .b1-giant-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .b1-brand-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 114px;
    font-weight: 900;
    letter-spacing: 15px;
    line-height: 1.08;
    color: #fef9c3;
    text-shadow: 0 6px 18px rgba(0, 0, 0, 0.95), 0 0 28px rgba(251, 191, 36, 0.45);
    text-transform: uppercase;
    margin-top: 10px;
    margin-bottom: 34px;
    position: relative;
    z-index: 4;
  }

  .b1-brand-tagline-clean {
    display: inline-flex;
    align-items: center;
    gap: 22px;
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 46px;
    font-style: italic;
    font-weight: 700;
    letter-spacing: 2.5px;
    color: #fde047;
    text-shadow: 0 4px 14px rgba(0,0,0,0.95);
    margin-bottom: 24px;
  }
  .b1-brand-tagline-clean .diamond {
    color: #fbbf24;
    font-style: normal;
    font-size: 30px;
  }

  .b1-brand-subline {
    display: inline-flex;
    align-items: center;
    gap: 20px;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: 6px;
    color: rgba(255, 255, 255, 0.9);
    text-transform: uppercase;
    text-shadow: 0 4px 14px rgba(0,0,0,0.95);
  }

  .b1-mid-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 78%;
    gap: 28px;
    z-index: 10;
  }
  .b1-mid-line {
    flex: 1;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #fbbf24, transparent);
  }
  .b1-mid-ornament {
    font-size: 36px;
    color: #fde047;
    letter-spacing: 14px;
  }

  /* Monumental Centered Main QR Section (Lower Half of Board 1) */
  .b1-qr-monument {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    width: 100%;
    z-index: 10;
    gap: 38px;
  }

  .b1-scan-header {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 48px;
    font-weight: 900;
    letter-spacing: 10px;
    color: #fde047;
    text-transform: uppercase;
    text-shadow: 0 4px 12px rgba(0,0,0,0.95);
  }

  .b1-qr-frame-outer {
    position: relative;
    padding: 36px;
    border-radius: 48px;
    background: radial-gradient(circle at center, rgba(251, 191, 36, 0.22), rgba(11, 8, 6, 0.98));
    border: 4px solid rgba(251, 191, 36, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .qr-corner-bracket {
    position: absolute;
    width: 76px;
    height: 76px;
    pointer-events: none;
    z-index: 10;
  }
  .b-tl { top: -18px; left: -18px; border-top: 8px solid #fde047; border-left: 8px solid #fde047; border-top-left-radius: 18px; }
  .b-tr { top: -18px; right: -18px; border-top: 8px solid #fde047; border-right: 8px solid #fde047; border-top-right-radius: 18px; }
  .b-bl { bottom: -18px; left: -18px; border-bottom: 8px solid #fde047; border-left: 8px solid #fde047; border-bottom-left-radius: 18px; }
  .b-br { bottom: -18px; right: -18px; border-bottom: 8px solid #fde047; border-right: 8px solid #fde047; border-bottom-right-radius: 18px; }

  .b1-qr-white-pad {
    width: 920px;
    height: 920px;
    background: #ffffff;
    border-radius: 36px;
    padding: 36px;
    border: 8px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .b1-qr-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
  }
  .b1-qr-center-disc {
    position: absolute;
    width: 204px;
    height: 204px;
    border-radius: 50%;
    background: #0b0806;
    border: 7px solid #fbbf24;
    box-shadow: 0 0 0 5px #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    z-index: 5;
  }
  .b1-qr-center-disc::before {
    content: '';
    position: absolute;
    inset: 6px;
    border: 2.5px solid #fef08a;
    border-radius: 50%;
    opacity: 0.9;
    pointer-events: none;
    z-index: 6;
  }
  .b1-qr-center-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .b1-qr-caption-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    margin-top: 6px;
  }
  .b1-qr-invite-quote {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 50px;
    font-style: italic;
    font-weight: 700;
    color: #ffffff;
    text-shadow: 0 4px 16px rgba(0,0,0,0.95);
  }
  .b1-qr-sub-instruction {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 32px;
    font-weight: 800;
    letter-spacing: 6px;
    color: #fde047;
    text-transform: uppercase;
  }
</style>
</head>
<body>
  ${cornersHtml}

  <!-- 1. GIANT CENTER LOGO + BRAND NAME + TAGLINE -->
  <div class="b1-brand-hero">
    <div class="b1-kicker-pill">
      <span>✦</span>
      <span>OFFICIAL PLATFORM LAUNCH</span>
      <span>✦</span>
    </div>

    <div class="b1-giant-crest-row">
      <div class="b1-wing">
        <div class="b1-wing-line"></div>
        <div class="b1-wing-diamond">✦</div>
      </div>
      <div class="b1-logo-halo-wrap">
        <div class="b1-giant-logo-medallion">
          <img src="data:image/png;base64,${logoBase64}" class="b1-giant-logo-img" alt="Healing Milestones Logo" />
        </div>
      </div>
      <div class="b1-wing right">
        <div class="b1-wing-diamond">✦</div>
        <div class="b1-wing-line"></div>
      </div>
    </div>

    <div class="b1-brand-title">HEALING MILESTONES</div>
    <div class="b1-brand-tagline-clean">
      <span class="diamond">✦</span>
      <span>Every Step Forward is a Milestone</span>
      <span class="diamond">✦</span>
    </div>
    <div class="b1-brand-subline">
      <span>Celebrate Hope • Share Your Journey • Heal Together</span>
    </div>
  </div>

  <!-- 2. ROYAL DIVIDER -->
  <div class="b1-mid-divider">
    <div class="b1-mid-line"></div>
    <div class="b1-mid-ornament">✦ ✦ ✦</div>
    <div class="b1-mid-line"></div>
  </div>

  <!-- 3. MONUMENTAL MAIN QR CODE SHOWCASE -->
  <div class="b1-qr-monument">
    <div class="b1-scan-header">✦ SCAN TO VISIT HEALING MILESTONES ✦</div>

    <div class="b1-qr-frame-outer">
      <div class="qr-corner-bracket b-tl"></div>
      <div class="qr-corner-bracket b-tr"></div>
      <div class="qr-corner-bracket b-bl"></div>
      <div class="qr-corner-bracket b-br"></div>
      <div class="b1-qr-white-pad">
        <img src="${launchQrDataUrl}" class="b1-qr-img" alt="Main QR Code" />
        <div class="b1-qr-center-disc">
          <img src="data:image/png;base64,${logoBase64}" class="b1-qr-center-logo-img" alt="Healing Milestones App Logo" />
        </div>
      </div>
    </div>

    <div class="b1-qr-caption-group">
      <div class="b1-qr-invite-quote">“Your story can light the way for someone else.”</div>
      <div class="b1-qr-sub-instruction">Point your smartphone camera at the QR code to explore live</div>
    </div>
  </div>

  <!-- 4. HIGH-VISIBILITY FOOTER (CLEAR OF CORNERS) -->
  <div class="footer-unit">
    <div class="footer-quote">“Nurturing hope and positivity, one milestone at a time.”</div>
    <div class="footer-web-tag">✦ HEALINGMILESTONES.IN ✦</div>
  </div>
</body>
</html>`;

  // =========================================================================
  // BOARD 2: BRAND HEADER + 6 FEATURES IN OPEN LEFT-RIGHT ICON PATTERN
  // (No fake brand name, no rectangular cards, no bottom mini-QR box!)
  // =========================================================================
  const board2Html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  ${sharedCss}

  /* Brand Header on Board 2 — Anchored on HEALING MILESTONES */
  .b2-header-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
    z-index: 10;
  }
  .b2-crest-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 36px;
    width: 100%;
    position: relative;
  }
  .b2-wing-line {
    width: 480px;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #fbbf24 60%, #fef08a 100%);
    z-index: 3;
  }
  .b2-wing-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 40%, transparent 100%);
  }
  .b2-logo-halo-wrap {
    width: 310px;
    height: 310px;
    margin: -55px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(251, 191, 36, 0.62) 0%,
      rgba(251, 191, 36, 0.45) 45%,
      rgba(251, 191, 36, 0.18) 57%,
      rgba(251, 191, 36, 0.05) 66%,
      transparent 74%
    );
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    flex-shrink: 0;
    z-index: 2;
  }
  .b2-logo-disc {
    width: 200px;
    height: 200px;
    border-radius: 50%;
    background: #0b0806;
    border: 7px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    flex-shrink: 0;
  }
  .b2-logo-disc::before {
    content: '';
    position: absolute;
    inset: 8px;
    border: 2.5px solid #fef08a;
    border-radius: 50%;
    opacity: 0.85;
    pointer-events: none;
  }
  .b2-logo-img { width: 100%; height: 100%; object-fit: cover; }

  .b2-brand-name {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 86px;
    font-weight: 900;
    letter-spacing: 12px;
    color: #fef9c3;
    text-shadow: 0 6px 18px rgba(0, 0, 0, 0.95), 0 0 24px rgba(251, 191, 36, 0.45);
    margin-top: 20px;
    position: relative;
    z-index: 4;
  }
  .b2-brand-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 40px;
    font-style: italic;
    font-weight: 700;
    color: #fde047;
    letter-spacing: 2.5px;
    margin-top: 8px;
    text-shadow: 0 2px 12px rgba(0,0,0,0.9);
  }

  .b2-section-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
    width: 100%;
    margin-top: 96px;
  }
  .b2-sec-line {
    flex: 1;
    height: 3px;
    background: linear-gradient(90deg, transparent, #fbbf24 85%, #fef08a 100%);
  }
  .b2-sec-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 15%, transparent 100%);
  }
  .b2-sec-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 900;
    letter-spacing: 8px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 2px 14px rgba(0,0,0,0.9);
    white-space: nowrap;
  }

  /* Open Cardless Left-Right Alternating Feature Showcase */
  .zigzag-features-container {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 100%;
    flex: 1;
    margin: 56px 0 88px 0;
    padding: 0 24px;
    z-index: 10;
  }

  .feature-lr-row {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 54px;
    width: 100%;
    position: relative;
  }
  .feature-lr-row.right-pattern {
    flex-direction: row-reverse;
    text-align: right;
  }

  /* Glowing Royal Circular Icon Medallion with Pure Mathematical Radial Halo */
  .feature-icon-medallion {
    width: 192px;
    height: 192px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #271c12 0%, #0b0806 75%);
    border: 6px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    flex-shrink: 0;
    z-index: 2;
  }
  .feature-icon-medallion::after {
    content: '';
    position: absolute;
    inset: -52px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(251, 191, 36, 0.48) 0%,
      rgba(251, 191, 36, 0.32) 44%,
      rgba(251, 191, 36, 0.12) 58%,
      rgba(251, 191, 36, 0.03) 68%,
      transparent 75%
    );
    pointer-events: none;
    z-index: -1;
  }
  .feature-icon-medallion::before {
    content: '';
    position: absolute;
    inset: 9px;
    border: 2.5px solid rgba(254, 240, 138, 0.78);
    border-radius: 50%;
    pointer-events: none;
  }
  .feature-icon-medallion svg {
    width: 108px;
    height: 108px;
    stroke: #fde047;
    fill: none;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .feature-connector {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }
  .feature-connector-line {
    width: 72px;
    height: 3.5px;
    background: linear-gradient(90deg, #fbbf24, #fef08a);
    box-shadow: 0 0 12px rgba(251, 191, 36, 0.65);
  }
  .feature-connector-diamond {
    font-size: 28px;
    color: #fde047;
    text-shadow: 0 0 12px rgba(251, 191, 36, 0.85);
  }

  .feature-text-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 1460px;
  }
  .feature-lr-row.right-pattern .feature-text-content {
    align-items: flex-end;
  }

  .feature-title-row {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .feature-lr-row.right-pattern .feature-title-row {
    flex-direction: row-reverse;
  }

  .feature-heading {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 56px;
    font-weight: 900;
    letter-spacing: 5px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 4px 14px rgba(0,0,0,0.95), 0 0 24px rgba(251, 191, 36, 0.40);
  }
  .feature-badge-pill {
    padding: 6px 24px;
    border-radius: 30px;
    border: 2px solid #fbbf24;
    background: rgba(251, 191, 36, 0.14);
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #fde047;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .feature-description {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 38px;
    font-weight: 700;
    line-height: 1.32;
    color: #fde047;
    letter-spacing: 1px;
    text-shadow: 0 3px 10px rgba(0,0,0,0.95);
  }

  /* Subtle Open Filigree Divider Between Left-Right Rows */
  .zigzag-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 82%;
    margin: 0 auto;
    gap: 20px;
    opacity: 0.75;
  }
  .zigzag-divider-line {
    flex: 1;
    height: 2px;
    background: linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.55), transparent);
  }
  .zigzag-divider-star {
    font-size: 22px;
    color: #fbbf24;
  }
</style>
</head>
<body>
  ${cornersHtml}

  <!-- 1. BRAND HEADER (HEALING MILESTONES) -->
  <div class="b2-header-unit">
    <div class="b2-crest-row">
      <div class="b2-wing-line"></div>
      <div class="b2-logo-halo-wrap">
        <div class="b2-logo-disc">
          <img src="data:image/png;base64,${logoBase64}" class="b2-logo-img" alt="Healing Milestones Logo" />
        </div>
      </div>
      <div class="b2-wing-line right"></div>
    </div>
    <div class="b2-brand-name">HEALING MILESTONES</div>
    <div class="b2-brand-tagline">✦ Every Step Forward is a Milestone ✦</div>

    <div class="b2-section-banner">
      <div class="b2-sec-line"></div>
      <div class="b2-sec-title">✦ EXPLORE OUR COMPLETE ECOSYSTEM ✦</div>
      <div class="b2-sec-line right"></div>
    </div>
  </div>

  <!-- 2. SIX FEATURES IN OPEN LEFT-RIGHT ALTERNATING ICON PATTERN (NO CARDS!) -->
  <div class="zigzag-features-container">

    <!-- ITEM 1: LEFT ICON -> RIGHT TEXT -->
    <div class="feature-lr-row left-pattern">
      <div class="feature-icon-medallion">
        <!-- Heart + Audio/Story Book Icon -->
        <svg viewBox="0 0 64 64">
          <path d="M32 54 C32 54 10 40 10 23 C10 15 16 10 23 10 C27.5 10 30.5 12.5 32 15.5 C33.5 12.5 36.5 10 41 10 C48 10 54 15 54 23 C54 40 32 54 32 54 Z" fill="rgba(251,191,36,0.18)"/>
          <path d="M22 29 L22 35 M27 24 L27 40 M32 20 L32 44 M37 24 L37 40 M42 29 L42 35" stroke="#ffffff" stroke-width="2.8"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-line"></div>
        <div class="feature-connector-diamond">✦</div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">STORIES OF HOPE</div>
          <div class="feature-badge-pill">READ &amp; LISTEN</div>
        </div>
        <div class="feature-description">Real recovery breakthroughs &amp; soothing audio journeys to lift your spirit</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ITEM 2: LEFT TEXT <- RIGHT ICON -->
    <div class="feature-lr-row right-pattern">
      <div class="feature-icon-medallion">
        <!-- Quill & Privacy Shield Icon -->
        <svg viewBox="0 0 64 64">
          <path d="M32 8 L50 15 L50 31 C50 44 42 52 32 56 C22 52 14 44 14 31 L14 15 Z" fill="rgba(251,191,36,0.18)"/>
          <path d="M24 38 L40 22 M34 22 L40 22 L40 28" stroke="#ffffff" stroke-width="2.6"/>
          <path d="M22 42 L30 42" stroke="#fde047" stroke-width="2.6"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-diamond">✦</div>
        <div class="feature-connector-line"></div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">SHARE YOUR JOURNEY</div>
          <div class="feature-badge-pill">100% ANONYMOUS OPTION</div>
        </div>
        <div class="feature-description">Inspire others openly or completely anonymously through guided storytelling</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ITEM 3: LEFT ICON -> RIGHT TEXT -->
    <div class="feature-lr-row left-pattern">
      <div class="feature-icon-medallion">
        <!-- Blooming Gratitude Tree Icon -->
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="24" r="14" fill="rgba(251,191,36,0.18)"/>
          <circle cx="22" cy="29" r="9" fill="rgba(251,191,36,0.15)"/>
          <circle cx="42" cy="29" r="9" fill="rgba(251,191,36,0.15)"/>
          <path d="M32 54 L32 30 M32 40 L25 33 M32 37 L39 30 M22 54 L42 54" stroke="#ffffff" stroke-width="2.8"/>
          <circle cx="32" cy="18" r="2.5" fill="#fde047"/>
          <circle cx="23" cy="26" r="2.2" fill="#fde047"/>
          <circle cx="41" cy="26" r="2.2" fill="#fde047"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-line"></div>
        <div class="feature-connector-diamond">✦</div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">GRATITUDE TREE</div>
          <div class="feature-badge-pill">DAILY MINDFULNESS</div>
        </div>
        <div class="feature-description">Plant daily moments of gratitude and watch your personal tree bloom leaf by leaf</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ITEM 4: LEFT TEXT <- RIGHT ICON -->
    <div class="feature-lr-row right-pattern">
      <div class="feature-icon-medallion">
        <!-- Time Capsule Hourglass & Lock Icon -->
        <svg viewBox="0 0 64 64">
          <path d="M18 12 L46 12 M18 52 L46 52" stroke="#ffffff" stroke-width="3"/>
          <path d="M21 12 C21 24 32 28 32 32 C32 36 21 40 21 52 L43 52 C43 40 32 36 32 32 C32 28 43 24 43 12 Z" fill="rgba(251,191,36,0.18)"/>
          <circle cx="32" cy="23" r="3" fill="#fde047"/>
          <path d="M26 48 L38 48" stroke="#fde047" stroke-width="3"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-diamond">✦</div>
        <div class="feature-connector-line"></div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">TIME-LOCKED CAPSULES</div>
          <div class="feature-badge-pill">FUTURE MILESTONES</div>
        </div>
        <div class="feature-description">Seal private letters, photos &amp; voice notes to unlock on a future celebration date</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ITEM 5: LEFT ICON -> RIGHT TEXT -->
    <div class="feature-lr-row left-pattern">
      <div class="feature-icon-medallion">
        <!-- HM Connect Care Network Icon -->
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="20" r="7" fill="rgba(251,191,36,0.25)"/>
          <circle cx="17" cy="43" r="6" fill="rgba(251,191,36,0.22)"/>
          <circle cx="47" cy="43" r="6" fill="rgba(251,191,36,0.22)"/>
          <path d="M27 25 L20 38 M37 25 L44 38 M23 43 L41 43" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="32" cy="35" r="3.5" fill="#fde047"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-line"></div>
        <div class="feature-connector-diamond">✦</div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">HM CONNECT CIRCLE</div>
          <div class="feature-badge-pill">FAMILY &amp; DOCTORS</div>
        </div>
        <div class="feature-description">Link loved ones, caregivers &amp; doctors with live wellness updates &amp; care alerts</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ITEM 6: LEFT TEXT <- RIGHT ICON -->
    <div class="feature-lr-row right-pattern">
      <div class="feature-icon-medallion">
        <!-- Medical Vault & Vital Trend Pulse Icon -->
        <svg viewBox="0 0 64 64">
          <rect x="12" y="14" width="40" height="36" rx="6" fill="rgba(251,191,36,0.18)"/>
          <path d="M18 34 L25 34 L29 24 L35 42 L39 31 L46 31" stroke="#ffffff" stroke-width="2.8"/>
          <path d="M32 18 L32 23 M29.5 20.5 L34.5 20.5" stroke="#fde047" stroke-width="2.5"/>
        </svg>
      </div>
      <div class="feature-connector">
        <div class="feature-connector-diamond">✦</div>
        <div class="feature-connector-line"></div>
      </div>
      <div class="feature-text-content">
        <div class="feature-title-row">
          <div class="feature-heading">MEDICAL VAULT &amp; WEB SYNC</div>
          <div class="feature-badge-pill">SMART HEALTH RECORDS</div>
        </div>
        <div class="feature-description">Organize lab trends, prescriptions &amp; cast your health vault to any big screen</div>
      </div>
    </div>

  </div>

  <!-- 3. HIGH-VISIBILITY FOOTER (CLEAR OF CORNERS, NO MINI QR BOX!) -->
  <div class="footer-unit">
    <div class="footer-quote">“Nurturing hope and positivity, one milestone at a time.”</div>
    <div class="footer-web-tag">✦ HEALINGMILESTONES.IN • WEB LIVE &amp; MOBILE APP COMING SOON ✦</div>
  </div>
</body>
</html>`;

  const tempHtml1 = path.join(__dirname, 'temp_easel_board_1.html');
  const tempHtml2 = path.join(__dirname, 'temp_easel_board_2.html');
  fs.writeFileSync(tempHtml1, board1Html);
  fs.writeFileSync(tempHtml2, board2Html);

  const outPublic1 = path.join(outputDir, 'EASEL_BOARD_1_THE_MISSION_AND_QR.png');
  const outArtifact1 = path.join(artifactDir, 'EASEL_BOARD_1_THE_MISSION_AND_QR.png');

  const outPublic2 = path.join(outputDir, 'EASEL_BOARD_2_ECOSYSTEM_SHOWCASE.png');
  const outArtifact2 = path.join(artifactDir, 'EASEL_BOARD_2_ECOSYSTEM_SHOWCASE.png');

  // Render 300 DPI (7200 x 10800 px) Master PNGs for Board 1 & Board 2
  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=3 --window-size=2400,3600 --screenshot="${outPublic1}" "file://${tempHtml1}"`, { stdio: 'inherit' });
  fs.copyFileSync(outPublic1, outArtifact1);

  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=3 --window-size=2400,3600 --screenshot="${outPublic2}" "file://${tempHtml2}"`, { stdio: 'inherit' });
  fs.copyFileSync(outPublic2, outArtifact2);

  fs.unlinkSync(tempHtml1);
  fs.unlinkSync(tempHtml2);

  // Build Combined 2-Page Print-Ready PDF (Exact 24 x 36 Inches / 2 x 3 Feet per page @ Lossless 300 DPI)
  const outCombinedPdfPublic = path.join(outputDir, 'EASEL_BOARDS_1_AND_2_COMBINED_2x3_FEET.pdf');
  const outCombinedPdfArtifact = path.join(artifactDir, 'EASEL_BOARDS_1_AND_2_COMBINED_2x3_FEET.pdf');
  const swiftScriptPath = path.join(__dirname, 'temp_build_pdf.swift');
  const swiftCode = `
import Foundation
import CoreGraphics

let paths = [
  "${outPublic1}",
  "${outPublic2}"
]
let outUrl = URL(fileURLWithPath: "${outCombinedPdfPublic}")

var mediaBox = CGRect(x: 0, y: 0, width: 1728, height: 2592) // 24 x 36 inches at 72 pt/inch
guard let consumer = CGDataConsumer(url: outUrl as CFURL),
      let pdfContext = CGContext(consumer: consumer, mediaBox: &mediaBox, nil) else {
  fatalError("Could not create PDF context")
}

for p in paths {
  guard let dataProvider = CGDataProvider(filename: p),
        let cgImage = CGImage(pngDataProviderSource: dataProvider, decode: nil, shouldInterpolate: true, intent: .defaultIntent) else {
    fatalError("Could not load PNG: \\(p)")
  }
  pdfContext.beginPDFPage(nil)
  pdfContext.interpolationQuality = .high
  pdfContext.draw(cgImage, in: mediaBox)
  pdfContext.endPDFPage()
}
pdfContext.closePDF()
`;
  fs.writeFileSync(swiftScriptPath, swiftCode);
  execSync(`swift "${swiftScriptPath}"`, { stdio: 'inherit' });
  fs.copyFileSync(outCombinedPdfPublic, outCombinedPdfArtifact);
  fs.unlinkSync(swiftScriptPath);

  console.log('Successfully rendered Ultra-High-Resolution 300 DPI (7200 x 10800 px) Twin Boards & Combined 2-Page PDF!');
}

renderTwinEaselBoards().catch(err => {
  console.error(err);
  process.exit(1);
});
