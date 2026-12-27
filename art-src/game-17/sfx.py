"""Synthesize Đấu Trường (game-17) sound effects (original). 22.05 kHz mono 16-bit WAV.
hit    : "bịch bịch" (user 2026-12-19): two quick low thuds when a slash hits an enemy
swing  : soft "vút" whoosh (every slash)
smoke  : "phụt" puff (an enemy turns black and dissolves into smoke)
hurt   : dull thump + short low groan (player loses HP)
fight  : short brass horn call (round starts, "ĐẤU!")
button : short click
lose   : falling horn + thud (round over)
pickup : two bright notes (an item is picked up)
block  : short metal ping (Vùng Khiên stops a hit from behind)
cheer  : crowd roar swelling up (high combo, user 2026-12-27)
boo    : low crowd boos (player hit many times)
rage   : rising chime (rage bar full)
spin   : big whoosh + ring (spin slash)
Usage: python3 sfx.py <app_dir>
"""
import math, os, random, struct, sys, wave

SR = 22050
APP = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app')
OUT = os.path.join(APP, 'assets/games/game-17/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(17)


def write(name, s, level=0.75):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def silence(sec):
    return [0.0] * int(sec * SR)


def mix(*parts):
    n = max(len(p) for p in parts)
    return [sum(p[i] for p in parts if i < len(p)) for i in range(n)]


def lowpass(s, k):
    out, y = [], 0.0
    for v in s:
        y += k * (v - y); out.append(y)
    return out


def thud(f0, f1, dur, click=0.35):
    """Low body thud: falling sine + soft noise transient."""
    n = int(dur * SR); out = []; ph = 0.0
    noise = lowpass([random.uniform(-1, 1) for _ in range(n)], 0.25)
    for i in range(n):
        t = i / n
        f = f0 + (f1 - f0) * t ** 0.6
        ph += 2 * math.pi * f / SR
        e = (1 - t) ** 3
        tr = max(0.0, 1 - i / (0.012 * SR))
        out.append(math.sin(ph) * e + noise[i] * click * tr * 3)
    return out


def whoosh(dur, k0, k1, level=1.0):
    n = int(dur * SR); out = []; y = 0.0; y2 = 0.0
    for i in range(n):
        t = i / n
        k = k0 + (k1 - k0) * t
        y += k * (random.uniform(-1, 1) - y)
        y2 += k * (y - y2)
        e = math.sin(math.pi * t) ** 1.5
        out.append((y - y2) * e * level)
    return out


def horn(notes, dur_each, vib=5.0):
    out = []
    for f in notes:
        n = int(dur_each * SR); ph = 0.0
        for i in range(n):
            t = i / n
            ff = f * (1 + 0.006 * math.sin(2 * math.pi * vib * i / SR))
            ph += 2 * math.pi * ff / SR
            e = min(1, i / (0.02 * SR)) * (1 - t) ** 0.4
            v = sum(math.sin(ph * h) / h ** 1.1 for h in range(1, 7))
            out.append(v * e)
    return out


# hit: "bịch bịch"
write('hit', mix(thud(120, 55, 0.11), silence(0.075) + thud(105, 48, 0.12, 0.3)), 0.85)
# swing: "vút"
write('swing', whoosh(0.16, 0.08, 0.45), 0.5)
# smoke: "phụt"
n = int(0.32 * SR)
puff = lowpass([random.uniform(-1, 1) * (1 - i / n) ** 2.2 * min(1, i / (0.01 * SR)) for i in range(n)], 0.18)
write('smoke', mix(puff, [v * 0.4 for v in thud(70, 40, 0.18, 0.1)]), 0.6)
# hurt: thump + groan
gr = []; ph = 0.0; n = int(0.22 * SR)
for i in range(n):
    t = i / n
    ph += 2 * math.pi * (170 - 60 * t) / SR
    gr.append((1 if math.sin(ph) > 0 else -1) * 0.25 * math.sin(math.pi * t))
write('hurt', mix(thud(90, 40, 0.16, 0.5), silence(0.03) + lowpass(gr, 0.2)), 0.8)
# fight: horn call
write('fight', horn([392, 523.25, 659.25], 0.13) + horn([783.99], 0.35), 0.6)
# button
write('button', thud(900, 600, 0.03, 0.2), 0.5)
# lose: falling horn + thud
write('lose', mix(horn([392, 349.23, 293.66], 0.18) + horn([261.63], 0.45), silence(0.9) + thud(80, 35, 0.25, 0.4)), 0.6)
def tone(f, dur, decay=3.0, harm=(1, 0.3, 0.12)):
    n = int(dur * SR)
    return [sum(a * math.sin(2 * math.pi * f * (h + 1) * i / SR) for h, a in enumerate(harm)) * (1 - i / n) ** decay * min(1, i / (0.004 * SR)) for i in range(n)]


# pickup: two bright notes
write('pickup', tone(880, 0.09, 2) + tone(1318.5, 0.18, 2.5), 0.55)
# block: metal ping
write('block', mix(tone(1560, 0.25, 4, (1, 0.5, 0.25, 0.1)), [v * 0.5 for v in thud(300, 200, 0.05, 0.6)]), 0.55)
def crowd(dur, lo, hi, mod_hz, level_curve):
    n = int(dur * SR); out = []; y1 = 0.0; y2 = 0.0
    for i in range(n):
        t = i / n
        y1 += lo * (random.uniform(-1, 1) - y1)
        y2 += hi * (y1 - y2)
        band = y1 - y2
        am = 0.75 + 0.25 * math.sin(2 * math.pi * mod_hz * i / SR + 3 * math.sin(2 * math.pi * 0.7 * i / SR))
        out.append(band * am * level_curve(t))
    return out


# cheer: roar that swells then fades
write('cheer', crowd(1.6, 0.35, 0.05, 6.0, lambda t: min(1, t * 4) * (1 - t) ** 0.8), 0.6)
# boo: low murmured "ooo" (noise + falling low hum)
hum = []; ph = 0.0; n = int(1.3 * SR)
for i in range(n):
    t = i / n; ph += 2 * math.pi * (150 - 40 * t) / SR
    hum.append(math.sin(ph) * 0.35 * min(1, t * 5) * (1 - t))
write('boo', mix(crowd(1.3, 0.12, 0.02, 3.0, lambda t: min(1, t * 5) * (1 - t)), hum), 0.55)
# rage: rising three-note chime
write('rage', tone(660, 0.08, 2) + tone(880, 0.08, 2) + tone(1320, 0.3, 2.5), 0.55)
# spin: long whoosh + low thud
write('spin', mix(whoosh(0.42, 0.05, 0.5, 1.0), [v * 0.6 for v in thud(110, 50, 0.2, 0.3)]), 0.7)
print('ok', OUT)
