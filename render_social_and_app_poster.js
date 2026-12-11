const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

async function renderSocialAndAppPoster() {
  const logoPath = path.join(__dirname, 'public/logo.png');
  const logoBase64 = fs.readFileSync(logoPath).toString('base64');
  const cinzelBase64 = fs.readFileSync(path.join(__dirname, 'fonts/CinzelBold.ttf')).toString('base64');
  const pfBase64 = fs.readFileSync(path.join(__dirname, 'fonts/PlayfairBold.ttf')).toString('base64');

  const makeQrDataUrl = async (url) => {
    const svg = await QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#0a0a0a', light: '#ffffff' }
    });
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  };

  // Official Links
  const playStoreQr = await makeQrDataUrl('https://play.google.com/store/apps/details?id=com.genesisapps.healingmilestones');
  const instagramQr = await makeQrDataUrl('https://www.instagram.com/healingmilestones/');
  const whatsappQr  = await makeQrDataUrl('https://chat.whatsapp.com/JN3iZDXnVb9HgkbbEGwzv4?mode=gi_t');
  const telegramQr  = await makeQrDataUrl('https://t.me/+Ex7lEfq3s-U5Nzk1');

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const artifactDir = '/Users/aviraldixit/.gemini/antigravity/brain/c46e5759-a13b-4cdf-a016-1ddf31424f36';
  const outputDir = path.join(__dirname, 'public/qr_codes_for_print');

  // Royal Gold Vector Icons for the 4 Platforms
  const playIconSvg = `
    <svg viewBox="0 0 64 64">
      <!-- Android / Google Play Prism Triangle + Android Spark -->
      <path d="M16 11 L49 30 C51.5 31.5 51.5 32.5 49 34 L16 53 C14 54 12.5 52.8 12.5 50.5 L12.5 13.5 C12.5 11.2 14 10 16 11 Z" fill="rgba(251,191,36,0.20)" stroke="#fde047" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M13.5 12.5 L36 32 L13.5 51.5" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
      <path d="M36 32 L43.5 26.8 M36 32 L43.5 37.2" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;

  const instagramIconSvg = `
    <svg viewBox="0 0 64 64">
      <rect x="12" y="12" width="40" height="40" rx="11" fill="rgba(251,191,36,0.18)" stroke="#fde047" stroke-width="2.8"/>
      <circle cx="32" cy="32" r="10" stroke="#ffffff" stroke-width="2.8" fill="none"/>
      <circle cx="43.5" cy="20.5" r="2.6" fill="#fde047" stroke="none"/>
    </svg>`;

  const whatsappIconSvg = `
    <svg viewBox="0 0 64 64">
      <path d="M32 11 C20.4 11 11 20.2 11 31.5 C11 35.6 12.2 39.5 14.4 42.8 L11.5 53 L22.1 50.2 C25.2 51.9 28.5 52.8 32 52.8 C43.6 52.8 53 43.4 53 31.9 C53 20.4 43.6 11 32 11 Z" fill="rgba(251,191,36,0.18)" stroke="#fde047" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M25.5 23.5 C24.5 23.5 23 24.8 23 27.2 C23 30.2 26.2 34.8 29.8 37.8 C33.5 40.8 37.8 41.8 40 41 C41.8 40.3 42.5 38.6 42.2 37.5 L38.5 35.6 C37.8 35.3 37.1 35.6 36.5 36.4 L35.2 37.8 C33.2 36.8 30.5 34.5 29.2 32.2 L30.6 30.8 C31.2 30.1 31.4 29.3 31 28.5 L29.2 24.5 C28.8 23.7 26.5 23.5 25.5 23.5 Z" fill="#ffffff" stroke="none"/>
    </svg>`;

  const telegramIconSvg = `
    <svg viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="21" fill="rgba(251,191,36,0.16)" stroke="#fde047" stroke-width="2.6"/>
      <path d="M17 31.5 L45 20.5 L39.5 45.5 L29.5 37.8 L24.5 42 L25.5 34.8 L41 23.5 L23.5 33.8 Z" fill="rgba(255,255,255,0.92)" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`;

  const board3Html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @font-face { font-family: 'CinzelLocal'; src: url('data:font/ttf;base64,${cinzelBase64}') format('truetype'); font-weight: 700; }
  @font-face { font-family: 'PlayfairLocal'; src: url('data:font/ttf;base64,${pfBase64}') format('truetype'); font-weight: 700; }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: 2400px 3600px; margin: 0; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  body {
    width: 2400px;
    height: 3600px;
    background: #050403;
    background-image:
      radial-gradient(circle at 50% 20%, rgba(180, 83, 9, 0.24) 0%, transparent 52%),
      radial-gradient(circle at 50% 70%, rgba(146, 64, 14, 0.20) 0%, transparent 56%);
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

  /* Brand Header — Exact Match to Board 2 */
  .b3-header-unit {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    width: 100%;
    z-index: 10;
  }
  .b3-crest-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 36px;
    width: 100%;
    position: relative;
  }
  .b3-wing-line {
    width: 480px;
    height: 3.5px;
    background: linear-gradient(90deg, transparent, #fbbf24 60%, #fef08a 100%);
    z-index: 3;
  }
  .b3-wing-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 40%, transparent 100%);
  }
  /* 100% Round Mathematical Radial Halo */
  .b3-logo-halo-wrap {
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
  .b3-logo-disc {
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
  .b3-logo-disc::before {
    content: '';
    position: absolute;
    inset: 8px;
    border: 2.5px solid #fef08a;
    border-radius: 50%;
    opacity: 0.85;
    pointer-events: none;
  }
  .b3-logo-img { width: 100%; height: 100%; object-fit: cover; }

  .b3-brand-name {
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
  .b3-brand-tagline {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-size: 40px;
    font-style: italic;
    font-weight: 700;
    color: #fde047;
    letter-spacing: 2.5px;
    margin-top: 8px;
    text-shadow: 0 2px 12px rgba(0,0,0,0.9);
  }

  .b3-section-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
    width: 100%;
    margin-top: 88px;
  }
  .b3-sec-line {
    flex: 1;
    height: 3px;
    background: linear-gradient(90deg, transparent, #fbbf24 85%, #fef08a 100%);
  }
  .b3-sec-line.right {
    background: linear-gradient(90deg, #fef08a 0%, #fbbf24 15%, transparent 100%);
  }
  .b3-sec-title {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 40px;
    font-weight: 900;
    letter-spacing: 8px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 2px 14px rgba(0,0,0,0.9);
    white-space: nowrap;
  }

  /* 4-QR Open Left-Right Alternating Hub Container */
  .qr-zigzag-container {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 100%;
    flex: 1;
    margin: 76px 0 96px 0;
    padding: 0 24px;
    z-index: 10;
  }

  .qr-lr-row {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 50px;
    width: 100%;
    position: relative;
  }
  .qr-lr-row.right-pattern {
    flex-direction: row-reverse;
    text-align: right;
  }

  /* QR Showcase Box with 100% Round Radial Glow Backdrop (Single Flat Layer) */
  .qr-pedestal-wrap {
    position: relative;
    width: 520px;
    height: 520px;
    margin: -67px -40px -67px -67px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(251, 191, 36, 0.44) 0%,
      rgba(251, 191, 36, 0.28) 46%,
      rgba(251, 191, 36, 0.10) 60%,
      transparent 72%
    );
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .qr-lr-row.right-pattern .qr-pedestal-wrap {
    margin: -67px -67px -67px -40px;
  }

  .qr-frame-inner {
    position: relative;
    width: 386px;
    height: 386px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .qr-corner-b {
    position: absolute;
    width: 44px;
    height: 44px;
    pointer-events: none;
  }
  .qb-tl { top: -10px; left: -10px; border-top: 6px solid #fde047; border-left: 6px solid #fde047; border-top-left-radius: 14px; }
  .qb-tr { top: -10px; right: -10px; border-top: 6px solid #fde047; border-right: 6px solid #fde047; border-top-right-radius: 14px; }
  .qb-bl { bottom: -10px; left: -10px; border-bottom: 6px solid #fde047; border-left: 6px solid #fde047; border-bottom-left-radius: 14px; }
  .qb-br { bottom: -10px; right: -10px; border-bottom: 6px solid #fde047; border-right: 6px solid #fde047; border-bottom-right-radius: 14px; }

  .qr-white-card {
    width: 372px;
    height: 372px;
    background: #ffffff;
    border-radius: 26px;
    padding: 18px;
    border: 6px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .qr-white-card img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
  }
  .qr-center-badge {
    position: absolute;
    width: 86px;
    height: 86px;
    border-radius: 50%;
    background: #0b0806;
    border: 4.5px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 5;
  }
  .qr-center-badge svg {
    width: 52px;
    height: 52px;
  }

  /* Connector Line + Diamond */
  .qr-connector {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-shrink: 0;
  }
  .qr-connector-line {
    width: 64px;
    height: 3.5px;
    background: linear-gradient(90deg, #fbbf24, #fef08a);
  }
  .qr-connector-diamond {
    font-size: 28px;
    color: #fde047;
  }

  /* Text Details Block */
  .qr-info-block {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 1380px;
  }
  .qr-lr-row.right-pattern .qr-info-block {
    align-items: flex-end;
  }

  .qr-title-line {
    display: flex;
    align-items: center;
    gap: 22px;
  }
  .qr-lr-row.right-pattern .qr-title-line {
    flex-direction: row-reverse;
  }

  .platform-mini-medallion {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #271c12 0%, #0b0806 78%);
    border: 3.5px solid #fbbf24;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .platform-mini-medallion svg {
    width: 48px;
    height: 48px;
  }

  .qr-heading {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 54px;
    font-weight: 900;
    letter-spacing: 4.5px;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 4px 14px rgba(0,0,0,0.95);
  }

  .qr-pill-tag {
    padding: 7px 26px;
    border-radius: 30px;
    border: 2px solid #fbbf24;
    background: rgba(251, 191, 36, 0.15);
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 4px;
    color: #fde047;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .qr-desc {
    font-family: 'PlayfairLocal', Georgia, serif;
    font-style: italic;
    font-size: 36px;
    font-weight: 700;
    line-height: 1.3;
    color: #fde047;
    letter-spacing: 0.8px;
    text-shadow: 0 3px 10px rgba(0,0,0,0.95);
  }

  .qr-action-cta {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: 5px;
    color: rgba(255, 255, 255, 0.92);
    text-transform: uppercase;
    margin-top: 2px;
  }

  /* Open Filigree Divider Between Rows */
  .zigzag-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 82%;
    margin: 0 auto;
    gap: 20px;
    opacity: 0.78;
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

  /* High-Visibility Footer Unit */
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
    text-shadow: 0 4px 14px rgba(0,0,0,0.95);
  }
  .footer-web-tag {
    font-family: 'CinzelLocal', Georgia, serif;
    font-size: 36px;
    font-weight: 800;
    letter-spacing: 7px;
    color: #fde047;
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

  <!-- 1. BRAND HEADER (HEALING MILESTONES) -->
  <div class="b3-header-unit">
    <div class="b3-crest-row">
      <div class="b3-wing-line"></div>
      <div class="b3-logo-halo-wrap">
        <div class="b3-logo-disc">
          <img src="data:image/png;base64,${logoBase64}" class="b3-logo-img" alt="Healing Milestones Logo" />
        </div>
      </div>
      <div class="b3-wing-line right"></div>
    </div>
    <div class="b3-brand-name">HEALING MILESTONES</div>
    <div class="b3-brand-tagline">✦ Every Step Forward is a Milestone ✦</div>

    <div class="b3-section-banner">
      <div class="b3-sec-line"></div>
      <div class="b3-sec-title">✦ GET THE ANDROID APP &amp; JOIN OUR COMMUNITY ✦</div>
      <div class="b3-sec-line right"></div>
    </div>
  </div>

  <!-- 2. 4-QR COMMUNITY & APP HUB IN OPEN LEFT-RIGHT ALTERNATING PATTERN -->
  <div class="qr-zigzag-container">

    <!-- ROW 1: LEFT QR -> RIGHT TEXT (ANDROID APP ON GOOGLE PLAY) -->
    <div class="qr-lr-row left-pattern">
      <div class="qr-pedestal-wrap">
        <div class="qr-frame-inner">
          <div class="qr-corner-b qb-tl"></div>
          <div class="qr-corner-b qb-tr"></div>
          <div class="qr-corner-b qb-bl"></div>
          <div class="qr-corner-b qb-br"></div>
          <div class="qr-white-card">
            <img src="${playStoreQr}" alt="Google Play QR" />
            <div class="qr-center-badge">${playIconSvg}</div>
          </div>
        </div>
      </div>
      <div class="qr-connector">
        <div class="qr-connector-line"></div>
        <div class="qr-connector-diamond">✦</div>
      </div>
      <div class="qr-info-block">
        <div class="qr-title-line">
          <div class="platform-mini-medallion">${playIconSvg}</div>
          <div class="qr-heading">ANDROID APP</div>
          <div class="qr-pill-tag">GOOGLE PLAY STORE</div>
        </div>
        <div class="qr-desc">Official Android app for Gratitude Tree, Time Capsules &amp; Medical Vault</div>
        <div class="qr-action-cta">✦ SCAN TO INSTALL ON GOOGLE PLAY ✦</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ROW 2: LEFT TEXT <- RIGHT QR (INSTAGRAM @HEALINGMILESTONES) -->
    <div class="qr-lr-row right-pattern">
      <div class="qr-pedestal-wrap">
        <div class="qr-frame-inner">
          <div class="qr-corner-b qb-tl"></div>
          <div class="qr-corner-b qb-tr"></div>
          <div class="qr-corner-b qb-bl"></div>
          <div class="qr-corner-b qb-br"></div>
          <div class="qr-white-card">
            <img src="${instagramQr}" alt="Instagram QR" />
            <div class="qr-center-badge">${instagramIconSvg}</div>
          </div>
        </div>
      </div>
      <div class="qr-connector">
        <div class="qr-connector-diamond">✦</div>
        <div class="qr-connector-line"></div>
      </div>
      <div class="qr-info-block">
        <div class="qr-title-line">
          <div class="platform-mini-medallion">${instagramIconSvg}</div>
          <div class="qr-heading">INSTAGRAM</div>
          <div class="qr-pill-tag">OFFICIAL PAGE</div>
        </div>
        <div class="qr-desc">Follow us for daily stories of hope, recovery reels &amp; community spotlights</div>
        <div class="qr-action-cta">✦ SCAN TO FOLLOW HEALING MILESTONES ✦</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ROW 3: LEFT QR -> RIGHT TEXT (WHATSAPP COMMUNITY) -->
    <div class="qr-lr-row left-pattern">
      <div class="qr-pedestal-wrap">
        <div class="qr-frame-inner">
          <div class="qr-corner-b qb-tl"></div>
          <div class="qr-corner-b qb-tr"></div>
          <div class="qr-corner-b qb-bl"></div>
          <div class="qr-corner-b qb-br"></div>
          <div class="qr-white-card">
            <img src="${whatsappQr}" alt="WhatsApp QR" />
            <div class="qr-center-badge">${whatsappIconSvg}</div>
          </div>
        </div>
      </div>
      <div class="qr-connector">
        <div class="qr-connector-line"></div>
        <div class="qr-connector-diamond">✦</div>
      </div>
      <div class="qr-info-block">
        <div class="qr-title-line">
          <div class="platform-mini-medallion">${whatsappIconSvg}</div>
          <div class="qr-heading">WHATSAPP CIRCLE</div>
          <div class="qr-pill-tag">DAILY POSITIVITY</div>
        </div>
        <div class="qr-desc">Join our supportive WhatsApp circle for daily encouragement &amp; updates</div>
        <div class="qr-action-cta">✦ SCAN TO JOIN WHATSAPP GROUP ✦</div>
      </div>
    </div>

    <div class="zigzag-divider">
      <div class="zigzag-divider-line"></div>
      <div class="zigzag-divider-star">✦</div>
      <div class="zigzag-divider-line"></div>
    </div>

    <!-- ROW 4: LEFT TEXT <- RIGHT QR (TELEGRAM COMMUNITY) -->
    <div class="qr-lr-row right-pattern">
      <div class="qr-pedestal-wrap">
        <div class="qr-frame-inner">
          <div class="qr-corner-b qb-tl"></div>
          <div class="qr-corner-b qb-tr"></div>
          <div class="qr-corner-b qb-bl"></div>
          <div class="qr-corner-b qb-br"></div>
          <div class="qr-white-card">
            <img src="${telegramQr}" alt="Telegram QR" />
            <div class="qr-center-badge">${telegramIconSvg}</div>
          </div>
        </div>
      </div>
      <div class="qr-connector">
        <div class="qr-connector-diamond">✦</div>
        <div class="qr-connector-line"></div>
      </div>
      <div class="qr-info-block">
        <div class="qr-title-line">
          <div class="platform-mini-medallion">${telegramIconSvg}</div>
          <div class="qr-heading">TELEGRAM GROUP</div>
          <div class="qr-pill-tag">GLOBAL SANCTUARY</div>
        </div>
        <div class="qr-desc">Connect globally with members, families, caregivers &amp; wellness advocates</div>
        <div class="qr-action-cta">✦ SCAN TO JOIN TELEGRAM COMMUNITY ✦</div>
      </div>
    </div>

  </div>

  <!-- 3. HIGH-VISIBILITY FOOTER (CLEAR OF CORNERS) -->
  <div class="footer-unit">
    <div class="footer-quote">“Nurturing hope and positivity, one milestone at a time.”</div>
    <div class="footer-web-tag">✦ HEALINGMILESTONES.IN • STAY CONNECTED EVERY DAY ✦</div>
  </div>
</body>
</html>`;

  const tempHtml3 = path.join(__dirname, 'temp_easel_board_3.html');
  fs.writeFileSync(tempHtml3, board3Html);

  const outPublic3 = path.join(outputDir, 'EASEL_BOARD_3_APP_AND_SOCIAL_HUB.png');
  const outArtifact3 = path.join(artifactDir, 'EASEL_BOARD_3_APP_AND_SOCIAL_HUB.png');

  // Render 300 DPI (7200 x 10800 px) Master PNG for Board 3
  execSync(`"${chromePath}" --headless --disable-gpu --force-device-scale-factor=3 --window-size=2400,3600 --screenshot="${outPublic3}" "file://${tempHtml3}"`, { stdio: 'inherit' });
  fs.copyFileSync(outPublic3, outArtifact3);
  fs.unlinkSync(tempHtml3);

  // Also generate Lossless 300 DPI PDF for Board 3 AND a 3-Page Combined PDF of all 3 Boards
  const outPublic1 = path.join(outputDir, 'EASEL_BOARD_1_THE_MISSION_AND_QR.png');
  const outPublic2 = path.join(outputDir, 'EASEL_BOARD_2_ECOSYSTEM_SHOWCASE.png');
  const outPdf3Public = path.join(outputDir, 'EASEL_BOARD_3_APP_AND_SOCIAL_HUB_2x3_FEET.pdf');
  const outPdfAll3Public = path.join(outputDir, 'EASEL_BOARDS_ALL_3_COMBINED_2x3_FEET.pdf');

  const swiftScriptPath = path.join(__dirname, 'temp_build_board3_pdf.swift');
  const swiftCode = `
import Foundation
import CoreGraphics

func makePdf(paths: [String], outPath: String) {
  let outUrl = URL(fileURLWithPath: outPath)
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
}

makePdf(paths: ["${outPublic3}"], outPath: "${outPdf3Public}")
makePdf(paths: ["${outPublic1}", "${outPublic2}", "${outPublic3}"], outPath: "${outPdfAll3Public}")
`;
  fs.writeFileSync(swiftScriptPath, swiftCode);
  execSync(`swift "${swiftScriptPath}"`, { stdio: 'inherit' });
  fs.unlinkSync(swiftScriptPath);

  console.log('Successfully rendered Board 3 (7200 x 10800 px @ 300 DPI) + PDFs!');
}

renderSocialAndAppPoster().catch(err => {
  console.error(err);
  process.exit(1);
});
