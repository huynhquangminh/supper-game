import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, Layout, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-13 – Đu Dây (see GAME-DESIGN.md next to this folder; approved canvas https://claude.ai/artifact/YGYLG3CTgYTRGTNxhWSziF).
 *
 * A chimney sweep (or one of 3 other looks, picked by the player) swings from the top of a power pole over the
 * roofs of an old European town. Stand on the edge of a roof, HOLD to let the rope grow (it hangs from the pole top),
 * RELEASE to swing: the player steps off, the rope goes taut, he swings round the pole top and lets go at the end of
 * the swing. Rope too short (cannot reach the roof edge) = falls into the street; too long = the swing is so low he hits
 * the next house's wall; in between = lands (+1, +2 in the middle 40 % of the roof, "Chuẩn!").
 * Every next roof is generated at random and kept only if a whole range of rope lengths lands (fairness check: the game
 * simulates every length it can be held to). The range narrows and the rope grows faster as more roofs are landed.
 * 6 town backgrounds (random, a new one every 25 roofs), 4 characters (picked on the start screen, kept), wind on the hard tiers.
 *
 * FONTS = the approved design canvas (CLAUDE.md rule 5): own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese.
 *   display = Playfair Display Black 900: "Đu Dây" (56), HUD score (60), "Chuẩn!" (26), "Cách chơi" (30),
 *             "Rớt rồi!" / "Đâm tường!" (38), result score (52), Play (30) / Play again (22)
 *   serif   = Playfair Display Bold 700: tagline (16), chip values (14)
 *   bold    = Alegreya Sans ExtraBold 800: secondary buttons (18–20), "MÁI NHÀ" (15), hint line (16), best (18), +1 / +2 (20)
 *   body    = Alegreya Sans Medium 500: explanations (14–16), chip labels (11)
 * Colours: brass #D9922E (main), tile roof #C8553D, slate roof #4E5F73, dusk sky #5E3B6E, wall #EFC9A0,
 *          paper #FFF4DC, ink #22201F, good #2F7A4A.
 *
 * World: design units of a 390-wide screen (the world node is scaled by U = width / 390); x to the right, y up, street at y = 0.
 * Dev (browser Preview): ?ddStart=N (as if N roofs were landed), ?ddChar=boy|girl|news|cat, ?ddBg=1..6, ?ddGod=1 (cannot lose),
 *   ?ddGrow=U/s (rope growth speed), ?ddWind=U/s² (wind on every hop). Keyboard: hold Space / ↓.
 */
const NS = 'game-13';

// ---------------------------------------------------------------- button icons (own copy in this game)
type BtnIcon = 'play' | 'retry' | 'map' | 'ad' | 'help' | 'swap';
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

// ---------------------------------------------------------------- tunables (all [Đề xuất], tune after play-testing)

const T = {
    gravity: 1500,        // design units / s²
    v0: 200,              // push given along the rope when the swing starts
    releaseDeg: 50,       // the player lets go once the rope is this far past vertical (or the swing stalls)
    stallV: 60,           // ... or when the swing speed drops under this
    shortJump: [150, 260] as [number, number],   // hop when the rope is too short to reach the roof edge
    feet: 22, halfW: 9,   // body: centre to feet, half width (collision)
    hand: 33,             // centre to hand when hanging (rope end on screen)
    edgeGrace: 8,         // a body whose feet are at most this far under a roof top climbs onto it
    stepOff: 6,           // where the rope catches the player: this far past the roof edge
    standBack: 14,        // ready position: this far from the roof edge
    runSpeed: 230,
    lMin: 40,             // rope length when the hold starts
    perfectZone: 0.2,     // half width of the "Chuẩn!" zone (fraction of the roof width)
    simDt: 1 / 120,
    hintRoofs: 3,         // the bottom hint line is shown for the first roofs of a round
    sceneEvery: 25,       // new background every N roofs
    deadTime: 1.1,
    streetScreen: 78,     // street line above the safe bottom edge (design units)
    driftGrace: 0.4,      // drifting tiers: the street waits this long once the player stands at the edge
    edgeMargin: 16,       // drifting tiers: pushed off when the body centre gets this close to the left side of the screen
    hudRoom: 190,         // room kept free at the top for the score (design units)
};

/** Difficulty tiers by roofs landed (GAME-DESIGN D). */
interface Tier { from: number; gap: [number, number]; dh: number; width: [number, number]; win: number; grow: number; windChance: number; wind: [number, number]; drift: number }
// v2 (user 2026-11-28): harder everywhere, houses 30 % narrower. drift (U/s): from tier 2, once the player stands at the roof
// edge, the whole street slides slowly to the left carrying him (user 2026-11-28); reaching the left side of the screen pushes him off.
const TIERS: Tier[] = [
    { from: 0, drift: 0, gap: [120, 150], dh: 50, width: [112, 147], win: 44, grow: 170, windChance: 0, wind: [0, 0] },
    { from: 5, drift: 25, gap: [135, 170], dh: 75, width: [98, 133], win: 38, grow: 185, windChance: 0, wind: [0, 0] },
    { from: 10, drift: 32, gap: [150, 190], dh: 95, width: [84, 119], win: 32, grow: 200, windChance: 0.25, wind: [10, 35] },
    { from: 18, drift: 38, gap: [165, 205], dh: 115, width: [74, 105], win: 27, grow: 215, windChance: 0.4, wind: [20, 55] },
    { from: 30, drift: 45, gap: [175, 220], dh: 130, width: [66, 95], win: 22, grow: 230, windChance: 0.55, wind: [30, 75] },
];
/** A generated hop is kept when its landing range is between win and win x WIN_MAX_RATIO (no very easy hops). */
const WIN_MAX_RATIO = 2.0;
function tierOf(roofs: number): Tier {
    let t = TIERS[0];
    for (const x of TIERS) if (roofs >= x.from) t = x;
    return t;
}

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#22201F', BRASS = '#D9922E', PAPER = '#FFF4DC', GOOD = '#2F7A4A', BAD = '#B03A2E';
const MUTED = '#6B5A4A', ROPE = '#E9DCC0', SKIN = '#F2C49B';

const STRINGS = {
    vi: {
        tagline: 'Đu qua mái phố cổ', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục: {n} điểm',
        picked: 'Ván này', chipChar: 'Nhân vật', chipTown: 'Phố',
        chBoy: 'Cậu bé ống khói', chGirl: 'Cô bé thắp đèn', chNews: 'Cậu bé bán báo', chCat: 'Mèo đen mái nhà',
        bg1: 'Hoàng hôn', bg2: 'Đêm sương mù', bg3: 'Phố kênh', bg4: 'Sáng sớm', bg5: 'Đêm tuyết', bg6: 'Mưa giông',
        roofs: 'MÁI NHÀ', hint: 'Giữ để thả dây dài ra\nThả tay để đu qua mái kế tiếp', wind: 'GIÓ',
        tutHold: 'Chạm giữ: dây thả dài ra', tutRelease: 'Thả tay: đu qua mái kế tiếp',
        tutShort: 'Ngắn quá: dây không tới, rớt xuống phố', tutGood: 'Vừa: đáp lên mái +1 · giữa mái +2',
        tutLong: 'Dài quá: đu thấp, đâm vào tường', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        driftStart: 'Nhà bắt đầu trôi!', perfect: 'Chuẩn!', fell: 'Rớt rồi!', shortRope: 'Dây ngắn quá!', wall: 'Đâm tường!', devBack: 'Chế độ dev: thử lại',
        over: 'HẾT VÁN', trialOver: 'HẾT VÁN CHƠI THỬ', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn', rank: 'Hạng tạm thời (3 ngày)',
        changePick: 'Đổi nhân vật', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', pts: 'điểm', roofsLine: '{n} mái nhà',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', watchAd: 'Xem QC',
    },
    en: {
        tagline: 'Swing over the old town roofs', play: 'Play', howTo: 'How to play', best: 'Best: {n} pts',
        picked: 'This round', chipChar: 'Character', chipTown: 'Town',
        chBoy: 'Chimney sweep', chGirl: 'Lamplighter', chNews: 'Newsboy', chCat: 'Rooftop cat',
        bg1: 'Sunset', bg2: 'Foggy night', bg3: 'Canal street', bg4: 'Early morning', bg5: 'Snowy night', bg6: 'Thunderstorm',
        roofs: 'ROOFS', hint: 'Hold to let the rope out\nRelease to swing to the next roof', wind: 'WIND',
        tutHold: 'Hold: the rope gets longer', tutRelease: 'Release: swing to the next roof',
        tutShort: 'Too short: it can\'t reach, you fall', tutGood: 'Just right: land +1 · middle +2',
        tutLong: 'Too long: low swing, you hit the wall', tapToStart: 'TAP TO START',
        driftStart: 'The houses start moving!', perfect: 'Perfect!', fell: 'Fell!', shortRope: 'Rope too short!', wall: 'Hit the wall!', devBack: 'Dev mode: try again',
        over: 'GAME OVER', trialOver: 'TRIAL OVER', newBest: 'New best!', bestLine: 'Your best', rank: 'Temporary rank (3 days)',
        changePick: 'Change hero', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', pts: 'pts', roofsLine: '{n} roofs',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', watchAd: 'Watch ad',
    },
};
const SOUNDS = ['hook', 'reel', 'swing', 'land', 'perfect', 'fall', 'thud', 'crash', 'scene', 'button'] as const;
type SoundName = typeof SOUNDS[number];

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'serif' | 'bold' | 'body';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, serif: null, bold: null, body: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/PlayfairDisplay-Black', serif: 'fonts/PlayfairDisplay-Bold',
    bold: 'fonts/AlegreyaSans-ExtraBold', body: 'fonts/AlegreyaSans-Medium',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = kind === 'display' || kind === 'serif' ? 'Georgia' : 'Arial'; l.isBold = kind !== 'body'; }
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string | Color, width = 0, kind: FontKind = 'bold'): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, kind);
    if (!FONTS[kind]) styled.push({ l, kind });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
    l.color = typeof c === 'string' ? col(c) : c;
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
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pick = <X>(a: X[]): X => a[Math.floor(Math.random() * a.length)];
const DEG = Math.PI / 180;

function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}
function devStr(key: string, allowed: string[]): string | null {
    try {
        if (typeof location === 'undefined') return null;
        const v = new URLSearchParams(location.search).get(key) ?? '';
        return allowed.indexOf(v) >= 0 ? v : null;
    } catch { return null; }
}
/** Small deterministic random (roof decorations keep their layout when the background changes). */
function seeded(seed: number): () => number {
    let s = (seed * 2654435761) >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
/** "#RRGGBB" darkened by f (0..1). */
function shade(hex: string, f: number): string {
    const n = parseInt(hex.slice(1, 7), 16);
    const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
    return '#' + c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255);
}

// ---------------------------------------------------------------- backgrounds (canvas board "Nền phố")

type Skyline = 'roofs' | 'chimneys' | 'gables' | 'dome' | 'spires' | 'flat';
type Extra = 'none' | 'fog' | 'canal' | 'snow' | 'rain';
interface Bg {
    id: number; nameKey: string;
    sky: [string, string, string]; sil: string; skyline: Skyline;
    sun: 'sun' | 'moon' | 'pale' | 'clouds' | 'none'; stars: boolean;
    roofs: string[]; walls: string[]; winLit: string; winDark: string; ink: string;
    street: string; pole: string; extra: Extra; snowCap: boolean; lights: boolean; hud: string;
}
const BGS: Bg[] = [
    { id: 1, nameKey: 'bg1', sky: ['#5E3B6E', '#D9746A', '#F3B562'], sil: '#7A4A6A8C', skyline: 'roofs', sun: 'sun', stars: false,
        roofs: ['#C8553D', '#B54A33', '#D2643F', '#4E5F73'], walls: ['#EFC9A0', '#E9D3AE', '#F1DDB9'], winLit: '#F7C873', winDark: '#5A4050',
        ink: INK, street: '#3A2A3A', pole: '#2A2224', extra: 'none', snowCap: false, lights: false, hud: PAPER },
    { id: 2, nameKey: 'bg2', sky: ['#1E2740', '#2B3550', '#3A4766'], sil: '#1A2033', skyline: 'chimneys', sun: 'moon', stars: false,
        roofs: ['#4E5F73', '#56677B', '#46566A'], walls: ['#5B5560', '#646070', '#55505C'], winLit: '#F7C873', winDark: '#3A3444',
        ink: '#11141F', street: '#151A28', pole: '#11141F', extra: 'fog', snowCap: false, lights: false, hud: PAPER },
    { id: 3, nameKey: 'bg3', sky: ['#6FB6E0', '#8EC9E8', '#BFE3F5'], sil: '#6E8FAA99', skyline: 'gables', sun: 'clouds', stars: false,
        roofs: ['#3B3B44', '#4A3A33', '#2F4A5A'], walls: ['#2F6E8E', '#E36A4A', '#F2C14E', '#5BA36B'], winLit: '#FFF4DC', winDark: '#FFF4DC',
        ink: INK, street: '#3D86B0', pole: '#2A2224', extra: 'canal', snowCap: false, lights: false, hud: PAPER },
    { id: 4, nameKey: 'bg4', sky: ['#C9D8EC', '#F0D9DC', '#F7D9D0'], sil: '#B7A0B499', skyline: 'dome', sun: 'pale', stars: false,
        roofs: ['#8C9BA8', '#7E8D9B', '#97A6B3'], walls: ['#F4E9D8', '#EEE2CC', '#F7EEDF'], winLit: '#F7C873', winDark: '#6E7C8A',
        ink: INK, street: '#7A6E78', pole: '#2A2224', extra: 'none', snowCap: false, lights: false, hud: PAPER },
    { id: 5, nameKey: 'bg5', sky: ['#141B30', '#1F2A44', '#2C3A5A'], sil: '#0E1322', skyline: 'spires', sun: 'moon', stars: true,
        roofs: ['#B0402F', '#A33A2B', '#BC4A36'], walls: ['#EFC9A0', '#E9D3AE', '#E3C7A2'], winLit: '#FFD36B', winDark: '#3A3444',
        ink: INK, street: '#DDE6F0', pole: '#0E1322', extra: 'snow', snowCap: true, lights: true, hud: PAPER },
    { id: 6, nameKey: 'bg6', sky: ['#262C3C', '#3A4458', '#4A5468'], sil: '#2A3142', skyline: 'flat', sun: 'none', stars: false,
        roofs: ['#4E5F73', '#7D4A3A', '#5A4A44'], walls: ['#8A8C96', '#7E808A', '#94969F'], winLit: '#F7C873', winDark: '#4A4C56',
        ink: '#1C2130', street: '#20252F', pole: '#1C2130', extra: 'rain', snowCap: false, lights: false, hud: PAPER },
];

// ---------------------------------------------------------------- characters (canvas board "Nhân vật")

type CharId = 'boy' | 'girl' | 'news' | 'cat';
const CHAR_IDS: CharId[] = ['boy', 'girl', 'news', 'cat'];
const CHAR_KEY: Record<CharId, string> = { boy: 'chBoy', girl: 'chGirl', news: 'chNews', cat: 'chCat' };
/** User 2026-12-05: boy + girl open; news + cat open with 1 rewarded ad each (ids kept in storage key KEY_CHARS). */
const FREE_CHARS: CharId[] = ['boy', 'girl'];
const KEY_CHARS = 'chars';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)
type Pose = 'stand' | 'run' | 'hang' | 'fall';
/** Drawing scale: canvas units -> design units (feet 70 canvas units under the body centre = T.feet). */
const HK = T.feet / 70;

/** Pen in the canvas drawing space (200 x 240 box, y down, body centre at (100,140)). */
class Pen {
    constructor(private readonly g: Graphics, private readonly k: number, private readonly ink: string = INK) {
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    }
    X(x: number): number { return (x - 100) * this.k; }
    Y(y: number): number { return (140 - y) * this.k; }
    rect(x: number, y: number, w: number, h: number, r: number, fill: string, lw = 3): void {
        const g = this.g, k = this.k;
        g.fillColor = col(fill); g.roundRect(this.X(x), this.Y(y + h), w * k, h * k, r * k); g.fill();
        if (lw > 0) { g.lineWidth = lw * k; g.strokeColor = col(this.ink); g.roundRect(this.X(x), this.Y(y + h), w * k, h * k, r * k); g.stroke(); }
    }
    circ(x: number, y: number, r: number, fill: string, lw = 3): void {
        const g = this.g;
        g.fillColor = col(fill); g.circle(this.X(x), this.Y(y), r * this.k); g.fill();
        if (lw > 0) { g.lineWidth = lw * this.k; g.strokeColor = col(this.ink); g.circle(this.X(x), this.Y(y), r * this.k); g.stroke(); }
    }
    ell(x: number, y: number, rx: number, ry: number, fill: string, lw = 0): void {
        const g = this.g;
        g.fillColor = col(fill); g.ellipse(this.X(x), this.Y(y), rx * this.k, ry * this.k); g.fill();
        if (lw > 0) { g.lineWidth = lw * this.k; g.strokeColor = col(this.ink); g.ellipse(this.X(x), this.Y(y), rx * this.k, ry * this.k); g.stroke(); }
    }
    line(pts: number[], w: number, c: string): void {
        const g = this.g;
        g.lineWidth = w * this.k; g.strokeColor = col(c);
        for (let i = 0; i < pts.length; i += 2) {
            if (i === 0) g.moveTo(this.X(pts[0]), this.Y(pts[1])); else g.lineTo(this.X(pts[i]), this.Y(pts[i + 1]));
        }
        g.stroke();
    }
    curve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, c: string): void {
        const g = this.g;
        g.lineWidth = w * this.k; g.strokeColor = col(c);
        g.moveTo(this.X(x0), this.Y(y0)); g.quadraticCurveTo(this.X(cx), this.Y(cy), this.X(x1), this.Y(y1)); g.stroke();
    }
    poly(pts: number[], fill: string, lw = 0): void {
        const g = this.g;
        const path = () => {
            for (let i = 0; i < pts.length; i += 2) {
                if (i === 0) g.moveTo(this.X(pts[0]), this.Y(pts[1])); else g.lineTo(this.X(pts[i]), this.Y(pts[i + 1]));
            }
            g.close();
        };
        g.fillColor = col(fill); path(); g.fill();
        if (lw > 0) { g.lineWidth = lw * this.k; g.strokeColor = col(this.ink); path(); g.stroke(); }
    }
}

/** Limbs by pose; `ph` = running phase (radians). Arms: [shoulder, hand] x 2; legs: [hip, foot] x 2 (canvas units). */
function limbs(pose: Pose, ph: number): { arms: number[][]; legs: number[][] } {
    if (pose === 'run') {
        const s = Math.sin(ph);
        return {
            arms: [[78, 120, 66 - s * 10, 150], [122, 118, 134 + s * 10, 148]],
            legs: [[90, 170, 90 + s * 14, 206 - Math.max(0, -s) * 6], [110, 170, 110 - s * 14, 206 - Math.max(0, s) * 6]],
        };
    }
    if (pose === 'hang') {
        const s = Math.sin(ph) * 4;
        return { arms: [[80, 116, 97, 36], [120, 116, 104, 36]], legs: [[92, 170, 92 + s, 206], [108, 170, 108 + s, 206]] };
    }
    if (pose === 'fall') {
        const s = Math.sin(ph * 2) * 8;
        return { arms: [[78, 118, 52, 84 + s], [122, 118, 148, 84 - s]], legs: [[90, 170, 76, 196], [110, 170, 126, 194]] };
    }
    return { arms: [[78, 120, 60, 150], [122, 118, 146, 96]], legs: [[90, 170, 90, 206], [110, 170, 110, 206]] };
}

/** Draws one character into g (centre of the body at the node origin). */
function drawHero(g: Graphics, id: CharId, pose: Pose, ph: number, k: number): void {
    g.clear();
    const p = new Pen(g, k);
    const L = limbs(pose, ph);
    const hold = pose === 'stand';
    const arms = (c: string, w: number) => { for (const a of L.arms) p.line(a, w, c); };
    const legs = (c: string, w: number) => { for (const l of L.legs) p.line(l, w, c); };
    const armsBehind = pose === 'hang';
    if (id === 'boy') {
        p.line([70, 175, 46, 52], 5, '#8A6A45');
        p.line([46, 50, 30, 44], 4, INK); p.line([46, 50, 32, 58], 4, INK); p.line([46, 50, 42, 34], 4, INK);
        p.line([46, 50, 58, 38], 4, INK); p.line([46, 50, 62, 52], 4, INK); p.line([46, 50, 50, 66], 4, INK);
        if (hold) { p.line([146, 96, 158, 38], 3, ROPE); p.curve(158, 42, 158, 18, 168, 18, 5, BRASS); p.curve(168, 18, 178, 18, 178, 28, 5, BRASS); }
        legs(INK, 10);
        if (armsBehind) arms('#2E2E3A', 11);
        p.rect(74, 106, 52, 68, 14, '#2E2E3A');
        if (!armsBehind) arms('#2E2E3A', 11);
        p.circ(100, 82, 26, SKIN);
        p.ell(112, 90, 7, 4, '#5A4E4E80');
        p.circ(92, 80, 3, INK, 0); p.circ(110, 80, 3, INK, 0);
        p.curve(94, 94, 101, 99, 108, 94, 2.5, INK);
        p.rect(82, 30, 36, 32, 0, INK, 0); p.rect(72, 58, 56, 8, 3, INK, 0);
        p.poly([76, 108, 124, 108, 124, 116, 100, 124, 76, 116], '#C8553D', 2.5);
        p.poly([114, 116, 120, 140, 108, 138], '#C8553D', 2.5);
    } else if (id === 'girl') {
        if (hold) {
            p.line([146, 100, 164, 20], 5, '#5A4030');
            p.curve(164, 24, 176, 24, 176, 34, 5, BRASS);
            p.poly([164, 18, 157, 9, 164, -2, 171, 9], '#FFB43B', 2);
        }
        legs(INK, 10);
        if (armsBehind) arms('#2F7A4A', 11);
        p.poly([74, 172, 80, 108, 120, 108, 126, 172], '#2F7A4A', 3);
        if (!armsBehind) arms('#2F7A4A', 11);
        p.circ(100, 80, 30, '#6B3E26', 0);
        p.curve(74, 92, 66, 120, 74, 136, 9, '#6B3E26'); p.curve(126, 92, 134, 120, 126, 136, 9, '#6B3E26');
        p.circ(74, 138, 5, '#E0A526', 0); p.circ(126, 138, 5, '#E0A526', 0);
        p.circ(100, 84, 24, SKIN);
        p.circ(92, 84, 3, INK, 0); p.circ(110, 84, 3, INK, 0);
        p.circ(86, 92, 4, '#F29C8AB3', 0); p.circ(116, 92, 4, '#F29C8AB3', 0);
        p.curve(95, 96, 101, 100, 107, 96, 2.5, INK);
        p.ell(96, 58, 30, 11, '#2F6E8E', 3); p.circ(96, 46, 4, '#2F6E8E', 2);
        p.poly([80, 108, 120, 108, 120, 115, 100, 122, 80, 115], '#E0A526', 2.5);
    } else if (id === 'news') {
        if (hold) { p.line([146, 96, 158, 38], 3, ROPE); p.curve(158, 42, 158, 18, 168, 18, 5, BRASS); p.curve(168, 18, 178, 18, 178, 28, 5, BRASS); }
        legs('#5B5560', 10);
        if (armsBehind) arms('#F4E9D8', 11);
        p.rect(74, 106, 52, 68, 12, '#F4E9D8');
        p.line([80, 108, 84, 172], 10, '#6B4A33'); p.line([120, 108, 116, 172], 10, '#6B4A33');
        p.line([120, 110, 76, 160], 5, '#8A6A45');
        p.rect(64, 138, 24, 16, 0, '#FFFFFF', 2); p.line([68, 144, 84, 144], 1.5, INK);
        p.rect(58, 150, 38, 28, 4, '#8A6A45');
        if (!armsBehind) arms('#F4E9D8', 11);
        p.circ(100, 82, 26, SKIN);
        p.circ(92, 82, 3, INK, 0); p.circ(110, 82, 3, INK, 0);
        for (const [x, y] of [[86, 90], [90, 93], [112, 93], [116, 90]]) p.circ(x, y, 1.6, '#B5764A', 0);
        p.curve(92, 96, 101, 103, 110, 96, 2.5, INK);
        const cap: number[] = [];
        for (let a = 0; a <= 180; a += 15) cap.push(100 - Math.cos(a * DEG) * 28, 67 - Math.sin(a * DEG) * 23);
        p.poly(cap, '#7A6A58', 3);
        p.poly([104, 66, 124, 62, 140, 70, 124, 74, 104, 70], '#5E5040', 2.5);
    } else {
        p.curve(76, 176, 36, 170, 52, 124, 9, INK);
        if (hold) { p.line([146, 96, 158, 38], 3, ROPE); p.curve(158, 42, 158, 18, 168, 18, 5, BRASS); p.curve(168, 18, 178, 18, 178, 28, 5, BRASS); }
        legs(INK, 12);
        if (armsBehind) arms(INK, 11);
        p.ell(100, 142, 28, 36, INK);
        p.ell(100, 150, 14, 20, '#3A3640');
        if (!armsBehind) arms(INK, 11);
        p.poly([76, 72, 80, 36, 100, 58], INK); p.poly([124, 72, 120, 36, 100, 58], INK);
        p.circ(100, 82, 28, INK, 0);
        p.ell(90, 86, 6, 7, '#F7D84A'); p.ell(112, 86, 6, 7, '#F7D84A');
        p.ell(90, 87, 2, 5, INK); p.ell(112, 87, 2, 5, INK);
        p.line([98, 96, 101, 99, 104, 96], 3, '#F29C8A');
        p.line([82, 98, 66, 98], 1.5, ROPE); p.line([82, 102, 68, 108], 1.5, ROPE);
        p.line([120, 98, 136, 98], 1.5, ROPE); p.line([120, 102, 134, 108], 1.5, ROPE);
        p.rect(76, 58, 48, 6, 0, '#6B4A33', 0);
        p.circ(88, 62, 9, '#9FD3E8', 0); p.circ(112, 62, 9, '#9FD3E8', 0);
        const ring = (x: number) => { g.lineWidth = 3 * k; g.strokeColor = col(BRASS); g.circle(p.X(x), p.Y(62), 9 * k); g.stroke(); };
        ring(88); ring(112);
        p.poly([78, 108, 122, 108, 122, 116, 100, 124, 78, 116], '#7B5CFF', 2.5);
        p.poly([84, 116, 76, 140, 90, 136], '#7B5CFF', 2.5);
    }
}

// ---------------------------------------------------------------- level: roofs, poles, the swing simulation

interface Roof { xL: number; xR: number; top: number; seed: number; node: Node | null }
type HouseKind = 'basic' | 'gable' | 'mansard' | 'balcony' | 'twin' | 'shop';
const HOUSE_KINDS: HouseKind[] = ['basic', 'gable', 'mansard', 'balcony', 'twin', 'shop'];
interface Pole { x: number; top: number; wind: number; node: Node | null }
type Outcome = 'land' | 'perfect' | 'wall' | 'fall' | 'short' | 'back';

/** Moving body of the player during a swing (design units). */
interface Body {
    x: number; y: number; vx: number; vy: number;
    att: boolean;       // still holding the rope
    th: number;         // rope angle from straight down (rad, + = to the right of the pole)
    yStart: number;     // height where the swing started (energy)
    L: number;
    prevY: number;
}

/**
 * Where the rope catches the player for a rope length L, or null if it cannot reach the roof edge ("too short").
 * The rope catches him just past the edge of roof A, on the circle of radius L round the pole top.
 */
function catchPoint(a: Roof, p: Pole, L: number): { x: number; y: number } | null {
    const x = a.xR + T.stepOff;
    const hd = p.x - x;
    if (L <= hd) return null;
    return { x, y: p.top - Math.sqrt(L * L - hd * hd) };
}
function startBody(a: Roof, p: Pole, L: number): Body | null {
    const c = catchPoint(a, p, L);
    if (!c) return null;
    return { x: c.x, y: c.y, vx: 0, vy: 0, att: true, th: Math.atan2(c.x - p.x, p.top - c.y), yStart: c.y, L, prevY: c.y };
}
/**
 * One fixed step of the swing (the same code runs the real swing and the fairness check).
 * Returns the outcome when the swing is decided, null while it goes on.
 */
function stepBody(b: Body, a: Roof, r: Roof, p: Pole, dt: number): Outcome | null {
    b.prevY = b.y;
    if (b.att) {
        const v = Math.sqrt(Math.max(0, T.v0 * T.v0 + 2 * T.gravity * (b.yStart - b.y)));
        b.th += v / b.L * dt;
        b.x = p.x + b.L * Math.sin(b.th);
        b.y = p.top - b.L * Math.cos(b.th);
        if (b.th >= T.releaseDeg * DEG || (b.th > 0 && v < T.stallV)) {
            b.att = false;
            b.vx = v * Math.cos(b.th); b.vy = v * Math.sin(b.th);
        }
    } else {
        b.vy -= T.gravity * dt;
        b.vx += p.wind * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
    }
    const roofs: [Roof, boolean][] = b.att ? [[r, false]] : [[a, true], [r, false]];
    for (const [R, isA] of roofs) {
        if (b.x + T.halfW > R.xL && b.x - T.halfW < R.xR && b.y - T.feet <= R.top) {
            if (b.prevY - T.feet >= R.top - 0.5 || b.y - T.feet >= R.top - T.edgeGrace) {
                b.y = R.top + T.feet;
                if (isA) return 'back';
                const mid = (R.xL + R.xR) / 2;
                return Math.abs(b.x - mid) <= T.perfectZone * (R.xR - R.xL) ? 'perfect' : 'land';
            }
            return 'wall';
        }
    }
    if (b.y - T.feet <= 0) return 'fall';
    return null;
}
/** Full simulation of one rope length (fairness check). */
function simulate(a: Roof, r: Roof, p: Pole, L: number): Outcome {
    const b = startBody(a, p, L);
    if (!b) return 'short';
    for (let t = 0; t < 6; t += T.simDt) {
        const o = stepBody(b, a, r, p, T.simDt);
        if (o) return o;
    }
    return 'fall';
}
/** Longest range of rope lengths that land (design units) and where it starts. */
function landWindow(a: Roof, r: Roof, p: Pole): { width: number; from: number } {
    const step = 3;
    let best = 0, cur = 0, from = 0, curFrom = 0, walls = 0;
    for (let L = T.lMin; L <= p.top - 10; L += step) {
        const o = simulate(a, r, p, L);
        if (o === 'land' || o === 'perfect') {
            if (cur === 0) curFrom = L;
            cur += step; walls = 0;
            if (cur > best) { best = cur; from = curFrom; }
        } else {
            cur = 0;
            if (o === 'wall' && best > 0 && ++walls > 10) break;   // longer ropes only hit the wall
        }
    }
    return { width: best, from };
}

/** Drives DuDay.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game13DuDayTicker')
export class Game13DuDayTicker extends Component {
    owner: DuDay | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'run' | 'ready' | 'hold' | 'grab' | 'swing' | 'short' | 'dead' | 'result';

// ---------------------------------------------------------------- game

export class DuDay implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game13DuDayTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly cfg = {
        start: devNum('ddStart', 0, 0, 500),
        char: devStr('ddChar', CHAR_IDS) as CharId | null,
        bg: devNum('ddBg', 0, 0, 6),
        god: devNum('ddGod', 0, 0, 1) > 0,
        grow: devNum('ddGrow', NaN, 30, 600),
        wind: devNum('ddWind', NaN, -150, 150),
    };

    // nodes
    private skyG!: Graphics;
    private farNode!: Node;
    private farG!: Graphics;
    private groundG!: Graphics;
    private worldBack!: Node;
    private fogG!: Graphics;
    private worldFront!: Node;
    private ropeG!: Graphics;
    private hero!: Node;
    private heroG!: Graphics;
    private heroOp!: UIOpacity;
    private weatherG!: Graphics;
    private flashOp!: UIOpacity;
    private screenFx!: Node;
    private hud!: Node;
    private hudOp!: UIOpacity;
    private scoreLabel!: Label;
    private roofsLabel!: Label;
    private windNode!: Node;
    private windOp!: UIOpacity;
    private windLabel!: Label;
    private windG!: Graphics;
    private hintNode!: Node;
    private hintOp!: UIOpacity;
    private hintLabel!: Label;
    private overlay: Node | null = null;

    // round
    private phase: Phase = 'loading';
    private paused = false;
    private held = false;
    private charId: CharId = 'boy';
    private bg: Bg = BGS[0];
    private roofs: Roof[] = [];
    private poles: Pole[] = [];
    private cur = 0;              // index of the roof the player stands on
    private landed = 0;           // roofs landed this round (difficulty)
    private score = 0;
    private perfects = 0;
    private holds = 0;
    private playT = 0;
    private L = T.lMin;
    private reelT = 0;
    private body: Body | null = null;
    private acc = 0;
    private hx = 0; private hy = 0;          // player position (design units, body centre)
    private hvx = 0; private hvy = 0;        // free fall after a fail
    private runPh = 0;
    private pose: Pose = 'stand';
    private grabT = 0; private grabFrom = { x: 0, y: 0 };
    private deadT = 0;
    private onStreet = false;
    private whistled = false;
    private failKind: Outcome = 'fall';
    private camX = 0;
    private flashIn = 0;
    private drops: { x: number; y: number; v: number }[] = [];
    private lastOutcome: RoundOutcome | null = null;
    private sceneBusy = false;
    private windShown = 0;
    private driftWait = 0;
    private drifting = false;
    private boltG!: Graphics;
    private boltOp!: UIOpacity;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game13DuDayTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            if (this.phase === 'loading') this.toStart();
        });
    }
    pause(): void {
        this.paused = true;
        // a hold in progress is cancelled (the finger is gone once the pause menu closes)
        if (this.phase === 'hold') { this.phase = 'ready'; this.L = T.lMin; }
        this.held = false;
    }
    resume(): void { this.paused = false; this.held = false; }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(lang?: string): void {
        void lang;
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.roofsLabel.string = this.ctx.t('roofs');
        this.windLabel.string = this.ctx.t('wind');
        this.hintLabel.string = this.ctx.t('hint');
    }
    destroy(): void {
        this.ticker.owner = null;
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => undefined);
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
    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, vol);
    }

    /** Street line on screen (px). */
    private streetY(): number { return -this.H / 2 + this.ctx.safeInsets.bottom + T.streetScreen * this.U; }
    /** Highest pole top that still leaves the HUD free (design units above the street). */
    private maxPoleTop(): number {
        const avail = (this.H / 2 - this.ctx.safeInsets.top - this.streetY()) / this.U;
        return Math.max(360, avail - T.hudRoom);
    }

    private buildScene(): void {
        const { W, H, U } = this;
        const root = this.ctx.root;
        this.skyG = makeNode('sky', root, W, H).addComponent(Graphics);
        // storm (background 6): the sky behind the town lights up a little and a bolt shows; never a white full screen
        const flash = makeNode('flash', root, W, H);
        const fg = flash.addComponent(Graphics);
        fg.fillColor = col('#C9D6F0'); fg.rect(-W / 2, -H / 2, W, H); fg.fill();
        this.flashOp = flash.addComponent(UIOpacity); this.flashOp.opacity = 0;
        const bolt = makeNode('bolt', root, W, H);
        this.boltG = bolt.addComponent(Graphics);
        this.boltOp = bolt.addComponent(UIOpacity); this.boltOp.opacity = 0;
        this.farNode = makeNode('far', root, W, H);
        this.farG = this.farNode.addComponent(Graphics);
        this.farNode.setScale(U, U, 1);
        this.groundG = makeNode('ground', root, W, H).addComponent(Graphics);
        this.worldBack = makeNode('worldBack', root);
        this.worldBack.setScale(U, U, 1);
        this.fogG = makeNode('fog', root, W, H).addComponent(Graphics);
        this.worldFront = makeNode('worldFront', root);
        this.worldFront.setScale(U, U, 1);
        this.ropeG = makeNode('rope', this.worldFront).addComponent(Graphics);
        this.ropeG.lineCap = Graphics.LineCap.ROUND;
        this.hero = makeNode('hero', this.worldFront);
        this.heroG = this.hero.addComponent(Graphics);
        this.heroOp = this.hero.addComponent(UIOpacity);
        this.weatherG = makeNode('weather', root, W, H).addComponent(Graphics);
        this.screenFx = makeNode('fx', root, W, H);
        // touch: whole screen
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => this.press());
        touch.on(Node.EventType.TOUCH_END, () => this.release());
        touch.on(Node.EventType.TOUCH_CANCEL, () => this.release());
        this.buildHud();
    }

    /** HUD: score + "MÁI NHÀ" at the top centre (Core's pause button owns the top-left corner), wind sign, hint line at the bottom. */
    private buildHud(): void {
        const { W, H, U } = this;
        const ins = this.ctx.safeInsets;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity);
        const top = H / 2 - ins.top;
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(60 * U), PAPER, 0, 'display'), 3 * U, 4 * U);
        this.scoreLabel.node.setPosition(0, top - 46 * U);
        this.roofsLabel = outlined(makeText(this.hud, this.ctx.t('roofs'), Math.round(15 * U), PAPER, 0, 'bold'), 2 * U, 0);
        this.roofsLabel.node.setPosition(0, top - 92 * U);
        // wind sign: little card with an arrow
        this.windNode = makeNode('wind', this.hud, 120 * U, 36 * U);
        this.windNode.setPosition(0, top - 128 * U);
        this.windOp = this.windNode.addComponent(UIOpacity); this.windOp.opacity = 0;
        this.windG = this.windNode.addComponent(Graphics);
        this.windLabel = makeText(this.windNode, this.ctx.t('wind'), Math.round(15 * U), INK, 0, 'bold');
        // hint pill
        const hw = W - 48 * U, hh = 62 * U;
        this.hintNode = makeNode('hint', this.hud, hw, hh);
        this.hintNode.setPosition(0, -H / 2 + ins.bottom + 22 * U + hh / 2);
        this.hintOp = this.hintNode.addComponent(UIOpacity); this.hintOp.opacity = 0;
        const hg = this.hintNode.addComponent(Graphics);
        this.panel(hg, 0, 0, hw, hh, 16 * U, PAPER, 3 * U, 4 * U);
        // finger icon
        hg.lineWidth = 2.5 * U; hg.strokeColor = col(INK);
        const fx = -hw / 2 + 30 * U;
        hg.roundRect(fx - 6 * U, -12 * U, 12 * U, 26 * U, 6 * U); hg.stroke();
        hg.circle(fx, 20 * U, 4 * U); hg.stroke();
        this.hintLabel = makeText(this.hintNode, this.ctx.t('hint'), Math.round(15 * U), INK, hw - 80 * U, 'bold');
        this.hintLabel.horizontalAlign = HorizontalTextAlignment.LEFT;
        this.hintLabel.node.setPosition(22 * U, 0);
    }

    // ---------------------------------------------------------------- round setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.screenFx.destroyAllChildren();
        for (const r of this.roofs) r.node?.destroy();
        for (const p of this.poles) p.node?.destroy();
        this.roofs = []; this.poles = [];
        this.charId = this.cfg.char ?? this.savedChar();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.bg = this.cfg.bg > 0 ? BGS[Math.round(this.cfg.bg) - 1] : pick(BGS);
        this.landed = Math.round(this.cfg.start);
        this.score = 0; this.perfects = 0; this.holds = 0; this.playT = 0;
        this.cur = 0;
        this.held = false;
        this.body = null; this.acc = 0;
        this.sceneBusy = false;
        this.flashIn = rnd(5, 10);
        this.ctx.root.setPosition(0, 0);
        // first roof: wide, mid height; then the first hop
        const top0 = clamp(300, 220, this.maxPoleTop() - 120);
        this.roofs.push({ xL: -170, xR: 40, top: top0, seed: Math.floor(Math.random() * 1e9), node: null });
        const r0 = this.roofs[0];
        this.hx = this.standX(r0); this.hy = r0.top + T.feet;
        this.genNext();
        this.drawBackdrop();
        this.drawRoof(r0);
        this.camX = this.camTarget();
        this.toReady();
        this.updateHud();
        this.placeWorld();
        this.drawRope();
        this.drawHeroNow();
    }

    private toStart(): void {
        this.newRound();
        this.phase = 'start';
        this.showStart();
    }
    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.hudOp.opacity = 255;
        this.heroOp.opacity = 255;
        this.phase = 'ready';
        this.pose = 'stand';
        this.held = false;
        this.ctx.roundStarted();
        this.updateHud();
    }
    private toReady(): void {
        this.phase = 'ready';
        this.pose = 'stand';
        this.driftWait = T.driftGrace;
        this.drifting = false;
        this.L = T.lMin;
        if (this.held) this.startHold();
    }

    /** Where the player waits on roof a before the hop: at the roof edge. */
    private standX(a: Roof): number { return a.xR - T.standBack; }
    /**
     * Generates pole[cur] and roof[cur+1] after roof[cur] (fair: a range of rope lengths must land).
     * Drifting tiers: the hold needed to reach the landing range must fit in the time before the street carries the player
     * to the left side of the screen (camera centred on the gap when he starts waiting).
     */
    private genNext(): void {
        const a = this.roofs[this.roofs.length - 1];
        const tier = tierOf(this.landed);
        const poleMax = this.maxPoleTop();
        const topMax = Math.min(440, poleMax - 110), topMin = 190;
        let wind = 0;
        if (!Number.isNaN(this.cfg.wind)) wind = this.cfg.wind;
        else if (Math.random() < tier.windChance) wind = (Math.random() < 0.5 ? -1 : 1) * rnd(tier.wind[0], tier.wind[1]);
        let best: { r: Roof; p: Pole; w: number } | null = null;
        for (let tries = 0; tries < 30; tries++) {
            const gap = rnd(tier.gap[0], tier.gap[1]);
            const w = rnd(tier.width[0], tier.width[1]);
            const top = clamp(a.top + rnd(-tier.dh, tier.dh), topMin, topMax);
            const r: Roof = { xL: a.xR + gap, xR: a.xR + gap + w, top, seed: Math.floor(Math.random() * 1e9), node: null };
            const px = a.xR + gap * rnd(0.32, 0.7);
            if (px - (a.xR + T.stepOff) < 50) continue;
            const ptop = Math.min(poleMax, Math.max(a.top, top) + rnd(100, 190));
            const p: Pole = { x: px, top: ptop, wind, node: null };
            const lw = landWindow(a, r, p), win = lw.width;
            if (tier.drift > 0) {
                const grow = Number.isNaN(this.cfg.grow) ? tier.grow : this.cfg.grow;
                const need = (lw.from + Math.min(win * 0.3, 10) - T.lMin) / grow;
                const room = 195 - T.edgeMargin - T.standBack - gap / 2;   // design units from the player to the push line
                const avail = T.driftGrace + Math.max(0, room) / tier.drift;
                if (need > avail * 0.9) continue;
            }
            if (win >= tier.win && win <= tier.win * WIN_MAX_RATIO) { best = { r, p, w: win }; break; }
            if (win >= 18 && (!best || Math.abs(win - tier.win) < Math.abs(best.w - tier.win))) best = { r, p, w: win };
        }
        if (!best) {
            // fallback: an easy hop (same height, short gap, high pole)
            const r: Roof = { xL: a.xR + 120, xR: a.xR + 240, top: a.top, seed: Math.floor(Math.random() * 1e9), node: null };
            best = { r, p: { x: a.xR + 60, top: Math.min(poleMax, a.top + 170), wind: 0, node: null }, w: 0 };
        }
        this.poles.push(best.p);
        this.roofs.push(best.r);
        this.drawPole(this.poles.length - 1);
        this.drawRoof(best.r);
    }

    // ---------------------------------------------------------------- input

    private onKeyDown(e: EventKeyboard): void {
        if (e.keyCode === KeyCode.SPACE || e.keyCode === KeyCode.ARROW_DOWN) this.press();
    }
    private onKeyUp(e: EventKeyboard): void {
        if (e.keyCode === KeyCode.SPACE || e.keyCode === KeyCode.ARROW_DOWN) this.release();
    }
    private press(): void {
        if (this.paused) return;
        this.held = true;
        if (this.phase === 'ready') this.startHold();
    }
    private release(): void {
        this.held = false;
        if (this.paused || this.phase !== 'hold') return;
        this.letGo();
    }
    private startHold(): void {
        this.phase = 'hold';
        this.L = T.lMin;
        this.reelT = 0;
        this.holds++;
        this.play('hook');
    }

    /**
     * Drifting tiers: once the player stands at the edge (after a short grace) the whole street slides left carrying him:
     * the camera moves right at the drift speed. Returns true when he reaches the push line at the left side of the screen.
     */
    private drift(dt: number): boolean {
        const v = tierOf(this.landed).drift;
        if (v <= 0) return false;
        if (this.driftWait > 0) { this.driftWait -= dt; return false; }
        this.drifting = true;
        this.camX += v * dt;
        return this.hx - this.camX <= -this.W / 2 / this.U + T.edgeMargin;
    }
    /** Let go of the hold: the rope catches the player past the edge, or is too short. */
    private letGo(): void {
        this.drifting = false;
        const a = this.roofs[this.cur], p = this.poles[this.cur];
        const b = startBody(a, p, this.L);
        this.play('swing');
        this.whistled = false;
        if (!b) {
            // too short: hop off the edge and fall
            this.phase = 'short';
            this.failKind = 'short';
            this.pose = 'fall';
            this.hvx = T.shortJump[0]; this.hvy = T.shortJump[1];
            return;
        }
        this.body = b;
        this.acc = 0;
        this.phase = 'grab';
        this.grabT = 0;
        this.grabFrom = { x: this.hx, y: this.hy };
        this.pose = 'hang';
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        this.stepWeather(dt);
        if (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'result') { this.drawHeroNow(); return; }
        this.playT += dt;
        const a = this.roofs[this.cur], p = this.poles[this.cur], r = this.roofs[this.cur + 1];
        switch (this.phase) {
            case 'run': {
                const tx = this.standX(a);
                this.hx = Math.min(tx, this.hx + T.runSpeed * dt);
                this.hy = a.top + T.feet;
                this.runPh += dt * 16;
                this.pose = 'run';
                if (this.hx >= tx) this.toReady();
                break;
            }
            case 'ready': {
                if (this.drift(dt)) {
                    // carried to the left side of the screen before he held: pushed off the roof into the gap
                    this.drifting = false;
                    this.popFail('fell');
                    this.play('fall', 0.7);
                    this.hvx = 70; this.hvy = 120;
                    this.die('fall');
                }
                break;
            }
            case 'hold': {
                if (this.drift(dt)) { this.letGo(); break; }   // reached the push line while holding: let go automatically
                const grow = Number.isNaN(this.cfg.grow) ? tierOf(this.landed).grow : this.cfg.grow;
                this.L = Math.min(p.top - 10, this.L + grow * dt);
                this.reelT -= dt;
                if (this.reelT <= 0) { this.play('reel', 0.6); this.reelT = 0.09; }
                break;
            }
            case 'grab': {
                // short move onto the rope (visual only, the swing starts at the catch point)
                this.grabT += dt;
                const t = Math.min(1, this.grabT / 0.14);
                const b = this.body!;
                this.hx = this.grabFrom.x + (b.x - this.grabFrom.x) * t;
                this.hy = this.grabFrom.y + (b.y - this.grabFrom.y) * t + Math.sin(t * Math.PI) * 10;
                if (t >= 1) this.phase = 'swing';
                break;
            }
            case 'swing': {
                const b = this.body!;
                this.acc += dt;
                let o: Outcome | null = null;
                while (this.acc >= T.simDt && !o) { this.acc -= T.simDt; o = stepBody(b, a, r, p, T.simDt); }
                this.hx = b.x; this.hy = b.y;
                this.pose = b.att ? 'hang' : 'fall';
                if (!b.att && !this.whistled && b.vy < 0 && b.y - T.feet < r.top - 30 && b.x + T.halfW < r.xL) { this.whistled = true; this.play('fall', 0.7); }
                if (o) this.onOutcome(o);
                break;
            }
            case 'short': {
                this.hvy -= T.gravity * dt;
                this.hx += this.hvx * dt; this.hy += this.hvy * dt;
                if (!this.whistled && this.hvy < 0) { this.whistled = true; this.play('fall', 0.7); this.popFail('shortRope'); }
                if (this.hx + T.halfW > r.xL && this.hy - T.feet < r.top) { this.hx = r.xL - T.halfW; this.hvx = 0; }
                if (this.hy - T.feet <= 0) { this.hy = T.feet; this.die('short'); }
                break;
            }
            case 'dead': {
                this.deadT -= dt;
                if (!this.onStreet) {
                    this.hvy -= T.gravity * dt;
                    this.hx += this.hvx * dt; this.hy += this.hvy * dt;
                    if (this.hy - T.feet <= 0) { this.hy = T.feet; this.onStreet = true; this.play('thud'); this.hvx = 0; }
                }
                if (this.deadT <= 0 && this.onStreet) this.afterDeath();
                break;
            }
        }
        this.runPh += dt * 6;
        this.updateCamera(dt);
        this.placeWorld();
        this.drawRope();
        this.drawHeroNow();
        this.updateHud();
    }

    private onOutcome(o: Outcome): void {
        const r = this.roofs[this.cur + 1];
        if (o === 'land' || o === 'perfect') {
            this.body = null;
            this.cur++;
            this.landed++;
            const pts = o === 'perfect' ? 2 : 1;
            this.score += pts;
            if (o === 'perfect') this.perfects++;
            this.play(o === 'perfect' ? 'perfect' : 'land');
            this.popScore(o === 'perfect', pts);
            this.hy = r.top + T.feet;
            this.drifting = false;
            this.genNext();
            if (this.landed === TIERS[1].from && TIERS[1].drift > 0) this.popText(this.ctx.t('driftStart'), 0, this.H / 2 - this.ctx.safeInsets.top - 250 * this.U, 26, PAPER, 'display');
            this.dropOld();
            this.phase = 'run';
            if (this.landed % T.sceneEvery === 0) this.changeScene();
            return;
        }
        if (o === 'back') {
            this.body = null;
            this.phase = 'run';
            return;
        }
        if (o === 'wall') {
            this.play('crash');
            this.shake();
            this.popFail('wall');
            this.hvx = -90; this.hvy = 60;
            this.die('wall');
            return;
        }
        this.hvx = this.body ? this.body.vx * 0.2 : 0; this.hvy = 0;
        this.popFail('fell');
        this.die('fall');
    }

    private die(kind: Outcome): void {
        this.failKind = kind;
        this.body = null;
        this.phase = 'dead';
        this.pose = 'fall';
        this.deadT = T.deadTime;
        this.onStreet = this.hy - T.feet <= 0.5;
        if (this.onStreet) this.play('thud');
    }
    private afterDeath(): void {
        if (this.ctx.info.devMode || this.cfg.god) {
            const a = this.roofs[this.cur];
            this.hx = this.standX(a); this.hy = a.top + T.feet;
            this.popText(this.ctx.t('devBack'), 0, 0, 18, PAPER, 'bold');
            this.toReady();
            return;
        }
        this.endRound();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playT * 1000),
            actions: this.holds,
            extra: { roofs: this.landed - Math.round(this.cfg.start), perfects: this.perfects },
        });
        this.showResult(outcome);
    }

    private dropOld(): void {
        while (this.cur > 2) {
            const r = this.roofs.shift()!; r.node?.destroy();
            const p = this.poles.shift()!; p.node?.destroy();
            this.cur--;
        }
    }

    // ---------------------------------------------------------------- camera / drawing in the world

    private camTarget(): number {
        const a = this.roofs[this.cur], r = this.roofs[this.cur + 1];
        const mid = (a.xR + r.xL) / 2;
        if (this.phase === 'swing' || this.phase === 'grab') return Math.max(mid, Math.min(this.hx, (r.xL + r.xR) / 2));
        return mid;
    }
    private updateCamera(dt: number): void {
        if (this.phase === 'dead' || this.phase === 'short' || this.drifting) return;   // drifting: drift() moves the camera
        const t = this.camTarget();
        this.camX += (t - this.camX) * Math.min(1, dt * 3.5);
    }
    private placeWorld(): void {
        const sy = this.streetY(), U = this.U;
        this.worldBack.setPosition(-this.camX * U, sy);
        this.worldFront.setPosition(-this.camX * U, sy);
        const TW = 480;
        const off = ((this.camX * 0.3) % TW + TW) % TW;
        this.farNode.setPosition(-off * U, sy);
        if (this.bg.extra === 'canal') this.drawGround();
        if (this.bg.extra === 'fog') this.drawFog();
    }

    /** Sky, sun / moon, far skyline, street (static per background). */
    private drawBackdrop(): void {
        const { W, H, U } = this;
        const bg = this.bg, g = this.skyG;
        g.clear();
        const n = 28, sy = this.streetY();
        const lerpHex = (a: string, b: string, t: number) => {
            const ca = col(a), cb = col(b);
            const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
            return '#' + c(ca.r, cb.r) + c(ca.g, cb.g) + c(ca.b, cb.b);
        };
        for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            const c = t < 0.55 ? lerpHex(bg.sky[0], bg.sky[1], t / 0.55) : lerpHex(bg.sky[1], bg.sky[2], (t - 0.55) / 0.45);
            g.fillColor = col(c);
            const y0 = H / 2 - (H * i) / n;
            g.rect(-W / 2, y0 - H / n - 1, W, H / n + 2); g.fill();
        }
        const top = H / 2 - this.ctx.safeInsets.top;
        if (bg.stars) {
            const rr = seeded(5);
            g.fillColor = col('#FFFFFF');
            for (let i = 0; i < 40; i++) { g.circle(-W / 2 + rr() * W, sy + rr() * (top - sy), (0.8 + rr() * 1.4) * U); g.fill(); }
        }
        const cx = W * 0.24, cy = top - 210 * U;
        if (bg.sun === 'sun') { g.fillColor = col('#FBE3A8'); g.circle(cx, cy, 34 * U); g.fill(); }
        else if (bg.sun === 'pale') { g.fillColor = col('#FFF1E0'); g.circle(cx, cy - 20 * U, 26 * U); g.fill(); }
        else if (bg.sun === 'moon') {
            g.fillColor = col('#E8E4D0'); g.circle(-W * 0.26, cy, 22 * U); g.fill();
            g.fillColor = col(bg.sky[0]); g.circle(-W * 0.26 + 9 * U, cy + 6 * U, 19 * U); g.fill();
        } else if (bg.sun === 'clouds') {
            g.fillColor = col('#FFFFFF');
            for (const [x, y, s] of [[-0.25, 0, 1], [0.28, -60, 1.2], [-0.05, -150, 0.8]]) {
                g.ellipse(W * x, cy + y * U, 36 * U * s, 13 * U * s); g.fill();
                g.ellipse(W * x + 22 * U * s, cy + y * U + 8 * U * s, 22 * U * s, 11 * U * s); g.fill();
            }
        }
        // far skyline: 3 copies of a 480-wide tile, scrolled at 0.3x in placeWorld()
        const f = this.farG;
        f.clear();
        f.fillColor = col(bg.sil);
        const TW = 480;
        for (let k = -1; k <= 2; k++) this.skylineTile(f, k * TW - TW, bg.skyline);
        this.drawGround();
        this.fogG.clear();
        this.weatherG.clear();
        this.drops = [];
        if (bg.extra === 'snow' || bg.extra === 'rain') {
            const count = bg.extra === 'snow' ? 46 : 70;
            for (let i = 0; i < count; i++) this.drops.push({ x: rnd(-W / 2, W / 2), y: rnd(-H / 2, H / 2), v: rnd(0.7, 1.3) });
        }
    }

    /** One 480-wide silhouette tile (design units, y = 0 at the street). */
    private skylineTile(g: Graphics, x0: number, kind: Skyline): void {
        const rr = seeded(kind.length * 31 + 7);
        const base = 200;
        g.moveTo(x0, 0);
        let x = x0;
        const pts: number[] = [];
        while (x < x0 + 480) {
            const w = 30 + rr() * 50, h = base + rr() * 120;
            if (kind === 'gables') {
                pts.push(x, h, x + w * 0.2, h, x + w * 0.2, h + 14, x + w * 0.4, h + 14, x + w * 0.4, h + 28, x + w * 0.6, h + 28, x + w * 0.6, h + 14, x + w * 0.8, h + 14, x + w * 0.8, h, x + w, h);
            } else if (kind === 'chimneys') {
                pts.push(x, h, x + 6, h, x + 6, h + 26, x + 14, h + 26, x + 14, h, x + w - 14, h, x + w - 14, h + 18, x + w - 8, h + 18, x + w - 8, h, x + w, h);
            } else if (kind === 'flat') {
                pts.push(x, h - 30, x + w, h - 30);
            } else {
                pts.push(x, h, x + w * 0.5, h + 22, x + w, h);
            }
            x += w;
        }
        // landmark in the middle of the tile
        const m = x0 + 240;
        const land: number[] = [];
        if (kind === 'chimneys') land.push(m - 14, 330, m - 14, 420, m, 450, m + 14, 420, m + 14, 330);
        else if (kind === 'dome') { for (let a = 180; a >= 0; a -= 15) land.push(m + Math.cos(a * DEG) * 40, 320 + Math.sin(a * DEG) * 46); }
        else if (kind === 'spires') land.push(m - 40, 330, m - 30, 450, m - 20, 330, m + 20, 330, m + 30, 460, m + 40, 330);
        else if (kind === 'roofs') land.push(m - 12, 330, m, 420, m + 12, 330);
        g.lineTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
        g.lineTo(x, 0); g.close(); g.fill();
        if (land.length) {
            g.moveTo(land[0], 0);
            for (let i = 0; i < land.length; i += 2) g.lineTo(land[i], land[i + 1]);
            g.lineTo(land[land.length - 2], 0); g.close(); g.fill();
        }
    }

    private drawGround(): void {
        const { W, H, U } = this;
        const g = this.groundG, bg = this.bg, sy = this.streetY();
        g.clear();
        g.fillColor = col(bg.street);
        g.rect(-W / 2, -H / 2, W, sy + H / 2); g.fill();
        g.fillColor = col(shade(bg.street.slice(0, 7), 0.8));
        g.rect(-W / 2, sy - 6 * U, W, 6 * U); g.fill();
        if (bg.extra === 'canal') {
            g.strokeColor = col('#BFE3F5'); g.lineWidth = 2 * U;
            const off = ((this.camX % 90) + 90) % 90;
            for (let row = 0; row < 3; row++) {
                for (let x = -W / 2 - 90 * U; x < W / 2 + 90 * U; x += 90 * U) {
                    const xx = x - off * U + row * 30 * U, yy = sy - (16 + row * 18) * U;
                    g.moveTo(xx, yy); g.lineTo(xx + 26 * U, yy); g.stroke();
                }
            }
        }
    }
    private drawFog(): void {
        const { W, U } = this;
        const g = this.fogG, sy = this.streetY();
        g.clear();
        const off = Math.sin(this.playT * 0.4) * 30 * U;
        g.fillColor = col('#C9D3E038');
        g.rect(-W / 2 - 40 * U + off, sy + 150 * U, W + 80 * U, 40 * U); g.fill();
        g.fillColor = col('#C9D3E02E');
        g.rect(-W / 2 - 40 * U - off, sy + 40 * U, W + 80 * U, 56 * U); g.fill();
    }

    /** A zigzag lightning bolt somewhere in the upper sky (behind the town). */
    private drawBolt(): void {
        const { W, H, U } = this;
        const g = this.boltG;
        g.clear();
        const top = H / 2 - this.ctx.safeInsets.top;
        let x = rnd(-W * 0.4, W * 0.4), y = top - rnd(10, 60) * U;
        const pts: number[] = [x, y];
        const bottom = this.streetY() + 260 * U;
        while (y > bottom) { x += rnd(-22, 22) * U; y -= rnd(26, 46) * U; pts.push(x, y); }
        for (const [w, c] of [[7, '#FFF1A855'], [3, '#FFF6CC']] as [number, string][]) {
            g.lineWidth = w * U; g.strokeColor = col(c);
            g.lineJoin = Graphics.LineJoin.ROUND;
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.stroke();
        }
    }

    /** Snow / rain particles and the storm flash (screen space). */
    private stepWeather(dt: number): void {
        const bg = this.bg;
        if (bg.extra === 'fog' && this.phase !== 'loading') this.drawFog();
        if (bg.id === 6) {
            this.flashIn -= dt;
            if (this.flashIn <= 0) {
                this.flashIn = rnd(7, 14);
                this.drawBolt();
                tween(this.flashOp).to(0.06, { opacity: 70 }).to(0.12, { opacity: 15 }).to(0.06, { opacity: 50 }).to(0.4, { opacity: 0 }).start();
                tween(this.boltOp).to(0.04, { opacity: 255 }).delay(0.12).to(0.06, { opacity: 60 }).to(0.04, { opacity: 220 }).to(0.3, { opacity: 0 }).start();
            }
        }
        if (!this.drops.length) return;
        const { W, H, U } = this;
        const g = this.weatherG;
        g.clear();
        if (bg.extra === 'snow') {
            g.fillColor = col('#FFFFFFD0');
            for (const d of this.drops) {
                d.y -= 40 * U * d.v * dt; d.x += Math.sin((d.y / U) * 0.03) * 10 * U * dt;
                if (d.y < -H / 2) { d.y = H / 2; d.x = rnd(-W / 2, W / 2); }
                g.circle(d.x, d.y, 2 * U * d.v); g.fill();
            }
        } else {
            g.strokeColor = col('#B9D3E8A0'); g.lineWidth = 1.5 * U;
            for (const d of this.drops) {
                d.y -= 620 * U * d.v * dt; d.x -= 140 * U * d.v * dt;
                if (d.y < -H / 2) { d.y = H / 2 + rnd(0, 40) * U; d.x = rnd(-W / 2, W / 2 + 120 * U); }
                g.moveTo(d.x, d.y); g.lineTo(d.x + 6 * U, d.y + 22 * U); g.stroke();
            }
        }
    }

    /**
     * One house: wall, roof cap (the walk line is its top, always flat), windows, chimneys, the "Chuẩn!" zone.
     * 6 house kinds picked from the roof's seed (user 2026-11-28: more varied street). Only the drawing differs.
     *   basic   = slanted tile cap, 1 chimney
     *   gable   = narrow tall house look: stepped gable behind the roof line, tall windows with a mullion, no chimney
     *   mansard = curved cap with dormer windows, small top-floor windows, 1 chimney
     *   balcony = iron balconies under the windows, 1 chimney
     *   twin    = 2 chimneys, round windows on the top floor
     *   shop    = shop front with a striped awning and a door on the ground floor, 1 chimney
     */
    private drawRoof(r: Roof): void {
        if (!r.node) r.node = makeNode('roof', this.worldBack);
        const g = r.node.getComponent(Graphics) ?? r.node.addComponent(Graphics);
        g.clear();
        g.lineJoin = Graphics.LineJoin.ROUND;
        const bg = this.bg, rr = seeded(r.seed), ink = bg.ink;
        const kind = HOUSE_KINDS[Math.floor(rr() * HOUSE_KINDS.length)];
        const roofC = bg.roofs[Math.floor(rr() * bg.roofs.length)];
        const wallC = bg.walls[Math.floor(rr() * bg.walls.length)];
        const capH = kind === 'mansard' ? 34 : 30, wTop = r.top - capH, w = r.xR - r.xL;
        const box = (x: number, y: number, bw: number, bh: number, fill: string, lw = 3) => {
            g.fillColor = col(fill); g.rect(x, y, bw, bh); g.fill();
            if (lw > 0) { g.lineWidth = lw; g.strokeColor = col(ink); g.rect(x, y, bw, bh); g.stroke(); }
        };
        const win = () => (rr() < 0.45 ? bg.winLit : bg.winDark);
        // ---- behind the roof line: stepped gable, chimneys
        if (kind === 'gable') {
            const gx0 = r.xL + w * 0.18, gx1 = r.xR - w * 0.18, gw = gx1 - gx0, st = gw / 6;
            const pts = [gx0, r.top - 4, gx0, r.top + 14, gx0 + st, r.top + 14, gx0 + st, r.top + 28, gx0 + st * 2, r.top + 28, gx0 + st * 2, r.top + 42,
                gx1 - st * 2, r.top + 42, gx1 - st * 2, r.top + 28, gx1 - st, r.top + 28, gx1 - st, r.top + 14, gx1, r.top + 14, gx1, r.top - 4];
            const path = () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.close(); };
            g.fillColor = col(shade(wallC, 0.86)); path(); g.fill();
            g.lineWidth = 3; g.strokeColor = col(ink); path(); g.stroke();
            g.fillColor = col(win()); g.circle((gx0 + gx1) / 2, r.top + 20, 7); g.fill();
            g.lineWidth = 2.5; g.circle((gx0 + gx1) / 2, r.top + 20, 7); g.stroke();
        } else {
            const n = kind === 'twin' ? 2 : 1;
            for (let i = 0; i < n; i++) {
                const chx = n === 2 ? (i === 0 ? r.xL + 14 + rr() * 10 : r.xR - 34 - rr() * 10) : r.xL + 18 + rr() * Math.max(10, w - 70);
                const chh = 30 + rr() * 14;
                box(chx, r.top - 6, 20, chh + 6, '#A14A35');
                box(chx - 4, r.top + chh - 2, 28, 8, '#7D3726');
            }
        }
        // ---- wall
        box(r.xL, -40, w, wTop + 40, wallC);
        // ---- shop front on the ground floor
        const groundTop = kind === 'shop' ? 74 : 30;
        if (kind === 'shop') {
            const sw = Math.min(w - 24, 120), sx = r.xL + 10;
            box(sx, 6, sw - 34, 44, bg.winLit);
            g.lineWidth = 2; g.strokeColor = col(ink); g.moveTo(sx + (sw - 34) / 2, 6); g.lineTo(sx + (sw - 34) / 2, 50); g.stroke();
            box(sx + sw - 26, 0, 24, 52, shade(wallC, 0.55));
            g.fillColor = col(BRASS); g.circle(sx + sw - 8, 26, 2.5); g.fill();
            // striped awning
            const ax0 = sx - 4, ax1 = sx + sw - 30, ay0 = 54, ay1 = 70, stripes = Math.max(3, Math.round((ax1 - ax0) / 14));
            for (let i = 0; i < stripes; i++) {
                const x0 = ax0 + (ax1 - ax0) * i / stripes, x1 = ax0 + (ax1 - ax0) * (i + 1) / stripes;
                g.fillColor = col(i % 2 ? '#FFF4DC' : '#C8553D');
                g.moveTo(x0, ay1); g.lineTo(x1, ay1); g.lineTo(x1 + 3, ay0); g.lineTo(x0 + 3, ay0); g.close(); g.fill();
            }
            g.lineWidth = 2.5; g.strokeColor = col(ink);
            g.moveTo(ax0, ay1); g.lineTo(ax1, ay1); g.lineTo(ax1 + 3, ay0); g.lineTo(ax0 + 3, ay0); g.close(); g.stroke();
        }
        // ---- windows, floor by floor (top floor first)
        const cols = Math.max(1, Math.floor((w - 20) / 52));
        let floor = 0;
        for (let y = wTop - 70; y > groundTop; y -= 74, floor++) {
            const top = floor === 0;
            const ww = kind === 'gable' ? 18 : kind === 'mansard' && top ? 20 : 26;
            const wh = kind === 'gable' ? 42 : kind === 'mansard' && top ? 26 : 34;
            const gapX = (w - cols * ww) / (cols + 1);
            for (let c = 0; c < cols; c++) {
                const x = r.xL + gapX + c * (ww + gapX);
                if (kind === 'twin' && top) {
                    const cx = x + ww / 2, cy = y + wh / 2;
                    g.fillColor = col(win()); g.circle(cx, cy, 13); g.fill();
                    g.lineWidth = 3; g.strokeColor = col(ink); g.circle(cx, cy, 13); g.stroke();
                    continue;
                }
                box(x, y, ww, wh, win());
                if (kind === 'gable' || bg.id === 3) { g.lineWidth = 2; g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); }
                if (kind === 'balcony') {
                    const bx0 = x - 6, bx1 = x + ww + 6, by = y - 4;
                    g.lineWidth = 2.5; g.strokeColor = col(ink);
                    g.moveTo(bx0, by); g.lineTo(bx1, by); g.stroke();
                    g.moveTo(bx0, by + 14); g.lineTo(bx1, by + 14); g.stroke();
                    for (let bx = bx0; bx <= bx1 + 0.1; bx += (bx1 - bx0) / 5) { g.moveTo(bx, by); g.lineTo(bx, by + 14); g.stroke(); }
                }
            }
        }
        // ---- roof cap (walk line = top)
        const capPath = () => {
            if (kind === 'mansard') {
                g.moveTo(r.xL - 6, wTop); g.lineTo(r.xR + 6, wTop);
                g.quadraticCurveTo(r.xR + 4, r.top - 6, r.xR, r.top);
                g.lineTo(r.xL, r.top);
                g.quadraticCurveTo(r.xL - 4, r.top - 6, r.xL - 6, wTop);
                g.close();
            } else {
                g.moveTo(r.xL - 5, wTop); g.lineTo(r.xR + 5, wTop); g.lineTo(r.xR, r.top); g.lineTo(r.xL, r.top); g.close();
            }
        };
        g.fillColor = col(roofC); capPath(); g.fill();
        g.lineWidth = 3; g.strokeColor = col(ink); capPath(); g.stroke();
        if (kind === 'mansard') {
            // dormer windows on the cap
            const nd = Math.max(1, Math.floor(w / 60));
            for (let i = 0; i < nd; i++) {
                const dx = r.xL + w * (i + 0.5) / nd - 8;
                g.fillColor = col(win()); g.rect(dx, wTop + 6, 16, 16); g.fill();
                g.lineWidth = 2.5; g.strokeColor = col(ink); g.rect(dx, wTop + 6, 16, 16); g.stroke();
                g.fillColor = col(shade(roofC, 0.8));
                g.moveTo(dx - 3, wTop + 22); g.lineTo(dx + 8, wTop + 29); g.lineTo(dx + 19, wTop + 22); g.close(); g.fill();
                g.moveTo(dx - 3, wTop + 22); g.lineTo(dx + 8, wTop + 29); g.lineTo(dx + 19, wTop + 22); g.close(); g.stroke();
            }
        } else {
            g.lineWidth = 2; g.strokeColor = col(shade(roofC, 0.78));
            g.moveTo(r.xL + 2, wTop + 10); g.lineTo(r.xR - 2, wTop + 10); g.stroke();
            g.moveTo(r.xL + 1, wTop + 20); g.lineTo(r.xR - 1, wTop + 20); g.stroke();
        }
        if (bg.snowCap) {
            g.fillColor = col('#FFFFFF');
            g.roundRect(r.xL - 2, r.top - 3, w + 4, 8, 4); g.fill();
        }
        // "Chuẩn!" zone: a light stripe on the middle of the roof top
        const zw = w * T.perfectZone * 2, mid = (r.xL + r.xR) / 2;
        g.fillColor = col('#FFF4DC66');
        g.roundRect(mid - zw / 2, r.top - 4, zw, 4, 2); g.fill();
    }

    /** Power pole between roof i and roof i+1, its wire to the previous pole, string lights (snow town), wind flag. */
    private drawPole(i: number): void {
        const p = this.poles[i];
        if (!p.node) p.node = makeNode('pole', this.worldBack);
        const g = p.node.getComponent(Graphics) ?? p.node.addComponent(Graphics);
        g.clear();
        g.lineCap = Graphics.LineCap.ROUND;
        const bg = this.bg;
        // wire from the previous pole (or from the left)
        const prev = i > 0 ? this.poles[i - 1] : { x: p.x - 300, top: p.top };
        const ax = prev.x + 26, ay = prev.top - 14, bx = p.x - 26, by = p.top - 14;
        const sag = 34;
        g.lineWidth = 2; g.strokeColor = col(bg.pole);
        g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - sag, bx, by); g.stroke();
        if (bg.lights) {
            const colors = ['#FFD36B', '#FF7A6B', '#7BE0A0'];
            for (let k = 1; k < 8; k++) {
                const t = k / 8, x = (1 - t) * (1 - t) * ax + 2 * t * (1 - t) * (ax + bx) / 2 + t * t * bx;
                const y = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * (Math.min(ay, by) - sag) + t * t * by;
                g.fillColor = col(colors[k % 3]); g.circle(x, y - 3, 3); g.fill();
            }
        }
        // pole + cross-arm + brass insulators + hook ring on top
        g.fillColor = col(bg.pole);
        g.rect(p.x - 4.5, -40, 9, p.top + 40); g.fill();
        g.roundRect(p.x - 28, p.top - 18, 56, 7, 2); g.fill();
        g.fillColor = col(BRASS);
        g.circle(p.x - 22, p.top - 10, 4); g.fill(); g.circle(p.x + 22, p.top - 10, 4); g.fill();
        g.circle(p.x, p.top, 6); g.fill();
        g.lineWidth = 2.5; g.strokeColor = col(INK); g.circle(p.x, p.top, 6); g.stroke();
        if (p.wind !== 0) {
            const s = Math.sign(p.wind);
            g.lineWidth = 2; g.strokeColor = col(INK);
            g.moveTo(p.x, p.top + 4); g.lineTo(p.x, p.top + 34); g.stroke();
            g.fillColor = col('#E3262B');
            g.moveTo(p.x, p.top + 34); g.lineTo(p.x + s * 26, p.top + 28); g.lineTo(p.x, p.top + 20); g.close(); g.fill();
            g.moveTo(p.x, p.top + 34); g.lineTo(p.x + s * 26, p.top + 28); g.lineTo(p.x, p.top + 20); g.close(); g.stroke();
        }
    }

    /** Rope: while holding it hangs from the pole top (length L); while swinging it goes from the pole top to the hand. */
    private drawRope(): void {
        const g = this.ropeG;
        g.clear();
        if (this.phase === 'loading' || this.phase === 'start' || this.phase === 'tutorial') return;
        const p = this.poles[this.cur];
        if (!p) return;
        if (this.phase === 'hold') {
            // thin throw line from the hand to the hook
            const hand = this.handPos();
            g.lineWidth = 1.5; g.strokeColor = col('#E9DCC0A0');
            g.moveTo(hand.x, hand.y); g.lineTo(p.x, p.top); g.stroke();
            // the rope hanging from the pole top
            const end = p.top - this.L + T.hand;
            g.lineWidth = 3.5; g.strokeColor = col(INK);
            g.moveTo(p.x, p.top); g.lineTo(p.x, end); g.stroke();
            g.lineWidth = 2; g.strokeColor = col(ROPE);
            g.moveTo(p.x, p.top); g.lineTo(p.x, end); g.stroke();
            g.lineWidth = 3; g.strokeColor = col(BRASS); g.circle(p.x, end - 4, 4); g.stroke();
            return;
        }
        if (this.phase === 'grab' || this.phase === 'swing') {
            const b = this.body;
            if (this.phase === 'swing' && b && !b.att) return;
            const hand = this.handPos();
            g.lineWidth = 3.5; g.strokeColor = col(INK);
            g.moveTo(p.x, p.top); g.lineTo(hand.x, hand.y); g.stroke();
            g.lineWidth = 2; g.strokeColor = col(ROPE);
            g.moveTo(p.x, p.top); g.lineTo(hand.x, hand.y); g.stroke();
        }
    }
    /** Hand of the player (world): hanging = towards the pole top; standing = the raised hand of the drawing. */
    private handPos(): { x: number; y: number } {
        const p = this.poles[this.cur];
        if (this.pose === 'hang' && p) {
            const dx = p.x - this.hx, dy = p.top - this.hy, d = Math.max(1, Math.hypot(dx, dy));
            return { x: this.hx + dx / d * T.hand, y: this.hy + dy / d * T.hand };
        }
        return { x: this.hx + (146 - 100) * HK, y: this.hy + (140 - 96) * HK };
    }
    private drawHeroNow(): void {
        this.hero.setPosition(this.hx, this.hy);
        const p = this.poles[this.cur];
        if (this.pose === 'hang' && p) {
            const dx = p.x - this.hx, dy = p.top - this.hy;
            this.hero.angle = Math.atan2(-dx, dy) / DEG;
        } else if (this.pose === 'fall') {
            this.hero.angle = this.phase === 'dead' && this.onStreet ? (this.failKind === 'wall' ? 80 : -80) : Math.sin(this.runPh) * 12;
        } else this.hero.angle = 0;
        drawHero(this.heroG, this.charId, this.pose, this.runPh, HK);
    }

    /** New background every T.sceneEvery roofs: chimney smoke covers the screen, then clears on the new town. */
    private changeScene(): void {
        if (this.sceneBusy || this.cfg.bg > 0) return;
        this.sceneBusy = true;
        const { W, H, U } = this;
        const others = BGS.filter((b) => b !== this.bg);
        const next = pick(others);
        this.play('scene');
        const smoke = makeNode('smoke', this.screenFx, W, H);
        const g = smoke.addComponent(Graphics);
        for (let i = 0; i < 34; i++) {
            g.fillColor = col(i % 2 ? '#B7A6B4' : '#9A8C99');
            g.circle(rnd(-W / 2, W / 2), rnd(-H / 2, H / 2), rnd(70, 130) * U); g.fill();
        }
        const op = smoke.addComponent(UIOpacity); op.opacity = 0;
        tween(op).to(0.35, { opacity: 255 }).call(() => {
            this.bg = next;
            this.drawBackdrop();
            this.roofs.forEach((r) => this.drawRoof(r));
            this.poles.forEach((_, i) => this.drawPole(i));
            this.placeWorld();
        }).delay(0.15).to(0.5, { opacity: 0 }).call(() => { smoke.destroy(); this.sceneBusy = false; }).start();
    }

    // ---------------------------------------------------------------- HUD / pop-ups

    private updateHud(): void {
        const s = String(this.score);
        if (this.scoreLabel.string !== s) this.scoreLabel.string = s;
        const p = this.poles[this.cur];
        const playing = this.phase !== 'start' && this.phase !== 'tutorial' && this.phase !== 'result';
        const wind = playing && p ? p.wind : 0;
        const ws = Math.sign(wind);
        if (ws !== this.windShown) {
            this.windShown = ws;
            this.windOp.opacity = ws !== 0 ? 255 : 0;
            if (ws !== 0) this.drawWindSign(ws);
        }
        const hint = playing && this.landed - Math.round(this.cfg.start) < T.hintRoofs && (this.phase === 'ready' || this.phase === 'hold' || this.phase === 'run');
        const ho = hint ? 255 : 0;
        if (this.hintOp.opacity !== ho) this.hintOp.opacity = ho;
    }
    private drawWindSign(s: number): void {
        const U = this.U, g = this.windG;
        g.clear();
        this.panel(g, 0, 0, 108 * U, 30 * U, 15 * U, PAPER, 2.5 * U, 3 * U);
        g.lineWidth = 3 * U; g.strokeColor = col(INK);
        const ax = s * 30 * U;
        g.moveTo(ax - s * 16 * U, 0); g.lineTo(ax + s * 8 * U, 0); g.stroke();
        g.moveTo(ax, 7 * U); g.lineTo(ax + s * 9 * U, 0); g.lineTo(ax, -7 * U); g.stroke();
        this.windLabel.node.setPosition(-s * 18 * U, 0);
    }
    private popScore(perfect: boolean, pts: number): void {
        const U = this.U;
        const x = (this.hx - this.camX) * U, y = this.streetY() + (this.hy + 46) * U;
        if (perfect) this.popText(`${this.ctx.t('perfect')} +${pts}`, x, y + 10 * U, 26, GOOD, 'display', true);
        else this.popText(`+${pts}`, x, y, 22, PAPER, 'bold');
    }
    private popText(s: string, x: number, y: number, size: number, c: string, kind: FontKind, card = false): void {
        const U = this.U;
        const n = makeNode('pop', this.screenFx);
        if (card) {
            const l = makeText(n, s, Math.round(size * U), c, 0, kind);
            const bg = makeNode('card', n, 10, 10);
            bg.setSiblingIndex(0);
            const g = bg.addComponent(Graphics);
            const redraw = () => {
                g.clear();
                const tw = l.node.getComponent(UITransform)!.width + 24 * U, th = size * 1.5 * U;
                this.panel(g, 0, 0, tw, th, 10 * U, PAPER, 3 * U, 3 * U);
            };
            l.node.on(Node.EventType.SIZE_CHANGED, redraw);
            redraw();
            n.angle = -5;
        } else outlined(makeText(n, s, Math.round(size * U), c, 0, kind), 3 * U, 2 * U);
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.9, { position: new Vec3(0, 34 * U, 0) }).start();
        tween(op).delay(0.6).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }
    private popFail(key: string): void {
        const U = this.U;
        const l = outlined(makeText(this.screenFx, this.ctx.t(key), Math.round(38 * U), PAPER, 0, 'display'), 4 * U, 5 * U);
        l.node.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 250 * U);
        l.node.setScale(0.4, 0.4, 1);
        tween(l.node).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        const op = l.node.addComponent(UIOpacity);
        tween(op).delay(1.2).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    // ---------------------------------------------------------------- screens

    private best(): number {
        return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
    }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (830 * this.U));
    }

    /** Start screen: dimmed town, name board, big character, "this round" card, buttons, best. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.heroOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#22201F73'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        // name board, slightly tilted
        const board = makeNode('board', ov, 292 * U, 130 * U);
        board.setPosition(0, y(150)); board.angle = 2;
        this.panel(board.addComponent(Graphics), 0, 0, 292 * U, 124 * U, 22 * U, PAPER, 4 * U, 6 * U);
        const wm = makeNode('wordmark', board, 280 * U, 80 * U);
        const lay = wm.addComponent(Layout);
        lay.type = Layout.Type.HORIZONTAL; lay.resizeMode = Layout.ResizeMode.CONTAINER; lay.spacingX = 14 * U;
        makeText(wm, 'Đu', Math.round(56 * U), INK, 0, 'display');
        makeText(wm, 'Dây', Math.round(56 * U), BRASS, 0, 'display');
        wm.setPosition(0, 16 * U);
        makeText(board, this.ctx.t('tagline'), Math.round(16 * U), MUTED, 0, 'serif').node.setPosition(0, -38 * U);
        // big character
        const big = makeNode('bigHero', ov);
        big.setPosition(-14 * U, y(350));
        drawHero(big.addComponent(Graphics), this.charId, 'stand', 0, 1.0 * U);
        // the 4 characters (user 2026-12-05): ring = this round's, locked = faded + lock + "Watch ad"
        this.buildCharRow(ov, y(452));
        // "this round" card with two chips (moved down 26 to make room for the character row)
        const cw = W - 62 * U, chh = 92 * U, cy = y(546);
        this.panel(g, 0, cy, cw, chh, 18 * U, PAPER, 3.5 * U, 5 * U);
        const head = makeText(ov, this.ctx.t('picked'), Math.round(15 * U), INK, cw - 64 * U, 'bold');
        head.horizontalAlign = HorizontalTextAlignment.LEFT;
        head.node.setPosition(14 * U, cy + 26 * U);
        const dx = -cw / 2 + 24 * U, dy = cy + 26 * U;
        g.fillColor = col('#FFFFFF'); g.roundRect(dx - 10 * U, dy - 10 * U, 20 * U, 20 * U, 5 * U); g.fill();
        g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.roundRect(dx - 10 * U, dy - 10 * U, 20 * U, 20 * U, 5 * U); g.stroke();
        g.fillColor = col(INK);
        for (const d of [-5, 0, 5]) { g.circle(dx + d * U, dy - d * U, 1.8 * U); g.fill(); }
        const chips: [string, string][] = [['chipChar', CHAR_KEY[this.charId]], ['chipTown', this.bg.nameKey]];
        const chW = (cw - 24 * U - 8 * U) / 2, chH = 42 * U;
        chips.forEach(([a, b], i) => {
            const cx = -cw / 2 + 12 * U + chW / 2 + i * (chW + 8 * U), ccy = cy - 16 * U;
            g.fillColor = col(INK); g.roundRect(cx - chW / 2 - 3 * U, ccy - chH / 2 - 3 * U, chW + 6 * U, chH + 6 * U, 12 * U); g.fill();
            g.fillColor = col('#FFFFFF'); g.roundRect(cx - chW / 2, ccy - chH / 2, chW, chH, 10 * U); g.fill();
            makeText(ov, this.ctx.t(a), Math.round(11 * U), MUTED, 0, 'body').node.setPosition(cx, ccy + 9 * U);
            makeText(ov, this.ctx.t(b), Math.round(14 * U), INK, 0, 'serif').node.setPosition(cx, ccy - 8 * U);
        });
        this.button(ov, this.ctx.t('play'), 288 * U, 72 * U, BRASS, () => this.showTutorial(), 30, 'play', 'display').setPosition(0, y(640));
        this.button(ov, this.ctx.t('howTo'), 288 * U, 56 * U, '#FFFFFF', () => this.showTutorial(), 20, 'help', 'bold').setPosition(0, y(724));
        outlined(makeText(ov, this.ctx.t('best', { n: this.best() }), Math.round(18 * U), PAPER, 0, 'bold'), 2 * U, 0).node.setPosition(0, y(792));
        this.overlay = ov;
    }

    private isCharOpen(c: CharId): boolean {
        return FREE_CHARS.indexOf(c) >= 0 || this.ctx.storage.get<string[]>(KEY_CHARS, []).indexOf(c) >= 0;
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedChar(): CharId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as CharId;
        return CHAR_IDS.indexOf(k) >= 0 && this.isCharOpen(k) ? k : 'boy';
    }
    /** Open character tapped: used this round and the next ones. */
    private pickChar(c: CharId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SEL, c);
        if (c === this.charId) return;
        this.charId = c;
        this.drawHeroNow();
        this.showStart();
    }

    private buildCharRow(parent: Node, y: number): void {
        const U = this.U;
        const r = 18 * U, gap = 52 * U;
        CHAR_IDS.forEach((c, i) => {
            const locked = !this.isCharOpen(c);
            const n = makeNode('charPick', parent, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(locked ? '#E8DCC4' : PAPER); g.strokeColor = col(INK); g.lineWidth = 2.5 * U;
            g.circle(0, 0, r); g.fill(); g.stroke();
            if (c === this.charId) { g.strokeColor = col(BRASS); g.lineWidth = 3.5 * U; g.circle(0, 0, r + 4 * U); g.stroke(); }
            const h = makeNode('hero', n);
            h.setPosition(0, -3 * U);
            drawHero(h.addComponent(Graphics), c, 'stand', 0, 0.19 * U);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockWithAd(c); else this.pickChar(c); });
            if (!locked) return;
            h.addComponent(UIOpacity).opacity = 105;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(13 * U, 13 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = col(INK); lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = col(PAPER); lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = col(PAPER);
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            outlined(makeText(n, this.ctx.t('watchAd'), Math.round(10 * U), PAPER, 0, 'bold'), 1.5 * U, 0).node.setPosition(0, -r - 10 * U);
        });
    }

    /** Locked character tapped: rewarded ad through Core; watched to the end = open it for good and use it this round. */
    private unlockWithAd(c: CharId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_CHARS, []);
            if (list.indexOf(c) < 0) { list.push(c); this.ctx.storage.set(KEY_CHARS, list); }
            this.ctx.storage.set(KEY_SEL, c);
            if (this.phase !== 'start') return;
            this.charId = c;
            this.play('perfect');
            this.drawHeroNow();
            this.showStart();
        });
    }

    /** How to play: hold / release steps, the three rope lengths, "tap to start". */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.heroOp.opacity = 0;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#22201F99'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(30 * U), PAPER, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(100));
        // illustration: pole, hanging rope growing, character at the roof edge
        const il = makeNode('illus', ov);
        il.setPosition(0, y(290));
        const ig = il.addComponent(Graphics);
        const s = U * 0.9;
        ig.fillColor = col('#C8553D'); ig.rect(-180 * s, -70 * s, 120 * s, 22 * s); ig.fill();
        ig.fillColor = col('#EFC9A0'); ig.rect(-176 * s, -150 * s, 112 * s, 80 * s); ig.fill();
        ig.lineWidth = 3 * s; ig.strokeColor = col(INK);
        ig.rect(-176 * s, -150 * s, 112 * s, 80 * s); ig.stroke(); ig.rect(-180 * s, -70 * s, 120 * s, 22 * s); ig.stroke();
        ig.fillColor = col('#4E5F73'); ig.rect(70 * s, -90 * s, 120 * s, 22 * s); ig.fill(); ig.rect(70 * s, -90 * s, 120 * s, 22 * s); ig.stroke();
        ig.fillColor = col('#E9D3AE'); ig.rect(74 * s, -170 * s, 112 * s, 80 * s); ig.fill(); ig.rect(74 * s, -170 * s, 112 * s, 80 * s); ig.stroke();
        ig.fillColor = col('#2A2224'); ig.rect(-4 * s, -170 * s, 8 * s, 290 * s); ig.fill(); ig.roundRect(-24 * s, 104 * s, 48 * s, 6 * s, 2 * s); ig.fill();
        ig.fillColor = col(BRASS); ig.circle(0, 118 * s, 5 * s); ig.fill();
        // three hanging lengths: short / just right / long
        const lens: [number, string][] = [[50, BAD], [120, GOOD], [190, BAD]];
        lens.forEach(([l, c], i) => {
            const x = (i - 1) * 16 * s;
            ig.lineWidth = 3 * s; ig.strokeColor = col(c);
            ig.moveTo(x, 118 * s); ig.lineTo(x, (118 - l) * s); ig.stroke();
            ig.circle(x, (114 - l) * s, 4 * s); ig.stroke();
        });
        ig.lineWidth = 3 * s; ig.strokeColor = col(PAPER);
        for (let a = -60; a < 40; a += 10) {
            const r = 140 * s, a0 = (a - 90) * DEG, a1 = (a - 85) * DEG;
            ig.moveTo(Math.cos(a0) * r, 118 * s + Math.sin(a0) * r); ig.lineTo(Math.cos(a1) * r, 118 * s + Math.sin(a1) * r); ig.stroke();
        }
        const hero = makeNode('tutHero', il);
        hero.setPosition(-80 * s, (-48 + 22) * s);
        drawHero(hero.addComponent(Graphics), this.charId, 'stand', 0, HK * s);
        // rule card
        const cw = W - 48 * U, chh = 196 * U, cy = y(560);
        this.panel(g, 0, cy, cw, chh, 16 * U, PAPER, 3.5 * U, 5 * U);
        const rows: [string, string, FontKind, number][] = [
            ['tutHold', INK, 'bold', 17], ['tutRelease', INK, 'bold', 17],
            ['tutShort', BAD, 'body', 15], ['tutGood', GOOD, 'body', 15], ['tutLong', BAD, 'body', 15],
        ];
        rows.forEach(([key, c, kind, size], i) => {
            const l = makeText(ov, this.ctx.t(key), Math.round(size * U), c, cw - 36 * U, kind);
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(0, cy + chh / 2 - 28 * U - i * 34 * U - (i >= 2 ? 8 * U : 0));
        });
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(15 * U), PAPER, 0, 'bold'), 2 * U, 0).node.setPosition(0, y(770));
        ov.on(Node.EventType.TOUCH_END, () => {
            this.play('button');
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout): card, score, roofs, "Kỷ lục mới!", best, unlock progress, rank, Play again / Back to map. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#22201F8C'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const rows: [string, string][] = [];
        const lines: string[] = [];
        if (!o.trial) {
            rows.push([this.ctx.t('bestLine'), `${o.best} ${this.ctx.t('pts')}`]);
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        }
        const pw = W - 48 * U;
        const ph = (361 + (o.newBest && !o.trial ? 40 : 0) + (o.trial ? 56 : 0) + (rows.length || lines.length ? 20 : 0)
            + rows.length * 40 + lines.length * 36) * U;
        const cy = 30 * U;
        this.panel(g, 0, cy, pw, ph, 22 * U, PAPER, 3.5 * U, 8 * U);
        let y = cy + ph / 2 - 36 * U;
        makeText(ov, this.ctx.t(o.trial ? 'trialOver' : 'over'), Math.round(18 * U), MUTED, 0, 'bold').node.setPosition(0, y);
        y -= 58 * U;
        makeText(ov, ` ${o.score} ${this.ctx.t('pts')} `, Math.round(52 * U), INK, 0, 'display').node.setPosition(0, y);
        makeText(ov, this.ctx.t('roofsLine', { n: this.landed - Math.round(this.cfg.start) }), Math.round(16 * U), MUTED, 0, 'bold').node.setPosition(0, y - 44 * U);
        y -= 84 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 30 * U;
            this.panel(g, 0, y, bw, bh, bh / 2, BRASS, 3 * U, 3 * U);
            makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'bold').node.setPosition(0, y);
            y -= 40 * U;
        }
        const rw = pw - 44 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(15 * U), MUTED, rw, 'body').node.setPosition(0, y - 10 * U);
            y -= 56 * U;
        }
        if (rows.length || lines.length) {
            g.strokeColor = col('#D8CDBA'); g.lineWidth = 2 * U;
            for (let x = -rw / 2; x < rw / 2; x += 10 * U) { g.moveTo(x, y + 4 * U); g.lineTo(Math.min(x + 5 * U, rw / 2), y + 4 * U); }
            g.stroke();
            y -= 20 * U;
        }
        const row = (k: string, v: string) => {
            const a = makeText(ov, k, Math.round(15 * U), INK, rw, 'body'); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, y);
            const b = makeText(ov, v, Math.round(18 * U), INK, rw, 'bold'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, y);
            y -= 40 * U;
        };
        if (rows.length) row(rows[0][0], rows[0][1]);
        for (const line of lines) {
            const l = makeText(ov, line, Math.round(15 * U), INK, rw, 'body'); l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(0, y);
            y -= 36 * U;
        }
        for (const r of rows.slice(1)) row(r[0], r[1]);
        y -= 18 * U;
        const bw = 290 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, BRASS, () => this.ctx.requestTrialAgain(), 16, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, BRASS, () => this.ctx.requestRestart(), 22, 'retry', 'display');
        first.setPosition(0, y - 30 * U);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 54 * U, '#FFFFFF', () => this.ctx.requestExit(), 18, 'map', 'bold').setPosition(0, y - 30 * U - 80 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 54 * U, '#FFFFFF', () => this.changePick(), 15, 'swap', 'bold').setPosition(-(hw / 2 + 5 * U), y - 30 * U - 80 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 54 * U, '#FFFFFF', () => this.ctx.requestExit(), 15, 'map', 'bold').setPosition(hw / 2 + 5 * U, y - 30 * U - 80 * U);
        }
        ov.setScale(0.92, 0.92, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- drawing helpers

    /** Flat card: dark border + thicker dark bottom edge (the game's "raised" look). */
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
        this.panel(g, 0, 0, w, h, 18 * U, fill, 3.5 * U, 6 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, 0, kind);
        addBtnIcon(lbl, icon, Math.round(size * (kind === 'display' ? 0.85 : 1.05) * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }
    private shake(): void {
        const root = this.ctx.root;
        const p = root.position.clone();
        const d = 7 * this.U;
        tween(root).to(0.04, { position: new Vec3(p.x + d, p.y) }).to(0.04, { position: new Vec3(p.x - d, p.y) })
            .to(0.04, { position: new Vec3(p.x + d / 2, p.y) }).to(0.04, { position: p }).start();
    }
}

registerGame(NS, (ctx) => new DuDay(ctx));
