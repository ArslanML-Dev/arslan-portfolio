"""The score, written as code. Nothing here is sampled or borrowed.

Scale: raag Yaman (D E F# G# A B C#). 16 bars at 72 bpm, rendered as loops
that share one clock: ground (drone and strings), tune (santoor and flute),
drive (drums and low strings), crowd (the last scene) and organ (home, about
and the end credits). score.js fades them per scene.

    pip install numpy scipy && python assets/score/score.py    # needs ffmpeg
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
BEAT = 60 / 72
BARS = 16
LOOP = int(round(BARS * 4 * BEAT * SR))
PAD = int(0.5 * SR)  # wrapped audio either side, so mp3 padding never clicks
rng = np.random.default_rng(7)


def hz(midi):
    """Midi note number to frequency."""
    return 440 * 2 ** ((midi - 69) / 12)


def add(track, beat, sound, pan=0.0, gain=1.0):
    """Place a mono sound on a stereo track; tails wrap round to the start."""
    at = (int(beat * BEAT * SR) + np.arange(len(sound))) % LOOP
    np.add.at(track[0], at, sound * gain * np.cos((pan + 1) * np.pi / 4))
    np.add.at(track[1], at, sound * gain * np.sin((pan + 1) * np.pi / 4))


def lowpass(x, freq, order=2):
    return sosfilt(butter(order, freq, fs=SR, output="sos"), x)


def strings(midi, beats, bright=1500):
    """Seven detuned bows with a slow swell."""
    n = int((beats * BEAT + 1.6) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for cents in (-11, -7, -3, 0, 4, 8, 12):
        f = hz(midi) * 2 ** (cents / 1200)
        phase = f * t + rng.random() + 0.0025 * np.sin(2 * np.pi * (4.6 + rng.random()) * t) * f / 60
        out += 2 * (phase % 1) - 1
    rise = np.clip(t / 1.1, 0, 1) ** 1.5
    fall = np.clip((n / SR - t) / 1.6, 0, 1) ** 1.5
    return lowpass(out, bright) * rise * fall / 7


def tanpura(midi, seconds=5.0):
    """A plucked drone whose upper partials bloom late."""
    t = np.arange(int(seconds * SR)) / SR
    out = np.zeros_like(t)
    for k in range(1, 15):
        bloom = np.exp(-((t - 0.05 * k) ** 2) / (0.5 + 0.03 * k)) + 0.35 * np.exp(-t * 0.7)
        out += np.sin(2 * np.pi * hz(midi) * k * t * (1 + 0.00004 * k * k)) * bloom / k ** 0.9
    return out * np.clip(t / 0.01, 0, 1) * np.exp(-t * 0.6) * np.clip((seconds - t) / 0.4, 0, 1)


def santoor(midi, seconds=3.2):
    """A struck string: a few stretched partials and a soft hammer."""
    t = np.arange(int(seconds * SR)) / SR
    out = np.zeros_like(t)
    for k, a in enumerate((1, 0.5, 0.32, 0.16, 0.1, 0.05), 1):
        f = hz(midi) * k * (1 + 0.0004 * k * k)
        out += a * (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.0011 * t)) * np.exp(-t * (1.1 + 0.9 * k))
    knock = lowpass(rng.standard_normal(len(t)), 2600) * np.exp(-t * 160) * 0.5
    return (out + knock) * np.clip(t / 0.002, 0, 1) * np.clip((seconds - t) / 0.3, 0, 1)


def flute(notes):
    """One breath through several notes: [(midi, beats)], gliding between them."""
    n = int(sum(b for _, b in notes) * BEAT * SR)
    tail = int(0.35 * SR)
    pitch = np.concatenate([np.full(int(b * BEAT * SR), float(m)) for m, b in notes])
    pitch = np.concatenate([pitch, np.full(max(0, n + tail - len(pitch)), pitch[-1])])
    ease = np.hanning(int(0.11 * SR))
    pitch = fftconvolve(np.pad(pitch, len(ease), mode="edge"), ease / ease.sum(), "same")[len(ease):-len(ease)]
    t = np.arange(len(pitch)) / SR
    vib = 0.16 * np.sin(2 * np.pi * 4.9 * t) * np.clip((t - 0.5) / 1.2, 0, 1)
    phase = 2 * np.pi * np.cumsum(hz(pitch + vib)) / SR
    tone = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.09 * np.sin(3 * phase)
    air = sosfilt(butter(2, (900, 4200), "band", fs=SR, output="sos"), rng.standard_normal(len(t))) * 0.09
    env = np.clip(t / 0.16, 0, 1) * np.clip((t[-1] - t) / 0.4, 0, 1)
    return (tone + air) * env


def drum(f0=52, seconds=1.5, skin=0.5):
    """A big barrel drum: falling pitch, a slap of skin."""
    t = np.arange(int(seconds * SR)) / SR
    body = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.6 * np.exp(-t * 26))) / SR) * np.exp(-t * 4.2)
    slap = lowpass(rng.standard_normal(len(t)), 1700) * np.exp(-t * 42) * skin
    return np.tanh((body + slap) * 1.5) * np.clip((seconds - t) / 0.2, 0, 1)


def room(track, seconds, wet):
    """A hall, looped so that its tail also wraps."""
    t = np.arange(int(seconds * SR)) / SR
    out = []
    for side in track:
        ir = lowpass(rng.standard_normal(len(t)), 4200) * np.exp(-t * 6.2 / seconds)
        ir /= np.sqrt((ir ** 2).sum())
        full = fftconvolve(np.concatenate([side[-len(t):], side]), ir)[len(t):len(t) + LOOP]
        out.append(side + wet * full)
    return np.array(out)


# four chords of four bars: home, the raised fourth, the minor turn, the lift
CHORDS = [
    [(38, 57, 61, 66, 69), (38, 56, 59, 64, 68)],
    [(47 - 12, 54, 57, 61, 66), (40, 56, 59, 64, 71)],
    [(42, 57, 61, 64, 69), (47 - 12, 59, 62, 66, 73)],
    [(40, 56, 59, 64, 68), (45, 57, 61, 64, 69)],
]


def ground():
    track = np.zeros((2, LOOP))
    for beat in range(0, 64, 4):
        for i, note in enumerate((45, 50, 50, 38)):
            add(track, beat + i, tanpura(note), pan=(-0.4, 0.3, 0.4, -0.2)[i], gain=0.07)
    for i, (a, b) in enumerate(CHORDS):
        for j, chord in enumerate((a, b)):
            for k, note in enumerate(chord):
                add(track, i * 16 + j * 8, strings(note, 8, 700 if k == 0 else 1500), pan=(k - 2) * 0.35, gain=0.34 if k == 0 else 0.2)
    return room(track, 3.4, 0.55)


def tune():
    track = np.zeros((2, LOOP))
    for i, pair in enumerate(CHORDS):
        for j, chord in enumerate(pair):
            up = [n + 12 for n in chord[1:]]
            for step, k in enumerate((0, 2, 3, 1, 2, 3, 1, 2)):
                soft = 0.6 + 0.4 * ((step % 4) == 0)
                add(track, i * 16 + j * 8 + step + (0.012 * rng.random()), santoor(up[k]), pan=0.5 * np.sin(step * 1.7), gain=0.13 * soft)
    phrases = [
        (2, [(71, 1), (73, 1), (76, 3), (74, 1), (73, 3)]),
        (18, [(78, 2), (76, 1), (73, 1), (71, 2), (68, 1), (69, 4)]),
        (34, [(73, 1), (76, 1), (78, 3), (80, 1), (81, 4)]),
        (48, [(80, 2), (78, 1), (76, 2), (73, 1), (71, 2), (69, 4)]),
    ]
    for beat, notes in phrases:
        add(track, beat, flute(notes), pan=-0.12, gain=0.15)
    return room(track, 2.8, 0.6)


def drive():
    track = np.zeros((2, LOOP))
    for bar in range(BARS):
        at = bar * 4
        big = bar % 4 == 0
        add(track, at, drum(46, 2.0), gain=0.62 if big else 0.42)
        for beat, g in ((1.5, 0.2), (2, 0.34), (2.75, 0.18), (3.5, 0.22)):
            add(track, at + beat, drum(74, 0.8, 0.8), pan=0.35 * np.sin(beat * 3), gain=g)
        if bar % 4 == 3:
            for s in range(8):
                add(track, at + 2 + s / 4, drum(88, 0.5, 1), pan=-0.4 + 0.1 * s, gain=0.08 + 0.03 * s)
        root = CHORDS[bar // 4][(bar % 4) // 2][0]
        for s in range(8):
            note = root + (12 if s % 4 == 3 else 0)
            t = np.arange(SR) / SR
            bite = lowpass(2 * ((hz(note) * t) % 1) - 1, 800) * np.exp(-t * 6.5) * np.clip(t / 0.006, 0, 1)
            add(track, at + s / 2, bite, pan=-0.25, gain=0.2 if s % 2 == 0 else 0.13)
    return room(track, 2.2, 0.35)


def crowd():
    """The last scene: a slow tune for a night field, with everybody humming it an octave down."""
    track = np.zeros((2, LOOP))
    lines = [
        [(69, 3), (71, 1), (73, 2), (74, 2), (73, 1), (71, 1), (69, 2), (66, 4)],
        [(64, 1), (66, 1), (69, 2), (71, 3), (69, 1), (68, 1), (69, 3), (66, 4)],
        [(74, 3), (76, 1), (78, 4), (76, 1), (74, 1), (73, 2), (71, 4)],
        [(73, 1), (74, 1), (71, 2), (69, 2), (68, 1), (66, 1), (64, 2), (66, 2), (62, 4)],
    ]
    for i, line in enumerate(lines):
        add(track, i * 16, flute(line), pan=0.1, gain=0.2)
        beat = i * 16
        for note, length in line:
            for k in range(3):  # three rows of voices
                add(track, beat, strings(note - 12, length + 0.6, 900 + 250 * k), pan=(k - 1) * 0.6, gain=0.11)
            beat += length
    for bar in range(BARS):
        chord = CHORDS[bar // 4][(bar % 4) // 2]
        for step in range(8):
            add(track, bar * 4 + step / 2, santoor(chord[1:][(0, 2, 1, 3)[step % 4]] + 12), pan=0.6 * np.sin(step * 2.1), gain=0.045)
        for beat in range(4):
            add(track, bar * 4 + beat, drum(44, 0.9), gain=0.34 if beat % 2 == 0 else 0.2)
        if bar % 2 == 1:
            add(track, bar * 4 + 3, drum(120, 0.5, 1), pan=0.2, gain=0.1)
    return room(track, 3.0, 0.55)


def organ(midi, seconds, full=0.5):
    """A pipe organ note. `full` pulls out more stops: 0 is one soft flute rank, 1 is the whole case."""
    n = int((seconds + 0.25) * SR)
    t = np.arange(n) / SR
    stops = ((0.5, 0.55 * full), (1, 1.0), (2, 0.5), (3, 0.34 * full), (4, 0.3 * full + 0.06), (6, 0.2 * full ** 2), (8, 0.14 * full ** 2))
    out = np.zeros(n)
    for foot, level in stops:
        f = hz(midi) * foot
        if level < 0.01 or f > 9000:
            continue
        for cents in (-2.2, 2.6):  # two ranks, never quite in tune
            w = 2 * np.pi * f * 2 ** (cents / 1200) * t + rng.random() * 6.28
            out += level * (np.sin(w) + 0.16 * np.sin(2 * w) + 0.07 * np.sin(3 * w))
    speak = lowpass(rng.standard_normal(n), 3000) * np.exp(-t * 60) * 0.12  # the pipe takes a breath
    return (out / 3 + speak) * np.clip(t / 0.035, 0, 1) * np.clip((seconds + 0.25 - t) / 0.25, 0, 1)


# five notes turning inside bars of eight, so the pattern keeps landing somewhere new
CELL = (0, 2, 1, 3, 2)


def pipes():
    """The organ loop: the turning pattern over long pedals, one breath per chord."""
    track = np.zeros((2, LOOP))
    for i in range(8):
        chord = CHORDS[i // 2][i % 2]
        add(track, i * 8, organ(chord[0] if chord[0] < 42 else chord[0] - 12, 8 * BEAT, 0.7), gain=0.3)
        for k, note in enumerate(chord[1:]):
            add(track, i * 8, organ(note, 8 * BEAT, 0.25), pan=(k - 1.5) * 0.4, gain=0.07)
        for step in range(16):
            note = chord[1:][CELL[(i * 16 + step) % 5]] + 12
            swell = 0.75 + 0.25 * np.sin(np.pi * step / 16)
            add(track, i * 8 + step / 2, organ(note, 0.36, 0.45), pan=0.35 * np.sin(step), gain=0.17 * swell)
    return room(track, 4.6, 0.8)


def save(name, track, peak):
    """Level the loop, wrap its ends, and write an mp3."""
    track = sosfilt(butter(2, 28, "high", fs=SR, output="sos"), track)
    track *= peak / np.abs(track).max()
    wrapped = np.concatenate([track[:, -PAD:], track, track[:, :PAD]], axis=1)
    raw = (wrapped.T * 32767).astype("<i2").tobytes()
    out = Path(__file__).with_name(f"{name}.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-codec:a", "libmp3lame", "-b:a", "80k", str(out)], input=raw, check=True)
    print(name, f"{out.stat().st_size // 1024} KB, loop {LOOP / SR:.3f} s, rms {np.sqrt((track ** 2).mean()):.3f}")


if __name__ == "__main__":
    save("ground", ground(), 0.5)
    save("tune", tune(), 0.5)
    save("drive", drive(), 0.6)
    save("crowd", crowd(), 0.55)
    save("organ", pipes(), 0.5)
