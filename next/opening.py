"""Sound for the opening, timed to the cuts in take.js. Original, raag Yaman in D.

    pip install numpy scipy && python next/opening.py    # needs ffmpeg
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

sys.path.insert(0, str(Path(__file__).parent.parent / "assets/score"))
from score import BEAT, CHORDS, LOOP, SR, add, drum, flute, hz, lowpass, rng, room, santoor, strings, tanpura  # noqa: E402

CUTS = (0.7, 2.2, 3.42, 4.2, 4.72)  # each glimpse of the name
HIT = 6.0                           # the full name
END = 38.0


def at(track, second, sound, pan=0.0, gain=1.0):
    add(track, second / BEAT, sound, pan, gain)


def brass(midi, seconds, bright):
    """A low, wide swell that hits hard and sinks."""
    t = np.arange(int(seconds * SR)) / SR
    raw = sum(2 * ((hz(m) * 2 ** (c / 1200) * t + rng.random()) % 1) - 1 for m in (midi, midi + 7, midi + 12) for c in (-9, 0, 8))
    body = lowpass(raw / 9, bright) * np.exp(-t * 2.4 / seconds)
    return np.tanh(body * 2.2) * np.clip(t / 0.02, 0, 1) * np.clip((seconds - t) / 0.5, 0, 1)


def breath(seconds):
    """Air drawn in towards a cut."""
    t = np.arange(int(seconds * SR)) / SR
    return sosfilt(butter(2, (300, 5200), "band", fs=SR, output="sos"), rng.standard_normal(len(t))) * (t / seconds) ** 3


def suspense():
    track = np.zeros((2, LOOP))
    for i, cut in enumerate(CUTS):
        power = 0.45 + 0.13 * i
        at(track, cut, drum(40, 1.6), gain=0.6 * power)
        at(track, cut, brass(26, 1.8, 260 + 170 * i), gain=0.55 * power)
        at(track, cut - 0.5, breath(0.5), pan=0.5 - 0.25 * i, gain=0.1 * power)
    at(track, 0.7, strings(68, 6, 1800), pan=-0.5, gain=0.12)
    at(track, 2.2, strings(69, 4, 2200), pan=0.5, gain=0.12)
    track = room(track, 1.8, 0.4)
    t = np.arange(LOOP) / SR
    return track * np.clip((5.06 - t) / 0.05, 0, 1)  # then real silence


def payoff():
    track = np.zeros((2, LOOP))
    at(track, 5.3, santoor(81), gain=0.09)  # the one small light
    at(track, HIT, drum(34, 3.0), gain=1.0)
    at(track, HIT, brass(26, 4.5, 1100), gain=0.6)
    for k, note in enumerate((50, 57, 61, 66, 69, 74)):
        at(track, HIT - 0.15, strings(note, 9, 1900), pan=(k - 2.5) * 0.3, gain=0.22)
    for bar in range(8):
        start = HIT + 2 + bar * 4 * BEAT
        chord = CHORDS[(bar // 4) % 4][(bar // 2) % 2]
        for i, note in enumerate((45, 50, 50, 38)):
            at(track, start + i * BEAT, tanpura(note), pan=(-0.4, 0.3, 0.4, -0.2)[i], gain=0.07)
        if bar % 2 == 0 and bar:
            for k, note in enumerate(chord):
                at(track, start, strings(note, 8, 700 if k == 0 else 1400), pan=(k - 2) * 0.35, gain=0.2)
        if bar:
            for step, k in enumerate((0, 2, 3, 1)):
                at(track, start + step * BEAT, santoor(chord[1:][k] + 12), pan=0.5 * np.sin(step * 1.7), gain=0.12)
    at(track, 17.0, flute([(71, 1), (73, 1), (76, 3), (74, 1), (73, 4)]), pan=-0.12, gain=0.15)
    return room(track, 2.8, 0.55)


if __name__ == "__main__":
    mix = (suspense() + payoff())[:, :int(END * SR)]
    mix = sosfilt(butter(2, 26, "high", fs=SR, output="sos"), mix)
    mix *= np.clip((END - np.arange(mix.shape[1]) / SR) / 5, 0, 1)
    mix = np.tanh(mix / np.abs(mix).max() * 1.7) * 0.8
    out = Path(__file__).with_name("opening.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "112k", str(out)],
                   input=(mix.T * 32767).astype("<i2").tobytes(), check=True)
    for a, b in ((0, 0.6), (0.7, 1.2), (4.2, 5.0), (5.1, 5.28), (6, 7), (10, 14), (18, 24)):
        print(a, b, "rms", round(float(np.sqrt((mix[:, int(a * SR):int(b * SR)] ** 2).mean())), 3))
