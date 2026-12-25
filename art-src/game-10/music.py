"""Background music for Phi Thuyền (game-10): synthwave in A minor, 16 bars at 126 bpm (30.5 s): warm pad, pulsing bass, arpeggio with echo,
light four-on-the-floor drums; a lead melody comes in for the second half.
Original composition, synthesized here (no samples). 22.05 kHz mono 16-bit WAV, seamless loop -> sounds/music.wav.
Needs numpy. Usage: python3 music.py [app_dir]
"""
import os, sys, wave
import numpy as np

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-10/sounds')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(10)
BEAT = 60 / 126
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


# chords: bass root + pad notes. A part (bars 1-8) floats, B part (bars 9-16) has the lead.
A = [(45, (57, 60, 64, 71)), (41, (57, 60, 65, 67)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 69))]
B = [(45, (57, 60, 64, 67)), (41, (57, 60, 65, 69)), (38, (57, 62, 65, 69)), (40, (56, 59, 64, 71))]
CH = A + A + B + B
pad, bass, arp, lead, dr, hats = (bus() for _ in range(6))
duck = np.ones(TOTAL)
for b, (root, ch) in enumerate(CH):
    t0 = b * 4
    for m in ch:
        s = osc(hz(m), 4.1 * BEAT, 'saw', 1100, det=0.004)
        put(pad, t0, s * env(len(s), 0.25, r=0.25))
    # bass: off-beat eighths, octave jump at the end of the bar
    for i, o in enumerate((0, 0, 12, 0, 0, 12, 0, 12)):
        s = osc(hz(root + o), 0.46 * BEAT, 'saw', 750)
        put(bass, t0 + i * 0.5, s * env(len(s), 0.004, 0.16), 1.0 if i % 2 else 0.75)
    # arpeggio: sixteenths up and down over two octaves
    seq = list(ch) + [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12]
    for i in range(16):
        s = osc(hz(seq[(i * 3) % 8] + 12), 0.2, 'square', 3200)
        put(arp, t0 + i * 0.25, s * env(len(s), 0.002, 0.07), 1.0 if i % 4 == 0 else 0.65)
    for q in range(4):
        if b >= 2:
            put(dr, t0 + q, kick(), 1.0)
            i0 = int((t0 + q) * BEAT * SR); n = int(0.24 * SR)
            duck[(i0 + np.arange(n)) % TOTAL] = 0.45 + 0.55 * (np.arange(n) / n) ** 0.7
        if q % 2 and b >= 4:
            put(dr, t0 + q, snare(0.08), 0.6)
        put(hats, t0 + q + 0.5, hat(0.035), 0.9)
        put(hats, t0 + q + 0.25, hat(), 0.35); put(hats, t0 + q + 0.75, hat(), 0.45)
    if b in (7, 15):
        for i, q in enumerate((3, 3.25, 3.5, 3.75)):
            put(dr, t0 + q, snare(0.05), 0.3 + 0.12 * i)
# lead (B part): (bar, beat, note, length in beats)
LEAD = [(8, 0, 76, 1.5), (8, 1.5, 74, .5), (8, 2, 72, 1), (8, 3, 71, 1), (9, 0, 72, 2.5), (9, 2.5, 69, .5), (9, 3, 72, 1),
        (10, 0, 74, 1.5), (10, 1.5, 72, .5), (10, 2, 69, 1), (10, 3, 74, 1), (11, 0, 71, 3), (11, 3, 68, 1),
        (12, 0, 76, 1.5), (12, 1.5, 79, .5), (12, 2, 76, 1), (12, 3, 74, 1), (13, 0, 77, 2), (13, 2, 76, 1), (13, 3, 72, 1),
        (14, 0, 74, 1), (14, 1, 77, 1), (14, 2, 81, 1.5), (14, 3.5, 77, .5), (15, 0, 76, 2), (15, 2, 80, 1), (15, 3, 83, 1)]
for b, q, m, l in LEAD:
    s = osc(hz(m), l * BEAT + 0.08, 'saw', 2400, vib=0.006, det=0.003)
    put(lead, b * 4 + q, s * env(len(s), 0.015, r=0.08))
pad, bass = pad * duck, bass * duck
mix = (level(pad, .085) + level(bass, .15) + level(arp, .055) + level(echo(arp, 0.75, 0.45), .03) + level(lead, .1)
       + level(echo(lead, 0.75, 0.4), .035) + level(reverb(pad + arp * 2 + lead, 1.8), .035) + level(dr, .16) + level(hats, .03))
save(mix)
