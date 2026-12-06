"""Synthesize the Xe Đôi (game-05) background music: an original, seamless 8-bar loop (~15.5 s, 124 BPM),
night-drive synthwave feel: four-on-the-floor kick, off-beat hats, snare on 2 and 4, rolling 8th-note bass,
a bright arpeggio and a short lead hook (A minor: Am – F – C – G). 22.05 kHz mono 16-bit WAV.
Usage: python3 music.py <app_dir>   (user 2026-12-06: background music like the other games; follows the music switch)
"""
import math, os, random, struct, sys, wave

SR = 22050
BPM = 124
BEAT = 60 / BPM
BARS = 8
N = int(round(BARS * 4 * BEAT * SR))
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-05/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(505)
buf = [0.0] * N


def add(start_s, samples, g=1.0):
    i0 = int(start_s * SR)
    for i, v in enumerate(samples):
        buf[(i0 + i) % N] += v * g


def hz(n): return 440 * 2 ** ((n - 69) / 12)


def saw(f, dur, decay=3.0, attack=0.004, cutoff=0.25):
    n = int(dur * SR); out = []; ph = 0.0; lp = 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + f / SR) % 1
        v = 2 * ph - 1
        lp += (v - lp) * cutoff
        out.append(lp * min(1, i / (attack * SR)) * math.exp(-t * decay))
    return out


def square(f, dur, decay=6.0):
    n = int(dur * SR); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + f / SR) % 1
        out.append((1 if ph < 0.5 else -1) * min(1, i / (0.003 * SR)) * math.exp(-t * decay))
    return out


def kick():
    n = int(0.22 * SR); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + (42 + 120 * math.exp(-t * 32)) / SR) % 1
        out.append(math.sin(ph * 2 * math.pi) * math.exp(-t * 15))
    return out


def noise_hit(dur, decay, lp):
    n = int(dur * SR); out = []; p = 0.0
    for i in range(n):
        p = p * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(p * math.exp(-i / SR * decay))
    return out


def hp(s, a=0.8):
    out = []; px = py = 0.0
    for x in s:
        py = a * (py + x - px); px = x; out.append(py)
    return out


KICK = kick(); SNARE = hp(noise_hit(0.2, 18, 0.45), 0.9); HAT = hp(noise_hit(0.04, 90, 0.05), 0.5)
for b in range(BARS * 4):
    t = b * BEAT
    add(t, KICK, 0.85)
    if b % 4 in (1, 3): add(t, SNARE, 0.4)
    add(t + BEAT / 2, HAT, 0.16)
    if b % 2 == 1: add(t + BEAT * 0.75, HAT, 0.08)
roots = [45, 41, 48, 43] * 2          # A F C G
chords = {45: (57, 60, 64), 41: (53, 57, 60), 48: (55, 60, 64), 43: (55, 59, 62)}
for bar, r in enumerate(roots):
    for k in range(8):                  # rolling 8th-note bass, octave jump on the off-beats
        add((bar * 4 + k * 0.5) * BEAT, saw(hz(r + (12 if k % 2 else 0)), BEAT * 0.45, 5.0, cutoff=0.18), 0.32)
    tones = chords[r]
    for k in range(16):                 # 16th arpeggio
        n = tones[k % 3] + 12 * ((k // 3) % 2)
        add((bar * 4 + k * 0.25) * BEAT, square(hz(n), BEAT * 0.3, 9.0), 0.045)
    for n in tones:                     # soft pad
        add(bar * 4 * BEAT, saw(hz(n), BEAT * 3.8, 0.6, attack=0.08, cutoff=0.06), 0.06)
hook = [(0, 76, 1), (1, 74, 0.5), (1.5, 72, 0.5), (2, 74, 1), (3, 69, 1)]
for bar in (1, 3, 5, 7):
    for off, n, d in hook:
        add((bar * 4 + off) * BEAT, saw(hz(n), BEAT * d * 0.95, 2.5, cutoff=0.35), 0.13)

peak = max(abs(v) for v in buf)
with wave.open(os.path.join(OUT, 'music.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h', int(v / peak * 0.8 * 32767)) for v in buf))
print('ok', OUT, round(N / SR, 2), 's')
