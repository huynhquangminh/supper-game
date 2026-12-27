"""Synthesize Xạ Thủ (game-19) sounds and music (original, nothing sampled). 22.05 kHz mono 16-bit WAV. Needs numpy.

Shared   : button, step (one hop), helmet (steel hat shot off), miss, lose, unlock
Shots    : shot_pistol (silenced), shot_revolver, shot_ak, shot_sniper, shot_shotgun | shot_bow, shot_crossbow, shot_spear | shot_star, shot_kunai
Per genre (user 2026-12-26: the three genres must sound different), prefix gun_ / bow_ / nin_:
  start  : jingle when a round begins     hit / head : body shot / head shot
  boss   : a boss appears                 win        : boss beaten        music : background loop, 8 bars, seamless
  gun = Hiện đại : electric bass, drum kit, synth stabs, 112 bpm, E minor
  bow = Cổ trang : plucked zither (đàn tranh), bamboo flute, big drum, gong, 92 bpm, D pentatonic
  nin = Nhật Bản : koto, bamboo flute (shakuhachi), taiko, wood clappers, 100 bpm, D "in" scale (D Eb G A Bb)
Usage: python3 sfx.py [app_dir]
"""
import os, sys, wave
import numpy as np

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-19/sounds')
os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(19)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR


def save(name, s, level, loop=False):
    s = np.asarray(s, float) * level / max(1e-9, np.abs(s).max())
    if not loop:
        f = min(len(s), int(0.006 * SR)); s[-f:] *= np.linspace(1, 0, f); s[:20] *= np.linspace(0, 1, 20)
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(s, -1, 1) * 32767).astype('<i2').tobytes())


def mix(*parts):
    """(start seconds, sound, gain)…"""
    n = max(int(t * SR) + len(s) for t, s, _ in parts); o = np.zeros(n)
    for t, s, k in parts:
        i = int(t * SR); o[i:i + len(s)] += s * k
    return o


def noise(d): return R.uniform(-1, 1, int(d * SR))


def band(s, lo, hi):
    """Smooth band-pass by FFT."""
    f = np.fft.rfftfreq(len(s), 1 / SR); S = np.fft.rfft(s)
    g = 1 / (1 + (f / hi) ** 6)
    if lo > 0: g = g * (1 - 1 / (1 + (f / lo) ** 6))
    return np.fft.irfft(S * g, len(s))


def decay(s, tau, attack=0.001):
    t = np.arange(len(s)) / SR
    return s * np.exp(-t / tau) * np.minimum(1, t / attack)


def sine(f0, f1, d, tau, curve=0.4):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / (d * curve * 0.4))
    return decay(np.sin(2 * np.pi * np.cumsum(f) / SR), tau)


def pluck(f, d, bright=0.6, damp=0.996):
    """Plucked string (Karplus-Strong with fractional tuning)."""
    n = int(d * SR); p = SR / f - 0.5; k = int(p); fr = p - k
    ring = band(R.uniform(-1, 1, max(k + 2, 64)), 0, 2000 + 8000 * bright)[:k + 2]; o = np.zeros(n + k + 2); o[:k + 2] = ring
    for i in range(k + 2, n + k + 2):
        a = o[i - k] * (1 - fr) + o[i - k - 1] * fr; b = o[i - k - 1] * (1 - fr) + o[i - k - 2] * fr
        o[i] = (a + b) * 0.5 * damp
    o = o[:n]; m = min(n, int(0.03 * SR)); o[-m:] *= np.linspace(1, 0, m)
    return o / max(1e-9, np.abs(o).max())


_strings = {}
def zither(m, d=1.2, bend=0.0):
    """Đàn tranh / koto: bright pluck, optional bend up (semitones) after the attack."""
    key = (m, d, bend)
    if key not in _strings:
        s = pluck(hz(m), d, 0.85, 0.9975 if m < 70 else 0.9985)
        if bend:
            t = T(d); ph = np.cumsum(2 ** (bend * np.clip((t - 0.08) / 0.12, 0, 1) * (1 + 0.12 * np.sin(2 * np.pi * 6 * t)) / 12)); s = np.interp(np.minimum(ph, len(s) - 1), np.arange(len(s)), s)
        _strings[key] = s
    return _strings[key]


def flute(m, d, breath=0.12, slide=0.0, vib=5.2):
    t = T(d); f = hz(m) * 2 ** (slide * np.exp(-t / 0.05) / 12) * (1 + 0.007 * np.sin(2 * np.pi * vib * t) * np.clip((t - 0.18) / 0.2, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.08)
    return (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph) + breath * band(noise(d), hz(m) * 0.8, hz(m) * 3) * 3) * np.clip(e, 0, 1)


def drum(f0=120, f1=58, d=0.6, tau=0.16, skin=0.35):
    return mix((0, sine(f0, f1, d, tau), 1), (0, decay(band(noise(0.08), 200, 2500), 0.015), skin))


def gong(f, d, tau):
    o = 0
    for r, a in ((1, 1), (1.48, 0.6), (2.09, 0.5), (2.56, 0.35), (3.39, 0.3), (4.2, 0.18)):
        o = o + a * decay(np.sin(2 * np.pi * f * r * T(d) + R.uniform(0, 6)), tau / r ** 0.6, 0.006)
    return o


def bell(f, d, tau): return decay(np.sin(2 * np.pi * f * T(d)) + 0.4 * np.sin(2 * np.pi * f * 2.76 * T(d)) + 0.2 * np.sin(2 * np.pi * f * 5.4 * T(d)), tau)
def clap(f=1500): return decay(np.sin(2 * np.pi * f * T(0.09)) + 0.6 * np.sin(2 * np.pi * f * 1.62 * T(0.09)), 0.016)
def shing(d=0.35, k=1.0): return sum(decay(np.sin(2 * np.pi * f * k * T(d)), 0.09, 0.004) * a for f, a in ((3150, 1), (4210, 0.7), (5480, 0.5), (6900, 0.3)))
def whoosh(d, lo, hi, flutter=0):
    s = band(noise(d), lo, hi); t = np.linspace(0, 1, len(s)); s = s * np.sin(np.pi * t ** 0.6) ** 1.5
    return s * (0.45 + 0.55 * np.sin(2 * np.pi * flutter * T(d)[:len(s)]) ** 2) if flutter else s
def bits(n, d, lo, hi, tau=0.012, seed=1):
    """Little pieces falling: many tiny clicks."""
    q = np.random.default_rng(seed)
    return mix(*[(d * q.random() ** 1.6, decay(np.sin(2 * np.pi * q.uniform(lo, hi) * T(0.05)), tau * q.uniform(0.6, 1.6)), q.uniform(0.2, 1) * (1 - i / n * 0.5)) for i in range(n)])
def bang(body, crack, d, tau, lo=60):
    return mix((0, sine(body, lo, min(d, 0.35), 0.07), 1), (0, decay(band(noise(d), 80, 7000), 0.012), 1.2 * crack), (0, decay(band(noise(d), 60, 1600), tau), 0.9))
def saw(f, d, cut=2200):
    t = T(d); return band(sum(np.sin(2 * np.pi * f * h * t * det) / h for h in range(1, 14) if f * h < 9000 for det in (0.997, 1.003)), 0, cut)


# ---------------------------------------------------------------- shared
save('button', mix((0, sine(900, 600, 0.04, 0.012), 1), (0, clap(2100), 0.3)), 0.5)
save('step', mix((0, sine(260, 170, 0.07, 0.02), 1), (0, decay(band(noise(0.04), 800, 4000), 0.006), 0.5)), 0.45)
save('helmet', mix((0, sum(decay(np.sin(2 * np.pi * f * T(0.5)), t) * a for f, t, a in ((620, 0.12, 1), (1490, 0.1, 0.8), (2380, 0.07, 0.6), (3720, 0.05, 0.4))), 1), (0, decay(noise(0.03), 0.005), 0.8), (0.16, bell(1490, 0.2, 0.04), 0.25), (0.27, bell(1490, 0.2, 0.03), 0.15)), 0.6)
save('miss', mix((0, sine(200, 110, 0.12, 0.03), 1), (0, decay(band(noise(0.1), 300, 3000), 0.02), 0.6), (0.02, decay(np.sin(2 * np.pi * np.cumsum(np.linspace(2600, 1300, int(0.28 * SR))) / SR), 0.09), 0.22)), 0.5)
save('lose', mix(*[(0.1 + i * 0.17, saw(hz(m), 0.2 if i < 3 else 0.6, 1500) * np.exp(-T(0.2 if i < 3 else 0.6) / 0.25), 1) for i, m in enumerate((67, 64, 60, 55))]), 0.5)
save('unlock', mix(*[(i * 0.07, bell(hz(m), 0.6, 0.18), 1) for i, m in enumerate((72, 76, 79, 84, 88))]), 0.5)

# ---------------------------------------------------------------- shots
save('shot_pistol', mix((0, decay(band(noise(0.16), 500, 4500), 0.022, 0.002), 1), (0, sine(190, 90, 0.12, 0.03), 0.6), (0.055, clap(2400), 0.18)), 0.6)
save('shot_revolver', bang(210, 1, 0.6, 0.1), 0.85)
save('shot_ak', mix((0, bang(170, 1.2, 0.42, 0.06), 1), (0.045, clap(1900), 0.3), (0.07, bang(150, 0.7, 0.3, 0.05), 0.45)), 0.85)
save('shot_sniper', mix((0, bang(140, 1.5, 0.9, 0.16, 42), 1), (0.16, band(bang(120, 0.6, 0.6, 0.14), 60, 1400), 0.35), (0.34, band(bang(110, 0.4, 0.5, 0.14), 60, 900), 0.18)), 0.92)
save('shot_bow', mix((0, pluck(98, 0.35, 0.5, 0.985), 0.9), (0, sine(330, 150, 0.09, 0.02), 0.5), (0.02, whoosh(0.26, 700, 4200), 0.9)), 0.65)
save('shot_crossbow', mix((0, clap(1100), 0.8), (0.012, sine(180, 80, 0.16, 0.045), 1), (0.012, pluck(73, 0.3, 0.7, 0.98), 0.7), (0.03, whoosh(0.2, 900, 5200), 0.7)), 0.75)
save('shot_star', mix((0, whoosh(0.3, 1200, 7000, 17), 1), (0, shing(0.3), 0.16)), 0.6)
save('shot_kunai', mix((0, whoosh(0.22, 800, 5200), 1), (0.01, shing(0.35, 0.8), 0.22)), 0.6)

# ---------------------------------------------------------------- Hiện đại
save('gun_hit', mix((0, sine(240, 90, 0.16, 0.04), 1), (0, decay(band(noise(0.12), 400, 6000), 0.02), 0.8), (0.03, bits(26, 0.4, 1500, 4200, seed=2), 0.5)), 0.7)
save('gun_head', mix((0, sine(300, 80, 0.2, 0.05), 1), (0, decay(band(noise(0.2), 600, 9000), 0.035), 0.9), (0.02, bits(40, 0.5, 2200, 6000, seed=3), 0.5), (0.05, bell(1318.5, 0.6, 0.14), 0.5), (0.13, bell(1975.5, 0.7, 0.18), 0.6)), 0.8)
cock = lambda k: mix((0, decay(band(noise(0.05), 900, 6000), 0.008), 1), (0, clap(1700 * k), 0.6), (0.035, clap(1250 * k), 0.7))
stab = lambda ms, d, cut=2600: sum(saw(hz(m), d, cut) for m in ms) * np.exp(-T(d) / (d * 0.45))
save('gun_start', mix((0, cock(1), 0.9), (0.15, cock(1.25), 1), (0.34, stab((40, 52, 59, 64), 0.7), 0.4), (0.34, bang(120, 0.6, 0.4, 0.05), 0.5), (0.34, bell(hz(76), 0.7, 0.2), 0.3)), 0.75)
save('gun_boss', mix(*[(t, stab(ms, d, 1500), 0.5) for t, ms, d in ((0, (40, 47, 52), 0.24), (0.26, (40, 47, 52), 0.24), (0.52, (41, 48, 53), 0.9))], *[(t, drum(110, 45, 0.5, 0.13), 0.9) for t in (0, 0.26, 0.52)]), 0.8)
save('gun_win', mix(*[(t, stab(ms, d, 3400), 0.4) for t, ms, d in ((0, (52, 64, 68, 71), 0.18), (0.16, (52, 64, 68, 71), 0.18), (0.32, (57, 64, 69, 73), 0.25), (0.54, (59, 66, 71, 75), 0.25), (0.78, (64, 68, 71, 76, 80), 0.9))], (0.78, decay(band(noise(0.9), 3000, 10000), 0.3), 0.3), (0.78, bell(hz(88), 0.9, 0.3), 0.35)), 0.75)

# ---------------------------------------------------------------- Cổ trang
PENTA = [62, 64, 67, 69, 71]                                        # D E G A B
run = lambda ms, step, k=1.0, d=1.2: [(i * step, zither(m, d), k * (0.7 + 0.3 * i / len(ms))) for i, m in enumerate(ms)]
later = lambda t, parts: [(t + a, s, k) for a, s, k in parts]
save('bow_hit', mix((0, clap(620), 1), (0, sine(210, 95, 0.18, 0.05), 1), (0.03, bits(18, 0.35, 700, 2000, 0.018, 4), 0.5)), 0.7)
save('bow_head', mix((0, clap(700), 0.9), (0, drum(150, 70, 0.4, 0.1), 0.8), (0.02, gong(392, 1.0, 0.35), 0.28), *later(0.06, run([74, 76, 79, 81, 83, 86], 0.045, 0.6, 0.8))), 0.78)
save('bow_start', mix((0, drum(110, 52, 0.7, 0.2), 1), (0.24, drum(110, 52, 0.7, 0.2), 1), (0.48, drum(100, 44, 1.0, 0.28), 1.2), (0.48, gong(196, 1.8, 0.7), 0.35), *later(0.56, run([62, 64, 67, 69, 71, 74, 76, 79], 0.055, 0.6))), 0.8)
save('bow_boss', mix(*[(0.62 * (1 - (1 - i / 11) ** 0.7), drum(125, 60, 0.4, 0.1), 0.35 + 0.05 * i) for i in range(11)], (0.7, drum(95, 38, 1.2, 0.34), 1.3), (0.7, gong(130.8, 2.0, 0.9), 0.55)), 0.85)
save('bow_win', mix(*run([62, 67, 69, 71, 74, 76, 79, 81, 83, 86], 0.06, 0.7), (0.62, drum(110, 50, 0.7, 0.2), 0.9), (0.62, gong(293.7, 1.6, 0.6), 0.3), (0.62, flute(86, 0.9, 0.08, -2), 0.22)), 0.78)

# ---------------------------------------------------------------- Nhật Bản
save('nin_hit', mix((0, whoosh(0.09, 2000, 8000), 0.8), (0.03, clap(1300), 1), (0.03, sine(230, 110, 0.15, 0.04), 0.9), (0.06, bits(18, 0.32, 1200, 3200, 0.014, 5), 0.45)), 0.7)
save('nin_head', mix((0, shing(0.5), 0.45), (0.02, drum(140, 62, 0.5, 0.13), 1), (0.05, clap(1500), 0.6), *later(0.08, run([81, 82, 86, 87, 91], 0.05, 0.6, 0.8))), 0.78)
save('nin_start', mix((0, clap(1250), 1), (0.3, clap(1250), 1), (0.52, drum(105, 48, 0.9, 0.24), 1.2), (0.52, shing(0.6, 0.9), 0.25), *later(0.6, run([74, 70, 69, 67, 63, 62], 0.075, 0.7)), (1.1, flute(74, 0.8, 0.25, -1.5), 0.3)), 0.8)
save('nin_boss', mix(*[(t, drum(115, 50, 0.6, 0.17), k) for t, k in ((0, 1), (0.2, 0.6), (0.3, 0.7), (0.4, 1), (0.6, 0.6), (0.7, 0.8), (0.82, 1.5))], (0.82, gong(110, 1.5, 0.6), 0.3), (0.5, flute(75, 1.2, 0.4, -4, 4.2), 0.45)), 0.85)
save('nin_win', mix(*run([62, 63, 67, 69, 70, 74, 75, 79, 81, 86], 0.055, 0.7), (0.58, drum(105, 46, 0.8, 0.22), 1), (0.58, shing(0.7), 0.2), (0.6, zither(74, 1.2), 0.6), (0.6, zither(81, 1.2), 0.5), (0.78, clap(1250), 0.6)), 0.78)


# ---------------------------------------------------------------- music: tails wrap around, no gap at the loop point
class Loop:
    def __init__(self, bpm, bars=8): self.b = 60 / bpm; self.n = int(round(self.b * 4 * bars * SR)); self.buf = np.zeros(self.n)
    def put(self, bar, beat, s, k):
        i = int((bar * 4 + beat) * self.b * SR); np.add.at(self.buf, (i + np.arange(len(s))) % self.n, s * k)
    def tap(self, delay, k):
        d = int(delay * self.b * SR); self.buf = self.buf + np.roll(self.buf, d) * k + np.roll(self.buf, 2 * d) * k * k


def music_gun():
    L = Loop(112); kick = drum(130, 45, 0.3, 0.08, 0.2); snare = mix((0, decay(band(noise(0.2), 900, 7000), 0.05), 1), (0, sine(210, 160, 0.12, 0.04), 0.7)); hat = decay(band(noise(0.06), 6000, 10500), 0.012); opn = decay(band(noise(0.2), 5500, 10500), 0.05)
    roots = [40, 40, 43, 45, 40, 40, 36, 38]; chords = [(64, 67, 71), (64, 67, 71), (62, 67, 71), (64, 69, 72), (64, 67, 71), (64, 67, 74), (64, 67, 72), (62, 66, 69)]
    lead = {1: [(0.5, 76), (1, 79), (1.5, 76), (2.5, 74)], 3: [(0, 72), (0.75, 74), (1.5, 76), (3, 69)], 5: [(0.5, 76), (1, 79), (1.5, 83), (2.5, 81)], 7: [(0, 78), (0.75, 74), (1.5, 69), (2.5, 74), (3, 75)]}
    for b in range(8):
        for q in (0, 1.75, 2.5) if b % 2 == 0 else (0, 0.75, 2.5, 3.5): L.put(b, q, kick, 0.75)
        for q in (1, 3): L.put(b, q, snare, 0.32)
        for i in range(8): L.put(b, i * 0.5, opn if i == 7 and b % 4 == 3 else hat, 0.1 if i % 2 == 0 else 0.15)
        for q, o, d in ((0, 0, 0.3), (0.75, 0, 0.18), (1.5, 12, 0.18), (2, 0, 0.3), (2.75, 7, 0.18), (3.25, 10, 0.18), (3.5, 12, 0.18)):
            s = saw(hz(roots[b] + o), d, 700); L.put(b, q, s * np.exp(-T(d) / (d * 0.7)) * np.minimum(1, T(d) / 0.004), 0.36)
        for q in (0.5, 2.25): L.put(b, q, stab(chords[b], 0.22, 1900), 0.06)
        for q, m in lead.get(b, []): L.put(b, q, saw(hz(m), 0.3, 2600) * np.exp(-T(0.3) / 0.13), 0.13)
    return L.buf


def music_bow():
    L = Loop(92); big = drum(100, 46, 0.7, 0.2, 0.25); rim = clap(900)
    bass = [38, 43, 45, 38, 43, 40, 45, 38]
    arp = [(50, 57, 62, 64), (55, 59, 62, 67), (57, 62, 64, 69), (50, 57, 62, 69), (55, 59, 67, 71), (52, 59, 64, 67), (57, 64, 69, 71), (50, 57, 62, 74)]
    song = [[(0, 74, 1.5), (1.5, 76, 0.5), (2, 79, 2)], [(0, 76, 1), (1, 74, 1), (2, 71, 2)], [(0, 69, 1), (1, 71, 0.5), (1.5, 74, 0.5), (2, 76, 2)], [(0, 74, 3)],
            [(0, 79, 1.5), (1.5, 81, 0.5), (2, 83, 2)], [(0, 81, 1), (1, 79, 1), (2, 76, 2)], [(0, 74, 0.5), (0.5, 76, 0.5), (1, 79, 1), (2, 76, 1), (3, 71, 1)], [(0, 74, 3)]]
    for b in range(8):
        L.put(b, 0, big, 0.6); L.put(b, 2.5, big, 0.32); L.put(b, 3, big, 0.4)
        for q in (1, 2, 3.5): L.put(b, q, rim, 0.09)
        L.put(b, 0, zither(bass[b], 2.2), 0.42)
        for i, k in enumerate((0, 1, 2, 3, 2, 1, 2, 3)): L.put(b, i * 0.5, zither(arp[b][k], 1.2), 0.16 if i % 2 == 0 else 0.12)
        for q, m, d in song[b]: L.put(b, q, flute(m, d * L.b * 0.96, 0.1, -1 if d > 1 else 0), 0.105)
        if b in (3, 7):
            for i, m in enumerate((74, 76, 79, 81, 83, 86, 88, 91)): L.put(b, 3 + i * 0.12, zither(m, 0.9), 0.13)
    L.put(0, 0, gong(196, 3.0, 1.1), 0.07); L.tap(0.75, 0.16)
    return L.buf


def music_nin():
    L = Loop(100); tai = drum(98, 44, 0.8, 0.22, 0.3); small = drum(210, 130, 0.25, 0.06, 0.4); ki = clap(1450)
    bass = [38, 38, 43, 45, 38, 39, 43, 45]
    koto = [[(0, 74), (0.5, 75), (1, 74), (1.5, 70), (2, 69), (3, 67)], [(0, 69), (0.5, 70), (1, 69), (2, 62), (2.5, 63), (3, 67)], [(0, 67), (0.75, 69), (1.5, 70), (2, 74), (3, 75)], [(0, 74), (0.5, 70), (1, 69), (2, 69), (3, 69)],
            [(0, 81), (0.5, 82), (1, 81), (1.5, 79), (2, 75), (3, 74)], [(0, 75), (0.5, 74), (1, 70), (2, 67), (2.5, 69), (3, 70)], [(0, 67), (0.5, 69), (1, 70), (1.5, 74), (2, 75), (2.5, 79), (3, 81)], [(0, 74), (1, 70), (1.5, 69), (2, 62)]]
    wind = {1: [(0, 81, 2.5), (2.75, 82, 1)], 3: [(0.5, 81, 1.2), (2, 79, 1.6)], 5: [(0, 87, 1.5), (1.75, 86, 2)], 7: [(0, 86, 3.2)]}
    for b in range(8):
        for q, k in ((0, 0.62), (1.5, 0.3), (2, 0.5), (3.5, 0.3)): L.put(b, q, tai, k)
        for q, k in ((0.75, 0.1), (1, 0.16), (2.75, 0.1), (3, 0.16), (3.25, 0.1)): L.put(b, q, small, k)
        L.put(b, 1, ki, 0.08); L.put(b, 3, ki, 0.08)
        L.put(b, 0, zither(bass[b], 2.0), 0.4); L.put(b, 2, zither(bass[b] + 7 if b % 3 else bass[b] + 12, 1.6), 0.26)
        for q, m in koto[b]: L.put(b, q, zither(m, 1.3, 0.0 if q else 0.35), 0.24)
        for q, m, d in wind.get(b, []): L.put(b, q, flute(m, d * L.b, 0.28, -1.4, 4.6), 0.075)
    L.tap(0.5, 0.15)
    return L.buf


save('gun_music', music_gun(), 0.62, True)
save('bow_music', music_bow(), 0.62, True)
save('nin_music', music_nin(), 0.62, True)
# added later, at the end: the random numbers of the sounds above stay the same
save('shot_shotgun', mix((0, bang(125, 1.5, 0.7, 0.13, 38), 1), (0.012, bang(160, 0.9, 0.4, 0.08), 0.6), (0.3, cock(0.8), 0.32), (0.4, cock(0.95), 0.36)), 0.92)
save('shot_spear', mix((0, whoosh(0.34, 350, 2600), 1), (0.02, sine(150, 85, 0.16, 0.05), 0.45), (0.04, whoosh(0.22, 1500, 5000), 0.35)), 0.65)
print('ok', OUT, len(os.listdir(OUT)))
