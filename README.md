<p align="center">
  <a href="https://arslan-portfolio-dusky.vercel.app">
    <img src="assets/og.jpg" alt="The portfolio's first screen: the name Arslan Khan in brushed metal, with a low sun breaking through haze behind it" width="100%" />
  </a>
</p>

# Arslan Khan's portfolio

**Live: [arslan-portfolio-dusky.vercel.app](https://arslan-portfolio-dusky.vercel.app)** · [Resume](https://arslan-portfolio-dusky.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/arslan-khan-ab41b62ba/) · arslantechno05@gmail.com

One page: three live AI projects, contest results, skills and contact, directed as one short film that you play by scrolling.

## What to try

- **Reload and wait six seconds.** The opening runs once, then the page is yours.
- **Scroll slowly.** Each chapter is filmed in its own way, and scrolling back plays it in reverse.
- **Play with sound** runs the opening again with its music. The score is original, in raag Yaman, and never starts by itself.
- **Day and Night** are the light and dark versions, lit separately.
- **The button at the top right** changes with the chapter: open the project you are reading about, see the contest profile, or copy the email.
- **One small demo beside each project:**

| Project | Demo | What it shows |
|:--|:--|:--|
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | Ask the notes | Answers come from the notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | Haze in the scene | What each PM2.5 band on the CPCB scale looks like |
| [Yatra AI](https://github.com/ArslanML-Dev/yatra-ai) | Six stops in Lucknow | Tries every order of your stops and keeps the shortest |


The demos run in the page with sample data. The real projects are linked beside them.

## How it is built

HTML, CSS and JavaScript with no build step. The film is drawn live in WebGL with three.js: no video, no stock pictures. three.js is served from `vendor/`, so the strict Content-Security-Policy in `vercel.json` stays in place.

- **One clock:** every block of the page has a `data-s` range, a stretch of the film. `film.js` turns the scroll position into a moment `s` and draws that moment, so any frame can be reached from any direction.
- **One cause, one effect:** a scene ends by starting the next. The light that lands switches the name on, the lesson screen breaks into the dust of the air-quality chapter, and the camera leaves that air through a cloud and comes out over a map.
- **The metal** is a small shader: each pixel works out which of three soft boxes it would reflect.
- **The lens** is one last pass over the picture: motion blur, focus, bloom, light rays and grain.
- **Score:** `assets/score/score.py` and `opening.py` synthesise every sound with NumPy. The browser loads the loops only when asked and mixes them by chapter with Web Audio.
- **Slow devices** get fewer pixels, not fewer frames. **Reduced motion** gets one still picture for each chapter. **No WebGL or no JavaScript** gets the same words on a plain page.

```bash
python -m http.server 8000   # then open http://localhost:8000
```

| File | What is in it |
|:--|:--|
| `index.html` | All the copy |
| `style.css` | Night and day versions |
| `boot.js` | Picks night or day before the first paint |
| `app.js` | Menu, header button, night and day, the three project demos |
| `film.js` | The film: scenes, camera, light, lens |
| `letters.js` | Outlines of the letters and digits that appear in metal (Archivo, SIL Open Font License) |
| `score.js` | Loads and mixes the score |
| `assets/shots/` | Real screens of the three projects |
| `vendor/` | three.js and its licence |
