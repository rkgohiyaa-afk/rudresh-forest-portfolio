/**
 * Forest Audio Controller
 * - Loops the calm, cute forest lullaby (`./assets/audio/forest-lullaby.m4a`) seamlessly.
 * - Strictly respects browser autoplay policies: audio ONLY starts after a user gesture.
 * - Synthesizes gentle optional cat SFX (soft meow, cozy purr rumble, bell jingle,
 *   wooden chime) via Web Audio API so interactions feel alive without extra large files.
 */

export class AudioController {
  constructor(musicUrl = "./assets/audio/forest-lullaby.m4a") {
    this.musicUrl = musicUrl;
    this.purrUrl = "./assets/audio/cat-purr.m4a";
    this.crunchUrl = "./assets/audio/cat-crunch.m4a";

    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicBuffer = null;
    this.purrBuffer = null;
    this.crunchBuffer = null;

    this.musicSource = null;
    this.crunchSource = null;
    this.crunchGain = null;
    this.purrSource = null;
    this.fallbackAudio = null;

    this.unlocked = false;
    this.muted = true; // starts quiet until the user toggles sound or interacts
    this.userExplicitlyMuted = false;
    this.loadingPromise = null;
    this.listeners = new Set();

    // Continuous chewing/munching audio loop state
    this.isEating = false;
    this._eatingTimer = null;
    this._noiseBuffer = null;
    this._munchStep = 0;
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _emit() {
    for (const cb of this.listeners) {
      cb({ muted: this.muted, unlocked: this.unlocked });
    }
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Gentle limiter keeps crisp crunch effects clearly audible without clipping
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -10;
    this.compressor.ratio.value = 4;
    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.44;
    this.musicGain.connect(this.masterGain);

    // Dedicated louder SFX bus so purring & kibble crunch are always clear
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 1.0;
    this.sfxGain.connect(this.masterGain);
    return this.ctx;
  }

  async _fetchAndDecode(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Audio fetch failed (${res.status}): ${url}`);
    const arrayBuf = await res.arrayBuffer();
    const ctx = this._ensureContext();
    if (!ctx) return null;
    return await ctx.decodeAudioData(arrayBuf);
  }

  async _loadMusicBuffer() {
    if (this.musicBuffer || this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = (async () => {
      try {
        const [music, purr, crunch] = await Promise.all([
          this._fetchAndDecode(this.musicUrl),
          this._fetchAndDecode(this.purrUrl).catch(() => null),
          this._fetchAndDecode(this.crunchUrl).catch(() => null),
        ]);
        this.musicBuffer = music;
        this.purrBuffer = purr;
        this.crunchBuffer = crunch;
      } catch (err) {
        console.warn("Web Audio music decode failed, using HTMLAudioElement fallback:", err);
        this.fallbackAudio = new Audio(this.musicUrl);
        this.fallbackAudio.loop = true;
        this.fallbackAudio.volume = 0.34;
        this.fallbackAudio.preload = "auto";
      }
    })();
    return this.loadingPromise;
  }

  _startMusicLoop() {
    const ctx = this._ensureContext();
    if (this.musicBuffer && ctx && !this.musicSource) {
      const src = ctx.createBufferSource();
      src.buffer = this.musicBuffer;
      src.loop = true;
      src.connect(this.musicGain);
      src.start(0);
      this.musicSource = src;
    } else if (this.fallbackAudio) {
      this.fallbackAudio.muted = this.muted;
      this.fallbackAudio.play().catch(() => {});
    }
  }

  /** Must be called inside a user gesture handler (click, tap, keydown). */
  async unlockAndPlay() {
    const ctx = this._ensureContext();
    if (ctx && ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }
    this.unlocked = true;
    await this._loadMusicBuffer();
    this._startMusicLoop();

    if (!this.userExplicitlyMuted) {
      this.setMuted(false);
    }
    if (this.isEating && !this.muted && !this.crunchSource && !this._eatingTimer) {
      this._startCrunchPlayback();
    }
  }

  async toggleMute() {
    if (!this.unlocked) {
      this.userExplicitlyMuted = false;
      await this.unlockAndPlay();
      return !this.muted;
    }
    this.userExplicitlyMuted = !this.muted;
    this.setMuted(!this.muted);
    return !this.muted;
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.85, now, 0.16);
    }
    if (this.fallbackAudio) {
      this.fallbackAudio.muted = this.muted;
      if (!this.muted) {
        this.fallbackAudio.play().catch(() => {});
      }
    }
    if (this.muted) {
      this._stopCrunchSource();
      this._clearEatingTimer();
      this._stopPurrSource();
    } else if (this.isEating && !this.crunchSource && !this._eatingTimer) {
      this._startCrunchPlayback();
    }
    this._emit();
  }

  /** Cute soft anime-style kitten meow (formant-swept sine/triangle). */
  playMeow() {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc2.type = "sine";

    // Sweet upward-then-downward "mee-ow" pitch glide
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.42);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.56);

    osc2.frequency.setValueAtTime(1160, now);
    osc2.frequency.exponentialRampToValueAtTime(1840, now + 0.13);
    osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.48);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(840, now + 0.52);
    filter.Q.value = 2.6;

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.28;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    gain.gain.setValueAtTime(0.2, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.62);
    osc2.stop(now + 0.62);
  }

  _stopPurrSource() {
    if (this.purrSource) {
      try {
        this.purrSource.stop();
      } catch {
        // already stopped
      }
      this.purrSource = null;
    }
  }

  /** Rich, warm, clearly audible close-mic cat purr (uses pre-rendered cat-purr.m4a). */
  playPurr(durationSec = 2.6) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this._stopPurrSource();
    const now = this.ctx.currentTime;

    // Gently duck music while purring so the purr is easy to hear on any speaker
    if (this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.18, now, 0.14);
      this.musicGain.gain.setTargetAtTime(this.isEating ? 0.14 : 0.44, now + durationSec - 0.15, 0.25);
    }

    if (this.purrBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.purrBuffer;
      src.loop = true;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(1.15, now + 0.18);
      g.gain.setValueAtTime(1.15, now + Math.max(0.25, durationSec - 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      src.connect(g);
      g.connect(this.sfxGain || this.masterGain);
      src.start(now);
      src.stop(now + durationSec + 0.06);
      this.purrSource = src;
      src.onended = () => {
        if (this.purrSource === src) this.purrSource = null;
      };
      return;
    }

    // Fallback harmonic purr tuned for laptop/phone speaker range (100–320 Hz)
    const freqs = [104, 156, 208];
    const lfo = this.ctx.createOscillator();
    const lfoDepth = this.ctx.createGain();
    lfo.frequency.value = 24;
    lfoDepth.gain.value = 0.45;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.75, now + 0.2);
    env.gain.setValueAtTime(0.72, now + Math.max(0.3, durationSec - 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const mod = this.ctx.createGain();
    mod.gain.value = 0.55;
    lfo.connect(lfoDepth);
    lfoDepth.connect(mod.gain);
    mod.connect(env);
    env.connect(this.sfxGain || this.masterGain);

    lfo.start(now);
    lfo.stop(now + durationSec + 0.06);

    freqs.forEach((hz, i) => {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = hz;
      og.gain.value = i === 0 ? 0.5 : i === 1 ? 0.34 : 0.2;
      osc.connect(og);
      og.connect(mod);
      osc.start(now);
      osc.stop(now + durationSec + 0.06);
    });
  }

  /** Soft wooden bell/collar chime when opening a signpost or grooming. */
  playChime(freq = 784) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;
    overtone.type = "sine";
    overtone.frequency.value = freq * 2.0;

    const og = this.ctx.createGain();
    og.gain.value = 0.16;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc.connect(gain);
    overtone.connect(og);
    og.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.9);
    overtone.stop(now + 0.9);
  }

  /** Build a reusable short white-noise buffer for dry kibble crunch synthesis. */
  _ensureNoiseBuffer() {
    if (this._noiseBuffer || !this.ctx) return this._noiseBuffer;
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Slightly sparse impulsive texture sounds remarkably like crisp dry cat kibble
      const r = Math.random() * 2 - 1;
      data[i] = Math.abs(r) > 0.72 ? r : r * 0.42;
    }
    this._noiseBuffer = buf;
    return buf;
  }

  /** Single crisp, unmistakable dry-kibble crunch + cozy chew syllable. */
  _playMunchBite() {
    if (!this.isEating || this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    const noiseBuf = this._ensureNoiseBuffer();
    if (!noiseBuf) return;

    // 1. Primary dry-kibble crunch bursts (crisp layered biscuit crackle)
    const crackleOffsets = this._munchStep % 2 === 0 ? [0, 0.028, 0.062] : [0, 0.036];
    crackleOffsets.forEach((off, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.playbackRate.value = 0.85 + Math.random() * 0.4;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(
        idx === 0 ? 1850 + Math.random() * 550 : 3200 + Math.random() * 1400,
        now + off
      );
      bp.Q.value = idx === 0 ? 1.5 : 2.3;

      const g = this.ctx.createGain();
      const peak = (idx === 0 ? 0.62 : 0.42) * (0.88 + Math.random() * 0.22);
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.linearRampToValueAtTime(peak, now + off + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.044 + Math.random() * 0.018);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + off, Math.random() * 0.09, 0.085);
    });

    // 2. Soft low-mid jaw chew / bite body
    const jaw = this.ctx.createOscillator();
    const jawGain = this.ctx.createGain();
    jaw.type = "triangle";
    const baseF = 225 + Math.random() * 55;
    jaw.frequency.setValueAtTime(baseF, now + 0.008);
    jaw.frequency.exponentialRampToValueAtTime(108, now + 0.066);

    jawGain.gain.setValueAtTime(0.0001, now + 0.008);
    jawGain.gain.linearRampToValueAtTime(0.22, now + 0.018);
    jawGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    jaw.connect(jawGain);
    jawGain.connect(this.masterGain);
    jaw.start(now + 0.008);
    jaw.stop(now + 0.082);

    this._munchStep += 1;
  }

  _setMusicDuck(ducked) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(ducked ? 0.14 : 0.44, now, 0.16);
  }

  _stopCrunchSource() {
    if (this.crunchSource) {
      const src = this.crunchSource;
      const g = this.crunchGain;
      this.crunchSource = null;
      this.crunchGain = null;
      if (this.ctx && g) {
        const now = this.ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      setTimeout(() => {
        try {
          src.stop();
        } catch {
          // already stopped
        }
      }, 180);
    }
  }

  _startCrunchPlayback() {
    if (!this.isEating || this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (this.crunchBuffer) {
      this._clearEatingTimer();
      if (this.crunchSource) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.crunchBuffer;
      src.loop = true;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(1.12, now + 0.06);

      src.connect(g);
      g.connect(this.sfxGain || this.masterGain);
      src.start(now);
      this.crunchSource = src;
      this.crunchGain = g;
      return;
    }

    // Fallback synthesized kibble crunch cadence if buffer wasn't loaded yet
    this._runEatingCadence();
  }

  _clearEatingTimer() {
    if (this._eatingTimer) {
      clearTimeout(this._eatingTimer);
      this._eatingTimer = null;
    }
  }

  _runEatingCadence() {
    if (!this.isEating || this.muted || !this.ctx || !this.masterGain) {
      this._eatingTimer = null;
      return;
    }
    this._playMunchBite();
    const pause = this._munchStep % 5 === 0 ? 310 : 205 + Math.random() * 80;
    this._eatingTimer = setTimeout(() => this._runEatingCadence(), pause);
  }

  /** Start the realistic continuous cat crunching & chewing audio loop during eating. */
  startEatingLoop() {
    if (this.isEating) return;
    this.isEating = true;
    this._munchStep = 0;
    this._setMusicDuck(true);
    this._startCrunchPlayback();
  }

  /** Stop the chewing/munching sound loop cleanly. */
  stopEatingLoop() {
    if (!this.isEating && !this.crunchSource && !this._eatingTimer) return;
    this.isEating = false;
    this._stopCrunchSource();
    this._clearEatingTimer();
    this._setMusicDuck(false);
  }
}
