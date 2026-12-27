"""Background music for Tí Rơi Tháp (game-04): light chiptune loop in F major, 16 bars at 100 bpm (38.4 s).
Soft triangle bass, music-box arpeggio, gentle pulse lead (second half), small kick + shaker. Kept quiet and airy
so the falling / landing sound effects stay on top (user 2026-12-27: "nhạc nền nhẹ khi chơi").
Original composition, synthesized here (no samples). 22.05 kHz mono 16-bit WAV, seamless loop -> sounds/music.wav.
Helpers copied from art-src/game-15/music.py. Needs numpy. Usage: python3 music.py [app_dir]
"""
import os, sys, wave
import numpy as np

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-04/sounds')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(4)
BEAT = 60 / 100
BARS = 16
TOTAL = int(round(BEAT * 4 * BARS * SR))


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def bus():
    return np.zeros(TOTAL)


def put(b, beat, s, k=1.0):
    """Add a sound at a beat; tails wrap round to the start, so the loop has no seam."""
    i = int(round(beat * BEAT * SR)) % TOTAL
    np.add.at(b, (i + np.arange(len(s))) % TOTAL, s * k)


def env(n, a, d=None, r=0.02):
    """Attack a (s), exponential decay time d (s, None = hold), release r (s)."""
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if d:
        e = e * np.exp(-t / d)
    return e * np.minimum(1, (n - np.arange(n)) / (r * SR))


def osc(f, dur, kind='saw', cut=2500, vib=0.0, det=0.0):
    """Band-limited saw / square / triangle with a soft low-pass at `cut` Hz."""
    n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for d in ((-det, det) if det else (0.0,)):
        fd = f * (1 + d)
        ph = 2 * np.pi * fd * t + (vib * fd / 5.5) * -np.cos(2 * np.pi * 5.5 * t) + rng.random() * 6
        for h in range(1, int(min(SR * 0.45, cut * 3) / fd) + 1):
            if kind != 'saw' and h % 2 == 0:
                continue
            a = 1 / h if kind != 'tri' else (-1) ** (h // 2) / h ** 2
            out += np.sin(ph * h) * a / (1 + (h * fd / cut) ** 4) ** 0.5
    return out


def band(s, lo, hi):
    """Circular band-pass (FFT)."""
    F = np.fft.rfft(s); fr = np.fft.rfftfreq(len(s), 1 / SR)
    F *= 1 / (1 + (fr / hi) ** 6) ** 0.5
    if lo:
        F *= (fr / lo) ** 3 / (1 + (fr / lo) ** 6) ** 0.5
    return np.fft.irfft(F, len(s))


def noise(dur, lo, hi):
    return band(rng.standard_normal(int(dur * SR)), lo, hi)


def echo(b, beats, fb=0.4, times=4):
    return sum(np.roll(b, int(round(beats * BEAT * SR * i))) * fb ** i for i in range(1, times + 1))


def reverb(b, sec=1.2, lo=300, hi=4500):
    """Circular convolution with a decaying noise tail."""
    n = int(sec * SR); ir = np.zeros(TOTAL)
    ir[:n] = noise(sec, lo, hi) * np.exp(-np.arange(n) / SR / (sec / 5))
    ir /= np.sqrt((ir ** 2).sum())
    return np.fft.irfft(np.fft.rfft(b) * np.fft.rfft(ir), TOTAL)


def kick(f0=120, f1=45, dur=0.22, d=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.025)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, d) + 0.12 * np.pad(noise(0.012, 800, 6000), (0, n - int(0.012 * SR)))


def snare(d=0.07, body=190):
    n = int(0.22 * SR); t = np.arange(n) / SR
    return noise(0.22, 900, 8000) * env(n, 0.001, d) * 0.5 + np.sin(2 * np.pi * body * t) * env(n, 0.001, 0.05) * 0.6


def hat(d=0.02):
    n = int(0.12 * SR)
    return noise(0.12, 5500, 10500) * env(n, 0.001, d)


def level(b, rms):
    """Scale a bus to a given loudness (RMS over the loud parts), so the mix is set by numbers."""
    a = np.abs(b); on = a > a.max() * 0.02
    return b * rms / np.sqrt((b[on] ** 2).mean())


def save(mix, peak=0.72):
    mix = band(mix, 45, 9500)
    mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * 1.1)      # gentle glue, no clipping
    mix *= peak / np.abs(mix).max()
    with wave.open(os.path.join(OUT, 'music.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype('<i2').tobytes())
    print('ok', OUT, round(TOTAL / SR, 2), 's')



# F major: F - Dm - Bb - C, twice; then Bb - C - Am - Dm, Bb - C - F - F
ROOTS = [41, 38, 46, 48, 41, 38, 46, 48, 46, 48, 45, 38, 46, 48, 41, 41]
CHORDS = {41: (65, 69, 72), 38: (62, 65, 69), 46: (62, 65, 70), 48: (64, 67, 72), 45: (64, 69, 72)}
bass, arp, lead, dr, shk = (bus() for _ in range(5))
for b, root in enumerate(ROOTS):
    t0 = b * 4; ch = CHORDS[root]
    # triangle bass: root on 1, fifth on 3, little pickup on 4+
    for q, d, l in ((0, 0, 1.6), (2, 7, 1.2), (3.5, 12, 0.4)):
        s = osc(hz(root + d), l * BEAT, 'tri', 900)
        put(bass, t0 + q, s * env(len(s), 0.005, 0.5, 0.05), 1.0 if q == 0 else 0.7)
    # music-box arpeggio in eighths, up then down
    pat = [ch[0], ch[1], ch[2], ch[1] + 12 if b % 2 else ch[2] + 5, ch[2], ch[1], ch[0] + 12, ch[1]]
    for i, m in enumerate(pat):
        s = osc(hz(m + 12), 0.45, 'tri', 3500) + 0.25 * osc(hz(m + 24), 0.45, 'tri', 4000)
        put(arp, t0 + i * 0.5, s * env(len(s), 0.002, 0.16, 0.05), 0.9 if i % 2 == 0 else 0.65)
    # soft kick on 1 and 3, shaker on the off-beats
    for q in (0, 2):
        put(dr, t0 + q, kick(95, 48, 0.2, 0.07))
    for i in range(8):
        put(shk, t0 + i * 0.5 + 0.25, hat(0.012), 0.5 + 0.2 * (i % 2))
# gentle pulse lead in the second half (bars 8-15)
LEAD = [(8, 0, 74, 1), (8, 1, 72, .5), (8, 1.5, 70, .5), (8, 2, 69, 2),
        (9, 0, 67, 1), (9, 1, 69, 1), (9, 2, 72, 2),
        (10, 0, 72, 1), (10, 1, 69, .5), (10, 1.5, 72, .5), (10, 2, 76, 2),
        (11, 0, 74, 1.5), (11, 1.5, 72, .5), (11, 2, 69, 2),
        (12, 0, 74, 1), (12, 1, 77, 1), (12, 2, 74, 1), (12, 3, 70, 1),
        (13, 0, 72, 1), (13, 1, 76, 1), (13, 2, 79, 2),
        (14, 0, 77, 1.5), (14, 1.5, 76, .5), (14, 2, 72, 2),
        (15, 0, 69, 1), (15, 1, 72, 1), (15, 2, 77, 2)]
for b, q, m, l in LEAD:
    s = osc(hz(m), l * BEAT * 0.9, 'square', 1500, vib=0.004)
    put(lead, b * 4 + q, s * env(len(s), 0.015, 0.7, 0.06))
mix = (level(bass, .15) + level(arp, .07) + level(echo(arp, 0.75, 0.3, 3), .02) + level(lead, .06)
       + level(reverb(arp + lead, 1.4), .03) + level(dr, .10) + level(shk, .018))
save(mix)
