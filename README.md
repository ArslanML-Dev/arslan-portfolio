<p align="center">
  <a href="https://arslan-portfolio-lac.vercel.app">
    <img src="assets/og.jpg" alt="The portfolio's first screen: a dark leather jet cabin at night, rain on the windows, and the name Arslan Khan with its pencil construction lines left in" width="100%" />
  </a>
</p>

# Arslan Khan's portfolio

**Live: [arslan-portfolio-lac.vercel.app](https://arslan-portfolio-lac.vercel.app)** · [Plain version](https://arslan-portfolio-lac.vercel.app/?awake) · [Resume](https://arslan-portfolio-lac.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/arslan-khan-ab41b62ba/) · arslantechno05@gmail.com

You are inside my head while I sleep. It is a private jet on a rainy night. Scroll and you lean through the window, meet my train of thought, and pass through three dreams that turned into real projects.

## What to try

- **Wake me up** (top right) shows the same facts as a plain, formal page. Its link, `/?awake`, can be shared on its own.
- **Night flight and day flight** are the dark and light versions. Each has its own cabin, sky and contrast.
- **Play the rain** turns on cabin noise and rain, made in the browser. It never starts by itself.
- **One small thing to touch in each dream:**

| Project | Dream | What it shows |
|:--|:--|:--|
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | A notebook that stood up and taught | Answers come from the notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | A city holding its breath under glass | What each PM2.5 band on the CPCB scale looks like |
| [Yatra AI](https://github.com/ArslanML-Dev/yatra-ai) | A map that got lost on purpose | Tries every order of your stops and keeps the shortest |

- **Two mistakes I left in:** the pencil lines around my name, and one raindrop that falls up.

These are small toys that run in the page. The real projects are linked beside them.

## How it is built

HTML, CSS and JavaScript with no build step. Libraries are served from `vendor/`, so the strict Content-Security-Policy in `vercel.json` stays in place.

- **Sky:** Vanta (three.js) draws the clouds at low resolution. My own shader reads that picture and adds rain on glass, moon, stars, haze and water. If a device is slow, it drops the resolution, then falls back to a still picture.
- **Movement:** GSAP (ScrollTrigger, SplitText, DrawSVG) and Lenis.
- **Pictures:** the cabin, train, book and dome were modelled and rendered in three.js for this site.
- **Moon:** NASA's Lunar Reconnaissance Orbiter mosaic (public domain), via Wikimedia Commons.
- **Reduced motion or no JavaScript:** everything is still readable, and nothing moves.

```bash
python -m http.server 8000   # then open http://localhost:8000
```

| File | What is in it |
|:--|:--|
| `index.html` | All the copy |
| `style.css` | Night, day and awake versions |
| `boot.js` | Picks the version before the first paint |
| `app.js` | Menu, version switches, the three project toys |
| `sky.js` | Clouds, rain shader, sound |
| `motion.js` | Scroll movement, pencil lines, the dragon |
| `vendor/` | Third-party libraries and their licences |
