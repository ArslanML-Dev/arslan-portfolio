<p align="center">
  <a href="https://arslan-portfolio-lac.vercel.app">
    <img src="assets/og.jpg" alt="The portfolio's first screen: a red train flies through the letters of Arslan Khan while someone on a Lucknow rooftop flies a kite" width="100%" />
  </a>
</p>

# Arslan Khan's portfolio

**Live: [arslan-portfolio-lac.vercel.app](https://arslan-portfolio-lac.vercel.app)** · [Resume](https://arslan-portfolio-lac.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/arslan-khan-ab41b62ba/) · arslantechno05@gmail.com

I daydream a lot, often about flying trains, so the site is one day of that. It starts in the morning sky, reaches 11 PM halfway down and ends at a station at sunrise.

## What to try

- **The train** flies through my name and loops around the sun. Between sections it follows your scroll. The track lays itself in front of the engine and disappears behind it.
- **Three gadgets**, one for the main idea of each project:

| Project | Gadget | What it shows |
|:--|:--|:--|
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | A classroom in a suitcase | Answers come from the teacher's notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | A glass for tomorrow's air | What each PM2.5 band on the CPCB scale looks like |
| [Yatra AI](https://github.com/ArslanML-Dev/yatra-ai) | A folding map of Lucknow | Tries every order of your stops and keeps the shortest |

- **Five hidden daydreams.** Tap things that look out of place. Something happens when you find all five.

The gadgets are small toys that run in the page. The real projects are linked beside them.

## How it is built

Plain HTML, CSS and JavaScript, with no framework, library or build step. All the artwork is inline SVG. The train is placed by sampling a curve into points and resting each carriage on two of them. Only scenes on screen are animated, and everything holds still if your device asks for reduced motion. `vercel.json` sets a strict Content-Security-Policy, so there are no inline styles or scripts.

Fonts are Kalnia and Anek Latin, plus Anek Devanagari and Noto Nastaliq Urdu for the station board.

```bash
python -m http.server 8000   # then open http://localhost:8000
```

| File | What is in it |
|:--|:--|
| `index.html` | All the copy and drawings |
| `style.css` | Colours, layout, small animations |
| `app.js` | The `Train` class, gadgets, contest board, hidden daydreams |
| `assets/` | Icon and link preview image |
