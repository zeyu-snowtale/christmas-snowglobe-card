import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const previewPath = path.join(rootDir, 'preview.html');
const shotsDir = path.join(rootDir, 'screenshots');
fs.mkdirSync(shotsDir, { recursive: true });

function findExecutable() {
  const home = os.homedir();
  const pwCacheDirs = [
    path.join(home, 'Library', 'Caches', 'ms-playwright'),
    path.join(home, '.cache', 'ms-playwright'),
    path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'),
  ];
  for (const dir of pwCacheDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const entry of entries) {
      const candidates = [
        path.join(dir, entry, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(dir, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(dir, entry, 'chrome-linux', 'chrome'),
        path.join(dir, entry, 'chrome-win', 'chrome.exe'),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  const systemCandidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  for (const p of systemCandidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  [PASS] ${msg}`);
}

async function waitForTextures(page) {
  await page.waitForFunction(
    () => window.__CARD_DEBUG__ && window.__CARD_DEBUG__.getGlobeState().ornamentTexturesLoaded === true,
    null,
    { timeout: 10000 }
  );
}

async function runDesktopOfflineSuite(browser) {
  console.log('\n=== 1. Desktop Offline (file://) Suite — 3D Pop-Up Opening + Snowglobe ===');
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} (${req.failure()?.errorText})`));

  await page.goto(`file://${previewPath}`, { waitUntil: 'load' });
  await waitForTextures(page);
  await page.waitForTimeout(350);

  // Check cover screen (live 3D closed pine & gold hardcover card on holiday table!)
  const openBtn = page.locator('#btn-open-card');
  const langBtn = page.locator('#btn-lang');
  assert(await openBtn.isVisible(), 'Cover displays "Open your Christmas" button over live 3D greeting card');
  assert((await openBtn.textContent()).trim() === 'Open your Christmas', 'Open CTA copy matches English requirement');
  assert(await langBtn.isVisible(), 'Language toggle button ("中文" / "EN") is immediately visible on cover');
  await page.screenshot({ path: path.join(shotsDir, '01-cover-desktop.png') });

  // Click open -> starts music + plays 3D opening choreography + exposes Pause & Skip
  await openBtn.click();
  await page.waitForTimeout(450);
  const pauseBtn = page.locator('#btn-intro-pause');
  const skipBtn = page.locator('#btn-skip-intro');
  assert(await pauseBtn.isVisible(), 'Pause button appears during 3D opening animation');
  assert(await skipBtn.isVisible(), 'Explore/Skip button appears during 3D opening animation');

  const musicAfterOpen = await page.evaluate(() => window.__CARD_DEBUG__.getMusicState());
  assert(musicAfterOpen.isPlaying === true, 'Music starts automatically upon opening the card');

  // Test Pause & Resume
  await pauseBtn.click();
  await page.waitForTimeout(100);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getIntroState())) === 'paused', 'Pause control pauses 3D opening animation');
  await pauseBtn.click();
  await page.waitForTimeout(100);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getIntroState())) === 'opening', 'Resume control resumes 3D opening animation');

  // Capture deterministic keyframes of all 4 dramatic 3D pop-up beats for visual inspection!
  await page.evaluate(() => window.__CARD_DEBUG__.setOpeningTime(1.15));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotsDir, '02a-opening-hinge-star.png') });

  await page.evaluate(() => window.__CARD_DEBUG__.setOpeningTime(3.35));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotsDir, '02b-opening-starburst-popup.png') });

  await page.evaluate(() => window.__CARD_DEBUG__.setOpeningTime(5.72));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotsDir, '02c-opening-glass-sweep.png') });

  await page.evaluate(() => window.__CARD_DEBUG__.setOpeningTime(7.35));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotsDir, '02d-opening-star-lock.png') });

  // Resume through Act 4 docking transition & settle into interactive mode
  await skipBtn.click();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getIntroState() === 'entered', null, { timeout: 4000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(shotsDir, '03-desktop-front.png') });

  // Verify letter copy contains To ... & Merry Christmas!
  const letterText = await page.locator('.stationery-card').innerText();
  assert(letterText.includes('To ') && letterText.includes('Merry Christmas!'), 'Cream letter contains "To ..." and "Merry Christmas!"');
  assert(
    letterText.includes('May your Christmas be filled with little moments of wonder.'),
    'Letter contains configured English blessing'
  );

  // Test Replay ("Replay" top button) + Skip + zero audio overlap
  await page.locator('#btn-replay').click();
  await page.waitForTimeout(260);
  assert(await openBtn.isVisible(), 'Replay returns smoothly to live 3D closed card cover');
  await openBtn.click();
  await page.waitForTimeout(250);
  await skipBtn.click();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getIntroState() === 'entered', null, { timeout: 3000 });
  await page.waitForTimeout(300);
  const musicAfterReplay = await page.evaluate(() => window.__CARD_DEBUG__.getMusicState());
  assert(musicAfterReplay.isPlaying === true, 'Music remains cleanly active without restarting/duplicating on Replay');

  // Music toggle off -> on
  await page.locator('#btn-music').click();
  await page.waitForTimeout(120);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getMusicState().isPlaying)) === false, 'Music toggle pauses audio');
  await page.locator('#btn-music').click();
  await page.waitForTimeout(120);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getMusicState().isPlaying)) === true, 'Music toggle resumes audio');

  // Test real drag rotation (and verify dragging does NOT open a photo modal!)
  const canvasBox = await page.locator('.snowglobe-canvas').boundingBox();
  assert(canvasBox && canvasBox.width > 400 && canvasBox.height > 400, '3D snowglobe canvas docked at hero size');

  const beforeDrag = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  await page.mouse.move(canvasBox.x + canvasBox.width * 0.5, canvasBox.y + canvasBox.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + canvasBox.width * 0.5 + 160, canvasBox.y + canvasBox.height * 0.5 - 30, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(450);

  const afterDrag = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  const modalAfterDrag = await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().isOpen);
  assert(Math.abs(afterDrag.azimuthDeg - beforeDrag.azimuthDeg) > 12, `Mouse drag orbits camera (${beforeDrag.azimuthDeg}° -> ${afterDrag.azimuthDeg}°)`);
  assert(modalAfterDrag === false, 'Dragging on globe does not mistakenly trigger a photo modal');

  // Test wheel zoom bounds
  await page.mouse.move(canvasBox.x + canvasBox.width * 0.5, canvasBox.y + canvasBox.height * 0.5);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -180);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(400);
  const afterZoomIn = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  assert(afterZoomIn.distance < afterDrag.distance && afterZoomIn.distance >= 4.0, `Zoom in bounded cleanly (dist=${afterZoomIn.distance})`);

  // Test Front View smooth reset
  await page.locator('#btn-front-view').click();
  await page.waitForTimeout(980);
  const afterFront = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  assert(Math.abs(afterFront.azimuthDeg) < 3 && Math.abs(afterFront.distance - 7.35) < 0.25, `Front View smoothly resets camera (az=${afterFront.azimuthDeg}°, dist=${afterFront.distance})`);

  // Test Auto Orbit
  await page.locator('#btn-auto-orbit').click();
  await page.waitForTimeout(1000);
  const afterOrbit = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  assert(afterOrbit.autoOrbit === true && Math.abs(afterOrbit.azimuthDeg - afterFront.azimuthDeg) > 0.8, `Auto Orbit advances camera angle (${afterFront.azimuthDeg}° -> ${afterOrbit.azimuthDeg}°)`);
  await page.locator('#btn-auto-orbit').click();

  // Capture Side View, Back View, and Pitch+Zoom View
  await page.evaluate(() => window.__CARD_DEBUG__.setGlobeView(92, 84, 7.2));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(shotsDir, '04-desktop-side.png') });

  await page.evaluate(() => window.__CARD_DEBUG__.setGlobeView(176, 84, 7.2));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(shotsDir, '05-desktop-back.png') });

  await page.evaluate(() => window.__CARD_DEBUG__.setGlobeView(-32, 62, 4.85));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(shotsDir, '06-desktop-pitch-zoom.png') });

  // Reset to front & test Let It Snow burst + verify vintage 3D steam train glides around railway
  await page.evaluate(() => window.__CARD_DEBUG__.setGlobeView(0, 86, 7.35));
  await page.waitForTimeout(200);
  const trainBefore = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().trainAngle);
  await page.locator('#btn-let-it-snow').click();
  await page.waitForTimeout(650);
  const snowState = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState());
  assert(snowState.snowBurstEnergy > 0.65, `Let It Snow boosts snowfall swirl energy (${snowState.snowBurstEnergy})`);
  assert(snowState.trainAngle !== trainBefore, `Vintage 3D Christmas train glides smoothly around golden railway (${trainBefore} -> ${snowState.trainAngle})`);
  await page.screenshot({ path: path.join(shotsDir, '07-desktop-snow-burst.png') });

  // Test clickable 3D tree-top Star Wish easter egg!
  const starPt = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().starPoint);
  await page.mouse.click(starPt.x, starPt.y);
  await page.waitForTimeout(350);
  const afterStar = await page.evaluate(() => ({
    wishEnergy: window.__CARD_DEBUG__.getGlobeState().starWishEnergy,
    noteVisible: !document.getElementById('secret-note').hidden,
    badge: document.getElementById('secret-note-badge').textContent,
  }));
  assert(afterStar.wishEnergy > 0.3 && afterStar.noteVisible && afterStar.badge.includes('Starlight Wish'), `Clicking 3D tree-top star triggers wish burst & secret note (${afterStar.badge})`);
  await page.screenshot({ path: path.join(shotsDir, '14-star-wish-secret.png') });
  await page.locator('#btn-secret-close').click();
  await page.waitForTimeout(320);

  // Test clickable 3D hinged Secret Gift Box!
  const gift0Pt = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().secretGiftPoints[0]);
  await page.mouse.click(gift0Pt.x, gift0Pt.y);
  await page.waitForTimeout(420);
  const afterGift = await page.evaluate(() => ({
    openGiftIndex: window.__CARD_DEBUG__.getGlobeState().openGiftIndex,
    noteVisible: !document.getElementById('secret-note').hidden,
    badge: document.getElementById('secret-note-badge').textContent,
  }));
  assert(afterGift.openGiftIndex === 0 && afterGift.noteVisible && afterGift.badge.includes('Hidden Gift'), `Clicking 3D wrapped gift opens hinged lid & reveals secret note (${afterGift.badge})`);
  await page.screenshot({ path: path.join(shotsDir, '15-secret-gift-open.png') });
  await page.locator('#btn-secret-close').click();
  await page.waitForTimeout(320);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().openGiftIndex)) === -1, 'Closing secret note closes 3D gift lid cleanly');

  // Click a real 3D photo charm on the tree!
  const charm0Pt = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().ornaments[0]);
  assert(charm0Pt && charm0Pt.facingCamera, 'Photo 1 ornament faces camera cleanly in Front View');
  await page.mouse.click(charm0Pt.x, charm0Pt.y);
  await page.waitForFunction(() => window.__CARD_DEBUG__.getPhotoViewerState().stageState === 'revealed', null, { timeout: 3000 });
  await page.waitForTimeout(760);

  const photo1State = await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState());
  assert(photo1State.isOpen && photo1State.currentIndex === 0, 'Clicking 3D ornament on tree opens Photo 1 modal');
  assert(photo1State.frameRect.height > photo1State.frameRect.width, `Portrait Photo 1 gets vertical uncropped frame (${Math.round(photo1State.frameRect.width)}x${Math.round(photo1State.frameRect.height)})`);
  await page.screenshot({ path: path.join(shotsDir, '08-photo-portrait-flip.png') });

  // Flip Photo 1 to its 3D Handwritten Postcard Backside Note!
  await page.locator('.photo-modal__flip-btn').click();
  await page.waitForTimeout(700);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().isShowingNote)) === true, 'Flip for note rotates photo 180° to handwritten Christmas postcard backside');
  await page.screenshot({ path: path.join(shotsDir, '16-photo-backside-note.png') });

  // Press F key to flip back to front photo
  await page.keyboard.press('f');
  await page.waitForTimeout(700);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().isShowingNote)) === false, 'Pressing F flips postcard cleanly back to photo face');

  // Navigate next with ArrowRight to Photo 2 (Landscape 4:3)
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    () => {
      const s = window.__CARD_DEBUG__.getPhotoViewerState();
      return s.currentIndex === 1 && s.stageState === 'revealed';
    },
    null,
    { timeout: 3000 }
  );
  await page.waitForTimeout(760);
  const photo2State = await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState());
  assert(photo2State.frameRect.width > photo2State.frameRect.height, `Landscape Photo 2 gets horizontal uncropped frame (${Math.round(photo2State.frameRect.width)}x${Math.round(photo2State.frameRect.height)})`);
  await page.screenshot({ path: path.join(shotsDir, '09-photo-landscape-flip.png') });

  // ArrowLeft & Escape close
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(260);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().currentIndex)) === 0, 'ArrowLeft steps back to Photo 1');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().isOpen)) === false, 'Escape closes photo modal');

  // Zero-Flash First Frame under simulated slow decode (280ms) + rapid switch + fast close/reopen
  await page.evaluate(() => { window.__PHOTO_DECODE_DELAY_MS__ = 280; });
  await page.locator('.keepsake-thumb[data-photo-index="2"]').click();
  let flashedDuringLoad = false;
  for (let t = 0; t < 6; t++) {
    await page.waitForTimeout(35);
    const snap = await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState());
    if (snap.stageState === 'hidden' && (snap.imgVisibility === 'visible' || Number(snap.stageOpacity) > 0.05)) {
      flashedDuringLoad = true;
    }
  }
  assert(!flashedDuringLoad, 'Zero flash while decoding slow photo (image stays hidden until decoded & primed)');

  await page.locator('.photo-modal__nav--next').click();
  await page.waitForTimeout(60);
  await page.locator('.photo-modal__close').click();
  await page.waitForTimeout(50);
  await page.evaluate(() => { window.__PHOTO_DECODE_DELAY_MS__ = 0; });
  await page.locator('.keepsake-thumb[data-photo-index="3"]').click();
  await page.waitForFunction(
    () => {
      const s = window.__CARD_DEBUG__.getPhotoViewerState();
      return s.isOpen && s.currentIndex === 3 && s.stageState === 'revealed';
    },
    null,
    { timeout: 3000 }
  );
  await page.waitForTimeout(750);
  const photo4State = await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState());
  assert(photo4State.currentIndex === 3 && photo4State.frameRect.width > photo4State.frameRect.height, 'Rapid switch + fast close/reopen settles cleanly on wide Photo 4');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);

  // Test Live Bilingual Switch (EN -> 中文 -> EN) across stage, letter, postcard back & secret notes
  await langBtn.click();
  await page.waitForTimeout(250);
  const zhState = await page.evaluate(() => ({
    lang: window.__CARD_DEBUG__.getLanguage(),
    htmlLang: document.documentElement.lang,
    letter: document.querySelector('.stationery-card').innerText,
    snowBtn: document.getElementById('btn-let-it-snow').innerText.trim(),
    langBtnText: document.getElementById('btn-lang').innerText.trim(),
  }));
  assert(zhState.lang === 'zh' && zhState.htmlLang === 'zh-CN', 'Language switcher switches cleanly to zh-CN');
  assert(zhState.letter.includes('致 ') && zhState.letter.includes('圣诞快乐！'), 'Stationery letter updates live to Chinese copy');
  assert(zhState.snowBtn === '再下一场雪' && zhState.langBtnText === 'EN', 'Controls & language toggle update to Chinese labels');
  await page.screenshot({ path: path.join(shotsDir, '17-desktop-zh.png') });

  // Open photo & flip to Chinese handwritten postcard backside
  await page.locator('.keepsake-thumb[data-photo-index="0"]').click();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getPhotoViewerState().stageState === 'revealed', null, { timeout: 3000 });
  await page.waitForTimeout(740);
  await page.locator('.photo-modal__flip-btn').click();
  await page.waitForTimeout(700);
  const zhPostcardText = await page.locator('.flip-card__note-view').innerText();
  assert(zhPostcardText.includes('十二月') && zhPostcardText.includes('暖烛微光旁'), 'Photo postcard backside updates cleanly to Chinese note');
  await page.screenshot({ path: path.join(shotsDir, '18-desktop-zh-postcard.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);

  // Verify secret star note in Chinese
  const starPtZh = await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().starPoint);
  await page.mouse.click(starPtZh.x, starPtZh.y);
  await page.waitForTimeout(320);
  const zhStarBadge = await page.locator('#secret-note-badge').innerText();
  assert(zhStarBadge.includes('星光心愿'), `Tree-top star secret note renders in Chinese (${zhStarBadge})`);
  await page.locator('#btn-secret-close').click();
  await page.waitForTimeout(220);

  // Switch back to English cleanly
  await langBtn.click();
  await page.waitForTimeout(180);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getLanguage())) === 'en', 'Language switcher round-trips cleanly back to English');

  // Test Zero-Server Personal Multi-Photo (4 Photos!) + Letter: multi-select 4 photos -> compress locally -> hang on ALL 4 3D tree ornaments + C-spot -> copy v2 URL!
  await langBtn.click(); // test Chinese multi-photo + letter hanging flow!
  await page.waitForTimeout(180);
  await page.locator('#btn-hang-letter').click();
  await page.waitForTimeout(260);
  await page.fill('#compose-to', '小鹿');
  await page.fill('#compose-from', '木猫');
  await page.fill('#compose-heading', '圣诞夜快乐！');
  await page.fill('#compose-body', '把今年最想留住的四张瞬间，连同今晚的雪光一起挂满你的圣诞树。');
  await page.setInputFiles('#compose-photo-input', [
    path.join(rootDir, 'assets/photos/photo-2.jpg'),
    path.join(rootDir, 'assets/photos/photo-4.jpg'),
    path.join(rootDir, 'assets/photos/photo-1.jpg'),
    path.join(rootDir, 'assets/photos/photo-3.jpg'),
  ]);
  await page.waitForFunction(() => document.querySelectorAll('#compose-photo-slots .photo-slot.is-filled').length === 4, null, { timeout: 8000 });
  const photoMetaText = await page.locator('#compose-photo-meta').innerText();
  assert(photoMetaText.includes('4 / 4') && photoMetaText.includes('KB'), `Multi-select 4 photos compress adaptively in browser (${photoMetaText})`);
  await page.locator('.seal-choice[data-seal="crimson"]').click();
  await page.locator('#btn-compose-submit').click();
  await page.waitForTimeout(550);

  const shareUrl = await page.locator('#share-url-input').inputValue();
  assert(shareUrl.includes('#letter=2.') && shareUrl.length < 18000, `Hanging 4 photos + letter generates compact v2 zero-server #letter=2. URL (len=${shareUrl.length})`);
  await page.locator('#btn-share-preview').click();
  await page.waitForFunction(() => {
    const g = window.__CARD_DEBUG__.getGlobeState();
    return g.customPhotoLoaded === true && g.customOrnamentsLoaded === 4;
  }, null, { timeout: 6000 });
  await page.waitForTimeout(750);

  const hungState = await page.evaluate(() => ({
    globe: window.__CARD_DEBUG__.getGlobeState(),
    callout: window.__CARD_DEBUG__.getCalloutState(),
    ribbonVisible: !document.getElementById('stationery-personal-ribbon').hidden,
    stationeryGalleryCount: document.querySelectorAll('#stationery-hung-gallery .hung-gallery__item').length,
    customThumbCount: document.querySelectorAll('.keepsake-thumb.is-custom-photo').length,
    stationeryText: document.getElementById('stationery-card').innerText,
  }));
  assert(
    hungState.globe.hasCustomLetter === true &&
      hungState.globe.customPhotoCount === 4 &&
      hungState.globe.customOrnamentsLoaded === 4 &&
      hungState.globe.customPhotoLoaded === true &&
      Boolean(hungState.globe.hangingLetterPoint),
    'All 4 uploaded photos hang onto the 4 3D tree ornaments & glowing front keepsake'
  );
  assert(!hungState.callout.hidden && hungState.callout.text.includes('4 张照片'), `Floating 3D callout highlights 4 hung photos (${hungState.callout.text})`);
  assert(
    hungState.ribbonVisible && hungState.stationeryGalleryCount === 4 && hungState.customThumbCount === 4,
    'Right-hand stationery displays 4-photo gallery grid, 4 highlighted keepsake circles & ribbon'
  );
  await page.screenshot({ path: path.join(shotsDir, '20-desktop-hung-letter.png') });

  // Click the actual 3D glowing hanging photo keepsake on the tree to open reader with 4-photo gallery!
  const envPt = hungState.globe.hangingLetterPoint;
  await page.mouse.click(envPt.x, envPt.y);
  await page.waitForTimeout(380);
  const readerAudit = await page.evaluate(() => ({
    open: !document.getElementById('letter-reader-modal').hidden,
    galleryCount: document.querySelectorAll('#reader-photo-gallery .hung-gallery__item').length,
    heading: document.getElementById('reader-heading').textContent,
    from: document.getElementById('reader-from').textContent,
  }));
  assert(
    readerAudit.open &&
      readerAudit.galleryCount === 4 &&
      readerAudit.heading === '圣诞夜快乐！' &&
      readerAudit.from.includes('木猫'),
    'Clicking 3D glowing keepsake opens unsealed reader with all 4 photos & letter'
  );
  await page.screenshot({ path: path.join(shotsDir, '21-desktop-letter-reader.png') });
  await page.locator('#btn-reader-close').click();
  await page.waitForTimeout(260);

  // Verify reset restores default card cleanly
  await page.evaluate(() => window.__CARD_DEBUG__.resetCustomLetter());
  await page.waitForTimeout(200);
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getGlobeState().hasCustomLetter)) === false, 'Reset restores default snowglobe cleanly');

  assert(consoleErrors.length === 0, `Zero console errors on offline file:// (got ${consoleErrors.length}: ${consoleErrors.join('; ')})`);
  assert(pageErrors.length === 0, `Zero uncaught page errors (got ${pageErrors.length}: ${pageErrors.join('; ')})`);
  assert(failedRequests.length === 0, `Zero failed resource requests (got ${failedRequests.length})`);

  await context.close();
  return shareUrl;
}

async function runSharedRecipientSuite(browser, shareUrl, baseUrl) {
  console.log('\n=== 1b. Fresh Recipient Opening Zero-Server Shared #letter= URL Suite ===');
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  const hashPart = shareUrl.slice(shareUrl.indexOf('#letter='));
  await page.goto(`${baseUrl}/index.html${hashPart}`, { waitUntil: 'load' });
  await waitForTextures(page);
  await page.waitForTimeout(300);

  const coverWhisperShared = await page.locator('#cover-whisper').innerText();
  assert(coverWhisperShared.includes('木猫'), `Shared link cover whisper greets recipient with sender name (${coverWhisperShared})`);

  await page.locator('#btn-explore-direct').click();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getIntroState() === 'entered', null, { timeout: 4000 });
  await page.waitForTimeout(650);

  await page.waitForFunction(() => {
    const g = window.__CARD_DEBUG__.getGlobeState();
    return g.customPhotoLoaded === true && g.customOrnamentsLoaded === 4;
  }, null, { timeout: 6000 });

  const recipientState = await page.evaluate(() => ({
    hasCustomLetter: window.__CARD_DEBUG__.getGlobeState().hasCustomLetter,
    customPhotoCount: window.__CARD_DEBUG__.getGlobeState().customPhotoCount,
    customOrnamentsLoaded: window.__CARD_DEBUG__.getGlobeState().customOrnamentsLoaded,
    customPhotoLoaded: window.__CARD_DEBUG__.getGlobeState().customPhotoLoaded,
    stationeryGalleryCount: document.querySelectorAll('#stationery-hung-gallery .hung-gallery__item').length,
    calloutHidden: window.__CARD_DEBUG__.getCalloutState().hidden,
    calloutText: window.__CARD_DEBUG__.getCalloutState().text,
    lang: window.__CARD_DEBUG__.getLanguage(),
    stationery: document.getElementById('stationery-card').innerText,
  }));
  assert(
    recipientState.hasCustomLetter &&
      recipientState.customPhotoCount === 4 &&
      recipientState.customOrnamentsLoaded === 4 &&
      recipientState.customPhotoLoaded &&
      recipientState.stationeryGalleryCount === 4 &&
      !recipientState.calloutHidden &&
      recipientState.lang === 'zh',
    `Fresh recipient opening #letter=2. URL immediately sees all 4 hung photos on 3D ornaments, stationery & callout (${recipientState.calloutText})`
  );
  assert(
    recipientState.stationery.includes('小鹿') && recipientState.stationery.includes('木猫'),
    'Fresh recipient stationery displays shared sender & recipient cleanly'
  );

  // Security check: XSS payload + SVG/external image URLs in #letter= are strictly sanitized/blocked!
  const xssJson = JSON.stringify({
    v: 1,
    l: 'en',
    t: '<img src=x onerror=window.__XSS=1>',
    b: '<b>Safe</b>',
    f: 'Tester',
    p: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIi8+',
  });
  const xssB64 = Buffer.from(xssJson, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await page.goto(`${baseUrl}/index.html#letter=${xssB64}`, { waitUntil: 'load' });
  await page.waitForTimeout(250);
  const xssAudit = await page.evaluate(() => ({
    xssFlag: Boolean(window.__XSS),
    injectedImgCount: document.querySelectorAll('#stationery-to img, #stationery-blessing b').length,
    literalText: document.getElementById('stationery-blessing').textContent,
    svgBlocked: !window.__CARD_DEBUG__.getCustomLetter()?.photo,
  }));
  assert(
    !xssAudit.xssFlag && xssAudit.injectedImgCount === 0 && xssAudit.literalText === '<b>Safe</b>' && xssAudit.svgBlocked,
    'Shared URL codec is XSS-safe and strictly rejects SVG/unsafe image data URIs'
  );

  assert(consoleErrors.length === 0, `Zero console errors on shared recipient URL (got ${consoleErrors.length})`);
  assert(pageErrors.length === 0, `Zero page errors on shared recipient URL (got ${pageErrors.length})`);
  await context.close();
}

async function runMobileHttpSuite(browser, baseUrl) {
  console.log('\n=== 2. Mobile Emulation (375x812, touch) over Local HTTP Suite ===');
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(`${baseUrl}/preview.html`, { waitUntil: 'load' });
  await waitForTextures(page);
  await page.waitForTimeout(300);

  await page.screenshot({ path: path.join(shotsDir, '10-mobile-cover.png') });

  // Capture mid-opening glass sweep on mobile too!
  await page.locator('#btn-open-card').tap();
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__CARD_DEBUG__.setOpeningTime(5.72));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotsDir, '10b-mobile-glass-sweep.png') });

  await page.locator('#btn-skip-intro').tap();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getIntroState() === 'entered', null, { timeout: 4000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(shotsDir, '11-mobile-main.png') });

  const layoutAudit = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const ids = ['#btn-lang', '#btn-replay', '#btn-music', '#btn-auto-orbit', '#btn-front-view', '#btn-let-it-snow', '#btn-hang-letter'];
    const clipped = [];
    for (const sel of ids) {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.right > window.innerWidth + 1) {
        clipped.push(`${sel} (${Math.round(r.left)}..${Math.round(r.right)})`);
      }
    }
    return {
      overflow,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      clipped,
    };
  });

  assert(!layoutAudit.overflow, `Mobile has zero horizontal overflow (${layoutAudit.scrollWidth} <= ${layoutAudit.innerWidth})`);
  assert(layoutAudit.clipped.length === 0, `All mobile buttons fit unclipped (${layoutAudit.clipped.join(', ')})`);

  // Verify page scrolls normally outside the 3D globe canvas
  await page.evaluate(() => window.scrollTo(0, 420));
  await page.waitForTimeout(250);
  const scrollY = await page.evaluate(() => window.scrollY);
  assert(scrollY > 180, `Mobile page scrolls smoothly to letter & keepsakes (scrollY=${scrollY})`);
  await page.screenshot({ path: path.join(shotsDir, '12-mobile-letter.png') });

  await page.locator('.keepsake-thumb[data-photo-index="2"]').tap();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getPhotoViewerState().stageState === 'revealed', null, { timeout: 3000 });
  await page.waitForTimeout(760);
  const mobileModal = await page.evaluate(() => {
    const r = document.querySelector('.flip-card-stage').getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      vw: window.innerWidth,
      vh: window.innerHeight,
    };
  });
  assert(
    mobileModal.left >= 0 && mobileModal.right <= mobileModal.vw + 1 && mobileModal.top >= 0 && mobileModal.bottom <= mobileModal.vh + 1,
    `Mobile expanded photo fits completely in viewport (${Math.round(mobileModal.left)}..${Math.round(mobileModal.right)} x ${Math.round(mobileModal.top)}..${Math.round(mobileModal.bottom)})`
  );
  await page.screenshot({ path: path.join(shotsDir, '13-mobile-photo-modal.png') });
  await page.locator('.photo-modal__close').tap();
  await page.waitForTimeout(240);

  // Switch mobile to Chinese & verify zero horizontal overflow / unclipped controls
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(180);
  await page.locator('#btn-lang').tap();
  await page.waitForTimeout(240);
  const zhMobileAudit = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const ids = ['#btn-lang', '#btn-replay', '#btn-music', '#btn-auto-orbit', '#btn-front-view', '#btn-let-it-snow', '#btn-hang-letter'];
    const clipped = [];
    for (const sel of ids) {
      const r = document.querySelector(sel).getBoundingClientRect();
      if (r.left < -1 || r.right > window.innerWidth + 1) clipped.push(sel);
    }
    return { overflow, sw: document.documentElement.scrollWidth, vw: window.innerWidth, clipped };
  });
  assert(!zhMobileAudit.overflow, `Mobile Chinese mode has zero horizontal overflow (${zhMobileAudit.sw} <= ${zhMobileAudit.vw})`);
  assert(zhMobileAudit.clipped.length === 0, `All mobile Chinese controls fit unclipped (${zhMobileAudit.clipped.join(', ')})`);
  await page.screenshot({ path: path.join(shotsDir, '19-mobile-zh.png') });

  // Test hanging 2 personal photos + letter on 375px mobile & verifying zero overflow + clean callout
  await page.locator('#btn-hang-letter').tap();
  await page.waitForTimeout(260);
  await page.fill('#compose-to', '好友');
  await page.fill('#compose-from', '木猫');
  await page.fill('#compose-body', '圣诞快乐，愿冬夜温柔常伴！');
  await page.setInputFiles('#compose-photo-input', [
    path.join(rootDir, 'assets/photos/photo-4.jpg'),
    path.join(rootDir, 'assets/photos/photo-1.jpg'),
  ]);
  await page.waitForFunction(() => document.querySelectorAll('#compose-photo-slots .photo-slot.is-filled').length === 2, null, { timeout: 6000 });
  await page.locator('#btn-compose-submit').tap();
  await page.waitForTimeout(350);
  await page.locator('#btn-share-preview').tap();
  await page.waitForTimeout(820);
  const mobileHungAudit = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    calloutVisible: !document.getElementById('letter-callout').hidden,
    calloutRect: document.getElementById('letter-callout').getBoundingClientRect(),
    vw: window.innerWidth,
  }));
  assert(!mobileHungAudit.overflow, 'Mobile with hung letter has zero horizontal overflow');
  assert(
    mobileHungAudit.calloutVisible && mobileHungAudit.calloutRect.left >= 0 && mobileHungAudit.calloutRect.right <= mobileHungAudit.vw + 1,
    'Mobile floating callout pill fits cleanly within viewport'
  );
  await page.screenshot({ path: path.join(shotsDir, '22-mobile-shared-letter.png') });

  assert(consoleErrors.length === 0, `Zero console errors on mobile HTTP (got ${consoleErrors.length}: ${consoleErrors.join(' | ')})`);
  assert(pageErrors.length === 0, `Zero page errors on mobile HTTP (got ${pageErrors.length})`);

  await context.close();
}

async function runAndroidNarrowSuite(browser, baseUrl) {
  console.log('\n=== 2b. Android Narrow Portrait Emulation (360x800, touch) Suite ===');
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'load' });
  await waitForTextures(page);
  await page.waitForTimeout(250);

  await page.locator('#btn-open-card').tap();
  await page.waitForTimeout(200);
  await page.locator('#btn-skip-intro').tap();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getIntroState() === 'entered', null, { timeout: 4000 });
  await page.waitForTimeout(450);

  const audit = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const ids = ['#btn-lang', '#btn-replay', '#btn-music', '#btn-auto-orbit', '#btn-front-view', '#btn-let-it-snow', '#btn-hang-letter'];
    const clipped = [];
    for (const sel of ids) {
      const r = document.querySelector(sel).getBoundingClientRect();
      if (r.left < -1 || r.right > window.innerWidth + 1) clipped.push(sel);
    }
    return { overflow, sw: document.documentElement.scrollWidth, vw: window.innerWidth, clipped };
  });

  assert(!audit.overflow, `Android 360px has zero horizontal overflow (${audit.sw} <= ${audit.vw})`);
  assert(audit.clipped.length === 0, `All Android 360px controls fit unclipped (${audit.clipped.join(', ')})`);
  assert(consoleErrors.length === 0, `Zero console errors on Android emulation (got ${consoleErrors.length})`);
  assert(pageErrors.length === 0, `Zero page errors on Android emulation (got ${pageErrors.length})`);
  await context.close();
}

async function runWebGLFallbackSuite(browser) {
  console.log('\n=== 3. WebGL Unavailable Graceful Fallback Suite ===');
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
      return orig.call(this, type, ...args);
    };
  });

  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(`file://${previewPath}`, { waitUntil: 'load' });
  await page.locator('#btn-open-card').click();
  await page.waitForTimeout(300);

  const fallbackVisible = await page.locator('#webgl-fallback').isVisible();
  assert(fallbackVisible, 'Graceful English WebGL fallback message displays when WebGL is unavailable');

  await page.locator('.keepsake-thumb[data-photo-index="0"]').click();
  await page.waitForFunction(() => window.__CARD_DEBUG__.getPhotoViewerState().stageState === 'revealed', null, { timeout: 3000 });
  assert((await page.evaluate(() => window.__CARD_DEBUG__.getPhotoViewerState().isOpen)) === true, 'Photo keepsakes still open cleanly in WebGL fallback mode');
  assert(pageErrors.length === 0, `Zero uncaught errors in WebGL fallback mode (got ${pageErrors.length})`);

  await context.close();
}

async function main() {
  const port = 4199;
  const server = spawn('node', [path.join(rootDir, 'serve.mjs')], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Server start timeout')), 5000);
    server.stdout.on('data', (chunk) => {
      if (String(chunk).includes('running at')) {
        clearTimeout(timeout);
        resolve();
      }
    });
    server.on('error', reject);
  });

  const browser = await chromium.launch({
    headless: true,
    executablePath: findExecutable(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    const shareUrl = await runDesktopOfflineSuite(browser);
    await runSharedRecipientSuite(browser, shareUrl, `http://127.0.0.1:${port}`);
    await runMobileHttpSuite(browser, `http://127.0.0.1:${port}`);
    await runAndroidNarrowSuite(browser, `http://127.0.0.1:${port}`);
    await runWebGLFallbackSuite(browser);
    console.log('\nALL AUTOMATED VERIFICATION CHECKS PASSED.');
  } finally {
    await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
