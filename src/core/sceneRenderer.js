/**
 * Multi-plane Parallax Forest Scene Renderer
 * Drives:
 *  - Seamless sunlit distant forest clearing (slow parallax)
 *  - Seamless dirt path strip (1:1 world scroll synced to cat paws)
 *  - Lush foreground fern & pink wildflower clusters (faster foreground parallax)
 *  - Soft glowing destination sunbeam behind the waiting cat food bowl
 *  - Ambient HTML5 Canvas particles: golden pollen motes, drifting leaves,
 *    pink flower petals, and shimmering diagonal morning god rays.
 */

export class SceneRenderer {
  constructor(elements, config = {}) {
    this.el = elements;
    this.worldSpanMultiplier = config.worldSpanMultiplier ?? 4.6; // total world width in viewport widths
    this.canvas = elements.particlesCanvas;
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;

    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.worldTravelPx = 1;
    this.bgTileW = 1;
    this.pathTileW = 1;
    this.fgTileW = 1;

    this.particles = [];
    this.time = 0;
    this._onResize = this._onResize.bind(this);
  }

  init() {
    this._onResize();
    this._seedParticles();
    window.addEventListener("resize", this._onResize, { passive: true });
    return this;
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
  }

  _onResize() {
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    const isMobile = this.vw < 720;

    // Total horizontal world travel distance so signposts have breathing room
    this.worldTravelPx = Math.max(
      isMobile ? this.vw * 5.1 : this.vw * this.worldSpanMultiplier,
      isMobile ? 2200 : 3800
    );

    // Compute exact rendered tile widths from image aspect ratios (2986x840 backdrop, 2986x194 path)
    this.bgTileW = Math.round(this.vh * (2986 / 840));
    if (this.bgTileW < this.vw * 1.1) this.bgTileW = Math.round(this.vw * 1.5);

    const pathHeight = Math.round(this.vh * 0.231); // matches bottom 23.1% of backdrop
    this.pathTileW = Math.round(pathHeight * (2986 / 194));

    const fgHeight = Math.round(isMobile ? Math.min(this.vh * 0.24, 190) : Math.min(this.vh * 0.29, 270));
    this.fgTileW = Math.round(fgHeight * (1160 / 465));

    // Apply CSS sizing to seamless repeating background tracks
    if (this.el.backdropLayer) {
      this.el.backdropLayer.style.backgroundSize = `${this.bgTileW}px 100%`;
    }
    if (this.el.pathLayer) {
      this.el.pathLayer.style.height = `${pathHeight}px`;
      this.el.pathLayer.style.backgroundSize = `${this.pathTileW}px 100%`;
    }
    if (this.el.worldTrack) {
      this.el.worldTrack.style.width = `${this.worldTravelPx + this.vw}px`;
    }
  // Keep a smooth single foreground framing bush on each corner (no repeating seam!)
    if (this.el.foregroundTrack) {
      this.el.foregroundTrack.style.height = `${fgHeight}px`;
    }

    // Resize ambient particles canvas cleanly with DPR cap
    if (this.canvas && this.ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.vw * dpr);
      this.canvas.height = Math.round(this.vh * dpr);
      this.canvas.style.width = `${this.vw}px`;
      this.canvas.style.height = `${this.vh}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  /**
   * Convert normalized journey progress [0..1] to pixel X coordinate along the world track.
   * Keeps generous padding at the intro and aligns the food bowl cleanly at destination.
   */
  progressToWorldX(progress) {
    const startPad = this.vw * 0.34;
    const endPad = this.vw * 0.56;
    const usable = Math.max(400, this.worldTravelPx + this.vw - startPad - endPad);
    return startPad + progress * usable;
  }

  getWorldX(progress) {
    return progress * this.worldTravelPx;
  }

  _seedParticles() {
    this.particles = [];
    const pollenCount = this.vw < 720 ? 28 : 50;
    for (let i = 0; i < pollenCount; i++) {
      this.particles.push({
        type: "pollen",
        x: Math.random() * this.vw,
        y: Math.random() * this.vh * 0.9,
        r: 1.4 + Math.random() * 2.8,
        speedX: -6 + Math.random() * 14,
        speedY: -5 - Math.random() * 9,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    const petalCount = this.vw < 720 ? 7 : 13;
    for (let i = 0; i < petalCount; i++) {
      this.particles.push({
        type: i % 3 === 0 ? "leaf" : "petal",
        x: Math.random() * this.vw,
        y: Math.random() * this.vh,
        r: 4 + Math.random() * 4.5,
        speedX: -14 - Math.random() * 16,
        speedY: 10 + Math.random() * 16,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.58 + Math.random() * 0.32,
      });
    }
  }

  update(dtSec, progress) {
    this.time += dtSec;
    const worldX = this.getWorldX(progress);

    // 1. Distant misty forest backdrop — gentle serene depth (0.28x parallax)
    const bgOffset = -(worldX * 0.28);
    if (this.el.backdropLayer) {
      this.el.backdropLayer.style.backgroundPosition = `${bgOffset}px 0px`;
    }

    // 2. Main world track (signpost trees, intro grove, destination food bowl) — 1.0x
    if (this.el.worldTrack) {
      this.el.worldTrack.style.transform = `translate3d(${-worldX}px, 0, 0)`;
    }

    // 3. Seamless ground dirt path — synced 1:1 with worldX so paws never slide!
    if (this.el.pathLayer) {
      this.el.pathLayer.style.backgroundPosition = `${-worldX}px 0px`;
    }

    // 4. Foreground corner ferns & pink wildflowers — subtle parallax drift (no seam!)
    if (this.el.foregroundTrack) {
      const sway = Math.sin(this.time * 0.55) * 6;
      const leftBush = this.el.foregroundTrack.querySelector(".fg-left");
      const rightBush = this.el.foregroundTrack.querySelector(".fg-right");
      if (leftBush) {
        leftBush.style.transform = `translate3d(${((-(worldX * 0.14) % 90) + sway).toFixed(1)}px, 0, 0)`;
      }
      if (rightBush) {
        rightBush.style.transform = `translate3d(${(((worldX * 0.14) % 90) - sway).toFixed(1)}px, 0, 0) scaleX(-1)`;
      }
    }

    // 5. Golden sunlit rays gently breathe and drift slightly slower than backdrop
    if (this.el.sunbeams) {
      const sway = Math.sin(this.time * 0.32) * 18;
      this.el.sunbeams.style.transform = `translate3d(${(-(worldX * 0.06) % 240) + sway}px, 0, 0)`;
    }

    this._renderParticles(dtSec, worldX);
  }

  _renderParticles(dtSec, worldX) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.vw, this.vh);

    // Subtle parallax push from scrolling makes floating pollen feel truly 3D
    const deltaScroll = this._prevWorldX !== undefined ? worldX - this._prevWorldX : 0;
    this._prevWorldX = worldX;

    for (const p of this.particles) {
      const parallaxFactor = p.type === "pollen" ? 0.22 : 0.45;
      p.x += p.speedX * dtSec - deltaScroll * parallaxFactor + Math.sin(this.time * 0.9 + p.phase) * 8 * dtSec;
      p.y += p.speedY * dtSec;

      if (p.x < -20) p.x += this.vw + 40;
      if (p.x > this.vw + 20) p.x -= this.vw + 40;
      if (p.y < -24) p.y = this.vh + 16;
      if (p.y > this.vh + 24) p.y = -18;

      const twinkle = 0.72 + 0.28 * Math.sin(this.time * 2.1 + p.phase);

      if (p.type === "pollen") {
        const a = p.alpha * twinkle;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
        grad.addColorStop(0, `rgba(255, 248, 204, ${a})`);
        grad.addColorStop(0.5, `rgba(245, 212, 118, ${a * 0.5})`);
        grad.addColorStop(1, "rgba(245, 212, 118, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.rot += p.rotSpeed * dtSec;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha * (0.85 + 0.15 * twinkle);
        if (p.type === "petal") {
          // Soft pink 5-petal wildflower petal
          ctx.fillStyle = "#f7aeb4";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.95, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fde2e4";
          ctx.beginPath();
          ctx.ellipse(-p.r * 0.15, -p.r * 0.1, p.r * 0.4, p.r * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Sunlit drifting emerald-lime forest leaf
          ctx.fillStyle = "#8cb83e";
          ctx.beginPath();
          ctx.moveTo(-p.r * 1.1, 0);
          ctx.quadraticCurveTo(0, -p.r * 0.72, p.r * 1.1, 0);
          ctx.quadraticCurveTo(0, p.r * 0.72, -p.r * 1.1, 0);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}
