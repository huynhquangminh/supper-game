"""Original pixel-art sprites for MixMapG game 2 (draft). Each sprite: rows of chars + palette."""

K = '#1A1423'  # outline

SPRITES = {
    # ---------- Heroes ----------
    'hero_tick': dict(pal={'K': K, 'H': '#5A3A22', 'Y': '#C08A2E', 'G': '#7FD3E8', 'W': '#FFFFFF',
                           'S': '#F2B98A', 'R': '#C2454A', 'O': '#FF8A3D', 'T': '#2BA39A',
                           'D': '#1C6E68', 'P': '#8A93A0', 'B': '#3B2A20'}, rows=[
        "....KKKKKK......",
        "...KHHHHHHK.....",
        "..KHHHHHHHHK....",
        "..KYYGGYYGGK....",
        "..KYGWGYGWGK....",
        "..KHSSSSSSSK....",
        "..KSSSKSSKSK....",
        "..KSSSSSSSSK....",
        "...KSSSRRSK.....",
        "..KOOOOOOOK.....",
        ".KTTTOTTTTTKPK..",
        "KSKTTTTTTTKPPK..",
        "KSKTTDDTTTKPK...",
        "..KTTTTTTTK.....",
        "..KBBK.KBBK.....",
        ".KBBBK.KBBBK....",
    ]),
    'hero_na': dict(pal={'K': K, 'U': '#E85D9A', 'u': '#B23A73', 'C': '#FFD23F', 'c': '#D9A81E',
                         'S': '#F2B98A', 'H': '#2B2233', 'B': '#4C6EF5'}, rows=[
        "....KKKKKKK.....",
        "..KKUUUUUUUKK...",
        ".KUUuUUUUuUUUK..",
        "KUUUuUUUUuUUUUK.",
        "KKKKKKKKKKKKKKK.",
        ".......K........",
        "....KKKKK.K.....",
        "...KCCCCCKK.....",
        "..KCHHHHHCK.....",
        "..KCSSSSSCK.....",
        "..KCSKSSKCK.....",
        "..KCSSSSSCK.....",
        "..KCCCCCCCK.....",
        ".KCCcCCCcCCK....",
        ".KSKCCCCCKSK....",
        "..KCCCCCCCK.....",
        "..KBBK.KBBK.....",
        ".KBBBK.KBBBK....",
    ]),
    'hero_bo': dict(pal={'K': K, 'A': '#FF5D5D', 'M': '#9AA5B1', 'm': '#5F6B78', 'V': '#2EE6A8',
                         'W': '#E9FFF7', 'Z': '#FFC93C'}, rows=[
        ".......A........",
        ".......K........",
        "...KKKKKKKKK....",
        "..KMMMMMMMMMK...",
        "..KMKKKKKKKMK...",
        "..KMKVVVWVKMK...",
        "..KMKVVVVVKMK...",
        "..KMKKKKKKKMK...",
        "..KMMMMMMMMMK...",
        "..KmmmmmmmmmK...",
        "...KKKKKKKKK....",
        "....KMMMMMK.....",
        "....KMmMmMK.....",
        "....KKKKKKK.....",
        ".....Z...Z......",
        "....ZZZ.ZZZ.....",
    ]),
    # ---------- Enemies ----------
    'beetle': dict(pal={'K': K, 'P': '#8B5CF6', 'L': '#C4B5FD', 'D': '#5B3AB0', 'W': '#FFFFFF'}, rows=[
        ".....KKKKKK.....",
        "...KKPPPPPPKK...",
        "..KPPLLPPPPPPK..",
        ".KPPLLPPPPPPPPK.",
        ".KPPPPPPPPPPPPKK",
        ".KDDDDDDDDDDDKWK",
        ".KKKKKKKKKKKKKKK",
        "..K.K..K..K.K...",
        ".K..K..K..K..K..",
    ]),
    'pangolin': dict(pal={'K': K, 'S': '#D9822B', 's': '#8C4A12', 'F': '#E8B08A', 'W': '#FFFFFF'}, rows=[
        "......KKKKKK........",
        "....KKSsSsSsKK......",
        "...KSsSSsSSsSSKK....",
        "..KSSsSSsSSsSSSSK...",
        "KKSsSSsSSsSSsSSSSKK.",
        "KSSSSSSSSSSSSSSSSFFK",
        "KKSSSSSSSSSSSSSSKFKK",
        ".KKKKKKKKKKKKKKKKKK.",
        "..KK..KK....KK..KK..",
    ]),
    'pangolin_ball': dict(pal={'K': K, 'S': '#D9822B', 's': '#8C4A12'}, rows=[
        "...KKKKKK...",
        ".KKSsSsSsKK.",
        ".KSsSSsSSsK.",
        "KSSsSSsSSsSK",
        "KSsSSsSSsSSK",
        "KSSSsSSsSSSK",
        "KSSsSSsSSsSK",
        "KSsSSsSSsSSK",
        ".KSSsSSsSSK.",
        ".KKSSSSSSKK.",
        "...KKKKKK...",
    ]),
    'mole': dict(pal={'K': K, 'Y': '#FFC93C', 'W': '#FFF6C2', 'M': '#6B5B53', 'P': '#FF8FA3',
                      'N': '#7A4B2A', 'n': '#B5763C'}, rows=[
        "....KKKKKK....",
        "...KYYYYYYK...",
        "..KYYWWYYYYK..",
        "..KKKKKKKKKK..",
        "..KMMMMMMMMK..",
        ".KMMKMMMMKMMK.",
        ".KMMMMPPMMMMK.",
        ".KMMMMMMMMMMK.",
        "KNNNNNNNNNNNNK",
        "KNnNNnNNNnNNnK",
        "KKKKKKKKKKKKKK",
    ]),
    'flytrap': dict(pal={'K': K, 'G': '#3FAE49', 'R': '#FF7A9A', 'g': '#2E7D32', 'L': '#6BCB5B',
                         'N': '#7A4B2A', 'W': '#FFFFFF'}, rows=[
        ".W.W.W.W.W..",
        "KGKGKGKGKGK.",
        "KGGGGGGGGGGK",
        "KGRRRRRRRRGK",
        "KGRRRRRRRRGK",
        ".KGGGGGGGGK.",
        "..KKKKKKKK..",
        ".....KgK....",
        "..KK.KgK.KK.",
        ".KLLKKgKKLLK",
        ".KLLLKgKLLLK",
        "..KKKKgKKKK.",
        ".....KgK....",
        "KNNNNNNNNNNK",
        "KKKKKKKKKKKK",
    ]),
    # ---------- Blocks ----------
    'stone': dict(pal={'K': K, 'l': '#D1D5DB', 'S': '#9CA3AF', 's': '#6B7280'}, rows=[
        "KKKKKKKKKKKKKKKK",
        "KllllllKKllllllK",
        "KlSSSSsKKlSSSSsK",
        "KlSSSSsKKlSSSSsK",
        "KlSSSSsKKlSSSSsK",
        "KlSSSSsKKlSSSSsK",
        "KssssssKKssssssK",
        "KKKKKKKKKKKKKKKK",
        "KllKKllllllKKllK",
        "KSsKKlSSSSsKKlSK",
        "KSsKKlSSSSsKKlSK",
        "KSsKKlSSSSsKKlSK",
        "KSsKKlSSSSsKKlSK",
        "KssKKssssssKKssK",
        "KKKKKKKKKKKKKKKK",
        "KKKKKKKKKKKKKKKK",
    ]),
    'gearbox': dict(pal={'K': K, 'W': '#C68642', 'w': '#8B5A2B', 'Y': '#FFD166'}, rows=[
        "KKKKKKKKKKKKKKKK",
        "KWWWWWWWWWWWWWWK",
        "KwwwwwWWWWwwwwwK",
        "KWWWWWYYYYWWWWWK",
        "KWWYYKYYYYKYYWWK",
        "KWWYYYYYYYYYYWWK",
        "KwwwYYYKKYYYwwwK",
        "KWYYYYKKKKYYYYWK",
        "KWYYYYKKKKYYYYWK",
        "KwwwYYYKKYYYwwwK",
        "KWWYYYYYYYYYYWWK",
        "KWWYYKYYYYKYYWWK",
        "KWWWWWYYYYWWWWWK",
        "KwwwwwwwwwwwwwwK",
        "KKKKKKKKKKKKKKKK",
        "KKKKKKKKKKKKKKKK",
    ]),
    'grass': dict(pal={'K': K, 'G': '#6BCB5B', 'g': '#3FAE49', 'D': '#B5763C', 'd': '#7A4B2A'}, rows=[
        "KKKKKKKKKKKKKKKK",
        "GGGGGGGGGGGGGGGG",
        "GgGGGgGGGGgGGGgG",
        "gDgGgDDgGgDgGgDg",
        "DDDDDDDDDDDDDDDD",
        "DDdDDDDDDdDDDDDD",
        "DDDDDDdDDDDDDdDD",
        "DdDDDDDDDDDDDDDD",
        "DDDDdDDDDDdDDDDD",
        "DDDDDDDDDDDDDDdD",
        "DDdDDDDdDDDDDDDD",
        "DDDDDDDDDDDdDDDD",
        "DDDDDdDDDDDDDDDD",
        "DdDDDDDDDdDDDDdD",
        "DDDDDDDDDDDDDDDD",
        "DDDDDDDdDDDDDDDD",
    ]),
    'jar': dict(pal={'K': K, 'J': '#A0522D', 'j': '#6E3418', 'h': '#D98B5F', 'B': '#3A7CA5'}, rows=[
        "...KKKKKKKKKK...",
        "...KjjjjjjjjK...",
        "....KJJJJJJK....",
        "...KJJJJJJJJK...",
        "..KJhJJJJJJJJK..",
        ".KJhJJJJJJJJJJK.",
        ".KJhBBBBBBBBJJK.",
        "KJhJBJJBJJBJJJJK",
        "KJhJJBBJBBJJJJJK",
        "KJJJJJJJJJJJJJjK",
        "KJJJJJJJJJJJJJjK",
        ".KJJJJJJJJJJJjK.",
        ".KJJJJJJJJJJjjK.",
        "..KjJJJJJJJjjK..",
        "...KKjjjjjjKK...",
        ".....KKKKKK.....",
    ]),
    'stakes': dict(pal={'K': K, 'B': '#C9D86B', 'b': '#7E8C2E', 'D': '#7A4B2A'}, rows=[
        "..K....K....K...",
        "..K....K....K...",
        ".KBK..KBK..KBK..",
        ".KBK..KBK..KBK..",
        ".KbK..KbK..KbK..",
        ".KBK..KBK..KBK..",
        ".KBK..KBK..KBK..",
        "KDDDDDDDDDDDDDDK",
        "KKKKKKKKKKKKKKKK",
    ]),
    # ---------- Items ----------
    'gear': dict(pal={'K': K, 'C': '#E08A3C', 'L': '#FFC98B'}, rows=[
        "...KK...",
        ".KKCCKK.",
        ".KLCCCK.",
        "KCCKKCCK",
        "KCCKKCCK",
        ".KCCCCK.",
        ".KKCCKK.",
        "...KK...",
    ]),
    'spring': dict(pal={'K': K, 'Y': '#FFC93C', 'y': '#C9921A', 'R': '#FF5D5D'}, rows=[
        "KKKKKKKKKK",
        "KRRRRRRRRK",
        "KKKKKKKKKK",
        ".KYYYYYYK.",
        "..KyyyyK..",
        ".KYYYYYYK.",
        "..KyyyyK..",
        ".KYYYYYYK.",
        "KKKKKKKKKK",
        "KRRRRRRRRK",
        "KKKKKKKKKK",
    ]),
    'hourglass': dict(pal={'K': K, 'W': '#8B5A2B', 'G': '#CDEFFF', 'S': '#FFD166'}, rows=[
        "KKKKKKKKKK",
        "KWWWWWWWWK",
        ".KGGGGGGK.",
        ".KSSSSSSK.",
        "..KSSSSK..",
        "...KSSK...",
        "...KGGK...",
        "..KGGSGK..",
        ".KGGSSSGK.",
        ".KSSSSSSK.",
        "KWWWWWWWWK",
        "KKKKKKKKKK",
    ]),
    'pearl': dict(pal={'K': K, 'P': '#B8E1FF', 'W': '#FFFFFF', 'p': '#7FB2E5'}, rows=[
        "..KKKK..",
        ".KPPPPK.",
        "KPWWPPPK",
        "KPWPPPPK",
        "KPPPPPpK",
        "KPPPPppK",
        ".KPppPK.",
        "..KKKK..",
    ]),
}

for name, s in SPRITES.items():
    w = len(s['rows'][0])
    for i, r in enumerate(s['rows']):
        assert len(r) == w, (name, i, len(r), w)
        for ch in r:
            assert ch == '.' or ch in s['pal'], (name, ch)


def rects(name, ox=0, oy=0):
    s = SPRITES[name]
    out = []
    for y, row in enumerate(s['rows']):
        x = 0
        while x < len(row):
            ch = row[x]
            if ch == '.':
                x += 1
                continue
            x2 = x
            while x2 < len(row) and row[x2] == ch:
                x2 += 1
            out.append(f'<rect x="{x+ox}" y="{y+oy}" width="{x2-x}" height="1" fill="{s["pal"][ch]}"></rect>')
            x = x2
    return ''.join(out)


def size(name):
    s = SPRITES[name]
    return len(s['rows'][0]), len(s['rows'])


def svg(name, scale, label=None):
    w, h = size(name)
    a11y = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return (f'<svg width="{w*scale}" height="{h*scale}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges" {a11y} '
            f'style="display: block">{rects(name)}</svg>')
