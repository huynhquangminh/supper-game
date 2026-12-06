"""Synthesize Lăn Bi / Tilt Maze (game-08) sound effects (original). 44.1 kHz mono 16-bit WAV -> app/assets/games/game-08/sounds
roll        : steel ball rolling on a plastic tray, seamless 1.2 s loop (the game changes its volume / pitch with speed)
bump        : ball knocks a plastic wall (short hollow click)
star_silver : silver star (+2): two-note chime
star_gold   : gold star (+4): brighter three-note chime + sparkle
star_bonus  : bonus star (+2): soft rising chime
exit        : ball drops into the exit hole (plunk + falling whistle)
land        : ball lands in the next maze (small bouncing thud)
tick / tock : clock ticking during the last 5 seconds (alternate)
alarm       : time's up: alarm-clock bell ringing
start       : round starts after the 3-2-1
button      : short click
key         : key picked up (keys jingling + bright ding)  [2026-12-04]
unlock      : exit hole unlocks (lock click-clack + rising chime)  [2026-12-04]
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.environ.get('SFX_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-08/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(8)


def write(name, s, level=0.8):
    peak = max(1e-6, max(abs(v) for v in s))
    g = level / peak
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v * g)) * 32767)) for v in s))


def env(i, n, attack=0.004, power=2.0):
    a = int(attack * SR)
    if i < a: return i / max(1, a)
    return (1 - (i - a) / max(1, n - a)) ** power


def tone(f0, dur, f1=None, power=2.0, harm=((1, 1.0),), attack=0.004):
    n = int(dur * SR); out = []; ph = 0.0
    f1 = f0 if f1 is None else f1
    for i in range(n):
        f = f0 * (f1 / f0) ** (i / n)
        ph += 2 * math.pi * f / SR
        out.append(sum(a * math.sin(ph * k) for k, a in harm) * env(i, n, attack, power))
    return out


def noise(dur, power=3.0, lp=0.5):
    n = int(dur * SR); out = []; prev = 0.0
    for i in range(n):
        prev = prev * lp + random.uniform(-1, 1) * (1 - lp)
        out.append(prev * env(i, n, 0.001, power))
    return out


def mix(*tracks):
    n = max(int(o * SR) + len(t) for t, o, _ in tracks)
    out = [0.0] * n
    for t, o, g in tracks:
        s = int(o * SR)
        for i, v in enumerate(t):
            out[s + i] += v * g
    return out


BELL = ((1, 1.0), (2.76, 0.35), (5.4, 0.15))      # metallic partials
CHIME = ((1, 1.0), (2, 0.25), (3, 0.1))

# --- roll: band-limited rumble with slow wobble; the loop is made seamless by a cross-fade
def roll():
    dur, fade = 1.2, 0.15
    n, nf = int(dur * SR), int(fade * SR)
    raw = []
    lp1 = lp2 = 0.0
    for i in range(n + nf):
        x = random.uniform(-1, 1)
        lp1 += (x - lp1) * 0.06          # low-pass: rumble
        lp2 += (lp1 - lp2) * 0.10
        t = i / SR
        wob = 0.75 + 0.25 * math.sin(2 * math.pi * 7.5 * t) + 0.1 * math.sin(2 * math.pi * 13 * t)
        grit = random.uniform(-1, 1) * 0.06 if random.random() < 0.02 else 0.0   # tiny grains of the tray surface
        raw.append((lp2 * 3.0 + grit) * wob)
    out = raw[:n]
    for i in range(nf):                   # end of the extra tail fades into the start
        a = i / nf
        out[i] = raw[i] * a + raw[n + i] * (1 - a)
    return out


write('roll', roll(), 0.7)
write('bump', mix((tone(1850, 0.035, 900, 3.0, ((1, 1.0), (2.3, 0.4)), 0.001), 0, 0.7), (noise(0.03, 4, 0.3), 0, 0.5)), 0.6)
write('star_silver', mix((tone(1318.5, 0.32, None, 2.2, BELL), 0, 0.8), (tone(1975.5, 0.42, None, 2.2, BELL), 0.08, 0.8)), 0.75)
write('star_gold', mix((tone(1046.5, 0.3, None, 2.2, BELL), 0, 0.7), (tone(1568, 0.34, None, 2.2, BELL), 0.07, 0.75),
                       (tone(2093, 0.55, None, 2.0, BELL), 0.14, 0.85),
                       *[(tone(random.uniform(3500, 6000), 0.06, None, 3.0), 0.16 + k * 0.035, 0.25) for k in range(7)]), 0.8)
write('star_bonus', mix((tone(880, 0.3, None, 2.2, CHIME), 0, 0.7), (tone(1108.7, 0.3, None, 2.2, CHIME), 0.07, 0.7),
                        (tone(1318.5, 0.45, None, 2.0, CHIME), 0.14, 0.8)), 0.7)
# exit: hollow plunk, falling whistle, small "ding" of success
write('exit', mix((tone(320, 0.18, 140, 2.5, ((1, 1.0), (1.5, 0.3))), 0, 0.9), (noise(0.06, 4, 0.7), 0, 0.4),
                  (tone(1400, 0.55, 380, 1.5, ((1, 1.0), (2, 0.15)), 0.02), 0.12, 0.45),
                  (tone(1568, 0.5, None, 2.4, BELL), 0.05, 0.35)), 0.8)
# land: thud with two small bounces
write('land', mix((tone(140, 0.16, 70, 2.5, ((1, 1.0), (2, 0.3))), 0, 1.0), (noise(0.05, 4, 0.6), 0, 0.35),
                  (tone(170, 0.08, 90, 2.5), 0.17, 0.45), (tone(190, 0.05, 110, 2.5), 0.27, 0.22)), 0.75)
# clock: dry wooden tick / tock
write('tick', mix((tone(2600, 0.03, 1800, 4.0, ((1, 1.0), (1.6, 0.4)), 0.0005), 0, 0.8), (noise(0.02, 5, 0.2), 0, 0.5)), 0.7)
write('tock', mix((tone(1900, 0.035, 1300, 4.0, ((1, 1.0), (1.6, 0.4)), 0.0005), 0, 0.8), (noise(0.02, 5, 0.3), 0, 0.5)), 0.7)
# alarm: hammer hitting two bells fast (about 24 hits/s), 1.3 s, fading at the end
def alarm():
    dur = 1.3
    n = int(dur * SR)
    out = [0.0] * n
    hit = 1 / 24
    k = 0
    t = 0.0
    while t < dur - 0.05:
        f = 2350 if k % 2 == 0 else 2550
        b = tone(f, 0.12, None, 3.0, BELL, 0.0008)
        s = int(t * SR)
        g = 1.0 if t < 1.0 else (dur - t) / 0.3
        for i, v in enumerate(b):
            if s + i < n: out[s + i] += v * g * 0.6
        k += 1
        t += hit
    return out


write('alarm', alarm(), 0.75)
write('start', mix((tone(523.3, 0.12, None, 2.0, CHIME), 0, 0.6), (tone(784, 0.2, None, 2.0, CHIME), 0.09, 0.7)), 0.65)
write('button', tone(1200, 0.04, 700, 3.0, ((1, 1.0), (2, 0.2)), 0.001), 0.5)
# key (2026-12-04): a ring of keys jingling, then a bright ding
write('key', mix(*[(tone(random.uniform(2600, 4600), 0.07, None, 3.0, BELL, 0.001), t, 0.45)
                   for t in (0, 0.03, 0.07, 0.1, 0.15, 0.19, 0.24)],
                 (tone(1760, 0.45, None, 2.2, BELL), 0.2, 0.8)), 0.75)
# unlock (2026-12-04): click-clack of a padlock, then a rising three-note chime
write('unlock', mix((tone(2200, 0.025, 1500, 4.0, ((1, 1.0), (2.4, 0.5)), 0.0005), 0, 0.8), (noise(0.02, 5, 0.2), 0, 0.6),
                    (tone(1700, 0.03, 1100, 4.0, ((1, 1.0), (2.4, 0.5)), 0.0005), 0.09, 0.9), (noise(0.025, 5, 0.3), 0.09, 0.6),
                    (tone(784, 0.25, None, 2.2, CHIME), 0.18, 0.6), (tone(987.8, 0.25, None, 2.2, CHIME), 0.25, 0.65),
                    (tone(1318.5, 0.5, None, 2.0, CHIME), 0.32, 0.8)), 0.75)
print('ok', OUT)
