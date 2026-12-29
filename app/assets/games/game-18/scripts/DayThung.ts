import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, AudioClip, AudioSource,
    Sprite, SpriteFrame, Texture2D, EventTouch, tween, Tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment,
    input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import { RoomBuilder, RoomSpec, Solver, MAX_W, MAX_H } from './RoomGen';
import {
    INK, col, Pen, rr, drawCrate, drawTnt, drawStone, drawBombShadow, drawBombBody, drawFuse, drawSpark, drawFire, drawBars,
    HeroId, View, Layer, LAYERS, drawHeroLayer,
    drawKeyShadow, drawKey, drawLock, drawCry,
    ThemeId, THEMES, HERO_THEME, wallTile, floorMarks, doorSill, wallThing,
} from './Art';
const { ccclass } = _decorator;

/**
 * game-18 – Đẩy Thùng / Crate Push (see GAME-DESIGN.md next to this folder). STEP 1.
 *
 * One man walks up an endless dark tunnel (user 2026-12-24). Each room is a puzzle: stone blocks (fixed), wooden + TNT
 * crates and 1–3 bombs block the way to the door. Swipe = walk one tile (keep the finger down = keep walking); walking
 * into a crate or a bomb pushes it one tile (never pulls). The fuse starts when the player walks in. Through the door
 * in time: score = crates in the room + seconds left (user), the gate shuts, the bombs go off behind. Too late = lost.
 * Rooms are joined by straight and curved corridors, get wider with more crates and stones (user), and are always
 * solvable (RoomGen.ts). A new map every round.
 * 3 backgrounds, chosen by the round's character (Art.ts THEMES): mine, power station, burnt warehouse (user 2026-12-24).
 * Undo (3 per round): takes back the last push, the fuse keeps burning.
 * After room 10 the door is locked: push the crates to reach the key first (user 2026-12-24).
 * Out of undos and no way out left (checked in the background by the same solver), or "Bỏ cuộc" tapped: "BỊ KẸT RỒI!" with a
 * crying face, 3-2-1, boom (user 2026-12-24), instead of waiting for the fuse.
 *
 * FONTS = design canvas https://claude.ai/artifact/NNLGTRqiEHPJte3KQx5LRv (CLAUDE.md rule 5), own copies in fonts/
 * (SIL OFL), cut to Latin + Vietnamese:
 *   display = Rowdies Bold (700): title (~52), HUD score (38), buttons, "+23", seconds on the bombs, "TNT"
 *   semi    = Signika SemiBold (600): "Kỷ lục n", labels, result rows
 *   medium  = Signika Medium (500): body text (how-to lines, notes)
 * Colours (canvas): tunnel #07090F / #1D212E, ink #0F1118, gold #FFC85E, cream #F6ECD8, card #1B2130, orange-red #FF7A45.
 *
 * Darkness = one small RGBA texture (40 px wide) computed every frame and stretched over the screen: base black, holes
 * for the helmet lamp, the sparks and the current room (dim, so the player can plan), plus the lamp's warm tint.
 *
 * Dev (browser Preview): ?dtGod=1 (bombs never go off), ?dtRoom=N (start at room N), ?dtLight=1 (no darkness),
 * ?dtHero=miner|electric|fire|bomb, ?dtBg=mine|power|depot. Keyboard: arrows / WASD walk, Z = undo.
 *
 * Graphics ignore a partial UIOpacity (only 0 = hidden / 255 = shown works, seen in Preview 2026-12-24): never fade a
 * drawing, scale it or draw it in a dimmer colour.
 *
 * Coordinates: the grid has x to the right and y DOWN (going up the tunnel = smaller y). One tile = B px inside `world`;
 * the camera moves and scales `world`. Origin = screen centre, y up.
 */
const NS = 'game-18';

// ---------------------------------------------------------------- button icons (own copy in this game)
type BtnIcon = 'play' | 'retry' | 'map' | 'ad' | 'help' | 'undo' | 'flag' | 'swap';
function drawBtnIcon(g: Graphics, kind: BtnIcon, cx: number, cy: number, s: number, c: Color): void {
    const h = s / 2;
    g.lineWidth = Math.max(2, s * 0.13);
    g.strokeColor = c; g.fillColor = c;
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    const poly = (a0: number, a1: number, r: number, ox: number, oy: number, steps = 20) => {
        for (let i = 0; i <= steps; i++) {
            const a = a0 + (a1 - a0) * i / steps;
            const x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
    };
    if (kind === 'play') {
        g.moveTo(cx - h * 0.55, cy + h * 0.8); g.lineTo(cx + h * 0.85, cy); g.lineTo(cx - h * 0.55, cy - h * 0.8); g.close(); g.fill();
    } else if (kind === 'retry') {
        const r = h * 0.78, a0 = Math.PI * 0.62, a1 = a0 + Math.PI * 1.62;
        poly(a0, a1, r, cx, cy); g.stroke();
        const ex = cx + Math.cos(a1) * r, ey = cy + Math.sin(a1) * r;
        const tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1), L = h * 0.55;
        g.moveTo(ex + tx * L * 0.7, ey + ty * L * 0.7);
        g.lineTo(ex - tx * L * 0.4 + nx * L * 0.65, ey - ty * L * 0.4 + ny * L * 0.65);
        g.lineTo(ex - tx * L * 0.4 - nx * L * 0.65, ey - ty * L * 0.4 - ny * L * 0.65);
        g.close(); g.fill();
    } else if (kind === 'swap') {       // two arrows, opposite ways: change character
        for (const d of [1, -1]) {
            const y = cy + d * h * 0.45;
            g.moveTo(cx - d * h * 0.9, y); g.lineTo(cx + d * h * 0.8, y); g.stroke();
            g.moveTo(cx + d * h * 0.4, y + h * 0.4); g.lineTo(cx + d * h * 0.85, y); g.lineTo(cx + d * h * 0.4, y - h * 0.4); g.stroke();
        }
    } else if (kind === 'map') {
        const x0 = cx - h, x1 = cx - h / 3, x2 = cx + h / 3, x3 = cx + h;
        g.moveTo(x0, cy - h * 0.72); g.lineTo(x0, cy + h * 0.72); g.lineTo(x1, cy + h); g.lineTo(x2, cy + h * 0.72); g.lineTo(x3, cy + h);
        g.lineTo(x3, cy - h * 0.72); g.lineTo(x2, cy - h); g.lineTo(x1, cy - h * 0.72); g.close(); g.stroke();
        g.moveTo(x1, cy + h); g.lineTo(x1, cy - h * 0.72); g.stroke();
        g.moveTo(x2, cy + h * 0.72); g.lineTo(x2, cy - h); g.stroke();
    } else if (kind === 'ad') {
        g.roundRect(cx - h, cy - h * 0.72, s, h * 1.44, h * 0.25); g.stroke();
        g.moveTo(cx - h * 0.25, cy + h * 0.4); g.lineTo(cx + h * 0.42, cy); g.lineTo(cx - h * 0.25, cy - h * 0.4); g.close(); g.fill();
    } else if (kind === 'flag') {
        g.moveTo(cx - h * 0.6, cy - h); g.lineTo(cx - h * 0.6, cy + h); g.stroke();
        g.moveTo(cx - h * 0.6, cy + h * 0.9); g.lineTo(cx + h * 0.85, cy + h * 0.45); g.lineTo(cx - h * 0.6, cy - h * 0.05); g.close(); g.fill();
    } else if (kind === 'undo') {      // arrow bending back to the left
        g.moveTo(cx - h * 0.75, cy + h * 0.35); g.lineTo(cx + h * 0.15, cy + h * 0.35);
        for (let i = 1; i <= 10; i++) { const a = Math.PI / 2 - Math.PI * i / 10; g.lineTo(cx + h * 0.15 + Math.cos(a) * h * 0.6, cy - h * 0.25 + Math.sin(a) * h * 0.6); }
        g.lineTo(cx - h * 0.3, cy - h * 0.85); g.stroke();
        g.moveTo(cx - h * 0.35, cy + h * 0.8); g.lineTo(cx - h * 0.85, cy + h * 0.35); g.lineTo(cx - h * 0.35, cy - h * 0.1); g.stroke();
    } else {
        g.circle(cx, cy, h * 0.92); g.stroke();
        poly(Math.PI, -Math.PI / 3, h * 0.3, cx, cy + h * 0.28, 12);
        g.lineTo(cx, cy - h * 0.18); g.stroke();
        g.circle(cx, cy - h * 0.52, g.lineWidth * 0.6); g.fill();
    }
}
/** Icon to the left of a centred label; the pair is re-centred whenever the label's size changes (font arrives). */
function addBtnIcon(label: Label, kind: BtnIcon, size: number, c: Color): void {
    label.overflow = Label.Overflow.NONE;
    label.enableWrapText = false;
    const base = label.node.position.clone();
    const n = new Node('icon');
    n.layer = label.node.layer;
    n.addComponent(UITransform).setContentSize(size, size);
    label.node.parent!.addChild(n);
    drawBtnIcon(n.addComponent(Graphics), kind, 0, 0, size, c);
    const gap = size * 0.4;
    const layout = () => {
        if (!label.isValid || !n.isValid) return;
        const tw = label.node.getComponent(UITransform)!.width;
        const total = size + gap + tw;
        n.setPosition(base.x - total / 2 + size / 2, base.y);
        label.node.setPosition(base.x - total / 2 + size + gap + tw / 2, base.y);
    };
    label.node.on(Node.EventType.SIZE_CHANGED, layout);
    layout();
}

// ---------------------------------------------------------------- tunables ([Đề xuất] unless marked; tune after play-testing)

const T = {
    step: 0.262,              // seconds per tile (user 2026-12-25: 20 % slower, then 10 % twice more; was 0.17), constant speed: no slowing down between tiles (user 2026-12-24: walking felt jerky)
    swipe: 14,                // design px before a move counts as a swipe
    undos: 3,                 // undo per round (user OK 2026-12-24)
    tile: 54,                 // tile size (design px) in the small rooms; wide rooms zoom out to fit
    lamp: 3.9,                // helmet light radius (tiles)
    spark: 1.25,              // light of a burning fuse (tiles)
    dark: 0.965,              // darkness outside the lights
    roomDim: 0.3,             // the current room is this much visible in the dark
    hot: 4,                   // bombs turn red in the last seconds
    tick: 5,                  // ticking sound in the last seconds
    crash: 1.3,
    ahead: 2,                 // rooms built ahead of the player
    stuckText: 1.2,           // "stuck" shown this long before the 3-2-1
    stuckCount: 3,            // user
    stuckStates: 5000,        // positions tried before giving up on proving "stuck"
};

// ---------------------------------------------------------------- strings

const GOLD = '#FFC85E', CREAM = '#F6ECD8', MUTED = '#C9BFA9', RED = '#FF7A45', CARD = '#1B2130', CARD2 = '#3A4256';

const STRINGS = {
    vi: {
        heroesTitle: 'NHÂN VẬT · CHẠM ĐỂ CHỌN', watchAd: 'Xem QC',
        hMiner: 'Thợ Mỏ', hElectric: 'Thợ Điện', hFire: 'Lính Cứu Hỏa', hBomb: 'Gỡ Bom',
        title: 'ĐẨY THÙNG', play: 'Chơi', howTo: 'Cách chơi', best: 'KỶ LỤC', bestSmall: 'Kỷ lục {n}',
        hint1: 'Vuốt để đi', hint2: 'Đẩy thùng và bom để mở lối tới cửa, trước khi bom cháy hết dây.',
        how1: 'Vuốt để đi từng ô, giữ tay để đi tiếp. Đi vào thùng hoặc bom là đẩy nó tới 1 ô',
        how2: 'Chỉ đẩy, không kéo. Cột đá, cột gạch đứng yên, hai món sát nhau thì không đẩy được',
        how3: 'Vào khu là dây bom bắt đầu cháy. Hết giây mà còn trong khu là thua',
        how4: 'Qua cửa được điểm = số thùng trong khu + số giây còn lại. Lỡ đẩy kẹt thì bấm Lùi lại (3 lần mỗi ván)',
        undo: 'Lùi lại', giveUp: 'Bỏ cuộc', stuck: 'BỊ KẸT RỒI!', keyHint: 'Lấy chìa khóa để mở cổng!', gain: '{c} thùng + {s} giây', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        out: 'BÙM! NỔ RỒI', trialOver: 'HẾT VÁN CHƠI THỬ', rowRooms: 'Qua {n} khu', rowPush: 'Đẩy {n} lần',
        newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục',
        changePick: 'Đổi nhân vật', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', rank: 'Hạng tạm thời (3 ngày)',
    },
    en: {
        heroesTitle: 'YOUR CREW · TAP TO PICK', watchAd: 'Watch ad',
        hMiner: 'Miner', hElectric: 'Electrician', hFire: 'Firefighter', hBomb: 'Bomb Expert',
        title: 'CRATE PUSH', play: 'Play', howTo: 'How to play', best: 'BEST', bestSmall: 'Best {n}',
        hint1: 'Swipe to walk', hint2: 'Push crates and bombs to clear a way to the door before the fuse burns out.',
        how1: 'Swipe to walk one tile, keep your finger down to keep going. Walk into a crate or a bomb to push it',
        how2: 'You can push, never pull. Stone and brick blocks stay put, two things side by side cannot be pushed',
        how3: 'The fuse starts when you walk into a room. Still inside when it runs out: it is over',
        how4: 'Reach the door to score crates in the room + seconds left. Stuck? Tap Undo (3 per round)',
        undo: 'Undo', giveUp: 'Give up', stuck: 'YOU ARE STUCK!', keyHint: 'Get the key to open the door!', gain: '{c} crates + {s} s', tapToStart: 'TAP TO START',
        out: 'BOOM!', trialOver: 'TRIAL OVER', rowRooms: '{n} rooms cleared', rowPush: '{n} pushes',
        newBest: 'New best!', bestLine: 'Best',
        changePick: 'Change hero', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', rank: 'Temporary rank (3 days)',
    },
};
const KEY_TUT = 'tutSeen', KEY_HEROES = 'heroes', KEY_HERO_SEL = 'heroSel';
const HERO_IDS: HeroId[] = ['miner', 'electric', 'fire', 'bomb'];
const FREE_HEROES: HeroId[] = ['miner', 'electric'];
const HERO_NAME: Record<HeroId, string> = { miner: 'hMiner', electric: 'hElectric', fire: 'hFire', bomb: 'hBomb' };

/** art-src/game-18/sfx.py */
const SOUNDS = ['push', 'blocked', 'light', 'tick', 'boom', 'gate', 'score', 'undo', 'button', 'lose', 'key', 'stuck'] as const;
type SoundName = typeof SOUNDS[number];
const MUSIC_VOL = 0.34;

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'semi' | 'medium';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, semi: null, medium: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/Rowdies-Bold', semi: 'fonts/Signika-SemiBold', medium: 'fonts/Signika-Medium',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }   // fallback until the font has loaded
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string, width = 0, kind: FontKind = 'display'): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, kind);
    if (!FONTS[kind]) styled.push({ l, kind });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
    l.color = col(c);
    l.horizontalAlign = HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    }
    l.string = s;
    return l;
}
function outlined(l: Label, ow: number, sh: number): Label {
    if (ow > 0) { l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow; }
    if (sh > 0) { l.enableShadow = true; l.shadowColor = col(INK); l.shadowOffset = new Vec2(0, -sh); l.shadowBlur = 0; }
    return l;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function devStr(key: string): string {
    const loc = (globalThis as { location?: { search?: string } }).location;
    const m = loc && loc.search ? new RegExp('[?&]' + key + '=([0-9a-z]+)').exec(loc.search) : null;
    return m ? m[1] : '';
}
function devNum(key: string, def: number, min: number, max: number): number {
    const v = parseInt(devStr(key), 10);
    return v === v ? clamp(v, min, max) : def;
}

// ---------------------------------------------------------------- hero (layers as nodes: legs step, body bobs, arms reach out when pushing)

class Hero {
    readonly root: Node;
    private readonly flip: Node;
    private readonly views: Partial<Record<View, { op: UIOpacity; part: Record<Layer, Node> }>> = {};
    private view: View = 'front';
    constructor(parent: Node, private readonly who: HeroId, private readonly s: number, private readonly soot = false) {
        this.root = makeNode('hero', parent, s, s);
        this.flip = makeNode('flip', this.root, s, s);
    }
    private ensure(v: View): { op: UIOpacity; part: Record<Layer, Node> } {
        let e = this.views[v];
        if (!e) {
            const n = makeNode(v, this.flip, this.s, this.s), part = {} as Record<Layer, Node>;
            for (const l of LAYERS) {
                part[l] = makeNode(l, n, this.s, this.s);
                drawHeroLayer(part[l].addComponent(Graphics), this.s, this.who, v, l, this.soot);
                part[l].addComponent(UIOpacity).opacity = l === 'push' ? 0 : 255;
            }
            e = this.views[v] = { op: n.addComponent(UIOpacity), part };
        }
        return e;
    }
    /** Look in a direction; push = arms stretched out. `prepare` draws every view up front (no hitch on the first turn). */
    face(dx: number, dy: number, push = false): void {
        const v: View = dx ? 'side' : dy < 0 ? 'back' : 'front';
        const e = this.ensure(v);
        for (const k of ['front', 'side', 'back'] as View[]) { const o = this.views[k]; if (o) o.op.opacity = k === v ? 255 : 0; }
        this.view = v;
        this.flip.setScale(dx < 0 ? -1 : 1, 1, 1);
        e.part.arms.getComponent(UIOpacity)!.opacity = push ? 0 : 255;
        e.part.push.getComponent(UIOpacity)!.opacity = push ? 255 : 0;
    }
    prepare(): void { this.ensure('front'); this.ensure('side'); this.ensure('back'); }
    /** m = how far from the target tile (1..0), foot = +1 / -1 changes every step. */
    walk(m: number, foot: number): void {
        const p = this.views[this.view]!.part, w = Math.sin(clamp(m, 0, 1) * Math.PI), st = w * 0.07 * foot * this.s, side = this.view === 'side';
        p.leg0.setPosition(side ? -st * 1.4 : 0, side ? 0 : -st);
        p.leg1.setPosition(side ? st * 1.4 : 0, side ? 0 : st);
        const up = w * 0.03 * this.s;
        p.torso.setPosition(0, up); p.arms.setPosition(0, up); p.push.setPosition(0, up); p.head.setPosition(0, up * 1.4);
    }
}

// ---------------------------------------------------------------- darkness

/** Low-resolution light map stretched over the screen (smooth because of linear filtering). */
class Darkness {
    readonly node: Node;
    private readonly tw: number; private readonly th: number;
    private readonly cell: number;
    private readonly a: Float32Array; private readonly px: Uint8Array;
    private readonly tex: Texture2D;
    private readonly lut = new Float32Array(65);
    constructor(parent: Node, private readonly W: number, private readonly H: number) {
        this.tw = 40; this.cell = W / this.tw; this.th = Math.ceil(H / this.cell);
        this.a = new Float32Array(this.tw * this.th); this.px = new Uint8Array(this.tw * this.th * 4);
        // falloff by squared distance (canvas gradient: 1 up to 15 %, 0.85 at 55 %, 0 at 100 % of the radius)
        for (let i = 0; i <= 64; i++) { const d = Math.sqrt(i / 64); this.lut[i] = d < 0.15 ? 1 : d < 0.55 ? 1 - 0.15 * (d - 0.15) / 0.4 : 0.85 * (1 - (d - 0.55) / 0.45); }
        this.tex = new Texture2D();
        this.tex.reset({ width: this.tw, height: this.th, format: Texture2D.PixelFormat.RGBA8888 });
        this.tex.setFilters(Texture2D.Filter.LINEAR, Texture2D.Filter.LINEAR);
        this.tex.setWrapMode(Texture2D.WrapMode.CLAMP_TO_EDGE, Texture2D.WrapMode.CLAMP_TO_EDGE);
        this.tex.uploadData(this.px);
        const sf = new SpriteFrame();
        sf.packable = false;            // the pixels change every frame: keep it out of the dynamic atlas
        sf.texture = this.tex;
        this.node = makeNode('dark', parent, W, H);
        const sp = this.node.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM; sp.trim = false; sp.spriteFrame = sf;
        this.node.getComponent(UITransform)!.setContentSize(this.tw * this.cell, this.th * this.cell);
    }
    private dk: number[] = [5, 7, 13]; private lp: number[] = [255, 180, 80];
    colours(dark: number[], lamp: number[]): void { this.dk = dark; this.lp = lamp; }
    begin(base: number): void { this.a.fill(base); }
    /** Rectangle in screen units (origin centre, y up) made `k` brighter. */
    room(x0: number, y0: number, x1: number, y1: number, k: number): void {
        const { cell, tw, th, a, W, H } = this;
        const i0 = clamp(Math.round((x0 + W / 2) / cell), 0, tw), i1 = clamp(Math.round((x1 + W / 2) / cell), 0, tw);
        const j0 = clamp(Math.round((H / 2 - y1) / cell), 0, th), j1 = clamp(Math.round((H / 2 - y0) / cell), 0, th);
        for (let j = j0; j < j1; j++) for (let i = i0, o = j * tw + i0; i < i1; i++, o++) a[o] *= 1 - k;
    }
    light(x: number, y: number, r: number, k: number): void {
        const { cell, tw, th, a, lut, W, H } = this;
        const cx = (x + W / 2) / cell - 0.5, cy = (H / 2 - y) / cell - 0.5, rr2 = (r / cell) * (r / cell), rc = r / cell;
        const i0 = Math.max(0, Math.ceil(cx - rc)), i1 = Math.min(tw - 1, Math.floor(cx + rc)), j0 = Math.max(0, Math.ceil(cy - rc)), j1 = Math.min(th - 1, Math.floor(cy + rc));
        const f = 64 / rr2;
        for (let j = j0; j <= j1; j++) {
            const dy2 = (j - cy) * (j - cy);
            for (let i = i0, o = j * tw + i0; i <= i1; i++, o++) {
                const d = ((i - cx) * (i - cx) + dy2) * f;
                if (d < 64) a[o] *= 1 - k * lut[d | 0];
            }
        }
    }
    /** Write the pixels; (x, y, r) = the lamp, which also tints its surroundings warm. */
    end(x: number, y: number, r: number): void {
        const { cell, tw, th, a, px, W, H } = this;
        const cx = (x + W / 2) / cell - 0.5, cy = (H / 2 - y) / cell - 0.5, rc = r / cell, [dk0, dk1, dk2] = this.dk, [lp0, lp1, lp2] = this.lp;
        for (let j = 0, o = 0, q = 0; j < th; j++) for (let i = 0; i < tw; i++, o++, q += 4) {
            const dx = i - cx, dy = j - cy, d2 = dx * dx + dy * dy, dk = a[o];
            const w = d2 < rc * rc ? 0.26 * (1 - Math.sqrt(d2) / rc) : 0;
            const al = w + dk * (1 - w);
            if (al < 0.004) { px[q + 3] = 0; continue; }
            const m = w / al;                   // share of the warm colour in the mix
            px[q] = dk0 + (lp0 - dk0) * m; px[q + 1] = dk1 + (lp1 - dk1) * m; px[q + 2] = dk2 + (lp2 - dk2) * m; px[q + 3] = al * 255;
        }
        this.tex.uploadData(px);
    }
}

// ---------------------------------------------------------------- game

const FREE = 1, DOOR = 2, STONE = 3;
interface Box {
    x: number; y: number; px: number; py: number; node: Node; bomb: boolean; tnt: boolean; gone: boolean;
    // bombs only
    hot?: UIOpacity; cold?: UIOpacity; spark?: Node; sparkOp?: UIOpacity; rope?: Graphics; num?: Label;
}
interface Room {
    k: number; spec: RoomSpec; ox: number; oy: number;
    gate: [number, number]; out: [number, number]; link: [number, number][];
    state: 0 | 1 | 2;          // not entered / fuse burning / left behind
    left: number; shownSec: number; ropeT: number;
    boxes: Box[]; nodes: Node[]; barsIn: UIOpacity; barsOut: UIOpacity; flash: number; blown: boolean;
    /** Locked door: the key on the floor (null = the door is open). */
    key: { x: number; y: number; node: Node } | null; lock: Node | null;
}
interface Push { box: Box; bx: number; by: number; x: number; y: number; dx: number; dy: number }

/** Drives DayThung.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game18DayThungTicker')
export class Game18DayThungTicker extends Component {
    owner: DayThung | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 20)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

export class DayThung implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly B: number;          // tile size inside `world`
    private readonly ticker: Game18DayThungTicker;
    private readonly audio: AudioSource;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private sfxOn: boolean;
    private readonly music: AudioSource;
    private musicOn: boolean; private musicPlaying = false;
    private readonly cfg = {
        god: devNum('dtGod', 0, 0, 1) > 0,
        room: devNum('dtRoom', 1, 1, 99) - 1,
        light: devNum('dtLight', 0, 0, 1) > 0,
        hero: devStr('dtHero') as HeroId,
        bg: devStr('dtBg') as ThemeId,
    };

    private top = 0; private bottom = 0;
    private camY0 = 0;                   // screen y of the camera's tile

    // nodes
    private world!: Node; private worldTop!: Node;
    private bg!: Graphics; private rock!: Node; private rockG!: Graphics;
    private theme: ThemeId = 'mine'; private painted: ThemeId | '' = '';
    private inkLayer!: Node; private rimLayer!: Node; private floorLayer!: Node; private gateLayer!: Node;
    private actors!: Node; private fireLayer!: Node;
    private fire: { node: Node; op: UIOpacity }[] = []; private bigFire: { node: Node; op: UIOpacity }[] = [];
    private darkness!: Darkness;
    private hud!: Node; private hudOp!: UIOpacity; private scoreLabel!: Label; private bestLabel!: Label;
    private hint!: Node; private hintOp!: UIOpacity; private hint1!: Label; private hint2!: Label;
    private undoBtn!: Node; private undoOn!: UIOpacity; private undoOff!: UIOpacity; private quitOn!: UIOpacity; private undoLabels: Label[] = []; private quitLabel!: Label;
    private stuckNode: Node | null = null; private stuckCount: Label | null = null;
    private overlay: Node | null = null;

    // map
    private cells = new Map<number, number>();
    private rooms: Room[] = [];
    private boxes: Box[] = [];
    private gx = 0; private gy = 0;      // where the next room's gate goes
    private stock = new Map<number, RoomSpec[]>();
    private builder: RoomBuilder | null = null;

    // round
    private phase: Phase = 'loading';
    private paused = false;
    private hero: Hero | null = null;
    private heroId: HeroId = 'miner';
    private man = { x: 0, y: 1, px: 0, py: 1, dx: 0, dy: -1, foot: 1 };
    private cam = { x: 0, y: 1, z: 1 };
    private dir: [number, number] | null = null;
    private fresh = false;               // swipe not walked yet
    private once = false;                // finger lifted: one last step
    private cool = 0;                    // short wait after walking into something that does not move
    private pushing: Box | null = null;  // glued to the player during the current step
    private stuckT = -1;                 // seconds since "stuck" came up, -1 = not stuck
    private check: Solver | null = null; // looking for a way out after the last push
    private keyHints = 0;
    private rewind = false;              // sliding back after an undo
    private jobs: (() => void)[] = [];   // drawing the rooms ahead, one small piece per frame
    private lit: number[] = [];          // what the light map was last computed for
    private history: Push[] = [];
    private undos = T.undos;
    private points = 0; private cleared = 0; private pushes = 0; private steps = 0;
    private playT = 0; private clock = 0;
    private crashT = 0; private shakeT = 0; private shakeAmp = 0;
    private moved = false;
    private lastOutcome: RoundOutcome | null = null;
    private bumped = false;

    // input
    private touchId: number | null = null;
    private tx = 0; private ty = 0;
    private onUndo = false;              // the finger went down on the undo button and has not swiped
    private keyDir: KeyCode | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.B = T.tile * this.U;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music;
        this.music = makeNode('music', ctx.root).addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game18DayThungTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic();
        Promise.all([this.loadFonts(), this.loadSounds()]).then(() => { if (this.phase === 'loading' && this.ticker.owner) this.toStart(); });
    }
    pause(): void { this.paused = true; this.releaseInput(); this.updateMusic(); }
    resume(): void { this.paused = false; this.releaseInput(); this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(_lang?: string): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.refreshTexts();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.music.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- setup

    /** Bigger file: loads on its own and starts as soon as it arrives. */
    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    /** Start / how-to screens and during a round; silent when paused, after the explosion, on the result screen, when switched off. */
    private updateMusic(): void {
        const want = this.musicOn && !this.paused && !!this.music.clip && (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'playing');
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.music.play(); else this.music.pause();
    }
    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => undefined);
    }
    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn && !this.paused) this.audio.playOneShot(c, vol);
    }
    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const kinds = Object.keys(FONT_FILES) as FontKind[];
        return Promise.all(kinds.map((kd) => new Promise<void>((res) => {
            b.load(FONT_FILES[kd], TTFFont, (err: Error | null, f: TTFFont) => { if (!err && f) FONTS[kd] = f; res(); });
        }))).then(() => {
            styled.splice(0).forEach(({ l, kind }) => { if (l.isValid) applyFont(l, kind); });
        });
    }

    private buildScene(): void {
        const { W, H, B } = this;
        const root = this.ctx.root, ins = this.ctx.safeInsets;
        this.top = H / 2 - ins.top;
        this.bottom = -H / 2 + ins.bottom;
        this.camY0 = -0.1 * H;

        this.bg = makeNode('bg', root, W, H).addComponent(Graphics);
        this.world = makeNode('world', root, W, H);
        // rock pattern: a block of tiles that jumps along with the camera
        this.rock = makeNode('rock', this.world, W, H);
        this.rockG = this.rock.addComponent(Graphics);
        this.inkLayer = makeNode('ink', this.world, W, H);
        this.rimLayer = makeNode('rim', this.world, W, H);
        this.floorLayer = makeNode('floor', this.world, W, H);
        this.gateLayer = makeNode('gates', this.world, W, H);
        this.actors = makeNode('actors', this.world, W, H);
        this.fireLayer = makeNode('fire', this.world, W, H);
        const flame = (big: boolean) => {
            const node = makeNode('flame', this.fireLayer, B, B);
            drawFire(new Pen(node.addComponent(Graphics), B), big);
            const op = node.addComponent(UIOpacity); op.opacity = 0;
            return { node, op };
        };
        for (let i = 0; i < 12; i++) this.bigFire.push(flame(true));
        for (let i = 0; i < MAX_W * MAX_H; i++) this.fire.push(flame(false));

        this.darkness = new Darkness(root, W, H);
        if (this.cfg.light) this.darkness.node.addComponent(UIOpacity).opacity = 0;
        this.worldTop = makeNode('worldTop', root, W, H);
        this.buildTouch();
        this.buildHud();
    }

    /** Paint the wall behind the rooms and tint the darkness; the rooms themselves are drawn with this.theme. */
    private setTheme(id: ThemeId): void {
        this.theme = id;
        if (this.painted === id) return;
        this.painted = id;
        const { W, H, B } = this, t = THEMES[id], g = this.rockG;
        this.bg.clear(); this.bg.fillColor = col(t.rock); this.bg.rect(-W / 2, -H / 2, W, H); this.bg.fill();
        g.clear();
        const p = new Pen(g, B, -0.5, -0.5), nx = Math.ceil(5 * 1.2) + 1, ny = Math.ceil(H / B * 0.62 * 1.2) + 1;
        for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (const s of wallTile(id, i, j)) p.fill(s, t.rock2);
        this.darkness.colours(t.dark, t.lamp);
    }

    // ---------------------------------------------------------------- input: swipe / hold, keyboard

    private buildTouch(): void {
        const { W, H } = this;
        const touch = makeNode('touch', this.ctx.root, W, H);
        const ut = touch.getComponent(UITransform)!;
        const local = (e: EventTouch): Vec3 => {
            const p = e.getUILocation();
            return ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.phase !== 'playing' || this.paused || this.touchId !== null) return;
            const p = local(e);
            this.touchId = e.getID(); this.tx = p.x; this.ty = p.y;
            // the undo button is read here, not on its own node: a swipe may start on top of it
            const b = this.undoBtn.position;
            this.onUndo = this.moved && Math.abs(p.x - b.x) < 84 * this.U && Math.abs(p.y - b.y) < 30 * this.U;
            if (this.onUndo) this.undoBtn.setScale(0.95, 0.95, 1);
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (e.getID() !== this.touchId || this.phase !== 'playing' || this.paused) return;
            const p = local(e), dx = p.x - this.tx, dy = p.y - this.ty;
            if (Math.hypot(dx, dy) < T.swipe * this.U) return;
            this.tx = p.x; this.ty = p.y;
            this.onUndo = false; this.undoBtn.setScale(1, 1, 1);
            if (Math.abs(dx) > Math.abs(dy)) this.go(dx > 0 ? 1 : -1, 0); else this.go(0, dy > 0 ? -1 : 1);
        });
        const up = (e: EventTouch, tap: boolean) => {
            if (e.getID() !== this.touchId) return;
            this.touchId = null; this.undoBtn.setScale(1, 1, 1);
            if (tap && this.onUndo && this.phase === 'playing' && !this.paused) { if (this.canQuit()) this.showStuck(); else this.undo(); } else this.stop();
            this.onUndo = false;
        };
        touch.on(Node.EventType.TOUCH_END, (e: EventTouch) => up(e, true));
        touch.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => up(e, false));
    }
    private go(dx: number, dy: number): void {
        if (this.stuckT >= 0) return;
        if (!this.dir || this.dir[0] !== dx || this.dir[1] !== dy) { this.dir = [dx, dy]; this.fresh = true; this.bumped = false; }
        this.once = false;
    }
    /** Finger lifted: a swipe that has not been walked yet still gives its one step. */
    private stop(): void {
        if (this.dir && this.fresh) this.once = true; else this.dir = null;
    }
    private releaseInput(): void { this.touchId = null; this.keyDir = null; this.dir = null; this.fresh = false; this.once = false; }
    private onKeyDown(e: EventKeyboard): void {
        if (this.phase !== 'playing' || this.paused) return;
        const c = e.keyCode;
        if (c === KeyCode.KEY_Z) { if (this.canQuit()) this.showStuck(); else this.undo(); return; }
        const d = c === KeyCode.ARROW_UP || c === KeyCode.KEY_W ? [0, -1] : c === KeyCode.ARROW_DOWN || c === KeyCode.KEY_S ? [0, 1]
            : c === KeyCode.ARROW_LEFT || c === KeyCode.KEY_A ? [-1, 0] : c === KeyCode.ARROW_RIGHT || c === KeyCode.KEY_D ? [1, 0] : null;
        if (!d) return;
        this.keyDir = c; this.go(d[0], d[1]);
    }
    private onKeyUp(e: EventKeyboard): void { if (e.keyCode === this.keyDir) { this.keyDir = null; this.stop(); } }

    // ---------------------------------------------------------------- HUD

    /** Canvas "Màn chơi": pause corner left empty, undo button in the middle, score + best on the right, hint at the bottom. */
    private buildHud(): void {
        const { W, H, U } = this;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity); this.hudOp.opacity = 0;
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(38 * U), GOLD, 0, 'display'), 3 * U, 0);
        this.scoreLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.scoreLabel.node.setPosition(W / 2 - 18 * U, this.top - 34 * U);
        this.bestLabel = makeText(this.hud, '', Math.round(14 * U), MUTED, 0, 'semi');
        this.bestLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.bestLabel.node.setPosition(W / 2 - 18 * U, this.top - 66 * U);

        this.hint = makeNode('hint', this.ctx.root, W, 90 * U);
        this.hint.setPosition(0, this.bottom + 78 * U);
        this.hintOp = this.hint.addComponent(UIOpacity); this.hintOp.opacity = 0;
        const hg = this.hint.addComponent(Graphics);
        hg.fillColor = new Color(7, 9, 15, 190); hg.roundRect(-W / 2 + 14 * U, -46 * U, W - 28 * U, 96 * U, 18 * U); hg.fill();
        this.hint1 = makeText(this.hint, '', Math.round(24 * U), GOLD, 0, 'display'); this.hint1.node.setPosition(0, 28 * U);
        this.hint2 = makeText(this.hint, '', Math.round(16 * U), CREAM, W - 48 * U, 'semi'); this.hint2.node.setPosition(0, -14 * U);

        const bw = 156 * U, bh = 48 * U;
        this.undoBtn = makeNode('undo', this.ctx.root, bw, bh);
        this.undoBtn.setPosition(0, this.top - 44 * U);      // user 2026-12-29: at the top, between pause and score (at the bottom the swiping hand and the room were in its way)
        const look = (fill: string, text: string, icon: string, kind: BtnIcon = 'undo'): UIOpacity => {
            const n = makeNode('look', this.undoBtn, bw, bh);
            this.panel(n.addComponent(Graphics), 0, 0, bw, bh, 14 * U, fill, 3 * U, 5 * U);
            const l = makeText(n, '', Math.round(17 * U), text, 0, 'display');
            addBtnIcon(l, kind, Math.round(18 * U), col(icon));
            if (kind === 'undo') this.undoLabels.push(l); else this.quitLabel = l;
            const op = n.addComponent(UIOpacity); op.opacity = 0;
            return op;
        };
        this.undoOff = look(CARD, '#6F7688', '#6F7688');
        this.undoOn = look(CARD2, CREAM, GOLD);
        this.quitOn = look('#8E2F22', CREAM, CREAM, 'flag');
        this.refreshTexts();
    }
    private refreshTexts(): void {
        if (!this.undoLabels.length) return;
        this.bestLabel.string = this.ctx.t('bestSmall', { n: Math.max(this.bestScore(), this.points) });
        this.hint1.string = this.ctx.t('hint1'); this.hint2.string = this.ctx.t('hint2');
        for (const l of this.undoLabels) l.string = `${this.ctx.t('undo')} ×${this.undos}`;
        this.quitLabel.string = this.ctx.t('giveUp');
    }
    private updateScore(): void { this.scoreLabel.string = String(this.points); this.refreshTexts(); }
    /** No undo left and the fuse is burning: the button becomes "Bỏ cuộc". */
    private canQuit(): boolean { return this.undos <= 0 && this.stuckT < 0 && this.rooms.some((r) => r.state === 1); }
    /** Shown from the first step on; dimmer when there is nothing to take back. */
    private updateUndo(): void {
        const show = this.phase === 'playing' && this.moved && this.stuckT < 0, on = this.undos > 0 && this.history.length > 0;
        const quit = show && this.canQuit();
        this.quitOn.opacity = quit ? 255 : 0;
        this.undoOn.opacity = show && !quit && on ? 255 : 0;
        this.undoOff.opacity = show && !quit && !on ? 255 : 0;
    }

    // ---------------------------------------------------------------- rooms: supply

    /** Build rooms in the background, a few ms per frame: first the ones ahead, then the first ones of the next round. */
    private feed(ms: number): void {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) {
            if (!this.builder) {
                const k = this.wanted();
                if (k < 0) return;
                this.builder = new RoomBuilder(k);
            }
            if (this.builder.step(12)) { this.store(this.builder.done!); this.builder = null; }
        }
    }
    private store(r: RoomSpec): void { const l = this.stock.get(r.k); if (l) l.push(r); else this.stock.set(r.k, [r]); }
    private has(k: number): number { return this.stock.get(k)?.length || 0; }
    private wanted(): number {
        const next = this.cfg.room + this.rooms.length;
        for (let k = next; k < next + 2; k++) if (!this.has(k)) return k;
        for (let k = this.cfg.room; k <= this.cfg.room + T.ahead; k++) if (this.has(k) < (k >= next && k < next + 2 ? 2 : 1)) return k;
        return -1;
    }
    /** The spec for room k, now. Normally in stock; else take the best the generator has after a short while. */
    private take(k: number): RoomSpec {
        const l = this.stock.get(k);
        if (l && l.length) return l.shift()!;
        let b = this.builder && this.builder.k === k ? this.builder : null;
        if (b) this.builder = null; else b = new RoomBuilder(k);
        const t0 = Date.now();
        while (Date.now() - t0 < 40 && !b.step(12)) { /* keep going */ }
        return b.finish();
    }

    // ---------------------------------------------------------------- rooms: map + nodes

    private static key(x: number, y: number): number { return (100 - y) * 1000 + x + 500; }
    private cell(x: number, y: number): number { return this.cells.get(DayThung.key(x, y)) || 0; }
    private at(n: Node, x: number, y: number): void { n.setPosition((x + 0.5) * this.B, -(y + 0.5) * this.B); }
    private boxAt(x: number, y: number): Box | null {
        for (const b of this.boxes) if (!b.gone && b.x === x && b.y === y) return b;
        return null;
    }

    /** Map data at once, drawing in small jobs (tick runs one per frame): no hitch when the player walks into a room. */
    private addRoom(): void {
        const theme = this.theme, C = THEMES[theme];
        const i = this.rooms.length, k = this.cfg.room + i, spec = this.take(k), { W, H } = spec, B = this.B;
        const set = (x: number, y: number, v: number) => this.cells.set(DayThung.key(x, y), v);
        const nodes: Node[] = [];
        const layer = (l: Node) => { const n = makeNode('part', l, B, B); nodes.push(n); return new Pen(n.addComponent(Graphics), B); };
        const ink = layer(this.inkLayer), rim = layer(this.rimLayer), floor = layer(this.floorLayer);
        /** Floor cells listed in `list` (not a room): rounded where two outer sides meet. */
        const drawCells = (list: [number, number][]) => {
            const shape = (x: number, y: number, grow: number): number[] => {
                const u = !this.cell(x, y - 1), d = !this.cell(x, y + 1), l = !this.cell(x - 1, y), r = !this.cell(x + 1, y), R = 0.42 + grow;
                const o: number[] = [], x0 = x - grow, y0 = y - grow, x1 = x + 1 + grow, y1 = y + 1 + grow;
                const corner = (round: boolean, cx: number, cy: number, sx: number, sy: number, a0: number) => {
                    if (!round) { o.push(cx, cy); return; }
                    for (let j = 0; j <= 5; j++) { const a = a0 + j / 5 * Math.PI / 2; o.push(cx + sx * R + Math.cos(a) * R, cy + sy * R + Math.sin(a) * R); }
                };
                corner(u && l, x0, y0, 1, 1, Math.PI); corner(u && r, x1, y0, -1, 1, -Math.PI / 2);
                corner(d && r, x1, y1, -1, -1, 0); corner(d && l, x0, y1, 1, -1, Math.PI / 2);
                return o;
            };
            for (const [x, y] of list) {
                ink.fill(shape(x, y, 0.2), C.rimInk); rim.fill(shape(x, y, 0.13), C.rim);
                floor.fill(shape(x, y, 0.008), this.cell(x, y) === DOOR ? C.gate : C.floor[(((x * 7 + y * 13) % 3) + 3) % 3]);
            }
            for (const [x, y] of list) this.floorDetail(floor, x, y);
        };

        if (i === 0) {      // the small chamber the player starts in
            this.gx = 0; this.gy = 0;
            const list: [number, number][] = [];
            for (let y = 1; y <= 3; y++) for (let x = -1; x <= 1; x++) { set(x, y, FREE); list.push([x, y]); }
            set(0, 0, DOOR); list.push([0, 0]);
            drawCells(list);
        }
        const gate: [number, number] = [this.gx, this.gy];
        const ox = this.gx - spec.gin, oy = this.gy - H;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(ox + x, oy + y, FREE);
        for (const c of spec.stones) set(ox + c % W, oy + Math.floor(c / W), STONE);
        // room floor: one rounded rectangle + darker / lighter tiles
        this.jobs.push(() => {
        ink.fill(rr(ox - 0.2, oy - 0.2, W + 0.4, H + 0.4, 0.62), C.rimInk);
        rim.fill(rr(ox - 0.13, oy - 0.13, W + 0.26, H + 0.26, 0.55), C.rim);
        floor.fill(rr(ox, oy, W, H, 0.42), C.floor[0]);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const v = ((((ox + x) * 7 + (oy + y) * 13) % 3) + 3) % 3;
            if (v && !((x === 0 || x === W - 1) && (y === 0 || y === H - 1))) floor.fill(rr(ox + x, oy + y, 1, 1, 0), C.floor[v]);
        }
        });

        // door + corridor to the next room: straight and curved ones take turns (user: "thẳng xong cong")
        const x0 = ox + spec.gout, top = oy - 1;
        const list: [number, number][] = [];
        const F = (x: number, y: number) => { if (!this.cell(x, y)) { set(x, y, FREE); list.push([x, y]); } };
        set(x0, top, DOOR); list.push([x0, top]);
        let x1 = x0, end: number, link: [number, number][];
        if (k % 2 === 0) {
            const s = this.gx > 0 || (this.gx === 0 && Math.random() < 0.5) ? -1 : 1;
            x1 = x0 + s * (4 + Math.floor(Math.random() * 2));
            for (let j = -1; j <= 1; j++) { F(x0 + j, top - 1); F(x1 + j, top - 5); }
            for (let y = top - 4; y <= top - 2; y++) for (let x = Math.min(x0, x1) - 1; x <= Math.max(x0, x1) + 1; x++) F(x, y);
            end = top - 5; link = [[x0, top], [x0, top - 3], [x1, top - 3], [x1, top - 5]];
        } else {
            for (let y = top - 3; y < top; y++) for (let j = -1; j <= 1; j++) F(x0 + j, y);
            end = top - 3; link = [[x0, top], [x0, top - 3]];
        }
        this.gx = x1; this.gy = end - 1;
        set(this.gx, this.gy, DOOR); list.push([this.gx, this.gy]);
        this.jobs.push(() => drawCells(list));
        this.jobs.push(() => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.floorDetail(floor, ox + x, oy + y); });

        // two things on the wall above the room, clear of the door
        const spots: number[] = [];
        for (let x = ox; x < ox + W; x++) if (Math.abs(x - x0) > 1) spots.push(x);
        for (let n = 0; n < 2 && spots.length; n++) {
            const x = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
            this.jobs.push(() => wallThing(floor, theme, n, x + 0.5, top + 0.42));
        }

        const bars = (x: number, y: number): UIOpacity => {
            const n = makeNode('bars', this.gateLayer, B, B); nodes.push(n); this.at(n, x, y);
            drawBars(new Pen(n.addComponent(Graphics), B));
            const op = n.addComponent(UIOpacity); op.opacity = 0;
            return op;
        };
        const room: Room = {
            k, spec, ox, oy, gate, out: [x0, top], link, state: 0, left: spec.fuse, shownSec: -1, ropeT: 0,
            key: null, lock: null, boxes: [], nodes, barsIn: bars(gate[0], gate[1]), barsOut: bars(x0, top), flash: 0, blown: false,
        };
        if (spec.key >= 0) {
            const n = makeNode('key', this.gateLayer, B, B), lock = makeNode('lock', this.gateLayer, B, B);
            nodes.push(n, lock);
            this.at(n, ox + spec.key % W, oy + Math.floor(spec.key / W)); this.at(lock, x0, top);
            room.key = { x: ox + spec.key % W, y: oy + Math.floor(spec.key / W), node: n }; room.lock = lock;
            room.barsOut.opacity = 255;
            this.jobs.push(() => {
                const sh = makeNode('shine', n, B, B), k = makeNode('k', n, B, B);
                drawKeyShadow(new Pen(sh.addComponent(Graphics), B)); drawKey(new Pen(k.addComponent(Graphics), B));
                drawLock(new Pen(lock.addComponent(Graphics), B));
            });
        }
        for (const c of spec.stones) this.jobs.push(() => {
            const n = makeNode('stone', this.actors, B, B); nodes.push(n); this.at(n, ox + c % W, oy + Math.floor(c / W));
            drawStone(new Pen(n.addComponent(Graphics), B), theme);
        });
        for (const c of spec.crates) this.jobs.push(() => this.addBox(room, ox + c % W, oy + Math.floor(c / W), false));
        for (const c of spec.bombs) this.jobs.push(() => this.addBox(room, ox + c % W, oy + Math.floor(c / W), true));
        this.jobs.push(() => { this.showSeconds(room); this.sortDepth(); });
        this.rooms.push(room);
    }
    private flushJobs(): void { while (this.jobs.length) this.jobs.shift()!(); }
    /** Shadow under the upper wall, a few pebbles, the lines of a door sill. */
    private floorDetail(p: Pen, x: number, y: number): void {
        const c = this.cell(x, y), id = this.theme;
        if (c === DOOR) { doorSill(p, id, x, y); return; }
        if (c !== FREE) return;
        if (!this.cell(x, y - 1)) p.fill(rr(x + 0.3, y, 0.4, 0.16, 0), THEMES[id].rimInk, 70);
        floorMarks(p, id, x, y, Math.abs((x * 31 + y * 17) % 7));
    }
    private addBox(room: Room, x: number, y: number, bomb: boolean): void {
        const B = this.B, n = makeNode(bomb ? 'bomb' : 'crate', this.actors, B, B);
        this.at(n, x, y);
        const box: Box = { x, y, px: x, py: y, node: n, bomb, tnt: !bomb && Math.random() < 0.4, gone: false };
        const label = (s: string, size: number, c: string, dy: number) => {
            const l = makeText(n, s, Math.round(size * B), c, 0, 'display');
            l.node.setPosition(0, dy * B);
            return l;
        };
        if (bomb) {
            const part = (name: string, dy = 0) => { const m = makeNode(name, n, B, B); m.setPosition(0, dy * B); return m; };
            const cy = -0.04;       // ball centre, a little below the tile centre
            drawBombShadow(new Pen(part('shadow').addComponent(Graphics), B));
            const a = part('cold', cy), b = part('hot', cy);
            drawBombBody(new Pen(a.addComponent(Graphics), B), false); drawBombBody(new Pen(b.addComponent(Graphics), B), true);
            box.cold = a.addComponent(UIOpacity); box.hot = b.addComponent(UIOpacity); box.hot.opacity = 0;
            box.rope = part('rope', cy).addComponent(Graphics);
            box.spark = part('spark', cy); drawSpark(new Pen(box.spark.addComponent(Graphics), B));
            box.sparkOp = box.spark.addComponent(UIOpacity); box.sparkOp.opacity = 0;
            box.num = label('', 0.36, '#FFF4DC', cy);
        } else {
            const p = new Pen(n.addComponent(Graphics), B);
            if (box.tnt) { drawTnt(p); label('TNT', 0.33, '#1B1410', 0.075); } else drawCrate(p);
        }
        room.boxes.push(box); this.boxes.push(box);
    }
    private removeRoom(r: Room): void {
        for (const b of r.boxes) { b.gone = true; if (b.node.isValid) b.node.destroy(); }
        this.boxes = this.boxes.filter((b) => !b.gone);
        for (const n of r.nodes) if (n.isValid) n.destroy();
        r.nodes = []; r.boxes = [];
    }
    /** Things lower on screen are drawn in front. */
    private sortDepth(): void {
        const y = new Map<Node, number>();
        for (const b of this.boxes) y.set(b.node, -(b.y + 0.5) * this.B);          // boxes and hero by their target tile
        if (this.hero) y.set(this.hero.root, -(this.man.y + 0.5) * this.B);
        const at = (n: Node) => { const v = y.get(n); return v === undefined ? n.position.y : v; };
        const list = this.actors.children.slice().sort((a, b) => at(b) - at(a));
        list.forEach((n, i) => { if (n.getSiblingIndex() !== i) n.setSiblingIndex(i); });
    }

    // ---------------------------------------------------------------- round flow

    private isHeroOpen(k: HeroId): boolean {
        return FREE_HEROES.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_HEROES, []).indexOf(k) >= 0;
    }
    /** The picked one (KEY_HERO_SEL); the first of the row until the player picks. */
    private savedHero(): HeroId {
        const k = this.ctx.storage.get<string>(KEY_HERO_SEL, '') as HeroId;
        return HERO_IDS.indexOf(k) >= 0 && this.isHeroOpen(k) ? k : 'miner';
    }
    private setHero(id: HeroId): void {
        this.heroId = id;
        if (this.hero && this.hero.root.isValid) this.hero.root.destroy();
        this.hero = new Hero(this.actors, id, this.B);
        this.hero.prepare();
        this.hero.face(this.man.dx, this.man.dy);
        this.at(this.hero.root, this.man.px, this.man.py);
    }
    private newRound(force?: HeroId): void {
        this.flushJobs();
        for (const r of this.rooms) this.removeRoom(r);
        this.hideStuck(); this.keyHints = 0;
        this.pushing = null; this.rewind = false; this.lit = [];
        this.rooms = []; this.boxes = []; this.cells.clear(); this.history = [];
        for (const f of this.fire.concat(this.bigFire)) { Tween.stopAllByTarget(f.node); f.op.opacity = 0; }
        this.worldTop.children.forEach((n) => { Tween.stopAllByTarget(n); const o = n.getComponent(UIOpacity); if (o) Tween.stopAllByTarget(o); });
        this.worldTop.destroyAllChildren();
        this.man = { x: 0, y: 1, px: 0, py: 1, dx: 0, dy: -1, foot: 1 };
        // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.setHero(force || (HERO_IDS.indexOf(this.cfg.hero) >= 0 ? this.cfg.hero : this.savedHero()));
        this.setTheme(THEMES[this.cfg.bg] ? this.cfg.bg : HERO_THEME[this.heroId]);
        for (let i = 0; i < T.ahead; i++) this.addRoom();
        this.flushJobs();
        this.undos = T.undos; this.points = 0; this.cleared = 0; this.pushes = 0; this.steps = 0;
        this.playT = 0; this.shakeT = 0; this.moved = false; this.cool = 0; this.bumped = false;
        this.releaseInput();
        const a = this.aim();
        this.cam = { x: a.x, y: a.y, z: a.z };
        this.updateScore();
        this.applyCamera(); this.applyLight();
    }
    private toStart(): void {
        this.newRound();
        this.phase = 'start';
        this.updateMusic();
        this.showStart();
    }
    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.phase = 'playing';
        this.updateMusic();
        this.hudOp.opacity = 255; this.hintOp.opacity = 255;
        this.updateUndo();
        this.ctx.roundStarted();
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        if (this.phase === 'loading') return;
        const walking = this.phase === 'playing' && (this.dir !== null || this.man.px !== this.man.x || this.man.py !== this.man.y);
        if (this.check && !this.paused && this.phase === 'playing') this.stepCheck();
        else if (this.jobs.length) this.jobs.shift()!();
        else if (!walking || !this.has(this.cfg.room + this.rooms.length)) this.feed(this.phase === 'playing' ? 2 : 7);
        if (this.paused) return;
        this.clock += dt;
        if (this.phase === 'playing') {
            this.playT += dt;
            this.stepMan(dt);
            this.stepFuses(dt);
            for (const r of this.rooms) if (r.key && r.key.node.children[1]) r.key.node.children[1].setPosition(0, Math.sin(this.clock * 4) * 0.05 * this.B);
            if (this.stuckNode) this.stuckNode.children[0].angle = Math.sin(this.clock * 9) * 6;
        } else if (this.phase === 'crash') {
            this.crashT -= dt;
            if (this.crashT <= 0) { this.endRound(); return; }
        } else return;
        this.follow(dt);
        this.applyCamera(); this.applyLight();
    }

    /** Constant speed along the tiles; the next step starts in the same frame the last one ends, so holding a direction glides. */
    private stepMan(dt: number): void {
        const m = this.man;
        this.cool = Math.max(0, this.cool - dt);
        if (this.rewind) {
            const e = 1 - Math.exp(-dt * 22);
            m.px += (m.x - m.px) * e; m.py += (m.y - m.py) * e;
            if (Math.abs(m.x - m.px) + Math.abs(m.y - m.py) > 0.02) return;
            m.px = m.x; m.py = m.y; this.rewind = false;
        }
        let run = dt / T.step;
        for (let guard = 0; guard < 4; guard++) {
            const dx = m.x - m.px, dy = m.y - m.py, left = Math.abs(dx) + Math.abs(dy);
            if (left > run) {
                m.px += dx / left * run; m.py += dy / left * run;
                break;
            }
            m.px = m.x; m.py = m.y; run -= left;
            if (this.pushing) { this.pushing.px = this.pushing.x; this.pushing.py = this.pushing.y; this.pushing = null; }
            if (!this.dir || this.cool > 0) break;
            this.fresh = false;
            const went = this.tryStep(this.dir[0], this.dir[1]);
            if (this.once) { this.once = false; this.dir = null; }
            if (!went) { this.cool = T.step; break; }
        }
        const b = this.pushing;
        if (b) { b.px = b.x - (m.x - m.px); b.py = b.y - (m.y - m.py); }
    }
    private closed(x: number, y: number): boolean {
        for (const r of this.rooms) {
            if (r.state >= 1 && r.gate[0] === x && r.gate[1] === y) return true;
            if ((r.state === 2 || r.key) && r.out[0] === x && r.out[1] === y) return true;
        }
        return false;
    }
    /** Returns false when something is in the way. */
    private tryStep(dx: number, dy: number): boolean {
        const m = this.man, x = m.x + dx, y = m.y + dy, c = this.cell(x, y);
        m.dx = dx; m.dy = dy;
        const box = c === FREE ? this.boxAt(x, y) : null;
        this.hero!.face(dx, dy, !!box);
        if (!c || c === STONE || this.closed(x, y)) return false;
        if (box) {
            const a = x + dx, b = y + dy;
            if (this.cell(a, b) !== FREE || this.boxAt(a, b) || this.rooms.some((r) => !!r.key && r.key.x === a && r.key.y === b)) {      // nothing goes on top of the key
                if (!this.bumped) { this.bumped = true; this.play('blocked', 0.7); this.nudge(box, dx, dy); }
                return false;
            }
            this.history.push({ box, bx: x, by: y, x: m.x, y: m.y, dx, dy });
            box.x = a; box.y = b;
            this.pushing = box;
            this.pushes++;
            this.play('push', 0.6);
        }
        this.bumped = false;
        m.x = x; m.y = y; m.foot = -m.foot;
        this.steps++;
        if (!this.moved) { this.moved = true; this.hintOp.opacity = 0; }
        for (const r of this.rooms) {
            if (r.state === 0 && y < r.oy + r.spec.H) this.enter(r);
            else if (r.state === 1 && y < r.out[1]) this.leave(r);
            else if (r.key && r.key.x === x && r.key.y === y) this.takeKey(r);
        }
        this.updateUndo();
        if (box) this.lookForWayOut();
        if (dy) this.sortDepth();
        return true;
    }
    /** A push that cannot work: the thing shivers a little. */
    private nudge(b: Box, dx: number, dy: number): void { b.px += dx * 0.08; b.py += dy * 0.08; }

    /** The key flies to the padlock, the bars go up. */
    private takeKey(r: Room): void {
        const k = r.key!.node, lock = r.lock!, bars = r.barsOut, B = this.B;
        r.key = null; this.lit = [];
        this.play('key', 0.9);
        k.setSiblingIndex(k.parent!.children.length - 1);
        tween(k).to(0.12, { scale: new Vec3(1.4, 1.4, 1) }).to(0.38, { position: lock.position.clone(), scale: new Vec3(0.7, 0.7, 1) }, { easing: 'quadIn' }).call(() => {
            k.destroy(); lock.destroy();
            this.play('gate', 0.6);
            const y = bars.node.position.y;
            tween(bars.node).to(0.2, { position: new Vec3(bars.node.position.x, y + B * 0.8, 0) }).call(() => {
                bars.node.setPosition(bars.node.position.x, y);
                if (r.state !== 2) bars.opacity = 0;
            }).start();
        }).start();
    }

    /** Walked in: the gate shuts behind, the fuse starts. */
    private enter(r: Room): void {
        r.state = 1; this.lit = [];
        this.shut(r.barsIn);
        this.history = [];
        for (const b of r.boxes) if (b.sparkOp) b.sparkOp.opacity = 255;
        this.showSeconds(r);
        this.play('light', 0.7);
        if (r.key && this.keyHints < 2) { this.keyHints++; this.hintText(r.out[0], r.out[1] + 1, this.ctx.t('keyHint')); }
        const i = this.rooms.indexOf(r);
        this.flushJobs();
        if (i >= 2) this.jobs.push(() => this.removeRoom(this.rooms[i - 2]));     // the corridor just walked through is still on screen
        if (this.rooms.length < i + 1 + T.ahead) this.jobs.push(() => this.addRoom());
    }
    /** Through the door: points = crates in the room + seconds left (user 2026-12-24); the bombs go off behind. */
    private leave(r: Room): void {
        const crates = r.spec.crates.length, sec = Math.ceil(Math.max(0, r.left));
        r.state = 2;
        r.left = 0.5;
        this.shut(r.barsOut);
        this.history = [];
        this.points += crates + sec; this.cleared++;
        this.updateScore();
        this.play('score', 0.8);
        this.gainText(r.out[0], r.out[1] - 1, crates, sec);
    }
    private shut(op: UIOpacity): void {
        const n = op.node, y = n.position.y;
        op.opacity = 255;
        n.setPosition(n.position.x, y + this.B * 0.7);
        tween(n).to(0.14, { position: new Vec3(n.position.x, y, 0) }, { easing: 'quadIn' }).start();
        this.play('gate', 0.6);
    }

    private undo(): void {
        if (this.undos <= 0 || !this.history.length || this.stuckT >= 0) return;
        const h = this.history.pop()!;
        this.undos--;
        h.box.x = h.bx; h.box.y = h.by;
        const m = this.man;
        m.x = h.x; m.y = h.y; m.dx = h.dx; m.dy = h.dy;
        this.pushing = null; this.rewind = true;
        this.hero!.face(h.dx, h.dy);
        this.releaseInput();
        this.play('undo', 0.8);
        this.refreshTexts(); this.updateUndo();
        this.lookForWayOut();
    }

    // ---------------------------------------------------------------- stuck

    /** After the last undo is gone: see whether the door can still be reached (runs a little per frame in tick). */
    private lookForWayOut(): void {
        this.check = null;
        const r = this.rooms.filter((q) => q.state === 1)[0], m = this.man;
        if (!r || this.undos > 0 || this.stuckT >= 0) return;
        const { W, H } = r.spec, cell = (x: number, y: number) => (y - r.oy) * W + x - r.ox;
        this.check = new Solver({ W, H, start: cell(m.x, m.y), goal: r.spec.gout, stones: r.spec.stones, boxes: r.boxes.map((b) => cell(b.x, b.y)), key: r.key ? cell(r.key.x, r.key.y) : -1 }, T.stuckStates);
    }
    private stepCheck(): void {
        const c = this.check!;
        c.run(40);
        if (!c.over) return;
        this.check = null;
        if (!c.result && c.exhausted) this.showStuck();
    }
    /** "BỊ KẸT RỒI!" + crying face, then 3-2-1 on the panel and on the bombs, then boom (user 2026-12-24). */
    private showStuck(): void {
        if (this.stuckT >= 0 || this.phase !== 'playing') return;
        this.stuckT = 0; this.check = null;
        this.releaseInput(); this.updateUndo();
        const { U, H } = this, w = 270 * U, h = 218 * U;
        const n = this.stuckNode = makeNode('stuck', this.ctx.root, w, h);
        n.setPosition(0, H * 0.12);
        this.panel(n.addComponent(Graphics), 0, 0, w, h, 24 * U, CARD, 4 * U, 7 * U);
        const face = makeNode('cry', n, 100 * U, 100 * U);
        face.setPosition(0, 44 * U);
        drawCry(new Pen(face.addComponent(Graphics), 104 * U));
        makeText(n, this.ctx.t('stuck'), Math.round(26 * U), RED, 0, 'display').node.setPosition(0, -34 * U);
        this.stuckCount = makeText(n, '', Math.round(44 * U), GOLD, 0, 'display');
        this.stuckCount.node.setPosition(0, -76 * U);
        n.setScale(0.6, 0.6, 1);
        tween(n).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.play('stuck', 0.9);
    }
    private hideStuck(): void {
        this.stuckT = -1; this.check = null; this.stuckCount = null;
        if (this.stuckNode) { Tween.stopAllByTarget(this.stuckNode); this.stuckNode.destroy(); this.stuckNode = null; }
    }


    private stepFuses(dt: number): void {
        for (const r of this.rooms) {
            if (r.state === 0 || r.blown) continue;
            const before = Math.ceil(r.left);
            if (r.state === 1 && this.stuckT >= 0) {
                const t0 = this.stuckT;
                this.stuckT += dt;
                if (this.stuckT < T.stuckText) continue;
                if (t0 < T.stuckText) { r.left = T.stuckCount; this.showSeconds(r); this.play('tick', 0.8); if (this.stuckCount) this.stuckCount.string = String(T.stuckCount); }
                r.left -= dt;
            } else if (!(this.cfg.god && r.state === 1)) r.left -= dt;
            const now = Math.ceil(r.left);
            if (r.state === 1 && now !== before) {
                this.showSeconds(r);
                if (this.stuckCount && now > 0) this.stuckCount.string = String(now);
                if (now <= T.tick && now > 0) this.play('tick', 0.8);
            }
            r.ropeT -= dt;
            const rope = r.ropeT <= 0;
            if (rope) r.ropeT = 0.4;
            const hot = r.left < T.hot, z = 0.8 + 0.3 * Math.abs(Math.sin(this.clock * 23));
            for (const b of r.boxes) {
                if (!b.bomb) continue;
                b.spark!.setScale(z, z, 1);
                if (rope) this.drawRope(b, r);
                const o = hot && Math.sin(this.clock * 16) > -0.2 ? 255 : 0;
                if (b.hot!.opacity !== o) b.hot!.opacity = o;
            }
            if (r.left <= 0) this.boom(r);
        }
    }
    private drawRope(b: Box, r: Room): void {
        b.rope!.clear();
        const [x, y] = drawFuse(new Pen(b.rope!, this.B), r.state === 2 ? 0 : clamp(r.left / r.spec.fuse, 0, 1));
        b.spark!.setPosition(x * this.B, (-0.04 - y) * this.B);
    }
    private showSeconds(r: Room): void {
        const n = r.state === 1 ? Math.max(0, Math.ceil(r.left)) : 0;
        for (const b of r.boxes) if (b.bomb) { b.num!.string = n ? String(n) : ''; this.drawRope(b, r); }
    }

    /** The whole room burns (canvas "Hết dây: bom nổ"); stones stay. Lost only if the player is still inside. */
    private boom(r: Room): void {
        r.blown = true; r.flash = 0.8;
        if (r.state === 1) this.hideStuck();
        if (r.key) { r.key.node.destroy(); r.key = null; }
        const m = this.man, inside = r.state === 1, { W, H } = r.spec, B = this.B;
        const src = r.boxes.filter((b) => b.bomb);
        const near = (x: number, y: number) => src.reduce((v, b) => Math.min(v, Math.abs(b.x - x) + Math.abs(b.y - y)), 99);
        let i = 0, j = 0;
        const burn = (f: { node: Node; op: UIOpacity }, x: number, y: number) => {
            Tween.stopAllByTarget(f.node);
            this.at(f.node, x, y); f.node.setScale(0.75, 0.75, 1); f.op.opacity = 0;
            const d = near(x, y) * 0.035;
            tween(f.node).delay(d).call(() => { f.op.opacity = 255; }).to(0.22, { scale: new Vec3(1.3, 1.3, 1) }, { easing: 'backOut' })
                .to(0.5, { scale: new Vec3(0.05, 0.05, 1) }, { easing: 'quadIn' }).call(() => { f.op.opacity = 0; }).start();
        };
        for (const b of r.boxes) if (b.tnt && j < this.bigFire.length) burn(this.bigFire[j++], b.x, b.y);
        for (let y = r.oy; y < r.oy + H; y++) for (let x = r.ox; x < r.ox + W; x++) if (this.cell(x, y) === FREE && i < this.fire.length) burn(this.fire[i++], x, y);
        for (const b of r.boxes) { b.gone = true; if (b.node.isValid) b.node.destroy(); }
        this.boxes = this.boxes.filter((b) => !b.gone); r.boxes = [];
        this.shake(inside ? 9 : 4, inside ? 0.6 : 0.35);
        this.play('boom', inside ? 1 : 0.55);
        if (!inside) return;
        // sooty, no gore (13+, no violence)
        this.phase = 'crash'; this.crashT = T.crash;
        this.updateMusic();
        this.releaseInput(); this.updateUndo();
        this.hero!.root.destroy();
        this.hero = new Hero(this.fireLayer, this.heroId, B, true);
        this.hero.face(0, 1);
        this.at(this.hero.root, m.px, m.py);
        this.play('lose', 0.8);
    }
    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.points,
            durationMs: Math.round(this.playT * 1000),
            actions: this.steps,
            extra: { rooms: this.cleared, pushes: this.pushes },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- camera + light

    private room(): Room | null {
        const y = this.man.y;
        for (const r of this.rooms) if (y <= r.oy + r.spec.H + 2 && y >= r.oy - 1) return r;
        return null;
    }
    /** In a room: centred on it and zoomed to fit; in a corridor: on the player. */
    private aim(): { x: number; y: number; z: number } {
        const m = this.man, r = this.room();
        if (!r) return { x: m.px, y: m.py, z: this.cam.z };      // the smooth position, not the tile: the camera glides too
        const { W, H } = r.spec;
        const z = Math.min(1, 372 / (W + 0.6) / T.tile);
        // the door (row oy - 1) must stay below the score
        const low = r.oy - 1.5 + (this.top - 82 * this.U - this.camY0) / (this.B * z);
        return { x: r.ox + (W - 1) / 2, y: Math.min(low, m.py * 0.45 + (r.oy + H * 0.5 + 0.5) * 0.55), z };
    }
    private follow(dt: number): void {
        const e = 1 - Math.exp(-dt * 20), c = 1 - Math.exp(-dt * 7), m = this.man;
        for (const b of this.boxes) {
            if (b === this.pushing) { this.at(b.node, b.px, b.py); continue; }
            const dx = b.x - b.px, dy = b.y - b.py;
            if (!dx && !dy) continue;
            if (Math.abs(dx) + Math.abs(dy) < 0.004) { b.px = b.x; b.py = b.y; } else { b.px += dx * e; b.py += dy * e; }
            this.at(b.node, b.px, b.py);
        }
        if (this.phase === 'playing') {
            this.at(this.hero!.root, m.px, m.py);
            this.hero!.walk(this.rewind ? 0 : Math.abs(m.x - m.px) + Math.abs(m.y - m.py), m.foot);
        }
        const a = this.aim();
        this.cam.x += (a.x - this.cam.x) * c; this.cam.y += (a.y - this.cam.y) * c; this.cam.z += (a.z - this.cam.z) * c;
        this.shakeT = Math.max(0, this.shakeT - dt);
        for (const r of this.rooms) if (r.flash > 0) r.flash = Math.max(0, r.flash - dt);
    }
    private shake(px: number, sec: number): void { this.shakeAmp = px * this.U; this.shakeT = sec; }
    private sx(x: number): number { return (x - this.cam.x) * this.B * this.cam.z; }
    private sy(y: number): number { return this.camY0 - (y - this.cam.y) * this.B * this.cam.z; }
    private applyCamera(): void {
        const { x, y, z } = this.cam, B = this.B;
        const q = this.shakeT > 0 ? Math.sin(this.clock * 70) * this.shakeAmp * Math.min(1, this.shakeT * 3) : 0;
        const X = -(x + 0.5) * B * z + q, Y = this.camY0 + (y + 0.5) * B * z + q * 0.4;
        for (const n of [this.world, this.worldTop]) { n.setPosition(X, Y); n.setScale(z, z, 1); }
        this.at(this.rock, Math.round(x), Math.round(y + this.camY0 / (B * z)));
    }
    private applyLight(): void {
        if (this.cfg.light) return;
        const d = this.darkness, t = this.B * this.cam.z, m = this.man, r = this.room();
        const now = [this.cam.x, this.cam.y, this.cam.z * 4, m.px, m.py, r ? r.k : -1];
        let still = this.lit.length === now.length;
        for (let i = 0; still && i < now.length; i++) still = Math.abs(now[i] - this.lit[i]) < 0.002;
        for (const q of this.rooms) if (q.flash > 0 || (q.state === 1 && q.boxes.some((b) => b.bomb && (b.px !== b.x || b.py !== b.y)))) still = false;
        if (still) return;
        this.lit = this.rooms.some((q) => q.flash > 0) ? [] : now;
        d.begin(T.dark);
        if (r) d.room(this.sx(r.ox - 0.5), this.sy(r.oy + r.spec.H - 0.5), this.sx(r.ox + r.spec.W - 0.5), this.sy(r.oy - 1.5), T.roomDim);
        for (const q of this.rooms) {
            if (q.flash > 0) d.room(this.sx(q.ox - 1), this.sy(q.oy + q.spec.H), this.sx(q.ox + q.spec.W), this.sy(q.oy - 1), 0.85 * Math.min(1, q.flash * 2));
            if (q.key) d.light(this.sx(q.key.x), this.sy(q.key.y), 1.1 * t, 0.7);
            if (q.state === 1) for (const b of q.boxes) if (b.bomb) d.light(this.sx(b.px), this.sy(b.py), T.spark * t, 0.8);
        }
        const x = this.sx(m.px), y = this.sy(m.py), R = T.lamp * t;
        d.light(x, y, R, 1);
        d.end(x, y, R);
    }

    /** One line over the darkness, near a tile. */
    private hintText(x: number, y: number, s: string): void {
        const U = this.U, n = makeNode('hintText', this.worldTop, 300 * U, 40 * U);
        this.at(n, x, y);
        n.setPosition(clamp(n.position.x, (this.aim().x + 0.5) * this.B - 60 * U, (this.aim().x + 0.5) * this.B + 60 * U), n.position.y);
        outlined(makeText(n, ` ${s} `, Math.round(19 * U), GOLD, 0, 'display'), 3 * U, 0);
        const op = n.addComponent(UIOpacity);
        tween(op).delay(2.2).to(0.5, { opacity: 0 }).call(() => n.destroy()).start();
    }

    /** "+23" with "5 thùng + 18 giây" under it, over the darkness. */
    private gainText(x: number, y: number, crates: number, sec: number): void {
        const U = this.U, n = makeNode('gain', this.worldTop, 200 * U, 80 * U);
        this.at(n, x, y - 1.15);
        outlined(makeText(n, ` +${crates + sec} `, Math.round(40 * U), GOLD, 0, 'display'), 4 * U, 0).node.setPosition(0, 12 * U);
        outlined(makeText(n, ` ${this.ctx.t('gain', { c: crates, s: sec })} `, Math.round(18 * U), CREAM, 0, 'display'), 3 * U, 0).node.setPosition(0, -20 * U);
        const op = n.addComponent(UIOpacity);
        n.setScale(0.5, 0.5, 1);
        tween(n).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).by(1.6, { position: new Vec3(0, 44 * U, 0) }).start();
        tween(op).delay(1.25).to(0.5, { opacity: 0 }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (800 * this.U));
    }

    /** Start screen: this round's hero between a TNT crate and a bomb, title, best, character row, Play, How to play. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0; this.hintOp.opacity = 0; this.updateUndo();
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(7, 9, 15, 215); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const sc = this.fitScale();
        const y = (t: number) => this.top - t * U * sc;
        const t = 92 * U * sc, hy = y(196);
        g.fillColor = new Color(255, 190, 90, 22); for (const r of [150, 118, 86]) { g.circle(0, hy, r * U * sc); g.fill(); }
        let spark: [number, number] = [0, 0];
        const thing = (x: number, dy: number, draw: (p: Pen) => void) => { const n = makeNode('thing', ov, t, t); n.setPosition(x * U * sc, hy + dy * U * sc); draw(new Pen(n.addComponent(Graphics), t)); return n; };
        const tnt = thing(-104, -30, drawTnt);
        makeText(tnt, 'TNT', Math.round(0.33 * t), '#1B1410', 0, 'display').node.setPosition(0, 0.075 * t);
        const bomb = thing(104, -34, (p) => { drawBombShadow(p); drawBombBody(p, false); const [fx, fy] = drawFuse(p, 0.8); spark = [fx, fy]; });
        const sp = makeNode('spark', bomb, t, t); sp.setPosition(spark[0] * t, -spark[1] * t); drawSpark(new Pen(sp.addComponent(Graphics), t));
        const hero = new Hero(ov, this.heroId, 165 * U * sc);
        hero.root.setPosition(0, hy); hero.face(0, 1);
        const title = outlined(makeText(ov, this.ctx.t('title'), Math.round(52 * U * sc), GOLD, 0, 'display'), 4 * U, 5 * U);
        title.node.setPosition(0, y(318));
        // best
        const bw = 200 * U, bh = 52 * U, by = y(394);
        this.panel(g, 0, by, bw, bh, 14 * U, CREAM, 3 * U, 5 * U);
        const bl = makeText(ov, this.ctx.t('best'), Math.round(13 * U), INK, 0, 'semi');
        const bv = makeText(ov, String(this.bestScore()), Math.round(26 * U), INK, 0, 'display');
        const layBest = () => {
            if (!bl.isValid || !bv.isValid) return;
            const aw = bl.node.getComponent(UITransform)!.width, vw = bv.node.getComponent(UITransform)!.width;
            const tot = aw + 12 * U + vw;
            bl.node.setPosition(-tot / 2 + aw / 2, by); bv.node.setPosition(tot / 2 - vw / 2, by);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layBest); bv.node.on(Node.EventType.SIZE_CHANGED, layBest); layBest();
        this.buildHeroRow(ov, y(508));
        this.button(ov, this.ctx.t('play'), 270 * U, 60 * U, GOLD, () => this.onPlay(), 24, 'play', 'display').setPosition(0, y(634));
        this.button(ov, this.ctx.t('howTo'), 180 * U, 44 * U, CREAM, () => this.showTutorial(), 15, 'help', 'semi').setPosition(0, y(714));
        this.overlay = ov;
    }

    /** 4 characters (canvas): ring = this round's character, locked = faded + lock + "Xem QC" (rewarded ad). */
    private buildHeroRow(parent: Node, y: number): void {
        const U = this.U;
        makeText(parent, this.ctx.t('heroesTitle'), Math.round(11 * U), MUTED, 0, 'semi').node.setPosition(0, y + 43 * U);
        const r = 30 * U, gap = 86 * U;
        HERO_IDS.forEach((k, i) => {
            const locked = !this.isHeroOpen(k);
            const n = makeNode('hero', parent, 2 * r + 10 * U, 2 * r + 10 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(CARD); g.circle(0, 0, r); g.fill();
            g.lineWidth = 4 * U; g.strokeColor = col(k === this.heroId ? GOLD : CARD2); g.circle(0, 0, r); g.stroke();
            const f = new Hero(n, k, 58 * U);
            f.root.setPosition(0, 2 * U); f.face(0, 1);
            if (locked) {
                const sh = makeNode('shade', n, 2 * r, 2 * r).addComponent(Graphics);      // darker, not faded (see the note on Graphics above)
                sh.fillColor = new Color(17, 21, 32, 165); sh.circle(0, 0, r - 1.5 * U); sh.fill();
                const lk = makeNode('lock', n, 22 * U, 24 * U);
                lk.setPosition(r * 0.72, r * 0.72);
                const lg = lk.addComponent(Graphics);
                lg.lineWidth = 3 * U; lg.strokeColor = col(INK); lg.lineCap = Graphics.LineCap.ROUND;
                lg.arc(0, 2 * U, 5.5 * U, 0, Math.PI, true); lg.stroke();
                lg.fillColor = col(GOLD); lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.fill();
                lg.lineWidth = 2.5 * U; lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.stroke();
                lg.fillColor = col(INK); lg.circle(0, -3 * U, 2 * U); lg.fill();
                const pw = 82 * U, ph = 20 * U;
                const pill = makeNode('ad', n, pw, ph);
                pill.setPosition(0, -r - 16 * U);
                const pg = pill.addComponent(Graphics);
                pg.fillColor = col(INK); pg.roundRect(-pw / 2 - 2 * U, -ph / 2 - 2 * U, pw + 4 * U, ph + 4 * U, ph / 2 + 2 * U); pg.fill();
                pg.fillColor = col(GOLD); pg.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); pg.fill();
                const l = makeText(pill, this.ctx.t('watchAd'), Math.round(10 * U), INK, 0, 'display');
                addBtnIcon(l, 'ad', Math.round(12 * U), col(INK));
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.unlockHero(k); });
            } else {
                const l = makeText(n, this.ctx.t(HERO_NAME[k]), Math.round(11 * U), k === this.heroId ? GOLD : MUTED, 80 * U, 'semi');
                l.node.setPosition(0, -r - 18 * U);
                // tap an open one = pick it (user 2026-12-25)
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.pickHero(k); });
            }
        });
    }

    /** Open character tapped: used this round and the next ones; its background comes with it, so the waiting round is rebuilt. */
    private pickHero(k: HeroId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_HERO_SEL, k);
        if (k === this.heroId) return;
        this.newRound(k);
        this.showStart();
    }

    /** Locked character tapped: rewarded ad through Core; watched to the end = open for good and used this round. */
    private unlockHero(k: HeroId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_HEROES, []);
            if (list.indexOf(k) < 0) { list.push(k); this.ctx.storage.set(KEY_HEROES, list); }
            this.ctx.storage.set(KEY_HERO_SEL, k);
            if (this.phase !== 'start') return;
            this.newRound(k);           // its own background too
            this.play('score');
            this.showStart();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUT, false)) { this.showTutorial(); return; }
        this.beginPlaying();
    }

    /** How to play: 4 lines; tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(7, 9, 15, 228); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const sc = this.fitScale();
        const y = (t: number) => this.top - t * U * sc;
        const cw = W - 44 * U, ch = 290 * U, cy = Math.min(y(320), this.top - 215 * U);
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(32 * U), CREAM, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, cy + ch / 2 + 38 * U);
        this.panel(g, 0, cy, cw, ch, 18 * U, CARD, 3 * U, 6 * U);
        ['how1', 'how2', 'how3', 'how4'].forEach((key, i) => {
            const ly = cy + ch / 2 - 42 * U - i * 68 * U;
            g.fillColor = col(i === 2 ? RED : GOLD); g.circle(-cw / 2 + 24 * U, ly, 6 * U); g.fill();
            const l = makeText(ov, this.ctx.t(key), Math.round(15 * U), CREAM, cw - 64 * U, 'medium');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(16 * U, ly);
        });
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(16 * U), GOLD, 0, 'display'), 2 * U, 0).node.setPosition(0, cy - ch / 2 - 34 * U);
        ov.on(Node.EventType.TOUCH_END, () => {
            this.ctx.storage.set(KEY_TUT, true);
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0; this.hintOp.opacity = 0; this.updateUndo();
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(7, 9, 15, 228); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const lines: string[] = [];
        const rows: [string, string][] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        }
        const pw = W - 48 * U;
        const ph = (268 + (o.newBest && !o.trial ? 40 : 0) + (o.trial ? 60 : 0) + (o.trial ? 0 : 34) + lines.length * 30 + rows.length * 34) * U;
        const cy = 90 * U;
        this.panel(g, 0, cy, pw, ph, 24 * U, CARD, 3 * U, 8 * U);
        let yy = cy + ph / 2 - 40 * U;
        outlined(makeText(ov, ` ${this.ctx.t(o.trial ? 'trialOver' : 'out')} `, Math.round((o.trial ? 30 : 38) * U), RED, 0, 'display'), 3 * U, 0).node.setPosition(0, yy);
        yy -= 40 * U;
        yy -= 34 * U;
        outlined(makeText(ov, ` ${o.score} `, Math.round(84 * U), GOLD, 0, 'display'), 4 * U, 0).node.setPosition(0, yy);
        yy -= 66 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 28 * U;
            this.panel(g, 0, yy, bw, bh, bh / 2, GOLD, 3 * U, 0);
            const nb = makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'display');
            nb.node.setPosition(0, yy); nb.node.angle = 3;
            yy -= 40 * U;
        }
        const rw = pw - 44 * U;
        const row = (k: string, v: string, vc: string, kind: FontKind = 'semi') => {
            const a = makeText(ov, k, Math.round(15 * U), CREAM, rw, kind); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, yy);
            const b = makeText(ov, v, Math.round(15 * U), vc, rw, 'display'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, yy);
            yy -= 28 * U;
        };
        row(this.ctx.t('rowRooms', { n: this.cleared }), '', GOLD);
        row(this.ctx.t('rowPush', { n: this.pushes }), '', GOLD);
        g.fillColor = col(CARD2); g.rect(-rw / 2, yy + 12 * U, rw, 2 * U); g.fill();
        yy -= 4 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(14 * U), MUTED, rw, 'medium').node.setPosition(0, yy - 14 * U);
            yy -= 60 * U;
        } else {
            row(this.ctx.t('bestLine'), String(o.best), CREAM, 'display');
            yy -= 6 * U;
        }
        for (const line of lines) {
            const l = makeText(ov, line, Math.round(13 * U), MUTED, rw, 'medium'); l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(0, yy);
            yy -= 30 * U;
        }
        for (const r of rows) row(r[0], r[1], CREAM);
        const by = cy - ph / 2 - 60 * U;
        const bw = 290 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, GOLD, () => this.ctx.requestTrialAgain(), 16, 'ad', 'display')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, GOLD, () => this.ctx.requestRestart(), 24, 'retry', 'display');
        first.setPosition(0, by);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 50 * U, CREAM, () => this.ctx.requestExit(), 17, 'map', 'semi').setPosition(0, by - 78 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 50 * U, CREAM, () => this.changePick(), 15, 'swap', 'semi').setPosition(-(hw / 2 + 5 * U), by - 78 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 50 * U, CREAM, () => this.ctx.requestExit(), 15, 'map', 'semi').setPosition(hw / 2 + 5 * U, by - 78 * U);
        }
        ov.setScale(0.92, 0.92, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- drawing helpers

    /** Flat card: dark border + thicker dark bottom edge (Core style). */
    private panel(g: Graphics, cx: number, cy: number, w: number, h: number, r: number, fill: string, border: number, bottom: number): void {
        g.fillColor = col(INK);
        g.roundRect(cx - w / 2 - border, cy - h / 2 - border - bottom, w + border * 2, h + border * 2 + bottom, r + border);
        g.fill();
        g.fillColor = col(fill);
        g.roundRect(cx - w / 2, cy - h / 2, w, h, r);
        g.fill();
    }
    private button(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, size: number, icon: BtnIcon, kind: FontKind): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, w, h, 16 * U, fill, 3 * U, 6 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, 0, kind);
        addBtnIcon(lbl, icon, Math.round(size * (kind === 'display' ? 0.8 : 1.1) * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }
}

registerGame(NS, (ctx) => new DayThung(ctx));
