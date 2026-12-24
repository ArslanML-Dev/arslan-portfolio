# Changing the site

| To change | Edit |
|:--|:--|
| Any words | `index.html` |
| Colours, by night or day | `style.css`, under `html.night` and `html.day` |
| A metal number or letter | `film.js`. A new character needs its outline in `letters.js` |
| A project's screen | Replace the file in `assets/shots/` and keep its name |
| Resume, photo or certificate | Replace the file and keep its name, so old links work |

Before publishing, check:

- no errors in the console
- a laptop width and a phone width (about 375 px), by night and by day
- the page with reduced motion, and without WebGL
- every link you touched

Vercel publishes whatever is merged to `main`.
