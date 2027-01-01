/**
 * Signpost & Story Drawer Manager
 * - Places ancient mossy tree sprites with interactive wooden planks along the world track
 * - Highlights & reveals subtle prompts as the cat walks up to each signpost
 * - Renders the Destination Clearing with the waiting ceramic cat food bowl
 * - Opens crisp, accessible, storybook parchment modals/drawers for every section
 *   (About Me w/ Rudresh's framed real photo, Case Studies, Journey, Art & Sketches, Contact)
 */

export class SignpostManager {
  constructor(elements, data, sceneRenderer, audioController) {
    this.worldTrack = elements.worldTrack;
    this.navRoot = elements.trailNav;
    this.promptBar = elements.activePrompt;
    this.modalOverlay = elements.modalOverlay;
    this.modalCard = elements.modalCard;
    this.modalBody = elements.modalBody;
    this.modalClose = elements.modalClose;

    this.profile = data.profile;
    this.signposts = data.signposts;
    this.destination = data.destination;
    this.scene = sceneRenderer;
    this.audio = audioController;

    this.nodes = [];
    this.navButtons = new Map();
    this.destinationNode = null;
    this.activeId = null;
    this.openSectionId = null;
    this.lastOpenedByKey = null;

    this._onResize = this._onResize.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onOverlayClick = this._onOverlayClick.bind(this);
    this.closeModal = this.closeModal.bind(this);
  }

  init() {
    this._buildIntroTree();
    this._buildSignpostTrees();
    this._buildDestinationClearing();
    this._buildTrailNav();

    this.layout();
    window.addEventListener("resize", this._onResize, { passive: true });
    window.addEventListener("keydown", this._onKeyDown);
    this.modalOverlay?.addEventListener("click", this._onOverlayClick);
    this.modalClose?.addEventListener("click", this.closeModal);
    return this;
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("keydown", this._onKeyDown);
    this.modalOverlay?.removeEventListener("click", this._onOverlayClick);
    this.modalClose?.removeEventListener("click", this.closeModal);
  }

  _onResize() {
    this.layout();
  }

  _onKeyDown(e) {
    if (e.key === "Escape" && this.openSectionId) {
      this.closeModal();
    }
  }

  _onOverlayClick(e) {
    if (e.target === this.modalOverlay) {
      this.closeModal();
    }
  }

  /** Intro landmark tree echoing the exact composition of the reference painting. */
  _buildIntroTree() {
    const node = document.createElement("div");
    node.className = "world-tree world-tree-intro";
    node.innerHTML = `
      <div class="tree-graphic variant-a">
        <img src="./assets/backgrounds/signpost-tree-a.webp" alt="" draggable="false" />
        <div class="plank-label plank-a-top is-static" aria-hidden="true">
          <span class="plank-title plank-title-welcome">Welcome</span>
        </div>
        <div class="plank-label plank-a-bottom is-static" aria-hidden="true">
          <span class="plank-sub">Scroll &rarr;</span>
        </div>
        <div class="plank-label plank-a-hang is-static" aria-hidden="true">
          <span class="plank-hang-text">Rudresh</span>
        </div>
      </div>
    `;
    this.worldTrack.appendChild(node);
    this.introNode = node;
  }

  _buildSignpostTrees() {
    const nextTargets = {
      about: { progress: this.signposts.find((s) => s.id === "case-studies")?.progress ?? 0.42, label: "Next: My Case Studies" },
      "case-studies": { progress: this.signposts.find((s) => s.id === "journey")?.progress ?? 0.63, label: "Next: My Journey" },
      art: { progress: this.destination.progress, label: "Next: Treats and Contact" },
    };

    for (const sp of this.signposts) {
      const node = document.createElement("div");
      node.className = "world-tree world-signpost";
      node.dataset.id = sp.id;
      node.dataset.progress = String(sp.progress);

      const isA = sp.treeVariant === "a";
      const imgSrc = isA
        ? "./assets/backgrounds/signpost-tree-a.webp"
        : "./assets/backgrounds/signpost-tree-b.webp";

      const nextMeta = nextTargets[sp.id];

      const secondaryBoardHtml = isA
        ? `
            <div class="plank-label plank-a-hang is-static" aria-hidden="true">
              <span class="plank-hang-text">Open</span>
            </div>
          `
        : nextMeta
        ? `
            <button type="button" class="plank-label plank-b-hang is-clickable plank-arrow-btn" data-next-progress="${nextMeta.progress}" aria-label="${nextMeta.label}">
              <span class="plank-arrow" aria-hidden="true">&rarr;</span>
            </button>
          `
        : `
            <div class="plank-label plank-b-hang is-static" aria-hidden="true">
              <span class="plank-hang-text">Open</span>
            </div>
          `;

      node.innerHTML = `
        <div class="tree-graphic ${isA ? "variant-a" : "variant-b"}">
          <img src="${imgSrc}" alt="" draggable="false" />
          <div class="signpost-glow" aria-hidden="true"></div>
          ${
            isA
              ? `
            <button type="button" class="plank-label plank-a-top is-clickable" data-open="${sp.id}" aria-label="Open ${sp.label}">
              <span class="plank-eyebrow">${sp.badge}</span>
              <span class="plank-title">${sp.label}</span>
            </button>
          `
              : `
            <button type="button" class="plank-label plank-b-main is-clickable" data-open="${sp.id}" aria-label="Open ${sp.label}">
              <span class="plank-eyebrow">${sp.badge}</span>
              <span class="plank-title">${sp.label}</span>
            </button>
          `
          }
          ${secondaryBoardHtml}
        </div>
      `;

      node.querySelectorAll("[data-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio?.playChime(659.25); // warm E5 wooden chime
          this.openSection(sp.id);
        });
      });

      node.querySelectorAll("[data-next-progress]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.audio && !this.audio.unlocked) {
            this.audio.unlockAndPlay();
          }
          this.audio?.playChime(587.33);
          const target = Number(btn.dataset.nextProgress);
          if (Number.isFinite(target)) {
            this.scene.scrollToCallback?.(target);
          }
        });
      });

      this.worldTrack.appendChild(node);
      this.nodes.push({ data: sp, el: node });
    }
  }

  _buildDestinationClearing() {
    const dest = document.createElement("div");
    dest.className = "world-destination";
    dest.dataset.id = this.destination.id;
    dest.innerHTML = `
      <div class="destination-sunbeam" aria-hidden="true"></div>
      <div class="destination-tree-wrap">
        <img src="./assets/backgrounds/signpost-tree-b.webp" alt="" class="dest-tree-img" draggable="false" />
        <div class="plank-label plank-b-main is-static" aria-hidden="true">
          <span class="plank-title plank-title-end">
            <span>The End</span>
            <svg class="plank-paw-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <ellipse cx="12" cy="15.4" rx="4.7" ry="3.7" />
              <ellipse cx="6.2" cy="10.8" rx="1.95" ry="2.5" transform="rotate(-22 6.2 10.8)" />
              <ellipse cx="9.6" cy="7.1" rx="1.85" ry="2.45" transform="rotate(-8 9.6 7.1)" />
              <ellipse cx="14.4" cy="7.1" rx="1.85" ry="2.45" transform="rotate(8 14.4 7.1)" />
              <ellipse cx="17.8" cy="10.8" rx="1.95" ry="2.5" transform="rotate(22 17.8 10.8)" />
            </svg>
          </span>
        </div>
        <button type="button" class="plank-label plank-b-hang is-clickable" data-open="${this.destination.id}" aria-label="Open Contact and Hello">
          <span class="plank-hang-text">Contact</span>
        </button>
      </div>
      <div class="food-bowl-wrap" aria-label="A warm ceramic bowl of cat food waiting at the end of the path">
        <div class="bowl-aura" aria-hidden="true"></div>
        <img src="./assets/backgrounds/food-bowl.webp" alt="Cat food bowl waiting at the end of the forest path" draggable="false" />
      </div>
    `;

    dest.querySelectorAll("[data-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playChime(783.99);
        this.openSection(this.destination.id);
      });
    });

    this.worldTrack.appendChild(dest);
    this.destinationNode = dest;
  }

  _buildTrailNav() {
    if (!this.navRoot) return;
    this.navRoot.innerHTML = "";

    const items = [
      { id: "start", label: "Start", mobileLabel: "Start", progress: 0 },
      ...this.signposts.map((s) => ({
        id: s.id,
        label: s.shortLabel,
        mobileLabel:
          s.id === "case-studies"
            ? "Work"
            : s.id === "about"
            ? "About"
            : s.id === "art"
            ? "Art"
            : s.shortLabel,
        progress: s.progress,
      })),
      { id: this.destination.id, label: "Treats", mobileLabel: "Treats", progress: this.destination.progress },
    ];

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "trail-stop";
      btn.dataset.id = item.id;
      btn.innerHTML = `<span class="trail-dot"></span><span class="trail-label label-desktop">${item.label}</span><span class="trail-label label-mobile">${item.mobileLabel}</span>`;
      btn.addEventListener("click", () => {
        if (this.audio && !this.audio.unlocked) {
          this.audio.unlockAndPlay();
        }
        this.audio?.playChime(587.33);
        this.scene.scrollToCallback?.(item.progress);
      });
      this.navRoot.appendChild(btn);
      this.navButtons.set(item.id, btn);
    }
  }

  layout() {
    const isMobile = window.innerWidth < 720;
    // Intro oak frames the opening hero view cleanly without clipping its left planks
    if (this.introNode) {
      const introX = isMobile ? this.scene.vw * 0.54 : this.scene.vw * 0.21;
      this.introNode.style.left = `${introX}px`;
    }

    // Place each signpost tree aligned directly with the cat's progress position
    for (const n of this.nodes) {
      const catScreenOffset = isMobile ? this.scene.vw * 0.34 : this.scene.vw * 0.33;
      const worldX = this.scene.getWorldX(n.data.progress) + catScreenOffset + (isMobile ? this.scene.vw * 0.12 : this.scene.vw * 0.19);
      n.el.style.left = `${worldX}px`;
    }

    // Place the destination clearing & food bowl cleanly beside the cat's nose even at progress=1.0
    if (this.destinationNode) {
      const catScreenEnd = isMobile ? this.scene.vw * 0.35 : this.scene.vw * 0.41;
      const bowlWorldX =
        this.scene.getWorldX(1.0) +
        catScreenEnd +
        (isMobile ? 116 : 196);
      this.destinationNode.style.left = `${bowlWorldX}px`;
    }
  }

  update(progress) {
    let closest = null;
    let closestDist = Infinity;

    for (const n of this.nodes) {
      const dist = Math.abs(progress - n.data.progress);
      const isNear = dist < 0.075;
      n.el.classList.toggle("is-active", isNear);
      if (dist < closestDist && dist < 0.078) {
        closestDist = dist;
        closest = n.data;
      }
    }

    const nearDest = progress >= this.destination.progress - 0.055;
    this.destinationNode?.classList.toggle("is-active", nearDest);

    const newActiveId = nearDest
      ? this.destination.id
      : closest
      ? closest.id
      : progress < 0.08
      ? "start"
      : null;

    if (newActiveId !== this.activeId) {
      this.activeId = newActiveId;
      for (const [id, btn] of this.navButtons.entries()) {
        btn.classList.toggle("is-active", id === newActiveId);
      }
      this._updatePromptBar(closest, nearDest);
    }
  }

  _updatePromptBar(signpost, nearDest) {
    if (!this.promptBar) return;
    if (nearDest) {
      this.promptBar.innerHTML = `
        <span class="prompt-kicker">Trail End</span>
        <span class="prompt-text">Treat Time &amp; Contact</span>
        <button type="button" class="prompt-cta" data-prompt-open="${this.destination.id}">Say Hello &rarr;</button>
      `;
      this.promptBar.classList.add("is-visible");
    } else if (signpost) {
      this.promptBar.innerHTML = `
        <span class="prompt-kicker">Sign ${signpost.badge}</span>
        <span class="prompt-text">${signpost.label}</span>
        <button type="button" class="prompt-cta" data-prompt-open="${signpost.id}">Open &rarr;</button>
      `;
      this.promptBar.classList.add("is-visible");
    } else {
      this.promptBar.classList.remove("is-visible");
      return;
    }

    const cta = this.promptBar.querySelector("[data-prompt-open]");
    if (cta) {
      cta.addEventListener("click", () => {
        this.audio?.playChime(698.46);
        this.openSection(cta.dataset.promptOpen);
      });
    }
  }

  openSection(id) {
    const sp = this.signposts.find((s) => s.id === id);
    if (!sp && id !== this.destination.id) return;

    this.openSectionId = id;
    this.lastOpenedByKey = document.activeElement;
    this.modalBody.innerHTML =
      id === this.destination.id ? this._renderContact() : this._renderSection(sp);

    this.modalOverlay.classList.add("is-open");
    this.modalOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    setTimeout(() => this.modalClose?.focus(), 60);
  }

  closeModal() {
    this.openSectionId = null;
    this.modalOverlay.classList.remove("is-open");
    this.modalOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (this.lastOpenedByKey && typeof this.lastOpenedByKey.focus === "function") {
      this.lastOpenedByKey.focus();
    }
  }

  _renderSection(sp) {
    const sec = sp.section;

    if (sp.id === "about") {
      return `
        <div class="story-header">
          <span class="story-eyebrow">${sec.eyebrow}</span>
          <h2 class="story-title">${sec.title}</h2>
        </div>
        <div class="about-grid">
          <div class="portrait-frame-wrap">
            <div class="portrait-wood-frame">
              <img src="${this.profile.photo}" alt="${this.profile.photoAlt}" />
              <span class="portrait-pin pin-tl" aria-hidden="true"></span>
              <span class="portrait-pin pin-tr" aria-hidden="true"></span>
            </div>
            <div class="portrait-caption">
              <strong>${this.profile.name}</strong>
              <span>${this.profile.role}</span>
            </div>
          </div>
          <div class="about-copy">
            <p class="story-lead">${sec.lead}</p>
            ${sec.paragraphs.map((p) => `<p class="story-p">${p}</p>`).join("")}
            <div class="highlight-strip">
              ${sec.highlights
                .map(
                  (h) => `
                <div class="highlight-chip">
                  <span class="hl-label">${h.label}</span>
                  <strong class="hl-val">${h.value}</strong>
                </div>
              `
                )
                .join("")}
            </div>
            <div class="skill-tags">
              ${sec.skills.map((s) => `<span class="skill-tag">${s}</span>`).join("")}
            </div>
          </div>
        </div>
      `;
    }

    if (sp.id === "case-studies") {
      return `
        <div class="story-header">
          <span class="story-eyebrow">${sec.eyebrow}</span>
          <h2 class="story-title">${sec.title}</h2>
          <p class="story-lead">${sec.lead}</p>
        </div>
        <div class="case-grid">
          ${sec.projects
            .map((p) => {
              const hasPdf = Boolean(p.pdf);
              const hasPrototype = Boolean(p.prototype && p.prototype.startsWith("http"));
              const isExternal = p.link.startsWith("http");
              const coverHtml = p.cover
                ? `
              <a class="case-cover-link" href="${p.pdf || p.link}" target="_blank" rel="noreferrer" aria-label="Open ${p.title} PDF case study">
                <img class="case-cover" src="${p.cover}" alt="${p.title} case study preview" loading="lazy" />
              </a>`
                : "";
              const prototypeHtml = hasPrototype
                ? `<a class="case-prototype" href="${p.prototype}" target="_blank" rel="noreferrer">View Prototype &nearr;</a>`
                : "";
              const actionsHtml =
                hasPdf || hasPrototype
                  ? `
              <div class="case-actions">
                ${hasPdf ? `<a class="case-link case-link-primary" href="${p.pdf}" target="_blank" rel="noreferrer">View PDF &rarr;</a>` : ""}
                ${hasPdf ? `<a class="case-download" href="${p.pdf}" download="${p.downloadName || "case-study.pdf"}">Download PDF</a>` : ""}
                ${prototypeHtml}
              </div>`
                  : `
              <a class="case-link" href="${isExternal ? p.link : "#"}" ${
                isExternal ? 'target="_blank" rel="noreferrer"' : ""
              }>View Case Study &rarr;</a>`;
              return `
            <article class="case-card${hasPdf ? " is-featured" : ""}" style="--card-accent: ${p.accent}">
              ${coverHtml}
              <div class="case-body">
                <div class="case-top">
                  <span class="case-tag">${p.tag}</span>
                  <span class="case-year">${p.year}</span>
                </div>
                <h3 class="case-title">${p.title}</h3>
                <p class="case-summary">${p.summary}</p>
                <div class="case-meta">
                  <span><strong>Role:</strong> ${p.role}</span>
                  <span><strong>Details:</strong> ${p.metrics}</span>
                </div>
                ${actionsHtml}
              </div>
            </article>`;
            })
            .join("")}
        </div>
      `;
    }

    if (sp.id === "journey") {
      return `
        <div class="story-header">
          <span class="story-eyebrow">${sec.eyebrow}</span>
          <h2 class="story-title">${sec.title}</h2>
          <p class="story-lead">${sec.lead}</p>
        </div>
        <ol class="journey-timeline">
          ${sec.milestones
            .map(
              (m) => `
            <li class="timeline-item">
              <span class="timeline-dot" aria-hidden="true"></span>
              <span class="timeline-year">${m.year}</span>
              <h3 class="timeline-title">${m.title}</h3>
              <span class="timeline-org">${m.org}</span>
              <p class="timeline-desc">${m.description}</p>
            </li>
          `
            )
            .join("")}
        </ol>
      `;
    }

    if (sp.id === "art") {
      return `
        <div class="story-header">
          <span class="story-eyebrow">${sec.eyebrow}</span>
          <h2 class="story-title">${sec.title}</h2>
          <p class="story-lead">${sec.lead}</p>
        </div>
        <div class="art-grid">
          ${sec.artworks
            .map(
              (a) => `
            <figure class="art-card">
              <div class="art-canvas-placeholder" style="background: linear-gradient(135deg, ${a.palette[0]} 0%, ${a.palette[1]} 55%, ${a.palette[2]} 100%);">
                <span class="art-placeholder-badge">Artwork Slot</span>
              </div>
              <figcaption class="art-caption">
                <strong>${a.title}</strong>
                <span>${a.medium}</span>
                <p>${a.note}</p>
              </figcaption>
            </figure>
          `
            )
            .join("")}
        </div>
      `;
    }

    return "";
  }

  _renderContact() {
    const emailHref = this.profile.email.includes("EDIT ME")
      ? "#"
      : `mailto:${this.profile.email}`;

    return `
      <div class="story-header">
        <span class="story-eyebrow">Destination · Clearing</span>
        <h2 class="story-title">${this.destination.title}</h2>
        <p class="story-lead">${this.destination.subtitle}</p>
      </div>
      <div class="contact-card">
        <div class="contact-profile">
          <img src="${this.profile.photo}" alt="${this.profile.photoAlt}" />
          <div>
            <strong>${this.profile.name}</strong>
            <span>${this.profile.role}</span>
            <small>${this.profile.availability}</small>
          </div>
        </div>
        <p class="story-p">${this.destination.ctaNote}</p>
        <div class="contact-actions">
          <a class="btn-wood-primary" href="${emailHref}">${this.profile.email}</a>
          <span class="contact-loc">${this.profile.location}</span>
        </div>
        <div class="social-row">
          ${this.profile.socialLinks
            .map(
              (s) => `
            <a class="social-pill" href="${s.href.startsWith("http") ? s.href : "#"}" ${
                s.href.startsWith("http") ? 'target="_blank" rel="noreferrer"' : ""
              }>${s.label} &nearr;</a>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }
}
