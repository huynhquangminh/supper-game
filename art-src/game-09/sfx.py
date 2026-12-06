"""Synthesize Né Gai / Spike Dodge (game-09) sound effects (original). 44.1 kHz mono 16-bit WAV
-> app/assets/games/game-09/sounds
jump   : tap = jump (short springy chirp up)
star   : star taken (+2): two-note sparkle
warn   : something is about to come in (the red "!"): two short soft blips
drop   : a falling ball hits the floor (soft thud)
die    : the player is hit (thud + crunch + falling tone)
start  : round starts (quick rising sweep)
button : short click
bounce_0..2 : a ball lands on the floor (rubbery 'bonk'; 0 = big/low ... 2 = small/high)
clank  : a spike ball lands (metal clank + thud)
roll   : the spike wheel comes in (short low rumble)
shield_in  : a shield item appears (soft rising chime)
shield_up  : shield taken: bright shimmering sweep up
shield_off : shield ends: short falling blip
Run: python3 art-src/game-09/sfx.py   (standard library only)
"""
import math, os, random, struct, wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/assets/games/game-09/sounds')
os.makedirs(OUT, exist_ok=True)
random.seed(9)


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


write('jump', mix((tone(330, 0.13, 760, 1.6, ((1, 1), (2, 0.25))), 0, 1.0), (noise(0.04, 3, 0.3), 0, 0.15)), 0.6)
write('star', mix((tone(1320, 0.14, None, 2.2, ((1, 1), (2, 0.3), (3, 0.1))), 0, 1.0),
                  (tone(1760, 0.28, None, 2.5, ((1, 1), (2, 0.3), (3, 0.1))), 0.08, 1.0)), 0.6)
write('warn', mix((tone(880, 0.07, None, 1.2, ((1, 1), (3, 0.2))), 0, 1.0),
                  (tone(880, 0.07, None, 1.2, ((1, 1), (3, 0.2))), 0.12, 1.0)), 0.4)
write('drop', mix((tone(140, 0.18, 60, 2.5), 0, 1.0), (noise(0.06, 3, 0.85), 0, 0.5)), 0.55)
write('die', mix((tone(180, 0.35, 45, 2.0, ((1, 1), (2, 0.4))), 0, 1.0), (noise(0.25, 2.5, 0.6), 0, 0.9),
                 (tone(600, 0.45, 150, 1.5, ((1, 0.6), (2, 0.2))), 0.08, 0.6)), 0.85)
write('start', mix((tone(300, 0.22, 900, 1.2, ((1, 1), (2, 0.3))), 0, 1.0), (tone(1200, 0.12, None, 2.0), 0.18, 0.5)), 0.6)
write('button', mix((tone(1000, 0.035, 700, 2.0), 0, 1.0), (noise(0.015, 3, 0.2), 0, 0.3)), 0.5)
# ball bounces: low rubbery bonk, pitch by ball size (big -> low)
for i, f in enumerate((170, 230, 300)):
    write(f'bounce_{i}', mix((tone(f * 1.6, 0.16, f, 2.6, ((1, 1), (2, 0.35))), 0, 1.0), (noise(0.02, 3, 0.4), 0, 0.25)), 0.55)
# spike ball: metal clank (inharmonic partials) + thud
write('clank', mix((tone(520, 0.22, 500, 3.0, ((1, 1), (2.76, 0.5), (5.4, 0.25))), 0, 0.7), (tone(110, 0.12, 60, 2.5), 0, 1.0),
                   (noise(0.05, 3, 0.2), 0, 0.35)), 0.55)
# wheel: short low rumble
write('roll', mix((noise(0.45, 1.2, 0.93), 0, 1.0), (tone(70, 0.45, 55, 1.2), 0, 0.6)), 0.5)
# shield item (user 2026-11-24)
write('shield_in', mix(*[(tone(f, 0.16, None, 2.4, ((1, 1), (2, 0.2))), i * 0.06, 0.8) for i, f in enumerate((660, 880, 1100))]), 0.35)
write('shield_up', mix((tone(400, 0.35, 1400, 1.4, ((1, 1), (2, 0.4), (3, 0.15))), 0, 1.0),
                       (tone(1760, 0.3, None, 2.2, ((1, 1), (2, 0.3))), 0.18, 0.6), (noise(0.25, 2.0, 0.2), 0.05, 0.12)), 0.6)
write('shield_off', mix((tone(900, 0.2, 300, 1.8, ((1, 1), (2, 0.25))), 0, 1.0)), 0.45)
print('ok', OUT)
