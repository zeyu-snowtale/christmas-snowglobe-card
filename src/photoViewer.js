// Zero-flash gold-glow 3D flip-card photo viewer with Postcard Handwritten Backside Note!
// Key invariants:
//   1. Photo <img> NEVER becomes visible before decode completes, frame aspect is locked,
//      and card is positioned synchronously in its pre-flip edge-on state (zero first-frame flash).
//   2. Once revealed face-forward, users can flip the photo 180° ("Flip for note" / click card / F key)
//      to read a warm handwritten Christmas postcard memory note on cream stationery, and flip back smoothly.
//   3. Switching photos or closing resets to the front gold-foil entry cleanly without stale flash.

import { UI_STRINGS } from './i18n.js';

export class PhotoFlipViewer {
  constructor({ photos, year = '2026', lang = 'en', onOpenChange, onFlipSound }) {
    this.photos = photos;
    this.year = year;
    this.lang = lang === 'zh' ? 'zh' : 'en';
    this.onOpenChange = onOpenChange;
    this.onFlipSound = onFlipSound;

    this.isOpen = false;
    this.currentIndex = 0;
    this.isShowingNote = false;
    this.requestToken = 0;
    this.lastTriggerEl = null;
    this.decodedCache = new Map();
    this.currentNaturalSize = null;

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchTracking = false;

    this._buildDom();
    this._bindEvents();
  }

  get prefersReducedMotion() {
    return this.reducedMotionQuery.matches;
  }

  _buildDom() {
    const root = document.createElement('div');
    root.className = 'photo-modal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('aria-label', 'Christmas keepsake photo viewer');
    root.hidden = true;

    root.innerHTML = `
      <div class="photo-modal__backdrop" data-close></div>
      <div class="photo-modal__shell">
        <div class="photo-modal__topbar">
          <span class="photo-modal__counter" aria-live="polite">1 / ${this.photos.length}</span>
          <div class="photo-modal__top-actions">
            <button type="button" class="photo-modal__flip-btn" aria-pressed="false" aria-label="Flip photo to read handwritten memory note">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M17 2l4 4-4 4"/>
                <path d="M3 11v-1a4 4 0 0 1 4-4h14"/>
                <path d="M7 22l-4-4 4-4"/>
                <path d="M21 13v1a4 4 0 0 1-4 4H3"/>
              </svg>
              <span class="photo-modal__flip-label">Flip for note</span>
            </button>
            <button type="button" class="photo-modal__close" aria-label="Close photo viewer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <path d="M6 6l12 12M18 6L6 18"/>
              </svg>
              <span>Close</span>
            </button>
          </div>
        </div>

        <div class="photo-modal__stage-row">
          <button type="button" class="photo-modal__nav photo-modal__nav--prev" aria-label="Previous photo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          <div class="photo-modal__viewport">
            <div class="photo-modal__aura" aria-hidden="true"></div>
            <div class="photo-modal__loader" aria-live="polite" hidden>
              <span class="photo-modal__loader-ring" aria-hidden="true"></span>
              <span>Preparing keepsake…</span>
            </div>

            <div class="flip-card-stage" data-state="hidden">
              <div class="flip-card" data-back-mode="foil">
                <!-- Back face toggles cleanly between Gold Foil Seal (during entrance flip) & Handwritten Postcard Note (when user flips!) -->
                <div class="flip-card__face flip-card__face--back">
                  <div class="flip-card__foil-view" aria-hidden="true">
                    <div class="flip-card__foil-pattern"></div>
                    <div class="flip-card__foil-seal">
                      <span class="flip-card__foil-numeral">I</span>
                    </div>
                  </div>
                  <div class="flip-card__note-view" aria-label="Handwritten memory note on back of photo">
                    <div class="postcard-header">
                      <div class="postcard-meta">
                        <span class="postcard-date"></span>
                        <span class="postcard-location"></span>
                      </div>
                      <div class="postcard-stamp" aria-hidden="true">
                        <span>DEC</span>
                        <strong>${this.year}</strong>
                      </div>
                    </div>
                    <div class="postcard-rule" aria-hidden="true"></div>
                    <p class="postcard-body"></p>
                    <p class="postcard-signoff"></p>
                    <span class="postcard-tap-hint">Tap card to return to photo</span>
                  </div>
                </div>

                <!-- Front face: Full uncropped original photo in cream-gold gallery frame -->
                <div class="flip-card__face flip-card__face--front">
                  <div class="flip-card__mat">
                    <img class="flip-card__img" alt="" decoding="async" />
                    <div class="flip-card__error" hidden>
                      <p class="flip-card__error-title">Photo could not be displayed</p>
                      <p class="flip-card__error-detail"></p>
                    </div>
                  </div>
                  <div class="flip-card__sheen" aria-hidden="true"></div>
                </div>
              </div>
            </div>
          </div>

          <button type="button" class="photo-modal__nav photo-modal__nav--next" aria-label="Next photo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 6l6 6-6 6"/>
            </svg>
          </button>
        </div>

        <div class="photo-modal__footer">
          <h3 class="photo-modal__title"></h3>
          <p class="photo-modal__caption"></p>
          <div class="photo-modal__dots" role="tablist" aria-label="Choose keepsake photo">
            ${this.photos
              .map(
                (p, i) =>
                  `<button type="button" class="photo-modal__dot" data-dot-index="${i}" role="tab" aria-selected="false" aria-label="View ${p.label}: ${p.title}"></button>`
              )
              .join('')}
          </div>
          <p class="photo-modal__hint">Arrow keys or swipe to browse · Tap photo or press F to flip note</p>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    this.root = root;
    this.counterEl = root.querySelector('.photo-modal__counter');
    this.flipBtn = root.querySelector('.photo-modal__flip-btn');
    this.flipLabelEl = root.querySelector('.photo-modal__flip-label');
    this.closeBtn = root.querySelector('.photo-modal__close');
    this.closeLabelEl = root.querySelector('.photo-modal__close span');
    this.prevBtn = root.querySelector('.photo-modal__nav--prev');
    this.nextBtn = root.querySelector('.photo-modal__nav--next');
    this.viewportEl = root.querySelector('.photo-modal__viewport');
    this.auraEl = root.querySelector('.photo-modal__aura');
    this.loaderEl = root.querySelector('.photo-modal__loader');
    this.loaderTextEl = root.querySelector('.photo-modal__loader span:last-child');
    this.stageEl = root.querySelector('.flip-card-stage');
    this.cardEl = root.querySelector('.flip-card');
    this.foilNumeralEl = root.querySelector('.flip-card__foil-numeral');
    this.stampMonthEl = root.querySelector('.postcard-stamp span');
    this.noteDateEl = root.querySelector('.postcard-date');
    this.noteLocationEl = root.querySelector('.postcard-location');
    this.noteBodyEl = root.querySelector('.postcard-body');
    this.noteSignoffEl = root.querySelector('.postcard-signoff');
    this.noteTapHintEl = root.querySelector('.postcard-tap-hint');
    this.imgEl = root.querySelector('.flip-card__img');
    this.errorEl = root.querySelector('.flip-card__error');
    this.errorTitleEl = root.querySelector('.flip-card__error-title');
    this.errorDetailEl = root.querySelector('.flip-card__error-detail');
    this.sheenEl = root.querySelector('.flip-card__sheen');
    this.titleEl = root.querySelector('.photo-modal__title');
    this.captionEl = root.querySelector('.photo-modal__caption');
    this.footerHintEl = root.querySelector('.photo-modal__hint');
    this.dotButtons = Array.from(root.querySelectorAll('.photo-modal__dot'));
    this.setLanguage(this.lang);
  }

  setLanguage(lang) {
    this.lang = lang === 'zh' ? 'zh' : 'en';
    const t = UI_STRINGS[this.lang];
    this.closeLabelEl.textContent = t.photoClose;
    this.closeBtn.setAttribute('aria-label', t.closePhotoAria);
    this.prevBtn.setAttribute('aria-label', t.prevPhotoAria);
    this.nextBtn.setAttribute('aria-label', t.nextPhotoAria);
    this.loaderTextEl.textContent = t.photoPreparing;
    this.stampMonthEl.textContent = t.photoStampMonth;
    this.noteTapHintEl.textContent = t.photoTapToReturn;
    this.footerHintEl.textContent = t.photoHint;
    this.errorTitleEl.textContent = t.photoErrorTitle;
    this._syncFlipButton();
    if (this.photos[this.currentIndex]) {
      this._updateMeta(this.photos[this.currentIndex], this.currentIndex);
    }
  }

  _bindEvents() {
    this.root.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-close')) {
        this.close();
      }
    });

    this.closeBtn.addEventListener('click', () => this.close());
    this.prevBtn.addEventListener('click', () => this.step(-1));
    this.nextBtn.addEventListener('click', () => this.step(1));
    this.flipBtn.addEventListener('click', () => this.toggleNoteFlip());

    // Clicking the revealed card itself also smoothly flips between photo & handwritten note!
    this.cardEl.addEventListener('click', () => {
      if (this.stageEl.dataset.state === 'revealed') {
        this.toggleNoteFlip();
      }
    });

    for (const dot of this.dotButtons) {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.dotIndex);
        if (idx !== this.currentIndex) {
          const dir = idx > this.currentIndex ? 1 : -1;
          this._loadAndFlip(idx, dir);
        }
      });
    }

    this._onKeyDown = (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        this.toggleNoteFlip();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    this.viewportEl.addEventListener(
      'touchstart',
      (e) => {
        if (!this.isOpen || e.touches.length !== 1) return;
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
        this.touchTracking = true;
      },
      { passive: true }
    );

    this.viewportEl.addEventListener(
      'touchend',
      (e) => {
        if (!this.touchTracking || !this.isOpen || e.changedTouches.length !== 1) return;
        this.touchTracking = false;
        const dx = e.changedTouches[0].clientX - this.touchStartX;
        const dy = e.changedTouches[0].clientY - this.touchStartY;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          this.step(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    this._onResize = () => {
      if (this.isOpen && this.currentNaturalSize) {
        this._applyFrameDimensions(this.currentNaturalSize.width, this.currentNaturalSize.height);
      }
    };
    window.addEventListener('resize', this._onResize);
  }

  open(index, triggerEl = null) {
    const safeIndex = ((index % this.photos.length) + this.photos.length) % this.photos.length;
    this.lastTriggerEl = triggerEl || document.activeElement;

    const wasOpen = this.isOpen;
    this.isOpen = true;
    this.isShowingNote = false;
    this._syncFlipButton();

    this.root.hidden = false;
    this.root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    this._hideCardSynchronously();

    requestAnimationFrame(() => {
      if (this.isOpen) {
        this.root.classList.add('is-open');
      }
    });

    if (!wasOpen) {
      this.closeBtn.focus({ preventScroll: true });
      this.onOpenChange?.(true, safeIndex);
    }

    this._loadAndFlip(safeIndex, 1);
  }

  step(delta) {
    if (!this.isOpen) return;
    const nextIdx = (this.currentIndex + delta + this.photos.length) % this.photos.length;
    this._loadAndFlip(nextIdx, delta);
  }

  toggleNoteFlip() {
    if (!this.isOpen || this.stageEl.dataset.state !== 'revealed') return;
    this.isShowingNote = !this.isShowingNote;
    this.cardEl.dataset.backMode = 'note';
    this._syncFlipButton();

    const reduced = this.prefersReducedMotion;
    this.cardEl.style.transition = reduced
      ? 'transform 160ms ease-out'
      : 'transform 620ms cubic-bezier(0.22, 0.88, 0.28, 1.02)';
    this.cardEl.style.transform = this.isShowingNote ? 'rotateY(180deg) scale(1)' : 'rotateY(0deg) scale(1)';

    this.onFlipSound?.(this.isShowingNote);
  }

  _syncFlipButton() {
    const t = UI_STRINGS[this.lang];
    this.flipBtn.setAttribute('aria-pressed', this.isShowingNote ? 'true' : 'false');
    this.flipLabelEl.textContent = this.isShowingNote ? t.photoBackToPhoto : t.photoFlipToNote;
    this.flipBtn.setAttribute('aria-label', this.isShowingNote ? t.photoBackToPhoto : t.photoFlipToNote);
  }

  close() {
    if (!this.isOpen) return;
    this.requestToken++;
    this.isOpen = false;
    this.isShowingNote = false;
    this.currentNaturalSize = null;

    this.root.classList.remove('is-open');
    this.root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    this._hideCardSynchronously();
    this._syncFlipButton();
    this.loaderEl.hidden = true;
    this.onOpenChange?.(false, this.currentIndex);

    window.setTimeout(() => {
      if (!this.isOpen) {
        this.root.hidden = true;
        this.imgEl.removeAttribute('src');
      }
    }, this.prefersReducedMotion ? 80 : 220);

    if (this.lastTriggerEl && typeof this.lastTriggerEl.focus === 'function') {
      try {
        this.lastTriggerEl.focus({ preventScroll: true });
      } catch {}
    }
  }

  _hideCardSynchronously() {
    this.stageEl.dataset.state = 'hidden';
    this.stageEl.style.visibility = 'hidden';
    this.stageEl.style.opacity = '0';

    this.cardEl.dataset.backMode = 'foil';
    this.cardEl.style.transition = 'none';
    this.cardEl.style.transform = this.prefersReducedMotion
      ? 'scale(0.97)'
      : 'rotateY(-112deg) scale(0.84)';

    this.imgEl.style.visibility = 'hidden';
    this.imgEl.style.opacity = '0';
    this.auraEl.classList.remove('is-blooming');
    this.sheenEl.classList.remove('is-sweeping');
  }

  _updateMeta(photo, index) {
    const isZh = this.lang === 'zh';
    this.counterEl.textContent = `${index + 1} / ${this.photos.length}`;
    this.titleEl.textContent = (isZh ? photo.titleZh : photo.title) || photo.title || photo.label;
    this.captionEl.textContent = (isZh ? photo.captionZh : photo.caption) || photo.caption || '';
    this.foilNumeralEl.textContent = photo.numeral || String(index + 1);

    this.noteDateEl.textContent =
      (isZh ? photo.noteDateZh : photo.noteDate) || (isZh ? `${this.year} 年 12 月` : `December ${this.year}`);
    this.noteLocationEl.textContent = (isZh ? photo.noteLocationZh : photo.noteLocation) || this.titleEl.textContent;
    this.noteBodyEl.textContent =
      (isZh ? photo.noteTextZh : photo.noteText) ||
      photo.noteText ||
      (isZh ? '藏在水晶球里的一份温暖回忆。' : 'A little winter keepsake tucked inside this snow globe for you.');
    const signoff = isZh ? photo.noteSignoffZh || photo.noteSignoff : photo.noteSignoff;
    this.noteSignoffEl.textContent = signoff ? `— ${signoff}` : '';

    this.dotButtons.forEach((btn, i) => {
      const selected = i === index;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      btn.classList.toggle('is-active', selected);
    });
  }

  _applyFrameDimensions(naturalWidth, naturalHeight) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isNarrow = vw < 680;
    const pad = isNarrow ? 20 : 28;
    const maxW = Math.min(vw - (isNarrow ? 36 : 168), 720);
    const maxH = Math.min(vh - (isNarrow ? 265 : 235), 580);

    const safeW = Math.max(190, maxW - pad);
    const safeH = Math.max(190, maxH - pad);

    const ratio = naturalWidth / Math.max(1, naturalHeight);
    let drawW = safeW;
    let drawH = drawW / ratio;
    if (drawH > safeH) {
      drawH = safeH;
      drawW = drawH * ratio;
    }

    const frameW = Math.round(drawW + pad);
    const frameH = Math.round(drawH + pad);
    this.stageEl.style.width = `${frameW}px`;
    this.stageEl.style.height = `${frameH}px`;
  }

  async _decodePhoto(photo) {
    const testDelay =
      typeof window !== 'undefined' && Number(window.__PHOTO_DECODE_DELAY_MS__) > 0
        ? Number(window.__PHOTO_DECODE_DELAY_MS__)
        : 0;

    const trySrc = async (src) => {
      if (!src) throw new Error('Empty image path');
      if (!testDelay && this.decodedCache.has(src)) {
        return this.decodedCache.get(src);
      }

      if (testDelay > 0) {
        await new Promise((r) => window.setTimeout(r, testDelay));
      }

      const img = new Image();
      img.decoding = 'async';
      img.src = src;

      await new Promise((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) {
          resolve();
          return;
        }
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Could not load ${src}`));
      });

      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          if (!img.naturalWidth) throw new Error(`Image decode failed for ${src}`);
        }
      }

      const result = {
        src: img.src,
        width: img.naturalWidth || 900,
        height: img.naturalHeight || 900,
      };
      this.decodedCache.set(src, result);
      return result;
    };

    try {
      return await trySrc(photo.resolvedSrc);
    } catch (firstErr) {
      if (photo.fallbackSrc && photo.fallbackSrc !== photo.resolvedSrc) {
        return await trySrc(photo.fallbackSrc);
      }
      throw firstErr;
    }
  }

  async _loadAndFlip(index, direction = 1) {
    const token = ++this.requestToken;
    this.currentIndex = index;
    this.isShowingNote = false;
    this._syncFlipButton();

    const photo = this.photos[index];
    this._updateMeta(photo, index);
    this._hideCardSynchronously();
    this.errorEl.hidden = true;
    this.imgEl.hidden = false;

    const loaderTimer = window.setTimeout(() => {
      if (token === this.requestToken && this.isOpen) {
        this.loaderEl.hidden = false;
      }
    }, 75);

    let decoded = null;
    let loadError = null;
    try {
      decoded = await this._decodePhoto(photo);
    } catch (err) {
      loadError = err;
    }

    window.clearTimeout(loaderTimer);

    if (token !== this.requestToken || !this.isOpen) {
      return;
    }

    this.loaderEl.hidden = true;

    if (loadError || !decoded) {
      this.currentNaturalSize = { width: 4, height: 3 };
      this._applyFrameDimensions(4, 3);
      this.imgEl.hidden = true;
      this.errorEl.hidden = false;
      this.errorDetailEl.textContent = UI_STRINGS[this.lang].photoErrorDetail(photo.src);
    } else {
      this.currentNaturalSize = { width: decoded.width, height: decoded.height };
      this._applyFrameDimensions(decoded.width, decoded.height);
      this.imgEl.src = decoded.src;
      this.imgEl.alt = photo.alt || photo.title || photo.label;
      this.imgEl.hidden = false;
      this.errorEl.hidden = true;
    }

    const reduced = this.prefersReducedMotion;
    const startAngle = direction >= 0 ? -112 : 112;

    this.stageEl.style.transition = 'none';
    this.stageEl.style.opacity = '0';
    this.cardEl.dataset.backMode = 'foil';
    this.cardEl.style.transition = 'none';
    this.cardEl.style.transform = reduced ? 'scale(0.96)' : `rotateY(${startAngle}deg) scale(0.84)`;

    void this.cardEl.offsetWidth;

    requestAnimationFrame(() => {
      if (token !== this.requestToken || !this.isOpen) return;

      this.stageEl.dataset.state = 'primed';
      this.stageEl.style.visibility = 'visible';
      if (!loadError) {
        this.imgEl.style.visibility = 'visible';
        this.imgEl.style.opacity = '1';
      }

      requestAnimationFrame(() => {
        if (token !== this.requestToken || !this.isOpen) return;

        this.stageEl.dataset.state = 'revealed';
        this.stageEl.style.transition = reduced
          ? 'opacity 220ms ease-out'
          : 'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)';
        this.stageEl.style.opacity = '1';

        this.cardEl.style.transition = reduced
          ? 'transform 220ms ease-out'
          : 'transform 680ms cubic-bezier(0.18, 0.89, 0.24, 1.03)';
        this.cardEl.style.transform = reduced ? 'scale(1)' : 'rotateY(0deg) scale(1)';

        this.auraEl.classList.add('is-blooming');
        this.onFlipSound?.(false);

        if (!reduced) {
          this.sheenEl.classList.remove('is-sweeping');
          void this.sheenEl.offsetWidth;
          this.sheenEl.classList.add('is-sweeping');
        }
      });
    });
  }

  updatePhotos(nextPhotos) {
    if (!Array.isArray(nextPhotos) || !nextPhotos.length) return;
    this.photos = nextPhotos;
    this.decodedCache.clear();
    if (this.isOpen) {
      this._showPhoto(this.currentIndex, 0);
    }
  }

  getDebugState() {
    return {
      isOpen: this.isOpen,
      currentIndex: this.currentIndex,
      isShowingNote: this.isShowingNote,
      stageState: this.stageEl.dataset.state,
      stageOpacity: getComputedStyle(this.stageEl).opacity,
      stageVisibility: getComputedStyle(this.stageEl).visibility,
      imgVisibility: getComputedStyle(this.imgEl).visibility,
      cardTransform: getComputedStyle(this.cardEl).transform,
      frameRect: this.stageEl.getBoundingClientRect().toJSON(),
      imgNatural: { w: this.imgEl.naturalWidth, h: this.imgEl.naturalHeight },
    };
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('resize', this._onResize);
    this.root.remove();
  }
}
