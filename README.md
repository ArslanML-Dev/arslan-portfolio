<p align="center">
  <a href="https://arslan-portfolio-dusky.vercel.app">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/assets/opening-night.jpg">
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/opening-day.jpg">
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/opening-night.webp">
      <img src="docs/assets/opening-day.webp" width="100%" alt="The opening of the site: a column of light lands, the camera is thrown back, and the name Arslan Khan stands in metal against the sky">
    </picture>
  </a>
</p>

<p align="center">
  <b><a href="https://arslan-portfolio-dusky.vercel.app">Watch it live</a></b> &nbsp;·&nbsp;
  <a href="https://arslan-portfolio-dusky.vercel.app/resume.pdf">Resume</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/arslan-khan-ab41b62ba/">LinkedIn</a> &nbsp;·&nbsp;
  <a href="docs/README.md">How it is made</a>
</p>

My portfolio is one page, directed as a short film that you play by scrolling. Three live AI projects, contest results, skills and contact each get a chapter with its own light and camera. Every frame is drawn live in the browser, with no video and no stock pictures. On GitHub's dark theme you see its night version above, and on the light theme its day.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/reel.jpg">
    <img src="docs/assets/reel.webp" width="100%" alt="The film from the name to the contests: through the letter A to the MindStage lesson screen, which breaks into the grey air of Bio Mantra, up through cloud and down over the green map of Yatranama, then metal numbers on red">
  </picture>
</p>

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/try-this-dark.svg">
    <img src="docs/assets/headings/try-this-light.svg" width="460" alt="Try this">
  </picture>
</h3>

- **Scroll back up.** The film plays in reverse, because every frame is worked out from where you are on the page.
- **Click once** and the score starts. Browsers keep a page silent until then. It is original, in raag Yaman, and written in Python.
- **Switch Day and Night.** They are lit separately.
- **Stay for the credits.** The skills roll by themselves inside an eclipse, and stop when you touch them.
- **Use the demo beside each project.** They run in the page with sample data:

| Project | Demo | What it shows |
|:--|:--|:--|
| [Yatranama](https://github.com/ArslanML-Dev/yatra-ai) (formerly Yatra AI) | Six stops in Lucknow | Tries every order of your stops and keeps the shortest |
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | Ask the notes | Answers come from the notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | Haze in the scene | What each PM2.5 band on the CPCB scale looks like |

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/one-clock-dark.svg">
    <img src="docs/assets/headings/one-clock-light.svg" width="460" alt="One clock">
  </picture>
</h3>

Each block of the page owns a stretch of the film. The scroll position becomes a moment `s`, and `film.js` draws that moment, so there is no animation state that can break halfway.

```mermaid
flowchart LR
    A["Scroll"] --> B["Moment s"] --> C["film.js<br/>scene, camera, light"] --> D["Lens pass<br/>blur, bloom, grain"] --> E["Screen"]
    B --> F["score.js<br/>music for the chapter"]
```

Slow devices get fewer pixels and keep the frame rate. With reduced motion you get one still picture for each chapter. Without WebGL or JavaScript, the same words sit on a plain page. [How the film works](docs/film.md) and [how the score works](docs/score.md) go further.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/files-dark.svg">
    <img src="docs/assets/headings/files-light.svg" width="460" alt="Files">
  </picture>
</h3>

Plain HTML, CSS and JavaScript with three.js. No framework and no build step.

```bash
python -m http.server 8000   # then open http://localhost:8000
```

| File | What is in it |
|:--|:--|
| `index.html`, `style.css` | All the words, and the night and day versions |
| `boot.js`, `app.js` | Night or day before the first paint; menu, demos and credits |
| `film.js`, `letters.js` | The film, and the outlines of its metal letters |
| `score.js`, `assets/score/` | Mixes the score; the Python that writes it |
| `assets/shots/` | Real screens of the three projects |
| `vendor/` | three.js and its licence |
| `docs/` | [Notes on the film, the score and changing the site](docs/README.md) |

---

<p align="center">
  Designed and built by <a href="https://github.com/ArslanML-Dev">Arslan Khan</a>, with help from AI tools<br>
  <a href="mailto:arslantechno05@gmail.com">arslantechno05@gmail.com</a> &nbsp;·&nbsp; Letters on the site outlined from Archivo (SIL Open Font License)
</p>
