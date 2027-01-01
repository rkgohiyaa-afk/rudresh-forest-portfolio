/**
 * =====================================================================
 * PORTFOLIO CONTENT CONFIGURATION — Edit everything in this single file!
 * =====================================================================
 * Every field marked with `[EDIT ME]` is a clearly labeled placeholder
 * ready for you to replace with your real stories, links, and artwork.
 * Keep the structure intact and the signposts, cards, and profile frame
 * will update automatically.
 */

export const PROFILE = {
  name: "Rudresh Gohiya",
  age: 25,
  role: "UI/UX Designer & Self-Taught Artist",
  location: "[EDIT ME: City, Country — e.g., Bhopal, India]",
  tagline: "Crafting calm, human-centered digital experiences & storybook art.",
  photo: "./assets/profile/rudresh-profile.jpg",
  photoAlt: "Portrait of Rudresh Gohiya",
  availability: "[EDIT ME: Open for full-time roles & freelance collaborations]",
  email: "[EDIT ME: rudresh@example.com]",
  socialLinks: [
    { label: "LinkedIn", href: "[EDIT ME: https://linkedin.com/in/your-handle]" },
    { label: "Behance", href: "[EDIT ME: https://behance.net/your-handle]" },
    { label: "Dribbble", href: "[EDIT ME: https://dribbble.com/your-handle]" },
    { label: "Instagram", href: "[EDIT ME: https://instagram.com/your-art-handle]" },
  ],
};

/**
 * Scroll journey signposts placed along the forest path.
 * `progress` is a normalized scroll value between 0 (start) and 1 (food bowl).
 * `treeVariant` selects which ancient mossy tree sprite anchors the signpost.
 */
export const SIGNPOSTS = [
  {
    id: "about",
    label: "About Me",
    shortLabel: "About Me",
    badge: "01",
    progress: 0.2,
    treeVariant: "b",
    hint: "A quick hello beneath the mossy oak",
    section: {
      eyebrow: "Chapter I · Introduction",
      title: "About Me",
      lead: "Hi, I’m Rudresh Gohiya — a 25-year-old UI/UX designer and self-taught artist who loves turning complex ideas into calm, tactile interfaces.",
      paragraphs: [
        "[EDIT ME: Replace this paragraph with your personal story — what first pulled you toward design and drawing, and how your self-taught art practice shapes the way you think about light, rhythm, and usability.]",
        "[EDIT ME: Share a second short paragraph about the kinds of products, teams, and creative problems you enjoy working on most.]",
      ],
      skills: [
        "Product & UI/UX Design",
        "Design Systems",
        "Interactive Prototyping",
        "User Research & Flows",
        "Digital & Traditional Illustration",
        "Visual Storytelling",
      ],
      highlights: [
        { label: "Age", value: "25" },
        { label: "Craft", value: "UI/UX + Art" },
        { label: "Tools", value: "[EDIT ME: Figma, Framer, Procreate]" },
      ],
    },
  },
  {
    id: "case-studies",
    label: "My Case Studies",
    shortLabel: "Case Studies",
    badge: "02",
    progress: 0.42,
    treeVariant: "b",
    hint: "Selected product stories pinned on bark",
    section: {
      eyebrow: "Chapter II · Selected Work",
      title: "My Case Studies",
      lead: "[EDIT ME: A curated shelf of UI/UX problems I mapped, prototyped, tested, and shipped.]",
      projects: [
        {
          tag: "Mobile App · Health & Productivity",
          title: "Habitverse",
          year: "2026",
          summary:
            "A calm, friendly, gamified habit-tracking ecosystem for iOS & Android combining daily habits, friend streaks, community challenges, mood & energy tracking, personal journaling, and cloud sync.",
          role: "UI/UX Designer",
          metrics: "iOS & Android · 28-Section Vector PDF",
          cover: "./assets/case-studies/habitverse-cover.webp",
          pdf: "./assets/case-studies/habitverse-case-study.pdf",
          downloadName: "Habitverse-UX-Case-Study.pdf",
          prototype: "https://www.figma.com/proto/ig4Tm2m5W6nZPDnOzfbH4d/case-study-anti-gravity?p=f&viewport=176%2C-26%2C0.08&t=GmLi0AqBU7J8p9WO-1&scaling=min-zoom&content-scaling=fixed&node-id=6-51&page-id=0%3A1",
          link: "./assets/case-studies/habitverse-case-study.pdf",
          accent: "#2f5742",
        },
        {
          tag: "[EDIT ME: Web Platform · Design System]",
          title: "[EDIT ME: Case Study Title 02]",
          year: "[EDIT ME: 2025]",
          summary: "[EDIT ME: Describe how you simplified workflows, built scalable components, or elevated visual clarity.]",
          role: "[EDIT ME: UI/UX Designer]",
          metrics: "[EDIT ME: XX% faster handoff]",
          link: "[EDIT ME: https://your-case-study-link-2.com]",
          accent: "#7ca83b",
        },
        {
          tag: "[EDIT ME: Interactive Experience · Prototype]",
          title: "[EDIT ME: Case Study Title 03]",
          year: "[EDIT ME: 2025]",
          summary: "[EDIT ME: Share an experimental or passion UI/UX project highlighting motion, storytelling, or visual craft.]",
          role: "[EDIT ME: Designer & Illustrator]",
          metrics: "[EDIT ME: Featured / XX views]",
          link: "[EDIT ME: https://your-case-study-link-3.com]",
          accent: "#e87082",
        },
      ],
    },
  },
  {
    id: "journey",
    label: "My Journey",
    shortLabel: "Journey",
    badge: "03",
    progress: 0.63,
    treeVariant: "b",
    hint: "Footprints through design & self-taught art",
    section: {
      eyebrow: "Chapter III · Timeline",
      title: "My Journey",
      lead: "[EDIT ME: Every milestone along the trail — from sketchbook pages to shipping real digital products.]",
      milestones: [
        {
          year: "[EDIT ME: 2026]",
          title: "[EDIT ME: Current Role / Studio / Independent Practice]",
          org: "[EDIT ME: Company or Freelance]",
          description: "[EDIT ME: Summarize what you are designing today and what excites you next.]",
        },
        {
          year: "[EDIT ME: 2024 – 2025]",
          title: "[EDIT ME: Previous Role or Key Design Milestone]",
          org: "[EDIT ME: Team / Client / Product]",
          description: "[EDIT ME: Key projects shipped, teams collaborated with, and lessons learned.]",
        },
        {
          year: "[EDIT ME: 2022 – 2024]",
          title: "[EDIT ME: Learning UI/UX & Building Foundations]",
          org: "[EDIT ME: Self-Directed / Courses / Internships]",
          description: "[EDIT ME: How you transitioned into UI/UX design while practicing visual art daily.]",
        },
        {
          year: "[EDIT ME: Earlier]",
          title: "[EDIT ME: First Sketchbooks & Self-Taught Art]",
          org: "[EDIT ME: Independent Artist]",
          description: "[EDIT ME: The moment curiosity turned into a lifelong love for drawing, color, and composition.]",
        },
      ],
    },
  },
  {
    id: "art",
    label: "Art & Sketches",
    shortLabel: "Artwork",
    badge: "04",
    progress: 0.81,
    treeVariant: "b",
    hint: "A sunlit gallery of self-taught studies",
    section: {
      eyebrow: "Chapter IV · Sketchbook Corner",
      title: "Art & Sketches",
      lead: "[EDIT ME: Being a self-taught artist feeds my design eye — composition, mood, color harmony, and storytelling.]",
      artworks: [
        {
          title: "[EDIT ME: Artwork Title 01]",
          medium: "[EDIT ME: Digital Painting / Procreate]",
          note: "[EDIT ME: Replace with your art piece image path & short story.]",
          palette: ["#edf5d8", "#7ca83b", "#8d5528"],
        },
        {
          title: "[EDIT ME: Artwork Title 02]",
          medium: "[EDIT ME: Charcoal & Graphite Study]",
          note: "[EDIT ME: Add a favorite portrait, light study, or environment sketch.]",
          palette: ["#f3e2be", "#c97e38", "#432818"],
        },
        {
          title: "[EDIT ME: Artwork Title 03]",
          medium: "[EDIT ME: Watercolor / Gouache]",
          note: "[EDIT ME: Add a nature, character, or atmospheric study.]",
          palette: ["#c8e0c9", "#8db9b8", "#f4949c"],
        },
      ],
    },
  },
];

export const DESTINATION = {
  id: "contact",
  progress: 1.0,
  title: "Treat Time & Say Hello",
  subtitle: "You walked the whole forest trail — thanks for stopping by!",
  ctaNote: "[EDIT ME: Want to collaborate on a UI/UX project, commission artwork, or just chat about design & cats? Drop a note anytime.]",
};

export const UI_COPY = {
  heroTitle: "Rudresh Gohiya",
  heroSubtitle: "UI/UX Designer & Self-Taught Artist",
  heroHint: "Scroll to walk the forest path · Tap the cat anytime",
  catLabel: "Tap me to meow, purr, or groom",
  audioOffLabel: "Sound On",
  audioOnLabel: "Mute",
};
