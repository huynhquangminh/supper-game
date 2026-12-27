"""Render the redrawn Ghép Tranh pictures: SVG (scenes.py) -> PNG -> light pencil pass. Usage: python3 render.py out_dir [pic numbers]"""
import sys, os, importlib, cv2, numpy as np, cairosvg
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes
SIZES = {'sq': (720, 720), 'p34': (600, 800), 'p45': (640, 800)}

def pencil(img, seed):
    """Light colored-pencil texture + paper grain over the clean vector render (keeps the detail)."""
    rng = np.random.default_rng(seed)
    h, w = img.shape[:2]
    f = img.astype(np.float32) / 255
    def streaks(angle, length):
        k = np.zeros((length, length), np.float32); c = length // 2; a = np.deg2rad(angle)
        cv2.line(k, (int(c - np.cos(a) * c), int(c - np.sin(a) * c)), (int(c + np.cos(a) * c), int(c + np.sin(a) * c)), 1.0, 1)
        k /= k.sum()
        z = cv2.filter2D(rng.random((h, w)).astype(np.float32), -1, k, borderType=cv2.BORDER_REFLECT)
        return (z - z.mean()) / (z.std() + 1e-6)
    tex = cv2.GaussianBlur(streaks(35, 15) * 0.8 + streaks(-55, 9) * 0.3, (0, 0), 0.5)[..., None]
    gray = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)[..., None]
    amt = (0.05 + 0.08 * gray) * (gray > 0.2)
    f = np.where(tex > 0, f * (1 - np.clip(tex, 0, 2.5) * amt * 0.5), f + np.clip(-tex, 0, 2.5) * amt * 0.45 * (1 - f))
    small = rng.standard_normal((h // 50 + 2, w // 50 + 2)).astype(np.float32)
    f = f + cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)[..., None] * 0.012
    gy, gx = np.mgrid[0:h, 0:w].astype(np.float32)
    vig = 1 - 0.08 * np.clip(((gx / w - 0.5) ** 2 + (gy / h - 0.5) ** 2) * 2.2, 0, 1)
    return (np.clip(f * vig[..., None], 0, 1) * 255).astype(np.uint8)

def render(n, out):
    fn, shape = scenes.PICS[n]
    W, H = SIZES[shape]
    c = scenes.new(W, H, n)
    fn(c)
    svg = c.svg()
    open(os.path.join(out, 'pic%02d.svg' % n), 'w').write(svg)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=W * 2, output_height=H * 2)
    img = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(out, 'pic%02d.png' % n), pencil(img, n * 131))

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    nums = [int(a) for a in sys.argv[2:]] or sorted(scenes.PICS)
    for n in nums:
        render(n, out); print('pic%02d' % n)
