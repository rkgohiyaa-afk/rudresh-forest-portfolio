/**
 * Cat Character Controller
 * State machine driving the reference-matched fluffy white anime Persian cat:
 *   - WALK: forward (right) & backward (left), directly coupled to scroll position
 *   - SIT_IDLE: smooth transition when scroll pauses (zero visible snap!)
 *   - GROOM: relaxed paw-licking/face-washing idle cycle while standing still
 *   - INTERACTION (click/tap): cycles through MEOW -> PURR -> GROOM
 *   - DESTINATION (end of path): EAT -> pause & LOOK_BACK -> MEOW
 *
 * All sprite layers stay mounted in the DOM and crossfade smoothly via GPU
 * opacity + transform transitions, plus cute floating reaction particles.
 */

const SPRITES = {
  walk1: "./assets/cat/walk-1.webp",
  walk2: "./assets/cat/walk-2.webp",
  walk3: "./assets/cat/walk-3.webp",
  walk4: "./assets/cat/walk-4.webp",
  sitIdle: "./assets/cat/sit-idle.webp",
  groom: "./assets/cat/groom.webp",
  meow: "./assets/cat/meow.webp",
  purr: "./assets/cat/purr.webp",
  eat: "./assets/cat/eat.webp",
  lookback: "./assets/cat/lookback-meow.webp",
};

const WALK_KEYS = ["walk1", "walk2", "walk3", "walk4"];
const INTERACTION_CYCLE = ["meow", "purr", "groom"];

export class CatController {
  constructor(elements, audioController, options = {}) {
    this.wrapper = elements.catWrapper;
    this.actor = elements.catActor;
    this.spriteStage = elements.catSprites;
    this.shadow = elements.catShadow;
    this.bubble = elements.catBubble;
    this.particlesRoot = elements.catParticles;
    this.audio = audioController;

    this.destinationProgress = options.destinationProgress ?? 0.96;
    this.onDestinationReached = options.onDestinationReached ?? null;
    this.onInteraction = options.onInteraction ?? null;

    this.spriteEls = {};
    this.activeSpriteKey = "sitIdle";
    this._prevSpriteKey = null;
    this._fadeTimer = null;
    this.mode = "idle"; // 'walk' | 'idle' | 'groom_idle' | 'interact' | 'destination'
    this.facing = 1; // 1 right, -1 left
    this.visualFacing = 1;

    this.interactionIndex = -1;
    this.interactionTimer = 0;
    this.interactionState = null;

    this.idleTimer = 0;
    this.groomCyclePhase = 0;

    // Destination feast sequence state
    this.hasArrived = false;
    this.destPhase = "eat"; // 'eat' -> 'pause' -> 'lookback' -> 'rest'
    this.destTimer = 0;
    this.destMeowed = false;
    this.destNomShown = false;
    this.eatSlideX = 0;
    this.eatSlideY = 0;
    this.eatDipBlend = 0;
    this.eatDurationSec = 3.8;
    this.lastCrumbSpawn = 0;
    this.isEatingActive = false;

    this.time = 0;
    this.lastBubbleText = "";
    this.bubbleTimeout = null;
    this.lastParticleSpawn = 0;
    this.walkPhase = 0;

    this._onTap = this._onTap.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  init() {
    // Preload and synchronously decode every sprite so frame swaps never flash or flicker
    for (const [key, src] of Object.entries(SPRITES)) {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.draggable = false;
      img.decoding = "sync";
      img.loading = "eager";
      img.className = `cat-sprite ${key === this.activeSpriteKey ? "is-active" : ""}`;
      if (WALK_KEYS.includes(key)) {
        img.classList.add("is-walk-frame");
      }
      this.spriteStage.appendChild(img);
      this.spriteEls[key] = img;
      img.decode?.().catch(() => {});
    }

    // Interactive click / tap / keyboard support
    this.wrapper.addEventListener("click", this._onTap);
    this.wrapper.addEventListener("keydown", this._onKeyDown);
    return this;
  }

  destroy() {
    this.wrapper.removeEventListener("click", this._onTap);
    this.wrapper.removeEventListener("keydown", this._onKeyDown);
    if (this.bubbleTimeout) clearTimeout(this.bubbleTimeout);
    if (this._fadeTimer) clearTimeout(this._fadeTimer);
    this.audio?.stopEatingLoop();
  }

  _onKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._onTap(e);
    }
  }

  _onTap(e) {
    e.stopPropagation();
    // Unlock audio gracefully on user gesture if not yet unlocked
    if (this.audio && !this.audio.unlocked) {
      this.audio.unlockAndPlay();
    }

    this.interactionIndex = (this.interactionIndex + 1) % INTERACTION_CYCLE.length;
    const next = INTERACTION_CYCLE[this.interactionIndex];
    this.triggerInteraction(next);
  }

  triggerInteraction(kind) {
    this.mode = "interact";
    this.interactionState = kind;
    this.interactionTimer = kind === "purr" ? 2.4 : kind === "groom" ? 2.5 : 1.7;

    if (kind === "meow") {
      this._setSprite("meow");
      this._showBubble("Meow~ ♪", 1600);
      this._spawnBurst("note", 5);
      this.audio?.playMeow();
    } else if (kind === "purr") {
      this._setSprite("purr");
      this._showBubble("Purrr...", 2600);
      this._spawnBurst("heart", 6);
      this.audio?.playPurr(2.6);
    } else {
      this._setSprite("groom");
      this._showBubble("*lick lick*", 2000);
      this._spawnBurst("sparkle", 5);
      this.audio?.playChime(987.77); // gentle B5 collar bell
    }

    if (this.onInteraction) this.onInteraction(kind);
  }

  _setSprite(key) {
    if (this.activeSpriteKey === key) return;
    const next = this.spriteEls[key];
    if (!next) return;

    // Strict single-active-sprite swap: guarantees zero double-cat overlap or flicker
    for (const [k, el] of Object.entries(this.spriteEls)) {
      if (k === key) {
        el.classList.add("is-active");
      } else {
        el.classList.remove("is-active", "is-prev");
      }
    }
    this._prevSpriteKey = null;
    this.activeSpriteKey = key;
  }

  _showBubble(text, durationMs = 1500) {
    if (!this.bubble) return;
    this.bubble.textContent = text;
    this.bubble.classList.add("is-visible");
    if (this.bubbleTimeout) clearTimeout(this.bubbleTimeout);
    this.bubbleTimeout = setTimeout(() => {
      this.bubble.classList.remove("is-visible");
    }, durationMs);
  }

  _setEatingActive(active) {
    if (this.isEatingActive === active) return;
    this.isEatingActive = active;
    this.actor.classList.toggle("is-eating", active);
    if (active) {
      this.audio?.startEatingLoop();
    } else {
      this.audio?.stopEatingLoop();
    }
  }

  /**
   * Compute exact { dx, dy } pixel offsets so eat.webp's rotated head/muzzle sits
   * directly INSIDE the bowl opening (behind the front ceramic rim overlay).
   */
  _computeBowlMuzzleOffset() {
    const bowlEl = document.querySelector(".food-bowl-wrap");
    if (!bowlEl) {
      return window.innerWidth < 720 ? { dx: 82, dy: -6 } : { dx: 122, dy: 2 };
    }
    const catRect = this.wrapper.getBoundingClientRect();
    const bowlRect = bowlEl.getBoundingClientRect();
    // Compensate for clockwise forward head-dip rotation (~14.5deg around 50%, 94%).
    const rotShiftX = catRect.width * 0.05;
    const rotShiftY = catRect.height * 0.06;
    const catNoseX = catRect.left + catRect.width * 0.725;
    const catNoseY = catRect.top + catRect.height * 0.673;
    // Tuck muzzle squarely inside the bowl cavity (just behind the front ceramic lip)
    const bowlKibbleX = bowlRect.left + bowlRect.width * 0.50;
    const bowlKibbleY = bowlRect.top + bowlRect.height * 0.34;

    const dx = Math.max(24, Math.min(window.innerWidth < 720 ? 156 : 230, bowlKibbleX - catNoseX - rotShiftX));
    const dy = Math.max(-24, Math.min(26, bowlKibbleY - catNoseY - rotShiftY));
    return { dx, dy };
  }

  /** Spawn realistic micro kibble crumbs right at the mouth/bowl kibble mound (never on forehead!). */
  _spawnMouthCrumbs(count = 4) {
    const bowlEl = document.querySelector(".food-bowl-wrap");
    const targetRoot = bowlEl || this.particlesRoot;
    if (!targetRoot) return;
    const colors = ["#b8712c", "#d89752", "#8f5320", "#f0ba6d", "#c67d34"];
    for (let i = 0; i < count; i++) {
      const speck = document.createElement("span");
      const isSparkle = i === count - 1 && Math.random() < 0.32;
      speck.className = isSparkle ? "cat-fx cat-fx-crumb-sparkle" : "cat-fx cat-fx-mouth-crumb";

      // Anchored directly along the golden kibble mound right where the cat's muzzle meets the bowl
      const startX = bowlEl ? 30 + Math.random() * 34 : 76 + (Math.random() - 0.5) * 6;
      const startY = bowlEl ? 22 + Math.random() * 14 : 84 + Math.random() * 4;
      const arcX = (Math.random() - 0.35) * 34;
      const peakY = -(3 + Math.random() * 7);
      const dropY = 8 + Math.random() * 16;
      const size = 2.6 + Math.random() * 2.0;
      const delay = i * 48;

      speck.style.left = `${startX.toFixed(1)}%`;
      speck.style.top = `${startY.toFixed(1)}%`;
      speck.style.setProperty("--crumb-x", `${arcX.toFixed(1)}px`);
      speck.style.setProperty("--crumb-peak", `${peakY.toFixed(1)}px`);
      speck.style.setProperty("--crumb-drop", `${dropY.toFixed(1)}px`);
      speck.style.animationDelay = `${delay}ms`;

      if (isSparkle) {
        speck.textContent = "✦";
      } else {
        speck.style.width = `${size.toFixed(1)}px`;
        speck.style.height = `${(size * (0.76 + Math.random() * 0.36)).toFixed(1)}px`;
        speck.style.background = colors[Math.floor(Math.random() * colors.length)];
        speck.style.transform = `rotate(${Math.round(Math.random() * 180)}deg)`;
      }

      targetRoot.appendChild(speck);
      setTimeout(() => speck.remove(), 700 + delay);
    }
  }

  _spawnBurst(type, count = 4) {
    if (!this.particlesRoot) return;
    const glyphs = {
      note: ["♪", "♫", "♪"],
      heart: ["♥", "♡", "♥"],
      sparkle: ["✦", "✧", "⋆"],
      crumb: ["•", "✦", "˚"],
    };
    const list = glyphs[type] || glyphs.sparkle;
    for (let i = 0; i < count; i++) {
      const span = document.createElement("span");
      span.className = `cat-fx cat-fx-${type}`;
      span.textContent = list[i % list.length];
      const offsetX = -32 + Math.random() * 68;
      const driftX = (Math.random() - 0.5) * 44;
      const delay = i * 95;
      span.style.left = `${52 + offsetX * 0.65}%`;
      span.style.top = `${type === "crumb" ? 72 : 22 + Math.random() * 14}%`;
      span.style.setProperty("--drift-x", `${driftX}px`);
      span.style.animationDelay = `${delay}ms`;
      this.particlesRoot.appendChild(span);
      setTimeout(() => span.remove(), 1450 + delay);
    }
  }

  update(dtSec, scrollState) {
    this.time += dtSec;
    const { progress, isMoving, direction, speed } = scrollState;
    const atDestination = this.hasArrived
      ? progress >= this.destinationProgress - 0.055
      : progress >= this.destinationProgress - 0.015;

    // Gentle screen-space X adjustment: walks happily near 36% of viewport,
    // shifts gracefully closer to center-left beside the food bowl at the end!
    const vw = window.innerWidth;
    const isMobile = vw < 720;
    const baseScreenRatio = isMobile ? 0.34 : 0.36;
    const endLead = Math.max(0, Math.min(1, (progress - 0.85) / 0.14));
    const screenXRatio = baseScreenRatio + endLead * (isMobile ? 0.03 : 0.07);
    this.wrapper.style.left = `${(screenXRatio * 100).toFixed(2)}%`;

    // Determine high-level state (ignore tiny trailing damping ticks once parked at destination)
    const strongMove = isMoving && (speed > 0.06 || !atDestination);
    if (strongMove) {
      // Scrolling immediately takes smooth control back from idle/destination/interact
      this.facing = direction;
      this.idleTimer = 0;
      if (!atDestination) {
        this.hasArrived = false;
        this.destPhase = "eat";
        this.destTimer = 0;
        this.destMeowed = false;
        this.destNomShown = false;
        this._setEatingActive(false);
      }
      if (this.mode !== "interact" || speed > 0.14) {
        this.mode = "walk";
        this.interactionState = null;
        this._setEatingActive(false);
      }
    } else if (this.mode === "interact") {
      this._setEatingActive(false);
      this.interactionTimer -= dtSec;
      if (this.interactionState === "purr" && this.time - this.lastParticleSpawn > 0.55) {
        this._spawnBurst("heart", 1);
        this.lastParticleSpawn = this.time;
      }
      if (this.interactionTimer <= 0) {
        this.interactionState = null;
        this.mode = atDestination ? "destination" : "groom_idle";
        this.idleTimer = 1.6;
      }
    } else if (atDestination) {
      if (!this.hasArrived) {
        this.hasArrived = true;
        this.mode = "destination";
        this.destPhase = "eat";
        this.destTimer = 0;
        this.destMeowed = false;
        this.destNomShown = false;
        this.facing = 1;
        this._showBubble("Yum! Treats! ✨", 1450);
        if (this.onDestinationReached) this.onDestinationReached();
      } else {
        this.mode = "destination";
      }
    } else {
      // Smoothly sit down and gently transition into self-grooming idle
      this._setEatingActive(false);
      this.idleTimer += dtSec;
      this.mode = this.idleTimer > 1.35 ? "groom_idle" : "idle";
    }

    // Smooth visual facing interpolation (never flips harshly!)
    const targetFacing = this.mode === "destination" ? 1 : this.facing;
    const faceLerp = 1 - Math.pow(0.8, dtSec * 60);
    this.visualFacing += (targetFacing - this.visualFacing) * faceLerp;
    // Avoid zero-width pancake crush while preserving crisp orientation
    const scaleXSign = Math.abs(this.visualFacing) < 0.08 ? (targetFacing > 0 ? 0.08 : -0.08) : this.visualFacing;

    // Apply per-state pose & silky procedural secondary motion
    let tx = 0;
    let ty = 0;
    let rot = 0;
    let sx = scaleXSign;
    let sy = 1;
    let shadowScale = 1;
    let purrGlow = false;

    if (this.mode === "walk") {
      // Smooth calm stride cadence directly coupled to scroll progress (eliminates strobing/flicker)
      this.walkPhase = progress * 48;
      const frameIdx = ((Math.floor(this.walkPhase) % 4) + 4) % 4;
      this._setSprite(WALK_KEYS[frameIdx]);

      // Gentle buoyant gait bounce & tilt proportional to speed
      const gaitWave = Math.sin(this.walkPhase * Math.PI * 0.5);
      ty = -Math.abs(gaitWave) * (4.0 + speed * 3.5);
      rot = gaitWave * (0.9 + speed * 0.9) * targetFacing;
      sy = 1 + Math.abs(gaitWave) * 0.01;
      sx = scaleXSign * (1 - Math.abs(gaitWave) * 0.006);
      shadowScale = 1 - Math.abs(gaitWave) * 0.08;
    } else if (this.mode === "idle") {
      this._setSprite("sitIdle");
      const breath = Math.sin(this.time * 2.4);
      sy = 1 + breath * 0.016;
      sx = scaleXSign * (1 - breath * 0.01);
      ty = 2;
      shadowScale = 0.94;
    } else if (this.mode === "groom_idle") {
      // Calm natural rhythm: groom smoothly for ~3.4s, glance up softly for ~1.9s, repeat
      this.groomCyclePhase = (this.idleTimer - 1.35) % 5.4;
      if (this.groomCyclePhase < 3.4) {
        this._setSprite("groom");
        const lick = Math.sin(this.time * 5.2);
        rot = lick * 1.4 * targetFacing;
        ty = 2.5 + Math.abs(lick) * 1.6;
        sy = 1 + Math.sin(this.time * 2.6) * 0.014;
      } else {
        this._setSprite("sitIdle");
        const breath = Math.sin(this.time * 2.2);
        sy = 1 + breath * 0.015;
        ty = 2;
      }
      shadowScale = 0.94;
    } else if (this.mode === "interact") {
      if (this.interactionState === "meow") {
        this._setSprite("meow");
        const chirp = Math.sin(this.time * 10.5) * Math.exp(-Math.max(0, 1.7 - this.interactionTimer) * 2.1);
        sy = 1 + chirp * 0.045;
        ty = -Math.abs(chirp) * 5;
        rot = chirp * 2.2;
      } else if (this.interactionState === "purr") {
        this._setSprite("purr");
        purrGlow = true;
        // Cozy micro-purr rumble + warm breath
        const rumble = Math.sin(this.time * 34) * 0.65;
        const breath = Math.sin(this.time * 2.8);
        tx = rumble;
        ty = 2.2;
        sy = 1 + breath * 0.022;
        sx = scaleXSign * (1 + breath * 0.012);
      } else {
        this._setSprite("groom");
        const lick = Math.sin(this.time * 5.8);
        rot = lick * 1.6;
        ty = 2.5 + Math.abs(lick) * 1.8;
      }
      shadowScale = 0.95;
    } else if (this.mode === "destination") {
      this.destTimer += dtSec;
      this.facing = 1;
      const bowlTarget = this._computeBowlMuzzleOffset();
      const slideLerp = 1 - Math.pow(0.84, dtSec * 60);

      if (this.destTimer < this.eatDurationSec) {
        // Phase 1: Lower face directly INTO the ceramic food bowl & munch continuously!
        this.destPhase = "eat";
        this._setSprite("eat");
        this._setEatingActive(true);

        // Smoothly glide muzzle straight into the golden kibble crest (works on desktop & mobile!)
        this.eatSlideX += (bowlTarget.dx - this.eatSlideX) * slideLerp;
        this.eatSlideY += (bowlTarget.dy - this.eatSlideY) * slideLerp;
        this.eatDipBlend += (1 - this.eatDipBlend) * slideLerp;

        // Smooth, natural head-dip & crunch chew motion (no vibrating jitter)
        const chewWave = Math.sin(this.time * 7.2);
        const biteDip = Math.sin(this.time * 3.4);
        const dipOffset = this.eatDipBlend;

        tx = this.eatSlideX;
        ty = this.eatSlideY + dipOffset * (biteDip * 3.8 + Math.abs(chewWave) * 1.4);
        rot = dipOffset * (14.5 + biteDip * 2.2 + chewWave * 1.0);
        sy = 1 + chewWave * 0.014 * dipOffset;
        sx = scaleXSign * (1 - chewWave * 0.007 * dipOffset);

        // Switch speech bubble gently into active chewing text
        if (!this.destNomShown && this.destTimer > 1.35) {
          this.destNomShown = true;
          this._showBubble("*nom nom nom*", 2100);
        }

        // Continuous subtle golden-brown kibble crumbs popping around the cat's mouth
        if (this.time - this.lastCrumbSpawn > 0.19) {
          this._spawnMouthCrumbs(2 + (Math.random() < 0.45 ? 1 : 0));
          this.lastCrumbSpawn = this.time;
        }
      } else if (this.destTimer < this.eatDurationSec + 0.72) {
        // Phase 2: Lift head, step neatly back beside bowl & pause satisfied
        this.destPhase = "pause";
        this._setEatingActive(false);
        this._setSprite("sitIdle");
        this.eatSlideX += (14 - this.eatSlideX) * slideLerp;
        this.eatSlideY += (0 - this.eatSlideY) * slideLerp;
        this.eatDipBlend += (0 - this.eatDipBlend) * slideLerp;
        tx = this.eatSlideX;
        ty = 3 + this.eatSlideY;
        sy = 1 + Math.sin(this.time * 2.4) * 0.015;
      } else if (this.destTimer < this.eatDurationSec + 2.95) {
        // Phase 3: Looks back over shoulder & meows warmly!
        this.destPhase = "lookback";
        this._setEatingActive(false);
        this._setSprite("lookback");
        this.eatSlideX += (10 - this.eatSlideX) * slideLerp;
        this.eatSlideY += (0 - this.eatSlideY) * slideLerp;
        this.eatDipBlend = 0;
        tx = this.eatSlideX;
        ty = 2 + this.eatSlideY;
        const happyBob = Math.sin(this.time * 5.5) * 1.5;
        rot = happyBob * 0.8;
        if (!this.destMeowed) {
          this.destMeowed = true;
          this._showBubble("Meow~ Thank you! ♪", 2600);
          this._spawnBurst("note", 5);
          this._spawnBurst("heart", 3);
          this.audio?.playMeow();
        }
      } else {
        // Phase 4: Happy contented idle beside the bowl (cycles purr, groom, lookback)
        this.destPhase = "rest";
        this._setEatingActive(false);
        this.eatSlideX += (10 - this.eatSlideX) * slideLerp;
        this.eatSlideY += (0 - this.eatSlideY) * slideLerp;
        this.eatDipBlend = 0;
        tx = this.eatSlideX;
        const restCycle = (this.destTimer - (this.eatDurationSec + 2.95)) % 8.5;
        if (restCycle < 3.8) {
          this._setSprite("purr");
          purrGlow = true;
          ty = 2.5 + this.eatSlideY;
          const breath = Math.sin(this.time * 2.5);
          sy = 1 + breath * 0.02;
        } else if (restCycle < 6.4) {
          this._setSprite("groom");
          ty = 2.5 + this.eatSlideY;
        } else {
          this._setSprite("lookback");
          ty = 2 + this.eatSlideY;
        }
      }
      shadowScale = 1.02;
    }

    // Keep particle layer aligned directly with the cat's eating muzzle slide
    if (this.particlesRoot) {
      this.particlesRoot.style.transform = `translate3d(${tx.toFixed(1)}px, ${(ty * 0.85).toFixed(1)}px, 0)`;
    }

    // Reset slide smoothly when walking away from destination
    if (this.mode !== "destination" && (Math.abs(this.eatSlideX) > 0.2 || Math.abs(this.eatSlideY) > 0.2 || this.eatDipBlend > 0.01)) {
      this.eatSlideX *= 0.82;
      this.eatSlideY *= 0.82;
      this.eatDipBlend *= 0.82;
    }

    // Smoothly commit transform directly on GPU layer & keep shadow/bubble/particles synced
    this.actor.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    this.actor.classList.toggle("is-purring", purrGlow);
    if (this.shadow) {
      this.shadow.style.transform = `translateX(calc(-50% + ${tx.toFixed(1)}px)) scaleX(${shadowScale.toFixed(3)})`;
    }
    if (this.bubble) {
      this.bubble.style.left = `calc(62% + ${(tx * 0.72).toFixed(1)}px)`;
    }
  }
}
