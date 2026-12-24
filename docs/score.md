# How the score works

The music is original, in raag Yaman, and written as code. Nothing is sampled. `assets/score/score.py` and `opening.py` synthesise every sound with NumPy and SciPy.

- **The opening** (`opening.mp3`, 74 seconds) follows the cut times in `film.js`. If a cut moves there, change `CUTS` and `HIT` in `opening.py` too.
- **Five loops** share one clock at 72 bpm: ground, tune, drive, crowd and organ. `score.js` fades them for each chapter, and the `mixes` table at its top holds the levels.
- **When it starts:** sound is on by default, but browsers keep a page silent until the first click, tap or key. Mute is remembered.

To render it again (needs ffmpeg):

```bash
pip install numpy scipy
python assets/score/score.py
python assets/score/opening.py
```
