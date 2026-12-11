const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderLandscapePosters() {
  const logoPath = path.join(__dirname, 'public/logo.png');
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  const gvBase64 = fs.readFileSync(path.join(__dirname, 'fonts/GreatVibes.ttf')).toString('base64');
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');
  const psBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PinyonScript.ttf')).toString('base64');

  // Infinite-Resolution Vector SVG Start QR (Error Correction H for central disc)
  const startUrl = 'https://healingmilestones.in/q/start';
  const startQrSvg = await QRCode.toString(startUrl, {
    type: 'svg',
    margin: 1,
    errorCorrectionLevel: 'H',
    color: { dark: '#0a0a0a', light: '#ffffff' }
  });
  const startQrDataUrl = `data:image/svg+xml;base64,${Buffer.from(startQrSvg).toString('base64')}`;

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const artifactDir = '/Users/aviraldixit/.gemini/antigravity/brain/c46e5759-a13b-4cdf-a016-1ddf31424f36';
  const outputDir = path.join(__dirname, 'public/qr_codes_for_print');

  const sharedFontStyles = `
    @font-face { font-family: 'GreatVibesLocal'; src: url('data:font/ttf;base64,${gvBase64}') format('truetype'); }
    @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }
    @font-face { font-family: 'PinyonLocal'; src: url('data:font/ttf;base64,${psBase64}') format('truetype'); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    .cap-a {
      font-family: 'PinyonLocal', cursive;
      font-size: 1.15em;
      display: inline-block;
      vertical-align: baseline;
      margin-right: -2px;
    }
  `;

  // =========================================================================
  // 1. DARK LUXURY LANDSCAPE POSTER (10 x 8 INCH = 3000 x 2400 PX @ 300 DPI)
  // =========================================================================
  const darkLandscapeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>The Wedding Quest - Start Page Poster (Dark Luxury Landscape)</title>
<style>
  ${sharedFontStyles}
  body {
    width: 3000px;
    height: 2400px;
    background: #050403;
    background-image: 
      radial-gradient(circle at 50% 12%, rgba(180, 83, 9, 0.18) 0%, transparent 50%),
      radial-gradient(circle at 22% 50%, rgba(120, 53, 15, 0.16) 0%, transparent 55%),
      radial-gradient(circle at 78% 55%, rgba(146, 64, 14, 0.15) 0%, transparent 55%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 136px 215px 148px 215px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    position: relative;
    overflow: hidden;
  }

  /* Royal Double Poster Border with Generous Corner Padding */
  .poster-outer-border {
    position: absolute;
    inset: 46px 54px;
    border: 6px solid #fbbf24;
    border-radius: 32px;
    pointer-events: none;
    box-shadow: inset 0 0 25px rgba(251, 191, 36, 0.35), 0 0 25px rgba(251, 191, 36, 0.35);
  }
  .poster-inner-border {
    position: absolute;
    inset: 66px 74px;
    border: 2.5px solid #fef08a;
    border-radius: 24px;
    opacity: 0.85;
    pointer-events: none;
  }

  /* Corner Flourishes Nestled Cleanly in Inner Border Corners */
  .corner-flourish {
    position: absolute;
    width: 82px;
    height: 82px;
    opacity: 1;
    pointer-events: none;
    z-index: 5;
  }
  .c-tl { top: 76px; left: 84px; }
  .c-tr { top: 76px; right: 84px; transform: scaleX(-1); }
  .c-bl { bottom: 76px; left: 84px; transform: scaleY(-1); }
  .c-br { bottom: 76px; right: 84px; transform: scale(-1, -1); }

  /* Section 1: Centered Heraldic Brand Crest with Wings */
  .header-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    margin-top: 0;
    margin-bottom: 0;
    z-index: 10;
  }
  .crest-wings-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
    width: 100%;
  }
  .crest-wing-line {
    width: 380px;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #fbbf24 60%, #fef08a 100%);
  }
  .crest-wing-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 40%, transparent 100%);
  }
  .crest-logo-disc {
    width: 148px;
    height: 148px;
    border-radius: 50%;
    background: #0b0806;
    border: 6px solid #fbbf24;
    box-shadow: 0 0 45px rgba(251, 191, 36, 0.85), inset 0 0 20px rgba(251, 191, 36, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    flex-shrink: 0;
  }
  .crest-logo-disc::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 2px solid #fef08a;
    border-radius: 50%;
    opacity: 0.85;
    pointer-events: none;
  }
  .crest-logo-img { width: 100%; height: 100%; object-fit: cover; }
  .crest-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 60px;
    font-weight: 800;
    letter-spacing: 10px;
    color: #ffffff;
    margin-top: 8px;
    text-shadow: 0 0 25px rgba(251, 191, 36, 0.65);
  }
  .crest-subline {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 33px;
    font-style: italic;
    letter-spacing: 3px;
    color: #fde047;
    margin-top: 5px;
    text-shadow: 0 0 14px rgba(253, 224, 71, 0.5);
  }
  .crest-subline span.diamond { font-size: 22px; font-style: normal; color: #fbbf24; }

  .header-divider-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 58%;
    margin-top: 12px;
    margin-bottom: 0;
  }
  .h-line { flex: 1; height: 2.5px; background: linear-gradient(90deg, transparent, #fbbf24, transparent); }
  .h-diamond { margin: 0 22px; font-size: 22px; color: #fde047; }

  /* 2-Column Main Split - Generous Top & Bottom Cushion from Header & Footer */
  .main-columns-container {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    justify-content: space-between;
    gap: 64px;
    width: 100%;
    flex: 1;
    margin: 68px 0 56px 0;
    z-index: 10;
  }

  /* Left Column: Balanced Vertical Rhythm & Extra Left Clearance for Calligraphy Swash */
  .left-column {
    flex: 1.2;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 36px 6px 0 14px;
  }

  .hero-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
  }
  .celebrating-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 800;
    letter-spacing: 10px;
    color: #fde047;
    text-transform: uppercase;
    margin-bottom: 18px;
    text-shadow: 0 0 22px rgba(251, 191, 36, 0.75);
  }
  .couple-names-calligraphy {
    font-family: 'GreatVibesLocal', cursive;
    font-size: 224px;
    line-height: 1.08;
    background: linear-gradient(180deg, #ffffff 0%, #fef08a 35%, #fbbf24 75%, #f59e0b 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 6px 18px rgba(0,0,0,0.95)) drop-shadow(0 0 30px rgba(251, 191, 36, 0.55));
    margin: 10px 0 28px 0;
    white-space: nowrap;
    text-align: center;
    width: 100%;
  }
  
  /* Clean Cardless Typography for The Wedding Quest */
  .quest-royal-cartouche {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 16px 0 10px 0;
    width: 100%;
  }
  .quest-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 54px;
    font-weight: 900;
    letter-spacing: 8px;
    color: #fde047;
    text-transform: uppercase;
    text-shadow: 0 0 24px rgba(251, 191, 36, 0.85), 0 4px 12px rgba(0,0,0,0.9);
  }
  .quest-sub-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 36px;
    color: #ffffff;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.95);
  }

  .steps-section-wrapper {
    display: flex;
    flex-direction: column;
    gap: 28px;
    width: 100%;
  }

  .steps-header-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    width: 100%;
    margin-bottom: 4px;
  }
  .steps-header-line {
    flex: 1;
    height: 2.5px;
    background: linear-gradient(90deg, transparent, #fbbf24 85%, #fef08a 100%);
  }
  .steps-header-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 15%, transparent 100%);
  }
  .steps-header-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #fde047;
    text-transform: uppercase;
    white-space: nowrap;
    text-shadow: 0 0 18px rgba(251, 191, 36, 0.75), 0 2px 8px rgba(0,0,0,0.9);
  }

  /* 3 Substantial Step Boxes with High Readability and Balanced Spacing */
  .steps-column-container {
    display: flex;
    flex-direction: column;
    gap: 30px;
    width: 100%;
  }

  .step-card-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(16, 12, 9, 0.95);
    border: 3px solid #fbbf24;
    border-radius: 26px;
    padding: 32px 44px;
    min-height: 192px;
    box-shadow: 0 12px 35px rgba(0,0,0,0.85), inset 0 0 18px rgba(251, 191, 36, 0.12);
  }
  .step-card-left {
    display: flex;
    align-items: center;
    gap: 32px;
  }
  .step-num-badge {
    width: 102px;
    height: 102px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 60%, #b45309 100%);
    border: 4.5px solid #ffffff;
    box-shadow: 0 6px 22px rgba(245, 158, 11, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 50px;
    font-weight: 900;
    color: #ffffff;
    flex-shrink: 0;
    text-shadow: 0 2px 5px rgba(0,0,0,0.7);
  }
  .step-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 46px;
    font-weight: 800;
    letter-spacing: 2.5px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 2px 8px rgba(0,0,0,0.8);
  }
  .step-card-flourish {
    font-size: 28px;
    color: #fde047;
    opacity: 0.9;
  }

  /* Right Column: Architectural Framed QR Card with Generous Inner Cushion */
  .right-column-card {
    flex: 1.08;
    background: #0b0806;
    border: 3px solid rgba(251, 191, 36, 0.65);
    border-radius: 38px;
    padding: 42px 48px 44px 48px;
    box-shadow: 
      0 25px 70px rgba(0, 0, 0, 0.92),
      0 0 40px rgba(251, 191, 36, 0.20);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    text-align: center;
    position: relative;
  }

  /* Top Cartouche Pill */
  .scan-call-cartouche {
    background: #140f0b;
    border: 2.5px solid #fbbf24;
    border-radius: 32px;
    padding: 14px 48px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.6);
    margin-bottom: 6px;
  }
  .scan-call-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 5px;
    color: #fde047;
    text-transform: uppercase;
    text-shadow: 0 0 12px rgba(251, 191, 36, 0.6);
  }

  /* QR Frame with HUD Golden Corner Brackets */
  .qr-frame-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 8px 0 10px 0;
  }
  .qr-corner-bracket {
    position: absolute;
    width: 46px;
    height: 46px;
    pointer-events: none;
    z-index: 10;
  }
  .b-tl { top: -14px; left: -14px; border-top: 6px solid #fbbf24; border-left: 6px solid #fbbf24; }
  .b-tr { top: -14px; right: -14px; border-top: 6px solid #fbbf24; border-right: 6px solid #fbbf24; }
  .b-bl { bottom: -14px; left: -14px; border-bottom: 6px solid #fbbf24; border-left: 6px solid #fbbf24; }
  .b-br { bottom: -14px; right: -14px; border-bottom: 6px solid #fbbf24; border-right: 6px solid #fbbf24; }

  .start-qr-pad {
    width: 880px;
    height: 880px;
    background: #ffffff;
    border-radius: 28px;
    padding: 32px;
    box-shadow: 
      0 0 75px rgba(251, 191, 36, 0.50),
      0 20px 60px rgba(0, 0, 0, 0.95);
    border: 6px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .start-qr-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
  }

  /* Reference-Accurate Central Disc with HM QUEST Typography */
  .qr-center-disc {
    position: absolute;
    width: 184px;
    height: 184px;
    border-radius: 50%;
    background: #0b0806;
    border: 5.5px solid #fbbf24;
    box-shadow: 0 0 35px rgba(251, 191, 36, 0.9), 0 6px 20px rgba(0,0,0,0.85);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 5;
  }
  .disc-monogram {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 52px;
    font-weight: 900;
    color: #fde047;
    letter-spacing: 3px;
    line-height: 1;
    text-shadow: 0 0 10px rgba(251, 191, 36, 0.7);
  }
  .disc-divider {
    width: 64px;
    height: 2.5px;
    background: #fbbf24;
    margin: 4px 0 3px 0;
  }
  .disc-sub {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 17px;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: 3.5px;
    text-transform: uppercase;
  }

  /* Below QR Text - Highly legible with generous breathing room */
  .qr-instructions-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    width: 100%;
  }
  .qr-prompt-primary {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 38px;
    font-style: italic;
    font-weight: 700;
    color: #fde047;
    letter-spacing: 1px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.9);
  }
  .qr-prompt-secondary {
    font-size: 25px;
    font-weight: 500;
    color: #e2e8f0;
    letter-spacing: 1px;
    text-shadow: 0 2px 8px rgba(0,0,0,0.9);
  }
  .direct-url-pill {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    background: transparent;
    border: none;
    padding: 8px 0;
    margin-top: 6px;
  }
  .direct-url-pill span {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 29px;
    font-weight: 800;
    letter-spacing: 3.5px;
    color: #fde047;
    text-shadow: 0 0 14px rgba(251, 191, 36, 0.5);
  }

  /* Full-Width Footer Unit - Clean Cardless Style */
  .footer-unit {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 10px 16px 0 16px;
    background: transparent;
    border: none;
    border-top: 2px solid rgba(251, 191, 36, 0.45);
    margin-top: 0;
    z-index: 10;
  }
  .footer-quote {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 31px;
    font-style: italic;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 1.2px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.9);
  }
  .footer-web-tag {
    display: flex;
    align-items: center;
    gap: 16px;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 3.5px;
    color: #fde047;
    text-shadow: 0 0 14px rgba(251, 191, 36, 0.6);
  }
</style>
</head>
<body>

  <!-- Royal Poster Borders -->
  <div class="poster-outer-border"></div>
  <div class="poster-inner-border"></div>

  <!-- 4 Corner Flourishes -->
  <svg class="corner-flourish c-tl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-tr" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-bl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-br" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>

  <!-- Top Header: Previous Centered Heraldic Crest with Wings -->
  <div class="header-unit">
    <div class="crest-wings-row">
      <div class="crest-wing-line"></div>
      <div class="crest-logo-disc">
        <img src="data:image/png;base64,${logoBase64}" class="crest-logo-img" alt="Healing Milestones Logo" />
      </div>
      <div class="crest-wing-line right"></div>
    </div>
    <div class="crest-title">HEALING MILESTONES</div>
    <div class="crest-subline">
      <span class="diamond">❖</span>
      <span>Celebrate Love • Track Your Health</span>
      <span class="diamond">❖</span>
    </div>
    <div class="header-divider-bar">
      <div class="h-line"></div>
      <span class="h-diamond">✦</span>
      <div class="h-line"></div>
    </div>
  </div>

  <!-- Main 2-Column Section -->
  <div class="main-columns-container">
    
    <!-- Left Column: Couple Hero + HOW TO PLAY + 3 Bold Step Boxes -->
    <div class="left-column">
      
      <!-- Top Part: Couple Hero (One Side Only) -->
      <div class="hero-block">
        <div class="celebrating-tag">Celebrating The Wedding Of</div>
        <div class="couple-names-calligraphy"><span class="cap-a">A</span>nkita &amp; Harshit</div>
        
        <div class="quest-royal-cartouche">
          <div class="quest-title-text">✦ THE WEDDING QUEST ✦</div>
          <div class="quest-sub-tagline">An Interactive Wedding Scavenger Hunt</div>
        </div>
      </div>

      <div class="steps-section-wrapper">
        <div class="steps-header-row">
          <div class="steps-header-line"></div>
          <div class="steps-header-title">✦ HOW TO PLAY ✦</div>
          <div class="steps-header-line right"></div>
        </div>

        <!-- 3 Clean, Punchy Step Boxes (Titles Only, Generous Heights) -->
        <div class="steps-column-container">
          
          <!-- Step 1 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">1</div>
              <div class="step-title-text">Join Your Side</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

          <!-- Step 2 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">2</div>
              <div class="step-title-text">Solve The Riddles</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

          <!-- Step 3 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">3</div>
              <div class="step-title-text">Scan Clues &amp; Win!</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

        </div>
      </div>

    </div>

    <!-- Right Column: Architectural Framed QR Card Enclosure based on User Reference -->
    <div class="right-column-card">
      
      <!-- Cartouche -->
      <div class="scan-call-cartouche">
        <div class="scan-call-text">✦ SCAN TO ENTER &amp; PLAY ✦</div>
      </div>

      <!-- QR Frame with 4 Gold Corner HUD Brackets -->
      <div class="qr-frame-wrapper">
        <div class="qr-corner-bracket b-tl"></div>
        <div class="qr-corner-bracket b-tr"></div>
        <div class="qr-corner-bracket b-bl"></div>
        <div class="qr-corner-bracket b-br"></div>

        <div class="start-qr-pad">
          <img src="${startQrDataUrl}" class="start-qr-img" alt="Start QR Code" />
          <div class="qr-center-disc">
            <div class="disc-monogram">HM</div>
            <div class="disc-divider"></div>
            <div class="disc-sub">QUEST</div>
          </div>
        </div>
      </div>

      <!-- Below QR Text Block -->
      <div class="qr-instructions-block">
        <div class="qr-prompt-primary">Point your smartphone camera to begin instantly</div>
        <div class="qr-prompt-secondary">Instant Riddle Access • Live Scoreboard • No App Download Required</div>
        <div class="direct-url-pill">
          <span style="color:#fde047;">✦</span>
          <span>HEALINGMILESTONES.IN/Q/START</span>
          <span style="color:#fde047;">✦</span>
        </div>
      </div>

    </div>

  </div>

  <!-- Bottom Promo Footer: Clean, No Mini QR, High Contrast -->
  <div class="footer-unit">
    <div class="footer-quote">"Celebrate Love • Cherish Life's Milestones"</div>
    <div class="footer-web-tag">
      <span>✦</span>
      <span>HEALINGMILESTONES.IN</span>
      <span>✦</span>
    </div>
  </div>

</body>
</html>`;

  // =========================================================================
  // 2. ROYAL PEARL IVORY LIGHT LANDSCAPE POSTER (10 x 8 INCH = 3000 x 2400 PX @ 300 DPI)
  // =========================================================================
  const lightLandscapeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>The Wedding Quest - Start Page Poster (Royal Pearl Ivory Landscape)</title>
<style>
  ${sharedFontStyles}
  body {
    width: 3000px;
    height: 2400px;
    background-color: #fffdfa;
    background-image: 
      radial-gradient(circle at 50% 12%, #fef3c7 0%, #fffbeb 40%, #fffdfa 70%),
      radial-gradient(circle at 22% 55%, #fef3c7 0%, #fffbeb 45%, #fffdfa 75%),
      radial-gradient(circle at 78% 55%, #fef3c7 0%, #fffbeb 45%, #fffdfa 75%),
      radial-gradient(circle at 50% 95%, #fef3c7 0%, #fffbeb 40%, #fffdfa 70%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 136px 215px 148px 215px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    position: relative;
    overflow: hidden;
  }

  /* Royal Double Poster Border with Generous Corner Padding */
  .poster-outer-border {
    position: absolute;
    inset: 46px 54px;
    border: 6px solid #b45309;
    border-radius: 32px;
    pointer-events: none;
    box-shadow: inset 0 0 25px rgba(217, 119, 6, 0.2), 0 4px 20px rgba(180, 83, 9, 0.2);
  }
  .poster-inner-border {
    position: absolute;
    inset: 66px 74px;
    border: 2.5px solid #d97706;
    border-radius: 24px;
    opacity: 0.85;
    pointer-events: none;
  }

  /* Corner Flourishes Nestled Cleanly in Inner Border Corners */
  .corner-flourish {
    position: absolute;
    width: 82px;
    height: 82px;
    opacity: 1;
    pointer-events: none;
    z-index: 5;
  }
  .c-tl { top: 76px; left: 84px; }
  .c-tr { top: 76px; right: 84px; transform: scaleX(-1); }
  .c-bl { bottom: 76px; left: 84px; transform: scaleY(-1); }
  .c-br { bottom: 76px; right: 84px; transform: scale(-1, -1); }

  /* Section 1: Centered Heraldic Brand Crest with Wings */
  .header-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    margin-top: 0;
    margin-bottom: 0;
    z-index: 10;
  }
  .crest-wings-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
    width: 100%;
  }
  .crest-wing-line {
    width: 380px;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #b45309 60%, #d97706 100%);
  }
  .crest-wing-line.right {
    background: linear-gradient(90deg, #d97706 0%, #b45309 40%, transparent 100%);
  }
  .crest-logo-disc {
    width: 148px;
    height: 148px;
    border-radius: 50%;
    background: #111111;
    border: 6px solid #b45309;
    box-shadow: 0 0 40px rgba(217, 119, 6, 0.45), 0 4px 15px rgba(0,0,0,0.25);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
    flex-shrink: 0;
  }
  .crest-logo-disc::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 2px solid #d97706;
    border-radius: 50%;
    opacity: 0.85;
    pointer-events: none;
  }
  .crest-logo-img { width: 100%; height: 100%; object-fit: cover; }
  .crest-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 60px;
    font-weight: 800;
    letter-spacing: 10px;
    color: #0c0a09;
    margin-top: 8px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.12);
  }
  .crest-subline {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 33px;
    font-style: italic;
    letter-spacing: 3px;
    color: #92400e;
    font-weight: 700;
    margin-top: 5px;
  }
  .crest-subline span.diamond { font-size: 22px; font-style: normal; color: #b45309; }

  .header-divider-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 58%;
    margin-top: 12px;
    margin-bottom: 0;
  }
  .h-line { flex: 1; height: 2.5px; background: linear-gradient(90deg, transparent, #b45309, transparent); }
  .h-diamond { margin: 0 22px; font-size: 22px; color: #92400e; }

  /* 2-Column Main Split - Generous Top & Bottom Cushion from Header & Footer */
  .main-columns-container {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    justify-content: space-between;
    gap: 64px;
    width: 100%;
    flex: 1;
    margin: 68px 0 56px 0;
    z-index: 10;
  }

  /* Left Column: Balanced Vertical Rhythm & Extra Left Clearance for Calligraphy Swash */
  .left-column {
    flex: 1.2;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 36px 6px 0 14px;
  }

  .hero-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
  }
  .celebrating-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 800;
    letter-spacing: 10px;
    color: #92400e;
    text-transform: uppercase;
    margin-bottom: 18px;
  }
  .couple-names-calligraphy {
    font-family: 'GreatVibesLocal', cursive;
    font-size: 224px;
    line-height: 1.08;
    color: #0c0a09;
    text-shadow: 0 4px 14px rgba(180, 83, 9, 0.25);
    margin: 10px 0 28px 0;
    white-space: nowrap;
    text-align: center;
    width: 100%;
  }
  
  /* Clean Cardless Typography for The Wedding Quest */
  .quest-royal-cartouche {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 16px 0 10px 0;
    width: 100%;
  }
  .quest-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 54px;
    font-weight: 900;
    letter-spacing: 8px;
    color: #92400e;
    text-transform: uppercase;
  }
  .quest-sub-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 36px;
    color: #1c1917;
    font-weight: 700;
    letter-spacing: 1.5px;
  }

  .steps-section-wrapper {
    display: flex;
    flex-direction: column;
    gap: 28px;
    width: 100%;
  }

  .steps-header-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    width: 100%;
    margin-bottom: 4px;
  }
  .steps-header-line {
    flex: 1;
    height: 2.5px;
    background: linear-gradient(90deg, transparent, #b45309 85%, #d97706 100%);
  }
  .steps-header-line.right {
    background: linear-gradient(90deg, #d97706 0%, #b45309 15%, transparent 100%);
  }
  .steps-header-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #92400e;
    text-transform: uppercase;
    white-space: nowrap;
  }

  /* 3 Substantial Step Boxes with High Readability and Balanced Spacing */
  .steps-column-container {
    display: flex;
    flex-direction: column;
    gap: 30px;
    width: 100%;
  }

  .step-card-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #ffffff;
    border: 3px solid #b45309;
    border-radius: 26px;
    padding: 32px 44px;
    min-height: 192px;
    box-shadow: 0 10px 30px rgba(180, 83, 9, 0.16);
  }
  .step-card-left {
    display: flex;
    align-items: center;
    gap: 32px;
  }
  .step-num-badge {
    width: 102px;
    height: 102px;
    border-radius: 50%;
    background: linear-gradient(135deg, #d97706 0%, #b45309 60%, #78350f 100%);
    border: 4.5px solid #ffffff;
    box-shadow: 0 6px 20px rgba(180, 83, 9, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 50px;
    font-weight: 900;
    color: #ffffff;
    flex-shrink: 0;
  }
  .step-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 46px;
    font-weight: 800;
    letter-spacing: 2.5px;
    color: #1c1917;
    text-transform: uppercase;
  }
  .step-card-flourish {
    font-size: 28px;
    color: #b45309;
    opacity: 0.9;
  }

  /* Right Column: Architectural Framed QR Card with Generous Inner Cushion */
  .right-column-card {
    flex: 1.08;
    background: #ffffff;
    border: 3px solid #b45309;
    border-radius: 38px;
    padding: 42px 48px 44px 48px;
    box-shadow: 
      0 20px 60px rgba(0, 0, 0, 0.12),
      0 0 35px rgba(217, 119, 6, 0.20);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    text-align: center;
    position: relative;
  }

  /* Top Cartouche Pill */
  .scan-call-cartouche {
    background: #1c1917;
    border: 2.5px solid #b45309;
    border-radius: 32px;
    padding: 14px 48px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.25);
    margin-bottom: 6px;
  }
  .scan-call-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 5px;
    color: #fef3c7;
    text-transform: uppercase;
  }

  /* QR Frame with HUD Golden Corner Brackets */
  .qr-frame-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 8px 0 10px 0;
  }
  .qr-corner-bracket {
    position: absolute;
    width: 46px;
    height: 46px;
    pointer-events: none;
    z-index: 10;
  }
  .b-tl { top: -14px; left: -14px; border-top: 6px solid #b45309; border-left: 6px solid #b45309; }
  .b-tr { top: -14px; right: -14px; border-top: 6px solid #b45309; border-right: 6px solid #b45309; }
  .b-bl { bottom: -14px; left: -14px; border-bottom: 6px solid #b45309; border-left: 6px solid #b45309; }
  .b-br { bottom: -14px; right: -14px; border-bottom: 6px solid #b45309; border-right: 6px solid #b45309; }

  .start-qr-pad {
    width: 880px;
    height: 880px;
    background: #ffffff;
    border-radius: 28px;
    padding: 32px;
    box-shadow: 
      0 0 70px rgba(217, 119, 6, 0.35),
      0 18px 50px rgba(0, 0, 0, 0.15);
    border: 6px solid #b45309;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .start-qr-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
  }

  /* Reference-Accurate Central Disc with HM QUEST Typography */
  .qr-center-disc {
    position: absolute;
    width: 184px;
    height: 184px;
    border-radius: 50%;
    background: #111111;
    border: 5.5px solid #b45309;
    box-shadow: 0 0 35px rgba(217, 119, 6, 0.6), 0 4px 15px rgba(0,0,0,0.3);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 5;
  }
  .disc-monogram {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 52px;
    font-weight: 900;
    color: #fde047;
    letter-spacing: 3px;
    line-height: 1;
  }
  .disc-divider {
    width: 64px;
    height: 2.5px;
    background: #b45309;
    margin: 4px 0 3px 0;
  }
  .disc-sub {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 17px;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: 3.5px;
    text-transform: uppercase;
  }

  /* Below QR Text - Highly legible with generous breathing room */
  .qr-instructions-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    width: 100%;
  }
  .qr-prompt-primary {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 38px;
    font-style: italic;
    font-weight: 800;
    color: #92400e;
    letter-spacing: 1px;
  }
  .qr-prompt-secondary {
    font-size: 25px;
    font-weight: 600;
    color: #44403c;
    letter-spacing: 1px;
  }
  .direct-url-pill {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    background: transparent;
    border: none;
    padding: 8px 0;
    margin-top: 6px;
  }
  .direct-url-pill span {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 29px;
    font-weight: 800;
    letter-spacing: 3.5px;
    color: #92400e;
  }

  /* Full-Width Footer Unit - Clean Cardless Style */
  .footer-unit {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 10px 16px 0 16px;
    background: transparent;
    border: none;
    border-top: 2px solid rgba(180, 83, 9, 0.45);
    margin-top: 0;
    z-index: 10;
  }
  .footer-quote {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 31px;
    font-style: italic;
    font-weight: 700;
    color: #1c1917;
    letter-spacing: 1.2px;
  }
  .footer-web-tag {
    display: flex;
    align-items: center;
    gap: 16px;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 3.5px;
    color: #92400e;
  }
</style>
</head>
<body>

  <!-- Royal Poster Borders -->
  <div class="poster-outer-border"></div>
  <div class="poster-inner-border"></div>

  <!-- 4 Corner Flourishes -->
  <svg class="corner-flourish c-tl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#b45309"/></svg>
  <svg class="corner-flourish c-tr" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#b45309"/></svg>
  <svg class="corner-flourish c-bl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#b45309"/></svg>
  <svg class="corner-flourish c-br" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#b45309"/></svg>

  <!-- Top Header: Previous Centered Heraldic Crest with Wings -->
  <div class="header-unit">
    <div class="crest-wings-row">
      <div class="crest-wing-line"></div>
      <div class="crest-logo-disc">
        <img src="data:image/png;base64,${logoBase64}" class="crest-logo-img" alt="Healing Milestones Logo" />
      </div>
      <div class="crest-wing-line right"></div>
    </div>
    <div class="crest-title">HEALING MILESTONES</div>
    <div class="crest-subline">
      <span class="diamond">❖</span>
      <span>Celebrate Love • Track Your Health</span>
      <span class="diamond">❖</span>
    </div>
    <div class="header-divider-bar">
      <div class="h-line"></div>
      <span class="h-diamond">✦</span>
      <div class="h-line"></div>
    </div>
  </div>

  <!-- Main 2-Column Section -->
  <div class="main-columns-container">
    
    <!-- Left Column: Couple Hero + HOW TO PLAY + 3 Bold Step Boxes -->
    <div class="left-column">
      
      <!-- Top Part: Couple Hero (One Side Only) -->
      <div class="hero-block">
        <div class="celebrating-tag">Celebrating The Wedding Of</div>
        <div class="couple-names-calligraphy"><span class="cap-a">A</span>nkita &amp; Harshit</div>
        
        <div class="quest-royal-cartouche">
          <div class="quest-title-text">✦ THE WEDDING QUEST ✦</div>
          <div class="quest-sub-tagline">An Interactive Wedding Scavenger Hunt</div>
        </div>
      </div>

      <div class="steps-section-wrapper">
        <div class="steps-header-row">
          <div class="steps-header-line"></div>
          <div class="steps-header-title">✦ HOW TO PLAY ✦</div>
          <div class="steps-header-line right"></div>
        </div>

        <!-- 3 Clean, Punchy Step Boxes (Titles Only, Generous Heights) -->
        <div class="steps-column-container">
          
          <!-- Step 1 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">1</div>
              <div class="step-title-text">Join Your Side</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

          <!-- Step 2 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">2</div>
              <div class="step-title-text">Solve The Riddles</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

          <!-- Step 3 Box -->
          <div class="step-card-box">
            <div class="step-card-left">
              <div class="step-num-badge">3</div>
              <div class="step-title-text">Scan Clues &amp; Win!</div>
            </div>
            <div class="step-card-flourish">✦</div>
          </div>

        </div>
      </div>

    </div>

    <!-- Right Column: Architectural Framed QR Card Enclosure based on User Reference -->
    <div class="right-column-card">
      
      <!-- Cartouche -->
      <div class="scan-call-cartouche">
        <div class="scan-call-text">✦ SCAN TO ENTER &amp; PLAY ✦</div>
      </div>

      <!-- QR Frame with 4 Gold Corner HUD Brackets -->
      <div class="qr-frame-wrapper">
        <div class="qr-corner-bracket b-tl"></div>
        <div class="qr-corner-bracket b-tr"></div>
        <div class="qr-corner-bracket b-bl"></div>
        <div class="qr-corner-bracket b-br"></div>

        <div class="start-qr-pad">
          <img src="${startQrDataUrl}" class="start-qr-img" alt="Start QR Code" />
          <div class="qr-center-disc">
            <div class="disc-monogram">HM</div>
            <div class="disc-divider"></div>
            <div class="disc-sub">QUEST</div>
          </div>
        </div>
      </div>

      <!-- Below QR Text Block -->
      <div class="qr-instructions-block">
        <div class="qr-prompt-primary">Point your smartphone camera to begin instantly</div>
        <div class="qr-prompt-secondary">Instant Riddle Access • Live Scoreboard • No App Download Required</div>
        <div class="direct-url-pill">
          <span style="color:#b45309;">✦</span>
          <span>HEALINGMILESTONES.IN/Q/START</span>
          <span style="color:#b45309;">✦</span>
        </div>
      </div>

    </div>

  </div>

  <!-- Bottom Promo Footer: Clean, No Mini QR, High Contrast -->
  <div class="footer-unit">
    <div class="footer-quote">"Celebrate Love • Cherish Life's Milestones"</div>
    <div class="footer-web-tag">
      <span>✦</span>
      <span>HEALINGMILESTONES.IN</span>
      <span>✦</span>
    </div>
  </div>

</body>
</html>`;

  // Render Dark Landscape Edition (6000x4800 px @ 600 DPI Ultra-HD + Vector PDF)
  const darkHtmlPath = path.join(__dirname, 'temp_dark_landscape.html');
  fs.writeFileSync(darkHtmlPath, darkLandscapeHtml);
  const darkOutputPath = path.join(outputDir, 'START_PAGE_POSTER_10x8_LANDSCAPE.png');
  const darkPdfPath = path.join(outputDir, 'START_PAGE_POSTER_10x8_LANDSCAPE.pdf');

  console.log('Rendering Ultra-HD 10x8 Inch Dark Luxury Landscape Poster (6000x4800 px @ 600 DPI)...');
  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=2 --screenshot="${darkOutputPath}" --window-size=3000,2400 "file://${darkHtmlPath}"`);
  execSync(`sips -s dpiWidth 600 -s dpiHeight 600 "${darkOutputPath}"`);
  console.log('✅ Generated 600 DPI Dark Landscape Start Poster:', darkOutputPath);
  fs.copyFileSync(darkOutputPath, path.join(artifactDir, 'START_PAGE_POSTER_10x8_LANDSCAPE.png'));

  // Render Light Landscape Edition (6000x4800 px @ 600 DPI Ultra-HD + Vector PDF)
  const lightHtmlPath = path.join(__dirname, 'temp_light_landscape.html');
  fs.writeFileSync(lightHtmlPath, lightLandscapeHtml);
  const lightOutputPath = path.join(outputDir, 'START_PAGE_POSTER_10x8_LANDSCAPE_LIGHT.png');
  const lightPdfPath = path.join(outputDir, 'START_PAGE_POSTER_10x8_LANDSCAPE_LIGHT.pdf');

  console.log('Rendering Ultra-HD 10x8 Inch Royal Pearl Ivory Landscape Poster (6000x4800 px @ 600 DPI)...');
  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=2 --screenshot="${lightOutputPath}" --window-size=3000,2400 "file://${lightHtmlPath}"`);
  execSync(`sips -s dpiWidth 600 -s dpiHeight 600 "${lightOutputPath}"`);
  console.log('✅ Generated 600 DPI Light Landscape Start Poster:', lightOutputPath);
  fs.copyFileSync(lightOutputPath, path.join(artifactDir, 'START_PAGE_POSTER_10x8_LANDSCAPE_LIGHT.png'));

  // Clean up
  try {
    fs.unlinkSync(darkHtmlPath);
    fs.unlinkSync(lightHtmlPath);
  } catch (_) {}

  console.log('🎉 Both Dark & Light 10x8 Landscape Start Posters Successfully Rendered at 6000x4800 (600 DPI)!');
}

renderLandscapePosters().catch(err => {
  console.error('Error rendering landscape posters:', err);
  process.exit(1);
});
