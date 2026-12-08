"""
Export store icons from the master app icon (art-src/core/app_icon_1024.png).

Run from the repo root:  python3 store-assets/tools/make_icons.py
  -> store-assets/icons/ios/AppStore-1024.png      App Store Connect (1024x1024, RGB, no alpha)
  -> store-assets/icons/ios/Icon-<px>.png           every in-app iPhone size (same as AppIcon.appiconset)
  -> store-assets/icons/android/PlayStore-512.png   Google Play listing icon (512x512, 32-bit PNG)
Re-run after changing the icon with art-src/core/app_icon.py.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src/core/app_icon_1024.png"
OUT = ROOT / "store-assets/icons"
IOS_SIZES = [29, 40, 57, 58, 60, 80, 87, 114, 120, 180]

src = Image.open(SRC).convert("RGB")  # App Store rejects alpha
assert src.size == (1024, 1024), src.size
(OUT / "ios").mkdir(parents=True, exist_ok=True)
(OUT / "android").mkdir(parents=True, exist_ok=True)

src.save(OUT / "ios/AppStore-1024.png", optimize=True)
for px in IOS_SIZES:
    src.resize((px, px), Image.LANCZOS).save(OUT / f"ios/Icon-{px}.png", optimize=True)
src.resize((512, 512), Image.LANCZOS).convert("RGBA").save(OUT / "android/PlayStore-512.png", optimize=True)
print("icons written to", OUT)
