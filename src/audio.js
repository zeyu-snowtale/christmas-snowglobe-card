// Single-instance Christmas music & tactile Web Audio micro-SFX controller.
// - Supports a real user-provided audio file (HTMLAudioElement) with autoplay & error handling.
// - Falls back cleanly to a warm procedural Web Audio music-box carol when no audio file is set.
// - Provides delicate offline synthesized foley SFX (card open, crystal sweep, photo flip, snow chimes,
//   star wish shimmer, gift box pop) unified under the same sound toggle so muting silences everything cleanly.

// Warm holiday celesta / music-box arrangement of "We Wish You a Merry Christmas" (G major, 3/4 waltz)
// Each entry: [melodyHz, beatDuration, harmonyHz (optional)]
const CHIME_SCORE = [
  // "We wish you a Merry Christmas,"
  [293.66, 1.0, null],
  [392.0, 1.0, 196.0], [392.0, 0.5, null], [440.0, 0.5, null], [392.0, 0.5, 246.94], [369.99, 0.5, null],
  [329.63, 1.0, 164.81], [329.63, 1.0, null], [329.63, 1.0, 261.63],
  // "We wish you a Merry Christmas,"
  [440.0, 1.0, 220.0], [440.0, 0.5, null], [493.88, 0.5, null], [440.0, 0.5, 261.63], [392.0, 0.5, null],
  [369.99, 1.0, 196.0], [293.66, 1.0, null], [293.66, 1.0, 220.0],
  // "We wish you a Merry Christmas,"
  [493.88, 1.0, 246.94], [493.88, 0.5, null], [523.25, 0.5, null], [493.88, 0.5, 293.66], [440.0, 0.5, null],
  [392.0, 1.0, 196.0], [329.63, 1.0, null], [293.66, 0.5, null], [293.66, 0.5, null],
  // "And a Happy New Year!"
  [329.63, 1.0, 164.81], [440.0, 1.0, 220.0], [369.99, 1.0, 293.66],
  [392.0, 2.0, 196.0], [293.66, 1.0, null],
  // "Good tidings we bring to you and your kin;"
  [392.0, 1.0, 196.0], [392.0, 1.0, 246.94], [392.0, 1.0, 293.66],
  [369.99, 2.0, 220.0], [369.99, 1.0, null],
  [392.0, 1.0, 196.0], [369.99, 1.0, 246.94], [329.63, 1.0, 164.81],
  [293.66, 2.0, 196.0], [440.0, 1.0, 220.0],
  // "Good tidings for Christmas and a Happy New Year!"
  [493.88, 1.0, 246.94], [440.0, 0.5, null], [440.0, 0.5, null], [392.0, 0.5, 196.0], [392.0, 0.5, null],
  [587.33, 1.0, 293.66], [293.66, 1.0, null], [293.66, 0.5, null], [293.66, 0.5, null],
  [329.63, 1.0, 164.81], [440.0, 1.0, 220.0], [369.99, 1.0, 293.66],
  [392.0, 3.0, 196.0],
];

export class MusicController {
  constructor(audioConfig) {
    this.src = audioConfig?.resolvedSrc || audioConfig?.src || '';
    this.volume = typeof audioConfig?.volume === 'number' ? audioConfig.volume : 0.52;
    this.isFallbackSynth = !this.src;

    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'blocked' | 'error'
    this.errorMessage = '';
    this.listeners = new Set();

    this.audioEl = null;

    // Shared AudioContext for both music-box fallback AND delicate offline interaction micro-SFX
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.schedulerId = null;
    this.stepIndex = 0;
    this.nextNoteTime = 0;
    this.activeVoices = new Set();
    this.sessionToken = 0;

    if (!this.isFallbackSynth) {
      this._initAudioElement();
    }
  }

  _initAudioElement() {
    const el = new Audio();
    el.src = this.src;
    el.loop = true;
    el.preload = 'auto';
    el.volume = this.volume;
    el.setAttribute('playsinline', '');

    el.addEventListener('error', () => {
      this.state = 'error';
      this.errorMessage = 'Music file could not be loaded.';
      this._emit();
    });

    el.addEventListener('pause', () => {
      if (this.state === 'playing') {
        this.state = 'paused';
        this._emit();
      }
    });

    this.audioEl = el;
  }

  _ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.28 * this.volume;
      this.sfxGain.connect(this.ctx.destination);

      // Small soft white-noise buffer for subtle cardstock page-turn breeze
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  onChange(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  getSnapshot() {
    return {
      state: this.state,
      isPlaying: this.state === 'playing',
      isFallbackSynth: this.isFallbackSynth,
      errorMessage: this.errorMessage,
    };
  }

  _emit() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap);
  }

  async startFromGesture() {
    // Synchronously unlock Web Audio inside the click/tap stack for iPhone iOS Safari!
    const ctx = this._ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {}
      ctx.resume().catch(() => {});
    }
    if (this.state === 'playing') {
      return true;
    }
    return this.play();
  }

  async play() {
    const token = ++this.sessionToken;

    if (!this.isFallbackSynth && this.audioEl) {
      if (this.state === 'error') {
        this.errorMessage = '';
        this.audioEl.load();
      }
      try {
        await this.audioEl.play();
        if (token !== this.sessionToken) return false;
        // Also gently unlock AudioContext for micro-SFX if available
        const ctx = this._ensureContext();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        this.state = 'playing';
        this.errorMessage = '';
        this._emit();
        return true;
      } catch (err) {
        if (token !== this.sessionToken) return false;
        const isNotAllowed =
          err && (err.name === 'NotAllowedError' || /user didn't interact/i.test(String(err.message)));
        this.state = isNotAllowed ? 'blocked' : 'error';
        this.errorMessage = isNotAllowed
          ? 'Autoplay blocked by browser — tap Music to start.'
          : 'Music file could not be played.';
        this._emit();
        return false;
      }
    }

    return this._startSynth(token);
  }

  pause() {
    this.sessionToken++;
    if (!this.isFallbackSynth && this.audioEl) {
      this.audioEl.pause();
      if (this.state !== 'error') {
        this.state = 'paused';
        this._emit();
      }
      return;
    }
    this._stopSynth();
    this.state = 'paused';
    this._emit();
  }

  async toggle() {
    if (this.state === 'playing') {
      this.pause();
      return false;
    }
    return this.play();
  }

  async _startSynth(token) {
    try {
      const ctx = this._ensureContext();
      if (!ctx) {
        this.state = 'error';
        this.errorMessage = 'Web Audio is unavailable in this browser.';
        this._emit();
        return false;
      }

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== this.sessionToken) return false;

      if (ctx.state !== 'running') {
        this.state = 'blocked';
        this.errorMessage = 'Audio paused by browser — tap Music to enable.';
        this._emit();
        return false;
      }

      this._clearScheduler();

      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.22 * this.volume, now + 0.35);

      this.nextNoteTime = now + 0.08;
      this.state = 'playing';
      this.errorMessage = '';
      this._emit();

      const beatSeconds = 0.37;
      const schedule = () => {
        if (this.state !== 'playing' || !this.ctx) return;
        while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
          const [freq, beats, harm] = CHIME_SCORE[this.stepIndex % CHIME_SCORE.length];
          this._playBellNote(freq, this.nextNoteTime, beats * beatSeconds, 0.50, this.masterGain);
          if (harm) {
            this._playBellNote(harm, this.nextNoteTime, beats * beatSeconds * 1.15, 0.22, this.masterGain);
          }
          this.nextNoteTime += beats * beatSeconds;
          this.stepIndex = (this.stepIndex + 1) % CHIME_SCORE.length;
        }
      };

      schedule();
      this.schedulerId = window.setInterval(schedule, 90);
      return true;
    } catch {
      this.state = 'error';
      this.errorMessage = 'Audio could not start in this browser.';
      this._emit();
      return false;
    }
  }

  _playBellNote(freq, startTime, duration, gainLevel, targetBus) {
    if (!this.ctx || !targetBus) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.11, startTime);

    const decay = Math.min(2.4, Math.max(0.55, duration * 1.45));
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainLevel, startTime + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + decay);

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(targetBus);

    this.activeVoices.add(osc1);
    this.activeVoices.add(osc2);

    osc1.onended = () => {
      this.activeVoices.delete(osc1);
      try { env.disconnect(); } catch {}
    };
    osc2.onended = () => {
      this.activeVoices.delete(osc2);
      try { overtoneGain.disconnect(); } catch {}
    };

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + decay + 0.05);
    osc2.stop(startTime + decay + 0.05);
  }

  // =========================================================================
  // Delicate Offline Micro-SFX (muted cleanly whenever Music is Off)
  // =========================================================================

  _canPlaySfx() {
    if (this.state !== 'playing') return false;
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx.state === 'running';
  }

  // Soft cardstock hinge breeze + ascending golden chime when opening the cover
  playCardOpenSfx() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
    }

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._playBellNote(f, now + 0.12 + idx * 0.085, 0.72, 0.34, this.sfxGain);
    });
  }

  // Luminous crystal bowl resonance when the golden sweep ring forms the glass dome
  playGlassSweepSfx() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const tones = [587.33, 880.0, 1174.66];
    tones.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.96, now + i * 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.75 + i * 0.06);

      env.gain.setValueAtTime(0.0001, now + i * 0.06);
      env.gain.linearRampToValueAtTime(0.22 - i * 0.04, now + 0.45 + i * 0.06);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 1.9);

      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + 1.95);
    });
  }

  // Soft golden harp shimmer for photo reveal & postcard note flip
  playPhotoFlipSfx(isNoteSide = false) {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const chord = isNoteSide ? [440.0, 554.37, 659.25] : [523.25, 659.25, 783.99];
    chord.forEach((f, idx) => {
      this._playBellNote(f, now + idx * 0.055, 0.58, 0.28, this.sfxGain);
    });
  }

  // Delicate silver winter chimes on "Let It Snow"
  playSnowChimeSfx() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const notes = [1046.5, 1318.5, 1567.98, 1174.66, 1760.0];
    notes.forEach((f, idx) => {
      this._playBellNote(f, now + idx * 0.065, 0.52, 0.22, this.sfxGain);
    });
  }

  // Ascending starlight arpeggio when clicking the tree-top star to make a wish
  playStarWishSfx() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      this._playBellNote(f, now + idx * 0.072, 0.85, 0.30, this.sfxGain);
    });
  }

  // Warm playful music-box pop when opening a 3D secret gift box
  playGiftOpenSfx() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this._playBellNote(f, now + idx * 0.06, 0.62, 0.32, this.sfxGain);
    });
  }

  _clearScheduler() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  _stopSynth() {
    this._clearScheduler();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    for (const voice of this.activeVoices) {
      try { voice.stop(); } catch {}
    }
    this.activeVoices.clear();
  }

  dispose() {
    this.pause();
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
