const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderStartPosters() {
  const logoPath = path.join(__dirname, 'public/logo.png');
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  const gvBase64 = fs.readFileSync(path.join(__dirname, 'fonts/GreatVibes.ttf')).toString('base64');
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');
  const psBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PinyonScript.ttf')).toString('base64');

  // Ultra High-Res Start QR (1600x1600px, Error Correction H for central disc)
  const startUrl = 'https://healingmilestones.in/q/start';
  const startQrDataUrl = await QRCode.toDataURL(startUrl, {
    margin: 1,
    errorCorrectionLevel: 'H',
    width: 1600,
    color: { dark: '#0a0a0a', light: '#ffffff' }
  });

  // Mini QR for healingmilestones.in
  const miniQrDataUrl = await QRCode.toDataURL('https://healingmilestones.in', {
    margin: 1,
    color: { dark: '#121212', light: '#ffffff' },
    width: 600
  });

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
  // 1. UPGRADED DARK LUXURY POSTER (8 x 10 INCH = 2400 x 3000 PX @ 300 DPI)
  // =========================================================================
  const darkPosterHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>The Wedding Quest - Start Page Poster (Dark Luxury)</title>
<style>
  ${sharedFontStyles}
  body {
    width: 2400px;
    height: 3000px;
    background: #060608;
    background-image: 
      radial-gradient(circle at 50% 12%, rgba(251, 191, 36, 0.14) 0%, transparent 55%),
      radial-gradient(circle at 50% 48%, rgba(251, 191, 36, 0.08) 0%, transparent 60%),
      radial-gradient(circle at 50% 86%, rgba(251, 191, 36, 0.10) 0%, transparent 55%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 60px 80px 55px 80px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    position: relative;
    overflow: hidden;
  }

  /* Royal Double Poster Border */
  .poster-outer-border {
    position: absolute;
    inset: 32px;
    border: 6px solid #fbbf24;
    border-radius: 28px;
    pointer-events: none;
    box-shadow: inset 0 0 25px rgba(251, 191, 36, 0.3), 0 0 25px rgba(251, 191, 36, 0.3);
  }
  .poster-inner-border {
    position: absolute;
    inset: 50px;
    border: 2px solid #fef08a;
    border-radius: 20px;
    opacity: 0.8;
    pointer-events: none;
  }

  /* Corner Flourishes */
  .corner-flourish {
    position: absolute;
    width: 90px;
    height: 90px;
    opacity: 1;
    pointer-events: none;
    z-index: 5;
  }
  .c-tl { top: 56px; left: 56px; }
  .c-tr { top: 56px; right: 56px; transform: scaleX(-1); }
  .c-bl { bottom: 56px; left: 56px; transform: scaleY(-1); }
  .c-br { bottom: 56px; right: 56px; transform: scale(-1, -1); }

  /* Section 1: The Imperial Heraldic Brand Crest */
  .brand-crest-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    z-index: 10;
  }
  .brand-lockup-horizontal {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 36px;
  }
  .crest-logo-disc {
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: #0d0e15;
    border: 4.5px solid #fbbf24;
    box-shadow: 0 0 35px rgba(251, 191, 36, 0.7), inset 0 0 15px rgba(251, 191, 36, 0.3);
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
    border: 1.8px solid #fef08a;
    border-radius: 50%;
    opacity: 0.8;
    pointer-events: none;
  }
  .crest-logo-img { width: 100%; height: 100%; object-fit: cover; }
  .brand-text-column {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    text-align: left;
  }
  .crest-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 52px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #ffffff;
    line-height: 1.15;
    text-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
  }
  .crest-subline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 28px;
    font-style: italic;
    letter-spacing: 2.5px;
    color: #fde047;
    margin-top: 8px;
    line-height: 1.15;
    text-shadow: 0 0 10px rgba(253, 224, 71, 0.4);
  }

  .header-couple-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 65%;
    margin-top: 22px;
  }
  .h-line { flex: 1; height: 2px; background: linear-gradient(90deg, transparent, #fbbf24, transparent); }
  .h-diamond { margin: 0 20px; font-size: 22px; color: #fde047; }

  /* Section 2: Couple Hero Section */
  .couple-hero-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    z-index: 10;
  }
  .celebrating-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 700;
    letter-spacing: 9px;
    color: #fde047;
    text-transform: uppercase;
    margin-bottom: 14px;
    text-shadow: 0 0 16px rgba(251, 191, 36, 0.6);
  }
  .couple-names-calligraphy {
    font-family: 'GreatVibesLocal', cursive;
    font-size: 255px;
    line-height: 1.05;
    background: linear-gradient(180deg, #ffffff 0%, #fef08a 35%, #fbbf24 75%, #f59e0b 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 6px 16px rgba(0,0,0,0.95)) drop-shadow(0 0 24px rgba(251, 191, 36, 0.45));
    margin: 0 0 12px 0;
  }
  .quest-main-badge {
    display: inline-flex;
    align-items: center;
    gap: 22px;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%);
    border: 3.5px solid #ffffff;
    padding: 18px 76px;
    border-radius: 44px;
    box-shadow: 0 12px 36px rgba(245, 158, 11, 0.7), inset 0 2px 10px rgba(255, 255, 255, 0.5);
  }
  .quest-main-badge span {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 2px 8px rgba(0,0,0,0.85);
  }
  .quest-sub-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 32px;
    color: #fef08a;
    font-weight: 600;
    letter-spacing: 1.8px;
    margin-top: 14px;
    text-shadow: 0 2px 8px rgba(0,0,0,0.9);
  }

  /* Section 3: Central Start QR Section */
  .qr-centerpiece-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    z-index: 10;
  }
  .scan-call-cartouche {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    padding: 18px 72px;
    background: linear-gradient(135deg, #181924 0%, #0e0f17 100%);
    border: 3px solid #fbbf24;
    border-radius: 40px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.7), 0 0 20px rgba(251, 191, 36, 0.35);
    margin-bottom: 22px;
    position: relative;
  }
  .scan-call-cartouche-inner {
    position: absolute;
    inset: 4px;
    border: 1.4px solid #fef08a;
    border-radius: 34px;
    opacity: 0.65;
    pointer-events: none;
  }
  .scan-call-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 5.5px;
    color: #fde047;
    text-transform: uppercase;
    text-shadow: 0 2px 6px rgba(0,0,0,0.9);
  }

  .start-qr-pad {
    width: 960px;
    height: 960px;
    background: #ffffff;
    border-radius: 40px;
    border: 8px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    padding: 22px;
    box-shadow: 0 25px 65px rgba(0,0,0,0.85), 0 0 50px rgba(251, 191, 36, 0.5);
  }
  .start-qr-inner-ring {
    position: absolute;
    inset: 14px;
    border: 2.5px solid #fbbf24;
    border-radius: 28px;
    opacity: 0.65;
    pointer-events: none;
  }
  .start-qr-img {
    width: 890px;
    height: 890px;
    display: block;
    object-fit: contain;
  }
  .qr-center-disc {
    position: absolute;
    width: 216px;
    height: 216px;
    border-radius: 50%;
    background: #0d0e15;
    border: 5.5px solid #fbbf24;
    box-shadow: 0 0 35px rgba(251, 191, 36, 0.85), 0 8px 26px rgba(0,0,0,0.9);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    z-index: 20;
  }
  .qr-center-logo-img { width: 100%; height: 100%; object-fit: cover; }

  .qr-scan-instructions {
    margin-top: 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .qr-prompt-primary {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 44px;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 1.2px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.95);
  }
  .qr-prompt-secondary {
    font-size: 30px;
    color: #fde047;
    margin-top: 10px;
    letter-spacing: 2px;
    font-weight: 700;
    text-shadow: 0 2px 8px rgba(0,0,0,0.9);
  }
  .direct-url-pill {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    background: #14131b;
    border: 3px solid #fbbf24;
    padding: 13px 56px;
    border-radius: 38px;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #fef08a;
    margin-top: 16px;
    box-shadow: 0 6px 20px rgba(0,0,0,0.7), 0 0 15px rgba(251, 191, 36, 0.25);
  }

  /* Section 4: How To Play: 3 Rich Cards */
  .how-to-play-unit {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
  }
  .how-to-play-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    margin-bottom: 18px;
  }
  .how-to-play-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 7px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 0 16px rgba(251, 191, 36, 0.6);
  }
  .steps-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
    width: 100%;
  }
  .step-card {
    background: linear-gradient(180deg, #161722 0%, #0d0e15 100%);
    border: 3px solid #fbbf24;
    border-radius: 26px;
    padding: 30px 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    box-shadow: 0 14px 36px rgba(0,0,0,0.75);
    position: relative;
  }
  .step-card::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 1.5px solid #fde047;
    opacity: 0.3;
    border-radius: 20px;
    pointer-events: none;
  }
  .step-badge {
    width: 86px;
    height: 86px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fde047 0%, #f59e0b 100%);
    border: 3.5px solid #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 800;
    color: #000000;
    margin-bottom: 16px;
    box-shadow: 0 6px 22px rgba(245, 158, 11, 0.6);
  }
  .step-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 2.5px;
    color: #fde047;
    text-transform: uppercase;
    margin-bottom: 12px;
    text-shadow: 0 2px 6px rgba(0,0,0,0.9);
  }
  .step-desc {
    font-size: 26px;
    line-height: 1.45;
    color: #ffffff;
    font-weight: 500;
    text-shadow: 0 1px 4px rgba(0,0,0,0.8);
  }
  .step-highlight {
    color: #fef08a;
    font-weight: 800;
    text-shadow: 0 1px 4px rgba(0,0,0,0.9);
  }

  /* Section 6: Promotional Footer Unit */
  .promo-footer-unit {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
  }
  .promo-footer-group {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 36px;
    padding: 24px 48px;
    border-radius: 28px;
    border: 2.8px solid #fbbf24;
    background: linear-gradient(180deg, #161722 0%, #0d0e15 100%);
    box-shadow: 0 14px 40px rgba(0,0,0,0.8);
    width: 100%;
  }
  .mini-qr-box {
    width: 176px;
    height: 176px;
    background: #ffffff;
    border-radius: 20px;
    border: 3.5px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px;
    flex-shrink: 0;
    box-shadow: 0 4px 22px rgba(251, 191, 36, 0.5);
  }
  .mini-qr-img { width: 162px; height: 162px; display: block; object-fit: contain; }
  .promo-text-column { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; flex: 1; padding: 0 10px; }
  .promo-quote-line { 
    font-family: 'PlayfairLocal', Georgia, serif; 
    font-size: 32px; 
    font-style: italic; 
    font-weight: 700; 
    color: #ffffff; 
    letter-spacing: 0.8px; 
    text-shadow: 0 2px 8px rgba(0,0,0,0.9);
  }
  .promo-sub-note { 
    font-size: 24px; 
    color: #fde047; 
    margin: 8px 0 0 0; 
    font-weight: 600; 
    letter-spacing: 0.5px;
    text-shadow: 0 1px 4px rgba(0,0,0,0.8);
  }
  .brand-website-tag {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 16px 36px;
    border-radius: 26px;
    border: 2.8px solid #fbbf24;
    background: #0d0e15;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 3px;
    color: #fde047;
    flex-shrink: 0;
    white-space: nowrap;
    box-shadow: 0 4px 16px rgba(0,0,0,0.7);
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

  <!-- Section 1: The Imperial Heraldic Brand Crest -->
  <div class="brand-crest-unit">
    <div class="brand-lockup-horizontal">
      <div class="crest-logo-disc">
        <img src="data:image/png;base64,${logoBase64}" class="crest-logo-img" alt="Healing Milestones Logo" />
      </div>
      <div class="brand-text-column">
        <div class="crest-title">HEALING MILESTONES</div>
        <div class="crest-subline">Celebrate Love • Track Your Health</div>
      </div>
    </div>

    <div class="header-couple-divider">
      <div class="h-line"></div>
      <span class="h-diamond">✦</span>
      <div class="h-line"></div>
    </div>
  </div>

  <!-- Section 2: Couple Hero Section -->
  <div class="couple-hero-unit">
    <div class="celebrating-tag">Celebrating The Wedding Of</div>
    <div class="couple-names-calligraphy"><span class="cap-a">A</span>nkita &amp; Harshit</div>
    
    <div class="quest-main-badge">
      <span>✦</span>
      <span>THE WEDDING QUEST</span>
      <span>✦</span>
    </div>
    <div class="quest-sub-tagline">An Interactive Wedding Scavenger Hunt</div>
  </div>

  <!-- Section 3: Central Start QR Section -->
  <div class="qr-centerpiece-unit">
    <div class="scan-call-cartouche">
      <div class="scan-call-cartouche-inner"></div>
      <div class="scan-call-text">✦ SCAN TO ENTER THE HUNT &amp; JOIN YOUR TEAM ✦</div>
    </div>

    <div class="start-qr-pad">
      <div class="start-qr-inner-ring"></div>
      <img src="${startQrDataUrl}" class="start-qr-img" alt="Start QR Code" />
      
      <!-- Central Circular Logo Disc Overlay -->
      <div class="qr-center-disc">
        <img src="data:image/png;base64,${logoBase64}" class="qr-center-logo-img" alt="Healing Milestones Logo" />
      </div>
    </div>

    <div class="qr-scan-instructions">
      <div class="qr-prompt-primary">Point your mobile camera to begin your adventure</div>
      <div class="qr-prompt-secondary">Instant Riddle Scan • Live Scoreboard • No App Download Required</div>
      <div class="direct-url-pill">
        <span>✦</span>
        <span>healingmilestones.in/q/start</span>
        <span>✦</span>
      </div>
    </div>
  </div>

  <!-- Section 4: How To Play: 3 Rich Cards -->
  <div class="how-to-play-unit">
    <div class="how-to-play-header">
      <div class="gold-divider-line" style="width: 160px; height: 2px; background: linear-gradient(90deg, transparent, #fbbf24);"></div>
      <div class="how-to-play-title">❖ How To Play The Quest ❖</div>
      <div class="gold-divider-line" style="width: 160px; height: 2px; background: linear-gradient(90deg, #fbbf24, transparent);"></div>
    </div>

    <div class="steps-grid">
      <div class="step-card">
        <div class="step-badge">1</div>
        <div class="step-title">Join Your Side</div>
        <div class="step-desc">
          Scan the QR above, enter your name &amp; choose <span class="step-highlight">Team Bride 👰</span> or <span class="step-highlight">Team Groom 🤵</span>.
        </div>
      </div>

      <div class="step-card">
        <div class="step-badge">2</div>
        <div class="step-title">Solve The Riddles</div>
        <div class="step-desc">
          Read poetic clues on your phone to hunt down <span class="step-highlight">secret spots, special items &amp; VIP guests</span>.
        </div>
      </div>

      <div class="step-card">
        <div class="step-badge">3</div>
        <div class="step-title">Scan Clues &amp; Win!</div>
        <div class="step-desc">
          Find hidden physical clue cards, scan them to advance, <span class="step-highlight">climb the live leaderboard &amp; win</span>!
        </div>
      </div>
    </div>
  </div>

  <!-- Section 6: Promotional Footer Unit -->
  <div class="promo-footer-unit">
    <div class="promo-footer-group">
      <div class="mini-qr-box">
        <img src="${miniQrDataUrl}" class="mini-qr-img" alt="Healing Milestones Mini QR" />
      </div>
      <div class="promo-text-column">
        <div class="promo-quote-line">"Celebrate Love • Cherish Life's Milestones"</div>
        <div class="promo-sub-note">Scan mini QR to explore personalized health, habits &amp; life milestone journeys</div>
      </div>
      <div class="brand-website-tag">
        <span style="color: #fde047;">✦</span>
        <span>healingmilestones.in</span>
        <span style="color: #fde047;">✦</span>
      </div>
    </div>
  </div>

</body>
</html>`;

  // =========================================================================
  // 2. UPGRADED ROYAL PEARL IVORY LIGHT POSTER (8 x 10 INCH = 2400 x 3000 PX @ 300 DPI)
  // =========================================================================
  const lightPosterHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>The Wedding Quest - Start Page Poster (Royal Pearl Ivory)</title>
<style>
  ${sharedFontStyles}
  body {
    width: 2400px;
    height: 3000px;
    background-color: #fffdfa;
    background-image: 
      radial-gradient(circle at 50% 12%, #fef3c7 0%, #fffbeb 45%, #fffdfa 75%),
      radial-gradient(circle at 50% 48%, #fef3c7 0%, #fffbeb 50%, #fffdfa 80%),
      radial-gradient(circle at 50% 88%, #fef3c7 0%, #fffbeb 45%, #fffdfa 75%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 60px 80px 55px 80px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    position: relative;
    overflow: hidden;
  }

  .poster-outer-border {
    position: absolute;
    inset: 32px;
    border: 5.5px solid #92400e;
    border-radius: 28px;
    pointer-events: none;
    box-shadow: inset 0 0 25px rgba(217, 119, 6, 0.22), 0 0 20px rgba(217, 119, 6, 0.2);
  }
  .poster-inner-border {
    position: absolute;
    inset: 50px;
    border: 2px solid #b45309;
    border-radius: 20px;
    opacity: 0.55;
    pointer-events: none;
  }

  .corner-flourish {
    position: absolute;
    width: 90px;
    height: 90px;
    opacity: 0.95;
    pointer-events: none;
    z-index: 5;
  }
  .c-tl { top: 56px; left: 56px; }
  .c-tr { top: 56px; right: 56px; transform: scaleX(-1); }
  .c-bl { bottom: 56px; left: 56px; transform: scaleY(-1); }
  .c-br { bottom: 56px; right: 56px; transform: scale(-1, -1); }

  /* Section 1: The Imperial Heraldic Brand Crest (Light Edition) */
  .brand-crest-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    z-index: 10;
  }
  .brand-lockup-horizontal {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 36px;
  }
  .crest-logo-disc {
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: #111111;
    border: 4.5px solid #b45309;
    box-shadow: 0 0 35px rgba(217, 119, 6, 0.4), 0 4px 15px rgba(0,0,0,0.25);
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
    border: 1.8px solid #d97706;
    border-radius: 50%;
    opacity: 0.7;
    pointer-events: none;
  }
  .crest-logo-img { width: 100%; height: 100%; object-fit: cover; }
  .brand-text-column {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    text-align: left;
  }
  .crest-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 52px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #0c0a09;
    line-height: 1.15;
    text-shadow: 0 2px 10px rgba(0,0,0,0.12);
  }
  .crest-subline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 28px;
    font-style: italic;
    letter-spacing: 2.5px;
    color: #92400e;
    font-weight: 700;
    margin-top: 8px;
    line-height: 1.15;
  }

  .header-couple-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 65%;
    margin-top: 22px;
  }
  .h-line { flex: 1; height: 2px; background: linear-gradient(90deg, transparent, #b45309, transparent); }
  .h-diamond { margin: 0 20px; font-size: 22px; color: #92400e; }

  /* Section 2: Couple Hero Section */
  .couple-hero-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    z-index: 10;
  }
  .celebrating-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 9px;
    color: #92400e;
    text-transform: uppercase;
    margin-bottom: 14px;
  }
  .couple-names-calligraphy {
    font-family: 'GreatVibesLocal', cursive;
    font-size: 255px;
    line-height: 1.05;
    color: #0c0a09;
    margin: 0 0 12px 0;
    text-shadow: 0 2px 14px rgba(0,0,0,0.18);
  }
  .quest-main-badge {
    display: inline-flex;
    align-items: center;
    gap: 22px;
    background: linear-gradient(135deg, #d97706 0%, #92400e 100%);
    border: 3.5px solid #fef08a;
    padding: 18px 76px;
    border-radius: 44px;
    box-shadow: 0 12px 35px rgba(217, 119, 6, 0.45);
  }
  .quest-main-badge span {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #ffffff;
    text-transform: uppercase;
  }
  .quest-sub-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 32px;
    color: #78350f;
    letter-spacing: 1.8px;
    margin-top: 14px;
    font-weight: 700;
  }

  /* Section 3: Central Start QR Section */
  .qr-centerpiece-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    z-index: 10;
  }
  .scan-call-cartouche {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    padding: 18px 72px;
    background: #0c0a09;
    border: 3px solid #b45309;
    border-radius: 40px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    margin-bottom: 22px;
    position: relative;
  }
  .scan-call-cartouche-inner {
    position: absolute;
    inset: 4px;
    border: 1.4px solid #d97706;
    border-radius: 34px;
    opacity: 0.45;
    pointer-events: none;
  }
  .scan-call-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 5.5px;
    color: #ffffff;
    text-transform: uppercase;
  }

  .start-qr-pad {
    width: 960px;
    height: 960px;
    background: #ffffff;
    border-radius: 40px;
    border: 8px solid #b45309;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    padding: 22px;
    box-shadow: 0 25px 65px rgba(217, 119, 6, 0.28), 0 0 45px rgba(217, 119, 6, 0.2);
  }
  .start-qr-inner-ring {
    position: absolute;
    inset: 14px;
    border: 2.5px solid #d97706;
    border-radius: 28px;
    opacity: 0.45;
    pointer-events: none;
  }
  .start-qr-img {
    width: 890px;
    height: 890px;
    display: block;
    object-fit: contain;
  }
  .qr-center-disc {
    position: absolute;
    width: 216px;
    height: 216px;
    border-radius: 50%;
    background: #111111;
    border: 5.5px solid #b45309;
    box-shadow: 0 0 35px rgba(217, 119, 6, 0.5), 0 8px 24px rgba(0,0,0,0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    z-index: 20;
  }
  .qr-center-logo-img { width: 100%; height: 100%; object-fit: cover; }

  .qr-scan-instructions {
    margin-top: 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .qr-prompt-primary {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 44px;
    font-weight: 800;
    color: #0c0a09;
    letter-spacing: 1.2px;
  }
  .qr-prompt-secondary {
    font-size: 30px;
    color: #92400e;
    margin-top: 10px;
    letter-spacing: 2px;
    font-weight: 800;
  }
  .direct-url-pill {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    background: #ffffff;
    border: 3px solid #92400e;
    padding: 13px 56px;
    border-radius: 38px;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #92400e;
    margin-top: 16px;
    box-shadow: 0 4px 18px rgba(0,0,0,0.08);
  }

  /* Section 4: How To Play: 3 Elegant Cards */
  .how-to-play-unit {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
  }
  .how-to-play-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    margin-bottom: 18px;
  }
  .how-to-play-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 7px;
    color: #0c0a09;
    text-transform: uppercase;
  }
  .steps-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 32px;
    width: 100%;
  }
  .step-card {
    background: #ffffff;
    border: 3px solid #b45309;
    border-radius: 26px;
    padding: 30px 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    box-shadow: 0 12px 32px rgba(217, 119, 6, 0.18);
    position: relative;
  }
  .step-card::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 1.5px solid #d97706;
    opacity: 0.35;
    border-radius: 20px;
    pointer-events: none;
  }
  .step-badge {
    width: 86px;
    height: 86px;
    border-radius: 50%;
    background: linear-gradient(135deg, #d97706 0%, #92400e 100%);
    border: 3.5px solid #fef08a;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 800;
    color: #ffffff;
    margin-bottom: 16px;
    box-shadow: 0 6px 20px rgba(217, 119, 6, 0.45);
  }
  .step-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 2.5px;
    color: #92400e;
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .step-desc {
    font-size: 26px;
    line-height: 1.45;
    color: #0c0a09;
    font-weight: 600;
  }
  .step-highlight {
    color: #b45309;
    font-weight: 800;
  }

  /* Section 6: Promotional Footer Unit */
  .promo-footer-unit {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
  }
  .promo-footer-group {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 36px;
    padding: 22px 48px;
    border-radius: 28px;
    border: 2.5px solid rgba(180, 83, 9, 0.55);
    background: #ffffff;
    box-shadow: 0 12px 35px rgba(217, 119, 6, 0.18);
    width: 100%;
  }
  .mini-qr-box {
    width: 176px;
    height: 176px;
    background: #ffffff;
    border-radius: 20px;
    border: 3px solid #b45309;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px;
    flex-shrink: 0;
    box-shadow: 0 4px 18px rgba(217, 119, 6, 0.25);
  }
  .mini-qr-img { width: 162px; height: 162px; display: block; object-fit: contain; }
  .promo-text-column { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; flex: 1; padding: 0 10px; }
  .promo-quote-line { 
    font-family: 'PlayfairLocal', Georgia, serif; 
    font-size: 32px; 
    font-style: italic; 
    font-weight: 800; 
    color: #0c0a09; 
    letter-spacing: 0.8px; 
  }
  .promo-sub-note { 
    font-size: 24px; 
    color: #78350f; 
    margin: 8px 0 0 0; 
    font-weight: 700; 
    letter-spacing: 0.5px;
  }
  .brand-website-tag {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 16px 36px;
    border-radius: 26px;
    border: 2.5px solid #92400e;
    background: #ffffff;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 3px;
    color: #92400e;
    flex-shrink: 0;
    white-space: nowrap;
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

  <!-- Section 1: The Imperial Heraldic Brand Crest -->
  <div class="brand-crest-unit">
    <div class="brand-lockup-horizontal">
      <div class="crest-logo-disc">
        <img src="data:image/png;base64,${logoBase64}" class="crest-logo-img" alt="Healing Milestones Logo" />
      </div>
      <div class="brand-text-column">
        <div class="crest-title">HEALING MILESTONES</div>
        <div class="crest-subline">Celebrate Love • Track Your Health</div>
      </div>
    </div>

    <div class="header-couple-divider">
      <div class="h-line"></div>
      <span class="h-diamond">✦</span>
      <div class="h-line"></div>
    </div>
  </div>

  <!-- Section 2: Couple Hero Section -->
  <div class="couple-hero-unit">
    <div class="celebrating-tag">Celebrating The Wedding Of</div>
    <div class="couple-names-calligraphy"><span class="cap-a">A</span>nkita &amp; Harshit</div>
    
    <div class="quest-main-badge">
      <span>✦</span>
      <span>THE WEDDING QUEST</span>
      <span>✦</span>
    </div>
    <div class="quest-sub-tagline">An Interactive Wedding Scavenger Hunt</div>
  </div>

  <!-- Section 3: Central Start QR Section -->
  <div class="qr-centerpiece-unit">
    <div class="scan-call-cartouche">
      <div class="scan-call-cartouche-inner"></div>
      <div class="scan-call-text">✦ SCAN TO ENTER THE HUNT &amp; JOIN YOUR TEAM ✦</div>
    </div>

    <div class="start-qr-pad">
      <div class="start-qr-inner-ring"></div>
      <img src="${startQrDataUrl}" class="start-qr-img" alt="Start QR Code" />
      
      <!-- Central Circular Logo Disc Overlay -->
      <div class="qr-center-disc">
        <img src="data:image/png;base64,${logoBase64}" class="qr-center-logo-img" alt="Healing Milestones Logo" />
      </div>
    </div>

    <div class="qr-scan-instructions">
      <div class="qr-prompt-primary">Point your mobile camera to begin your adventure</div>
      <div class="qr-prompt-secondary">Instant Riddle Scan • Live Scoreboard • No App Download Required</div>
      <div class="direct-url-pill">
        <span>✦</span>
        <span>healingmilestones.in/q/start</span>
        <span>✦</span>
      </div>
    </div>
  </div>

  <!-- Section 4: How To Play: 3 Elegant Cards -->
  <div class="how-to-play-unit">
    <div class="how-to-play-header">
      <div class="gold-divider-line" style="width: 160px; height: 2px; background: linear-gradient(90deg, transparent, #b45309);"></div>
      <div class="how-to-play-title">❖ How To Play The Quest ❖</div>
      <div class="gold-divider-line" style="width: 160px; height: 2px; background: linear-gradient(90deg, #b45309, transparent);"></div>
    </div>

    <div class="steps-grid">
      <div class="step-card">
        <div class="step-badge">1</div>
        <div class="step-title">Join Your Side</div>
        <div class="step-desc">
          Scan the QR above, enter your name &amp; choose <span class="step-highlight">Team Bride 👰</span> or <span class="step-highlight">Team Groom 🤵</span>.
        </div>
      </div>

      <div class="step-card">
        <div class="step-badge">2</div>
        <div class="step-title">Solve The Riddles</div>
        <div class="step-desc">
          Read poetic clues on your phone to hunt down <span class="step-highlight">secret spots, special items &amp; VIP guests</span>.
        </div>
      </div>

      <div class="step-card">
        <div class="step-badge">3</div>
        <div class="step-title">Scan Clues &amp; Win!</div>
        <div class="step-desc">
          Find hidden physical clue cards, scan them to advance, <span class="step-highlight">climb the live leaderboard &amp; win</span>!
        </div>
      </div>
    </div>
  </div>

  <!-- Section 6: Promotional Footer Unit -->
  <div class="promo-footer-unit">
    <div class="promo-footer-group">
      <div class="mini-qr-box">
        <img src="${miniQrDataUrl}" class="mini-qr-img" alt="Healing Milestones Mini QR" />
      </div>
      <div class="promo-text-column">
        <div class="promo-quote-line">"Celebrate Love • Cherish Life's Milestones"</div>
        <div class="promo-sub-note">Scan mini QR to explore personalized health, habits &amp; life milestone journeys</div>
      </div>
      <div class="brand-website-tag">
        <span style="color: #92400e;">✦</span>
        <span>healingmilestones.in</span>
        <span style="color: #92400e;">✦</span>
      </div>
    </div>
  </div>

</body>
</html>`;

  // Render Dark Edition
  const darkHtmlPath = path.join(__dirname, 'temp_dark_poster_v3.html');
  fs.writeFileSync(darkHtmlPath, darkPosterHtml);
  const darkOutputPath = path.join(outputDir, 'START_PAGE_POSTER_8x10_PORTRAIT.png');

  console.log('Rendering Upgraded 8x10 Inch Dark Luxury Start Page Poster (2400x3000)...');
  execSync(`"${chromePath}" --headless --disable-gpu --screenshot="${darkOutputPath}" --window-size=2400,3000 "file://${darkHtmlPath}"`);
  console.log('✅ Generated Dark Start Poster:', darkOutputPath);
  fs.copyFileSync(darkOutputPath, path.join(artifactDir, 'START_PAGE_POSTER_8x10_PORTRAIT.png'));

  // Render Light Edition
  const lightHtmlPath = path.join(__dirname, 'temp_light_poster_v3.html');
  fs.writeFileSync(lightHtmlPath, lightPosterHtml);
  const lightOutputPath = path.join(outputDir, 'START_PAGE_POSTER_8x10_PORTRAIT_LIGHT.png');

  console.log('Rendering Upgraded 8x10 Inch Royal Pearl Ivory Start Page Poster (2400x3000)...');
  execSync(`"${chromePath}" --headless --disable-gpu --screenshot="${lightOutputPath}" --window-size=2400,3000 "file://${lightHtmlPath}"`);
  console.log('✅ Generated Light Start Poster:', lightOutputPath);
  fs.copyFileSync(lightOutputPath, path.join(artifactDir, 'START_PAGE_POSTER_8x10_PORTRAIT_LIGHT.png'));

  // Clean up
  try {
    fs.unlinkSync(darkHtmlPath);
    fs.unlinkSync(lightHtmlPath);
  } catch (_) {}

  console.log('🎉 Both Upgraded Dark & Light 8x10 Portrait Start Posters Successfully Rendered!');
}

renderStartPosters().catch(err => {
  console.error('Error rendering start posters:', err);
  process.exit(1);
});
