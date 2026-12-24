"""Sound for the opening, timed to the cuts in film.js. Original, raag Yaman in D.

    pip install numpy scipy && python assets/score/opening.py    # needs ffmpeg
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

import score
from score import BEAT, CELL, CHORDS, SR, add, drum, flute, hz, lowpass, organ, rng, room, santoor, strings

CUTS = (0.7, 1.95, 2.9, 3.6, 4.0, 4.32, 4.58)  # each glimpse of the name
HIT = 6.0                           # the full name
END = 74.0
LOOP = score.LOOP = int(84 * SR)    # a longer sheet than the loops, so no tail wraps round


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


def thunder(seconds=7.0):
    """The arrival: a crack, a falling sub, and a long roll that moves away."""
    t = np.arange(int(seconds * SR)) / SR
    crack = lowpass(rng.standard_normal(len(t)), 5200) * np.exp(-t * 14)
    roll = lowpass(rng.standard_normal(len(t)), 130, 3) * 7 * np.exp(-t * 0.75) * (0.55 + 0.45 * np.sin(2 * np.pi * (1.3 * t + 0.4 * np.sin(2.1 * t))))
    sub = np.sin(2 * np.pi * np.cumsum(28 + 62 * np.exp(-t * 5)) / SR) * np.exp(-t * 1.5)
    return np.tanh(crack * 0.9 + roll * 0.6 + sub * 1.3) * np.clip((seconds - t) / 1.5, 0, 1)


def arrival():
    """One light falls through the silence, then the ground answers."""
    track = np.zeros((2, LOOP))
    t = np.arange(int(0.92 * SR)) / SR
    at(track, 5.08, np.sin(2 * np.pi * np.cumsum(880 * 2 ** (1.3 * (t / 0.92) ** 2)) / SR) * (t / 0.92) ** 1.5, gain=0.05)
    at(track, 5.08, breath(0.92), gain=0.16)
    at(track, HIT, thunder(), gain=1.0)
    at(track, HIT, drum(34, 3.0), gain=0.9)
    at(track, HIT, brass(26, 4.5, 1200), gain=0.6)
    for k, note in enumerate((38, 50, 57, 62, 66, 69, 74)):  # the whole organ at once
        at(track, HIT, organ(note, 3.4, 1.0), pan=(k - 3) * 0.25, gain=0.17)
        at(track, HIT + 0.05, halo(note + 12, 8), pan=(3 - k) * 0.25, gain=0.06)
    return room(track, 4.2, 0.6)


def ascent():
    """Four waves over sixteen bars. Each brings something in and nothing leaves until the last chord."""
    track = np.zeros((2, LOOP))
    begin = HIT + 3.4
    line = (66, 68, 69, 71, 73, 74, 76, 80)  # one long climb, a note per chord
    for i in range(8):
        chord = CHORDS[i // 2][i % 2]
        start = begin + i * 8 * BEAT
        wave = i / 7
        root = chord[0] if chord[0] < 42 else chord[0] - 12
        at(track, start, organ(root, 8 * BEAT, 0.3 + 0.7 * wave), gain=0.1 + 0.16 * wave)
        for step in range(16):
            here = (i * 16 + step) / 127
            note = chord[1:][CELL[(i * 16 + step) % 5]]
            when = start + step / 2 * BEAT
            at(track, when, organ(note + 12, 0.36, 0.15 + 0.75 * here), pan=0.4 * np.sin(step), gain=0.075 + 0.13 * here)
            if i >= 2:
                at(track, when, organ(note + 24, 0.3, 0.2), pan=-0.4 * np.sin(step), gain=0.05 * here)
            if i >= 4:  # low bows dig in underneath
                t = np.arange(int(0.5 * SR)) / SR
                bow = lowpass(2 * ((hz(root + 12) * t) % 1) - 1, 700) * np.exp(-t * 7) * np.clip(t / 0.006, 0, 1)
                at(track, when, bow, pan=-0.2, gain=(0.3 if step % 2 == 0 else 0.18) * wave)
        if i >= 2:
            for k, note in enumerate(chord[1:]):
                at(track, start, strings(note, 8, 900 + 1500 * wave), pan=(k - 1.5) * 0.45, gain=0.24 * wave)
        if i >= 3:
            at(track, start, halo(line[i], 8 * BEAT + 2), pan=0.15, gain=0.13 * wave)
            at(track, start, organ(line[i] + 12, 8 * BEAT, 0.6), pan=-0.15, gain=0.09 * wave)
        if i >= 4:
            for bar in range(2):
                for beat, f0, g in ((0, 38, 0.8), (1.5, 52, 0.35), (2.5, 44, 0.55)):
                    at(track, start + (bar * 4 + beat) * BEAT, drum(f0, 1.5), gain=g * wave)
        if i >= 6:
            at(track, start, brass(root - 12 + 12 * (root < 36), 4.0, 900), gain=0.4)
        if i in (5, 7):
            for s in range(16):
                at(track, start + (4 + s / 4) * BEAT, drum(84, 0.5, 1), pan=-0.4 + 0.05 * s, gain=0.05 + 0.022 * s)
    top = begin + 64 * BEAT  # it gets there, and lets go
    at(track, top, thunder(6), gain=0.45)
    at(track, top, drum(34, 3.0), gain=0.9)
    for k, note in enumerate((26, 38, 50, 57, 62, 66, 69, 74, 81)):
        at(track, top, organ(note, 5.0, 0.9), pan=(k - 4) * 0.2, gain=0.15)
        at(track, top, halo(note + 12 if note < 74 else note, 10), pan=(4 - k) * 0.2, gain=0.05)
    for i, note in enumerate((74, 78, 81, 85, 86)):
        at(track, top + 4.5 + 0.5 * i, santoor(note), pan=-0.4 + 0.2 * i, gain=0.08)
    return room(track, 4.6, 0.7)


if __name__ == "__main__":
    mix = (suspense() + 1.1 * arrival() + 0.85 * ascent())[:, :int(END * SR)]
    mix = sosfilt(butter(2, 26, "high", fs=SR, output="sos"), mix)
    mix *= np.clip((END - np.arange(mix.shape[1]) / SR) / 6, 0, 1)
    mix = np.tanh(mix / np.abs(mix).max() * 2.2) * 0.8
    out = Path(__file__).with_name("opening.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", str(out)],
                   input=(mix.T * 32767).astype("<i2").tobytes(), check=True)
    for a, b in ((0, 0.6), (0.7, 1.2), (4.2, 5.0), (5.1, 5.28), (6, 7), (10, 14), (24, 30), (38, 44), (52, 60), (64, 70)):
        print(a, b, "rms", round(float(np.sqrt((mix[:, int(a * SR):int(b * SR)] ** 2).mean())), 3))
