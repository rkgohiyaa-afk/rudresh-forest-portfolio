/**
 * Application Entrypoint
 * Connects ScrollEngine, SceneRenderer, CatController, SignpostManager, and AudioController.
 */

import { PROFILE, SIGNPOSTS, DESTINATION, UI_COPY } from "./config/content.js?v=10";
import { ScrollEngine } from "./core/scrollEngine.js?v=10";
import { AudioController } from "./core/audioController.js?v=10";
import { SceneRenderer } from "./core/sceneRenderer.js?v=10";
import { CatController } from "./core/catController.js?v=10";
import { SignpostManager } from "./core/signpostManager.js?v=10";

function bootstrap() {
  const els = {
    backdropLayer: document.getElementById("forestBackdrop"),
    sunbeams: document.getElementById("sunbeamsLayer"),
    pathLayer: document.getElementById("forestPath"),
    worldTrack: document.getElementById("worldTrack"),
    foregroundTrack: document.getElementById("foregroundTrack"),
    particlesCanvas: document.getElementById("particlesCanvas"),

    catWrapper: document.getElementById("catWrapper"),
    catActor: document.getElementById("catActor"),
    catSprites: document.getElementById("catSprites"),
    catShadow: document.getElementById("catShadow"),
    catBubble: document.getElementById("catBubble"),
    catParticles: document.getElementById("catParticles"),

    heroIntro: document.getElementById("heroIntro"),
    heroStartBtn: document.getElementById("heroStartBtn"),
    identityChip: document.getElementById("identityChip"),
    audioToggle: document.getElementById("audioToggle"),
    audioLabel: document.getElementById("audioLabel"),
    audioIcon: document.getElementById("audioIcon"),
    trailNav: document.getElementById("trailNav"),
    trailProgressFill: document.getElementById("trailProgressFill"),
    activePrompt: document.getElementById("activePrompt"),

    modalOverlay: document.getElementById("modalOverlay"),
    modalCard: document.getElementById("modalCard"),
    modalBody: document.getElementById("modalBody"),
    modalClose: document.getElementById("modalClose"),
  };

  // Populate identity HUD from content config
  const avatar = document.getElementById("identityAvatar");
  if (avatar) {
    avatar.src = PROFILE.photo;
    avatar.alt = PROFILE.photoAlt;
  }
  const idName = document.getElementById("identityName");
  const idRole = document.getElementById("identityRole");
  if (idName) idName.textContent = PROFILE.name;
  if (idRole) idRole.textContent = `${PROFILE.age} · ${PROFILE.role}`;

  // Instantiate core modules
  const scrollEngine = new ScrollEngine({ damping: 0.085, idleDelayMs: 185 }).init();
  const audio = new AudioController("./assets/audio/forest-lullaby.m4a");
  const scene = new SceneRenderer(els, { worldSpanMultiplier: 5.5 }).init();
  scene.scrollToCallback = (progress) => scrollEngine.scrollToProgress(progress);

  const signposts = new SignpostManager(
    els,
    { profile: PROFILE, signposts: SIGNPOSTS, destination: DESTINATION },
    scene,
    audio
  ).init();

  const cat = new CatController(els, audio, {
    destinationProgress: DESTINATION.progress,
    onDestinationReached: () => {
      audio.playChime(783.99);
    },
  }).init();

  // Audio toggle UI sync (starts strictly after user gesture!)
  const syncAudioUI = ({ muted }) => {
    if (!els.audioToggle) return;
    els.audioToggle.classList.toggle("is-playing", !muted);
    els.audioToggle.setAttribute("aria-pressed", String(!muted));
    if (els.audioLabel) {
      els.audioLabel.textContent = muted ? UI_COPY.audioOffLabel : UI_COPY.audioOnLabel;
    }
    if (els.audioIcon) {
      els.audioIcon.textContent = muted ? "🔇" : "🎵";
    }
  };

  audio.onChange(syncAudioUI);
  syncAudioUI({ muted: true });

  els.audioToggle?.addEventListener("click", () => {
    audio.toggleMute();
  });

  // Unlock background music gracefully on first intentional click/keydown inside the scene
  // (never before user gesture; respects browser autoplay policy!)
  const onFirstGesture = () => {
    if (!audio.unlocked && !audio.userExplicitlyMuted) {
      audio.unlockAndPlay();
    }
  };
  els.heroStartBtn?.addEventListener("click", () => {
    onFirstGesture();
    scrollEngine.scrollToProgress(SIGNPOSTS[0].progress);
  });

  els.identityChip?.addEventListener("click", () => {
    audio.playChime(659.25);
    signposts.openSection("about");
  });

  // Subtle helper: keep hero intro clean once strolling starts
  const updateHeroVisibility = (progress) => {
    if (!els.heroIntro) return;
    els.heroIntro.classList.toggle("is-hidden", progress > 0.065);
  };

  // Expose minimal debug hook on window only for clean testing/inspection
  window.__FOREST_PORTFOLIO__ = {
    scrollToProgress: (p, instant = false) => scrollEngine.scrollToProgress(p, instant),
    openSection: (id) => signposts.openSection(id),
    closeModal: () => signposts.closeModal(),
    getState: () => ({
      progress: scrollEngine.currentProgress,
      target: scrollEngine.targetProgress,
      catMode: cat.mode,
      catSprite: cat.activeSpriteKey,
      destPhase: cat.destPhase,
      isEating: cat.isEatingActive,
      activeSignpost: signposts.activeId,
      audioMuted: audio.muted,
      audioEating: audio.isEating,
    }),
  };

  const foodBowlFront = document.getElementById("foodBowlFront");
  const syncBowlFrontOverlay = () => {
    if (!foodBowlFront) return;
    // Show the front ceramic lip overlay strictly while the cat's head is dipped in the bowl
    // so the mouth disappears naturally inside the kibble mound!
    const bowlImg = document.querySelector(".food-bowl-wrap img");
    if (!bowlImg || !cat.isEatingActive) {
      foodBowlFront.classList.remove("is-visible");
      return;
    }
    const r = bowlImg.getBoundingClientRect();
    foodBowlFront.style.left = `${r.left.toFixed(1)}px`;
    foodBowlFront.style.top = `${r.top.toFixed(1)}px`;
    foodBowlFront.style.width = `${r.width.toFixed(1)}px`;
    foodBowlFront.style.height = `${r.height.toFixed(1)}px`;
    foodBowlFront.classList.add("is-visible");
  };

  // Main silky 60fps animation loop
  let lastTime = performance.now();
  function frame(now) {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const scrollState = scrollEngine.update(dtSec, now);
    scene.update(dtSec, scrollState.progress);
    cat.update(dtSec, scrollState);
    signposts.update(scrollState.progress);
    syncBowlFrontOverlay();
    updateHeroVisibility(scrollState.progress);

    if (els.trailProgressFill) {
      els.trailProgressFill.style.width = `${(scrollState.progress * 100).toFixed(2)}%`;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
