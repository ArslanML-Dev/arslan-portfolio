<p align="center">
  <a href="https://arslan-portfolio-dusky.vercel.app">
    <img src="assets/og.jpg" alt="The portfolio's first screen: a dark leather jet cabin at night, rain on the windows, and the name Arslan Khan with its pencil construction lines left in" width="100%" />
  </a>
</p>

# Arslan Khan's portfolio

**Live: [arslan-portfolio-dusky.vercel.app](https://arslan-portfolio-dusky.vercel.app)** · [Resume](https://arslan-portfolio-dusky.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/arslan-khan-ab41b62ba/) · arslantechno05@gmail.com

One page: three live AI projects, contest results, skills and contact, told as a night flight that ends just before the rain.

## What to try

- **Night and day** are the dark and light versions. Each has its own cabin, sky and contrast.
- **The button at the top right** changes with the section: open the project you are reading about, see the contest profile, or copy the email.
- **Play the rain** turns on cabin noise and rain, made in the browser. It never starts by itself.
- **One small demo beside each project:**

| Project | Demo | What it shows |
|:--|:--|:--|
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | Ask the notebook | Answers come from the notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | A city under glass | What each PM2.5 band on the CPCB scale looks like |
| [Yatra AI](https://github.com/ArslanML-Dev/yatra-ai) | Six stops in Lucknow | Tries every order of your stops and keeps the shortest |

- **Left in on purpose:** the pencil lines around my name, and one raindrop that falls up.

The demos run in the page with sample data. The real projects are linked beside them.

## How it is built

HTML, CSS and JavaScript with no build step. Libraries are served from `vendor/`, so the strict Content-Security-Policy in `vercel.json` stays in place.

- **Sky:** Vanta (three.js) draws the clouds at low resolution. My own shader reads that picture and adds rain on glass, moon, stars and haze. If a device is slow, it drops the resolution, then falls back to a still picture.
- **Movement:** GSAP (ScrollTrigger, SplitText, DrawSVG) and Lenis.
- **Pictures:** the cabin, train, book, dome and leaves were modelled and rendered in three.js for this site.
- **Moon:** NASA's Lunar Reconnaissance Orbiter mosaic (public domain), via Wikimedia Commons.
- **Reduced motion or no JavaScript:** everything is still readable, and nothing moves.

```bash
python -m http.server 8000   # then open http://localhost:8000
```

| File | What is in it |
|:--|:--|
| `index.html` | All the copy |
| `style.css` | Night and day versions |
| `boot.js` | Picks night or day before the first paint |
| `app.js` | Menu, header button, night and day, the three project demos |
| `sky.js` | Clouds, rain shader, sound |
| `motion.js` | Scroll movement, pencil lines, light trails |
| `vendor/` | Third-party libraries and their licences |
