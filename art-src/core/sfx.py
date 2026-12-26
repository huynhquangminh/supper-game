"""Synthesize Core sound effects (original). Output: 44.1 kHz mono 16-bit WAV in app/assets/resources/audio/.

cloud_open  – splash clouds slide apart (XómGem, 2026-11-22): a soft wind "whoosh" + a light sparkle at the end.
step_a/b    – one soft footstep on the street (two pitches, played alternately while the player walks).
click       – soft short "pop" for every Core button (2026-11-22).
type_a/b/c  – loading screen S5: one tick per letter while the game name types itself (three pitches, 2026-11-22).
name_done   – S5 / S1: loading bar reaches 100 %, small two-note "ta-da" (2026-11-22).
pop_1..8    – S1 splash: one bubbly "bụp" per letter of the app name, rising pentatonic notes (2026-11-22).
shop_open   – XómGem: a stall unlocks ("Mở cửa rồi, xin mời vào!"): shop door bell (two strikes) + bright rising chime (2026-11-22).
call_a/b    – street: "Lâu quá chưa ghé!" bubble, the keeper calls "yoo-hoo" (two pitches, played alternately, 2026-12-26).
Run: python3 art-src/core/sfx.py
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/resources/audio')
os.makedirs(OUT, exist_ok=True)
random.seed(11)


def write(name, samples, peak_to=0.8):
    peak = max(1e-6, max(abs(s) for s in samples))
    gain = peak_to / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s * gain)) * 32767)) for s in samples))


def whoosh(dur=0.85):
    """Noise through a low-pass whose cutoff rises then falls; swelling then fading volume."""
    n = int(SR * dur)
    out = []
    y1 = y2 = 0.0
    for i in range(n):
        t = i / n
        # cutoff: slow rise to ~60% then fall
        shape = math.sin(math.pi * min(1.0, t / 0.9)) ** 1.5
        a = 0.015 + 0.22 * shape
        x = random.uniform(-1, 1)
        y1 += a * (x - y1)          # two one-pole filters = smoother wind
        y2 += a * (y1 - y2)
        vol = (min(1.0, t / 0.35) ** 1.6) * (1 - max(0.0, (t - 0.45) / 0.55)) ** 1.8
        out.append(y2 * vol)
    return out


def sparkle(start, total):
    """Three soft bell notes (E6, G#6, B6) after the clouds are open."""
    out = [0.0] * total
    for k, f in enumerate([1318.5, 1661.2, 1975.5]):
        s0 = int(SR * (start + k * 0.07))
        for i in range(int(SR * 0.45)):
            if s0 + i >= total: break
            t = i / SR
            v = (math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 2 * t)) * math.exp(-t * 9) * min(1, t / 0.004)
            out[s0 + i] += v * 0.05
    return out


def cloud_open():
    total = int(SR * 1.25)
    w = whoosh(0.85)
    s = sparkle(0.5, total)
    mix = [(w[i] if i < len(w) else 0.0) * 1.0 + s[i] for i in range(total)]
    # gentle fade-out tail
    for i in range(int(SR * 0.1)):
        mix[total - 1 - i] *= i / (SR * 0.1)
    return mix


def step(pitch=1.0):
    """Soft footstep: a short low thump (falling sine) + a little filtered scuff noise."""
    n = int(SR * 0.11)
    out = []
    y = 0.0
    ph = 0.0
    for i in range(n):
        t = i / SR
        f = (150 - 70 * min(1, t / 0.05)) * pitch
        ph += f / SR
        thump = math.sin(2 * math.pi * ph) * math.exp(-t * 45)
        y += 0.25 * (random.uniform(-1, 1) - y)
        scuff = y * math.exp(-t * 60) * 0.5
        out.append((thump + scuff) * min(1, t / 0.002))
    return out


def click():
    """Soft button pop: a quick falling sine blip + a tiny noise tick, ~50 ms."""
    n = int(SR * 0.05)
    out = []
    ph = 0.0
    y = 0.0
    for i in range(n):
        t = i / SR
        f = 1100 - 500 * min(1, t / 0.03)
        ph += f / SR
        blip = math.sin(2 * math.pi * ph) * math.exp(-t * 90)
        y += 0.5 * (random.uniform(-1, 1) - y)
        tick = y * math.exp(-t * 400) * 0.35
        out.append((blip + tick) * min(1, t / 0.001))
    return out


def bell(f, t0, dur, total, amp):
    out = [0.0] * total
    s0 = int(SR * t0)
    for i in range(int(SR * dur)):
        if s0 + i >= total: break
        t = i / SR
        # bell partials (inharmonic) with fast attack, slow decay
        v = (math.sin(2 * math.pi * f * t) + 0.55 * math.sin(2 * math.pi * f * 2.76 * t) * math.exp(-t * 6)
             + 0.3 * math.sin(2 * math.pi * f * 5.4 * t) * math.exp(-t * 12))
        out[s0 + i] += v * math.exp(-t * 5.5) * min(1, t / 0.002) * amp
    return out


def shop_open():
    """Shop door bell: two quick strikes, then a bright rising three-note chime (welcome!)."""
    total = int(SR * 1.3)
    parts = [bell(1567.98, 0.0, 0.9, total, 1.0), bell(1567.98, 0.13, 0.9, total, 0.85)]
    for k, f in enumerate([1046.5, 1318.5, 1568.0, 2093.0]):
        parts.append(bell(f, 0.42 + k * 0.08, 0.7, total, 0.35))
    mix = [sum(p[i] for p in parts) for i in range(total)]
    for i in range(int(SR * 0.15)):
        mix[total - 1 - i] *= i / (SR * 0.15)
    return mix


def type_tick(pitch=1.0):
    """One letter of the game name appearing: a short bright typewriter-like tick (~60 ms)."""
    n = int(SR * 0.06)
    out = []
    ph = 0.0
    y = 0.0
    for i in range(n):
        t = i / SR
        ph += 2400 * pitch / SR
        tone = math.sin(2 * math.pi * ph) * math.exp(-t * 70)
        y += 0.6 * (random.uniform(-1, 1) - y)
        tick = (random.uniform(-1, 1) - y) * math.exp(-t * 700) * 0.6      # high-passed click
        out.append((tone * 0.7 + tick) * min(1, t / 0.0008))
    return out


def name_done():
    """The whole game name is written: two quick bright notes (G6 -> C7), like a small 'ta-da'."""
    total = int(SR * 0.5)
    parts = [bell(1568.0, 0.0, 0.4, total, 0.6), bell(2093.0, 0.07, 0.45, total, 0.8)]
    mix = [sum(p[i] for p in parts) for i in range(total)]
    for i in range(int(SR * 0.08)):
        mix[total - 1 - i] *= i / (SR * 0.08)
    return mix

POP_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5]   # C5 D5 E5 G5 A5 C6 D6 E6


def pop(f):
    """Bubbly pop: a sine whose pitch jumps up quickly then settles on the note, short round decay (~120 ms)."""
    n = int(SR * 0.12)
    out = []
    ph = 0.0
    for i in range(n):
        t = i / SR
        fr = f * (0.6 + 0.4 * min(1, t / 0.018)) * (1 + 0.5 * math.exp(-t * 120))
        ph += fr / SR
        v = math.sin(2 * math.pi * ph) + 0.25 * math.sin(4 * math.pi * ph)
        out.append(v * math.exp(-t * 28) * min(1, t / 0.002))
    return out


def call(pitch=1.0):
    """Stall keeper calling an old customer: a bubble pop, then a warm two-note "yoo-hoo" (G5 -> E5)."""
    total = int(SR * 0.8)
    out = [0.0] * total
    for i, v in enumerate(pop(523.25 * pitch)):
        out[i] += v * 0.45
    # (start, length, slide-from, note, loudness)
    for t0, dur, f0, f1, amp in [(0.10, 0.20, 587.33, 783.99, 0.85), (0.33, 0.42, 739.99, 659.25, 1.0)]:
        ph = 0.0
        s0 = int(SR * t0)
        for i in range(int(SR * dur)):
            t = i / SR
            f = (f1 + (f0 - f1) * math.exp(-t * 32)) * pitch
            f *= 1 + 0.010 * math.sin(2 * math.pi * 6 * t) * min(1, t / 0.15)      # light vibrato
            ph += f / SR
            v = math.sin(2 * math.pi * ph) + 0.30 * math.sin(4 * math.pi * ph) + 0.10 * math.sin(6 * math.pi * ph)
            env = min(1, t / 0.025) * min(1, (dur - t) / (dur * 0.55))
            out[s0 + i] += v * env * amp
    return out


if __name__ == '__main__':
    write('cloud_open', cloud_open())
    write('step_a', step(1.0), 0.55)
    write('step_b', step(1.12), 0.55)
    write('click', click(), 0.5)
    write('shop_open', shop_open(), 0.6)
    write('type_a', type_tick(1.0), 0.75)
    write('type_b', type_tick(1.12), 0.75)
    write('type_c', type_tick(0.9), 0.75)
    write('name_done', name_done(), 0.75)
    for k, f in enumerate(POP_NOTES):
        write(f'pop_{k + 1}', pop(f), 0.6)
    write('call_a', call(1.0), 0.5)
    write('call_b', call(1.122), 0.5)
    print('wrote', os.path.normpath(os.path.join(OUT, 'cloud_open.wav')))
