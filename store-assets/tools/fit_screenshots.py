"""
Turn raw iPhone screenshots into App Store sizes.

1. Put screenshots (PNG/JPG, portrait) into store-assets/screenshots/raw/
   Name them in display order, e.g. 01-con-pho.png, 02-bird-jump.png ...
2. Run from the repo root:  python3 store-assets/tools/fit_screenshots.py
   -> screenshots/ios-6.9/<name>.png  1320x2868 (6.9" slot, required)
   -> screenshots/ios-6.5/<name>.png  1242x2688 (6.5" slot, optional backup)
   -> screenshots/ios-6.3/<name>.png  1206x2622 (6.3" slot)
Images are scaled to cover the target and centre-cropped (iPhone 15 shots 1179x2556 only
lose ~1 px), and saved as RGB without alpha (App Store rejects transparency).
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "store-assets/screenshots/raw"
TARGETS = {"ios-6.9": (1320, 2868), "ios-6.5": (1242, 2688), "ios-6.3": (1206, 2622)}

files = sorted(p for p in RAW.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg"))
if not files:
    print("No screenshots in", RAW)
for p in files:
    im = Image.open(p).convert("RGB")
    if im.width > im.height:
        print("skip (landscape):", p.name)
        continue
    for folder, (tw, th) in TARGETS.items():
        k = max(tw / im.width, th / im.height)
        w, h = round(im.width * k), round(im.height * k)
        r = im.resize((w, h), Image.LANCZOS)
        x, y = (w - tw) // 2, (h - th) // 2
        out = ROOT / "store-assets/screenshots" / folder / (p.stem + ".png")
        r.crop((x, y, x + tw, y + th)).save(out, optimize=True)
    print("ok:", p.name, im.size)
