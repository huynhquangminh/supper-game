"""Game 07 Ghép Tranh — "hand-drawn tile" style pass (user 2026-12-27: make the old flat pictures look like the round-4 tiles:
colored pencil / marker texture, wobbly ink lines, paper grain, warm colours, soft shading near outlines).
Works on the exported PNGs (the SVG drawings stay as they are). Usage: python3 stylize.py <in_dir> <out_dir> [pic names...]"""
import sys, os, glob, cv2, numpy as np

def smooth_noise(h, w, scale, rng):
    small = rng.standard_normal((max(2, h // scale), max(2, w // scale))).astype(np.float32)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)

def hatch_texture(h, w, rng, angle=35, density=0.022):
    """Grey 0..1 map of short pencil strokes (mostly one direction, a few crossing)."""
    t = np.zeros((h, w), np.float32)
    n = int(h * w * density / 10)
    for k in range(n):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        a = np.deg2rad(angle + rng.normal(0, 6) + (90 if rng.random() < 0.18 else 0))
        L = rng.uniform(10, 26)
        dx, dy = np.cos(a) * L / 2, np.sin(a) * L / 2
        cv2.line(t, (int(x - dx), int(y - dy)), (int(x + dx), int(y + dy)), float(rng.uniform(0.35, 1.0)), 1, cv2.LINE_AA)
    return cv2.GaussianBlur(t, (0, 0), 0.6)

def stylize(img, seed):
    rng = np.random.default_rng(seed)
    h, w = img.shape[:2]
    f = img.astype(np.float32) / 255
    # 1. wobble: smooth sub-pixel displacement so straight vector lines look hand-drawn
    dx = smooth_noise(h, w, 40, rng) * 1.6 + smooth_noise(h, w, 9, rng) * 0.5
    dy = smooth_noise(h, w, 40, rng) * 1.6 + smooth_noise(h, w, 9, rng) * 0.5
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    f = cv2.remap(f, gx + dx, gy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    gray = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    # 2. ink: dark outlines a bit heavier and warmer, plus a faint second "sketch" line offset
    ink = (gray < 0.22).astype(np.float32)
    ink = cv2.dilate(ink, np.ones((2, 2), np.uint8))
    ink = cv2.GaussianBlur(ink, (0, 0), 0.7)
    sketch = np.roll(np.roll(ink, 2, 0), -1, 1) * 0.25
    # 3. soft shading: colour builds up near outlines (marker look), lighter in the middle of shapes
    edges = cv2.Canny((f * 255).astype(np.uint8), 40, 110)
    dist = cv2.distanceTransform(255 - edges, cv2.DIST_L2, 3)
    shade = np.clip(1 - dist / 14, 0, 1) * 0.13
    highlight = np.clip((dist - 18) / 40, 0, 1) * 0.06
    # 4. colour: warmer, a little more saturated
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.08, 0, 1)
    f = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    f = f * np.float32([0.95, 0.99, 1.03])
    f = f * (1 - shade[..., None]) + highlight[..., None] * (1 - f)
    # 5. coloured pencil: streaky directional texture (strokes ~35°, a lighter cross layer); pencil pressure darkens,
    #    gaps let the paper show through (stronger on light / mid fills, never on the ink)
    def streaks(angle, length):
        k = np.zeros((length, length), np.float32)
        c = length // 2
        a = np.deg2rad(angle)
        cv2.line(k, (int(c - np.cos(a) * c), int(c - np.sin(a) * c)), (int(c + np.cos(a) * c), int(c + np.sin(a) * c)), 1.0, 1)
        k /= k.sum()
        z = cv2.filter2D(rng.random((h, w)).astype(np.float32), -1, k, borderType=cv2.BORDER_REFLECT)
        return (z - z.mean()) / (z.std() + 1e-6)
    tex = streaks(35, 17) * 0.8 + streaks(-55, 11) * 0.35
    tex = cv2.GaussianBlur(tex, (0, 0), 0.5)
    lum = gray[..., None]
    amt = (0.10 + 0.10 * lum) * (1 - ink[..., None])
    t3 = tex[..., None]
    f = np.where(t3 > 0, f * (1 - np.clip(t3, 0, 2.5) * amt * 0.55), f + np.clip(-t3, 0, 2.5) * amt * 0.45 * (1 - f))
    paper = smooth_noise(h, w, 60, rng) * 0.012
    f = f + paper[..., None]
    # ink on top
    inkcol = np.float32([0.10, 0.11, 0.16])
    f = f * (1 - ink[..., None] * 0.85) + inkcol * ink[..., None] * 0.85
    f = f * (1 - sketch[..., None]) + inkcol * sketch[..., None]
    # 6. gentle vignette like a printed tile
    yy, xx = (gy / h - 0.5), (gx / w - 0.5)
    vig = 1 - 0.10 * np.clip((xx ** 2 + yy ** 2) * 2.2, 0, 1)
    f = f * vig[..., None]
    return (np.clip(f, 0, 1) * 255).astype(np.uint8)

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    names = sys.argv[3:] or [os.path.splitext(os.path.basename(p))[0] for p in sorted(glob.glob(os.path.join(src, 'pic*.png')))]
    os.makedirs(out, exist_ok=True)
    for nm in names:
        img = cv2.imread(os.path.join(src, nm + '.png'), cv2.IMREAD_COLOR)
        res = stylize(img, int(nm[3:]) * 977)
        cv2.imwrite(os.path.join(out, nm + '.png'), res)
        print(nm, res.shape)
