/**
 * Smooth, jitter-free virtual scroll engine.
 * Maps vertical browser scroll (0..1) into a spring-damped progress value,
 * signed velocity, movement direction, and idle/pause timing.
 */

export class ScrollEngine {
  constructor(options = {}) {
    this.damping = options.damping ?? 0.085; // lower = silkier & calmer
    this.stopVelocityThreshold = options.stopVelocityThreshold ?? 0.00018;
    this.idleDelayMs = options.idleDelayMs ?? 190;

    this.targetProgress = 0;
    this.currentProgress = 0;
    this.velocity = 0;
    this.direction = 1; // 1 = forward (right), -1 = backward (left)
    this.isMoving = false;
    this.lastMoveTime = performance.now();
    this.idleDurationMs = 0;
    this.listeners = new Set();

    this._onScroll = this._onScroll.bind(this);
    this._onResize = this._onResize.bind(this);
    this._maxScroll = 1;
    this._reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  }

  init() {
    this._measure();
    this._syncTargetFromWindow(true);
    window.addEventListener("scroll", this._onScroll, { passive: true });
    window.addEventListener("resize", this._onResize, { passive: true });
    return this;
  }

  destroy() {
    window.removeEventListener("scroll", this._onScroll);
    window.removeEventListener("resize", this._onResize);
  }

  _measure() {
    const doc = document.documentElement;
    this._maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
  }

  _syncTargetFromWindow(immediate = false) {
    const y = window.scrollY || window.pageYOffset || 0;
    const p = Math.min(1, Math.max(0, y / this._maxScroll));
    this.targetProgress = p;
    if (immediate) {
      this.currentProgress = p;
      this.velocity = 0;
      this.isMoving = false;
    }
  }

  _onScroll() {
    this._syncTargetFromWindow(false);
  }

  _onResize() {
    this._measure();
    this._syncTargetFromWindow(false);
  }

  /** Smoothly scroll the browser window to a normalized progress [0..1]. */
  scrollToProgress(progress, instant = false) {
    const clamped = Math.min(1, Math.max(0, progress));
    this._measure();
    const top = clamped * this._maxScroll;
    window.scrollTo({
      top,
      behavior: instant || this._reducedMotion ? "auto" : "smooth",
    });
  }

  /** Advance the damped scroll state. Called once per requestAnimationFrame. */
  update(dtSec, nowMs) {
    const safeDt = Math.min(0.05, Math.max(0.001, dtSec));
    const prev = this.currentProgress;

    if (this._reducedMotion) {
      this.currentProgress = this.targetProgress;
    } else {
      // Frame-rate independent exponential smoothing
      const alpha = 1 - Math.pow(1 - this.damping, safeDt * 60);
      const diff = this.targetProgress - this.currentProgress;
      if (Math.abs(diff) < 0.00002) {
        this.currentProgress = this.targetProgress;
      } else {
        this.currentProgress += diff * alpha;
      }
    }

    const delta = this.currentProgress - prev;
    // Normalized velocity in progress-units per second
    const instVel = delta / safeDt;
    this.velocity = this.velocity * 0.65 + instVel * 0.35;

    const absStep = Math.abs(delta);
    const movingNow = absStep > 0.000015 || Math.abs(this.velocity) > this.stopVelocityThreshold * 18;

    if (movingNow) {
      if (Math.abs(delta) > 0.000008) {
        this.direction = delta > 0 ? 1 : -1;
      }
      this.lastMoveTime = nowMs;
      this.isMoving = true;
      this.idleDurationMs = 0;
    } else {
      this.idleDurationMs = nowMs - this.lastMoveTime;
      if (this.idleDurationMs >= this.idleDelayMs) {
        this.isMoving = false;
      }
    }

    const state = {
      progress: this.currentProgress,
      targetProgress: this.targetProgress,
      velocity: this.velocity,
      speed: Math.min(1, Math.abs(this.velocity) * 7.5),
      direction: this.direction,
      isMoving: this.isMoving,
      idleDurationMs: this.idleDurationMs,
      maxScroll: this._maxScroll,
    };

    for (const cb of this.listeners) {
      cb(state);
    }
    return state;
  }

  onUpdate(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}
