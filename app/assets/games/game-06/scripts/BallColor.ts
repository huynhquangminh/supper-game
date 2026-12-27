import {
    _decorator, Component, Node, Graphics, Label, RichText, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity,
    TTFFont, tween, Vec3, EventTouch, HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-06 – Ball Color (see GAME-DESIGN.md next to this folder; design canvas
 * https://claude.ai/artifact/AKHdnnaw1664tGfXwANWhE, user 2026-11-23).
 *
 * Obstacles scroll down (the ball seems to fly up); the player drags left/right to move the ball.
 * The ball has an OUTER RING (the colour it must touch) and a CORE (the next colour). Touching a piece of the
 * ring's colour: that piece explodes, +1, the core grows into the new ring and a new core appears.
 * Touching any other colour: the ball explodes, round over.
 * Obstacles (difficulty = TIERS table below, user 2026-11-24):
 *   REQUIRED, full screen width (user 2026-11-24): horizontal bar, sliding bar, diagonal bar; bars and diagonal bars
 *     may have stretching pieces (the borders between pieces move back and forth).
 *     Only these move the colours on (core -> ring).
 *   OPTIONAL, 80 % of the screen width (user 2026-11-24): rotating plus, rotating ring. Placed 10 % off-centre, so
 *     one side keeps a 20 % gap to slip past. Touch the right colour: that piece explodes, +1, the rest of the shape
 *     fades (no more touches) and the ball keeps its colours. Wrong colour: the ball explodes as usual.
 *   More optional shapes (user 2026-11-25): rotating triangle (3 colours), pentagon (5 edges, 4 colours, no two
 *     neighbours alike) and 3-blade pinwheel (bent blades, 3 colours). Same rules as plus / ring.
 *   Stars (user 2026-11-24): appear at random between obstacles, +2 when touched.
 *
 * Fonts (design, user 2026-11-23): Lexend (SIL OFL, Latin + Vietnamese, own copy in fonts/):
 *   ExtraBold 800 – score (56), title "Ball Color" (64), result score (96), main buttons (21–24), "Sai màu!" (26), card titles (15)
 *   SemiBold 600 – secondary buttons (16–17), labels / rows (15), "HẾT VÁN" (16)
 *   Regular 400 – explanations (12–13)
 * Core's pause button sits over the top-left corner (the game draws nothing important there).
 * Sizes are in design units U: the design is 390 U wide, U = ctx.width / 390.
 *
 * Dev (browser Preview only): ?bcSpeed=230 (fixed scroll speed, U/s, ignores the tiers), ?bcStart=89 (start score =
 *   test a tier), ?bcOnly=A|S|C|D|P|R|T|N|W|Q|B|J|F (only these kinds: bar, slide, stretching bar, diagonal, plus, ring,
 *   triangle, pentagon, pinwheel, square, bead chain, two rings side by side, two nested rings; e.g. TNW or QBJF).
 */
const NS = 'game-06';

// ---------------------------------------------------------------- button icons (own copy in this game)
type BtnIcon = 'play' | 'retry' | 'map' | 'ad' | 'help';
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
    const gap = size * 0.45;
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

// ---------------------------------------------------------------- tunables (fixed difficulty while play-testing)
const T = {
    ballR: 24 * 0.9,      // ball radius (design 48 px; 10 % smaller, user 2026-11-24)
    coreR: 11 * 0.9,      // core radius (same 10 %)
    outline: 3,           // dark outline of everything
    ballAt: 0.25,         // ball height: 25 % of the playfield from the bottom
    accel: 30,            // U/s² the scroll speed moves towards the tier speed (no sudden jump)
    gap: 250,             // vertical space between two obstacles (tier 9: down to gapMin)
    gapMin: 200,
    barT: 30,             // bar thickness
    minPiece: 72,         // narrowest piece of a bar (1.5 x ball)
    slideSpeed: 66,       // sliding bar: U/s sideways (+10 % user 2026-12-04)
    stretchAmp: [20, 40], // stretching pieces: how far a border moves (random per obstacle)
    stretchPeriod: [1.2, 2.0], // s (random per obstacle)
    stretchChance: 0.5,   // share of bars / diagonal bars with stretching pieces, once the tier allows it
    diagMin: 10, diagMax: 20,   // diagonal bar angle (deg)
    shapeSize: 0.8,       // optional shapes (plus, ring): outer diameter x screen width
    shapeShift: 0.1,      // ... centre moved this x screen width to one side (other side: 20 % gap to slip past)
    plusT: 24,
    plusHub: 14,
    plusSpin: 1.4,        // rad/s
    ringT: 22,
    ringSpin: 1.2,        // rad/s
    ringGap: 0.05,        // rad between two arcs
    triSpin: 1.3,         // rad/s (user 2026-11-25 shapes; speeds [Đề xuất])
    pentaSpin: 1.0,
    pinSpin: 1.6,
    polyT: 22,            // edge thickness of triangle / pentagon / square
    squareSpin: 1.1,      // G square (2026-12-04, speeds [Đề xuất])
    ringsInner: 0.5,      // F two nested rings: inner centre-line radius x outer (gap > ball), inner spins the other way x1.3
    beadR: 18,            // I bead chain: bead radius; spacing beadGap -> the gaps are narrower than the ball
    beadGap: 44,
    beadWave: 14,         // ... wave height (U) and sideways speed (U/s)
    beadSpeed: 60,
    eightR: 0.2,          // J two rings side by side: each outer edge = 40 % of the width
    pinBend: 0.5,         // pinwheel: blade tip bends back this many rad...
    pinTip: 0.32,         // ...over this share of the blade length
    starChance: 0.35,     // chance of a star in the gap below each new obstacle
    starR: 16,            // star outer radius
    starPoints: 2,
    morph: 0.15,          // s core -> ring animation
    deathDelay: 0.8,
    hintShow: 2.5,        // s the "drag" hint stays at the start of a round
};

// pink, yellow, teal, purple + orange, blue, green (user 2026-11-28: more colours than before)
const PALETTE_HEX = ['#FF4D8D', '#FFD23F', '#2EE6C5', '#9B6BFF', '#FF8A3D', '#3D8BFF', '#8EE04A'];
const NCOL = PALETTE_HEX.length;
const ALL_COLS = PALETTE_HEX.map((_, i) => i);
const PALETTE = PALETTE_HEX.map((h) => new Color().fromHEX(h));
const C = {
    bg: new Color().fromHEX('#17122B'), card: new Color().fromHEX('#231B3D'), ink: new Color().fromHEX('#0B0817'),
    text: new Color().fromHEX('#FFFFFF'), soft: new Color().fromHEX('#D9D2F0'), muted: new Color().fromHEX('#A89CCB'),
    yellow: new Color().fromHEX('#FFD23F'), pink: new Color().fromHEX('#FF4D8D'), teal: new Color().fromHEX('#2EE6C5'),
    dark: new Color().fromHEX('#17122B'), white: new Color(255, 255, 255, 255), line: new Color().fromHEX('#3A2F5E'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * a)); }

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo bóng vào đoạn cùng màu vòng ngoài',
        title1: 'Bóng', title2: 'Màu', best: 'Kỷ lục: {score}', play: 'Chơi', howTo: 'Cách chơi',
        tut1Title: '1 · Kéo ngang', tut1: 'Các thanh trôi xuống. Kéo bóng tới đoạn cùng màu vòng ngoài để đi qua.',
        tut2Title: '2 · Lõi thành vòng', tut2: 'Qua thanh: màu lõi nở ra thành vòng ngoài, lõi nhận màu mới. Nhìn lõi để chuẩn bị trước!',
        tut3Title: '3 · Sai màu là thua', tut3: 'Chạm sai màu là hết ván. Hình xoay né được hoặc chạm đúng màu để +1. Ngôi sao +2!',
        dragHint: 'Kéo ngang để di chuyển', wrong: 'Sai màu!',
        gameOver: 'HẾT VÁN', newBest: 'Kỷ lục mới!', yourBest: 'Kỷ lục của bạn', rank: 'Hạng tạm thời',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag the ball to the color of its ring',
        title1: 'Ball', title2: 'Color', best: 'Best: {score}', play: 'Play', howTo: 'How to play',
        tut1Title: '1 · Drag sideways', tut1: 'Bars fall towards you. Drag the ball to the piece that matches its outer ring.',
        tut2Title: '2 · Core becomes ring', tut2: 'After each bar the core grows into the outer ring and a new core appears. Watch the core to get ready!',
        tut3Title: '3 · Wrong colour = out', tut3: 'A wrong colour ends the round. Spinning shapes: dodge them, or hit the right colour for +1. Stars +2!',
        dragHint: 'Drag sideways to move', wrong: 'Wrong colour!',
        gameOver: 'GAME OVER', newBest: 'New best!', yourBest: 'Your best', rank: 'Temporary rank',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['hit_0', 'hit_1', 'hit_2', 'hit_3', 'hit_4', 'explode', 'button', 'start', 'star'] as const;
type SoundName = typeof SOUNDS[number];

/** Drives BallColor.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game06BallColorTicker')
export class Game06BallColorTicker extends Component {
    owner: BallColor | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

// ---------------------------------------------------------------- small helpers (own to this game)

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
type FontKind = 'xb' | 'sb' | 'rg';
const FONTS: Record<FontKind, TTFFont | null> = { xb: null, sb: null, rg: null };
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = k !== 'rg'; }   // fallback while loading only
}
function makeText(parent: Node, s: string, size: number, col: Color, k: FontKind = 'sb', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, k);
    l.fontSize = size; l.lineHeight = Math.round(size * 1.4);
    l.color = col;
    l.horizontalAlign = align;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    }
    l.string = s;
    return l;
}
function rand(n: number): number { return Math.floor(Math.random() * n); }
function between(a: number, b: number): number { return a + Math.random() * (b - a); }
function shuffle<X>(a: X[]): X[] {
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

function devParam(key: string): string | null {
    try {
        if (typeof location === 'undefined') return null;
        return new URLSearchParams(location.search).get(key);
    } catch { return null; }
}
function devNum(key: string, def: number, min: number, max: number): number {
    const v = parseFloat(devParam(key) ?? '');
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
}

// ---------------------------------------------------------------- obstacles

type Kind = 'bar' | 'slide' | 'diag' | 'plus' | 'ring' | 'tri' | 'penta' | 'pin' | 'square' | 'beads' | 'eight' | 'rings2';
const KIND_LETTER: Record<string, Kind> = {
    A: 'bar', S: 'slide', C: 'bar', D: 'diag', P: 'plus', R: 'ring', T: 'tri', N: 'penta', W: 'pin',
    Q: 'square', B: 'beads', J: 'eight', F: 'rings2',
};
/** Optional = never change the ball colours. square (G), beads (I), eight (J), rings2 (F): canvas artboard 9 "Gợi ý thêm",
 *  added 2026-12-04 (user: "thêm các hình xoay còn lại"). */
const OPTIONAL_KINDS: Kind[] = ['plus', 'ring', 'tri', 'penta', 'pin', 'square', 'beads', 'eight', 'rings2'];

/** Difficulty by score (user 2026-11-24). The tier is read when an obstacle is created (they are created a little
 *  above the screen). kinds: what may appear (equal chance); stretch: bars / diagonal bars may stretch;
 *  stars: +2 stars may appear; segs: pieces per bar (random among them); spin: x rotation speed of + and ring.
 *  From 140: +7 U/s every 15 points (max 340) and the gap shrinks 250 -> 200 (-5 every 15 points). */
interface Tier { from: number; speed: number; kinds: Kind[]; stretch: boolean; stars: boolean; segs: number[]; spin: number }
const TIERS: Tier[] = [
    { from: 0, speed: 200, kinds: ['bar', 'diag'], stretch: false, stars: false, segs: [2], spin: 1 },
    { from: 10, speed: 200, kinds: ['bar', 'diag'], stretch: true, stars: false, segs: [2], spin: 1 },
    { from: 25, speed: 220, kinds: ['bar', 'diag'], stretch: true, stars: false, segs: [3], spin: 1 },
    { from: 45, speed: 220, kinds: ['bar', 'diag'], stretch: true, stars: true, segs: [3], spin: 1 },
    { from: 56, speed: 230, kinds: ['bar', 'diag'], stretch: true, stars: true, segs: [4], spin: 1 },
    // new shapes (user 2026-11-25; which tier [Đề xuất]): triangle with the plus, pentagon + pinwheel with the ring
    // 2026-12-04 [Đề xuất], canvas order E -> H -> G -> I -> J -> F: square from 71, beads from 89, eight from 110, rings2 from 140
    { from: 71, speed: 240, kinds: ['bar', 'diag', 'plus', 'tri', 'square'], stretch: true, stars: true, segs: [3, 4], spin: 1 },
    { from: 89, speed: 245, kinds: ['diag', 'plus', 'slide', 'ring', 'penta', 'pin', 'beads'], stretch: true, stars: true, segs: [3, 4], spin: 1 },
    { from: 110, speed: 255, kinds: ['bar', 'plus', 'ring', 'tri', 'penta', 'pin', 'square', 'beads', 'eight'], stretch: true, stars: true, segs: [3, 4], spin: 1.3 },
    { from: 140, speed: 255, kinds: ['bar', 'diag', 'slide', 'plus', 'ring', 'tri', 'penta', 'pin', 'square', 'beads', 'eight', 'rings2'], stretch: true, stars: true, segs: [3, 4, 5], spin: 1.3 },
];
const LAST_FROM = TIERS[TIERS.length - 1].from;
function tierFor(score: number): Tier {
    let t = TIERS[0];
    for (const x of TIERS) if (score >= x.from) t = x;
    return t;
}
function steps15(score: number): number { return score < LAST_FROM ? 0 : Math.floor((score - LAST_FROM) / 15); }
/** Every tier speed (and the 140+ steps / cap) x SPEED_MUL: +10 % after play-testing (user 2026-11-24), then
 *  another +10 % (user 2026-11-25), then another +10 % (user 2026-11-28), then another +10 % (user 2026-12-02), then another +10 % (user 2026-12-04) = 1.61051. tierBoost (+5..10 % by tier) comes on top. */
const SPEED_MUL = 1.1 * 1.1 * 1.1 * 1.1 * 1.1;
/** Vertical space between obstacles x GAP_MUL: −10 % (user 2026-12-02). */
const GAP_MUL = 0.9;
/** Extra boost by tier (user 2026-11-24, second round): +5 % on tier 1 rising evenly to +10 % on the last tier. */
function tierBoost(score: number): number {
    const i = TIERS.indexOf(tierFor(score));
    return 1.05 + 0.05 * (i / (TIERS.length - 1));
}
function tierSpeed(score: number): number { return Math.min(340, tierFor(score).speed + 7 * steps15(score)) * SPEED_MUL * tierBoost(score); }
function tierGap(score: number): number { return Math.max(T.gapMin, T.gap - 5 * steps15(score)) * GAP_MUL; }

/** One touchable piece, in root coordinates. seg = thick line p1–p2; arc = part of a ring. h = half thickness. */
interface Piece {
    id: number; c: number; h: number; arc: boolean;
    x1: number; y1: number; x2: number; y2: number;
    cx: number; cy: number; R: number; a0: number; a1: number;
}
interface Obs {
    kind: Kind;
    optional: boolean;      // plus / ring: may be dodged, does not change the ball colours
    x: number;              // centre x (optional shapes are off-centre)
    y: number;              // centre y
    half: number;           // half of the vertical size (spacing / culling)
    cols: number[];         // colour of each logical piece
    lens: number[];         // bar-like: length of each logical piece (sum = full length)
    angle: number;          // diag: tilt; plus / ring: current rotation
    spin: number;           // plus / ring: rad/s; slide: direction
    t: number;              // own clock (stretching pieces)
    amps: number[];         // stretching: how far each inner border moves (empty = no stretch)
    period: number;         // stretching: s
    offset: number;         // slide
    removed: Set<number>;
    need: number;           // correct touches before the shape is passed (rings2: 2 = outer ring, then inner ring)
    done: boolean;
    fade: number;           // optional shapes: the rest fades after the hit (1 -> 0.35)
}
interface Star { x: number; y: number; t: number }
function piece(id: number, c: number, h: number, x1: number, y1: number, x2: number, y2: number): Piece {
    return { id, c, h, arc: false, x1, y1, x2, y2, cx: 0, cy: 0, R: 0, a0: 0, a1: 0 };
}
function normAngle(a: number): number { const t = Math.PI * 2; return ((a % t) + t) % t; }

type Phase = 'loading' | 'menu' | 'playing' | 'dying' | 'result';

// ---------------------------------------------------------------- the game

export class BallColor implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game06BallColorTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly fixedSpeed: number | null;   // ?bcSpeed=
    private speed = 0;                             // current scroll speed U/s
    private readonly startScore: number;
    private readonly onlyKinds: Kind[];
    private readonly forceStretch: boolean;

    private top = 0; private bottom = 0; private ballY = 0;

    // nodes
    private obsG!: Graphics;
    private fx!: Node;
    private ballNode!: Node;
    private ballG!: Graphics;
    private scoreLabel!: Label;
    private scoreShadow!: Label;
    private hintNode: Node | null = null;
    private overlay: Node | null = null;

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private time = 0;
    private score = 0;
    private moves = 0;
    private playedMs = 0;
    private roundT = 0;
    private bx = 0;
    private obs: Obs[] = [];
    private stars: Star[] = [];
    private spawned = 0;
    private seq: number[] = [];        // colour needed for hit #i
    private hits = 0;                  // required obstacles passed (ring = seq[hits], core = seq[hits + 1])
    private planned = 0;               // colour slots already given to spawned required obstacles
    private morphT = 1;                // 0..1 core -> ring animation
    private prevRing = 0;
    private dyingT = 0;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        const fs = devNum('bcSpeed', -1, 40, 1200);
        this.fixedSpeed = fs > 0 ? fs : null;
        this.startScore = Math.round(devNum('bcStart', 0, 0, 9999));
        const only = (devParam('bcOnly') ?? '').toUpperCase();
        this.onlyKinds = Array.from(new Set(only.split('').map((ch) => KIND_LETTER[ch]).filter((k) => !!k)));
        this.forceStretch = only.includes('C');
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game06BallColorTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            applyFont(this.scoreLabel, 'xb'); applyFont(this.scoreShadow, 'xb');
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; }
    resume(): void { this.paused = false; }
    /** "Play again" (pause menu or result screen): a new round starts right away. */
    restart(): void { this.paused = false; this.startRound(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        if (this.phase === 'menu') { if (this.overlay?.name === 'tutorial') this.showTutorial(); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        else if (this.hintNode) this.showHint();
    }
    destroy(): void { this.ticker.owner = null; }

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
        const one = (path: string) => new Promise<TTFFont | null>((res) => {
            b.load(path, TTFFont, (err: Error | null, f: TTFFont) => res(err ? null : f));
        });
        return Promise.all([one('fonts/Lexend-ExtraBold'), one('fonts/Lexend-SemiBold'), one('fonts/Lexend-Regular')])
            .then(([xb, sb, rg]) => { FONTS.xb = xb; FONTS.sb = sb; FONTS.rg = rg; });
    }

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.top = H / 2 - inset.top;
        this.bottom = -H / 2 + inset.bottom;
        this.ballY = this.bottom + (this.top - this.bottom) * T.ballAt;
        const root = this.ctx.root;

        // background + dot grid (static)
        const bg = makeNode('bg', root, W, H).addComponent(Graphics);
        bg.fillColor = C.bg; bg.rect(-W / 2, -H / 2, W, H); bg.fill();
        bg.fillColor = new Color(255, 255, 255, 18);
        const step = 26 * U;
        for (let x = -W / 2 + step / 2; x < W / 2; x += step) {
            for (let y = -H / 2 + step / 2; y < H / 2; y += step) bg.circle(x, y, 1.5 * U);
        }
        bg.fill();

        this.obsG = makeNode('obstacles', root, W, H).addComponent(Graphics);
        this.fx = makeNode('fx', root, W, H);
        this.ballNode = makeNode('ball', root, 60 * U, 60 * U);
        this.ballG = this.ballNode.addComponent(Graphics);
        const sy = this.top - 92 * U;
        this.scoreShadow = makeText(root, '0', Math.round(56 * U), C.ink, 'xb');
        this.scoreShadow.node.setPosition(0, sy - 4 * U);
        this.scoreLabel = makeText(root, '0', Math.round(56 * U), C.text, 'xb');
        this.scoreLabel.node.setPosition(0, sy);

        // drag anywhere (relative): the finger never hides the ball
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => { if (this.phase !== 'playing' || this.paused) return; if (this.waitN) this.endWait(); this.moves++; });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.onDrag(e.getUIDelta().x));
    }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    // ---------------------------------------------------------------- menu, tutorial

    private clearOverlay(): void { this.overlay?.destroy(); this.overlay = null; }

    /** Full-screen overlay that swallows taps (buttons inside handle their own). */
    private newOverlay(name: string, alpha = 255): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(C.bg.r, C.bg.g, C.bg.b, alpha); g.rect(-W / 2, -H / 2, W, H); g.fill();
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design artboard 3): colourful title, big ball, best score, Play + How to play. */
    private showMenu(): void {
        this.phase = 'menu';
        this.resetField();
        const { U, W } = this;
        const { n, g } = this.newOverlay('menu');
        // dot grid again (overlay is opaque)
        g.fillColor = new Color(255, 255, 255, 18);
        const step = 26 * U;
        for (let x = -W / 2 + step / 2; x < W / 2; x += step) for (let y = -this.H / 2 + step / 2; y < this.H / 2; y += step) g.circle(x, y, 1.5 * U);
        g.fill();
        // decorative tilted bars
        const deco = (y: number, deg: number, cols: number[]) => {
            const a = deg * Math.PI / 180, len = W + 80 * U, seg = len / cols.length;
            const dx = Math.cos(a), dy = Math.sin(a);
            cols.forEach((c, i) => {
                const u0 = -len / 2 + i * seg, u1 = u0 + seg;
                this.thickLine(g, u0 * dx, y + u0 * dy, u1 * dx, y + u1 * dy, 13 * U, withAlpha(PALETTE[c], 0.35), withAlpha(C.ink, 0.35), false);
            });
        };
        const top = this.top;
        deco(top - 135 * U, -6, [0, 1, 2, 3]);
        deco(this.bottom + 115 * U, 5, [3, 2, 0]);

        // title: "Ball" one colour per letter, "Color" white, both with a dark drop shadow
        const ty = top - 215 * U;
        const size = Math.round(64 * U);
        const sh1 = makeText(n, this.ctx.t('title1'), size, C.ink, 'xb'); sh1.node.setPosition(0, ty - 6 * U);
        const rtNode = makeNode('title', n, 0, size * 1.4);
        rtNode.setPosition(0, ty);
        const rt = rtNode.addComponent(RichText);
        if (FONTS.xb) { rt.useSystemFont = false; rt.font = FONTS.xb; } else { rt.useSystemFont = true; rt.fontFamily = 'Arial'; }
        rt.fontSize = size; rt.lineHeight = Math.round(size * 1.2);
        rt.horizontalAlign = HorizontalTextAlignment.CENTER;
        rt.string = this.ctx.t('title1').split('').map((ch, i) => `<color=${PALETTE_HEX[i % 4]}>${ch}</color>`).join('');
        const t2y = ty - 66 * U;
        makeText(n, this.ctx.t('title2'), size, C.ink, 'xb').node.setPosition(0, t2y - 6 * U);
        makeText(n, this.ctx.t('title2'), size, C.text, 'xb').node.setPosition(0, t2y);

        // big ball
        const by = t2y - 150 * U;
        g.fillColor = withAlpha(C.pink, 0.18); g.circle(0, by, 80 * U); g.fill();
        this.drawBallShape(g, 0, by, 60 * U, 28 * U, 5 * U, PALETTE[0], PALETTE[1]);

        // best score pill
        const py = by - 110 * U;
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        const bl = makeText(n, this.ctx.t('best', { score: best }), Math.round(15 * U), C.soft, 'sb');
        bl.node.setPosition(10 * U, py);
        const pill = makeNode('pill', n, 0, 0);
        pill.setSiblingIndex(bl.node.getSiblingIndex());
        const pg = pill.addComponent(Graphics);
        const drawPill = () => {
            if (!pill.isValid || !bl.isValid) return;
            const tw = bl.node.getComponent(UITransform)!.width;
            const w = tw + 64 * U, h = 38 * U;
            pg.clear();
            pg.fillColor = C.card; pg.strokeColor = C.line; pg.lineWidth = 2 * U;
            pg.roundRect(10 * U - w / 2, py - h / 2, w, h, 16 * U); pg.fill(); pg.stroke();
            this.drawStar(pg, 10 * U - w / 2 + 24 * U, py, 9 * U);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, drawPill);
        drawPill();

        // buttons
        const b1y = py - 85 * U;
        this.button(n, this.ctx.t('play'), 0, b1y, 210 * U, 64 * U, true, () => this.onPlay(), 'play', 24);
        this.button(n, this.ctx.t('howTo'), 0, b1y - 78 * U, 190 * U, 48 * U, false, () => this.showTutorial(), 'help', 16);
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showTutorial(); return; }
        this.startRound();
    }

    /** How to play (design artboard 2): three cards + Play. Shown automatically before the first round. */
    private showTutorial(): void {
        this.phase = 'menu';
        const { U, W } = this;
        const { n, g } = this.newOverlay('tutorial');
        const top = this.top;
        makeText(n, this.ctx.t('howTo'), Math.round(32 * U), C.ink, 'xb').node.setPosition(0, top - 104 * U);
        makeText(n, this.ctx.t('howTo'), Math.round(32 * U), C.text, 'xb').node.setPosition(0, top - 100 * U);
        const cw = W - 48 * U, ch = 128 * U;
        const cards: [string, string, (cx: number, cy: number) => void][] = [
            ['tut1Title', 'tut1', (cx, cy) => {        // bar + ball under the yellow piece
                this.miniBar(g, cx - 48 * U, cy + 26 * U, [30, 36, 30], [0, 1, 3]);
                this.drawBallShape(g, cx, cy - 16 * U, 16 * U, 7 * U, 2 * U, PALETTE[1], PALETTE[2]);
            }],
            ['tut2Title', 'tut2', (cx, cy) => {        // ball -> ball with core as ring
                this.drawBallShape(g, cx - 32 * U, cy, 16 * U, 7 * U, 2 * U, PALETTE[1], PALETTE[2]);
                this.arrow(g, cx, cy, 9 * U, C.text);
                this.drawBallShape(g, cx + 32 * U, cy, 16 * U, 7 * U, 2 * U, PALETTE[2], PALETTE[0]);
            }],
            ['tut3Title', 'tut3', (cx, cy) => {        // wrong colour: cross
                this.miniBar(g, cx - 48 * U, cy + 26 * U, [48, 48], [3, 1]);
                this.drawBallShape(g, cx - 24 * U, cy - 6 * U, 16 * U, 7 * U, 2 * U, PALETTE[2], PALETTE[0]);
                g.strokeColor = C.pink; g.lineWidth = 4 * U; g.lineCap = Graphics.LineCap.ROUND;
                const x = cx + 22 * U, y = cy - 6 * U, s = 11 * U;
                g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x - s, y + s); g.lineTo(x + s, y - s); g.stroke();
            }],
        ];
        let cy = top - 200 * U;
        for (const [tk, bk, art] of cards) {
            g.fillColor = C.card; g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.roundRect(-cw / 2, cy - ch / 2, cw, ch, 20 * U); g.fill(); g.stroke();
            art(-cw / 2 + 16 * U + 48 * U, cy);
            const tx = -cw / 2 + 126 * U, tw = cw / 2 - 14 * U - tx;
            const tl = makeText(n, this.ctx.t(tk), Math.round(15 * U), C.text, 'xb', tw, HorizontalTextAlignment.LEFT);
            tl.node.setPosition(tx + tw / 2, cy + 36 * U);
            const bl = makeText(n, this.ctx.t(bk), Math.round(12.5 * U), C.soft, 'rg', tw, HorizontalTextAlignment.LEFT);
            bl.verticalAlign = VerticalTextAlignment.TOP;
            bl.node.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
            bl.node.setPosition(tx + tw / 2, cy + 22 * U);
            cy -= ch + 16 * U;
        }
        this.button(n, this.ctx.t('play'), 0, this.bottom + 72 * U, 200 * U, 60 * U, true, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.startRound();
        }, 'play', 22);
    }

    private miniBar(g: Graphics, x0: number, y: number, lens: number[], cols: number[]): void {
        const U = this.U;
        let x = x0;
        lens.forEach((l, i) => {
            this.thickLine(g, x, y, x + l * U, y, 9 * U, PALETTE[cols[i]], C.ink, true, 2 * U);
            x += l * U;
        });
    }
    private arrow(g: Graphics, x: number, y: number, s: number, c: Color): void {
        g.strokeColor = c; g.lineWidth = s * 0.3; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x + s * 0.3, y + s * 0.7); g.lineTo(x + s, y); g.lineTo(x + s * 0.3, y - s * 0.7); g.stroke();
    }
    private drawStar(g: Graphics, x: number, y: number, r: number): void {
        g.fillColor = C.yellow;
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.close(); g.fill();
    }

    // ---------------------------------------------------------------- round

    private resetField(): void {
        this.obs = []; this.stars = []; this.spawned = 0; this.seq = []; this.hits = 0; this.planned = 0;
        this.morphT = 1; this.bx = 0; this.score = this.startScore;
        this.speed = this.fixedSpeed ?? tierSpeed(this.score); this.moves = 0; this.playedMs = 0; this.roundT = 0;
        this.fx.destroyAllChildren();
        this.hintNode?.destroy(); this.hintNode = null;
        this.setScore(this.score);
        this.ballNode.active = true;
        this.ballNode.setScale(1, 1, 1);
        this.ballNode.setPosition(0, this.ballY);
        this.drawBall();
        this.drawObstacles();
    }

    private startRound(): void {
        this.clearOverlay();
        this.resetField();
        this.phase = 'playing';
        this.fillSpawns();
        this.showWait();
    }

    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, this.H * 0.04);
        const g = n.addComponent(Graphics);
        g.fillColor = withAlpha(C.ink, 0.88); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = C.pink; g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(28 * U), C.text, 'xb');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), C.soft, 'sb').node.setPosition(0, -24 * U);
        this.waitN = n; this.waitT = 0;
    }
    private pulseWait(dt: number): void {
        this.waitT += dt;
        const k = 1 + 0.05 * Math.sin(this.waitT * 5);
        this.waitL?.node.setScale(k, k, 1);
    }
    /** First touch: this is the real start of the round. */
    private endWait(): void {
        this.waitN?.destroy();
        this.waitN = null; this.waitL = null;
        this.ctx.roundStarted();
        this.play('start');
        this.showHint();
    }

    private showHint(): void {
        this.hintNode?.destroy();
        const U = this.U;
        const n = makeNode('hint', this.ctx.root);
        const y = this.ballY - 92 * U;
        const g = n.addComponent(Graphics);
        const l = makeText(n, this.ctx.t('dragHint'), Math.round(12 * U), C.soft, 'sb');
        l.node.setPosition(10 * U, y);
        const draw = () => {
            if (!l.isValid) return;
            const w = l.node.getComponent(UITransform)!.width + 52 * U, h = 28 * U;
            g.clear();
            g.fillColor = new Color(255, 255, 255, 26); g.roundRect(10 * U - w / 2, y - h / 2, w, h, 14 * U); g.fill();
            const ax = 10 * U - w / 2 + 18 * U, s = 7 * U;
            g.strokeColor = C.soft; g.lineWidth = 2.2 * U; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            g.moveTo(ax - s, y); g.lineTo(ax + s, y);
            g.moveTo(ax - s * 0.4, y + s * 0.6); g.lineTo(ax - s, y); g.lineTo(ax - s * 0.4, y - s * 0.6);
            g.moveTo(ax + s * 0.4, y + s * 0.6); g.lineTo(ax + s, y); g.lineTo(ax + s * 0.4, y - s * 0.6);
            g.stroke();
        };
        l.node.on(Node.EventType.SIZE_CHANGED, draw);
        draw();
        this.hintNode = n;
    }

    private onDrag(dx: number): void {
        if (this.paused || this.phase !== 'playing') return;
        const lim = this.W / 2 - T.ballR * this.U;
        this.bx = Math.max(-lim, Math.min(lim, this.bx + dx));
    }

    private seqAt(i: number): number {
        while (this.seq.length <= i) {
            const prev = this.seq.length ? this.seq[this.seq.length - 1] : -1;
            let c = rand(NCOL);
            while (c === prev) c = rand(NCOL);
            this.seq.push(c);
        }
        return this.seq[i];
    }
    private ringColor(): number { return this.seqAt(this.hits); }
    private coreColor(): number { return this.seqAt(this.hits + 1); }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.paused || this.phase === 'loading' || this.phase === 'menu') return;
        this.time += dt;
        if (this.waitN) this.pulseWait(dt);
        else if (this.phase === 'playing') {
            this.playedMs += dt * 1000;
            this.roundT += dt;
            if (this.hintNode && this.roundT > T.hintShow) {
                const h = this.hintNode; this.hintNode = null;
                const op = h.addComponent(UIOpacity);
                tween(op).to(0.3, { opacity: 0 }).call(() => h.destroy()).start();
            }
            this.moveObstacles(dt);
            this.fillSpawns();
            this.checkHits();
            if (this.morphT < 1) { this.morphT = Math.min(1, this.morphT + dt / T.morph); this.drawBall(); }
        } else if (this.phase === 'dying') {
            this.dyingT += dt;
            if (this.dyingT >= T.deathDelay) this.endRound();
        }
        this.ballNode.setPosition(this.bx, this.ballY);
        this.drawObstacles();
    }

    private moveObstacles(dt: number): void {
        const target = this.fixedSpeed ?? tierSpeed(this.score);
        if (this.speed < target) this.speed = Math.min(target, this.speed + T.accel * dt);
        else this.speed = target;
        const v = this.speed * this.U;
        for (const o of this.obs) {
            o.y -= v * dt;
            o.t += dt;
            if (o.optional) o.angle += o.spin * dt;
            if (o.kind === 'slide') o.offset += o.spin * T.slideSpeed * this.U * dt;
            if (o.kind === 'beads') o.offset += o.spin * T.beadSpeed * this.U * dt;
            if (o.done && o.fade > 0.35) o.fade = Math.max(0.35, o.fade - dt * 3);
            // a required obstacle below the ball without its touch (should not happen): skip its colour slot
            if (!o.done && !o.optional && o.y + o.half < this.ballY - T.ballR * this.U - 4 * this.U) {
                this.hits++; o.done = true;
                this.drawBall();
            }
        }
        this.obs = this.obs.filter((o) => o.y + o.half > -this.H / 2 - 60 * this.U);
        for (const st of this.stars) { st.y -= v * dt; st.t += dt; }
        this.stars = this.stars.filter((st) => st.y > -this.H / 2 - 40 * this.U);
    }

    // ---------------------------------------------------------------- spawning

    private fillSpawns(): void {
        const U = this.U;
        for (let guard = 0; guard < 4; guard++) {
            const last = this.obs[this.obs.length - 1];
            const gap = tierGap(this.score) * U;
            const lastTop = last ? last.y + last.half : this.top + 40 * U - gap;
            if (lastTop > this.H / 2 + 80 * U) return;            // enough queued above the screen
            this.spawn(lastTop + gap, gap);
        }
    }

    private pickKind(tier: Tier): Kind {
        const kinds = this.onlyKinds.length ? this.onlyKinds : tier.kinds;
        return kinds[rand(kinds.length)];
    }

    /** n lengths summing to len, each >= min. */
    private lengths(n: number, len: number, min: number): number[] {
        if (n * min >= len) return Array.from({ length: n }, () => len / n);
        const w = Array.from({ length: n }, () => 0.4 + Math.random());
        const sum = w.reduce((s, x) => s + x, 0);
        return w.map((x) => min + (len - n * min) * x / sum);
    }
    /** n colours, the needed one at a random place, never two equal neighbours (wrap: also first/last). */
    private barColors(n: number, need: number, wrap = false): number[] {
        const m = rand(n);
        const out: number[] = [];
        for (let i = 0; i < n; i++) {
            if (i === m) { out.push(need); continue; }
            const bad = [need, out[i - 1]];
            if (i === m - 1) bad.push(need);
            if (wrap && i === n - 1) bad.push(out[0]);
            const ch = ALL_COLS.filter((c) => !bad.includes(c));
            out.push(ch.length ? ch[rand(ch.length)] : (need + 1) % NCOL);
        }
        return out;
    }

    private spawn(bottomY: number, gap: number): void {
        const { U, W } = this;
        const tier = tierFor(this.score);
        const kind = this.pickKind(tier);
        const n = tier.segs[rand(tier.segs.length)];
        const optional = OPTIONAL_KINDS.includes(kind);
        const need = optional ? -1 : this.seqAt(this.planned);
        const o: Obs = {
            kind, optional, x: 0, y: 0, half: 0, cols: [], lens: [], angle: 0, spin: 0, t: 0, amps: [], period: 1, offset: 0,
            removed: new Set<number>(), need: 1, done: false, fade: 1,
        };
        const barLen = W + 20 * U;
        const stretch = (kind === 'bar' || kind === 'diag')
            && (this.forceStretch || (tier.stretch && !this.onlyKinds.length && Math.random() < T.stretchChance));
        const ampMax = stretch ? between(T.stretchAmp[0], T.stretchAmp[1]) * U : 0;
        if (kind === 'bar') {
            o.lens = this.lengths(n, barLen, T.minPiece * U + 2 * ampMax);
            o.cols = this.barColors(n, need);
            o.half = T.barT * U / 2;
        } else if (kind === 'slide') {
            o.lens = this.lengths(n, W, T.minPiece * U);
            o.cols = this.barColors(n, need, true);
            o.spin = Math.random() < 0.5 ? -1 : 1;
            o.offset = Math.random() * W;
            o.half = T.barT * U / 2;
        } else if (kind === 'diag') {
            const deg = between(T.diagMin, T.diagMax) * (Math.random() < 0.5 ? -1 : 1);
            o.angle = deg * Math.PI / 180;
            const L = W / Math.cos(o.angle) + 60 * U;
            o.lens = this.lengths(n, L, (T.minPiece * U + 2 * ampMax) / Math.cos(o.angle));
            o.cols = this.barColors(n, need);
            o.half = Math.abs(Math.sin(o.angle)) * L / 2 + T.barT * U / 2;
        } else {
            // optional shapes: 80 % wide, off-centre so one side keeps a 20 % gap
            // 4 different colours from the whole palette, always including the ring colour the ball will have there
            const ringThere = this.seqAt(this.planned);
            const k = (kind === 'tri' || kind === 'pin') ? 3 : 4;
            const set = () => shuffle([ringThere, ...shuffle(ALL_COLS.filter((c) => c !== ringThere)).slice(0, k - 1)]);
            o.cols = set();
            // two rings (nested / side by side): 4 colours each, both with the ring colour
            if (kind === 'eight' || kind === 'rings2') o.cols.push(...set());
            if (kind === 'rings2') o.need = 2;
            // pentagon: 5 edges from 4 colours, the 5th never like its two neighbours (edge 4 and edge 1)
            if (kind === 'penta') o.cols.push(o.cols[1 + rand(2)]);
            o.angle = Math.random() * Math.PI * 2;
            const spin = { plus: T.plusSpin, ring: T.ringSpin, tri: T.triSpin, penta: T.pentaSpin, pin: T.pinSpin, square: T.squareSpin }[kind as 'plus'] ?? T.ringSpin;
            o.spin = spin * tier.spin * (Math.random() < 0.5 ? -1 : 1);
            o.x = (Math.random() < 0.5 ? -1 : 1) * T.shapeShift * W;
            o.half = T.shapeSize * W / 2;
            if (kind === 'eight') o.half = T.eightR * W;
            if (kind === 'beads') {
                // I: a wavy row of beads across the whole width, sliding sideways and wrapping (like the sliding bar);
                // no two equal neighbours, the ring colour several times
                const n = Math.max(4, Math.round(W / (T.beadGap * U)));
                const cols: number[] = [];
                for (let i = 0; i < n; i++) {
                    const bad = [cols[i - 1], i === n - 1 ? cols[0] : -1];
                    const want = i % 3 === 0 && !bad.includes(ringThere);
                    const ch = ALL_COLS.filter((c) => !bad.includes(c));
                    cols.push(want ? ringThere : ch[rand(ch.length)]);
                }
                o.cols = cols;
                o.x = 0;
                o.spin = Math.random() < 0.5 ? -1 : 1;
                o.offset = Math.random() * W;
                o.half = (T.beadWave + T.beadR) * U;
            }
        }
        if (stretch) {
            // each inner border moves by up to ampMax, never making a piece narrower than minPiece
            const minW = T.minPiece * U / (kind === 'diag' ? Math.cos(o.angle) : 1);
            for (let i = 1; i < o.lens.length; i++) {
                o.amps.push(Math.max(0, Math.min(ampMax, (Math.min(o.lens[i - 1], o.lens[i]) - minW) / 2)));
            }
            o.period = between(T.stretchPeriod[0], T.stretchPeriod[1]);
            o.t = Math.random() * o.period;
        }
        o.y = bottomY + o.half;
        if (!optional) this.planned++;
        // a star in the free space below the obstacle (from the tier that allows stars, never before the first one)
        if (this.spawned > 0 && tier.stars && Math.random() < T.starChance) {
            const m = (T.starR + 14) * U;
            this.stars.push({ x: between(-W / 2 + m, W / 2 - m), y: bottomY - gap / 2, t: Math.random() * 3 });
        }
        this.spawned++;
        this.obs.push(o);
    }

    /** Optional shapes: arm length of the plus / centre-line radius of the ring (outer edge = 40 % of the width). */
    private shapeR(o: Obs): number {
        const h = (o.kind === 'plus' || o.kind === 'pin' ? T.plusT : o.kind === 'ring' || o.kind === 'rings2' ? T.ringT : T.polyT) * this.U / 2;
        return T.shapeSize * this.W / 2 - h;
    }

    /** Piece lengths right now: stretching obstacles move each inner border back and forth (neighbours opposite). */
    private curLens(o: Obs): number[] {
        if (!o.amps.length) return o.lens;
        const w = Math.PI * 2 * o.t / o.period;
        const off = o.amps.map((a, i) => a * Math.sin(w + i * Math.PI));
        return o.lens.map((l, i) => l + (off[i] ?? 0) - (i > 0 ? off[i - 1] : 0));
    }

    /** Touchable pieces of an obstacle right now (removed ones excluded), root coordinates. */
    private pieces(o: Obs): Piece[] {
        const { U, W } = this;
        const out: Piece[] = [];
        const hb = T.barT * U / 2;
        if (o.kind === 'bar') {
            let x = -W / 2 - 10 * U;
            this.curLens(o).forEach((l, i) => { if (!o.removed.has(i)) out.push(piece(i, o.cols[i], hb, x, o.y, x + l, o.y)); x += l; });
        } else if (o.kind === 'slide') {
            // the pattern (sum = W) repeats; draw the copies that overlap the screen
            const start = -W / 2 + (((o.offset % W) + W) % W) - W;
            for (let rep = 0; rep < 3; rep++) {
                let x = start + rep * W;
                o.lens.forEach((l, i) => {
                    const a = Math.max(x, -W / 2 - 10 * U), b = Math.min(x + l, W / 2 + 10 * U);
                    if (b > a && !o.removed.has(i)) out.push(piece(i, o.cols[i], hb, a, o.y, b, o.y));
                    x += l;
                });
            }
        } else if (o.kind === 'diag') {
            const L = o.lens.reduce((s, l) => s + l, 0);
            const dx = Math.cos(o.angle), dy = Math.sin(o.angle);
            let u = -L / 2;
            this.curLens(o).forEach((l, i) => {
                if (!o.removed.has(i)) out.push(piece(i, o.cols[i], hb, u * dx, o.y + u * dy, (u + l) * dx, o.y + (u + l) * dy));
                u += l;
            });
        } else if (o.kind === 'plus') {
            const L = this.shapeR(o), r0 = T.plusHub * U;
            for (let k = 0; k < 4; k++) {
                if (o.removed.has(k)) continue;
                const a = o.angle + k * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a);
                out.push(piece(k, o.cols[k], T.plusT * U / 2, o.x + dx * r0, o.y + dy * r0, o.x + dx * L, o.y + dy * L));
            }
        } else if (o.kind === 'tri' || o.kind === 'penta' || o.kind === 'square') {
            // regular polygon, one piece per edge (corners at radius R)
            const R = this.shapeR(o), n = o.kind === 'tri' ? 3 : o.kind === 'square' ? 4 : 5;
            const vx = (k: number) => o.x + Math.cos(o.angle + k * Math.PI * 2 / n) * R;
            const vy = (k: number) => o.y + Math.sin(o.angle + k * Math.PI * 2 / n) * R;
            for (let k = 0; k < n; k++) {
                if (!o.removed.has(k)) out.push(piece(k, o.cols[k], T.polyT * U / 2, vx(k), vy(k), vx(k + 1), vy(k + 1)));
            }
        } else if (o.kind === 'pin') {
            // pinwheel: 3 blades from the hub, each tip bent back (two pieces with the same id = one blade)
            const L = this.shapeR(o), r0 = T.plusHub * U, kink = L * (1 - T.pinTip);
            for (let k = 0; k < 3; k++) {
                if (o.removed.has(k)) continue;
                const a = o.angle + k * Math.PI * 2 / 3, b = a - Math.sign(o.spin || 1) * T.pinBend;
                const mx = o.x + Math.cos(a) * kink, my = o.y + Math.sin(a) * kink;
                const h = T.plusT * U / 2;
                out.push(piece(k, o.cols[k], h, o.x + Math.cos(a) * r0, o.y + Math.sin(a) * r0, mx, my));
                out.push(piece(k, o.cols[k], h, mx, my, o.x + Math.cos(b) * L, o.y + Math.sin(b) * L));
            }
        } else if (o.kind === 'beads') {
            // bead = a zero-length piece (distance to its centre); the row repeats every W and wraps
            const n = o.cols.length, step = W / n, r = T.beadR * U;
            const start = -W / 2 + (((o.offset % W) + W) % W) - W;
            for (let rep = 0; rep < 3; rep++) {
                for (let i = 0; i < n; i++) {
                    const x = start + rep * W + (i + 0.5) * step;
                    if (x < -W / 2 - r || x > W / 2 + r || o.removed.has(i)) continue;
                    const y = o.y + Math.sin(o.angle + x / (W / 2) * Math.PI) * T.beadWave * U;
                    out.push(piece(i, o.cols[i], r, x, y, x, y));
                }
            }
        } else {
            // ring (E); rings2 (F) = + an inner ring spinning the other way; eight (J) = two rings side by side, opposite spins
            const ring = (cx: number, R: number, ang: number, id0: number, c0: number) => {
                for (let k = 0; k < 4; k++) {
                    if (o.removed.has(id0 + k)) continue;
                    const a0 = ang + k * Math.PI / 2 + T.ringGap, a1 = a0 + Math.PI / 2 - 2 * T.ringGap;
                    out.push({ id: id0 + k, c: o.cols[c0 + k], h: T.ringT * U / 2, arc: true, x1: 0, y1: 0, x2: 0, y2: 0, cx, cy: o.y, R, a0, a1 });
                }
            };
            if (o.kind === 'eight') {
                const R = T.eightR * W - T.ringT * U / 2, d = T.eightR * W;
                ring(o.x - d, R, o.angle, 0, 0);
                ring(o.x + d, R, -o.angle + Math.PI / 4, 4, 4);
            } else {
                const R = this.shapeR(o);
                ring(o.x, R, o.angle, 0, 0);
                if (o.kind === 'rings2') ring(o.x, R * T.ringsInner, -1.3 * o.angle + Math.PI / 4, 4, 4);
            }
        }
        return out;
    }

    // ---------------------------------------------------------------- touching

    /** Distance from (px, py) to the piece's centre line. */
    private dist(p: Piece, px: number, py: number): number {
        if (p.arc) {
            const ang = Math.atan2(py - p.cy, px - p.cx);
            const span = normAngle(p.a1 - p.a0), rel = normAngle(ang - p.a0);
            if (rel <= span) return Math.abs(Math.hypot(px - p.cx, py - p.cy) - p.R);
            const e = (a: number) => Math.hypot(px - (p.cx + Math.cos(a) * p.R), py - (p.cy + Math.sin(a) * p.R));
            return Math.min(e(p.a0), e(p.a1));
        }
        const vx = p.x2 - p.x1, vy = p.y2 - p.y1;
        const L2 = vx * vx + vy * vy;
        const t = L2 > 0 ? Math.max(0, Math.min(1, ((px - p.x1) * vx + (py - p.y1) * vy) / L2)) : 0;
        return Math.hypot(px - (p.x1 + vx * t), py - (p.y1 + vy * t));
    }

    /** The piece nearest to the ball centre decides (a ball on a border belongs to the side its centre is on). */
    private checkHits(): void {
        const r = T.ballR * this.U, px = this.bx, py = this.ballY;
        let best: { o: Obs; p: Piece; d: number } | null = null;
        for (const o of this.obs) {
            if (o.done) continue;
            if (o.y - o.half > py + r + 2 || o.y + o.half < py - r - 2) continue;
            for (const p of this.pieces(o)) {
                const d = this.dist(p, px, py);
                if (d <= r + p.h && (!best || d - p.h < best.d)) best = { o, p, d: d - p.h };
            }
        }
        // stars (+2), never under an obstacle so they cannot hide a wrong colour
        for (const st of this.stars) {
            if (Math.hypot(st.x - px, st.y - py) <= r + T.starR * this.U * 0.8) { this.takeStar(st); break; }
        }
        if (!best) return;
        if (best.p.c === this.ringColor() || this.ctx.info.devMode) this.onCorrect(best.o, best.p);      // developer mode: any colour
        else this.die(best.p);
    }

    private takeStar(st: Star): void {
        this.stars = this.stars.filter((x) => x !== st);
        this.setScore(this.score + T.starPoints);
        this.bumpScore();
        this.play('star');
        const U = this.U;
        for (let i = 0; i < 10; i++) this.shard(st.x, st.y, 6 + Math.random() * 5, C.yellow, between(30, 80), (Math.PI * 2 * i) / 10, 0.4, true);
        for (let i = 0; i < 6; i++) this.shard(st.x, st.y, 3, C.white, between(40, 90), Math.random() * Math.PI * 2, 0.35, false);
        this.popText(`+${T.starPoints}`, st.x + (st.x > 0 ? -44 : 44) * U, st.y + 20 * U);
    }

    private bumpScore(): void {
        this.scoreLabel.node.setScale(1.15, 1.15, 1);
        tween(this.scoreLabel.node).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
    }

    private onCorrect(o: Obs, p: Piece): void {
        const U = this.U;
        o.removed.add(p.id);
        o.need--;
        o.done = o.need <= 0;        // one touch per obstacle (rings2: two); an optional shape fades, the rest of a bar is passed
        if (!o.optional) {
            // only required obstacles move the colours on: the core grows into the ring
            this.prevRing = this.ringColor();
            this.hits++;
            this.morphT = 0;
            this.drawBall();
        }
        this.setScore(this.score + 1);
        this.bumpScore();
        this.play(`hit_${this.score % 5}` as SoundName);
        this.explodePiece(p);
        this.popText('+1', this.bx + (this.bx > 0 ? -50 : 50) * U, this.ballY + 40 * U);
    }

    private setScore(s: number): void {
        this.score = s;
        this.scoreLabel.string = String(s);
        this.scoreShadow.string = String(s);
    }

    // ---------------------------------------------------------------- effects

    /** Shards in the piece colour, scattered along the piece, flying out and fading (~0.45 s). */
    private explodePiece(p: Piece): void {
        const U = this.U;
        const col = PALETTE[p.c];
        const count = 14;
        for (let i = 0; i < count; i++) {
            let x: number, y: number;
            if (p.arc) {
                const a = p.a0 + (p.a1 - p.a0) * Math.random();
                x = p.cx + Math.cos(a) * p.R; y = p.cy + Math.sin(a) * p.R;
            } else {
                const t = Math.random();
                x = p.x1 + (p.x2 - p.x1) * t; y = p.y1 + (p.y2 - p.y1) * t;
                if (Math.abs(x) > this.W / 2) x = Math.sign(x) * (this.W / 2 - 10 * U);
            }
            this.shard(x, y, 8 + Math.random() * 12, col, between(30, 110), Math.random() * Math.PI * 2, 0.45, true);
        }
        for (let i = 0; i < 8; i++) {
            const t = Math.random();
            const a = p.a0 + (p.a1 - p.a0) * t;
            const x = p.arc ? p.cx + Math.cos(a) * p.R : p.x1 + (p.x2 - p.x1) * t;
            const y = p.arc ? p.cy + Math.sin(a) * p.R : p.y1 + (p.y2 - p.y1) * t;
            this.shard(Math.max(-this.W / 2, Math.min(this.W / 2, x)), y, 4, new Color(255, 244, 194, 255), between(40, 100), Math.random() * Math.PI * 2, 0.35, false);
        }
    }

    private shard(x: number, y: number, size: number, col: Color, dist: number, a: number, life: number, outline: boolean): void {
        const U = this.U, s = size * U;
        const n = makeNode('shard', this.fx, s, s);
        const g = n.addComponent(Graphics);
        g.fillColor = col;
        if (Math.random() < 0.5) g.rect(-s / 2, -s * 0.3, s, s * 0.6);
        else { g.moveTo(-s / 2, -s / 2); g.lineTo(s / 2, -s / 3); g.lineTo(0, s / 2); g.close(); }
        g.fill();
        if (outline) { g.strokeColor = C.ink; g.lineWidth = 2 * U; g.stroke(); }
        n.setPosition(x, y);
        n.angle = Math.random() * 360;
        const d = dist * U;
        const op = n.addComponent(UIOpacity);
        tween(n).to(life, { position: new Vec3(x + Math.cos(a) * d, y + Math.sin(a) * d - 20 * U), angle: n.angle + between(-360, 360) }, { easing: 'quadOut' }).start();
        tween(op).delay(life * 0.5).to(life * 0.5, { opacity: 0 }).call(() => n.destroy()).start();
    }

    private popText(s: string, x: number, y: number): void {
        const U = this.U;
        const sh = makeText(this.fx, s, Math.round(30 * U), C.ink, 'xb');
        const l = makeText(this.fx, s, Math.round(30 * U), C.yellow, 'xb');
        sh.node.setPosition(x, y - 3 * U); l.node.setPosition(x, y);
        for (const node of [sh.node, l.node]) {
            const op = node.addComponent(UIOpacity);
            tween(node).by(0.55, { position: new Vec3(0, 40 * U, 0) }, { easing: 'quadOut' }).start();
            tween(op).delay(0.25).to(0.3, { opacity: 0 }).call(() => node.destroy()).start();
        }
    }

    // ---------------------------------------------------------------- death & result

    /** Wrong colour (design artboard 4): the ball explodes, pink screen edge, shake, "Wrong colour!". */
    private die(p: Piece): void {
        this.phase = 'dying';
        this.dyingT = 0;
        this.play('explode');
        const { U, W, H } = this;
        const x = this.bx, y = this.ballY;
        const ring = PALETTE[this.ringColor()], core = PALETTE[this.coreColor()];
        this.ballNode.active = false;
        this.hintNode?.destroy(); this.hintNode = null;
        for (let i = 0; i < 16; i++) this.shard(x, y, 9 + Math.random() * 9, ring, between(60, 140), (Math.PI * 2 * i) / 16 + Math.random() * 0.4, 0.75, true);
        for (let i = 0; i < 7; i++) this.shard(x, y, 6 + Math.random() * 5, core, between(30, 80), Math.random() * Math.PI * 2, 0.7, true);
        for (let i = 0; i < 10; i++) this.shard(x, y, 3 + Math.random() * 3, C.white, between(70, 150), Math.random() * Math.PI * 2, 0.55, false);
        // white shock ring
        const sr = makeNode('shock', this.fx, 80 * U, 80 * U);
        sr.setPosition(x, y);
        const sg = sr.addComponent(Graphics);
        sg.strokeColor = new Color(255, 255, 255, 200); sg.lineWidth = 3 * U; sg.circle(0, 0, 26 * U); sg.stroke();
        const sop = sr.addComponent(UIOpacity);
        tween(sr).to(0.4, { scale: new Vec3(2.6, 2.6, 1) }, { easing: 'quadOut' }).start();
        tween(sop).to(0.4, { opacity: 0 }).call(() => sr.destroy()).start();
        // the wrong piece flashes white once
        const pf = makeNode('pieceFlash', this.fx, W, H);
        const pg = pf.addComponent(Graphics);
        this.drawPiece(pg, p, new Color(255, 255, 255, 220), new Color(255, 255, 255, 0), 1);
        const pop = pf.addComponent(UIOpacity);
        tween(pop).to(0.3, { opacity: 0 }).call(() => pf.destroy()).start();
        // pink screen edge
        const edge = makeNode('edge', this.fx, W, H);
        const eg = edge.addComponent(Graphics);
        eg.strokeColor = new Color(255, 77, 141, 150); eg.lineWidth = 10 * U; eg.rect(-W / 2 + 5 * U, -H / 2 + 5 * U, W - 10 * U, H - 10 * U); eg.stroke();
        const eop = edge.addComponent(UIOpacity);
        tween(eop).delay(0.35).to(0.4, { opacity: 0 }).start();
        // "Wrong colour!" bubble
        const bub = makeNode('bubble', this.fx);
        bub.setPosition(Math.max(-W / 2 + 110 * U, Math.min(W / 2 - 110 * U, x + (x > 0 ? -70 : 70) * U)), y + 70 * U);
        bub.angle = 4;
        const bg = bub.addComponent(Graphics);
        const bl = makeText(bub, this.ctx.t('wrong'), Math.round(26 * U), C.dark, 'xb');
        const drawBub = () => {
            if (!bl.isValid) return;
            const w = bl.node.getComponent(UITransform)!.width + 32 * U, h = 48 * U;
            bg.clear();
            bg.fillColor = C.ink; bg.roundRect(-w / 2, -h / 2 - 4 * U, w, h, 14 * U); bg.fill();
            bg.fillColor = C.white; bg.strokeColor = C.ink; bg.lineWidth = 3 * U;
            bg.roundRect(-w / 2, -h / 2, w, h, 14 * U); bg.fill(); bg.stroke();
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, drawBub);
        drawBub();
        bub.setScale(0.5, 0.5, 1);
        tween(bub).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        // shake
        const root = this.ctx.root;
        const p0 = root.position.clone();
        tween(root).to(0.04, { position: new Vec3(p0.x + 8 * U, p0.y) }).to(0.04, { position: new Vec3(p0.x - 8 * U, p0.y) })
            .to(0.04, { position: new Vec3(p0.x + 4 * U, p0.y) }).to(0.04, { position: p0 }).start();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.moves,
            extra: { obstacles: this.spawned, colourChanges: this.hits, speed: this.speed },
        });
        this.showResult(outcome);
    }

    /** Result (design artboard 5, common layout): GAME OVER, score, new best, best, unlock progress, rank, buttons. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        const { U, W } = this;
        const { n, g } = this.newOverlay('result', 215);
        n.setScale(0.92, 0.92, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

        const rows: [string, string][] = [];
        const notes: string[] = [];
        rows.push([this.ctx.t('yourBest'), String(o.best)]);
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(this.ctx.t('unlocked', { game: name })));
            else if (o.progressText) notes.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), `#${o.rank}`]);
        } else notes.push(this.ctx.t('trialNote'));

        const cw = W - 48 * U;
        const ch = (232 + rows.length * 34 + notes.length * 30 + (o.newBest && !o.trial ? 0 : -10)) * U;
        const cTop = this.top - 120 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2, cTop - ch - 8 * U, cw, ch, 26 * U); g.fill();
        g.fillColor = C.card; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(-cw / 2, cTop - ch, cw, ch, 26 * U); g.fill(); g.stroke();

        let y = cTop - 38 * U;
        makeText(n, this.ctx.t('gameOver'), Math.round(16 * U), C.muted, 'sb').node.setPosition(0, y);
        y -= 66 * U;
        makeText(n, String(o.score), Math.round(96 * U), C.ink, 'xb').node.setPosition(0, y - 6 * U);
        makeText(n, String(o.score), Math.round(96 * U), C.text, 'xb').node.setPosition(0, y);
        y -= 64 * U;
        if (o.newBest && !o.trial) {
            const b = makeNode('badge', n);
            b.setPosition(0, y); b.angle = 3;
            const bg = b.addComponent(Graphics);
            const bl = makeText(b, this.ctx.t('newBest'), Math.round(15 * U), C.dark, 'xb');
            const draw = () => {
                if (!bl.isValid) return;
                const w = bl.node.getComponent(UITransform)!.width + 28 * U, h = 30 * U;
                bg.clear(); bg.fillColor = C.yellow; bg.strokeColor = C.ink; bg.lineWidth = 2 * U;
                bg.roundRect(-w / 2, -h / 2, w, h, 12 * U); bg.fill(); bg.stroke();
            };
            bl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            y -= 44 * U;
        } else y -= 10 * U;
        const rw = cw - 44 * U;
        for (const [k, v] of rows) {
            makeText(n, k, Math.round(15 * U), C.soft, 'sb', rw, HorizontalTextAlignment.LEFT).node.setPosition(0, y);
            makeText(n, v, Math.round(15 * U), C.text, 'xb', rw, HorizontalTextAlignment.RIGHT).node.setPosition(0, y);
            y -= 34 * U;
        }
        for (const s of notes) {
            makeText(n, s, Math.round(13 * U), C.muted, 'rg', rw).node.setPosition(0, y);
            y -= 30 * U;
        }

        const bw = W - 48 * U;
        const by = Math.min(cTop - ch - 70 * U, this.bottom + 170 * U);
        if (o.trial) this.button(n, this.ctx.t('trialAgain'), 0, by, bw, 60 * U, true, () => this.ctx.requestTrialAgain(), 'ad', 18);
        else this.button(n, this.ctx.t('again'), 0, by, bw, 60 * U, true, () => this.ctx.requestRestart(), 'retry', 21);
        this.button(n, this.ctx.t('toMap'), 0, by - 76 * U, bw, 52 * U, false, () => this.ctx.requestExit(), 'map', 17);
    }

    /** Design button: flat fill, dark outline, thick bottom edge. Primary = yellow, secondary = dark card. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, primary: boolean,
        onTap: () => void, icon: BtnIcon, fontSize: number): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const face = makeNode('face', n, w, h);
        const g = n.addComponent(Graphics);
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2 - 5 * U, w, h, 18 * U); g.fill();
        const fg = face.addComponent(Graphics);
        fg.fillColor = primary ? C.yellow : C.card; fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
        fg.roundRect(-w / 2, -h / 2, w, h, 18 * U); fg.fill(); fg.stroke();
        const tc = primary ? C.dark : C.text;
        const lbl = makeText(face, s, Math.round(fontSize * U), tc, primary ? 'xb' : 'sb');
        addBtnIcon(lbl, icon, Math.round(fontSize * 0.9 * U), tc);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(0, -4 * U));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, () => { face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }

    // ---------------------------------------------------------------- drawing

    /** Thick line with a dark outline (bars, arms). `sep` shortens the colour so neighbours show a dark seam. */
    private thickLine(g: Graphics, x1: number, y1: number, x2: number, y2: number, h: number, col: Color, ink: Color,
        sep = true, o = T.outline * this.U, round = false): void {
        const L = Math.hypot(x2 - x1, y2 - y1);
        if (L < 1) return;
        const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        g.lineCap = round ? Graphics.LineCap.ROUND : Graphics.LineCap.BUTT;
        g.strokeColor = ink; g.lineWidth = 2 * h + 2 * o;
        g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        const s = sep ? o / 2 : 0;
        if (L <= 2 * s) return;
        g.strokeColor = col; g.lineWidth = 2 * h;
        g.moveTo(x1 + ux * s, y1 + uy * s); g.lineTo(x2 - ux * s, y2 - uy * s); g.stroke();
    }

    private drawPiece(g: Graphics, p: Piece, col: Color, ink: Color, alpha: number): void {
        const U = this.U, o = T.outline * U;
        const c = alpha < 1 ? withAlpha(col, alpha) : col;
        const k = alpha < 1 ? withAlpha(ink, alpha) : ink;
        if (p.arc) {
            g.lineCap = Graphics.LineCap.BUTT;
            const arc = (a0: number, a1: number, w: number, color: Color) => {
                g.strokeColor = color; g.lineWidth = w;
                g.moveTo(p.cx + Math.cos(a0) * p.R, p.cy + Math.sin(a0) * p.R);
                g.arc(p.cx, p.cy, p.R, a0, a1, true);
                g.stroke();
            };
            const pad = o / p.R;
            arc(p.a0 - pad, p.a1 + pad, 2 * p.h + 2 * o, k);
            arc(p.a0, p.a1, 2 * p.h, c);
        } else if (p.x1 === p.x2 && p.y1 === p.y2) {
            g.fillColor = k; g.circle(p.x1, p.y1, p.h + o); g.fill();
            g.fillColor = c; g.circle(p.x1, p.y1, p.h); g.fill();
        } else {
            this.thickLine(g, p.x1, p.y1, p.x2, p.y2, p.h, c, k, true, o, false);
        }
    }

    private drawObstacles(): void {
        const g = this.obsG;
        g.clear();
        const U = this.U;
        for (const o of this.obs) {
            if (o.y - o.half > this.H / 2 + 20 * U || o.y + o.half < -this.H / 2 - 20 * U) continue;
            const alpha = o.optional ? o.fade : 1;
            for (const p of this.pieces(o)) this.drawPiece(g, p, PALETTE[p.c], C.ink, alpha);
            if (o.kind === 'plus' || o.kind === 'pin') {
                g.fillColor = withAlpha(C.ink, alpha); g.circle(o.x, o.y, (T.plusHub + 2) * U); g.fill();
                g.fillColor = withAlpha(C.line, alpha); g.circle(o.x, o.y, 6 * U); g.fill();
            }
        }
        for (const st of this.stars) this.drawStarShape(g, st);
    }

    /** Collectable star: yellow, dark outline, soft glow, slow spin and pulse. */
    private drawStarShape(g: Graphics, st: Star): void {
        const U = this.U;
        const R = T.starR * U * (1 + Math.sin(st.t * 5) * 0.08);
        g.fillColor = new Color(255, 210, 63, 40); g.circle(st.x, st.y, R * 1.55); g.fill();
        const rot = st.t * 1.2;
        const path = (rr: number) => {
            for (let i = 0; i < 10; i++) {
                const a = Math.PI / 2 + rot + i * Math.PI / 5, k = i % 2 ? rr * 0.48 : rr;
                const x = st.x + Math.cos(a) * k, y = st.y + Math.sin(a) * k;
                if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.close();
        };
        g.lineJoin = Graphics.LineJoin.ROUND;
        path(R); g.fillColor = C.yellow; g.fill();
        g.strokeColor = C.ink; g.lineWidth = 3 * U; g.stroke();
        g.fillColor = new Color(255, 255, 255, 150); g.circle(st.x - R * 0.18, st.y + R * 0.22, R * 0.14); g.fill();
    }

    /** Ball: outer ring colour, dark seam, core colour (design: 48 px, core 22 px, 3 px outline). */
    private drawBallShape(g: Graphics, x: number, y: number, R: number, r: number, o: number, ring: Color, core: Color): void {
        g.fillColor = C.ink; g.circle(x, y, R); g.fill();
        g.fillColor = ring; g.circle(x, y, R - o); g.fill();
        g.fillColor = C.ink; g.circle(x, y, r); g.fill();
        g.fillColor = core; g.circle(x, y, r - o); g.fill();
    }

    private drawBall(): void {
        const g = this.ballG;
        const U = this.U;
        const R = T.ballR * U, r = T.coreR * U, o = T.outline * U;
        g.clear();
        const ring = PALETTE[this.ringColor()], core = PALETTE[this.coreColor()];
        // glow + short light trail below (the ball "flies up")
        g.fillColor = withAlpha(ring, 0.22); g.circle(0, 0, R + 8 * U); g.fill();
        for (let i = 0; i < 4; i++) {
            g.fillColor = withAlpha(ring, 0.28 - i * 0.065);
            g.rect(-12 * U + i * 1.5 * U, -R - (i + 1) * 10 * U, 24 * U - i * 3 * U, 10 * U); g.fill();
        }
        if (this.morphT >= 1) { this.drawBallShape(g, 0, 0, R, r, o, ring, core); return; }
        // core grows into the ring, then the new core grows from the centre
        const k = this.morphT;
        const e = 1 - (1 - k) * (1 - k);
        g.fillColor = C.ink; g.circle(0, 0, R); g.fill();
        g.fillColor = PALETTE[this.prevRing]; g.circle(0, 0, R - o); g.fill();
        const rr = r + (R - r) * e;
        g.fillColor = C.ink; g.circle(0, 0, rr); g.fill();
        g.fillColor = ring; g.circle(0, 0, Math.max(0, rr - o)); g.fill();
        const nr = r * e;
        if (nr > o) {
            g.fillColor = C.ink; g.circle(0, 0, nr); g.fill();
            g.fillColor = core; g.circle(0, 0, nr - o); g.fill();
        }
    }
}

registerGame(NS, (ctx) => new BallColor(ctx));
