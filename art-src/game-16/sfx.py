"""Synthesize Tăng Mê Cung (game-16) sound effects (original). 22.05 kHz mono 16-bit WAV.
shoot   : paint-ball "pụp" (player / enemy fire)
bounce_a: short bright "tinh" when a shot bounces off a wall
bounce_b: same, a little higher (alternated so bounces don't sound identical)
splat   : wet paint splat (a tank is hit)
boom    : cartoon explosion (a tank is knocked out)
brick   : brick crunch (a brick wall cracks / falls)
pickup  : two bright notes (a crate is picked up)
shieldHit: soft electric ping (a shot stopped by the shield)
music   : background loop, 16 s, 120 bpm march in D minor (snare, bass, pulse lead); seamless
hurt    : dull metal clang (player loses HP)
warn    : tiny double beep (enemy about to fire)
gate    : bell + rattle (all enemies out, gate opens)
button  : short click
lose    : falling tone + rattle (round over)
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-16/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(16)


def write(name, s, level=0.7):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def env(i, n, attack=0.003, power=2.0):
    a = int(attack * SR)
    if i < a: return i / max(1, a)
    return max(0.0, 1 - (i - a) / max(1, n - a)) ** power


def tone(f0, dur, f1=None, power=1.5, kind='sine', attack=0.003):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph = (ph + f / SR) % 1.0
        if kind == 'sine': v = math.sin(2 * math.pi * ph)
        elif kind == 'square': v = 1.0 if ph < 0.5 else -1.0
        elif kind == 'tri': v = 4 * abs(ph - 0.5) - 1
        else: v = 2 * ph - 1
        out.append(v * env(i, n, attack, power))
    return out


def noise(dur, power=2.0, lp=0.5, attack=0.002):
    n = int(dur * SR); out = []; y = 0.0
    for i in range(n):
        y += lp * (random.uniform(-1, 1) - y)
        out.append(y * env(i, n, attack, power))
    return out


def mix(*parts):
    n = max(len(p[1]) + int(p[0] * SR) for p in parts)
    out = [0.0] * n
    for off, s, g in parts:
        o = int(off * SR)
        for i, v in enumerate(s): out[o + i] += v * g
    return out


write('shoot', mix((0, tone(220, 0.09, 90, 2.5), 1.0), (0, noise(0.06, 3, 0.35), 0.6)), 0.6)
write('bounce_a', mix((0, tone(1900, 0.07, 1500, 3), 0.8), (0, tone(3800, 0.04, 3000, 3), 0.25)), 0.35)
write('bounce_b', mix((0, tone(2200, 0.07, 1750, 3), 0.8), (0, tone(4400, 0.04, 3500, 3), 0.25)), 0.35)
write('splat', mix((0, noise(0.18, 2.2, 0.25), 1.0), (0, tone(160, 0.12, 70, 2), 0.7)), 0.7)
write('boom', mix((0, noise(0.7, 1.8, 0.18), 1.0), (0, tone(110, 0.5, 40, 1.4), 0.9), (0, noise(0.08, 2, 0.9), 0.6)), 0.85)
write('brick', mix((0, noise(0.22, 2.4, 0.5), 1.0), (0, tone(150, 0.16, 70, 2.2, 'tri'), 0.6), (0.05, noise(0.12, 2.6, 0.8), 0.5)), 0.7)
write('pickup', mix((0, tone(880, 0.09, None, 1.5, 'square'), 0.35), (0.08, tone(1320, 0.16, None, 1.8, 'square'), 0.35), (0.08, tone(2640, 0.12, None, 2.5), 0.2)), 0.5)
write('shieldHit', mix((0, tone(1500, 0.18, 700, 2.0, 'tri'), 0.8), (0, noise(0.05, 3, 0.9), 0.3)), 0.45)
write('hurt', mix((0, tone(180, 0.28, 120, 1.8, 'tri'), 1.0), (0, tone(410, 0.22, 300, 2.5), 0.5), (0, noise(0.12, 3, 0.4), 0.5)), 0.75)
write('warn', mix((0, tone(1320, 0.05, None, 1, 'square'), 0.5), (0.08, tone(1320, 0.05, None, 1, 'square'), 0.5)), 0.25)
write('gate', mix((0, tone(988, 0.6, None, 2.2), 0.7), (0, tone(1976, 0.4, None, 3), 0.3), (0.08, tone(1319, 0.6, None, 2.2), 0.6),
                  (0.15, noise(0.35, 1.4, 0.6), 0.25)), 0.6)
write('button', mix((0, tone(900, 0.03, 700, 3), 1.0), (0, noise(0.015, 3, 0.8), 0.4)), 0.4)
write('lose', mix((0, tone(440, 0.9, 140, 1.2, 'tri'), 0.8), (0.05, tone(330, 0.85, 110, 1.2, 'square'), 0.15), (0, noise(0.3, 2, 0.3), 0.4)), 0.7)


# ---------------------------------------------------------------- music (original)
def music():
    bpm = 120; beat = 60 / bpm; bar = beat * 4; bars = 8
    n = int(round(bar * bars * SR)); out = [0.0] * n
    def add(t0, s, g):
        o = int(round(t0 * SR))
        for i, v in enumerate(s):
            j = o + i
            if j >= n: break
            out[j] += v * g
    note = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    # drums
    for b in range(bars):
        t = b * bar
        for k in (0, 2): add(t + k * beat, tone(120, 0.16, 45, 2.5), 0.9)                      # kick
        for k in (1, 3): add(t + k * beat, noise(0.12, 2.2, 0.75), 0.42)                         # snare
        for k in range(8): add(t + k * beat / 2, noise(0.03, 3, 0.95), 0.12)                    # hat
        if b % 2 == 1:                                                                            # march roll
            for k in range(4): add(t + 3.5 * beat + k * beat / 8, noise(0.05, 2.5, 0.75), 0.18 + 0.05 * k)
    # bass: root / fifth on eighths
    chords = [50, 50, 46, 48, 50, 50, 43, 45]   # D D Bb C D D G A (midi, octave 3)
    for b, r in enumerate(chords):
        for k in range(8):
            m = r - 12 + (7 if k % 4 == 2 else 0)
            add(b * bar + k * beat / 2, tone(note(m), beat / 2 * 0.9, None, 1.2, 'square'), 0.16)
    # lead motif (two phrases), pulse
    mel = [  # (bar, beat, midi, beats)
        (0, 0, 62, 1), (0, 1, 65, 0.5), (0, 1.5, 64, 0.5), (0, 2, 62, 1), (0, 3, 57, 1),
        (1, 0, 62, 0.5), (1, 0.5, 64, 0.5), (1, 1, 65, 1), (1, 2, 67, 1.5),
        (2, 0, 65, 1), (2, 1, 62, 1), (2, 2, 58, 1), (2, 3, 62, 1),
        (3, 0, 64, 1.5), (3, 1.5, 62, 0.5), (3, 2, 60, 1), (3, 3, 64, 1),
        (4, 0, 62, 1), (4, 1, 65, 0.5), (4, 1.5, 64, 0.5), (4, 2, 62, 1), (4, 3, 69, 1),
        (5, 0, 67, 0.5), (5, 0.5, 65, 0.5), (5, 1, 64, 1), (5, 2, 62, 1.5),
        (6, 0, 67, 1), (6, 1, 70, 1), (6, 2, 69, 1), (6, 3, 67, 1),
        (7, 0, 69, 1.5), (7, 1.5, 67, 0.5), (7, 2, 64, 0.75), (7, 3, 61, 0.75),
    ]
    for b, bt, m, ln in mel:
        add(b * bar + bt * beat, tone(note(m), ln * beat * 0.85, None, 0.8, 'square', 0.01), 0.07)
        add(b * bar + bt * beat, tone(note(m + 12), ln * beat * 0.7, None, 1.2, 'tri', 0.01), 0.05)
    return out

write('music', music(), 0.55)
print('ok', OUT)
