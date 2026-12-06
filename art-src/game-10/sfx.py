"""Synthesize Bắn Thiên Hà / Galaxy Shooter (game-10) sound effects (original). 44.1 kHz mono 16-bit WAV
-> app/assets/games/game-10/sounds
shoot      : player shot (soft short "pew", played quietly 4 times a second)
hit        : an enemy is hit but not destroyed (short metallic tick)
boom       : enemy destroyed (noise burst + falling tone + sparkle)
rock_hit   : meteor hit (dull knock)
rock_break : meteor breaks (crumbly crunch)
iron_hit   : iron meteor hit (metal clank)
bump       : two meteors bounce off each other (low thud)
hurt       : the player loses 50 % health (buzz + drop)
die        : the player's ship is destroyed (long boom)
pickup     : ammo crate (+100): reload clicks + rising chime
shield     : shield on: rising shimmer
heal       : heal +50 %: warm two-note chime
empty      : out of ammo (dry click-click)
levelup    : "LÊN TRÌNH!" (bright 3-note arpeggio)
warn       : meteor shower warning (two alarm blips)
start      : round starts (quick rising sweep)
button     : short click
Run: python3 art-src/game-10/sfx.py   (standard library only)
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-10/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(10)


def write(name, s, level=0.8):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def n(sec): return int(SR * sec)


def env(i, total, a=0.004, r=None):
    t = i / SR
    T = total / SR
    if t < a: return t / a
    if r is None: return max(0.0, 1 - (t - a) / max(1e-6, T - a))
    return math.exp(-(t - a) / r)


def tone(sec, f0, f1=None, wave_='sine', a=0.004, r=None, vib=0.0):
    f1 = f0 if f1 is None else f1
    out, ph, N = [], 0.0, n(sec)
    for i in range(N):
        k = i / max(1, N - 1)
        f = f0 * (f1 / f0) ** k if f0 > 0 and f1 > 0 else f0 + (f1 - f0) * k
        f *= 1 + vib * math.sin(2 * math.pi * 6 * i / SR)
        ph += 2 * math.pi * f / SR
        if wave_ == 'sine': v = math.sin(ph)
        elif wave_ == 'square': v = 1.0 if math.sin(ph) >= 0 else -1.0
        elif wave_ == 'tri': v = 2 / math.pi * math.asin(math.sin(ph))
        else: v = 2 * ((ph / (2 * math.pi)) % 1) - 1
        out.append(v * env(i, N, a, r))
    return out


def noise(sec, a=0.002, r=None, lp=0.0):
    out, y, N = [], 0.0, n(sec)
    for i in range(N):
        x = random.uniform(-1, 1)
        y = lp * y + (1 - lp) * x
        out.append(y * env(i, N, a, r))
    return out


def mix(*parts):
    L = max(len(p) for p, _, _ in parts)
    out = [0.0] * L
    for p, gain, off in parts:
        o = n(off)
        for i, v in enumerate(p):
            if o + i < len(out): out[o + i] += v * gain
            else: out.append(v * gain)
    return out


def cat(*parts):
    out = []
    for p in parts: out += p
    return out


def silence(sec): return [0.0] * n(sec)


# player shot: quick falling square-ish chirp, very short
write('shoot', mix((tone(0.07, 1500, 700, 'tri', r=0.03), 1, 0), (noise(0.02, r=0.006, lp=0.3), 0.25, 0)), 0.55)
write('hit', mix((tone(0.05, 2400, 1800, 'square', r=0.015), 0.5, 0), (noise(0.03, r=0.008, lp=0.2), 0.6, 0)), 0.6)
sp = mix(*[(tone(0.08, f, f, 'sine', r=0.03), 0.35, d) for f, d in ((2093, 0.06), (2637, 0.1), (3136, 0.14))])
write('boom', mix((noise(0.45, r=0.12, lp=0.6), 1, 0), (tone(0.35, 220, 60, 'sine', r=0.12), 0.9, 0), (sp, 0.5, 0)), 0.85)
write('rock_hit', mix((noise(0.08, r=0.02, lp=0.85), 1, 0), (tone(0.08, 160, 110, 'sine', r=0.03), 0.8, 0)), 0.6)
write('rock_break', mix((noise(0.35, r=0.09, lp=0.75), 1, 0), (noise(0.25, r=0.05, lp=0.3), 0.5, 0.04),
                        (tone(0.2, 120, 60, 'sine', r=0.07), 0.8, 0)), 0.8)
write('iron_hit', mix((tone(0.25, 1250, 1240, 'sine', r=0.06), 0.6, 0), (tone(0.25, 1870, 1860, 'sine', r=0.04), 0.4, 0),
                      (noise(0.04, r=0.01, lp=0.1), 0.6, 0)), 0.6)
write('bump', mix((tone(0.18, 140, 70, 'sine', r=0.05), 1, 0), (noise(0.06, r=0.02, lp=0.9), 0.6, 0)), 0.7)
write('hurt', mix((tone(0.32, 330, 110, 'square', r=0.12), 0.6, 0), (noise(0.2, r=0.06, lp=0.5), 0.7, 0)), 0.85)
write('die', mix((noise(1.1, r=0.35, lp=0.7), 1, 0), (tone(0.9, 300, 40, 'saw', r=0.3), 0.6, 0),
                 (noise(0.5, r=0.12, lp=0.4), 0.6, 0.15), (tone(0.6, 110, 50, 'sine', r=0.25), 0.8, 0.05)), 0.9)
clicks = mix((noise(0.03, r=0.006, lp=0.1), 1, 0), (noise(0.03, r=0.006, lp=0.1), 1, 0.07))
write('pickup', mix((clicks, 0.5, 0), (tone(0.12, 880, 880, 'tri', r=0.06), 0.6, 0.12), (tone(0.18, 1320, 1320, 'tri', r=0.08), 0.6, 0.2)), 0.7)
write('shield', mix((tone(0.5, 400, 1600, 'sine', r=0.25, vib=0.02), 0.7, 0), (tone(0.5, 800, 3200, 'sine', r=0.2), 0.3, 0.02)), 0.6)
write('heal', mix((tone(0.25, 659, 659, 'sine', r=0.12), 0.7, 0), (tone(0.35, 988, 988, 'sine', r=0.16), 0.7, 0.12)), 0.65)
write('empty', mix((noise(0.025, r=0.005, lp=0.05), 1, 0), (noise(0.025, r=0.005, lp=0.05), 1, 0.1)), 0.5)
arp = [(523, 0), (659, 0.08), (784, 0.16), (1047, 0.24)]
write('levelup', mix(*[(tone(0.28, f, f, 'tri', r=0.12), 0.6, d) for f, d in arp], *[(tone(0.28, f * 2, f * 2, 'sine', r=0.08), 0.2, d) for f, d in arp]), 0.75)
write('warn', cat(tone(0.14, 880, 660, 'square', r=0.08), silence(0.06), tone(0.14, 880, 660, 'square', r=0.08)), 0.5)
write('start', mix((tone(0.4, 200, 1200, 'saw', r=0.2), 0.4, 0), (tone(0.4, 300, 1800, 'tri', r=0.18), 0.5, 0)), 0.6)
write('button', mix((tone(0.04, 1100, 900, 'tri', r=0.012), 1, 0), (noise(0.015, r=0.004, lp=0.2), 0.3, 0)), 0.55)
print('ok', sorted(os.listdir(OUT)))
