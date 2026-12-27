"""Ghép Tranh (game-07) — the 24 pictures redrawn in an illustrator style (user 2026-12-27), same content as before.
Each scene draws on an SVG canvas of its grid's aspect: sq 720x720, p34 600x800, p45 640x800."""
import math
from lib import *


def new(W, H, n):
    return SVG(W, H, seed=n * 7919)


# ---------------------------------------------------------------- shared bits

DH_INK, DH_RED, DH_YEL, DH_GRN, DH_BRN, DH_PAPER = '#1f1a17', '#b8392b', '#e2b046', '#3f7f5a', '#8a5a34', '#f1e3c2'


def dong_ho_paper(c, frame=True):
    """Đông Hồ woodblock look: điệp paper with sparkles + double red frame."""
    W, H = c.W, c.H
    c.rect(0, 0, W, H, c.lin([(0, '#f6ead0'), (1, DH_PAPER)]), None)
    R = c.rnd
    for _ in range(int(W * H / 900)):
        c.circle(R.uniform(0, W), R.uniform(0, H), R.uniform(0.6, 1.6), '#ffffff', None, op=R.uniform(0.3, 0.8))
    for _ in range(int(W * H / 2500)):
        c.circle(R.uniform(0, W), R.uniform(0, H), R.uniform(0.5, 1.2), '#c9b48a', None, op=0.5)
    if frame:
        c.rect(14, 14, W - 28, H - 28, None, DH_RED, 7)
        c.rect(26, 26, W - 52, H - 52, None, DH_RED, 2.2)


def floor_boards(c, y, col='#c9925a'):
    c.rect(0, y, c.W, c.H - y, c.lin([(0, light(col, 0.1)), (1, dark(col, 0.15))]), INK, 2.4)
    for k in range(1, 6):
        yy = y + (c.H - y) * k / 6
        c.line([(0, yy), (c.W, yy)], dark(col, 0.25), 1.4, 0.7)
    R = c.rnd
    for k in range(18):
        xx, yy = R.uniform(0, c.W), y + R.uniform(0, c.H - y)
        c.line([(xx, yy), (xx, yy + (c.H - y) / 6)], dark(col, 0.25), 1.2, 0.5)


# ---------------------------------------------------------------- 01 · Robot Bù Loong (sq)

def p01(c):
    W, H = c.W, c.H
    c.rect(0, 0, W, 470, c.lin([(0, '#5fc2b5'), (1, '#3e9e93')]), None)
    for k in range(9):           # wall planks
        c.line([(0, 52 * k + 20), (W, 52 * k + 20)], '#358a80', 1.4, 0.6)
    # window with sky
    c.rect(430, 60, 220, 170, '#8a5a34', INK, 3, 6)
    c.rect(444, 74, 192, 142, c.lin([(0, '#8fd3ff'), (1, '#d9f1ff')]), INK, 2.2)
    sun(c, 590, 118, 22)
    cloud(c, 500, 160, 0.55)
    c.line([(540, 74), (540, 216)], '#8a5a34', 6)
    c.line([(444, 145), (636, 145)], '#8a5a34', 6)
    # pegboard with tools
    c.rect(60, 70, 300, 170, '#d9b98a', INK, 2.6, 6)
    for i in range(14):
        for j in range(7):
            c.circle(78 + i * 20, 86 + j * 22, 2, '#a88658', None)
    c.limb([(100, 100), (100, 200)], '#9aa3ad', 7)                     # screwdriver
    c.rect(93, 190, 14, 34, '#e8453c', INK, 2, 4)
    c.path('M 160 100 l 14 0 l -3 70 l -8 0 Z', '#9aa3ad', INK, 2)    # wrench
    c.circle(167, 96, 12, None, INK, 4); c.circle(167, 96, 12, None, '#9aa3ad', 2.4)
    c.rect(218, 110, 70, 26, '#7a4e2e', INK, 2, 3)                     # hammer
    c.limb([(253, 136), (253, 214)], '#c98b4e', 8)
    for k, col in enumerate(('#ffd45c', '#5b6ee1', '#2f9e6e')):
        c.circle(318, 110 + k * 36, 13, col, INK, 2)
    # big gear (floating, above robot)
    gx, gy, gr = 120, 330, 46
    teeth = []
    for k in range(24):
        a = k * math.pi / 12
        r = gr if k % 2 == 0 else gr * 0.8
        teeth.append((gx + math.cos(a) * r, gy + math.sin(a) * r))
    c.path(poly(teeth), c.rad([(0, '#ffe27a'), (1, '#e0a020')]), INK, 2.6)
    c.circle(gx, gy, gr * 0.35, '#3e9e93', INK, 2.4)
    floor_boards(c, 470, '#e0a860')
    # workbench shadow + robot
    c.ellipse(360, 640, 130, 22, '#000000', None, op=0.15)
    rx, ry = 360, 640
    for sgn in (-1, 1):                                                 # legs
        c.rect(rx + sgn * 40 - 18, ry - 120, 36, 100, c.lin([(0, '#c4ccd4'), (1, '#8d97a3')], 0, 0, 1, 0), INK, 2.6, 6)
        c.rect(rx + sgn * 40 - 28, ry - 26, 56, 24, '#5a6470', INK, 2.6, 8)
        for k in range(3):
            c.line([(rx + sgn * 40 - 14, ry - 100 + k * 26), (rx + sgn * 40 + 14, ry - 100 + k * 26)], '#6d7782', 2)
    c.rect(rx - 85, ry - 300, 170, 190, c.lin([(0, '#d6dde3'), (1, '#97a2ad')], 0, 0, 1, 0), INK, 3, 16)   # body
    c.rect(rx - 55, ry - 262, 110, 80, '#2f3a46', INK, 2.6, 10)                                       # screen
    for k, col in enumerate(('#ff6b6b', '#ffd45c', '#5be18a')):
        c.circle(rx - 30 + k * 30, ry - 222, 9, col, INK, 2)
    c.path('M %d %d q 20 -16 40 0 q 20 16 40 0' % (rx - 40, ry - 196), None, '#5be1d1', 2.4)
    for bx, by in ((-72, -288), (72, -288), (-72, -124), (72, -124)):
        c.circle(rx + bx, ry + by, 5, '#f0f3f6', INK, 1.8)
    c.rect(rx - 30, ry - 160, 60, 30, '#e8453c', INK, 2.2, 6)
    for k in range(3):
        c.line([(rx - 20 + k * 20, ry - 155), (rx - 20 + k * 20, ry - 135)], '#ffd0c8', 2)
    # arms: left waving up, right holding a bolt
    c.limb([(rx - 85, ry - 270), (rx - 140, ry - 330), (rx - 150, ry - 395)], '#aab4be', 18)
    c.circle(rx - 150, ry - 405, 18, '#c4ccd4', INK, 2.6)
    c.path('M %d %d l -10 -14 M %d %d l 0 -18 M %d %d l 10 -14' % (rx - 160, ry - 418, rx - 150, ry - 420, rx - 140, ry - 418), None, INK, 3)
    c.limb([(rx + 85, ry - 270), (rx + 125, ry - 215), (rx + 135, ry - 160)], '#aab4be', 18)
    c.circle(rx + 136, ry - 150, 18, '#c4ccd4', INK, 2.6)
    c.path('M %d %d l 10 -6 l 10 6 l 0 12 l -10 6 l -10 -6 Z' % (rx + 150, ry - 156), '#ffd45c', INK, 2)
    # head
    c.rect(rx - 14, ry - 322, 28, 26, '#8d97a3', INK, 2.4)
    c.rect(rx - 75, ry - 430, 150, 112, c.lin([(0, '#e2e8ed'), (1, '#a6b0ba')], 0, 0, 1, 0), INK, 3, 22)
    for sgn in (-1, 1):
        c.circle(rx + sgn * 34, ry - 380, 24, '#2f3a46', INK, 2.6)
        c.circle(rx + sgn * 34, ry - 380, 15, c.rad([(0, '#c8fff6'), (1, '#3fd1c1')]), None)
        c.circle(rx + sgn * 34 - 5, ry - 385, 4.5, '#ffffff', None)
        c.rect(rx + sgn * 82 - 8, ry - 395, 16, 34, '#e8453c', INK, 2.2, 5)
    c.rect(rx - 30, ry - 345, 60, 14, '#2f3a46', INK, 2.2, 6)
    for k in range(5):
        c.line([(rx - 22 + k * 11, ry - 345), (rx - 22 + k * 11, ry - 331)], '#9aa3ad', 1.6)
    c.line([(rx, ry - 430), (rx, ry - 470)], INK, 3)
    c.circle(rx, ry - 476, 9, c.rad([(0, '#fff3a0'), (1, '#ff6b6b')]), INK, 2.2)
    # toolbox + cat
    c.rect(70, 560, 150, 80, c.lin([(0, '#f05a4a'), (1, '#b83228')]), INK, 2.8, 8)
    c.rect(60, 548, 170, 22, '#d9443a', INK, 2.6, 5)
    c.path('M 115 548 q 30 -40 60 0', None, INK, 7); c.path('M 115 548 q 30 -40 60 0', None, '#9aa3ad', 3.4)
    c.rect(132, 590, 26, 16, '#ffd45c', INK, 2, 3)
    cat(c, 590, 650, 2.2, flip=True)


# ---------------------------------------------------------------- 02 · Hộp sữa tuổi thơ (sq)

def p02(c):
    W, H = c.W, c.H
    sky(c, '#7cc8f2', '#d6f0ff', 0, 430)
    sun(c, 110, 100, 42)
    cloud(c, 520, 110, 1.1)
    cloud(c, 300, 70, 0.7)
    hill(c, [(-10, 380), (160, 330), (360, 370), (560, 320), (730, 350)], '#9fd27a', '#6fae52')
    tree(c, 620, 400, 170, 'round', '#5fa344')
    hill(c, [(-10, 430), (240, 410), (480, 432), (730, 410)], '#8cc46a', '#5d9a40')
    # picnic cloth (checker, in perspective)
    cloth = [(0, 520), (720, 520), (720, 720), (0, 720)]
    c.path(poly(cloth), '#ffffff', INK, 2.4)
    for i in range(12):
        for j in range(4):
            if (i + j) % 2 == 0:
                y0 = 520 + j * 50
                c.rect(i * 60, y0, 60, 50, '#e8453c', None, op=0.92)
    c.rect(0, 500, W, 24, '#5d9a40', None)
    grass_tufts(c, 0, 720, 505, 30, '#3f7a30', 10)
    # milk carton character
    x, y = 360, 600
    c.ellipse(x + 10, y + 4, 120, 18, '#000000', None, op=0.18)
    front = [(x - 100, y - 250), (x + 60, y - 250), (x + 60, y), (x - 100, y)]
    side = [(x + 60, y - 250), (x + 110, y - 280), (x + 110, y - 30), (x + 60, y)]
    c.path(poly(front), c.lin([(0, '#ffffff'), (1, '#e9eef5')], 0, 0, 1, 0), INK, 3)
    c.path(poly(side), c.lin([(0, '#dfe6ef'), (1, '#c3ccd8')], 0, 0, 1, 0), INK, 3)
    c.path(poly([(x - 100, y - 250), (x - 40, y - 330), (x + 110, y - 330), (x + 110, y - 280), (x + 60, y - 250)]), '#f4f7fb', INK, 3)
    c.path(poly([(x - 40, y - 330), (x + 110, y - 330), (x + 110, y - 345), (x - 40, y - 345)]), '#e9eef5', INK, 2.4)
    c.line([(x - 100, y - 250), (x + 110, y - 330)], dark('#e9eef5', 0.2), 1.6)
    # blue band + label
    c.path(poly([(x - 100, y - 210), (x + 60, y - 210), (x + 60, y - 160), (x - 100, y - 160)]), '#2f6fd1', INK, 2.4)
    c.path(poly([(x + 60, y - 210), (x + 110, y - 236), (x + 110, y - 186), (x + 60, y - 160)]), '#2557a8', INK, 2.4)
    c.text(x - 20, y - 175, 'SỮA TƯƠI', 30, '#ffffff', stroke=INK, sw=3)
    # face
    for sgn in (-1, 1):
        c.ellipse(x - 20 + sgn * 34, y - 112, 10, 13, INK, None)
        c.circle(x - 20 + sgn * 34 + 3, y - 117, 3.5, '#ffffff', None)
        c.ellipse(x - 20 + sgn * 52, y - 86, 12, 7, '#ff9a9a', None, op=0.8)
    c.path('M %d %d q 20 26 40 0 Z' % (x - 40, y - 92), '#c0453c', INK, 2.4)
    c.path('M %d %d q 10 8 20 0' % (x - 30, y - 80), '#ff8a8a', None)
    # cow spots
    c.path(smooth([(x - 90, y - 40), (x - 70, y - 55), (x - 50, y - 38), (x - 62, y - 18), (x - 86, y - 22)], True), INK, None, op=0.85)
    c.path(smooth([(x + 20, y - 45), (x + 42, y - 58), (x + 54, y - 34), (x + 36, y - 20)], True), INK, None, op=0.85)
    # straw
    c.limb([(x + 40, y - 338), (x + 52, y - 420), (x + 100, y - 440)], '#ff5a5a', 8)
    for k in range(6):
        t = k / 6
        c.line([(x + 42 + t * 10, y - 350 - t * 60), (x + 46 + t * 10, y - 356 - t * 60)], '#ffffff', 3)
    # arms + legs
    c.limb([(x - 100, y - 120), (x - 150, y - 150), (x - 160, y - 200)], '#ffffff', 12)
    c.circle(x - 160, y - 208, 11, '#ffffff', INK, 2.4)
    c.limb([(x + 60, y - 120), (x + 110, y - 100), (x + 140, y - 120)], '#ffffff', 12)
    c.circle(x + 146, y - 124, 11, '#ffffff', INK, 2.4)
    for lx in (-60, 20):
        c.limb([(x + lx, y), (x + lx, y + 30)], '#ffffff', 12)
        c.ellipse(x + lx + 6, y + 36, 16, 8, '#2f6fd1', INK, 2.2)
    # cookies + strawberry
    for cx, cy in ((120, 610), (170, 650), (90, 670)):
        c.circle(cx, cy, 26, c.rad([(0, '#e8b46a'), (1, '#b97a3a')]), INK, 2.4)
        for k in range(5):
            c.circle(cx + c.rnd.uniform(-14, 14), cy + c.rnd.uniform(-14, 14), 3.4, '#5a3a28', None)
    for sx, sy in ((600, 630), (650, 660)):
        c.path('M %d %d C %d %d %d %d %d %d C %d %d %d %d %d %d Z' % (sx, sy + 30, sx - 30, sy + 4, sx - 24, sy - 22, sx, sy - 20, sx + 24, sy - 22, sx + 30, sy + 4, sx, sy + 30),
               c.rad([(0, '#ff7a6a'), (1, '#d22f2f')]), INK, 2.4)
        for k in range(8):
            c.ellipse(sx + c.rnd.uniform(-16, 16), sy + c.rnd.uniform(-12, 16), 1.4, 2.2, '#ffe27a', None)
        c.path('M %d %d l -12 -6 l 8 -4 l 4 -8 l 4 8 l 8 4 l -12 6 Z' % (sx, sy - 16), '#4f9a3a', INK, 1.8)


# ---------------------------------------------------------------- 03 · Rước đèn Trung thu (sq)

def p03(c):
    W, H = c.W, c.H
    sky(c, '#141a3f', '#3a3470', 0, 520, mid='#24285a')
    stars(c, 60, 10, 420)
    moon(c, 560, 120, 64)
    # string of lanterns
    c.curve([(-10, 90), (180, 150), (380, 120), (520, 175), (730, 140)], INK, 2)
    for k, (lx, ly, col) in enumerate(((60, 112, '#e8453c'), (150, 142, '#ffd45c'), (250, 148, '#e8453c'), (340, 128, '#ff9a3c'), (440, 150, '#e8453c'), (650, 158, '#ffd45c'))):
        c.line([(lx, ly - 10), (lx, ly)], INK, 1.6)
        c.circle(lx, ly + 22, 34, col, None, op=0.18)
        c.ellipse(lx, ly + 22, 20, 24, c.rad([(0, light(col, 0.5)), (1, col)]), INK, 2.2)
        for dx in (-8, 0, 8):
            c.path('M %d %d q %d 22 0 44' % (lx + dx, ly, dx * 0.6), None, dark(col, 0.3), 1.2, 0.7)
        c.rect(lx - 8, ly - 2, 16, 5, '#2b2119', None)
        c.rect(lx - 8, ly + 42, 16, 5, '#2b2119', None)
        c.line([(lx, ly + 47), (lx, ly + 60)], '#ffd45c', 1.6)
    # houses silhouette
    for hx, hw, hh in ((-20, 160, 120), (130, 140, 150), (260, 180, 110), (430, 150, 140), (570, 170, 120)):
        c.path(poly([(hx, 520), (hx, 520 - hh), (hx + hw / 2, 520 - hh - 40), (hx + hw, 520 - hh), (hx + hw, 520)]), '#2a2450', INK, 2.2)
        for k in range(2):
            c.rect(hx + 30 + k * 60, 520 - hh + 30, 26, 30, '#ffd77a', INK, 1.8, op=0.9)
    # street
    c.rect(0, 510, W, 210, c.lin([(0, '#6b5a8c'), (1, '#3f3566')]), INK, 2.4)
    for k in range(10):
        c.ellipse(c.rnd.uniform(0, W), c.rnd.uniform(530, 710), 30, 6, '#7a6a9a', None, op=0.4)
    # warm glow around the kids
    c.ellipse(330, 600, 300, 120, c.rad([(0, '#ffcf6a', 0.35), (1, '#ffcf6a', 0)]), None)
    # mooncake table
    c.rect(470, 560, 220, 16, '#8a5a34', INK, 2.4, 4)
    c.rect(490, 576, 14, 90, '#6a4028', INK, 2)
    c.rect(656, 576, 14, 90, '#6a4028', INK, 2)
    c.ellipse(580, 556, 90, 14, '#e8453c', INK, 2.2)
    for k, mx in enumerate((530, 580, 630)):
        c.ellipse(mx, 540, 26, 14, '#e0a04a', INK, 2)
        c.ellipse(mx, 534, 26, 12, c.rad([(0, '#f6c878'), (1, '#d08a3a')]), INK, 2)
        c.circle(mx, 534, 6, None, '#a86a2a', 1.6)
    c.path('M 600 470 C 590 500 640 500 630 470 Z', '#f6ead0', INK, 2)   # tea pot hint
    # kids
    h1 = person(c, 230, 690, 230, shirt='#ffd45c', pants='#2f5fb3', hair='short', la=(10, 10), ra=(40, 100), mouth='open')
    h2 = person(c, 400, 690, 205, shirt='#9b6be0', skirt='#e8453c', female=True, hair='pigtails', la=(35, 95), ra=(10, 10), mouth='smile')
    # star lantern on a stick (boy)
    sx, sy = h1['r']
    c.line([(sx, sy), (sx + 60, sy - 150)], '#8a5a34', 4)
    c.circle(sx + 70, sy - 190, 60, '#ffcf6a', None, op=0.25)
    star(c, sx + 70, sy - 190, 44, c.rad([(0, '#fff3a0'), (1, '#e8453c')]), 2.6)
    c.line([(sx + 70, sy - 146), (sx + 70, sy - 120)], '#ffd45c', 2)
    # carp lantern (girl)
    gx, gy = h2['l']
    c.line([(gx, gy), (gx - 40, gy - 120)], '#8a5a34', 4)
    fx, fy = gx - 60, gy - 135
    c.circle(fx, fy, 50, '#ffcf6a', None, op=0.25)
    c.path('M %d %d C %d %d %d %d %d %d C %d %d %d %d %d %d Z' % (fx - 40, fy, fx - 20, fy - 26, fx + 20, fy - 22, fx + 34, fy, fx + 20, fy + 22, fx - 20, fy + 26, fx - 40, fy),
           c.rad([(0, '#fff3a0'), (1, '#ff7a3c')]), INK, 2.4)
    c.path('M %d %d l 20 -18 l -4 18 l 4 18 Z' % (fx + 32, fy), '#e8453c', INK, 2)
    c.circle(fx - 22, fy - 4, 4, INK, None)
    for k in range(3):
        c.path('M %d %d q 6 10 0 20' % (fx - 6 + k * 12, fy - 10), None, '#e8453c', 1.6)


# ---------------------------------------------------------------- 04 · Lợn đàn — Đông Hồ (sq)

def dh_pig(c, x, y, s, yin=True):
    c.begin(x, y, s)
    for lx in (-50, -30, 32, 52):
        c.path('M %d -30 l 14 0 l -2 30 l -10 0 Z' % (lx - 7), DH_INK, DH_INK, 2)
        c.path('M %d -2 l 12 0 l 0 4 l -12 0 Z' % (lx - 6), '#6a5040', None)
    c.path('M -78 -46 C -84 -86 -40 -100 0 -98 C 50 -100 82 -88 88 -60 C 92 -36 76 -24 50 -22 L -50 -22 C -70 -24 -76 -34 -78 -46 Z', DH_INK, DH_INK, 2)
    # back ridge wrinkles (white woodcut lines)
    for k in range(6):
        c.path('M %d %d q 6 -6 12 0' % (-50 + k * 18, -88 + abs(k - 2.5) * 2), None, '#efe2c4', 2)
    if yin:
        c.circle(-2, -60, 22, '#efe2c4', None)
        c.path('M -2 -82 A 22 22 0 0 1 -2 -38 A 11 11 0 0 1 -2 -60 A 11 11 0 0 0 -2 -82 Z', DH_RED, None)
        c.circle(-2, -71, 4, '#efe2c4', None)
        c.circle(-2, -49, 4, DH_RED, None)
    # head + snout
    c.path('M 80 -80 C 100 -86 116 -72 116 -58 C 116 -46 104 -40 92 -42 Z', DH_INK, DH_INK, 2)
    c.ellipse(114, -56, 7, 9, '#5a4436', DH_INK, 2)
    c.circle(113, -58, 1.6, '#efe2c4', None)
    c.path('M 84 -84 l 8 -16 l 8 14 Z', DH_INK, DH_INK, 2)
    c.circle(96, -66, 3, '#efe2c4', None)
    c.path('M -80 -56 q -12 -6 -10 -18', None, DH_INK, 3)
    c.end()


def p04(c):
    W, H = c.W, c.H
    dong_ho_paper(c)
    # leaves + grass motif
    for lx, ly, rot in ((90, 110, -30), (630, 110, 30), (110, 600, 20), (610, 610, -20)):
        c.ellipse(lx, ly, 26, 12, DH_GRN, DH_INK, 2, rot=rot)
        c.line([(lx - 20, ly + rot * 0.3), (lx + 20, ly - rot * 0.3)], DH_INK, 1.4)
    c.text(640, 90, '福', 44, DH_RED, family='Noto Serif CJK JP, serif')
    dh_pig(c, 330, 470, 2.6)
    # piglets
    c.begin(0, 0, 1)
    for px, py, col in ((200, 610, DH_YEL), (330, 640, DH_RED), (480, 615, DH_BRN)):
        c.ellipse(px, py - 22, 44, 24, col, DH_INK, 2.4)
        c.path('M %d %d C %d %d %d %d %d %d' % (px + 30, py - 38, px + 52, py - 40, px + 58, py - 26, px + 44, py - 14), col, DH_INK, 2.4)
        c.ellipse(px + 56, py - 26, 4, 6, '#5a4436', DH_INK, 1.6)
        c.circle(px + 38, py - 30, 2.2, DH_INK, None)
        for lx in (-24, -10, 12, 26):
            c.line([(px + lx, py - 4), (px + lx, py + 6)], DH_INK, 4)
        c.path('M %d %d q -10 -4 -8 -12' % (px - 42, py - 26), None, DH_INK, 2)
    c.end()
    # small bowl of food
    c.path('M 560 520 q 50 40 100 0 Z', DH_YEL, DH_INK, 2.4)
    c.ellipse(610, 520, 50, 9, '#7a5a3a', DH_INK, 2)


# ---------------------------------------------------------------- 05 · Toán 1 ngày xưa (3:4)

def book_cover(c, title, band_col):
    W, H = c.W, c.H
    c.rect(0, 0, W, H, c.lin([(0, '#fbf3df'), (1, '#efe2c0')]), None)
    c.rect(0, 0, W, 150, c.lin([(0, light(band_col, 0.1)), (1, dark(band_col, 0.1))]), None)
    c.line([(0, 150), (W, 150)], INK, 3)
    c.text(W / 2, 92, title, 76, '#ffffff', stroke=INK, sw=5, ls=2)
    c.text(W / 2, 130, 'LỚP MỘT', 22, '#ffffff', family='Be Vietnam Pro SemiBold', ls=4)
    c.rect(18, 18, W - 36, H - 36, None, dark(band_col, 0.2), 2, op=0.0)


def p05(c):
    W, H = c.W, c.H
    book_cover(c, 'TOÁN 1', '#2f6fd1')
    # chalkboard
    c.rect(70, 190, 460, 270, '#8a5a34', INK, 3, 10)
    c.rect(88, 208, 424, 234, c.lin([(0, '#3f7a5a'), (1, '#2c5a42')]), INK, 2.4, 4)
    for k in range(7):
        c.line([(100 + k * 60, 220 + (k % 3) * 60), (140 + k * 60, 230 + (k % 3) * 60)], '#ffffff', 2, 0.08)
    c.text(300, 320, '1 + 2 = 3', 64, '#fbf7ea', family='Be Vietnam Pro SemiBold')
    for k in range(3):
        c.circle(150 + k * 40, 390, 13, '#fbf7ea', None, op=0.9)
    star(c, 440, 386, 24, '#ffd45c', 2)
    c.rect(110, 442, 60, 10, '#f6f1e2', INK, 1.6, 3)       # chalk on the ledge
    c.rect(420, 444, 40, 8, '#ffd45c', INK, 1.6, 3)
    # apples
    for ax, ay in ((90, 590), (130, 560), (150, 600), (110, 625)):
        c.circle(ax, ay, 22, c.rad([(0, '#ff7a6a'), (1, '#c8302a')], 0.35, 0.35, 0.7), INK, 2.4)
        c.line([(ax, ay - 20), (ax + 3, ay - 30)], '#5a3a28', 2.4)
        c.ellipse(ax + 9, ay - 28, 7, 3.6, '#4f9a3a', INK, 1.4, rot=-20)
    # counting sticks bundle + abacus
    for k, col in enumerate(('#e8453c', '#ffd45c', '#2f9e6e', '#5b6ee1', '#ff9a3c', '#e8453c')):
        c.limb([(470 + k * 10, 640), (478 + k * 10, 530)], col, 6)
    c.rect(462, 590, 72, 12, '#c98b4e', INK, 1.8, 3)
    # pupils
    person(c, 245, 745, 260, shirt='#ffffff', pants='#2f4d8f', hair='short', scarf=True, la=(15, 25), ra=(20, 30), collar='#ffffff')
    person(c, 380, 745, 250, shirt='#ffffff', skirt='#2f4d8f', female=True, hair='pigtails', scarf=True, la=(20, 30), ra=(35, 110))
    c.rect(400, 560, 40, 52, '#ffffff', INK, 2, 3)        # notebook in her hand
    c.line([(408, 572), (432, 572)], '#5b8fd1', 1.6); c.line([(408, 584), (432, 584)], '#5b8fd1', 1.6)
    # pencil + ruler
    c.rect(40, 680, 140, 12, '#ffd45c', INK, 2, 2)
    c.path('M 180 680 l 18 6 l -18 6 Z', '#f3d0a0', INK, 1.6)
    c.rect(18, 700, 16, 0, None, None)


# ---------------------------------------------------------------- 06 · Chú Cuội cung trăng (3:4)

def p06(c):
    W, H = c.W, c.H
    sky(c, '#0f1438', '#2b2c63', 0, H, mid='#1b1f4c')
    stars(c, 70, 10, H)
    # huge moon
    c.circle(300, 470, 330, c.rad([(0, '#fff8d8', 0.5), (1, '#fff8d8', 0)]), None)
    c.circle(300, 470, 250, c.rad([(0, '#fffbe6'), (0.75, '#ffe9a6'), (1, '#f2cf72')], 0.42, 0.38, 0.7), INK, 3)
    for dx, dy, rr in ((-120, -120, 26), (110, -150, 18), (150, 60, 30), (-150, 90, 22), (40, 180, 16)):
        c.circle(300 + dx, 470 + dy, rr, '#f0d384', None, op=0.8)
        c.path('M %d %d a %d %d 0 0 1 %d 0' % (300 + dx - rr, 470 + dy, rr, rr, rr * 2), None, '#d8b35c', 1.6, 0.8)
    # ground on the moon
    c.path('M 70 560 C 160 530 260 545 300 540 C 380 535 460 545 530 565 C 520 640 440 700 300 720 C 160 700 80 640 70 560 Z',
           c.lin([(0, '#e8c86a'), (1, '#c9a24a')]), INK, 2.4)
    # banyan tree
    tree(c, 340, 560, 250, 'banyan', '#4f9a4a')
    # Cuội sitting under the tree
    person(c, 220, 625, 150, adult=True, shirt='#5b8fd1', pants='#2f4d8f', legs='sit', hair='short', la=(20, 60), ra=(40, 80), mouth='smile', hat='khanran')
    # rabbit
    c.begin(420, 612, 1.5)
    c.ellipse(0, -14, 22, 16, '#ffffff', INK, 2.2)
    c.circle(18, -28, 12, '#ffffff', INK, 2.2)
    for ex in (12, 22):
        c.ellipse(ex, -50, 4.6, 14, '#ffffff', INK, 2, rot=8)
        c.ellipse(ex, -50, 2, 9, '#ffb6c1', None, rot=8)
    c.circle(22, -30, 1.8, INK, None)
    c.circle(-20, -12, 6, '#ffffff', INK, 1.8)
    c.end()
    c.path('M 445 612 q 6 -6 12 0', None, INK, 1.6)
    # little clouds
    cloud(c, 120, 140, 0.6, '#e9e6ff', '#b8b4e6')
    cloud(c, 500, 230, 0.5, '#e9e6ff', '#b8b4e6')


# ---------------------------------------------------------------- 07 · Thánh Gióng (sq)

def iron_horse(c, x, y, s):
    c.begin(x, y, s)
    body = c.lin([(0, '#7a828e'), (0.5, '#4b525c'), (1, '#2f343b')])
    for lx, ang in ((-60, 30), (-40, -20), (40, 35), (62, -30)):   # galloping legs
        a = math.radians(ang)
        kx, ky = lx + math.sin(a) * 26, -60 + math.cos(a) * 26
        c.limb([(lx, -66), (kx, ky), (kx + math.sin(a * 1.6) * 24, ky + 22)], '#3f454e', 12)
        c.ellipse(kx + math.sin(a * 1.6) * 24, ky + 26, 9, 5, '#2b2a2c', INK, 2)
    c.path('M -80 -100 C -84 -130 -40 -140 10 -134 C 50 -132 76 -120 80 -98 C 84 -74 64 -62 40 -60 L -50 -60 C -72 -64 -80 -78 -80 -100 Z', body, INK, 2.8)
    # neck + head (raised)
    c.path('M 50 -120 C 70 -150 90 -180 110 -190 C 130 -196 150 -186 150 -170 C 148 -156 130 -150 120 -140 C 110 -124 96 -104 76 -96 Z', body, INK, 2.8)
    c.circle(126, -176, 4, '#ffd45c', INK, 1.4)
    c.path('M 112 -192 l 6 -16 l 8 14 Z', '#4b525c', INK, 2)
    # mane of flames
    for k in range(6):
        mx, my = 60 + k * 10, -130 - k * 10
        c.path('M %d %d q -20 -10 -14 -28 q 10 12 18 10 Z' % (mx, my), '#ff7a2c', INK, 1.8)
    # fire from the mouth
    c.path('M 150 -168 C 190 -190 220 -170 250 -186 C 236 -160 260 -150 280 -156 C 250 -130 200 -140 152 -158 Z', c.lin([(0, '#ffe27a'), (1, '#ff5a2c')], 0, 0, 1, 0), INK, 2.2)
    # tail of flames
    c.path('M -80 -100 C -110 -110 -130 -90 -150 -100 C -136 -80 -120 -70 -84 -82 Z', '#ff7a2c', INK, 2)
    # rivets
    for k in range(6):
        c.circle(-60 + k * 22, -104, 3, '#9aa3ad', INK, 1.2)
    c.end()


def p07(c):
    W, H = c.W, c.H
    sky(c, '#7cc8f2', '#ffe9b8', 0, 500, mid='#bfe3f5')
    sun(c, 600, 110, 52, '#ff8a4c', '#ffd8a8')
    cloud(c, 140, 100, 0.9)
    mountain(c, [(-10, 420), (90, 300), (170, 380), (290, 250), (400, 380), (520, 300), (640, 400), (730, 340)], '#5d8a6a')
    hill(c, [(-10, 520), (200, 480), (430, 510), (730, 470)], '#9ccf6a', '#6aa84f')
    # bamboo clump (burning at the edge, as in the legend)
    tree(c, 70, 640, 320, 'bamboo')
    hill(c, [(-10, 610), (240, 590), (480, 620), (730, 600)], '#8cc46a', '#5d9a40')
    grass_tufts(c, 0, 720, 650, 30, '#3f7a30', 12)
    # dust trail
    for k in range(6):
        c.circle(200 - k * 30, 600 + k * 4, 26 - k * 3, '#e8d6b0', INK, 1.6, op=0.9)
    iron_horse(c, 380, 600, 1.75)
    # Gióng: giant boy rider with a bamboo whip
    h = person(c, 380, 470, 220, shirt='#e8453c', pants='#ffd45c', legs='sit', hair='tuft', la=(40, 60), ra=(150, 10), mouth='open', belt='#ffd45c')
    rx, ry = h['r']
    c.limb([(rx - 20, ry + 30), (rx + 30, ry - 80)], '#7cab3f', 9)          # uprooted bamboo held up
    for k in range(4):
        c.line([(rx - 12 + k * 12, ry + 14 - k * 27), (rx - 4 + k * 12, ry + 14 - k * 27)], INK, 1.6)
    for k in range(5):
        a = -1.1 + k * 0.5
        c.path('M %.1f %.1f q %.1f %.1f %.1f %.1f q %.1f %.1f %.1f %.1f Z' % (rx + 30, ry - 80, math.cos(a) * 20, math.sin(a) * 20 - 10, math.cos(a) * 40, math.sin(a) * 40,
               -math.cos(a) * 10, -math.sin(a) * 6, -math.cos(a) * 40, -math.sin(a) * 40), '#5fa344', INK, 1.6)
    c.path('M %.1f %.1f q -12 14 -4 26 M %.1f %.1f q 6 16 -2 26' % (rx - 20, ry + 30, rx - 18, ry + 30), None, '#8a5a34', 2)


# ---------------------------------------------------------------- 08 · Đám cưới chuột — Đông Hồ (sq)

def dh_mouse(c, x, y, s, col='#7c7064', flip=False):
    c.begin(x, y, s, flip=flip)
    c.path('M -20 -10 C -22 -30 -6 -40 8 -38 C 22 -36 30 -26 30 -14 C 30 -4 -16 -2 -20 -10 Z', col, DH_INK, 2.2)
    c.path('M 22 -32 C 30 -44 46 -40 50 -30 C 44 -24 34 -22 26 -24 Z', col, DH_INK, 2.2)
    c.circle(24, -42, 7, light(col, 0.3), DH_INK, 2)
    c.circle(40, -32, 1.8, DH_INK, None)
    c.curve([(-20, -12), (-40, -20), (-52, -10)], DH_INK, 2)
    for lx in (-10, 10):
        c.line([(lx, -6), (lx, 2)], DH_INK, 3)
    c.end()


def p08(c):
    W, H = c.W, c.H
    dong_ho_paper(c)
    c.text(W / 2, 92, 'Đám cưới chuột', 40, DH_RED, family='Be Vietnam Pro ExtraBold')
    # palanquin carried by 2 mice
    px, py = 380, 400
    c.limb([(px - 140, py + 10), (px + 140, py + 10)], DH_BRN, 8)
    c.rect(px - 60, py - 90, 120, 100, DH_RED, DH_INK, 2.6)
    c.path(poly([(px - 76, py - 90), (px, py - 140), (px + 76, py - 90)]), DH_YEL, DH_INK, 2.6)
    c.rect(px - 34, py - 70, 68, 56, '#efe2c4', DH_INK, 2.2)
    dh_mouse(c, px - 4, py - 22, 1.1, '#9a8a78')                     # the bride inside
    dh_mouse(c, px - 140, py + 60, 1.7, flip=False)
    dh_mouse(c, px + 150, py + 60, 1.7, flip=False)
    # trumpet mouse leading, flag mouse
    dh_mouse(c, 140, 300, 1.8)
    c.path('M 205 238 l 60 -18 l 10 -20 l 6 40 l -14 -10 l -60 18 Z', DH_YEL, DH_INK, 2)
    dh_mouse(c, 590, 250, 1.6, flip=True)
    c.line([(560, 230), (560, 140)], DH_BRN, 4)
    c.path('M 560 140 l 50 12 l -50 18 Z', DH_RED, DH_INK, 2)
    # the cat receiving gifts
    c.begin(230, 640, 2.3)
    c.path('M -30 -2 C -34 -30 -10 -44 10 -40 C 30 -36 38 -20 34 -2 Z', DH_YEL, DH_INK, 2.2)
    for k in range(4):
        c.path('M %d %d q 4 6 0 12' % (-18 + k * 12, -34), None, DH_INK, 2)
    c.circle(16, -48, 16, DH_YEL, DH_INK, 2.2)
    c.path('M 4 -58 l 2 -14 l 8 10 Z', DH_YEL, DH_INK, 2)
    c.path('M 22 -62 l 8 -10 l 2 14 Z', DH_YEL, DH_INK, 2)
    c.circle(10, -50, 2, DH_INK, None); c.circle(22, -50, 2, DH_INK, None)
    c.curve([(-30, -6), (-46, -14), (-44, -30)], DH_INK, 3)
    c.end()
    # mice offering a fish and a bird to the cat
    dh_mouse(c, 420, 640, 1.6, flip=True)
    c.path('M 330 590 C 350 576 380 576 396 590 C 380 604 350 604 330 590 Z M 396 590 l 16 -10 l 0 20 Z', '#6aa0c8', DH_INK, 2)
    dh_mouse(c, 560, 640, 1.6, flip=True)
    c.path('M 470 586 C 480 570 500 568 512 580 L 526 574 L 520 588 C 510 600 486 602 470 586 Z', DH_RED, DH_INK, 2)
# ---------------------------------------------------------------- 09 · Thầy trò thỉnh kinh (4:5)

def monkey_face(c, x, y, r):
    c.circle(x, y, r, '#c98b4e', INK, 2.2)
    c.ellipse(x, y + r * 0.25, r * 0.72, r * 0.62, '#f3c9a0', INK, 1.8)
    for sgn in (-1, 1):
        c.circle(x + sgn * r * 0.3, y - r * 0.05, r * 0.12, INK, None)
    c.path('M %.1f %.1f q %.1f %.1f %.1f 0' % (x - r * 0.25, y + r * 0.45, r * 0.25, r * 0.2, r * 0.5), None, INK, 1.6)
    c.circle(x - r * 1.0, y, r * 0.3, '#f3c9a0', INK, 1.6)
    c.circle(x + r * 1.0, y, r * 0.3, '#f3c9a0', INK, 1.6)


def p09(c):
    W, H = c.W, c.H
    sky(c, '#ffc46b', '#ffe8b8', 0, 520)
    sun(c, 520, 130, 48, '#ff8a4c', '#ffd8a8')
    cloud(c, 140, 120, 0.8, '#fff6e8', '#f5cfa8')
    mountain(c, [(-10, 430), (110, 260), (210, 380), (330, 220), (450, 360), (560, 260), (650, 400)], '#b07a4e')
    mountain(c, [(-10, 520), (160, 400), (300, 500), (460, 410), (650, 520)], '#8a5a3a')
    c.rect(0, 560, W, 240, c.lin([(0, '#e8c27a'), (1, '#c99a52')]), INK, 2.4)
    c.path('M 200 800 C 260 700 300 640 330 560 L 370 560 C 380 640 440 720 520 800 Z', '#f1d9a0', INK, 2)
    # Monk riding cloud? -> walking monk with staff + hat
    m = person(c, 140, 760, 250, adult=True, shirt='#f2c23a', pants='#f2c23a', skirt='#f2c23a', hair='buzz', hair_col='#3a2a20',
               la=(10, 30), ra=(25, 50), mouth='smile', eyes='closed')
    rx, ry = m['r']
    c.limb([(rx, ry + 150), (rx + 8, ry - 220)], '#c98b4e', 6)                     # tin staff
    c.circle(rx + 8, ry - 230, 14, None, '#ffd45c', 4)
    c.circle(rx + 8, ry - 230, 14, None, INK, 1.4)
    # Pig disciple with rake
    p = person(c, 330, 760, 240, adult=True, shirt='#2b2b33', pants='#2b2b33', hair='buzz', skin='#f4b8b8', la=(15, 30), ra=(30, 60), mouth='smile')
    c.ellipse(330, 760 - 240 * 0.885, 16, 11, '#f09aa0', INK, 2)                  # snout
    c.circle(325, 760 - 240 * 0.885, 2.6, INK, None); c.circle(335, 760 - 240 * 0.885, 2.6, INK, None)
    for sgn in (-1, 1):
        c.path('M %.1f %.1f l %.1f -26 l %.1f 22 Z' % (330 + sgn * 14, 760 - 240 * 0.98, sgn * 16, -sgn * 4), '#f4b8b8', INK, 2)
    px, py = p['r']
    c.limb([(px - 10, py + 120), (px + 40, py - 160)], '#8a5a34', 6)
    c.rect(px + 10, py - 176, 64, 14, '#9aa3ad', INK, 2, 3)
    for k in range(5):
        c.line([(px + 16 + k * 13, py - 162), (px + 16 + k * 13, py - 146)], INK, 3)
    # Sand monk with luggage pole
    s2 = person(c, 500, 760, 245, adult=True, shirt='#4f8f8a', pants='#3a6a66', hair='buzz', skin='#9fb7c4', la=(20, 40), ra=(160, 20), mouth='smile')
    c.circle(500, 760 - 245 * 0.92, 28, None, '#8a5a34', 4)                       # bead necklace hint
    for k in range(10):
        a = k * 0.6
        c.circle(500 + math.cos(a) * 22, 760 - 245 * 0.74 + math.sin(a) * 8, 4, '#8a5a34', INK, 1.2)
    sx, sy = s2['r']
    c.limb([(sx - 90, sy + 10), (sx + 60, sy - 6)], '#c98b4e', 6)
    for bx in (sx - 80, sx + 50):
        c.line([(bx, sy + 8), (bx, sy + 40)], INK, 1.6)
        c.rect(bx - 22, sy + 40, 44, 40, '#c0533a', INK, 2.2, 6)
    # Monkey king on a cloud above
    cloud(c, 170, 250, 0.9, '#ffffff', '#e8d8f0')
    k = person(c, 170, 260, 150, shirt='#e8453c', pants='#ffd45c', hair='buzz', skin='#c98b4e', la=(30, 60), ra=(150, 10), mouth='smile', belt='#ffd45c')
    monkey_face(c, 170, 260 - 150 * 0.885, 15)
    c.path('M 150 %.1f q 20 -18 40 0' % (260 - 150 * 1.0), None, '#ffd45c', 4)        # golden headband
    kx, ky = k['r']
    c.limb([(kx, ky + 60), (kx, ky - 90)], '#e8453c', 7)
    c.rect(kx - 6, ky - 98, 12, 14, '#ffd45c', INK, 1.6)
    c.rect(kx - 6, ky + 52, 12, 14, '#ffd45c', INK, 1.6)


# ---------------------------------------------------------------- 10 · Thả diều trên đê (4:5)

def p10(c):
    W, H = c.W, c.H
    sky(c, '#6fc0f0', '#dff4ff', 0, 560)
    cloud(c, 140, 180, 0.9)
    cloud(c, 470, 300, 0.7)
    cloud(c, 560, 120, 0.6)
    kite_diamond(c, 190, 130, 1.4, '#3fa8e8', '#ffffff')
    kite_diamond(c, 470, 200, 1.6, '#e8453c', '#ffd45c')
    # river + far bank
    hill(c, [(-10, 560), (200, 548), (420, 562), (650, 550)], '#7fb27a', '#6aa06a')
    water(c, 575, 620, '#8fd3e8', '#5fb4d2')
    # dyke
    c.path('M -10 640 C 160 610 420 612 650 630 L 650 800 L -10 800 Z', c.lin([(0, '#a6d36a'), (1, '#6fae52')]), INK, 2.6)
    c.path('M -10 650 C 160 620 420 622 650 640', None, '#d9c48a', 14)
    c.path('M -10 650 C 160 620 420 622 650 640', None, '#e8d6a0', 9)
    grass_tufts(c, 0, 640, 690, 30, '#4f8f3a', 11)
    # kids sitting on the dyke holding kite strings
    h1 = person(c, 230, 690, 170, shirt='#ffd45c', pants='#2f5fb3', shorts=True, legs='sit', hair='short', la=(150, 20), ra=(20, 40), mouth='open')
    h2 = person(c, 330, 690, 175, shirt='#ffffff', skirt='#e8453c', female=True, legs='sit', hair='bob', la=(20, 40), ra=(150, 20))
    c.curve([h1['l'], (210, 300), (190, 160)], INK, 1.4)
    c.curve([h2['r'], (420, 350), (470, 230)], INK, 1.4)
    buffalo(c, 520, 760, 0.95, flip=True)
    flower(c, 80, 740, '#ffffff', 5)
    flower(c, 600, 700, '#ffd45c', 5, '#e8453c')


# ---------------------------------------------------------------- 11 · Phi hành gia và cún (3:4)

def p11(c):
    W, H = c.W, c.H
    sky(c, '#0f1b4a', '#2f5fb3', 0, H, mid='#1b2f70')
    stars(c, 80, 10, 600)
    # planet surface
    c.path('M -10 640 C 150 590 420 600 610 630 L 610 810 L -10 810 Z', c.lin([(0, '#ff9a5c'), (1, '#c8582c')]), INK, 2.8)
    for cx, cy, r in ((90, 700, 34), (420, 690, 26), (520, 760, 40), (240, 760, 18)):
        c.ellipse(cx, cy, r, r * 0.4, '#b8502a', INK, 2)
        c.ellipse(cx, cy - 3, r * 0.8, r * 0.28, '#a84624', None)
    c.circle(500, 140, 50, c.rad([(0, '#ffe27a'), (1, '#e0a020')]), INK, 2.4)
    c.ellipse(500, 140, 86, 18, None, INK, 4)
    c.ellipse(500, 140, 86, 18, None, '#ffd45c', 2)
    # rocket
    rx, ry = 440, 520
    c.path('M %d %d C %d %d %d %d %d %d L %d %d L %d %d Z' % (rx - 36, ry, rx - 40, ry - 120, rx, ry - 200, rx, ry - 200, rx + 36, ry, rx - 36, ry), c.lin([(0, '#ffffff'), (1, '#c9d2dc')], 0, 0, 1, 0), INK, 2.8)
    c.path('M %d %d C %d %d %d %d %d %d Z' % (rx, ry - 200, rx + 40, ry - 120, rx + 36, ry, rx, ry - 200), '#c9d2dc', None, op=0.0)
    c.path('M %d %d C %d %d %d %d %d %d C %d %d %d %d %d %d Z' % (rx - 22, ry - 150, rx - 14, ry - 180, rx + 14, ry - 180, rx + 22, ry - 150, rx + 10, ry - 160, rx - 10, ry - 160, rx - 22, ry - 150), '#e8453c', INK, 2)
    c.circle(rx, ry - 100, 18, '#7fd0e0', INK, 2.6)
    c.circle(rx - 5, ry - 105, 5, '#ffffff', None)
    for sgn in (-1, 1):
        c.path('M %d %d l %d 40 l %d 0 l 0 -50 Z' % (rx + sgn * 34, ry - 40, sgn * 30, -sgn * 30), '#e8453c', INK, 2.4)
    c.path('M %d %d q 14 40 0 70 q -14 -30 0 -70' % (rx, ry), c.lin([(0, '#ffe27a'), (1, '#ff5a2c')]), INK, 2)
    # astronaut
    ax, ay = 230, 700
    for sgn in (-1, 1):
        c.limb([(ax + sgn * 22, ay - 120), (ax + sgn * 30, ay - 20)], '#f0f3f6', 34)
        c.rect(ax + sgn * 30 - 24, ay - 30, 48, 30, '#9aa3ad', INK, 2.4, 10)
    c.rect(ax - 70, ay - 300, 140, 190, '#d0d7de', INK, 2.6, 20)          # backpack
    c.path('M %d %d C %d %d %d %d %d %d L %d %d C %d %d %d %d %d %d Z' % (ax - 58, ay - 260, ax - 64, ay - 200, ax - 60, ay - 140, ax - 50, ay - 110, ax + 50, ay - 110, ax + 60, ay - 140, ax + 64, ay - 200, ax + 58, ay - 260),
           c.lin([(0, '#ffffff'), (1, '#d6dde4')], 0, 0, 1, 0), INK, 2.8)
    c.rect(ax - 34, ay - 230, 68, 44, '#5a6470', INK, 2.2, 6)
    for k, col in enumerate(('#e8453c', '#ffd45c', '#2f9e6e')):
        c.circle(ax - 18 + k * 18, ay - 208, 6, col, INK, 1.4)
    c.rect(ax - 58, ay - 140, 116, 18, '#9aa3ad', INK, 2.2, 6)
    c.limb([(ax - 56, ay - 245), (ax - 96, ay - 200), (ax - 100, ay - 150)], '#f0f3f6', 28)
    c.circle(ax - 100, ay - 140, 16, '#e8453c', INK, 2.4)
    c.limb([(ax + 56, ay - 245), (ax + 100, ay - 290), (ax + 110, ay - 340)], '#f0f3f6', 28)
    c.circle(ax + 112, ay - 350, 16, '#e8453c', INK, 2.4)
    c.line([(ax + 112, ay - 350), (ax + 120, ay - 470)], INK, 4)
    c.path('M %d %d l 60 14 l -60 18 Z' % (ax + 120, ay - 470), '#ffd45c', INK, 2.2)
    star(c, ax + 140, ay - 456, 7, '#e8453c', 1.2)
    c.circle(ax, ay - 320, 70, c.rad([(0, '#ffffff'), (1, '#dfe6ee')]), INK, 3)        # helmet
    c.circle(ax, ay - 315, 52, '#2f3a56', INK, 2.4)
    c.ellipse(ax, ay - 312, 40, 42, SKIN, None)                                         # face behind visor
    c.path('M %d %d Q %d %d %d %d Q %d %d %d %d Z' % (ax - 40, ay - 320, ax - 40, ay - 365, ax, ay - 362, ax + 40, ay - 365, ax + 40, ay - 320), HAIR, None)
    for sgn in (-1, 1):
        c.ellipse(ax + sgn * 14, ay - 312, 4, 5.4, INK, None)
        c.ellipse(ax + sgn * 24, ay - 296, 6, 3.4, '#f19a8a', None, op=0.7)
    c.path('M %d %d q 10 8 20 0' % (ax - 10, ay - 294), None, INK, 2)
    c.path('M %d %d q 30 -24 60 -10' % (ax - 40, ay - 350), None, '#ffffff', 5, 0.6)
    # space pup
    c.begin(380, 700, 1.0)
    c.circle(0, -60, 34, c.rad([(0, '#ffffff', 0.6), (1, '#cfe6ff', 0.6)]), INK, 2.4)
    dog(c, -20, -30, 1.1, col='#e0a060')
    c.end()
    c.circle(368, 642, 6, '#ffffff', None, op=0.7)


# ---------------------------------------------------------------- 12 · Sơn Tinh, Thủy Tinh (3:4)

def p12(c):
    W, H = c.W, c.H
    sky(c, '#8fd3ff', '#cfe9f5', 0, 640)
    sun(c, 90, 90, 36)
    # storm clouds over the sea side
    for cx, cy in ((420, 120), (520, 160), (340, 170)):
        cloud(c, cx, cy, 1.0, '#7a8494', '#566070')
    for k in range(7):
        c.line([(320 + k * 40, 200), (304 + k * 40, 250)], '#5b8fd1', 2.4, 0.8)
    c.path('M 470 200 l -18 40 l 14 0 l -16 44', None, '#ffd45c', 5)
    c.path('M 470 200 l -18 40 l 14 0 l -16 44', None, INK, 1.4)
    # mountains of Sơn Tinh (left, rising)
    mountain(c, [(-10, 520), (60, 300), (130, 420), (210, 230), (300, 520)], '#4f8f5a')
    for tx, ty in ((70, 400), (150, 450), (220, 330), (110, 480)):
        tree(c, tx, ty, 70, 'round', '#3f7f4a')
    # Sơn Tinh on the peak
    s = person(c, 210, 236, 120, adult=True, shirt='#3f7f4a', pants='#2f5f3a', hair='bun', la=(40, 60), ra=(150, 20), mouth='open', hat='khanran')
    c.line([s['r'], (s['r'][0] + 10, s['r'][1] - 50)], '#8a5a34', 4)
    # sea of Thủy Tinh (right, rising waves)
    c.path('M 230 800 L 230 600 C 280 560 330 600 380 570 C 430 540 480 590 530 560 C 560 545 590 560 610 550 L 610 800 Z', c.lin([(0, '#5fb4e0'), (1, '#2f6fb3')]), INK, 2.6)
    for k in range(6):
        wx, wy = 260 + k * 60, 600 + (k % 2) * 30
        c.path('M %d %d q 18 -26 36 0 q -12 -6 -18 6' % (wx, wy), '#ffffff', INK, 1.8)
    for k in range(10):
        c.path('M %d %d q 10 -6 20 0' % (250 + k * 34, 680 + (k % 3) * 34), None, '#ffffff', 2, 0.6)
    # Thủy Tinh riding a wave
    c.path('M 360 560 C 380 470 470 440 520 480 C 490 480 470 500 470 530 C 500 500 540 520 540 560 Z', c.lin([(0, '#bfe8ff'), (1, '#5fb4e0')]), INK, 2.6)
    t = person(c, 450, 520, 130, adult=True, shirt='#2f6fb3', pants='#1f4f8a', hair='long', hair_col='#24405c', skin='#cfe6f0', la=(150, 20), ra=(40, 60), mouth='open')
    c.line([t['l'], (t['l'][0] - 6, t['l'][1] - 60)], '#d9b98a', 4)
    for k in range(3):
        c.line([(t['l'][0] - 12 + k * 6, t['l'][1] - 60), (t['l'][0] - 12 + k * 6, t['l'][1] - 76)], '#d9b98a', 3)
    c.rect(0, 520, 230, 280, c.lin([(0, '#6aa06a'), (1, '#4f8a4a')]), None)
    c.path('M 0 520 L 300 520 L 230 600 L 230 800 L 0 800 Z', c.lin([(0, '#7fb27a'), (1, '#4f8a4a')]), INK, 2.4)
    grass_tufts(c, 0, 220, 560, 14, '#3f7a30', 12)


# ---------------------------------------------------------------- 13 · Tiếng Việt 1 ngày xưa (3:4)

def p13(c):
    W, H = c.W, c.H
    book_cover(c, 'TIẾNG VIỆT 1', '#2f9e6e')
    c.raw('')
    # letter blocks
    for k, (ch, col) in enumerate((('A', '#e8453c'), ('Ă', '#ffd45c'), ('Â', '#3fa8e8'))):
        bx, by = 90 + k * 150, 200 + (k % 2) * 16
        c.path(poly([(bx, by + 20), (bx + 20, by), (bx + 130, by), (bx + 130, by + 110), (bx + 110, by + 130), (bx, by + 130)]), dark(col, 0.25), INK, 2.6)
        c.rect(bx, by + 20, 110, 110, c.lin([(0, light(col, 0.15)), (1, col)]), INK, 2.6, 6)
        c.text(bx + 55, by + 108, ch, 74, '#ffffff', stroke=INK, sw=4)
    # child reading an open book
    person(c, 300, 760, 300, shirt='#ffffff', pants='#2f4d8f', hair='short', la=(40, 70), ra=(40, 70), scarf=True, mouth='open')
    c.path('M 140 560 C 200 530 260 540 300 560 C 340 540 400 530 460 560 L 470 690 C 410 665 350 670 300 690 C 250 670 190 665 130 690 Z', '#fbf7ea', INK, 3)
    c.line([(300, 560), (300, 690)], INK, 2)
    for k in range(6):
        y = 585 + k * 16
        c.line([(160, y), (280, y + 3)], '#9aa3ad', 2)
        c.line([(320, y + 3), (440, y)], '#9aa3ad', 2)
    c.text(215, 605, 'a ă â', 22, '#e8453c', family='Be Vietnam Pro SemiBold')
    c.text(385, 605, 'b c d', 22, '#2f6fd1', family='Be Vietnam Pro SemiBold')
    # ruler + pencil
    c.rect(36, 360, 20, 300, '#7fd0e0', INK, 2.2, 3)
    for k in range(14):
        c.line([(36, 370 + k * 20), (46 if k % 2 else 50, 370 + k * 20)], INK, 1.6)
    c.rect(520, 350, 18, 240, '#ffd45c', INK, 2, 2)
    c.path('M 520 590 l 9 30 l 9 -30 Z', '#f3d0a0', INK, 1.8)
    c.path('M 526 610 l 3 10 l 3 -10 Z', INK, None)
    c.rect(520, 340, 18, 14, '#ff8a9a', INK, 1.8, 2)


# ---------------------------------------------------------------- 14 · Ngộ Không cưỡi mây (4:5)

def p14(c):
    W, H = c.W, c.H
    sky(c, '#ff9a5c', '#ffe0a8', 0, H, mid='#ffbf7a')
    sun(c, 470, 220, 70, '#fff0a0', '#fff6cf')
    for k in range(3):
        c.line([(60, 160 + k * 26), (200 - k * 30, 160 + k * 26)], '#fff3d8', 4, 0.8)
    mountain(c, [(-10, 640), (120, 520), (230, 600), (360, 480), (500, 600), (650, 520)], '#8a5aa8')
    mountain(c, [(-10, 720), (160, 620), (320, 700), (480, 630), (650, 700)], '#6a4a8a')
    # big swirly cloud
    cloud(c, 270, 520, 2.0, '#ffffff', '#e8d8f0')
    for k in range(4):
        c.path('M %d %d q 20 -16 36 0 q -10 10 -20 0' % (160 + k * 70, 540 + (k % 2) * 16), None, '#d8c8e6', 2.4)
    k = person(c, 270, 500, 280, shirt='#e8453c', pants='#ffd45c', hair='buzz', skin='#c98b4e', legs='apart', la=(40, 60), ra=(150, 10), mouth='smile', belt='#ffd45c')
    monkey_face(c, 270, 500 - 280 * 0.885, 26)
    c.path('M 238 %.1f q 32 -28 64 0' % (500 - 280 * 1.0), None, '#ffd45c', 6)
    c.path('M 238 %.1f q 32 -28 64 0' % (500 - 280 * 1.0), None, INK, 1.4)
    kx, ky = k['r']
    c.limb([(kx - 6, ky + 140), (kx + 10, ky - 200)], '#e8453c', 10)
    c.rect(kx - 4, ky - 214, 18, 22, '#ffd45c', INK, 2)
    c.rect(kx - 18, ky + 130, 18, 22, '#ffd45c', INK, 2)
    # cape
    c.path('M 248 %.1f C 200 %.1f 180 %.1f 150 %.1f C 190 %.1f 220 %.1f 250 %.1f Z' % (500 - 280 * 0.66, 500 - 280 * 0.6, 500 - 280 * 0.4, 500 - 280 * 0.3, 500 - 280 * 0.36, 500 - 280 * 0.45, 500 - 280 * 0.55), '#ffd45c', INK, 2)


# ---------------------------------------------------------------- 15 · Em bé ôm gà — Đông Hồ (4:5)

def p15(c):
    W, H = c.W, c.H
    dong_ho_paper(c)
    for lx, ly, col in ((90, 110, DH_GRN), (550, 110, DH_RED), (90, 700, DH_RED), (550, 700, DH_GRN)):
        c.path(poly([(lx - 18, ly + 12), (lx, ly - 18), (lx + 18, ly + 12)]), col, DH_INK, 2)
    # child (Đông Hồ "em bé": round face, hair bun tuft, red bib)
    x, y = 320, 640
    c.path('M %d %d C %d %d %d %d %d %d L %d %d C %d %d %d %d %d %d Z' % (x - 150, y, x - 150, y - 120, x - 110, y - 230, x - 60, y - 250, x + 60, y - 250, x + 110, y - 230, x + 150, y - 120, x + 150, y),
           DH_RED, DH_INK, 3)
    for k in range(6):
        c.path('M %d %d q 10 20 0 40' % (x - 110 + k * 44, y - 160), None, '#8a2a20', 2)
    c.rect(x - 160, y - 6, 320, 26, DH_YEL, DH_INK, 2.6, 4)
    c.circle(x, y - 330, 92, '#f6e2c2', DH_INK, 3)
    c.path('M %d %d q 40 -30 80 0 q -40 -14 -80 0' % (x - 40, y - 418), DH_INK, DH_INK, 2)
    c.circle(x, y - 440, 16, DH_INK, None)
    for sgn in (-1, 1):
        c.path('M %d %d q 10 -8 20 0' % (x + sgn * 34 - 10, y - 340), None, DH_INK, 3)
        c.ellipse(x + sgn * 52, y - 300, 16, 9, '#f0a8a0', None, op=0.8)
    c.path('M %d %d q 14 12 28 0' % (x - 14, y - 290), None, DH_INK, 2.6)
    # rooster in the arms
    c.begin(x + 10, y - 60, 3.4)
    c.path('M -38 -10 C -44 -36 -10 -48 10 -40 C 22 -48 34 -44 34 -32 C 36 -22 24 -10 6 -6 C -14 -2 -34 -2 -38 -10 Z', '#f4efe2', DH_INK, 1.4)
    for k, tc in enumerate([DH_GRN, '#2b4a3a', DH_RED]):
        c.path('M -36 -18 C %d -40 %d -42 %d -36 C %d -32 -40 -24 -38 -14 Z' % (-52 - k * 4, -62 - k * 4, -58 - k * 6, -50 - k * 4), tc, DH_INK, 1.2)
    c.path('M -16 -28 q 10 8 20 -2', None, DH_RED, 2)
    c.path('M 26 -48 q 2 -6 5 -2 q 2 -5 4 0 q 3 -2 2 4 Z', DH_RED, DH_INK, 1)
    c.path('M 34 -38 l 7 2 l -7 3 Z', DH_YEL, DH_INK, 1)
    c.circle(28, -40, 1.2, DH_INK, None)
    c.end()
    for sgn in (-1, 1):                     # little hands hugging
        c.ellipse(x + sgn * 96, y - 120, 22, 16, '#f6e2c2', DH_INK, 2.4)


# ---------------------------------------------------------------- 16 · Cắm trại dưới sao (4:5)

def p16(c):
    W, H = c.W, c.H
    sky(c, '#0d1236', '#2c3a72', 0, 560, mid='#1a2252')
    stars(c, 110, 10, 480)
    moon(c, 500, 110, 34)
    c.path('M 120 120 l 140 60', None, '#fff6cf', 2, 0.8)              # shooting star
    star(c, 262, 182, 9, '#ffe27a')
    mountain(c, [(-10, 520), (120, 360), (230, 470), (360, 330), (500, 470), (650, 380)], '#3f4a7a')
    hill(c, [(-10, 560), (200, 520), (420, 545), (650, 515)], '#3f6a4a', '#2c4f38')
    tree(c, 560, 600, 190, 'round', '#2f5f3f')
    tree(c, 70, 610, 160, 'round', '#2f5f3f')
    c.rect(0, 600, W, 200, c.lin([(0, '#3f6a4a'), (1, '#2a4a34')]), None)
    # tent
    c.path('M 130 700 L 270 470 L 410 700 Z', c.lin([(0, '#ffb14a'), (1, '#e07a20')], 0, 0, 1, 0), INK, 3)
    c.path('M 270 470 L 240 700 L 300 700 Z', '#3a2a20', INK, 2.4)
    c.path('M 270 470 L 300 700 L 320 700 Z', '#c8601a', None, op=0.6)
    c.line([(270, 470), (270, 440)], INK, 3)
    c.path('M 270 440 l 26 8 l -26 8 Z', '#e8453c', INK, 1.6)
    # campfire + glow
    c.ellipse(470, 710, 170, 60, c.rad([(0, '#ffcf6a', 0.5), (1, '#ffcf6a', 0)]), None)
    for k in range(5):
        a = k * 0.7 - 1.4
        c.limb([(470 - math.cos(a) * 30, 724), (470 + math.cos(a) * 30, 708 - math.sin(a) * 6)], '#7a4e2e', 7)
    c.path('M 450 712 C 440 680 460 660 470 630 C 480 660 500 680 490 712 Z', c.lin([(0, '#ffe27a'), (1, '#ff5a2c')]), INK, 2.2)
    c.path('M 462 712 C 458 690 468 676 470 660 C 476 680 484 692 480 712 Z', '#fff3a0', None)
    # robot buddy + dinosaur toy friend by the fire
    c.rect(540, 640, 50, 70, '#9aa3ad', INK, 2.4, 8)
    c.rect(548, 600, 34, 36, '#c4ccd4', INK, 2.4, 8)
    for sgn in (-1, 1):
        c.circle(565 + sgn * 8, 616, 5, '#5be1d1', INK, 1.4)
    c.line([(565, 600), (565, 584)], INK, 2); c.circle(565, 580, 5, '#ff6b6b', INK, 1.4)
    c.path('M 600 712 C 596 660 610 630 630 620 C 646 612 654 628 640 636 C 650 660 650 690 642 712 Z', '#4fbf9a', INK, 2.4)
    c.circle(640, 626, 2.4, INK, None)
    for k in range(3):
        c.path('M %d %d l -8 -4 l 4 8 Z' % (612 - k * 2, 650 + k * 18), '#ffd45c', INK, 1.2)
    # sleeping-bag kid sitting by the fire
    person(c, 380, 740, 150, shirt='#3fa8e8', pants='#2f4d8f', legs='sit', hair='short', la=(40, 70), ra=(50, 80), mouth='smile', hat='cap')
# ---------------------------------------------------------------- 17 · Chăn trâu thổi sáo (4:5)

def p17(c):
    W, H = c.W, c.H
    sky(c, '#ffb46b', '#ffe3a8', 0, 520, mid='#ffcf8a')
    sun(c, 470, 300, 62, '#ffe07a', '#fff4cf')
    cloud(c, 150, 120, 1.0, '#fff6e8', '#f5cfa8')
    cloud(c, 520, 95, 0.8, '#fff6e8', '#f5cfa8')
    birds(c, [(330, 150, 1.2), (365, 170, 0.9), (395, 140, 1.0), (240, 190, 0.8)])
    hill(c, [(-10, 430), (120, 395), (260, 410), (420, 380), (560, 400), (660, 390)], '#7fb27a', '#5d9460')
    hill(c, [(-10, 470), (150, 450), (330, 470), (500, 445), (660, 462)], '#8cc46a', '#6aa84f')
    # far house on the hill
    vn_roof_house(c, 300, 452, 54, 26, '#f2e4c4', '#b8503a', '#6a4028', 0, False)
    # terraced paddy
    for k, (y0, col) in enumerate([(480, '#a6d36a'), (530, '#94c75c'), (585, '#86bb52'), (645, '#79ad48')]):
        hill(c, [(-10, y0 + 6), (200, y0 - 4), (420, y0 + 8), (660, y0 - 2)], light(col, 0.1), col, 2.2)
        for j in range(14):
            xx = 20 + j * 46 + (k % 2) * 20
            c.line([(xx, y0 + 14), (xx + 4, y0 + 30)], dark(col, 0.25), 1.4, 0.6)
    # dirt path
    c.path('M -10 800 C 120 730 260 720 330 690 C 420 650 560 660 660 640 L 660 800 Z',
           c.lin([(0, '#e6b878'), (1, '#c89058')]), INK, 2.4)
    for k in range(10):
        c.ellipse(60 + k * 60, 760 - k * 9, 6, 2.4, '#b07a44', None, op=0.6)
    tree(c, 70, 560, 360, 'bamboo')
    tree(c, 140, 540, 300, 'bamboo')
    grass_tufts(c, 0, 640, 700, 26, '#5d9a40', 10)
    # buffalo + boy
    buffalo(c, 330, 690, 1.55)
    hands = person(c, 345, 600, 178, shirt='#ffffff', pants='#2f6fd1', shorts=True, legs='sit', hair='tuft',
                   la=(55, 120), ra=(70, 105), mouth='flute', eyes='closed')
    # flute from the mouth out to the right
    mx, my = 346, 600 - 178 * 0.81
    c.limb([(mx - 4, my + 2), (mx + 86, my + 22)], '#d9a441', 5)
    for k in range(4):
        c.circle(mx + 28 + k * 13, my + 9 + k * 3.1, 1.5, INK, None)
    # music notes
    for nx, ny, col in ((450, 380, '#e8453c'), (492, 345, '#5b6ee1'), (528, 392, '#2f9e6e')):
        c.ellipse(nx, ny, 7, 5.5, col, INK, 1.8, rot=-20)
        c.line([(nx + 6, ny - 2), (nx + 6, ny - 30), (nx + 16, ny - 24)], INK, 2.2)
    flower(c, 560, 730, '#ff7a8a', 5)
    flower(c, 600, 715, '#ffd45c', 4.5, '#e8453c')
    flower(c, 40, 745, '#ffffff', 4.5)


# ---------------------------------------------------------------- 18 · Thả diều đồng lúa chín (sq)

def butterfly_kite(c, x, y, s):
    c.begin(x, y, s)
    for sgn in (-1, 1):
        c.path('M 0 0 C %d -50 %d -60 %d -30 C %d -10 %d 0 0 0 Z' % (sgn * 30, sgn * 90, sgn * 100, sgn * 96, sgn * 60), c.lin([(0, '#ff7a3c'), (1, '#e8453c')]), INK, 2.4)
        c.path('M 0 4 C %d 10 %d 40 %d 50 C %d 30 %d 14 0 4 Z' % (sgn * 30, sgn * 70, sgn * 50, sgn * 30, sgn * 14), '#ffd45c', INK, 2.2)
        c.circle(sgn * 56, -30, 12, '#ffd45c', INK, 1.8)
        c.circle(sgn * 40, 26, 7, '#e8453c', INK, 1.6)
    c.ellipse(0, 4, 7, 34, '#3a2a20', INK, 2)
    c.path('M -4 -30 q -10 -20 -20 -22 M 4 -30 q 10 -20 20 -22', None, INK, 2)
    c.line([(-110, -30), (110, -30)], '#8a5a34', 2.4)
    c.end()


def haystack(c, x, y, s):
    c.path('M %d %d C %d %d %d %d %d %d C %d %d %d %d %d %d Z' % (x - 40 * s, y, x - 44 * s, y - 40 * s, x - 10 * s, y - 70 * s, x, y - 72 * s, x + 10 * s, y - 70 * s, x + 44 * s, y - 40 * s, x + 40 * s, y),
           c.lin([(0, '#f6d46a'), (1, '#c8962e')]), INK, 2.4)
    c.line([(x, y - 72 * s), (x, y - 92 * s)], '#8a5a34', 3)
    for k in range(5):
        c.path('M %.1f %.1f q 8 -4 16 0' % (x - 30 * s + k * 12 * s, y - 20 * s - (k % 2) * 14 * s), None, '#a87a2a', 1.6)


def p18(c):
    W, H = c.W, c.H
    sky(c, '#6fc0f0', '#e6f6ff', 0, 430)
    cloud(c, 170, 110, 0.9)
    cloud(c, 560, 90, 0.7)
    butterfly_kite(c, 470, 150, 1.3)
    kite_diamond(c, 170, 210, 1.2, '#9b6be0', '#ffffff')
    # village line
    hill(c, [(-10, 400), (240, 385), (480, 400), (730, 380)], '#7fb27a', '#5d9460')
    for vx in (80, 160, 420, 520, 620):
        vn_roof_house(c, vx, 402, 50, 22, '#f2e4c4', '#b8503a', '#6a4028', 0, False)
    tree(c, 300, 405, 90, 'round', '#4f8f4a')
    tree(c, 690, 405, 80, 'bamboo')
    # golden rice
    c.rect(0, 410, W, 310, c.lin([(0, '#f6d46a'), (1, '#d9a032')]), INK, 2.4)
    R = c.rnd
    for k in range(240):
        rx, ry = R.uniform(0, W), R.uniform(420, 720)
        hh = 8 + (ry - 410) / 14
        c.path('M %.1f %.1f q 3 %.1f 8 %.1f' % (rx, ry, -hh, -hh * 0.6), None, R.choice(['#c8902a', '#e8b84a', '#b07a20']), 1.6, 0.8)
    # path through the field
    c.path('M 280 720 C 330 620 360 520 380 420 L 410 420 C 420 520 470 620 560 720 Z', c.lin([(0, '#e8c88a'), (1, '#c8a060')]), INK, 2.2)
    haystack(c, 120, 520, 1.2)
    haystack(c, 620, 560, 1.5)
    h1 = person(c, 360, 660, 190, shirt='#ffffff', pants='#2f5fb3', shorts=True, legs='walk', hair='short', la=(160, 10), ra=(20, 30), mouth='open')
    h2 = person(c, 460, 660, 180, shirt='#e8453c', skirt='#2f4d8f', female=True, legs='walk', hair='pigtails', la=(30, 40), ra=(160, 10), mouth='smile')
    c.curve([h1['l'], (260, 400), (170, 240)], INK, 1.4)
    c.curve([h2['r'], (500, 330), (470, 180)], INK, 1.4)
    dog(c, 250, 670, 1.8, col='#c98b4e')


# ---------------------------------------------------------------- 19 · Nhà ngoại (3:4)

def p19(c):
    W, H = c.W, c.H
    sky(c, '#8fd3ff', '#e6f6ff', 0, 430)
    cloud(c, 130, 90, 0.8)
    cloud(c, 470, 130, 0.6)
    tree(c, 520, 470, 330, 'palm', trunk='#8a6a46')
    tree(c, 60, 450, 200, 'bamboo')
    hill(c, [(-10, 430), (300, 418), (610, 430)], '#8cc46a', '#6aa84f')
    vn_roof_house(c, 110, 470, 360, 150, '#efdcb4', '#c0533a', '#7a4e2e', 2, True)
    # brick yard
    c.rect(0, 470, W, 330, c.lin([(0, '#d9774a'), (1, '#b8562e')]), INK, 2.6)
    for j in range(10):
        y = 470 + j * 34
        c.line([(0, y), (W, y)], '#8a3e20', 1.4, 0.7)
        for i in range(12):
            x = i * 56 + (j % 2) * 28
            c.line([(x, y), (x, y + 34)], '#8a3e20', 1.2, 0.6)
    # well + water jar
    c.ellipse(90, 640, 60, 20, '#8f9aa6', INK, 2.4)
    c.rect(30, 640, 120, 70, c.lin([(0, '#9aa5b0'), (1, '#6f7a86')]), INK, 2.4, 6)
    c.ellipse(90, 640, 46, 13, '#2f4f6a', INK, 2)
    c.path('M 470 700 C 440 690 440 620 470 610 L 530 610 C 560 620 560 690 530 700 Z', c.lin([(0, '#a86a3a'), (1, '#6a3a1a')], 0, 0, 1, 0), INK, 2.6)
    c.ellipse(500, 610, 32, 9, '#5a3a20', INK, 2)
    # bench with grandma + child
    c.rect(210, 610, 200, 14, '#8a5a34', INK, 2.2, 3)
    for lx in (224, 394):
        c.rect(lx - 5, 624, 10, 46, '#6a4028', INK, 2)
    person(c, 270, 650, 170, adult=True, female=True, shirt='#7a5aa8', pants='#2b2119', legs='sit', hair='bun', hair_col='#d8d8d8', la=(25, 60), ra=(30, 70), mouth='smile')
    person(c, 350, 650, 125, shirt='#ffd45c', pants='#2f5fb3', shorts=True, legs='sit', hair='short', la=(30, 60), ra=(20, 40), mouth='open')
    chicken(c, 450, 760, 1.6, rooster=False)
    chicken(c, 520, 770, 0.9)
    chicken(c, 560, 760, 0.9)
    # clothesline
    c.curve([(470, 360), (540, 380), (600, 362)], INK, 1.6)
    c.rect(500, 372, 26, 34, '#5b8fd1', INK, 1.8)
    c.rect(540, 376, 22, 28, '#e8453c', INK, 1.8)


# ---------------------------------------------------------------- 20 · Cổng trường (sq)

def p20(c):
    W, H = c.W, c.H
    sky(c, '#7cc8f2', '#e6f6ff', 0, 420)
    cloud(c, 140, 80, 0.8)
    cloud(c, 560, 60, 0.6)
    # school building
    c.rect(170, 150, 420, 260, c.lin([(0, '#ffe08a'), (1, '#f0c24a')]), INK, 2.8)
    c.path(poly([(150, 156), (380, 96), (610, 156)]), c.lin([(0, '#e06a3a'), (1, '#b8452a')]), INK, 2.8)
    c.rect(150, 150, 460, 14, '#c0533a', INK, 2.2)
    for row in range(2):
        for k in range(5):
            wx = 196 + k * 80
            wy = 190 + row * 100
            c.rect(wx, wy, 50, 60, '#5aa88a', INK, 2.2, 3)
            c.line([(wx + 25, wy), (wx + 25, wy + 60)], INK, 1.6)
    c.circle(380, 128, 18, '#ffffff', INK, 2.2)
    c.line([(380, 128), (380, 116)], INK, 2); c.line([(380, 128), (390, 128)], INK, 2)
    # flag
    c.line([(560, 150), (560, 40)], INK, 3.4)
    c.rect(560, 42, 60, 40, '#da251d', INK, 2.2)
    star(c, 590, 62, 12, '#ffff00', 1.2)
    # gate
    c.rect(150, 410, 460, 12, '#8a5a34', None)
    for gx in (190, 556):
        c.rect(gx, 300, 22, 160, '#f6ead0', INK, 2.4)
    c.path('M 180 330 C 260 270 500 270 580 330 L 580 370 C 500 310 260 310 180 370 Z', c.lin([(0, '#3f7fd1'), (1, '#2a5fa8')]), INK, 2.6)
    c.text(380, 335, 'TRƯỜNG TIỂU HỌC', 24, '#ffffff', ls=1)
    for k in range(9):
        c.line([(230 + k * 36, 360), (230 + k * 36, 460)], '#3a3f4c', 4)
    c.line([(220, 380), (540, 380)], '#3a3f4c', 4)
    # yard
    c.rect(0, 440, W, 280, c.lin([(0, '#f1e0b8'), (1, '#d9c08a')]), INK, 2.4)
    # flamboyant tree with red flowers
    tree(c, 90, 520, 330, 'round', '#4f9a3a', flowers=['#e8453c', '#ff6a3c', '#d22f2f'])
    for k in range(14):
        c.ellipse(40 + k * 24, 560 + (k % 3) * 18, 5, 3, '#e8453c', None, op=0.9)
    # pupils
    person(c, 330, 680, 210, shirt='#ffffff', skirt='#2f4d8f', female=True, hair='pigtails', scarf=True, bag='#e8453c', la=(15, 20), ra=(25, 30), mouth='smile')
    person(c, 430, 680, 215, shirt='#ffffff', pants='#2f4d8f', hair='short', scarf=True, bag='#3fa8e8', la=(20, 30), ra=(150, 10), mouth='open')
    # ice cream cart
    c.rect(560, 520, 130, 90, '#ffffff', INK, 2.6, 8)
    c.path('M 550 520 l 150 0 l -16 -40 l -118 0 Z', '#e8453c', INK, 2.4)
    for k in range(4):
        c.path('M %d 480 l 0 40' % (582 + k * 30), None, '#ffffff', 6)
    c.circle(585, 620, 18, '#3a3f4c', INK, 2.4); c.circle(665, 620, 18, '#3a3f4c', INK, 2.4)
    c.circle(585, 620, 6, '#9aa3ad', None); c.circle(665, 620, 6, '#9aa3ad', None)
    c.path('M 610 560 l 10 30 l 10 -30 Z', '#e0a050', INK, 1.8)
    c.circle(620, 552, 12, '#ff9ab8', INK, 1.8)


# ---------------------------------------------------------------- 21 · Bộ đội giúp dân (sq)

def p21(c):
    W, H = c.W, c.H
    sky(c, '#8fd3ff', '#eaf7ff', 0, 400)
    cloud(c, 120, 90, 0.8)
    cloud(c, 560, 110, 0.7)
    mountain(c, [(-10, 330), (110, 220), (230, 320), (360, 200), (500, 320), (620, 230), (730, 300)], '#6a9a7a')
    hill(c, [(-10, 400), (240, 380), (480, 395), (730, 378)], '#9ccf6a', '#6fae52')
    c.rect(0, 400, W, 320, c.lin([(0, '#f6d46a'), (1, '#d9a032')]), INK, 2.4)
    R = c.rnd
    for k in range(200):
        rx, ry = R.uniform(0, W), R.uniform(410, 720)
        hh = 8 + (ry - 400) / 14
        c.path('M %.1f %.1f q 3 %.1f 8 %.1f' % (rx, ry, -hh, -hh * 0.6), None, R.choice(['#c8902a', '#e8b84a', '#b07a20']), 1.6, 0.8)
    # rice sheaves on the ground
    for bx, by in ((560, 520), (620, 540), (110, 560)):
        c.path('M %d %d l -16 -50 l 32 0 Z' % (bx, by), '#e8b84a', INK, 2)
        c.rect(bx - 8, by - 30, 16, 6, '#8a5a34', None)
    # soldier with mũ cối holding a sheaf of rice (no weapon)
    s = person(c, 360, 680, 270, adult=True, shirt='#6f8a42', pants='#5f7536', hair='short', hat='coi', la=(25, 40), ra=(150, 20), mouth='smile', belt='#8a5a34', collar='#5f7536', sleeve_long=True)
    sx, sy = s['r']
    for k in range(9):
        a = -0.7 + k * 0.17
        c.curve([(sx, sy + 10), (sx + math.sin(a) * 30, sy - 40), (sx + math.sin(a) * 60, sy - 80 - abs(k - 4) * 4)], '#c8902a', 2.4)
        c.ellipse(sx + math.sin(a) * 60, sy - 84 - abs(k - 4) * 4, 4, 8, '#e8b84a', INK, 1.2)
    c.rect(sx - 10, sy - 4, 20, 10, '#8a5a34', INK, 1.6)
    # girl offering flowers
    g = person(c, 210, 680, 170, shirt='#ffffff', skirt='#e8453c', female=True, hair='bob', la=(20, 30), ra=(110, 40), mouth='smile')
    gx, gy = g['r']
    for k, col in enumerate(('#ff6b8a', '#ffd45c', '#ffffff')):
        flower(c, gx + 10 + k * 10, gy - 20 - (k % 2) * 10, col, 5)
    c.line([(gx, gy), (gx + 14, gy - 16)], '#4f8f3a', 2.4)
    # farmer with nón lá and a sickle
    f = person(c, 540, 690, 230, adult=True, female=True, shirt='#5b8fd1', pants='#2b2119', hair='bun', hat='nonla', la=(30, 50), ra=(40, 70), mouth='smile')
    fx, fy = f['r']
    c.path('M %.1f %.1f q 14 -24 28 -8' % (fx, fy), None, INK, 5); c.path('M %.1f %.1f q 14 -24 28 -8' % (fx, fy), None, '#9aa3ad', 3)


# ---------------------------------------------------------------- 22 · Ô ăn quan dưới gốc đa (sq)

def p22(c):
    W, H = c.W, c.H
    sky(c, '#8fd3ff', '#eaf7ff', 0, 380)
    cloud(c, 560, 90, 0.8)
    # village gate (cổng làng)
    c.rect(470, 180, 170, 200, '#efdcb4', INK, 2.6)
    c.path('M 450 186 Q 470 140 500 136 L 610 136 Q 640 140 660 186 Z', '#c0533a', INK, 2.6)
    c.path('M 520 380 L 520 250 Q 555 214 590 250 L 590 380 Z', '#5a3a28', INK, 2.4)
    c.rect(455, 186, 200, 14, '#b8452a', INK, 2)
    c.rect(0, 370, W, 350, c.lin([(0, '#f1dcae'), (1, '#d8b878')]), INK, 2.4)
    tree(c, 170, 420, 420, 'banyan', '#4f9a4a')
    # ô ăn quan board drawn on the ground (perspective)
    bx, by = 380, 600
    c.path(poly([(bx - 230, by + 40), (bx + 230, by + 40), (bx + 190, by - 30), (bx - 190, by - 30)]), '#e8cc94', INK, 2.6)
    c.path('M %d %d C %d %d %d %d %d %d' % (bx - 190, by - 30, bx - 260, by - 20, bx - 270, by + 40, bx - 230, by + 40), '#e8cc94', INK, 2.6)
    c.path('M %d %d C %d %d %d %d %d %d' % (bx + 190, by - 30, bx + 260, by - 20, bx + 270, by + 40, bx + 230, by + 40), '#e8cc94', INK, 2.6)
    c.line([(bx - 210, by + 5), (bx + 210, by + 5)], INK, 2.2)
    for k in range(1, 5):
        t = k / 5
        c.line([(bx - 190 + 380 * t, by - 30), (bx - 230 + 460 * t, by + 40)], INK, 2.2)
    R = c.rnd
    for k in range(5):
        for row in (0, 1):
            cx = bx - 172 + k * 84 + (row * -8)
            cy = by - 12 + row * 34
            for _ in range(5):
                c.circle(cx + R.uniform(-14, 14), cy + R.uniform(-6, 6), 4, R.choice(['#5a5a64', '#8a8a94', '#6a5a4a']), INK, 1)
    c.circle(bx - 250, by + 6, 12, '#3a3a44', INK, 1.6)
    c.circle(bx + 250, by + 6, 12, '#3a3a44', INK, 1.6)
    # kids around the board
    person(c, 250, 560, 160, shirt='#ffd45c', pants='#2f5fb3', shorts=True, legs='sit', hair='short', la=(30, 60), ra=(60, 50), mouth='open')
    person(c, 520, 560, 155, shirt='#ffffff', skirt='#e8453c', female=True, legs='sit', hair='pigtails', la=(60, 50), ra=(30, 60), mouth='smile', flip=True)
    person(c, 380, 520, 150, shirt='#9b6be0', pants='#2f4d8f', hair='short', la=(10, 20), ra=(10, 20), mouth='smile')
    person(c, 400, 720, 170, shirt='#3fa8e8', pants='#2f4d8f', shorts=True, legs='sit', hair='tuft', la=(60, 60), ra=(40, 60), mouth='open')


# ---------------------------------------------------------------- 23 · Kéo co ngày hội (sq)

def p23(c):
    W, H = c.W, c.H
    sky(c, '#8fd3ff', '#eaf7ff', 0, 360)
    cloud(c, 120, 70, 0.7)
    # communal house (đình)
    c.rect(150, 210, 420, 150, '#efdcb4', INK, 2.6)
    c.path('M 110 216 Q 130 150 200 140 L 520 140 Q 590 150 610 216 Z', c.lin([(0, '#d06a40'), (1, '#a8452a')]), INK, 2.8)
    c.path('M 110 216 q -14 -10 -6 -28 M 610 216 q 14 -10 6 -28', None, INK, 3)
    for k in range(7):
        c.rect(170 + k * 60, 216, 14, 144, '#8a3a24', INK, 2)
    c.rect(150, 300, 420, 60, '#5a3a28', None, op=0.25)
    # bunting
    for row, y0 in ((0, 70), (1, 110)):
        c.curve([(-10, y0), (360, y0 + 50), (730, y0)], INK, 1.6)
        for k in range(16):
            t = k / 15
            x = -10 + 740 * t
            y = y0 + 50 * (1 - (2 * t - 1) ** 2) * 1.0
            col = ['#e8453c', '#ffd45c', '#3fa8e8', '#2f9e6e'][(k + row) % 4]
            c.path(poly([(x - 12, y), (x + 12, y), (x, y + 24)]), col, INK, 1.6)
    c.rect(0, 360, W, 360, c.lin([(0, '#e8d6a0'), (1, '#cfb478')]), INK, 2.4)
    # rope
    c.limb([(20, 570), (700, 560)], '#c8a060', 9)
    for k in range(20):
        c.line([(30 + k * 34, 566), (40 + k * 34, 574)], '#8a6a3a', 2)
    c.rect(352, 548, 14, 30, '#e8453c', INK, 1.8)
    # two teams leaning back
    for k, (px, col, fl) in enumerate(((120, '#e8453c', False), (200, '#e8453c', False), (280, '#e8453c', False))):
        person(c, px, 690, 170, shirt=col, pants='#2b2119', legs='walk', hair='short', la=(80, 10), ra=(80, 10), mouth='open', flip=False)
    for k, (px, col) in enumerate(((440, '#3fa8e8'), (520, '#3fa8e8'), (600, '#3fa8e8'))):
        person(c, px, 690, 170, shirt=col, pants='#2b2119', legs='walk', hair='tuft', la=(80, 10), ra=(80, 10), mouth='open', flip=True)
    # little referee with a flag
    r = person(c, 360, 700, 120, shirt='#ffd45c', pants='#2f5fb3', shorts=True, hair='pigtails', female=True, la=(160, 10), ra=(20, 20), mouth='open')
    c.line([r['l'], (r['l'][0], r['l'][1] - 50)], '#8a5a34', 3)
    c.path('M %.1f %.1f l 30 8 l -30 10 Z' % (r['l'][0], r['l'][1] - 50), '#e8453c', INK, 1.6)



PICS = {
    1: (p01, 'sq'), 2: (p02, 'sq'), 3: (p03, 'sq'), 4: (p04, 'sq'), 5: (p05, 'p34'), 6: (p06, 'p34'), 7: (p07, 'sq'), 8: (p08, 'sq'),
    9: (p09, 'p45'), 10: (p10, 'p45'), 11: (p11, 'p34'), 12: (p12, 'p34'), 13: (p13, 'p34'), 14: (p14, 'p45'), 15: (p15, 'p45'), 16: (p16, 'p45'),
    17: (p17, 'p45'), 18: (p18, 'sq'), 19: (p19, 'p34'), 20: (p20, 'sq'), 21: (p21, 'sq'), 22: (p22, 'sq'), 23: (p23, 'sq'),
}
