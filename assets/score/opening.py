"""Sound for the opening, timed to the cuts in film.js. Original, raag Yaman in D.

    pip install numpy scipy && python assets/score/opening.py    # needs ffmpeg
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

from score import BEAT, CHORDS, LOOP, SR, add, drum, flute, hz, lowpass, rng, room, santoor, strings, tanpura

CUTS = (0.7, 1.95, 2.9, 3.6, 4.0, 4.32, 4.58)  # each glimpse of the name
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


def halo(midi, seconds):
    """A wordless, choir-like glow: soft sines that fade in and shimmer."""
    t = np.arange(int(seconds * SR)) / SR
    out = sum(a * np.sin(2 * np.pi * hz(midi) * k * (1 + c) * t + 2.2 * np.sin(2 * np.pi * (0.21 + 40 * abs(c)) * t))
              for k, a in ((1, 1), (2, 0.32), (3, 0.1)) for c in (-0.0021, 0.0004, 0.0026))
    return out / 4 * np.clip(t / 2.4, 0, 1) ** 1.4 * np.clip((seconds - t) / 4, 0, 1)


def suspense():
    track = np.zeros((2, LOOP))
    for i, cut in enumerate(CUTS):
        power = 0.45 + 0.09 * i
        at(track, cut, drum(40, 1.6), gain=0.6 * power)
        at(track, cut, brass(26, 1.8, 260 + 120 * i), gain=0.55 * power)
        at(track, cut - 0.5, breath(0.5), pan=0.5 - 0.16 * i, gain=0.1 * power)
    at(track, 0.7, strings(68, 6, 1800), pan=-0.5, gain=0.12)
    at(track, 2.2, strings(69, 4, 2200), pan=0.5, gain=0.12)
    track = room(track, 1.8, 0.4)
    t = np.arange(LOOP) / SR
    return track * np.clip((4.84 - t) / 0.04, 0, 1)  # then real silence


def entrance():
    """Four bars of slow, heavy walk after the name lands: big drum, late answer, low riff, brass on the turn."""
    track = np.zeros((2, LOOP))
    riff = ((0, 38), (0.75, 38), (1.5, 42), (2, 40), (2.75, 38), (3.25, 35), (3.5, 37))
    for bar in range(4):
        start = HIT + 2 + bar * 4 * BEAT
        for beat, f0, g in ((0, 38, 0.95), (1.75, 42, 0.5), (2.5, 38, 0.8)):
            at(track, start + beat * BEAT, drum(f0, 1.4), gain=g)
        for beat, pan in ((1, -0.25), (3, 0.25)):
            at(track, start + beat * BEAT, drum(96, 0.5, 1), pan=pan, gain=0.42)
            at(track, start + beat * BEAT, drum(150, 0.25, 1), pan=-pan, gain=0.2)
        for s in range(8):
            at(track, start + s / 2 * BEAT, drum(210, 0.12, 1), pan=0.5, gain=0.05 if s % 2 else 0.09)
        for beat, note in riff:
            t = np.arange(int(0.9 * SR)) / SR
            saw = lowpass(2 * ((hz(note) * t) % 1) - 1, 620) * np.exp(-t * 4) * np.clip(t / 0.006, 0, 1)
            at(track, start + beat * BEAT, saw, gain=0.55)
        if bar % 2:
            at(track, start + 3 * BEAT, brass(33, 1.2, 900), gain=0.4)
    at(track, HIT + 2 + 16 * BEAT, drum(34, 3.0), gain=0.8)  # and it lets go
    return room(track, 1.6, 0.22)


def payoff():
    track = np.zeros((2, LOOP))
    t = np.arange(int(0.9 * SR)) / SR  # one small light, falling
    at(track, 5.08, np.sin(2 * np.pi * np.cumsum(1175 * 2 ** (-1.6 * (t / 0.9) ** 2)) / SR) * np.clip(t / 0.2, 0, 1), gain=0.035)
    at(track, HIT, drum(34, 3.0), gain=1.0)
    at(track, HIT, brass(26, 4.5, 1100), gain=0.6)
    for k, note in enumerate((50, 57, 61, 66, 69, 74)):
        at(track, HIT - 0.15, strings(note, 9, 1900), pan=(k - 2.5) * 0.3, gain=0.22)
    for k, note in enumerate((69, 74, 78, 81, 85)):  # the light opens: D major with its raised seventh
        at(track, HIT + 0.25 * k, halo(note, 15), pan=(k - 2) * 0.4, gain=0.11)
        at(track, 24 + 0.3 * k, halo(note - 5, 13), pan=(2 - k) * 0.4, gain=0.09)
    for i, note in enumerate((62, 66, 69, 73, 74, 78, 81, 86)):
        at(track, HIT + 0.9 + 0.17 * i, santoor(note), pan=-0.6 + 0.17 * i, gain=0.07)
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
    at(track, 22.0, flute([(71, 1), (73, 1), (76, 3), (74, 1), (73, 4)]), pan=-0.12, gain=0.15)
    return room(track, 2.8, 0.55)


if __name__ == "__main__":
    mix = (suspense() + payoff() + 0.8 * entrance())[:, :int(END * SR)]
    mix = sosfilt(butter(2, 26, "high", fs=SR, output="sos"), mix)
    mix *= np.clip((END - np.arange(mix.shape[1]) / SR) / 5, 0, 1)
    mix = np.tanh(mix / np.abs(mix).max() * 1.7) * 0.8
    out = Path(__file__).with_name("opening.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "112k", str(out)],
                   input=(mix.T * 32767).astype("<i2").tobytes(), check=True)
    for a, b in ((0, 0.6), (0.7, 1.2), (4.2, 5.0), (5.1, 5.28), (6, 7), (10, 14), (18, 24)):
        print(a, b, "rms", round(float(np.sqrt((mix[:, int(a * SR):int(b * SR)] ** 2).mean())), 3))
