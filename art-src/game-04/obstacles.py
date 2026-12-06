"""Extra original obstacles for game-04. Cactus (added 2026-11-23): potted cactus, landing on it costs a life."""
from sprites import SPRITES, K

SPRITES['cactus'] = dict(pal={'K': K, 'G': '#4CAF50', 'g': '#2E7D32', 'L': '#8BD86B', 'Y': '#FFF3B0',
                              'F': '#FF6FA8', 'R': '#C8643C', 'r': '#8E3F22'}, rows=[
    ".....KK.....",
    "....KFFK....",
    "....KGGK....",
    "...KGLGGK...",
    "KK.KGLGGK.KK",
    "KGKKGLGGKKGK",
    "KGGGGLGGGGGK",
    ".KggGLGGggK.",
    "..YKGLGGKY..",
    "...KGLGGK...",
    "...KgGGgK...",
    ".KKKKKKKKKK.",
    ".KRRRRRRRRK.",
    "..KRrRRrRK..",
    "..KrrrrrrK..",
    "...KKKKKK...",
])
for r in SPRITES['cactus']['rows']:
    assert len(r) == 12, r
