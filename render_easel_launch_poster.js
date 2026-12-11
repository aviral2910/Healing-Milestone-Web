const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderEaselLaunchPoster() {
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

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>HealingMilestones.in - 2x3 ft Royal Launch Poster</title>
<style>
  @font-face { font-family: 'GreatVibesLocal'; src: url('data:font/ttf;base64,${gvBase64}') format('truetype'); }
  @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
  @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }
  @font-face { font-family: 'PinyonLocal'; src: url('data:font/ttf;base64,${psBase64}') format('truetype'); }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    width: 2400px;
    height: 3600px;
    background: #050403;
    background-image:
      radial-gradient(circle at 50% 14%, rgba(180, 83, 9, 0.20) 0%, transparent 48%),
      radial-gradient(circle at 50% 52%, rgba(146, 64, 14, 0.15) 0%, transparent 55%),
      radial-gradient(circle at 50% 84%, rgba(180, 83, 9, 0.18) 0%, transparent 50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 124px 156px 120px 156px;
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

  /* 1. Centered Heraldic Brand Crest with Wings */
  .header-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    z-index: 10;
  }
  .crest-wings-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 32px;
    width: 100%;
  }
  .crest-wing-line {
    width: 460px;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #fbbf24 60%, #fef08a 100%);
  }
  .crest-wing-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 40%, transparent 100%);
  }
  .crest-logo-disc {
    width: 168px;
    height: 168px;
    border-radius: 50%;
    background: #0b0806;
    border: 6px solid #fbbf24;
    box-shadow: 0 0 50px rgba(251, 191, 36, 0.85), inset 0 0 22px rgba(251, 191, 36, 0.4);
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
    inset: 6px;
    border: 2px solid #fef08a;
    border-radius: 50%;
    opacity: 0.85;
    pointer-events: none;
  }
  .crest-logo-img { width: 100%; height: 100%; object-fit: cover; }
  .crest-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 66px;
    font-weight: 800;
    letter-spacing: 12px;
    color: #ffffff;
    margin-top: 12px;
    text-shadow: 0 0 28px rgba(251, 191, 36, 0.65);
  }
  .crest-subline {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 35px;
    font-style: italic;
    letter-spacing: 3px;
    color: #fde047;
    margin-top: 6px;
    text-shadow: 0 0 14px rgba(253, 224, 71, 0.5);
  }
  .crest-subline span.diamond { font-size: 24px; font-style: normal; color: #fbbf24; }

  .header-divider-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 68%;
    margin-top: 14px;
  }
  .h-line { flex: 1; height: 2.5px; background: linear-gradient(90deg, transparent, #fbbf24, transparent); }
  .h-diamond { margin: 0 22px; font-size: 24px; color: #fde047; }

  /* 2. Hero Block — Monumental Script + Royal Cartouche */
  .hero-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
    z-index: 10;
  }
  .celebrating-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 36px;
    font-weight: 800;
    letter-spacing: 10px;
    color: #fde047;
    text-transform: uppercase;
    margin-bottom: 8px;
    text-shadow: 0 0 22px rgba(251, 191, 36, 0.75);
  }
  .royal-calligraphy {
    font-family: 'GreatVibesLocal', cursive;
    font-size: 204px;
    line-height: 1.05;
    background: linear-gradient(180deg, #ffffff 0%, #fef08a 35%, #fbbf24 75%, #f59e0b 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 6px 18px rgba(0,0,0,0.95)) drop-shadow(0 0 32px rgba(251, 191, 36, 0.55));
    margin: 2px 0 14px 0;
    white-space: nowrap;
    text-align: center;
    width: 100%;
    padding: 0 20px;
  }
  .quest-royal-cartouche {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
  }
  .quest-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 50px;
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

  /* 3. Six Royal Numbered Pillars in Clean 2x3 Royal Bar Grid */
  .steps-section {
    display: flex;
    flex-direction: column;
    gap: 28px;
    width: 100%;
    z-index: 10;
  }
  .steps-header-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
    width: 100%;
  }
  .steps-header-line {
    flex: 1;
    height: 3px;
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

  .steps-grid-2x3 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 26px 32px;
    width: 100%;
  }
  .step-card-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(16, 12, 9, 0.95);
    border: 3.5px solid #fbbf24;
    border-radius: 26px;
    padding: 26px 36px;
    min-height: 162px;
    box-shadow: 0 12px 35px rgba(0,0,0,0.85), inset 0 0 18px rgba(251, 191, 36, 0.14);
  }
  .step-card-left {
    display: flex;
    align-items: center;
    gap: 28px;
  }
  .step-num-badge {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 60%, #b45309 100%);
    border: 4.5px solid #ffffff;
    box-shadow: 0 6px 22px rgba(245, 158, 11, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 48px;
    font-weight: 900;
    color: #ffffff;
    flex-shrink: 0;
    text-shadow: 0 2px 5px rgba(0,0,0,0.7);
  }
  .step-text-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .step-title-text {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: 2px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 2px 8px rgba(0,0,0,0.8);
  }
  .step-sub-italic {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 27px;
    color: #fde047;
    letter-spacing: 1px;
  }
  .step-card-flourish {
    font-size: 28px;
    color: #fde047;
    opacity: 0.9;
  }

  /* 4. Architectural QR Card */
  .qr-showcase-card {
    width: 100%;
    background: #0b0806;
    border: 3.5px solid rgba(251, 191, 36, 0.72);
    border-radius: 40px;
    padding: 46px 68px;
    box-shadow:
      0 25px 70px rgba(0, 0, 0, 0.92),
      0 0 45px rgba(251, 191, 36, 0.22);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 64px;
    z-index: 10;
  }
  .qr-frame-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin: 10px;
  }
  .qr-corner-bracket {
    position: absolute;
    width: 48px;
    height: 48px;
    pointer-events: none;
    z-index: 10;
  }
  .b-tl { top: -15px; left: -15px; border-top: 6px solid #fbbf24; border-left: 6px solid #fbbf24; }
  .b-tr { top: -15px; right: -15px; border-top: 6px solid #fbbf24; border-right: 6px solid #fbbf24; }
  .b-bl { bottom: -15px; left: -15px; border-bottom: 6px solid #fbbf24; border-left: 6px solid #fbbf24; }
  .b-br { bottom: -15px; right: -15px; border-bottom: 6px solid #fbbf24; border-right: 6px solid #fbbf24; }

  .start-qr-pad {
    width: 660px;
    height: 660px;
    background: #ffffff;
    border-radius: 28px;
    padding: 26px;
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
  .qr-center-disc {
    position: absolute;
    width: 146px;
    height: 146px;
    border-radius: 50%;
    background: #0b0806;
    border: 5px solid #fbbf24;
    box-shadow: 0 0 35px rgba(251, 191, 36, 0.9), 0 6px 20px rgba(0,0,0,0.85);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 5;
  }
  .disc-monogram {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 44px;
    font-weight: 900;
    color: #fde047;
    letter-spacing: 3px;
    line-height: 1;
  }
  .disc-divider {
    width: 54px;
    height: 2.5px;
    background: #fbbf24;
    margin: 4px 0 3px 0;
  }
  .disc-sub {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 14px;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: 3px;
  }

  .qr-right-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 24px;
  }
  .scan-call-cartouche {
    background: #140f0b;
    border: 2.5px solid #fbbf24;
    border-radius: 36px;
    padding: 15px 46px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.6);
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
  .qr-quote-Main {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 50px;
    font-style: italic;
    font-weight: 700;
    line-height: 1.28;
    color: #ffffff;
    text-shadow: 0 4px 16px rgba(0,0,0,0.95);
  }
  .qr-prompt-primary {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 34px;
    font-style: italic;
    font-weight: 700;
    color: #fde047;
    letter-spacing: 1px;
  }
  .direct-url-pill {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #fde047;
    text-shadow: 0 0 16px rgba(251, 191, 36, 0.55);
  }

  /* 5. Clean Cardless Footer */
  .footer-unit {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 18px 16px 0 16px;
    border-top: 2.5px solid rgba(251, 191, 36, 0.45);
    z-index: 10;
  }
  .footer-quote {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 32px;
    font-style: italic;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 1.2px;
    text-shadow: 0 2px 10px rgba(0,0,0,0.9);
  }
  .footer-web-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #fde047;
    text-shadow: 0 0 14px rgba(251, 191, 36, 0.5);
  }
</style>
</head>
<body>
  <div class="poster-outer-border"></div>
  <div class="poster-inner-border"></div>
  <svg class="corner-flourish c-tl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-tr" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-bl" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>
  <svg class="corner-flourish c-br" viewBox="0 0 100 100"><path d="M 10 90 Q 10 10 90 10 Q 50 20 20 50 Q 10 70 10 90 Z" fill="#fde047"/></svg>

  <!-- 1. Heraldic Crest Header -->
  <div class="header-unit">
    <div class="crest-wings-row">
      <div class="crest-wing-line"></div>
      <div class="crest-logo-disc">
        <img src="data:image/png;base64,${logoBase64}" class="crest-logo-img" alt="Logo" />
      </div>
      <div class="crest-wing-line right"></div>
    </div>
    <div class="crest-title">HEALING MILESTONES</div>
    <div class="crest-subline">
      <span class="diamond">✦</span>
      <span>Celebrate Hope • Share Your Journey</span>
      <span class="diamond">✦</span>
    </div>
    <div class="header-divider-bar">
      <div class="h-line"></div>
      <div class="h-diamond">✦</div>
      <div class="h-line"></div>
    </div>
  </div>

  <!-- 2. Monumental Calligraphy & Royal Title -->
  <div class="hero-block">
    <div class="celebrating-tag">OFFICIAL PLATFORM LAUNCH</div>
    <div class="royal-calligraphy">Stories of Hope</div>
    <div class="quest-royal-cartouche">
      <div class="quest-title-text">✦ EVERY STEP IS A MILESTONE ✦</div>
      <div class="quest-sub-tagline">A Global Sanctuary for Real Recovery, Family Care &amp; Wellness</div>
    </div>
  </div>

  <!-- 3. Six Royal Numbered Bars (Exact Wedding Quest Style) -->
  <div class="steps-section">
    <div class="steps-header-row">
      <div class="steps-header-line"></div>
      <div class="steps-header-title">✦ INSIDE THE SANCTUARY ✦</div>
      <div class="steps-header-line right"></div>
    </div>

    <div class="steps-grid-2x3">
      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">1</div>
          <div class="step-text-group">
            <div class="step-title-text">STORIES OF HOPE</div>
            <div class="step-sub-italic">Real Recovery &amp; Audio Journeys</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>

      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">2</div>
          <div class="step-text-group">
            <div class="step-title-text">SHARE ANONYMOUSLY</div>
            <div class="step-sub-italic">100% Safe &amp; Guided Storytelling</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>

      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">3</div>
          <div class="step-text-group">
            <div class="step-title-text">GRATITUDE TREE</div>
            <div class="step-sub-italic">Daily Check-Ins That Bloom</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>

      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">4</div>
          <div class="step-text-group">
            <div class="step-title-text">TIME CAPSULES</div>
            <div class="step-sub-italic">Letters to Your Future Self</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>

      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">5</div>
          <div class="step-text-group">
            <div class="step-title-text">HM CONNECT</div>
            <div class="step-sub-italic">Link Family &amp; Doctors Live</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>

      <div class="step-card-box">
        <div class="step-card-left">
          <div class="step-num-badge">6</div>
          <div class="step-text-group">
            <div class="step-title-text">MEDICAL VAULT</div>
            <div class="step-sub-italic">Lab Trends &amp; Big-Screen Sync</div>
          </div>
        </div>
        <div class="step-card-flourish">✦</div>
      </div>
    </div>
  </div>

  <!-- 4. Commanding QR Code Card -->
  <div class="qr-showcase-card">
    <div class="qr-frame-wrapper">
      <div class="qr-corner-bracket b-tl"></div>
      <div class="qr-corner-bracket b-tr"></div>
      <div class="qr-corner-bracket b-bl"></div>
      <div class="qr-corner-bracket b-br"></div>
      <div class="start-qr-pad">
        <img src="${launchQrDataUrl}" class="start-qr-img" alt="QR Code" />
        <div class="qr-center-disc">
          <div class="disc-monogram">HM</div>
          <div class="disc-divider"></div>
          <div class="disc-sub">LAUNCH</div>
        </div>
      </div>
    </div>

    <div class="qr-right-info">
      <div class="scan-call-cartouche">
        <span class="scan-call-text">✦ SCAN TO EXPLORE ✦</span>
      </div>
      <div class="qr-quote-Main">
        “Your story can light the way for someone else.”
      </div>
      <div class="qr-prompt-primary">
        Point your smartphone camera to begin instantly
      </div>
      <div class="direct-url-pill">
        ✦ HEALINGMILESTONES.IN ✦
      </div>
    </div>
  </div>

  <!-- 5. Clean Cardless Footer -->
  <div class="footer-unit">
    <div class="footer-quote">“Nurturing hope and positivity, one milestone at a time.”</div>
    <div class="footer-web-tag">✦ HEALINGMILESTONES.IN ✦</div>
  </div>
</body>
</html>`;

  const tempHtml = path.join(__dirname, 'temp_easel_launch_2x3.html');
  fs.writeFileSync(tempHtml, html);

  const outArtifact = path.join(artifactDir, 'EASEL_LAUNCH_POSTER_2x3_FEET.png');
  const outPublic = path.join(outputDir, 'EASEL_LAUNCH_POSTER_2x3_FEET.png');

  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=2 --window-size=2400,3600 --screenshot="${outPublic}" "file://${tempHtml}"`, { stdio: 'inherit' });
  fs.copyFileSync(outPublic, outArtifact);
  fs.unlinkSync(tempHtml);

  console.log('Successfully rendered Single 2x3 ft Royal Launch Poster (4800 x 7200 px)!');
}

renderEaselLaunchPoster().catch(err => {
  console.error(err);
  process.exit(1);
});
