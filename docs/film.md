# How the film works

## One clock

Every block in `index.html` has a `data-s` range, a stretch of the film. `film.js` turns the scroll position into a moment `s` and draws that moment. Any frame can be reached from any direction, so scrolling up plays the film in reverse and there is no animation state to break. `data-on` says when a block's words show.

The opening is the only part that runs on time. It lasts six seconds until the light lands, then the page is yours.

## Chapters

| `s` | Chapter | How it is filmed |
|:--|:--|:--|
| 0 | Home | Glimpses of the metal, silence, a column of light, then the name in front of an eclipse |
| 1.5 | MindStage | Through the letter A, then stage lamps come on one by one over a lesson screen |
| 2.45 | Bio Mantra | The screen breaks into dust, and the haze follows the PM2.5 demo |
| 4.15 | Yatranama | Up through a cloud and a long dive over a green contour map |
| 6.05 | Contests | Hard cuts between four metal numbers |
| 7.5 | About | Nothing moves but two lights |
| 8.45 | Credits | Skills and education roll inside an eclipse |
| 9 | Contact | A crowd of lights at night |

A scene ends by starting the next one. The light that lands switches the name on, and the dust from the lesson screen becomes the next chapter's air.

## Drawing

- **Metal:** a small shader. Each pixel works out which of three soft boxes it would reflect.
- **Letters:** `letters.js` holds outlines from Archivo (SIL Open Font License), so no font file is needed in 3D.
- **Eclipse:** part of the sky shader. One formula gives the opening and the credits, at any size, by night or day.
- **Lens:** one last pass over the picture with motion blur, focus, bloom, light rays and grain.

three.js is served from `vendor/`, so the strict Content-Security-Policy in `vercel.json` stays in place.

## When a device can't keep up

| Visitor | What they get |
|:--|:--|
| Slow device | Fewer pixels, the same frame rate |
| Reduced motion | One still picture for each chapter |
| No WebGL or no JavaScript | The same words on a plain page |

## Looking at one frame

Open the site with `/#film` and call `filmFrame(seconds, s)` in the console. `filmFrame(14, 5.7)` is the Yatranama chapter.
