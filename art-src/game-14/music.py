"""Synthesize the Leo Núi (game-14) background music: an original, seamless 8-bar loop (~17 s, 112 BPM),
upbeat and light: kick / snare / hi-hat, a bass line and a plucked melody on the Vietnamese-flavoured pentatonic scale.
22.05 kHz mono 16-bit WAV (small). Usage: python3 music.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 22050
BPM = 112
BEAT = 60 / BPM
BARS = 8
N = int(round(BARS * 4 * BEAT * SR))
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-14/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(1414)
buf = [0.0] * N


def add(start_s, samples, g=1.0):
    """Mix into the loop, wrapping the tail round to the start (seamless)."""
    i0 = int(start_s * SR)
    for i, v in enumerate(samples):
        buf[(i0 + i) % N] += v * g


def note_hz(n):  # MIDI note -> Hz
    return 440 * 2 ** ((n - 69) / 12)


def pluck(f, dur, bright=0.5):
    n = int(dur * SR); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + f / SR) % 1
        tri = 4 * abs(ph - 0.5) - 1
        sq = 1 if ph < 0.5 else -1
        e = math.exp(-t * 7) * min(1, i / (0.004 * SR))
        out.append((tri * (1 - bright) + sq * bright * 0.35) * e)
    return out


def bass(f, dur):
    n = int(dur * SR); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + f / SR) % 1
        v = math.sin(ph * 2 * math.pi) + 0.3 * math.sin(ph * 4 * math.pi)
        out.append(v * min(1, i / (0.01 * SR)) * math.exp(-t * 2.2))
    return out


def kick():
    n = int(0.25 * SR); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        f = 45 + 110 * math.exp(-t * 30)
        ph = (ph + f / SR) % 1
        out.append(math.sin(ph * 2 * math.pi) * math.exp(-t * 14))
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


KICK = kick(); SNARE = noise_hit(0.18, 22, 0.35); HAT = hp(noise_hit(0.05, 70, 0.1), 0.6)
# drums
for b in range(BARS * 4):
    t = b * BEAT
    if b % 4 in (0, 2): add(t, KICK, 0.9)
    if b % 4 == 2 and b % 8 == 6: add(t + BEAT * 0.5, KICK, 0.5)
    if b % 4 in (1, 3): add(t, SNARE, 0.45)
    add(t, HAT, 0.18); add(t + BEAT / 2, HAT, 0.12)
# bass: C – A – F – G, two bars each... shortened to one bar each, twice
roots = [48, 45, 41, 43] * 2
for bar, r in enumerate(roots):
    for k, off in enumerate([0, 1.5, 2, 3]):
        add((bar * 4 + off) * BEAT, bass(note_hz(r if k != 2 else r + 7), BEAT * 0.9), 0.38)
# melody: pentatonic C D E G A, phrase of 2 bars repeated with variation
scale = [60, 62, 64, 67, 69, 72, 74, 76]
phrase = [4, 3, 2, 3, 4, -1, 5, 4, 3, 2, 1, -1, 2, 3, 1, 0]
phrase2 = [4, 5, 6, 5, 4, -1, 3, 4, 2, 1, 2, -1, 3, 2, 1, 0]
for rep in range(4):
    ph = phrase if rep % 2 == 0 else phrase2
    for i, d in enumerate(ph):
        if d < 0: continue
        t = (rep * 8 + i * 0.5) * BEAT
        add(t, pluck(note_hz(scale[d]), BEAT * 1.2, 0.35), 0.28)
        if rep >= 2: add(t, pluck(note_hz(scale[d] + 12), BEAT * 0.8, 0.1), 0.08)
# pad: soft chord tones on each bar
for bar, r in enumerate(roots):
    for n in (r + 12, r + 16 if r in (48, 41) else r + 15, r + 19):
        add(bar * 4 * BEAT, pluck(note_hz(n), BEAT * 3.5, 0.0), 0.05)

peak = max(abs(v) for v in buf)
with wave.open(os.path.join(OUT, 'music.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h', int(v / peak * 0.8 * 32767)) for v in buf))
print('ok', OUT, round(N / SR, 2), 's')
