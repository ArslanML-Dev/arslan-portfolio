<p align="center">
  <a href="https://arslan-portfolio-dusky.vercel.app">
    <img src="assets/og.jpg" alt="The portfolio's first screen: the name Arslan Khan standing behind a lit rock tower at dusk" width="100%" />
  </a>
</p>

# Arslan Khan's portfolio

**Live: [arslan-portfolio-dusky.vercel.app](https://arslan-portfolio-dusky.vercel.app)** · [Resume](https://arslan-portfolio-dusky.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/arslan-khan-ab41b62ba/) · arslantechno05@gmail.com

One page: three live AI projects, contest results, skills and contact, cut together like a short film across five real landscapes in India.

## What to try

- **Scroll slowly.** Every change of scene has its own cut, and scrolling back plays it in reverse.
- **Night and day** are the dark and light versions. Every photograph is colour graded twice, once for each.
- **The button at the top right** changes with the section: open the project you are reading about, see the contest profile, or copy the email.
- **Play the score** starts an original piece in raag Yaman. Its three layers are mixed by scene. It never starts by itself.
- **One small demo beside each project:**

| Project | Demo | What it shows |
|:--|:--|:--|
| [MindStage](https://github.com/ArslanML-Dev/mindstage) | Ask the notes | Answers come from the notes, or not at all |
| [Bio Mantra](https://github.com/ArslanML-Dev/biomantra) | Haze over a valley | What each PM2.5 band on the CPCB scale looks like |
| [Yatra AI](https://github.com/ArslanML-Dev/yatra-ai) | Six stops in Lucknow | Tries every order of your stops and keeps the shortest |


The demos run in the page with sample data. The real projects are linked beside them.

## How it is built

HTML, CSS and JavaScript with no build step. Libraries are served from `vendor/`, so the strict Content-Security-Policy in `vercel.json` stays in place.

- **Camera:** each landscape is a `position: sticky` screen, and GSAP ScrollTrigger ties the camera to the scroll position. Lenis smooths the scroll.
- **The name behind the mountain:** the photograph is split into two layers, sky and rock, with the heading between them.
- **Score:** `assets/score/score.py` synthesises every sound with NumPy. The browser loads the three loops only when asked and fades them with Web Audio.
- **Colour:** every scene has its own colour world. Red belongs to the contests and is used nowhere else.
- **Loading:** a landscape is downloaded only when its scene is near.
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
| `film.js` | The camera: every scene and every cut |
| `score.js` | Loads and mixes the score |
| `assets/film/` | The graded landscapes, wide and tall |
| `vendor/` | Third-party libraries and their licences |

## Photographs

All from Wikimedia Commons, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They were cropped and colour graded, the sky in the opening was redrawn, and the edited versions in `assets/film/` keep the same licence.

| Scene | Place | Photographer |
|:--|:--|:--|
| Opening | [Gonbo Rangjon, Zanskar](https://commons.wikimedia.org/wiki/File:Gonbo_Rangjon_Shinko_La_Zanskar_Jun24_A7CR_00332.jpg) | Tagooty |
| MindStage | [Gemoor Khar, Lahaul](https://commons.wikimedia.org/wiki/File:Reflection_Gemoor_Khar_Pond_Lahaul_Jun24_A7CR_01248.jpg) | Tagooty |
| Bio Mantra | [Sheikalmudi, Valparai](https://commons.wikimedia.org/wiki/File:SE_Morning_View_Sheikalmudi_Feb26_A7CR_10377.jpg) | Tagooty |
| Yatra AI, Contests | [The road to Padum, Ladakh](https://commons.wikimedia.org/wiki/File:Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg) | Tagooty |
| About | [Dzükou Valley](https://commons.wikimedia.org/wiki/File:Breathtaking_beauty_of_Dzukou_Valley_in_Manipur-Nagaland_border_%28edit%29.jpg) | Samudra Bikash Hazarika |
