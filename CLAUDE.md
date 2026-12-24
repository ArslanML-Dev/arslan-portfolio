# Arslan Khan portfolio: notes for Claude Code

Static personal portfolio site. Live at https://arslan-portfolio-dusky.vercel.app (Vercel, deploys from `main`).

## Stack
Plain HTML, CSS and vanilla JavaScript, plus self-hosted three.js (r134) in `vendor/`. No framework, no build step, no package.json.

## Key files
- `index.html`: all copy. One page; old `?awake` links land on it.
- `style.css`: all styling. `html.night` or `html.day` (dark or light).
- `boot.js`: sets those classes before first paint. `app.js`: menu, header button (changes with the section), project demos, the end credits that roll by themselves, copy email.
- `film.js`: the WebGL film behind the page. `rest(s, k)` draws the moment `s`; blocks in `index.html` own ranges of `s` through `data-s="start [end-of-hold] end"`, and `data-on` says when words show. Open `/#film` and call `filmFrame(seconds, s)` in the console to look at single frames.
- `letters.js`: outlines of the metal letters and digits. A new character needs its outline added here.
- `score.js`: sound is on by default and starts at the first click, tap or key (browsers block it before that); mixes the score per chapter; `assets/score/score.py` and `opening.py` generate it. `opening.py` follows the cut times in `film.js`.
- `assets/shots/`: real screenshots of the projects, shown as glass screens.
- `docs/`: how the film and the score work, and how to change the site. `docs/assets/` holds the README's pictures.
- `resume.pdf`, `photo.jpg`, `IEEE_Poster-1.png`, `canva-certificate.pdf`: assets linked from the page. Replace a file in place; keep the same name so links keep working.

## Run locally
```bash
python -m http.server 8000     # then open http://localhost:8000
```
Or just open `index.html` in a browser.

## Check before saying a change works
- Load the page and confirm there are no console errors.
- Check the layout at desktop width and at a phone width (about 375px), in night and day.
- Check that the page still reads without WebGL and with reduced motion.
- Make sure every link and asset path you touched still resolves.

## Rules
- Make minimal, focused diffs. Don't reformat or reorder untouched HTML or CSS.
- Don't add frameworks, build tools, CDNs or other dependencies without asking (Google Fonts is the only external load).
- Keep personal facts (projects, dates, links, contact details) exactly as written unless asked to change them. Don't invent achievements or metrics.
- Keep it accessible: alt text on images, readable contrast, working keyboard navigation.
