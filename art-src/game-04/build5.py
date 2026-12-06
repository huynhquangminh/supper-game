"""Re-draw the game-04 screen-flow artboards with Tí Phù Thủy (approved 2026-11-23)."""
import sys
sys.path.insert(0, '/home/claude/g2gen')
from sprites import SPRITES
import build2   # defines the old tick_* frames
import wizard
for old, new in [('hero_tick', 'wiz_idle'), ('tick_run1', 'wiz_run1'), ('tick_run2', 'wiz_run2'), ('tick_fall', 'wiz_fall'), ('tick_hurt', 'wiz_hurt')]:
    SPRITES[old] = SPRITES[new]
import build3
OUT = '/home/claude/g2/project/'
for fn, html in build3.files.items():
    open(OUT + fn, 'w').write(html)
print(list(build3.files))
