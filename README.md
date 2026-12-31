# Rudresh Gohiya - Portfolio Website

Live website: https://rudresh-forest-portfolio.vercel.app

My name is Rudresh Gohiya. I am a 25-year-old UI/UX Designer and self-taught artist. This is my personal portfolio website. It is built as a calm forest walk where a cat moves along a path as you scroll through the page.

## What this website does

- **Scroll to walk**: Scrolling down moves the cat forward along the forest path. Scrolling up moves the cat back.
- **Idle behavior**: When you stop scrolling, the cat sits down and grooms itself smoothly.
- **Click or tap the cat**: Tapping the cat cycles through meowing, purring, and grooming animations.
- **Wooden signposts**: Along the path, there are clickable tree signposts for **About Me**, **My Case Studies**, **My Journey**, **Art & Sketches**, and **Say Hello / Contact**.
- **End of the path**: At the end of the trail, a bowl of cat food waits. When the cat reaches it, it lowers its head into the bowl to eat with crumb effects and chewing sound, then pauses, looks back, and meows.
- **Background music**: A calm forest music loop starts only after a user click or tap, with a mute toggle button at the top right.
- **Works on desktop and mobile**: Responsive layout with mouse, touch, and keyboard support.

## Built with

- HTML5
- CSS3
- JavaScript (ES Modules, Canvas 2D, Web Audio API)
- Deployed on Vercel

No build tools or frameworks are required, so the site loads fast and is easy to read and update.

## Project folders

```text
rudresh-forest-portfolio/
  index.html          Main page structure
  vercel.json         Vercel hosting settings
  package.json        Optional local server script
  assets/
    backgrounds/      Forest backdrop, path, trees, foliage, and food bowl images
    case-studies/     Case study PDF files and preview images
    cat/              Cat walk, idle, groom, meow, purr, and eat images
    profile/          Profile photo
    audio/            Background music loop
  src/
    main.js           Connects all modules together
    config/
      content.js      All portfolio text and links (marked [EDIT ME])
    core/
      scrollEngine.js     Smooth scroll tracking
      sceneRenderer.js    Parallax layers and floating particles
      catController.js    Cat animation states and interactions
      signpostManager.js  Tree signposts, navigation, and pop-up panels
      audioController.js  Music loop and sound effects
    styles/
      tokens.css      Colors, fonts, and spacing
      main.css        Scene layout and animations
      panels.css      Navigation bar, profile frame, and content panels
```

## How to edit content

Open `src/config/content.js`. All placeholder fields are marked with `[EDIT ME]` so you can easily replace them with your own story, case studies, links, and artwork details.

## How to run on your computer

Use any simple local web server from the project folder:

```bash
python3 -m http.server 3000
```

Then open `http://localhost:3000` in your browser.

## Hosting on Vercel

This repository includes `vercel.json` and is ready to deploy on Vercel with no extra setup.
