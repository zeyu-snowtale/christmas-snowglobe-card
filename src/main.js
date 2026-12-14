import { resolveCardConfig } from './config.js';
import { UI_STRINGS, getStoredLang, saveStoredLang } from './i18n.js';
import { MusicController } from './audio.js';
import { SnowglobeScene, OPENING_DURATION } from './snowglobe.js';
import { PhotoFlipViewer } from './photoViewer.js';
import {
  SEAL_THEMES,
  MAX_SHARED_PHOTOS,
  LETTER_LIMITS,
  sanitizeCustomLetter,
  estimateDataUrlBytes,
  compressImageFileForShare,
  readLetterFromLocation,
  buildShareUrl,
  syncLetterToLocation,
  clearLetterFromLocation,
} from './letterShare.js';

function createAmbientAtmosphere(bokehContainer, motesContainer) {
  const bokehSpecs = [
    [10, 18, 92, 0.14, 0.34, 14, -2],
    [22, 74, 118, 0.12, 0.28, 17, -6],
    [42, 24, 78, 0.14, 0.36, 13, -4],
    [54, 68, 96, 0.10, 0.26, 16, -9],
    [64, 16, 108, 0.12, 0.30, 15, -3],
    [84, 22, 86, 0.14, 0.34, 12, -7],
    [90, 78, 124, 0.12, 0.28, 18, -5],
    [16, 46, 66, 0.12, 0.30, 11, -1],
    [48, 86, 84, 0.12, 0.28, 15, -8],
    [76, 54, 72, 0.10, 0.24, 13, -10],
    [32, 12, 62, 0.12, 0.32, 14, -11],
    [94, 42, 70, 0.12, 0.28, 16, -4],
  ];
  const bokehFrag = document.createDocumentFragment();
  for (const [lx, ty, sz, minOp, maxOp, dur, delay] of bokehSpecs) {
    const orb = document.createElement('span');
    orb.className = 'bokeh-orb';
    orb.style.left = `${lx}%`;
    orb.style.top = `${ty}%`;
    orb.style.width = `${sz}px`;
    orb.style.height = `${sz}px`;
    orb.style.setProperty('--min-op', String(minOp));
    orb.style.setProperty('--max-op', String(maxOp));
    orb.style.setProperty('--dur', `${dur}s`);
    orb.style.setProperty('--delay', `${delay}s`);
    orb.style.setProperty('--dx', `${(lx % 2 === 0 ? 1 : -1) * 8}px`);
    bokehFrag.appendChild(orb);
  }
  bokehContainer.appendChild(bokehFrag);

  const count = 20;
  const moteFrag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const mote = document.createElement('span');
    mote.className = 'ambient-mote';
    const size = 2.8 + (i % 4) * 2.1;
    mote.style.width = `${size}px`;
    mote.style.height = `${size}px`;
    mote.style.left = `${((i * 19.7 + 5) % 94) + 3}%`;
    mote.style.top = `${((i * 27.3 + 8) % 88) + 6}%`;
    mote.style.setProperty('--dur', `${15 + (i % 5) * 3.5}s`);
    mote.style.setProperty('--delay', `${-(i * 1.9)}s`);
    mote.style.setProperty('--drift', `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 5)}px`);
    mote.style.setProperty('--max-opacity', `${0.24 + (i % 3) * 0.12}`);
    moteFrag.appendChild(mote);
  }
  motesContainer.appendChild(moteFrag);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function mountApp() {
  const config = resolveCardConfig();
  let customLetter = readLetterFromLocation();
  let currentLang = customLetter?.lang || getStoredLang(config.defaultLanguage === 'zh' ? 'zh' : 'en');
  document.body.classList.add('is-intro');

  const cornerSvg = `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M1 24V5a4 4 0 0 1 4-4h19"/><path d="M6 16V9a3 3 0 0 1 3-3h7" opacity="0.65"/><circle cx="6.5" cy="6.5" r="1.4" fill="currentColor" stroke="none"/></svg>`;

  const root = document.getElementById('app');
  root.innerHTML = `
    <div class="page-backdrop" aria-hidden="true"></div>
    <div class="backdrop-bokeh" aria-hidden="true"></div>
    <div class="ambient-motes" aria-hidden="true"></div>

    <div class="viewport-frame" id="viewport-frame" aria-hidden="true">
      <span class="frame-corner frame-corner--tl">${cornerSvg}</span>
      <span class="frame-corner frame-corner--tr">${cornerSvg}</span>
      <span class="frame-corner frame-corner--bl">${cornerSvg}</span>
      <span class="frame-corner frame-corner--br">${cornerSvg}</span>
    </div>

    <div class="intro-progress-bar" id="intro-progress-bar" hidden>
      <div class="intro-progress-fill" id="intro-progress-fill"></div>
    </div>

    <!-- Live 3D Opening HUD Overlay -->
    <section class="intro-hud" id="intro-hud" aria-label="Christmas card cover">
      <div class="intro-hud__top">
        <p class="intro-hud__whisper" id="cover-whisper"></p>
      </div>

      <div class="intro-hud__fallback-card" id="intro-fallback-card" hidden>
        <p id="fallback-cover-year"></p>
        <h1 id="fallback-cover-heading"></h1>
        <p id="fallback-cover-for"></p>
      </div>

      <div class="intro-hud__bottom">
        <div class="intro-cta-row" id="intro-cover-actions">
          <button type="button" class="open-cta" id="btn-open-card">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.1 6.4 6.7.2-5.3 4.1 1.9 6.5L12 15.4 6.6 19.2l1.9-6.5-5.3-4.1 6.7-.2L12 2z"/>
            </svg>
            <span id="open-cta-label"></span>
          </button>
          <button type="button" class="intro-link-btn" id="btn-explore-direct">
            <span id="explore-direct-label"></span>
          </button>
        </div>
        <p class="intro-subline" id="intro-subline"></p>
      </div>
    </section>

    <!-- Optional Custom Intro Video Layer -->
    <div class="intro-video-wrap" id="intro-video-wrap" hidden>
      <video class="intro-video" id="intro-video" playsinline preload="metadata"></video>
      <div class="intro-video-controls">
        <button type="button" class="ghost-pill" id="btn-video-toggle">Pause</button>
        <button type="button" class="ghost-pill" id="btn-video-mute">Mute</button>
        <button type="button" class="ghost-pill" id="btn-video-skip">Skip</button>
      </div>
    </div>

    <!-- Main Interactive Stage -->
    <div class="card-app" id="card-app">
      <header class="top-bar">
        <div class="top-brand">
          <svg class="top-brand__icon" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2l2.1 6.4 6.7.2-5.3 4.1 1.9 6.5L12 15.4 6.6 19.2l1.9-6.5-5.3-4.1 6.7-.2L12 2z"/>
          </svg>
          <div class="top-brand__text">
            <span class="top-brand__title" id="brand-title"></span>
            <span class="top-brand__sub" id="brand-sub"></span>
          </div>
        </div>

        <div class="top-actions">
          <button type="button" class="ghost-pill ghost-pill--subtle" id="btn-intro-pause" hidden>
            <span id="intro-pause-label">Pause</span>
          </button>
          <button type="button" class="ghost-pill ghost-pill--subtle" id="btn-skip-intro" hidden>
            <span id="skip-intro-label">Skip</span>
          </button>

          <button type="button" class="ghost-pill" id="btn-replay" hidden>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span id="replay-label">Replay</span>
          </button>

          <button type="button" class="ghost-pill" id="btn-lang" aria-label="Switch language">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/>
              <path d="M3.6 9h16.8M3.6 15h16.8"/>
              <path d="M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18"/>
            </svg>
            <span id="lang-label">中文</span>
          </button>

          <button type="button" class="ghost-pill" id="btn-music" aria-pressed="false" aria-label="Toggle Christmas music">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 18V5l12-2v13"/>
              <circle cx="6" cy="18" r="3"/>
              <circle cx="18" cy="16" r="3"/>
            </svg>
            <span id="music-label">Music Off</span>
          </button>
        </div>
      </header>

      <div class="audio-toast" id="audio-toast" role="status" aria-live="polite" hidden></div>

      <main class="main-stage">
        <section class="globe-column" aria-label="Interactive 3D Christmas snowglobe">
          <p class="column-whisper stage-ui-reveal" id="globe-whisper"></p>

          <div class="globe-viewport" id="globe-viewport">
            <div class="globe-stage-host is-fullscreen" id="globe-stage-host"></div>
            <div class="webgl-fallback" id="webgl-fallback" hidden>
              <h2 id="webgl-fallback-title"></h2>
              <p id="webgl-fallback-text"></p>
            </div>
            <button type="button" class="letter-callout" id="letter-callout" hidden>
              <span class="letter-callout__dot" id="letter-callout-dot" aria-hidden="true"></span>
              <span class="letter-callout__text" id="letter-callout-text"></span>
            </button>
            <div class="secret-note" id="secret-note" role="status" aria-live="polite" hidden>
              <div class="secret-note__head">
                <span class="secret-note__badge" id="secret-note-badge"></span>
                <button type="button" class="secret-note__close" id="btn-secret-close"></button>
              </div>
              <h3 class="secret-note__title" id="secret-note-title"></h3>
              <p class="secret-note__msg" id="secret-note-msg"></p>
            </div>
          </div>

          <div class="globe-controls stage-ui-reveal" role="group" aria-label="Snowglobe view controls">
            <button type="button" class="globe-btn" id="btn-auto-orbit" aria-pressed="false">
              <span class="globe-btn__dot" aria-hidden="true"></span>
              <span id="auto-orbit-label"></span>
            </button>
            <button type="button" class="globe-btn" id="btn-front-view">
              <span id="front-view-label"></span>
            </button>
            <button type="button" class="globe-btn" id="btn-let-it-snow">
              <span id="let-it-snow-label"></span>
            </button>
          </div>

          <div class="globe-share-row stage-ui-reveal">
            <button type="button" class="hang-letter-cta" id="btn-hang-letter">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2"/>
                <path d="M3 7l9 6 9-6"/>
              </svg>
              <span id="hang-letter-label"></span>
            </button>
          </div>

          <p class="globe-hint stage-ui-reveal" id="globe-hint"></p>
        </section>

        <aside class="letter-column stage-ui-reveal" aria-label="Christmas blessing letter and keepsake photos">
          <p class="column-whisper" id="letter-whisper"></p>

          <div class="stationery-stack">
            <article class="stationery-card" id="stationery-card">
              <div class="stationery-personal-ribbon" id="stationery-personal-ribbon" hidden>
                <span class="stationery-personal-ribbon__star" aria-hidden="true">✦</span>
                <span id="stationery-personal-badge"></span>
              </div>
              <svg class="stationery-sprig stationery-sprig--tr" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true">
                <path d="M56 8C42 14 28 24 16 42"/>
                <path d="M46 14l-2-8M40 19l-7-3M33 25l-8-2M26 32l-7-1M44 16l7 2M37 22l7 4M30 29l6 5"/>
                <circle cx="51" cy="13" r="2.6" fill="#9c2229" stroke="none" opacity="0.65"/>
                <circle cx="46" cy="18" r="2.2" fill="#9c2229" stroke="none" opacity="0.65"/>
              </svg>

              <div class="stationery-crest">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l1.8 5.6 5.8.2-4.6 3.5 1.7 5.7L12 13.7 7.3 17 9 11.3 4.4 7.8l5.8-.2L12 2z"/>
                </svg>
                <span class="stationery-date" id="stationery-date"></span>
              </div>

              <p class="stationery-to" id="stationery-to"></p>
              <h2 class="stationery-merry" id="stationery-merry"></h2>
              <div class="stationery-hung-gallery" id="stationery-hung-gallery" hidden></div>
              <p class="stationery-blessing" id="stationery-blessing"></p>
              <div class="stationery-rule" aria-hidden="true"></div>

              <div class="stationery-signoff-row">
                <p class="stationery-signoff">
                  <span id="stationery-closing"></span>
                  <strong id="stationery-signature"></strong>
                </p>
                <span class="stationery-seal" id="stationery-seal" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l2.1 6.4 6.7.2-5.3 4.1 1.9 6.5L12 15.4 6.6 19.2l1.9-6.5-5.3-4.1 6.7-.2L12 2z"/>
                  </svg>
                </span>
              </div>

              <div class="keepsake-tray">
                <div class="keepsake-tray__label">
                  <span id="keepsake-title"></span>
                  <span id="keepsake-tap"></span>
                </div>
                <div class="keepsake-tray__grid" id="keepsake-grid"></div>
              </div>
            </article>
          </div>

          <button type="button" class="stationery-replay-link" id="btn-open-again">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span id="open-again-label"></span>
          </button>
        </aside>
      </main>
    </div>

    <!-- Compose & Hang Personal Letter Modal (Zero-Backend URL Share) -->
    <div class="letter-modal" id="compose-modal" role="dialog" aria-modal="true" aria-labelledby="compose-title" hidden>
      <div class="letter-modal__backdrop" data-close-compose></div>
      <div class="letter-modal__panel letter-modal__panel--compose">
        <button type="button" class="letter-modal__close" id="btn-compose-close" aria-label="Close">×</button>
        <div class="letter-modal__head">
          <span class="letter-modal__crest" aria-hidden="true">✦</span>
          <h2 class="letter-modal__title" id="compose-title"></h2>
          <p class="letter-modal__sub" id="compose-sub"></p>
        </div>

        <form class="compose-form" id="compose-form" novalidate>
          <div class="compose-grid">
            <label class="compose-field">
              <span class="compose-label" id="compose-to-label"></span>
              <input type="text" class="compose-input" id="compose-to" maxlength="${LETTER_LIMITS.to}" autocomplete="off" />
            </label>
            <label class="compose-field">
              <span class="compose-label" id="compose-from-label"></span>
              <input type="text" class="compose-input" id="compose-from" maxlength="${LETTER_LIMITS.from}" autocomplete="off" />
            </label>
          </div>

          <label class="compose-field">
            <span class="compose-label" id="compose-heading-label"></span>
            <input type="text" class="compose-input" id="compose-heading" maxlength="${LETTER_LIMITS.heading}" autocomplete="off" />
          </label>

          <label class="compose-field">
            <div class="compose-label-row">
              <span class="compose-label" id="compose-body-label"></span>
              <span class="compose-counter" id="compose-counter">0 / ${LETTER_LIMITS.body}</span>
            </div>
            <textarea class="compose-textarea" id="compose-body" rows="3" maxlength="${LETTER_LIMITS.body}"></textarea>
          </label>

          <div class="compose-photo-field">
            <span class="compose-label" id="compose-photo-label"></span>
            <input type="file" id="compose-photo-input" accept="image/*" multiple hidden />
            <div class="compose-photo-box" id="compose-photo-box">
              <div class="compose-photo-slots" id="compose-photo-slots"></div>
              <div class="compose-photo-bar">
                <button type="button" class="compose-photo-pick" id="btn-compose-photo-pick">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2"/>
                    <circle cx="8.5" cy="10.5" r="1.5"/>
                    <path d="M21 15l-5-5L5 21"/>
                  </svg>
                  <span id="compose-photo-pick-label"></span>
                </button>
                <button type="button" class="compose-photo-action compose-photo-action--remove" id="btn-compose-photo-clear" hidden></button>
                <span class="compose-photo-meta" id="compose-photo-meta"></span>
              </div>
            </div>
          </div>

          <div class="compose-seal-row">
            <span class="compose-label" id="compose-seal-label"></span>
            <div class="compose-seals" role="radiogroup" aria-labelledby="compose-seal-label">
              <button type="button" class="seal-choice is-selected" data-seal="crimson" aria-checked="true" role="radio">
                <span class="seal-choice__dot seal-choice__dot--crimson" aria-hidden="true"></span>
                <span id="seal-label-crimson"></span>
              </button>
              <button type="button" class="seal-choice" data-seal="gold" aria-checked="false" role="radio">
                <span class="seal-choice__dot seal-choice__dot--gold" aria-hidden="true"></span>
                <span id="seal-label-gold"></span>
              </button>
              <button type="button" class="seal-choice" data-seal="pine" aria-checked="false" role="radio">
                <span class="seal-choice__dot seal-choice__dot--pine" aria-hidden="true"></span>
                <span id="seal-label-pine"></span>
              </button>
            </div>
          </div>

          <p class="compose-error" id="compose-error" role="alert" hidden></p>

          <div class="compose-actions">
            <button type="submit" class="compose-submit" id="btn-compose-submit"></button>
            <button type="button" class="compose-reset" id="btn-compose-reset" hidden></button>
          </div>
        </form>

        <div class="share-ready" id="share-ready" hidden>
          <p class="share-ready__title" id="share-ready-title"></p>
          <div class="share-ready__row">
            <input type="text" class="share-ready__url" id="share-url-input" readonly aria-label="Shareable link" />
            <button type="button" class="share-ready__copy" id="btn-share-copy"></button>
          </div>
          <p class="share-ready__hint" id="share-ready-hint"></p>
          <button type="button" class="share-ready__preview" id="btn-share-preview"></button>
        </div>
      </div>
    </div>

    <!-- Unsealed Hanging Letter Reader Modal -->
    <div class="letter-modal" id="letter-reader-modal" role="dialog" aria-modal="true" aria-labelledby="reader-heading" hidden>
      <div class="letter-modal__backdrop" data-close-reader></div>
      <div class="letter-modal__panel letter-modal__panel--reader">
        <div class="reader-card">
          <div class="reader-card__head">
            <span class="reader-card__badge" id="reader-badge"></span>
            <span class="reader-card__seal" id="reader-seal" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.1 6.4 6.7.2-5.3 4.1 1.9 6.5L12 15.4 6.6 19.2l1.9-6.5-5.3-4.1 6.7-.2L12 2z"/>
              </svg>
            </span>
          </div>
          <p class="reader-card__to" id="reader-to"></p>
          <h2 class="reader-card__heading" id="reader-heading"></h2>
          <div class="reader-card__gallery" id="reader-photo-gallery" hidden></div>
          <p class="reader-card__body" id="reader-body"></p>
          <div class="reader-card__rule" aria-hidden="true"></div>
          <p class="reader-card__from" id="reader-from"></p>

          <div class="reader-card__actions">
            <button type="button" class="reader-btn reader-btn--primary" id="btn-reader-reply"></button>
            <button type="button" class="reader-btn" id="btn-reader-copy"></button>
            <button type="button" class="reader-btn" id="btn-reader-edit"></button>
            <button type="button" class="reader-btn reader-btn--ghost" id="btn-reader-close"></button>
          </div>
        </div>
      </div>
    </div>
  `;

  createAmbientAtmosphere(
    root.querySelector('.backdrop-bokeh'),
    root.querySelector('.ambient-motes')
  );

  // DOM refs
  const viewportFrame = document.getElementById('viewport-frame');
  const introHud = document.getElementById('intro-hud');
  const introFallbackCard = document.getElementById('intro-fallback-card');
  const introProgressBar = document.getElementById('intro-progress-bar');
  const introProgressFill = document.getElementById('intro-progress-fill');
  const openBtn = document.getElementById('btn-open-card');
  const exploreDirectBtn = document.getElementById('btn-explore-direct');
  const introPauseBtn = document.getElementById('btn-intro-pause');
  const introPauseLabel = document.getElementById('intro-pause-label');
  const skipIntroBtn = document.getElementById('btn-skip-intro');
  const skipIntroLabel = document.getElementById('skip-intro-label');

  const cardAppEl = document.getElementById('card-app');
  const replayBtn = document.getElementById('btn-replay');
  const replayLabel = document.getElementById('replay-label');
  const openAgainBtn = document.getElementById('btn-open-again');
  const langBtn = document.getElementById('btn-lang');
  const langLabel = document.getElementById('lang-label');
  const musicBtn = document.getElementById('btn-music');
  const musicLabel = document.getElementById('music-label');
  const audioToast = document.getElementById('audio-toast');

  const globeViewport = document.getElementById('globe-viewport');
  const globeStageHost = document.getElementById('globe-stage-host');
  const webglFallbackEl = document.getElementById('webgl-fallback');
  const webglFallbackTitle = document.getElementById('webgl-fallback-title');
  const webglFallbackText = document.getElementById('webgl-fallback-text');
  const secretNoteEl = document.getElementById('secret-note');
  const secretBadgeEl = document.getElementById('secret-note-badge');
  const secretTitleEl = document.getElementById('secret-note-title');
  const secretMsgEl = document.getElementById('secret-note-msg');
  const secretCloseBtn = document.getElementById('btn-secret-close');
  const autoOrbitBtn = document.getElementById('btn-auto-orbit');
  const frontViewBtn = document.getElementById('btn-front-view');
  const snowBtn = document.getElementById('btn-let-it-snow');
  const hangLetterBtn = document.getElementById('btn-hang-letter');
  const hangLetterLabel = document.getElementById('hang-letter-label');
  const letterCalloutBtn = document.getElementById('letter-callout');
  const letterCalloutDot = document.getElementById('letter-callout-dot');
  const letterCalloutText = document.getElementById('letter-callout-text');
  const stationeryCardEl = document.getElementById('stationery-card');
  const stationeryPersonalRibbon = document.getElementById('stationery-personal-ribbon');
  const stationeryPersonalBadge = document.getElementById('stationery-personal-badge');
  const stationerySealEl = document.getElementById('stationery-seal');
  const stationeryHungGalleryEl = document.getElementById('stationery-hung-gallery');
  const keepsakeGrid = document.getElementById('keepsake-grid');

  // Compose & Reader modal refs
  const composeModal = document.getElementById('compose-modal');
  const composeForm = document.getElementById('compose-form');
  const composeCloseBtn = document.getElementById('btn-compose-close');
  const composeToInput = document.getElementById('compose-to');
  const composeFromInput = document.getElementById('compose-from');
  const composeHeadingInput = document.getElementById('compose-heading');
  const composeBodyInput = document.getElementById('compose-body');
  const composeCounterEl = document.getElementById('compose-counter');
  const composePhotoInput = document.getElementById('compose-photo-input');
  const composePhotoSlotsEl = document.getElementById('compose-photo-slots');
  const composePhotoMetaEl = document.getElementById('compose-photo-meta');
  const composePhotoPickBtn = document.getElementById('btn-compose-photo-pick');
  const composePhotoClearBtn = document.getElementById('btn-compose-photo-clear');
  const composeErrorEl = document.getElementById('compose-error');
  const composeSubmitBtn = document.getElementById('btn-compose-submit');
  const composeResetBtn = document.getElementById('btn-compose-reset');
  const sealChoiceButtons = Array.from(composeModal.querySelectorAll('.seal-choice'));
  const shareReadyBox = document.getElementById('share-ready');
  const shareUrlInput = document.getElementById('share-url-input');
  const shareCopyBtn = document.getElementById('btn-share-copy');
  const sharePreviewBtn = document.getElementById('btn-share-preview');
  const shareReadyHint = document.getElementById('share-ready-hint');

  const readerModal = document.getElementById('letter-reader-modal');
  const readerBadgeEl = document.getElementById('reader-badge');
  const readerSealEl = document.getElementById('reader-seal');
  const readerToEl = document.getElementById('reader-to');
  const readerHeadingEl = document.getElementById('reader-heading');
  const readerPhotoGalleryEl = document.getElementById('reader-photo-gallery');
  const readerBodyEl = document.getElementById('reader-body');
  const readerFromEl = document.getElementById('reader-from');
  const readerReplyBtn = document.getElementById('btn-reader-reply');
  const readerCopyBtn = document.getElementById('btn-reader-copy');
  const readerEditBtn = document.getElementById('btn-reader-edit');
  const readerCloseBtn = document.getElementById('btn-reader-close');

  let selectedSeal = customLetter?.seal || 'crimson';
  // Each item: { source: File|string, dataUrl: string }
  let pendingPhotoEntries = (customLetter?.photos || []).map((uri) => ({ source: uri, dataUrl: uri }));
  let lastCalloutAnchor = { visible: false, x: 0, y: 0, facingCamera: false };
  let isComposeOpen = false;
  let isReaderOpen = false;

  const introVideoWrap = document.getElementById('intro-video-wrap');
  const introVideoEl = document.getElementById('intro-video');
  const videoToggleBtn = document.getElementById('btn-video-toggle');
  const videoMuteBtn = document.getElementById('btn-video-mute');
  const videoSkipBtn = document.getElementById('btn-video-skip');

  // Build 4 keepsake thumbnails
  const thumbButtons = [];
  const thumbImgs = [];
  config.photos.forEach((photo, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'keepsake-thumb';
    btn.dataset.photoIndex = String(idx);

    const ring = document.createElement('span');
    ring.className = 'keepsake-thumb__ring';

    const img = document.createElement('img');
    img.className = 'keepsake-thumb__img';
    img.alt = photo.alt;
    img.decoding = 'async';
    img.src = photo.resolvedSrc;
    if (photo.focalPoint) {
      img.style.objectPosition = `${Math.round(photo.focalPoint.x * 100)}% ${Math.round(photo.focalPoint.y * 100)}%`;
    }
    img.onerror = () => {
      if (photo.fallbackSrc && img.src !== photo.fallbackSrc) {
        img.src = photo.fallbackSrc;
      }
    };

    const num = document.createElement('span');
    num.className = 'keepsake-thumb__num';
    num.textContent = photo.numeral || String(idx + 1);

    ring.appendChild(img);
    btn.append(ring, num);
    btn.addEventListener('click', () => photoViewer.open(idx, btn));
    keepsakeGrid.appendChild(btn);
    thumbButtons.push(btn);
    thumbImgs.push(img);
  });

  const music = new MusicController(config.audio);
  let lastMusicSnap = music.getSnapshot();
  let toastTimer = null;

  function showAudioNotice(msg) {
    if (!msg) {
      audioToast.hidden = true;
      return;
    }
    audioToast.textContent = msg;
    audioToast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      audioToast.hidden = true;
    }, 4500);
  }

  function renderMusicButton(snap) {
    lastMusicSnap = snap;
    const t = UI_STRINGS[currentLang];
    musicBtn.setAttribute('aria-pressed', snap.isPlaying ? 'true' : 'false');
    musicBtn.classList.toggle('is-warning', snap.state === 'blocked' || snap.state === 'error');

    if (snap.state === 'playing') {
      musicLabel.textContent = t.musicOn;
      musicBtn.title = snap.isFallbackSynth ? t.musicTitleFallback : t.musicTitlePause;
      musicBtn.setAttribute('aria-label', `${t.musicOn}`);
      audioToast.hidden = true;
    } else if (snap.state === 'blocked') {
      musicLabel.textContent = t.musicEnable;
      musicBtn.title = t.audioBlocked;
      musicBtn.setAttribute('aria-label', t.musicEnable);
      showAudioNotice(t.audioBlocked);
    } else if (snap.state === 'error') {
      musicLabel.textContent = t.musicUnavailable;
      musicBtn.title = t.audioError;
      musicBtn.setAttribute('aria-label', t.musicUnavailable);
      showAudioNotice(t.audioError);
    } else {
      musicLabel.textContent = t.musicOff;
      musicBtn.title = t.musicTitlePlay;
      musicBtn.setAttribute('aria-label', t.musicOff);
    }
  }

  music.onChange((snap) => renderMusicButton(snap));
  musicBtn.addEventListener('click', () => music.toggle());

  const photoViewer = new PhotoFlipViewer({
    photos: config.photos,
    year: config.year,
    lang: currentLang,
    onOpenChange: (open) => {
      if (open) hideSecretNote();
      syncCalloutVisibility();
    },
    onFlipSound: (isNoteSide) => {
      music.playPhotoFlipSfx(isNoteSide);
    },
  });

  const foundGifts = new Set();
  let activeSecretContext = null; // { kind: 'star' } | { kind: 'gift', index: number } | null
  let secretHideTimer = null;

  function renderActiveSecret() {
    if (!activeSecretContext) return;
    const isZh = currentLang === 'zh';
    const t = UI_STRINGS[currentLang];

    if (activeSecretContext.kind === 'star') {
      const w = config.secrets.starWish;
      secretBadgeEl.textContent = (isZh ? w.badgeZh : w.badge) || (isZh ? '星光心愿' : 'Starlight Wish');
      secretTitleEl.textContent = (isZh ? w.titleZh : w.title) || w.title;
      secretMsgEl.textContent = (isZh ? w.messageZh : w.message) || w.message;
    } else if (activeSecretContext.kind === 'gift') {
      const notes = config.secrets.giftNotes;
      const idx = activeSecretContext.index;
      const item = notes[idx % notes.length];
      const badgeBase = (isZh ? item.badgeZh : item.badge) || (isZh ? `隐藏礼物 ${idx + 1}` : `Hidden Gift ${idx + 1}`);
      secretBadgeEl.textContent = `${badgeBase} (${t.secretFound(foundGifts.size, notes.length)})`;
      secretTitleEl.textContent = (isZh ? item.titleZh : item.title) || item.title;
      secretMsgEl.textContent = (isZh ? item.messageZh : item.message) || item.message;
    }
  }

  function showSecretNote(ctx) {
    window.clearTimeout(secretHideTimer);
    activeSecretContext = ctx;
    renderActiveSecret();
    secretNoteEl.hidden = false;
    requestAnimationFrame(() => secretNoteEl.classList.add('is-open'));
  }

  function hideSecretNote() {
    window.clearTimeout(secretHideTimer);
    activeSecretContext = null;
    secretNoteEl.classList.remove('is-open');
    snowglobe?.closeSecretGift();
    window.setTimeout(() => {
      if (!secretNoteEl.classList.contains('is-open')) {
        secretNoteEl.hidden = true;
      }
    }, 280);
  }

  secretCloseBtn.addEventListener('click', () => hideSecretNote());

  let webglBroken = false;
  let introState = 'cover';
  let snowglobe = null;

  function copyTextToClipboard(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard
        .writeText(text)
        .then(() => true)
        .catch(() => false);
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Promise.resolve(Boolean(ok));
    } catch {
      return Promise.resolve(false);
    }
  }

  function updateSealChoiceUI(sealId) {
    selectedSeal = Object.prototype.hasOwnProperty.call(SEAL_THEMES, sealId) ? sealId : 'crimson';
    sealChoiceButtons.forEach((btn) => {
      const active = btn.dataset.seal === selectedSeal;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function syncCalloutVisibility() {
    const shouldShow =
      Boolean(customLetter) &&
      introState === 'entered' &&
      !webglBroken &&
      !isComposeOpen &&
      !isReaderOpen &&
      !photoViewer.isOpen &&
      lastCalloutAnchor.visible;
    letterCalloutBtn.hidden = !shouldShow;
    if (shouldShow) {
      const rect = globeViewport.getBoundingClientRect();
      const clampedX = Math.max(84, Math.min(Math.max(84, rect.width - 84), lastCalloutAnchor.x));
      const clampedY = Math.max(38, Math.min(Math.max(38, rect.height - 28), lastCalloutAnchor.y));
      letterCalloutBtn.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0) translate(-50%, -100%)`;
    }
  }

  const ROMAN = ['I', 'II', 'III', 'IV'];

  function buildEffectivePhotos(letter) {
    const hung = Array.isArray(letter?.photos) ? letter.photos : [];
    const sender = letter?.from || '';
    return config.photos.map((base, idx) => {
      const customUri = hung[idx];
      if (!customUri) return base;
      return {
        ...base,
        resolvedSrc: customUri,
        fallbackSrc: customUri,
        focalPoint: { x: 0.5, y: 0.5 },
        title: sender ? `Photo ${ROMAN[idx]} from ${sender}` : `Hung Photo ${ROMAN[idx]}`,
        titleZh: sender ? `来自 ${sender} 的照片 ${ROMAN[idx]}` : `挂上的照片 ${ROMAN[idx]}`,
        caption: letter.heading || base.caption,
        captionZh: letter.heading || base.captionZh,
        noteText: letter.body || base.noteText,
        noteTextZh: letter.body || base.noteTextZh,
        noteSignoff: sender || base.noteSignoff,
        noteSignoffZh: sender || base.noteSignoffZh,
        isCustomHung: true,
      };
    });
  }

  function syncActivePhotos() {
    const effective = buildEffectivePhotos(customLetter);
    photoViewer.updatePhotos(effective);
    effective.forEach((p, idx) => {
      const img = thumbImgs[idx];
      const btn = thumbButtons[idx];
      if (!img || !btn) return;
      img.src = p.resolvedSrc;
      img.style.objectPosition = p.focalPoint
        ? `${Math.round(p.focalPoint.x * 100)}% ${Math.round(p.focalPoint.y * 100)}%`
        : '50% 50%';
      btn.classList.toggle('is-custom-photo', Boolean(p.isCustomHung));
    });
  }

  function renderGalleryTiles(container, photos, onOpenIndex) {
    container.replaceChildren();
    if (!photos || photos.length === 0) {
      container.hidden = true;
      return;
    }
    container.dataset.count = String(photos.length);
    container.hidden = false;
    photos.forEach((uri, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hung-gallery__item';
      btn.dataset.hungPhotoIndex = String(idx);
      const img = document.createElement('img');
      img.className = 'hung-gallery__img';
      img.src = uri;
      img.decoding = 'async';
      img.alt = `Hung photo ${idx + 1}`;
      btn.appendChild(img);
      btn.addEventListener('click', () => onOpenIndex(idx, btn));
      container.appendChild(btn);
    });
  }

  async function recompressPendingPhotos() {
    const total = pendingPhotoEntries.length;
    if (total === 0) {
      renderPendingPhotoSlots();
      return;
    }
    const next = [];
    for (const entry of pendingPhotoEntries) {
      const res = await compressImageFileForShare(entry.source, { totalCount: total });
      next.push({ source: entry.source, dataUrl: res.dataUrl });
    }
    pendingPhotoEntries = next;
    renderPendingPhotoSlots();
  }

  function renderPendingPhotoSlots() {
    const t = UI_STRINGS[currentLang];
    composePhotoSlotsEl.replaceChildren();

    for (let i = 0; i < MAX_SHARED_PHOTOS; i++) {
      const entry = pendingPhotoEntries[i];
      if (entry) {
        const slot = document.createElement('div');
        slot.className = 'photo-slot is-filled';

        const img = document.createElement('img');
        img.className = 'photo-slot__img';
        img.src = entry.dataUrl;
        img.alt = `Photo ${i + 1}`;

        const num = document.createElement('span');
        num.className = 'photo-slot__num';
        num.textContent = ROMAN[i];

        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'photo-slot__remove';
        rmBtn.textContent = '×';
        rmBtn.setAttribute('aria-label', `Remove photo ${i + 1}`);
        rmBtn.addEventListener('click', () => {
          pendingPhotoEntries.splice(i, 1);
          recompressPendingPhotos().catch(() => renderPendingPhotoSlots());
        });

        slot.append(img, num, rmBtn);
        composePhotoSlotsEl.appendChild(slot);
      } else {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'photo-slot photo-slot--empty';
        addBtn.setAttribute('aria-label', `${t.composerPhotoPickBtn} ${i + 1}`);

        const plus = document.createElement('span');
        plus.className = 'photo-slot__plus';
        plus.textContent = '+';
        const lbl = document.createElement('span');
        lbl.className = 'photo-slot__add-label';
        lbl.textContent = ROMAN[i];

        addBtn.append(plus, lbl);
        addBtn.addEventListener('click', () => composePhotoInput.click());
        composePhotoSlotsEl.appendChild(addBtn);
      }
    }

    const count = pendingPhotoEntries.length;
    composePhotoPickBtn.hidden = count >= MAX_SHARED_PHOTOS;
    composePhotoClearBtn.hidden = count === 0;
    if (count > 0) {
      const totalBytes = pendingPhotoEntries.reduce((sum, e) => sum + estimateDataUrlBytes(e.dataUrl), 0);
      const kb = Math.max(0.5, totalBytes / 1024).toFixed(1);
      composePhotoMetaEl.textContent = t.composerPhotoReady(count, MAX_SHARED_PHOTOS, kb);
    } else {
      composePhotoMetaEl.textContent = t.composerPhotoHint;
    }
  }

  function updateReaderContent() {
    if (!customLetter) return;
    const t = UI_STRINGS[currentLang];
    const isZh = currentLang === 'zh';
    const sealTheme = SEAL_THEMES[customLetter.seal] || SEAL_THEMES.crimson;
    const defaultTo = isZh ? config.recipientNameZh || config.recipientName : config.recipientName;
    const defaultHeading = isZh ? config.greetingHeadingZh || config.greetingHeading : config.greetingHeading;
    const defaultFrom = isZh ? config.senderSignatureZh || config.senderSignature : config.senderSignature;
    const hungPhotos = customLetter.photos || [];

    readerBadgeEl.textContent = t.readerBadge(customLetter.from, hungPhotos.length);
    readerSealEl.style.background = sealTheme.cssBg;
    readerToEl.textContent = t.stationeryTo(customLetter.to || defaultTo);
    readerHeadingEl.textContent = customLetter.heading || defaultHeading;
    renderGalleryTiles(readerPhotoGalleryEl, hungPhotos, (idx, btn) => {
      closeLetterReader();
      photoViewer.open(idx, btn);
    });
    readerBodyEl.textContent = customLetter.body || '';
    readerBodyEl.hidden = !customLetter.body;
    readerFromEl.textContent = customLetter.from ? `— ${customLetter.from}` : `— ${defaultFrom}`;
    readerReplyBtn.textContent = t.readerReplyBtn;
    readerCopyBtn.textContent = t.readerCopyBtn;
    readerEditBtn.textContent = t.readerEditBtn;
    readerCloseBtn.textContent = t.readerClose;
  }

  function openLetterReader() {
    if (!customLetter) return;
    if (photoViewer.isOpen) photoViewer.close();
    hideSecretNote();
    if (isComposeOpen) closeComposeModal();

    updateReaderContent();
    isReaderOpen = true;
    document.body.classList.add('modal-open');
    readerModal.hidden = false;
    syncCalloutVisibility();
    requestAnimationFrame(() => readerModal.classList.add('is-open'));
    music.playPhotoFlipSfx(true);
  }

  function closeLetterReader() {
    if (!isReaderOpen) return;
    isReaderOpen = false;
    readerModal.classList.remove('is-open');
    if (!isComposeOpen && !photoViewer.isOpen) document.body.classList.remove('modal-open');
    window.setTimeout(() => {
      if (!isReaderOpen) readerModal.hidden = true;
      syncCalloutVisibility();
    }, 240);
  }

  function openComposeModal({ prefill = null, replyTo = '' } = {}) {
    if (photoViewer.isOpen) photoViewer.close();
    hideSecretNote();
    if (isReaderOpen) closeLetterReader();

    const source = prefill;
    composeToInput.value = source ? source.to : replyTo;
    composeHeadingInput.value = source ? source.heading : '';
    composeBodyInput.value = source ? source.body : '';
    composeFromInput.value = source ? source.from : '';
    updateSealChoiceUI(source ? source.seal : 'crimson');
    pendingPhotoEntries = source?.photos?.length
      ? source.photos.map((uri) => ({ source: uri, dataUrl: uri }))
      : [];
    renderPendingPhotoSlots();
    composeCounterEl.textContent = `${composeBodyInput.value.length} / ${LETTER_LIMITS.body}`;
    composeErrorEl.hidden = true;

    if (source && customLetter) {
      shareUrlInput.value = buildShareUrl(customLetter);
      shareReadyBox.hidden = false;
    } else {
      shareReadyBox.hidden = true;
    }
    composeResetBtn.hidden = !customLetter;

    isComposeOpen = true;
    document.body.classList.add('modal-open');
    composeModal.hidden = false;
    syncCalloutVisibility();
    requestAnimationFrame(() => {
      composeModal.classList.add('is-open');
      composeToInput.focus({ preventScroll: true });
    });
  }

  function closeComposeModal() {
    if (!isComposeOpen) return;
    isComposeOpen = false;
    composeModal.classList.remove('is-open');
    if (!isReaderOpen && !photoViewer.isOpen) document.body.classList.remove('modal-open');
    window.setTimeout(() => {
      if (!isComposeOpen) composeModal.hidden = true;
      syncCalloutVisibility();
    }, 240);
  }

  function applyCustomLetter(letter, { celebrate = false, syncUrl = true } = {}) {
    customLetter = letter ? sanitizeCustomLetter(letter) : null;
    if (syncUrl) {
      if (customLetter) {
        syncLetterToLocation(customLetter);
      } else {
        clearLetterFromLocation();
      }
    }
    snowglobe?.setCustomLetter(customLetter, { celebrate });
    syncActivePhotos();
    applyLanguage(currentLang, false);
    if (customLetter && celebrate) {
      stationeryCardEl.classList.remove('is-just-hung');
      void stationeryCardEl.offsetWidth;
      stationeryCardEl.classList.add('is-just-hung');
    }
    syncCalloutVisibility();
  }

  function applyLanguage(lang, persist = true) {
    currentLang = lang === 'zh' ? 'zh' : 'en';
    if (persist) saveStoredLang(currentLang);

    const isZh = currentLang === 'zh';
    const t = UI_STRINGS[currentLang];
    const baseName = isZh ? config.recipientNameZh || config.recipientName : config.recipientName;
    const baseHeading = isZh ? config.greetingHeadingZh || config.greetingHeading : config.greetingHeading;
    const baseBlessing = isZh ? config.blessingZh || config.blessing : config.blessing;
    const baseClosing = isZh ? config.closingNoteZh || config.closingNote : config.closingNote;
    const baseSignature = isZh ? config.senderSignatureZh || config.senderSignature : config.senderSignature;

    const displayName = customLetter?.to || baseName;
    const displayHeading = customLetter?.heading || baseHeading;
    const displayBlessing = customLetter?.body || baseBlessing;
    const displayClosing = baseClosing;
    const displaySignature = customLetter?.from || baseSignature;

    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle(displayName, config.year);

    // Top bar
    document.getElementById('brand-title').textContent = t.brandTitle(config.year);
    document.getElementById('brand-sub').textContent = t.brandSub;
    langLabel.textContent = t.langSwitchLabel;
    langBtn.setAttribute('aria-label', t.langSwitchAria);
    replayLabel.textContent = t.replay;
    replayBtn.setAttribute('aria-label', t.replayAria);
    skipIntroLabel.textContent = t.skip;
    skipIntroBtn.setAttribute('aria-label', t.skipAria);
    introPauseLabel.textContent = introState === 'paused' ? t.resume : t.pause;
    introPauseBtn.setAttribute('aria-label', introState === 'paused' ? t.resumeAria : t.pauseAria);

    // Cover HUD
    const hungPhotos = customLetter?.photos || [];
    const customPhotoCount = hungPhotos.length;
    document.getElementById('cover-whisper').textContent = customLetter
      ? t.coverSharedWhisper(customLetter.from, customPhotoCount)
      : t.coverWhisper;
    document.getElementById('open-cta-label').textContent = t.openCta;
    document.getElementById('explore-direct-label').textContent = t.exploreDirect;
    document.getElementById('intro-subline').textContent = t.coverSubline;
    document.getElementById('fallback-cover-year').textContent = t.coverFallbackPrefix(config.year);
    document.getElementById('fallback-cover-heading').textContent = displayHeading;
    document.getElementById('fallback-cover-for').textContent = t.coverFallbackFor(displayName);

    // Main stage & snowglobe controls
    document.getElementById('globe-whisper').textContent = t.globeWhisper;
    document.getElementById('letter-whisper').textContent = t.letterWhisper;
    document.getElementById('auto-orbit-label').textContent = t.autoOrbit;
    document.getElementById('front-view-label').textContent = t.frontView;
    document.getElementById('let-it-snow-label').textContent = t.letItSnow;
    hangLetterLabel.textContent = customLetter ? t.editHungLetterBtn : t.hangLetterBtn;
    document.getElementById('globe-hint').textContent = t.globeHint;
    webglFallbackTitle.textContent = t.webglUnavailableTitle;
    webglFallbackText.textContent = t.webglUnavailableBody;
    secretCloseBtn.textContent = t.secretClose;

    // Floating 3D hanging letter callout & highlighted stationery
    if (customLetter) {
      const sealTheme = SEAL_THEMES[customLetter.seal] || SEAL_THEMES.crimson;
      letterCalloutDot.style.background = sealTheme.cssBg;
      letterCalloutText.textContent = t.calloutLabel(customLetter.from, customPhotoCount);
      stationeryCardEl.classList.add('is-personal-letter');
      stationeryPersonalRibbon.hidden = false;
      stationeryPersonalBadge.textContent = t.stationeryPersonalBadge(customLetter.from, customPhotoCount);
      stationerySealEl.style.background = sealTheme.cssBg;
      renderGalleryTiles(stationeryHungGalleryEl, hungPhotos, (idx, btn) => {
        photoViewer.open(idx, btn);
      });
    } else {
      stationeryCardEl.classList.remove('is-personal-letter');
      stationeryPersonalRibbon.hidden = true;
      stationerySealEl.style.background = '';
      renderGalleryTiles(stationeryHungGalleryEl, [], () => {});
    }

    // Cream stationery letter
    document.getElementById('stationery-date').textContent = t.stationeryDate(config.year);
    document.getElementById('stationery-to').textContent = t.stationeryTo(displayName);
    document.getElementById('stationery-merry').textContent = displayHeading;
    document.getElementById('stationery-blessing').textContent = displayBlessing;
    document.getElementById('stationery-closing').textContent = displayClosing;
    document.getElementById('stationery-signature').textContent = displaySignature;
    document.getElementById('keepsake-title').textContent = t.keepsakeTitle;
    document.getElementById('keepsake-tap').textContent = t.keepsakeTap;
    document.getElementById('open-again-label').textContent = t.openCardAgain;

    // Composer & Reader modal strings
    document.getElementById('compose-title').textContent = t.composerTitle;
    document.getElementById('compose-sub').textContent = t.composerSub;
    document.getElementById('compose-to-label').textContent = t.composerToLabel;
    composeToInput.placeholder = t.composerToPlaceholder;
    document.getElementById('compose-heading-label').textContent = t.composerHeadingLabel;
    composeHeadingInput.placeholder = t.composerHeadingPlaceholder;
    document.getElementById('compose-body-label').textContent = t.composerBodyLabel;
    composeBodyInput.placeholder = t.composerBodyPlaceholder;
    document.getElementById('compose-from-label').textContent = t.composerFromLabel;
    composeFromInput.placeholder = t.composerFromPlaceholder;
    document.getElementById('compose-photo-label').textContent = t.composerPhotoLabel;
    document.getElementById('compose-photo-pick-label').textContent = t.composerPhotoPickBtn;
    composePhotoClearBtn.textContent = t.composerPhotoClearBtn;
    renderPendingPhotoSlots();
    document.getElementById('compose-seal-label').textContent = t.composerSealLabel;
    document.getElementById('seal-label-crimson').textContent = t.sealCrimson;
    document.getElementById('seal-label-gold').textContent = t.sealGold;
    document.getElementById('seal-label-pine').textContent = t.sealPine;
    composeSubmitBtn.textContent = t.composerSubmit;
    composeResetBtn.textContent = t.composerReset;
    document.getElementById('share-ready-title').textContent = t.shareReadyTitle;
    shareCopyBtn.textContent = t.shareCopyBtn;
    sharePreviewBtn.textContent = t.sharePreviewBtn;
    const isFileProto = window.location.protocol === 'file:';
    shareReadyHint.textContent = isFileProto ? t.shareFileHint : t.shareHttpHint;
    if (customLetter) updateReaderContent();

    // Photo thumbnails aria-labels
    thumbButtons.forEach((btn, idx) => {
      const p = config.photos[idx];
      const pTitle = isZh ? p.titleZh || p.title : p.title;
      btn.setAttribute('aria-label', isZh ? `打开第 ${idx + 1} 张照片：${pTitle}` : `Open ${p.label}: ${pTitle}`);
    });

    // Video controls
    videoSkipBtn.textContent = t.skip;
    videoToggleBtn.textContent = introVideoEl.paused ? t.videoPlay : t.videoPause;
    videoMuteBtn.textContent = introVideoEl.muted ? t.videoUnmute : t.videoMute;

    // Update music button, active secret card, photo modal, and 3D opened card texture!
    renderMusicButton(lastMusicSnap);
    renderActiveSecret();
    photoViewer.setLanguage(currentLang);
    snowglobe?.setLanguage(currentLang);
    syncCalloutVisibility();
  }

  langBtn.addEventListener('click', () => {
    applyLanguage(currentLang === 'en' ? 'zh' : 'en', true);
  });

  function dockToInteractiveUI() {
    introState = 'entered';
    document.body.classList.remove('is-intro');
    globeStageHost.classList.remove('is-fullscreen');
    introHud.classList.add('is-hidden');
    introHud.classList.remove('is-playing');
    introPauseBtn.hidden = true;
    skipIntroBtn.hidden = true;
    introProgressBar.hidden = true;
    replayBtn.hidden = false;
    viewportFrame.classList.add('is-visible');
    cardAppEl.classList.add('is-ready');
    syncCalloutVisibility();
  }

  function showWebGLFallback() {
    webglBroken = true;
    globeStageHost.classList.remove('is-fullscreen');
    introFallbackCard.hidden = false;
    webglFallbackEl.hidden = false;
    autoOrbitBtn.disabled = true;
    frontViewBtn.disabled = true;
    snowBtn.disabled = true;
  }

  snowglobe = new SnowglobeScene({
    container: globeStageHost,
    config,
    getDockedRect: () => globeViewport.getBoundingClientRect(),
    onSelectPhoto: (idx) => {
      photoViewer.open(idx, globeViewport);
    },
    onSelectStar: () => {
      music.playStarWishSfx();
      showSecretNote({ kind: 'star' });
    },
    onSelectGift: (giftIdx) => {
      music.playGiftOpenSfx();
      foundGifts.add(giftIdx);
      showSecretNote({ kind: 'gift', index: giftIdx });
    },
    onSelectLetter: () => {
      openLetterReader();
    },
    onLetterAnchorUpdate: (anchor) => {
      lastCalloutAnchor = anchor;
      syncCalloutVisibility();
    },
    onWebGLError: () => {
      showWebGLFallback();
    },
    onOpeningProgress: (fraction, seconds) => {
      introProgressFill.style.width = `${Math.round(fraction * 100)}%`;
      if (seconds >= 7.65 && !cardAppEl.classList.contains('is-ready')) {
        cardAppEl.classList.add('is-ready');
        viewportFrame.classList.add('is-visible');
        introHud.classList.add('is-hidden');
      }
    },
    onOpeningCue: (cue) => {
      if (cue === 'glassSweep') {
        music.playGlassSweepSfx();
      }
    },
    onOpeningComplete: () => {
      dockToInteractiveUI();
    },
  });

  // Apply initial language & any incoming shared hanging letter/photos across UI + 3D scene!
  syncActivePhotos();
  applyLanguage(currentLang, false);
  if (customLetter) {
    snowglobe?.setCustomLetter(customLetter, { celebrate: false });
  }

  // Personal Hanging Letter & Multi-Photo Composer & Reader Events
  hangLetterBtn.addEventListener('click', () => {
    openComposeModal({ prefill: customLetter });
  });

  letterCalloutBtn.addEventListener('click', () => {
    openLetterReader();
  });

  composePhotoPickBtn.addEventListener('click', () => composePhotoInput.click());
  composePhotoClearBtn.addEventListener('click', () => {
    pendingPhotoEntries = [];
    composePhotoInput.value = '';
    renderPendingPhotoSlots();
  });

  composePhotoInput.addEventListener('change', async () => {
    const files = Array.from(composePhotoInput.files || []);
    composePhotoInput.value = '';
    if (!files.length) return;
    composeErrorEl.hidden = true;

    const room = MAX_SHARED_PHOTOS - pendingPhotoEntries.length;
    const toAdd = files.slice(0, Math.max(0, room));
    if (!toAdd.length) return;

    const nextTotal = pendingPhotoEntries.length + toAdd.length;
    let hadError = false;

    for (const file of toAdd) {
      try {
        const compressed = await compressImageFileForShare(file, { totalCount: nextTotal });
        pendingPhotoEntries.push({ source: file, dataUrl: compressed.dataUrl });
      } catch {
        hadError = true;
      }
    }

    try {
      await recompressPendingPhotos();
    } catch {
      renderPendingPhotoSlots();
    }

    if (hadError) {
      composeErrorEl.textContent = UI_STRINGS[currentLang].composerPhotoError;
      composeErrorEl.hidden = false;
    }
  });

  sealChoiceButtons.forEach((btn) => {
    btn.addEventListener('click', () => updateSealChoiceUI(btn.dataset.seal));
  });

  composeBodyInput.addEventListener('input', () => {
    composeCounterEl.textContent = `${composeBodyInput.value.length} / ${LETTER_LIMITS.body}`;
    if (!composeErrorEl.hidden && (composeBodyInput.value.trim() || pendingPhotoEntries.length > 0)) {
      composeErrorEl.hidden = true;
    }
  });

  composeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = UI_STRINGS[currentLang];
    const bodyText = composeBodyInput.value.trim();
    const photoUris = pendingPhotoEntries.map((entry) => entry.dataUrl).filter(Boolean);
    if (!bodyText && photoUris.length === 0) {
      composeErrorEl.textContent = t.composerErrorEmpty;
      composeErrorEl.hidden = false;
      composeBodyInput.focus();
      return;
    }

    const nextLetter = sanitizeCustomLetter({
      to: composeToInput.value,
      heading: composeHeadingInput.value,
      body: bodyText,
      from: composeFromInput.value,
      seal: selectedSeal,
      photos: photoUris,
      lang: currentLang,
    });
    if (!nextLetter) return;

    applyCustomLetter(nextLetter, { celebrate: true, syncUrl: true });
    music.playStarWishSfx();

    const url = buildShareUrl(nextLetter);
    shareUrlInput.value = url;
    shareReadyBox.hidden = false;
    composeResetBtn.hidden = false;

    copyTextToClipboard(url).then((copied) => {
      shareCopyBtn.textContent = copied ? t.shareCopiedBtn : t.shareCopyBtn;
      if (copied) {
        window.setTimeout(() => {
          shareCopyBtn.textContent = UI_STRINGS[currentLang].shareCopyBtn;
        }, 2200);
      }
    });
  });

  composeResetBtn.addEventListener('click', () => {
    applyCustomLetter(null, { celebrate: false, syncUrl: true });
    closeComposeModal();
  });

  shareCopyBtn.addEventListener('click', () => {
    const t = UI_STRINGS[currentLang];
    shareUrlInput.select();
    copyTextToClipboard(shareUrlInput.value).then((copied) => {
      shareCopyBtn.textContent = copied ? t.shareCopiedBtn : t.shareCopyBtn;
      if (copied) {
        window.setTimeout(() => {
          shareCopyBtn.textContent = UI_STRINGS[currentLang].shareCopyBtn;
        }, 2200);
      }
    });
  });

  sharePreviewBtn.addEventListener('click', () => {
    closeComposeModal();
    snowglobe?.resetToFrontView(560);
  });

  composeCloseBtn.addEventListener('click', () => closeComposeModal());
  composeModal.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-close-compose')) closeComposeModal();
  });

  readerCloseBtn.addEventListener('click', () => closeLetterReader());
  readerModal.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-close-reader')) closeLetterReader();
  });
  readerReplyBtn.addEventListener('click', () => {
    const replyTarget = customLetter?.from || '';
    openComposeModal({ prefill: null, replyTo: replyTarget });
  });
  readerEditBtn.addEventListener('click', () => {
    openComposeModal({ prefill: customLetter });
  });
  readerCopyBtn.addEventListener('click', () => {
    if (!customLetter) return;
    const t = UI_STRINGS[currentLang];
    const url = buildShareUrl(customLetter);
    copyTextToClipboard(url).then((copied) => {
      readerCopyBtn.textContent = copied ? t.shareCopiedBtn : t.readerCopyBtn;
      if (copied) {
        window.setTimeout(() => {
          readerCopyBtn.textContent = UI_STRINGS[currentLang].readerCopyBtn;
        }, 2200);
      }
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (isComposeOpen) closeComposeModal();
      else if (isReaderOpen) closeLetterReader();
    }
  });

  window.addEventListener('hashchange', () => {
    const fromHash = readLetterFromLocation();
    if (fromHash?.lang && fromHash.lang !== currentLang) {
      currentLang = fromHash.lang;
    }
    applyCustomLetter(fromHash, { celebrate: false, syncUrl: false });
  });

  autoOrbitBtn.addEventListener('click', () => {
    if (!snowglobe || webglBroken) return;
    const on = snowglobe.toggleAutoOrbit();
    autoOrbitBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  frontViewBtn.addEventListener('click', () => {
    if (!webglBroken) snowglobe?.resetToFrontView(820);
  });

  snowBtn.addEventListener('click', () => {
    if (!webglBroken) {
      snowglobe?.triggerSnowBurst(1.25);
      music.playSnowChimeSfx();
    }
  });

  function startCustomVideoIntro() {
    const t = UI_STRINGS[currentLang];
    introState = 'video';
    introHud.classList.add('is-hidden');
    introVideoWrap.hidden = false;
    introVideoEl.src = config.introVideo.src;
    if (config.introVideo.poster) introVideoEl.poster = config.introVideo.poster;
    introVideoEl.currentTime = 0;

    videoToggleBtn.textContent = t.videoPause;
    videoMuteBtn.textContent = introVideoEl.muted ? t.videoUnmute : t.videoMute;

    const playPromise = introVideoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        videoToggleBtn.textContent = t.videoPlay;
      });
    }
  }

  function finishCustomVideo() {
    if (!introVideoWrap.hidden) {
      introVideoEl.pause();
      introVideoWrap.hidden = true;
    }
    if (webglBroken) {
      dockToInteractiveUI();
    } else {
      snowglobe.skipOpening();
    }
  }

  introVideoEl.addEventListener('ended', () => {
    if (introState === 'video') finishCustomVideo();
  });
  introVideoEl.addEventListener('error', () => {
    if (introState === 'video') finishCustomVideo();
  });
  videoToggleBtn.addEventListener('click', () => {
    const t = UI_STRINGS[currentLang];
    if (introVideoEl.paused) {
      introVideoEl.play().catch(() => {});
      videoToggleBtn.textContent = t.videoPause;
    } else {
      introVideoEl.pause();
      videoToggleBtn.textContent = t.videoPlay;
    }
  });
  videoMuteBtn.addEventListener('click', () => {
    const t = UI_STRINGS[currentLang];
    introVideoEl.muted = !introVideoEl.muted;
    videoMuteBtn.textContent = introVideoEl.muted ? t.videoUnmute : t.videoMute;
  });
  videoSkipBtn.addEventListener('click', () => finishCustomVideo());

  function beginOpeningCeremony() {
    if (introState === 'opening' || introState === 'video') return;
    const t = UI_STRINGS[currentLang];

    music.startFromGesture().then((started) => {
      if (started) music.playCardOpenSfx();
    });

    if (config.introVideo && config.introVideo.src) {
      startCustomVideoIntro();
      return;
    }

    if (webglBroken) {
      dockToInteractiveUI();
      return;
    }

    introState = 'opening';
    introHud.classList.add('is-playing');
    introPauseBtn.hidden = false;
    skipIntroBtn.hidden = false;
    introProgressBar.hidden = false;
    introProgressFill.style.width = '0%';
    introPauseLabel.textContent = t.pause;
    introPauseBtn.setAttribute('aria-label', t.pauseAria);

    snowglobe.startOpening();
  }

  function skipToSnowglobe() {
    music.startFromGesture();
    if (introState === 'video') {
      finishCustomVideo();
      return;
    }
    if (webglBroken) {
      dockToInteractiveUI();
      return;
    }
    snowglobe.skipOpening();
  }

  function toggleOpeningPause() {
    const t = UI_STRINGS[currentLang];
    if (introState === 'opening') {
      introState = 'paused';
      snowglobe?.pauseOpening();
      introPauseLabel.textContent = t.resume;
      introPauseBtn.setAttribute('aria-label', t.resumeAria);
    } else if (introState === 'paused') {
      introState = 'opening';
      snowglobe?.resumeOpening();
      introPauseLabel.textContent = t.pause;
      introPauseBtn.setAttribute('aria-label', t.pauseAria);
    }
  }

  function replayOpeningCeremony() {
    if (photoViewer.isOpen) photoViewer.close();
    if (isComposeOpen) closeComposeModal();
    if (isReaderOpen) closeLetterReader();
    hideSecretNote();
    letterCalloutBtn.hidden = true;

    window.scrollTo({ top: 0, behavior: 'instant' });
    introState = 'cover';
    document.body.classList.add('is-intro');
    cardAppEl.classList.remove('is-ready');
    viewportFrame.classList.remove('is-visible');
    replayBtn.hidden = true;
    introPauseBtn.hidden = true;
    skipIntroBtn.hidden = true;
    introProgressBar.hidden = true;
    introProgressFill.style.width = '0%';

    introHud.classList.remove('is-hidden');
    introHud.classList.remove('is-playing');
    autoOrbitBtn.setAttribute('aria-pressed', 'false');

    if (!webglBroken) {
      globeStageHost.classList.add('is-fullscreen');
      snowglobe.resetToCover();
    }
    openBtn.focus({ preventScroll: true });
  }

  openBtn.addEventListener('click', () => beginOpeningCeremony());
  exploreDirectBtn.addEventListener('click', () => skipToSnowglobe());
  introPauseBtn.addEventListener('click', () => toggleOpeningPause());
  skipIntroBtn.addEventListener('click', () => skipToSnowglobe());
  replayBtn.addEventListener('click', () => replayOpeningCeremony());
  openAgainBtn.addEventListener('click', () => replayOpeningCeremony());

  window.__CARD_DEBUG__ = {
    getLanguage: () => currentLang,
    setLanguage: (lang) => applyLanguage(lang, true),
    getIntroState: () => introState,
    getMusicState: () => music.getSnapshot(),
    getGlobeState: () => snowglobe?.getDebugSnapshot() || { ready: false },
    setGlobeView: (azDeg, polarDeg, dist) => snowglobe?.setViewPreset(azDeg, polarDeg, dist),
    setOpeningTime: (sec) => {
      if (webglBroken) return;
      if (sec >= OPENING_DURATION) {
        snowglobe.skipOpening();
        return;
      }
      introState = sec === 0 ? 'cover' : 'paused';
      if (sec > 0) {
        introHud.classList.add('is-playing');
        introPauseBtn.hidden = false;
        skipIntroBtn.hidden = false;
        introProgressBar.hidden = false;
        introProgressFill.style.width = `${Math.round((sec / OPENING_DURATION) * 100)}%`;
      }
      snowglobe.setOpeningTime(sec);
    },
    getPhotoViewerState: () => photoViewer.getDebugState(),
    openPhoto: (i) => photoViewer.open(i),
    closePhoto: () => photoViewer.close(),
    getCustomLetter: () => customLetter,
    getCalloutState: () => ({
      hidden: letterCalloutBtn.hidden,
      text: letterCalloutText.textContent,
      anchor: lastCalloutAnchor,
    }),
    openComposer: () => openComposeModal({ prefill: customLetter }),
    openLetterReader: () => openLetterReader(),
    resetCustomLetter: () => applyCustomLetter(null, { celebrate: false, syncUrl: true }),
    config,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApp, { once: true });
} else {
  mountApp();
}
