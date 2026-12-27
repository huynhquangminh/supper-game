import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    EventTouch, tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, Layout, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-05 – Xe Đôi (official name 2026-12-04, was "2Car"; see GAME-DESIGN.md next to this folder).
 *
 * Portrait road with 4 lanes: 2 on the left half, 2 on the right half (yellow double line in the middle).
 * The player drives BOTH cars: tap the left half -> left car switches lane, tap the right half -> right car switches.
 * Obstacles scroll towards the cars. Score: +1 per obstacle passed, star +1..+4 (random), cone -2, pothole -4 (user 2026-12-05; was -5 / -10) (cone and
 * pothole do not end the round), hitting any vehicle or a barrier ends the round (1 life).
 * From 50 (per level) an "oncoming traffic" stretch can appear on one half (warning sign "Đường hai chiều").
 * From 150 points: level 2 ("Lên trình!") – the left car turns around and drives down from the top; the difficulty
 * table starts again from the beginning.
 *
 * FONTS = the approved design canvas (CLAUDE.md "Font theo thiết kế"): Chakra Petch, own copies in fonts/ (SIL OFL).
 *   italic = BoldItalic 700: wordmark "Xe Đôi" (104 start screen), "Đâm xe!" (48), "Lên trình!" (52), result score (88)
 *   bold   = Bold 700: in-round score (56), "Cách chơi" (32), buttons (Chơi 24, Chơi lại 20, Về bản đồ / Cách chơi 18,
 *            Xem QC 16), pills (15–16), "HẾT VÁN" (18)
 *   semi   = SemiBold 600: tagline / small labels (13–15)
 *   body   = Medium 500: explanations (15)
 * Colours: road #1D2640, ink #0E1220, divider #FFC845, left car #FF6B3D, right car #2BC4E8.
 *
 * Dev (browser Preview): ?ccSpeed=2 (fixed s per screen), ?ccStart=150 (start score; >= 150 = level 2),
 *   ?ccRoad=night|day|sunset|country, ?ccCar=city|sport|super|formula (road look random per round; car model = the picked one).
 * Keyboard: A / ← = left car, D / → = right car.
 * All sizes are design px of a 390-wide screen, multiplied by U = width / 390. Origin = screen centre, y up.
 */
const NS = 'game-05';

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

// ---------------------------------------------------------------- tunables

const T = {
    carY: 110,            // centre of the bottom cars above the safe bottom (design px)
    carTopY: 137,         // level 2: centre of the left car below the safe top
    carW: 46, carH: 82,
    switchTime: 0.12,     // s to change lane (user-approved design)
    tilt: 12,             // degrees while changing lane
    hitInset: 4,          // hit boxes are smaller than the drawings (design px per side)
    level2At: 150,        // user 2026-11-22
    levelTime: 2.0,       // s of empty road while the left car turns around
    turnTime: 1.0,
    crashTime: 1.0,
    starEvery: [12, 18] as [number, number],
    crossEvery: [8, 12] as [number, number],   // s of road between two zebra crossings (decor only)
    zoneFrom: 50, zoneWarn: 1.5, zoneLen: 6, zoneCool: [20, 28] as [number, number], oncoming: 1.5,
    easyTime: 10, easyMul: 1.7,   // first 10 s of a round: road 1.7× slower, back to normal at 10 s (user 2026-12-04)
    blinkTime: 0.8, blinkMove: 0.45, blinkAt: 0.25,   // a blinking car starts blinking when 25 % into the screen
};

/** Difficulty table (user-approved 2026-11-22). speed = s for an obstacle to cross the screen. Same table again
 *  from 0 at level 2 (score - 150). */
type OKind = 'cone' | 'barrier' | 'potS' | 'potL' | 'moto' | 'car' | 'taxi' | 'truck' | 'bus';
const TIERS: { from: number; speed: number; gap: [number, number]; kinds: OKind[]; blinkTaxi: number; blinkCar: number }[] = [
    { from: 0, speed: 2.6, gap: [0.9, 1.2], kinds: ['cone', 'barrier', 'potS'], blinkTaxi: 0, blinkCar: 0 },
    { from: 10, speed: 2.4, gap: [0.85, 1.1], kinds: ['cone', 'barrier', 'potS', 'moto'], blinkTaxi: 0, blinkCar: 0 },
    { from: 20, speed: 2.2, gap: [0.8, 1.05], kinds: ['cone', 'barrier', 'potS', 'moto', 'car', 'taxi', 'potL'], blinkTaxi: 0, blinkCar: 0 },
    { from: 35, speed: 2.0, gap: [0.75, 1.0], kinds: ['cone', 'barrier', 'potS', 'moto', 'car', 'taxi', 'potL', 'truck'], blinkTaxi: 0.2, blinkCar: 0.1 },
    { from: 50, speed: 1.85, gap: [0.7, 0.95], kinds: ['cone', 'barrier', 'potS', 'moto', 'car', 'taxi', 'potL', 'truck', 'bus'], blinkTaxi: 0.2, blinkCar: 0.1 },
    { from: 80, speed: 1.7, gap: [0.65, 0.9], kinds: ['cone', 'barrier', 'potS', 'moto', 'car', 'taxi', 'potL', 'truck', 'bus'], blinkTaxi: 0.3, blinkCar: 0.2 },
    { from: 120, speed: 1.7, gap: [0.6, 0.85], kinds: ['cone', 'barrier', 'potS', 'moto', 'car', 'taxi', 'potL', 'truck', 'bus'], blinkTaxi: 0.3, blinkCar: 0.2 },
];
function tierIndex(s: number): number { let i = 0; TIERS.forEach((t, k) => { if (s >= t.from) i = k; }); return i; }
function tierSpeed(s: number): number {
    if (s < 120) return TIERS[tierIndex(s)].speed;
    return Math.max(1.4, 1.7 - 0.05 * (1 + Math.floor((s - 120) / 20)));
}
const WEIGHT: Record<OKind, number> = { cone: 3, barrier: 2, potS: 2, potL: 1.5, moto: 2, car: 3, taxi: 2, truck: 1.5, bus: 1 };

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#0E1220', GLASS = '#16203A', ROAD = '#1D2640', LANE = '#8FA3C7', PAPER = '#E9EDF5';
const CAR_L = '#FF6B3D', CAR_R = '#2BC4E8', YEL = '#FFC845', RED = '#E8384F', LIGHT = '#F6F8FC', MUTED = '#3A4560';

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Chạm nửa trái, nửa phải để đổi làn',
        tagline: 'HAI XE · HAI NỬA MÀN HÌNH', best: 'Kỷ lục {score}', bestCaps: 'KỶ LỤC {score}', play: 'Chơi', howTo: 'Cách chơi',
        tutLeft: 'Chạm nửa trái:\nxe trái đổi làn', tutRight: 'Chạm nửa phải:\nxe phải đổi làn', tutCardTitle: 'Mỗi xe chỉ có 2 làn của nó',
        tutLine1: 'Vượt qua mỗi vật cản: +1 · Ngôi sao: +1 đến +4', tutLine2: 'Chạm nón: −2 · Chạm ổ gà: −4', tutLine3: 'Đâm xe, rào chắn: hết ván',
        tutLine4: 'Xe nháy xi nhan sẽ chuyển làn!', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        crash: 'Đâm xe!', over: 'HẾT VÁN', trialOver: 'HẾT VÁN CHƠI THỬ', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn',
        rank: 'Hạng tạm thời (3 ngày)', changePick: 'Đổi xe', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!',
        watchAd: 'Xem QC', faster: 'Nhanh hơn!', oneway: 'Xe ngược chiều!', levelUp: 'Lên trình!', levelFlip: 'Xe trái quay đầu!', levelTag: 'LÊN TRÌNH',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Tap the left or right half to change lanes',
        tagline: 'TWO CARS · TWO HALVES', best: 'Best {score}', bestCaps: 'BEST {score}', play: 'Play', howTo: 'How to play',
        tutLeft: 'Tap left half:\nleft car switches lane', tutRight: 'Tap right half:\nright car switches lane', tutCardTitle: 'Each car has its own 2 lanes',
        tutLine1: 'Pass an obstacle: +1 · Star: +1 to +4', tutLine2: 'Cone: −2 · Pothole: −4', tutLine3: 'Hit a car or a barrier: game over',
        tutLine4: 'Blinking cars change lanes!', tapToStart: 'TAP TO START',
        crash: 'Crash!', over: 'GAME OVER', trialOver: 'TRIAL OVER', newBest: 'New best!', bestLine: 'Your best',
        rank: 'Temporary rank (3 days)', changePick: 'Change car', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!',
        watchAd: 'Watch ad', faster: 'Faster!', oneway: 'Oncoming traffic!', levelUp: 'Level up!', levelFlip: 'Left car turns around!', levelTag: 'LEVEL UP',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
/** ctx.storage key: car models opened with a rewarded ad (user 2026-12-06). */
const KEY_MODELS = 'models';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)
const SOUNDS = ['swish_l', 'swish_r', 'star', 'bump', 'crash', 'levelup', 'warn', 'button', 'engine', 'street', 'pass', 'uturn', 'music'] as const;
/** Engine hum loop volume while the cars drive (user 2026-11-24: "sound while the cars move"). */
const ENGINE_VOL = 0.45;   // louder engine (user 2026-12-04: more driving sound)
const STREET_VOL = 0.4;    // city ambience loop under the engine (2026-12-04)
const MUSIC_VOL = 0.28;    // background music (art-src/game-05/music.py, user 2026-12-06), follows the music switch
type SoundName = typeof SOUNDS[number];

// ---------------------------------------------------------------- fonts

type FontKind = 'italic' | 'bold' | 'semi' | 'body';
const FONTS: Record<FontKind, TTFFont | null> = { italic: null, bold: null, semi: null, body: null };
const FONT_FILES: Record<FontKind, string> = {
    italic: 'fonts/ChakraPetch-BoldItalic', bold: 'fonts/ChakraPetch-Bold', semi: 'fonts/ChakraPetch-SemiBold', body: 'fonts/ChakraPetch-Medium',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; l.isItalic = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = kind !== 'body'; l.isItalic = kind === 'italic'; }
}

// ---------------------------------------------------------------- vector sprites (same drawings as the design canvas)
// Coordinates are SVG-like (x right, y DOWN, origin top-left of the sprite box); drawSpr converts to Cocos.

type Sh =
    | { t: 'r'; x: number; y: number; w: number; h: number; r?: number; f?: string; s?: string; sw?: number }
    | { t: 'c'; x: number; y: number; r: number; f?: string; s?: string; sw?: number }
    | { t: 'e'; x: number; y: number; rx: number; ry: number; f?: string }
    | { t: 'p'; pts: number[]; f?: string; s?: string; sw?: number; open?: boolean };
interface Spr { w: number; h: number; sh: Sh[] }

function drawSpr(g: Graphics, spr: Spr, k: number, cx = 0, cy = 0): void {
    const X = (x: number) => cx + (x - spr.w / 2) * k;
    const Y = (y: number) => cy + (spr.h / 2 - y) * k;
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    for (const s of spr.sh) {
        if (s.t === 'r') {
            if (s.r) g.roundRect(X(s.x), Y(s.y + s.h), s.w * k, s.h * k, s.r * k);
            else g.rect(X(s.x), Y(s.y + s.h), s.w * k, s.h * k);
        } else if (s.t === 'c') g.circle(X(s.x), Y(s.y), s.r * k);
        else if (s.t === 'e') g.ellipse(X(s.x), Y(s.y), s.rx * k, s.ry * k);
        else {
            const p = s.pts;
            g.moveTo(X(p[0]), Y(p[1]));
            for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1]));
            if (!s.open) g.close();
        }
        if (s.f) { g.fillColor = col(s.f); g.fill(); }
        if ('s' in s && s.s) { g.lineWidth = (s.sw ?? 2) * k; g.strokeColor = col(s.s); g.stroke(); }
    }
}

const SHADOW = '#0E122059';
function carSpr(c: string, taxi = false): Spr {
    const sh: Sh[] = [
        { t: 'r', x: 7, y: 8, w: 36, h: 74, r: 12, f: SHADOW },
        { t: 'r', x: 1, y: 26, w: 7, h: 8, r: 2, f: c, s: INK, sw: 2 },
        { t: 'r', x: 38, y: 26, w: 7, h: 8, r: 2, f: c, s: INK, sw: 2 },
        { t: 'r', x: 5, y: 3, w: 36, h: 74, r: 12, f: c, s: INK, sw: 3 },
        { t: 'r', x: 20, y: 7, w: 6, h: 16, r: 2, f: '#FFFFFF73' },
        { t: 'p', pts: [10, 29, 16.5, 26.75, 23, 26, 29.5, 26.75, 36, 29, 34, 40, 12, 40], f: GLASS, s: INK, sw: 2 },
        { t: 'r', x: 12, y: 41, w: 22, h: 16, r: 4, f: '#FFFFFF38', s: INK, sw: 2 },
        { t: 'p', pts: [12, 58, 34, 58, 32, 66, 14, 66], f: GLASS, s: INK, sw: 2 },
        { t: 'r', x: 8, y: 5, w: 8, h: 5, r: 2, f: '#FFF3B0', s: INK, sw: 1 },
        { t: 'r', x: 30, y: 5, w: 8, h: 5, r: 2, f: '#FFF3B0', s: INK, sw: 1 },
        { t: 'r', x: 8, y: 71, w: 8, h: 4, r: 1.5, f: '#FF3B3B' },
        { t: 'r', x: 30, y: 71, w: 8, h: 4, r: 1.5, f: '#FF3B3B' },
    ];
    if (taxi) sh.push(
        { t: 'r', x: 14, y: 44, w: 18, h: 9, r: 2, f: '#FFFFFF', s: INK, sw: 2 },
        { t: 'r', x: 16, y: 46, w: 4, h: 5, f: INK }, { t: 'r', x: 24, y: 46, w: 4, h: 5, f: INK },
    );
    return { w: 46, h: 82, sh };
}
function blinkSpr(x: number): Spr {
    return { w: 46, h: 82, sh: [
        { t: 'c', x, y: 8, r: 7, f: '#FFB02059' },
        { t: 'c', x, y: 8, r: 3.5, f: '#FFB020', s: INK, sw: 1.5 },
        { t: 'c', x, y: 74, r: 3.5, f: '#FFB020', s: INK, sw: 1.5 },
    ] };
}
const TRUCK: Spr = { w: 50, h: 124, sh: [
    { t: 'r', x: 7, y: 8, w: 40, h: 116, r: 6, f: SHADOW },
    { t: 'r', x: 5, y: 3, w: 40, h: 30, r: 9, f: '#4C6EF5', s: INK, sw: 3 },
    { t: 'p', pts: [10, 14, 40, 14, 38, 24, 12, 24], f: GLASS, s: INK, sw: 2 },
    { t: 'r', x: 9, y: 5, w: 7, h: 4, r: 1.5, f: '#FFF3B0' }, { t: 'r', x: 34, y: 5, w: 7, h: 4, r: 1.5, f: '#FFF3B0' },
    { t: 'r', x: 3, y: 36, w: 44, h: 84, r: 4, f: '#EEF1F6', s: INK, sw: 3 },
    { t: 'r', x: 3, y: 70, w: 44, h: 10, f: '#FF8A1F', s: INK, sw: 2 },
    { t: 'r', x: 13, y: 40, w: 2, h: 76, f: '#C9D0DC' }, { t: 'r', x: 35, y: 40, w: 2, h: 76, f: '#C9D0DC' },
] };
const BUS: Spr = (() => {
    const sh: Sh[] = [
        { t: 'r', x: 7, y: 8, w: 40, h: 142, r: 8, f: SHADOW },
        { t: 'r', x: 3, y: 3, w: 44, h: 142, r: 9, f: '#F0F4F8' },
        { t: 'p', pts: [8, 8, 42, 8, 40, 24, 10, 24], f: GLASS, s: INK, sw: 2 },
        { t: 'r', x: 3, y: 28, w: 44, h: 7, f: '#2F9E8F' },
    ];
    for (let i = 0; i < 5; i++) sh.push({ t: 'r', x: 3, y: 36 + i * 20, w: 4, h: 14, r: 1, f: GLASS }, { t: 'r', x: 43, y: 36 + i * 20, w: 4, h: 14, r: 1, f: GLASS });
    sh.push(
        { t: 'r', x: 14, y: 48, w: 22, h: 16, r: 3, f: '#C9D3E6', s: INK, sw: 2 },
        { t: 'r', x: 14, y: 96, w: 22, h: 16, r: 3, f: '#C9D3E6', s: INK, sw: 2 },
        { t: 'r', x: 3, y: 128, w: 44, h: 7, f: '#2F9E8F' },
        { t: 'r', x: 8, y: 4, w: 7, h: 3, r: 1, f: '#FFF3B0' }, { t: 'r', x: 35, y: 4, w: 7, h: 3, r: 1, f: '#FFF3B0' },
        { t: 'r', x: 3, y: 3, w: 44, h: 142, r: 9, s: INK, sw: 3 },
    );
    return { w: 50, h: 150, sh };
})();
const MOTO: Spr = { w: 24, h: 54, sh: [
    { t: 'e', x: 13, y: 30, rx: 9, ry: 24, f: '#0E12204D' },
    { t: 'r', x: 9, y: 1, w: 6, h: 12, r: 3, f: '#2B2F3A', s: INK, sw: 2 },
    { t: 'r', x: 8, y: 10, w: 8, h: 34, r: 4, f: RED, s: INK, sw: 2.5 },
    { t: 'p', pts: [1, 15, 23, 15], s: INK, sw: 3, open: true },
    { t: 'r', x: 4, y: 20, w: 16, h: 14, r: 6, f: '#4C6EF5', s: INK, sw: 2 },
    { t: 'c', x: 12, y: 27, r: 7, f: '#FFFFFF', s: INK, sw: 2.5 },
    { t: 'r', x: 8, y: 23, w: 8, h: 4, r: 1.5, f: GLASS },
    { t: 'r', x: 9, y: 42, w: 6, h: 11, r: 3, f: '#2B2F3A', s: INK, sw: 2 },
    { t: 'r', x: 10, y: 2, w: 4, h: 3, r: 1, f: '#FFF3B0' },
] };
const CONE: Spr = { w: 42, h: 42, sh: [
    { t: 'r', x: 5, y: 7, w: 34, h: 34, r: 6, f: SHADOW },
    { t: 'r', x: 3, y: 3, w: 34, h: 34, r: 6, f: '#FF8A1F', s: INK, sw: 3 },
    { t: 'c', x: 20, y: 20, r: 11, f: '#FFFFFF', s: INK, sw: 2.5 },
    { t: 'c', x: 20, y: 20, r: 6, f: '#FF8A1F', s: INK, sw: 2.5 },
] };
const BARRIER: Spr = (() => {
    const sh: Sh[] = [
        { t: 'r', x: 4, y: 9, w: 80, h: 20, r: 4, f: SHADOW },
        { t: 'r', x: 8, y: 22, w: 10, h: 10, r: 2, f: '#5B6478', s: INK, sw: 2 },
        { t: 'r', x: 66, y: 22, w: 10, h: 10, r: 2, f: '#5B6478', s: INK, sw: 2 },
        { t: 'r', x: 2, y: 6, w: 80, h: 16, r: 3, f: '#FFFFFF' },
    ];
    const cl = (v: number) => Math.max(4, Math.min(80, v));
    for (let i = 0; i < 6; i++) {
        const o = i * 16;
        sh.push({ t: 'p', pts: [cl(8 + o), 6, cl(18 + o), 6, cl(10 + o), 22, cl(o), 22], f: RED });
    }
    sh.push({ t: 'r', x: 2, y: 6, w: 80, h: 16, r: 3, s: INK, sw: 3 },
        { t: 'c', x: 8, y: 3, r: 3, f: '#FFB020', s: INK, sw: 1.5 }, { t: 'c', x: 76, y: 3, r: 3, f: '#FFB020', s: INK, sw: 1.5 });
    return { w: 84, h: 34, sh };
})();
const POTHOLE: Spr = { w: 56, h: 44, sh: [
    { t: 'p', pts: [6, 20, 11, 8, 22, 4, 33, 6, 46, 5, 52, 15, 50, 28, 44, 38, 30, 41, 16, 39, 7, 31], f: '#33405F', s: INK, sw: 2.5 },
    { t: 'p', pts: [12, 21, 16, 12, 25, 9, 35, 11, 44, 11, 47, 19, 44, 29, 36, 34, 24, 35, 15, 31], f: '#070B16', s: INK, sw: 2 },
    { t: 'p', pts: [15, 26, 22, 29, 28, 30, 35, 28.5, 42, 24], s: '#1A2238', sw: 3, open: true },
    { t: 'p', pts: [6, 20, 0, 17], s: INK, sw: 2, open: true }, { t: 'p', pts: [52, 15, 57, 11], s: INK, sw: 2, open: true },
    { t: 'p', pts: [44, 38, 48, 44], s: INK, sw: 2, open: true }, { t: 'p', pts: [11, 8, 8, 2], s: INK, sw: 2, open: true },
    { t: 'c', x: 49, y: 35, r: 2, f: '#5B6A8C' }, { t: 'c', x: 4, y: 27, r: 1.6, f: '#5B6A8C' },
] };
const STAR: Spr = { w: 40, h: 40, sh: [
    { t: 'c', x: 20, y: 20, r: 18, f: '#FFD43B40' },
    { t: 'p', pts: [20, 4, 24.5, 14.5, 36, 15.5, 27.2, 23, 30, 34.5, 20, 28.5, 10, 34.5, 12.8, 23, 4, 15.5, 15.5, 14.5], f: '#FFD43B', s: INK, sw: 2.5 },
] };
const SIGN: Spr = { w: 56, h: 92, sh: [
    { t: 'r', x: 25, y: 46, w: 6, h: 42, f: '#C9D3E6', s: INK, sw: 2 },
    { t: 'e', x: 28, y: 89, rx: 12, ry: 3, f: '#0E122066' },
    { t: 'p', pts: [28, 2, 54, 48, 2, 48], f: INK, s: INK, sw: 5 },
    { t: 'p', pts: [28, 6, 50, 45, 6, 45], f: RED },
    { t: 'p', pts: [28, 14, 43.5, 41, 12.5, 41], f: YEL },
    { t: 'p', pts: [23, 38, 23, 26], s: INK, sw: 2.4, open: true }, { t: 'p', pts: [19.5, 29.5, 23, 25, 26.5, 29.5], s: INK, sw: 2.4, open: true },
    { t: 'p', pts: [33, 25, 33, 37], s: INK, sw: 2.4, open: true }, { t: 'p', pts: [29.5, 33.5, 33, 38, 36.5, 33.5], s: INK, sw: 2.4, open: true },
] };
const BURST: Spr = { w: 140, h: 140, sh: [
    { t: 'p', pts: [70, 4, 82, 46, 124, 22, 98, 60, 136, 74, 94, 84, 114, 126, 74, 98, 56, 136, 50, 94, 8, 112, 38, 76, 4, 52, 48, 50, 36, 10], f: '#FFD43B', s: INK, sw: 4 },
    { t: 'p', pts: [70, 34, 77, 58, 100, 48, 86, 68, 106, 78, 82, 82, 92, 104, 70, 90, 58, 108, 56, 86, 32, 92, 50, 74, 30, 60, 54, 60], f: '#FFFFFF' },
] };

interface KindInfo { spr: Spr; scale: number; factor: number; fatal: boolean; penalty: number; inset: number; vehicle: boolean }
const KINDS: Record<OKind, KindInfo> = {
    cone: { spr: CONE, scale: 1, factor: 1, fatal: false, penalty: 2, inset: 6, vehicle: false },
    barrier: { spr: BARRIER, scale: 1, factor: 1, fatal: true, penalty: 0, inset: 4, vehicle: false },
    potS: { spr: POTHOLE, scale: 1, factor: 1, fatal: false, penalty: 4, inset: 9, vehicle: false },
    potL: { spr: POTHOLE, scale: 1.4, factor: 1, fatal: false, penalty: 4, inset: 9, vehicle: false },
    moto: { spr: MOTO, scale: 1, factor: 0.88, fatal: true, penalty: 0, inset: 3, vehicle: true },
    car: { spr: carSpr('#8B7CF6'), scale: 1, factor: 0.8, fatal: true, penalty: 0, inset: 4, vehicle: true },
    taxi: { spr: carSpr('#FFC93C', true), scale: 1, factor: 0.8, fatal: true, penalty: 0, inset: 4, vehicle: true },
    truck: { spr: TRUCK, scale: 1, factor: 0.75, fatal: true, penalty: 0, inset: 4, vehicle: true },
    bus: { spr: BUS, scale: 1, factor: 0.72, fatal: true, penalty: 0, inset: 4, vehicle: true },
};
const CAR_GREY = carSpr('#9AA4B8');

// ---------------------------------------------------------------- player car models
// Redrawn 2026-12-06 (design art-src/game-05/cars_redesign.png, approved; generated from cars_redesign.py).
// Same 46 x 82 box (and hit box) for all; both cars of a round use the same model, each in its own colour c.
// city + sport are open; super + formula are the special ones, opened with 1 rewarded ad each.
type ModelId = 'city' | 'sport' | 'super' | 'formula';
const MODEL_IDS: ModelId[] = ['city', 'sport', 'super', 'formula'];
const FREE_MODELS: ModelId[] = ['city', 'sport'];
const SPECIAL_MODELS: ModelId[] = ['super', 'formula'];
function citySpr(c: string): Spr {
    return { w: 46, h: 82, sh: [
        { t: 'r', x: 7, y: 9, w: 36, h: 72, r: 13, f: '#0E122059' },
        { t: 'r', x: 1, y: 24, w: 7, h: 8, r: 2, f: c, s: '#0E1220', sw: 2 },
        { t: 'r', x: 38, y: 24, w: 7, h: 8, r: 2, f: c, s: '#0E1220', sw: 2 },
        { t: 'r', x: 5, y: 4, w: 36, h: 73, r: 13, f: c, s: '#0E1220', sw: 3 },
        { t: 'r', x: 18, y: 6, w: 10, h: 14, r: 3, f: '#FFFFFF59' },
        { t: 'p', pts: [10, 27, 23, 24, 36, 27, 34, 37, 12, 37], f: '#16203A', s: '#0E1220', sw: 2 },
        { t: 'r', x: 11, y: 38, w: 24, h: 22, r: 5, f: '#FFFFFF33', s: '#0E1220', sw: 2 },
        { t: 'r', x: 14, y: 42, w: 18, h: 2.5, r: 1, f: '#0E1220' },
        { t: 'r', x: 14, y: 49, w: 18, h: 2.5, r: 1, f: '#0E1220' },
        { t: 'r', x: 14, y: 56, w: 18, h: 2.5, r: 1, f: '#0E1220' },
        { t: 'p', pts: [12, 61, 34, 61, 32, 68, 14, 68], f: '#16203A', s: '#0E1220', sw: 2 },
        { t: 'c', x: 11, y: 9, r: 3.2, f: '#FFF3B0', s: '#0E1220', sw: 1 },
        { t: 'c', x: 35, y: 9, r: 3.2, f: '#FFF3B0', s: '#0E1220', sw: 1 },
        { t: 'r', x: 8, y: 72, w: 8, h: 3.5, r: 1.5, f: '#FF3B3B' },
        { t: 'r', x: 30, y: 72, w: 8, h: 3.5, r: 1.5, f: '#FF3B3B' },
    ] };
}
function sportSpr(c: string): Spr {
    return { w: 46, h: 82, sh: [
        { t: 'r', x: 7, y: 8, w: 36, h: 74, r: 15, f: '#0E122059' },
        { t: 'r', x: 2, y: 30, w: 6, h: 7, r: 2, f: c, s: '#0E1220', sw: 2 },
        { t: 'r', x: 38, y: 30, w: 6, h: 7, r: 2, f: c, s: '#0E1220', sw: 2 },
        { t: 'p', pts: [13, 3, 33, 3, 40, 13, 41, 71, 37, 79, 9, 79, 5, 71, 6, 13], f: c, s: '#0E1220', sw: 3 },
        { t: 'r', x: 18.5, y: 5, w: 3, h: 27, r: 1, f: '#FFFFFFA6' },
        { t: 'r', x: 24.5, y: 5, w: 3, h: 27, r: 1, f: '#FFFFFFA6' },
        { t: 'p', pts: [10, 34, 23, 31, 36, 34, 34, 46, 12, 46], f: '#16203A', s: '#0E1220', sw: 2 },
        { t: 'r', x: 13, y: 47, w: 20, h: 10, r: 4, f: '#FFFFFF33', s: '#0E1220', sw: 2 },
        { t: 'p', pts: [13, 58, 33, 58, 31, 66, 15, 66], f: '#16203A', s: '#0E1220', sw: 2 },
        { t: 'r', x: 7, y: 6, w: 10, h: 3, r: 1.5, f: '#FFF3B0', s: '#0E1220', sw: 1 },
        { t: 'r', x: 29, y: 6, w: 10, h: 3, r: 1.5, f: '#FFF3B0', s: '#0E1220', sw: 1 },
        { t: 'r', x: 5, y: 70, w: 36, h: 5, r: 2, f: '#0E1220' },
        { t: 'r', x: 9, y: 76, w: 8, h: 2.5, r: 1, f: '#FF3B3B' },
        { t: 'r', x: 29, y: 76, w: 8, h: 2.5, r: 1, f: '#FF3B3B' },
    ] };
}
function superSpr(c: string): Spr {
    return { w: 46, h: 82, sh: [
        { t: 'e', x: 23, y: 44, rx: 24, ry: 40, f: '#FFC8452E' },
        { t: 'r', x: 7, y: 8, w: 36, h: 74, r: 12, f: '#0E122059' },
        { t: 'r', x: 0, y: 18, w: 7, h: 11, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.5 },
        { t: 'r', x: 39, y: 18, w: 7, h: 11, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.5 },
        { t: 'r', x: 0, y: 56, w: 7, h: 13, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.5 },
        { t: 'r', x: 39, y: 56, w: 7, h: 13, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.5 },
        { t: 'p', pts: [16, 2, 30, 2, 39, 12, 42, 40, 42, 70, 38, 78, 8, 78, 4, 70, 4, 40, 7, 12], f: c, s: '#0E1220', sw: 3 },
        { t: 'p', pts: [16, 2, 30, 2, 33, 8, 13, 8], f: '#FFC845', s: '#0E1220', sw: 1.5 },
        { t: 'p', pts: [12, 12, 23, 30, 34, 12], s: '#FFFFFFB0', sw: 1.6, open: true },
        { t: 'p', pts: [11, 30, 23, 27, 35, 30, 33, 40, 13, 40], f: '#16203A', s: '#0E1220', sw: 2 },
        { t: 'p', pts: [13, 41, 33, 41, 31, 56, 15, 56], f: '#0E1220', s: '#0E1220', sw: 2 },
        { t: 'p', pts: [16, 44, 30, 44, 29, 53, 17, 53], f: '#FFFFFF26' },
        { t: 'p', pts: [5, 42, 9, 38, 9, 54, 5, 52], f: '#0E1220' },
        { t: 'p', pts: [41, 42, 37, 38, 37, 54, 41, 52], f: '#0E1220' },
        { t: 'r', x: 18, y: 58, w: 10, h: 9, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.2 },
        { t: 'r', x: 1, y: 69, w: 44, h: 6, r: 2, f: '#0E1220', s: '#FFC845', sw: 1.8 },
        { t: 'r', x: 10, y: 75, w: 26, h: 3, r: 1, f: '#FF3B3B' },
        { t: 'r', x: 8, y: 4, w: 8, h: 2.5, r: 1, f: '#FFF3B0' },
        { t: 'r', x: 30, y: 4, w: 8, h: 2.5, r: 1, f: '#FFF3B0' },
    ] };
}
function formulaSpr(c: string): Spr {
    return { w: 46, h: 82, sh: [
        { t: 'r', x: 9, y: 6, w: 28, h: 76, r: 10, f: '#0E122059' },
        { t: 'r', x: 1, y: 14, w: 9, h: 13, r: 3, f: '#0E1220' },
        { t: 'r', x: 36, y: 14, w: 9, h: 13, r: 3, f: '#0E1220' },
        { t: 'r', x: 0, y: 56, w: 11, h: 16, r: 3, f: '#0E1220' },
        { t: 'r', x: 35, y: 56, w: 11, h: 16, r: 3, f: '#0E1220' },
        { t: 'c', x: 5.5, y: 20.5, r: 2.2, f: '#FFC845' },
        { t: 'c', x: 40.5, y: 20.5, r: 2.2, f: '#FFC845' },
        { t: 'c', x: 5.5, y: 64, r: 2.6, f: '#FFC845' },
        { t: 'c', x: 40.5, y: 64, r: 2.6, f: '#FFC845' },
        { t: 'r', x: 3, y: 2, w: 40, h: 6, r: 2, f: c, s: '#0E1220', sw: 2 },
        { t: 'r', x: 3, y: 2, w: 40, h: 2.2, r: 1, f: '#FFC845' },
        { t: 'p', pts: [20, 6, 26, 6, 29, 30, 34, 44, 34, 70, 12, 70, 12, 44, 17, 30], f: c, s: '#0E1220', sw: 3 },
        { t: 'p', pts: [12, 46, 6, 50, 6, 62, 12, 64], f: c, s: '#0E1220', sw: 2 },
        { t: 'p', pts: [34, 46, 40, 50, 40, 62, 34, 64], f: c, s: '#0E1220', sw: 2 },
        { t: 'r', x: 21.5, y: 8, w: 3, h: 22, r: 1, f: '#FFFFFFA6' },
        { t: 'e', x: 23, y: 42, rx: 6, ry: 8, f: '#0E1220' },
        { t: 'c', x: 23, y: 41, r: 4.5, f: '#FFC845', s: '#0E1220', sw: 1.5 },
        { t: 'r', x: 19.5, y: 38.5, w: 7, h: 2.5, r: 1, f: '#16203A' },
        { t: 'c', x: 23, y: 56, r: 5, f: '#FFC845', s: '#0E1220', sw: 1.5 },
        { t: 'r', x: 21.6, y: 53.5, w: 2.8, h: 5, r: 0.5, f: '#0E1220' },
        { t: 'r', x: 4, y: 70, w: 38, h: 8, r: 2, f: '#0E1220' },
        { t: 'r', x: 4, y: 70, w: 38, h: 2.4, r: 1, f: '#FFC845' },
        { t: 'r', x: 20, y: 78, w: 6, h: 3, r: 1, f: '#FF3B3B' },
    ] };
}
function playerSpr(model: ModelId, c: string): Spr {
    return model === 'sport' ? sportSpr(c) : model === 'super' ? superSpr(c) : model === 'formula' ? formulaSpr(c) : citySpr(c);
}

// ---------------------------------------------------------------- road looks (user 2026-12-04: 2–3 more roads, random per round)
type RoadId = 'night' | 'day' | 'sunset' | 'country';
const ROAD_IDS: RoadId[] = ['night', 'day', 'sunset', 'country'];
interface RoadLook {
    road: string; edge: string; divider: string; line: string; lane: string; crossing: string;
    curb?: [string, string];   // red / white curb blocks scrolling along both edges
    grass?: [string, string];  // grass verge (base, darker tufts scrolling)
}
const ROADS: Record<RoadId, RoadLook> = {
    night: { road: ROAD, edge: '#C9D3E6', divider: '#141B30', line: YEL, lane: LANE, crossing: '#E9EDF5' },
    day: { road: '#535A66', edge: '', divider: '#3D434D', line: YEL, lane: '#F2F4F8', crossing: '#F6F8FC', curb: [RED, '#F6F8FC'] },
    sunset: { road: '#3E2C4F', edge: '#F7B7C5', divider: '#2A1D38', line: '#FF9F43', lane: '#C9A2DD', crossing: '#F7E3EA' },
    country: { road: '#4A4C47', edge: '', divider: '#383A36', line: '#F6F8FC', lane: '#EDE3C4', crossing: '#F3EEDD', grass: ['#5FB34A', '#3F8A33'] },
};
const EDGE_W = 6;      // design px: road edge strip (curb / grass are a little wider)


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
/** Heavy display text: dark outline + hard drop shadow (like the design's wordmark style). */
/**
 * Italic (Chakra Petch BoldItalic) glyphs lean past their advance width, so the last letter / digit gets cut on
 * the right (and the outline / shadow too). One space on each side keeps the text centred and fully drawn.
 */
const padItalic = (s: string) => ` ${s} `;
function outlined(l: Label, ow: number, sh: number): Label {
    if (ow > 0) { l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow; }
    if (sh > 0) { l.enableShadow = true; l.shadowColor = col(INK); l.shadowOffset = new Vec2(0, -sh); l.shadowBlur = 0; }
    return l;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const rndi = (a: number, b: number) => Math.floor(rnd(a, b + 1));

function devStr(key: string, allowed: string[]): string | null {
    try {
        if (typeof location === 'undefined') return null;
        const v = new URLSearchParams(location.search).get(key) ?? '';
        return allowed.indexOf(v) >= 0 ? v : null;
    } catch { return null; }
}
function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}

/** Drives TwoCar.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game05TwoCarTicker')
export class Game05TwoCarTicker extends Component {
    owner: TwoCar | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

// ---------------------------------------------------------------- state types

interface Obj {
    kind: OKind | 'star';
    half: 0 | 1;
    lane: number;           // global lane 0..3
    x: number; y: number;
    w: number; h: number;   // screen size (for spacing and hit tests)
    dir: 1 | -1;            // 1 = moves down the screen, -1 = moves up (level 2 left half)
    factor: number;         // speed relative to the road
    eff: number;            // factor actually used this frame (slows down behind a slower object in the same lane)
    oncoming: boolean;
    node: Node;
    blinkNode: Node | null;
    counted: boolean;
    hit: boolean;
    knock: number;          // > 0: knocked cone animation time
    whoosh?: boolean;       // pass sound already played
    blink: { state: 'wait' | 'blink' | 'move'; t: number; toLane: number; fromX: number; toX: number } | null;
}
interface Decor { half: 0 | 1 | 2; y: number; h: number; dir: 1 | -1; node: Node }   // half 2 = both halves
interface Half {
    dir: 1 | -1;
    dist: number;           // road distance since the last spawn
    need: number;           // distance before the next spawn (prev length + gap*speed, recomputed)
    prevLen: number; gapSec: number;
    starIn: number;
    blockLane: number;      // lane a blinking car is moving into (-1 = none)
    zone: 'none' | 'warn' | 'on'; zoneT: number;
    dash: number;
    crossT: number;
}
interface PCar { half: 0 | 1; lane: 0 | 1; x: number; y: number; node: Node; g: Graphics; flipped: boolean; tilt: number; mdir: number; bump: number }
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

// ---------------------------------------------------------------- the game

export class TwoCar implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly laneW: number;
    private readonly ticker: Game05TwoCarTicker;
    private readonly audio: AudioSource;
    private readonly engineAudio: AudioSource;   // looping engine hum, its own source so one-shots never cut it
    private engineOn = false;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly cfg = {
        speed: devNum('ccSpeed', NaN, 0.8, 10),
        start: Math.round(devNum('ccStart', 0, 0, 9999)),
        road: devStr('ccRoad', ROAD_IDS) as RoadId | null,
        car: devStr('ccCar', MODEL_IDS) as ModelId | null,
    };
    private look: RoadLook = ROADS.night;
    private model: ModelId = 'city';
    private roadG!: Graphics;
    private readonly streetAudio: AudioSource;   // looping city ambience (own source)
    private readonly musicAudio: AudioSource;    // looping background music (own source, music switch)
    private musicOn: boolean;
    private trailG!: Graphics;                   // exhaust puffs + wind streaks (under the cars), user 2026-12-06
    private puffs: { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number }[] = [];
    private streaks: { x: number; y: number; vy: number; len: number; t: number; life: number }[] = [];
    private puffAcc = [0, 0];
    private streakAcc = [0, 0];
    private lastPassAt = 0;

    // nodes
    private dashG!: Graphics;
    private decorLayer!: Node;
    private objLayer!: Node;
    private carLayer!: Node;
    private fx!: Node;
    private hud!: Node;
    private scoreLabel!: Label;
    private subLabel!: Label;
    private overlay: Node | null = null;
    private banner: Node | null = null;
    private cars: PCar[] = [];

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private objs: Obj[] = [];
    private decor: Decor[] = [];
    private halves: Half[] = [];
    private score = 0;
    private maxScore = 0;
    private level = 1;
    private levelT = 0;            // > 0 while turning around (level 2 transition)
    private tier = 0;
    private zoneCool = 0;
    private crashT = 0;
    private playedMs = 0;
    private taps = 0; private passed = 0; private stars = 0; private starPts = 0; private cones = 0; private potholes = 0;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.laneW = this.W / 4;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        const en = new Node('engineAudio');
        ctx.root.addChild(en);
        this.engineAudio = en.addComponent(AudioSource);
        this.engineAudio.loop = true;
        this.engineAudio.playOnAwake = false;
        this.engineAudio.volume = ENGINE_VOL;
        const sn = new Node('streetAudio');
        ctx.root.addChild(sn);
        this.streetAudio = sn.addComponent(AudioSource);
        this.streetAudio.loop = true;
        this.streetAudio.playOnAwake = false;
        this.streetAudio.volume = STREET_VOL;
        const mn = new Node('musicAudio');
        ctx.root.addChild(mn);
        this.musicAudio = mn.addComponent(AudioSource);
        this.musicAudio.loop = true;
        this.musicAudio.playOnAwake = false;
        this.musicAudio.volume = MUSIC_VOL;
        this.musicOn = ctx.audio.music;
        this.ticker = ctx.root.addComponent(Game05TwoCarTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            if (this.phase === 'loading') this.toStart();
        });
    }
    pause(): void { this.paused = true; this.updateEngine(); }
    resume(): void { this.paused = false; this.updateEngine(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateEngine(); }
    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.updateHud();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.engineAudio.stop();
        this.streetAudio.stop();
        this.musicAudio.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKey, this);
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
        return Promise.all(kinds.map((k) => new Promise<void>((res) => {
            b.load(FONT_FILES[k], TTFFont, (err: Error | null, f: TTFFont) => { if (!err && f) FONTS[k] = f; res(); });
        }))).then(() => {
            styled.splice(0).forEach(({ l, kind }) => { if (l.isValid) applyFont(l, kind); });
        });
    }

    private buildScene(): void {
        const { W, H, U } = this;
        const root = this.ctx.root;
        // road (static part): asphalt, white edges, dark divider strip with the yellow double line
        this.roadG = makeNode('road', root, W, H).addComponent(Graphics);
        this.drawRoad();
        this.dashG = makeNode('dashes', root, W, H).addComponent(Graphics);
        this.decorLayer = makeNode('decor', root, W, H);
        this.objLayer = makeNode('objects', root, W, H);
        this.trailG = makeNode('trails', root, W, H).addComponent(Graphics);
        this.carLayer = makeNode('cars', root, W, H);
        this.fx = makeNode('fx', root, W, H);
        // HUD: score in the middle at the top (Core's pause button sits over the top-left corner)
        this.hud = makeNode('hud', root, W, H);
        const top = H / 2 - this.ctx.safeInsets.top;
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(56 * U), '#FFFFFF', 0, 'bold'), 0, 4 * U);
        this.scoreLabel.node.setPosition(0, top - 54 * U);
        this.subLabel = makeText(this.hud, '', Math.round(13 * U), '#C9D3E6', 0, 'semi');
        this.subLabel.node.setPosition(0, top - 96 * U);
        // touch: left / right half (multi-touch: every finger counts)
        const touch = makeNode('touch', root, W, H);
        const ut = touch.getComponent(UITransform)!;
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            const p = e.getUILocation();
            const local = ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
            this.tap(local.x < 0 ? 0 : 1);
        });
        // player cars
        for (const half of [0, 1] as const) {
            const node = makeNode(half ? 'carR' : 'carL', this.carLayer, T.carW * U, T.carH * U);
            const cg = node.addComponent(Graphics);
            this.cars.push({ half, lane: half ? 1 : 0, x: 0, y: 0, node, g: cg, flipped: false, tilt: 0, mdir: 0, bump: 0 });
        }
    }

    /** Static part of the road in this round's look: asphalt, edges, dark divider strip with the double line. */
    private drawRoad(): void {
        const { W, H, U } = this, L = this.look, g = this.roadG;
        g.clear();
        g.fillColor = col(L.road); g.rect(-W / 2, -H / 2, W, H); g.fill();
        if (L.edge) {
            g.fillColor = col(L.edge);
            g.rect(-W / 2, -H / 2, EDGE_W * U, H); g.fill();
            g.rect(W / 2 - EDGE_W * U, -H / 2, EDGE_W * U, H); g.fill();
        }
        if (L.grass) {
            g.fillColor = col(L.grass[0]);
            g.rect(-W / 2, -H / 2, 9 * U, H); g.fill();
            g.rect(W / 2 - 9 * U, -H / 2, 9 * U, H); g.fill();
            g.fillColor = col('#F3EEDD');   // thin white edge line inside the verge
            g.rect(-W / 2 + 9 * U, -H / 2, 2 * U, H); g.fill();
            g.rect(W / 2 - 11 * U, -H / 2, 2 * U, H); g.fill();
        }
        g.fillColor = col(L.divider); g.rect(-6 * U, -H / 2, 12 * U, H); g.fill();
        g.fillColor = col(L.line);
        g.rect(-4 * U, -H / 2, 3 * U, H); g.fill();
        g.rect(1 * U, -H / 2, 3 * U, H); g.fill();
    }

    /** Engine hum: plays only while a round is being driven (not on start / tutorial / crash / result / pause). */
    private updateEngine(): void {
        // background music: start / tutorial / playing / crash / result, not while paused (Core pause panel)
        const music = this.musicOn && !this.paused && this.phase !== 'loading' && !!this.snd.music;
        if (music && !this.musicAudio.playing) { this.musicAudio.clip = this.snd.music!; this.musicAudio.volume = MUSIC_VOL; this.musicAudio.play(); }
        else if (!music && this.musicAudio.playing) this.musicAudio.pause();
        const want = this.sfxOn && !this.paused && this.phase === 'playing' && !this.waitN && !!this.snd.engine;
        if (want === this.engineOn) return;
        this.engineOn = want;
        if (want) {
            this.engineAudio.clip = this.snd.engine!;
            this.engineAudio.volume = ENGINE_VOL;
            this.engineAudio.play();
            if (this.snd.street) {
                this.streetAudio.clip = this.snd.street;
                this.streetAudio.volume = STREET_VOL;
                this.streetAudio.play();
            }
        } else { this.engineAudio.stop(); this.streetAudio.stop(); }
    }

    private play(name: SoundName, volume = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, volume);
    }

    /** Start / tutorial screens are laid out for a 844-tall design screen; squeeze vertically on shorter screens. */
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (830 * this.U));
    }
    private laneX(lane: number): number { return -this.W / 2 + this.laneW * (lane + 0.5); }
    private bottomCarY(): number { return -this.H / 2 + this.ctx.safeInsets.bottom + T.carY * this.U; }
    private topCarY(): number { return this.H / 2 - this.ctx.safeInsets.top - T.carTopY * this.U; }
    private effScore(): number { return this.level === 2 ? Math.max(0, this.maxScore - T.level2At) : this.maxScore; }
    /** Seconds for the road to cross the screen. The first T.easyTime s of a round are much slower (user 2026-12-04):
     *  T.easyMul × slower at the start, back to the table speed linearly at T.easyTime. */
    private roadSecs(): number {
        const base = Number.isNaN(this.cfg.speed) ? tierSpeed(this.effScore()) : this.cfg.speed;
        const t = this.playedMs / 1000;
        if (this.level !== 1 || t >= T.easyTime) return base;
        return base * (T.easyMul - (T.easyMul - 1) * (t / T.easyTime));
    }

    private drawCar(c: PCar, crashed = false): void {
        c.g.clear();
        drawSpr(c.g, playerSpr(this.model, crashed ? RED : c.half ? CAR_R : CAR_L), this.U);
    }

    // ---------------------------------------------------------------- round setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.banner?.destroy(); this.banner = null;
        this.fx.destroyAllChildren();
        this.puffs = []; this.streaks = []; this.trailG?.clear();
        this.objs.forEach((o) => o.node.destroy()); this.objs = [];
        this.decor.forEach((d) => d.node.destroy()); this.decor = [];
        // random road look every round (dev: ?ccRoad= ?ccCar=)
        this.look = ROADS[this.cfg.road ?? ROAD_IDS[Math.floor(Math.random() * ROAD_IDS.length)]];
        this.model = this.cfg.car ?? this.savedModel();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.drawRoad();
        this.score = this.cfg.start; this.maxScore = this.score;
        this.level = this.score >= T.level2At ? 2 : 1;
        this.levelT = 0;
        this.tier = tierIndex(this.effScore());
        this.zoneCool = rnd(T.zoneCool[0], T.zoneCool[1]) * 0.5;
        this.crashT = 0; this.playedMs = 0;
        this.taps = 0; this.passed = 0; this.stars = 0; this.starPts = 0; this.cones = 0; this.potholes = 0;
        this.halves = [0, 1].map((i) => ({
            dir: (i === 0 && this.level === 2 ? -1 : 1) as 1 | -1,
            dist: 0, need: 0, prevLen: 0, gapSec: 1.5,      // 1.5 s of empty road before the first obstacle
            starIn: rndi(T.starEvery[0], T.starEvery[1]), blockLane: -1, zone: 'none' as const, zoneT: 0, dash: 0,
            crossT: rnd(3, 6),
        }));
        for (const c of this.cars) {
            c.lane = c.half ? 1 : 0;
            c.x = this.laneX(c.half * 2 + c.lane);
            c.flipped = c.half === 0 && this.level === 2;
            c.y = c.flipped ? this.topCarY() : this.bottomCarY();
            c.tilt = 0; c.mdir = 0; c.bump = 0;
            c.node.active = true;
            this.drawCar(c);
            this.placeCar(c);
        }
        this.ctx.root.setPosition(0, 0);
        this.updateHud();
        this.drawDashes();
    }

    private toStart(): void {
        this.newRound();
        this.phase = 'start';
        this.showStart();
    }

    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, this.H * 0.08);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(14, 18, 32, 230); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col('#2BC4E8'); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, ` ${this.ctx.t('waitTap')} `, Math.round(28 * U), '#FFFFFF', 0, 'italic');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), '#C9D3E6', 0, 'semi').node.setPosition(0, -24 * U);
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
    }

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        // the start / tutorial screens hid the cars (node inactive); a Graphics that was switched off can come back
        // empty, so draw both cars again here (bug 2026-11-24: cars invisible when the round starts)
        this.cars.forEach((c) => { c.node.active = true; this.drawCar(c); this.placeCar(c); });
        this.phase = 'playing';
        this.showWait();
    }

    // ---------------------------------------------------------------- input

    private onKey(e: EventKeyboard): void {
        const k = e.keyCode;
        if (k === KeyCode.KEY_A || k === KeyCode.ARROW_LEFT) this.tap(0);
        else if (k === KeyCode.KEY_D || k === KeyCode.ARROW_RIGHT || k === KeyCode.KEY_L) this.tap(1);
    }

    private tap(half: 0 | 1): void {
        if (this.paused || this.phase !== 'playing') return;
        if (this.waitN) { this.endWait(); return; }      // the starting tap changes no lane
        const c = this.cars[half];
        if (half === 0 && this.levelT > 0) return;      // turning around
        c.lane = (1 - c.lane) as 0 | 1;
        this.taps++;
        this.play(half ? 'swish_r' : 'swish_l');
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        this.updateEngine();
        if (this.paused || this.phase === 'loading') return;
        if (this.phase === 'crash') {
            this.crashT -= dt;
            if (this.crashT <= 0) this.endRound();
            return;
        }
        if (this.phase !== 'playing') return;
        if (this.waitN) { this.pulseWait(dt); return; }
        this.playedMs += dt * 1000;
        const v = this.H / this.roadSecs();                 // road speed, px / s
        // level 2 transition
        if (this.levelT > 0) this.stepLevel(dt);
        // road markings
        for (const h of this.halves) h.dash += v * dt;
        this.drawDashes();
        // zones, spawns, decor
        this.stepZones(dt, v);
        for (const hi of [0, 1] as const) this.stepSpawn(hi, dt, v);
        this.stepDecor(dt, v);
        // objects
        this.stepObjects(dt, v);
        // player cars
        for (const c of this.cars) this.stepCar(c, dt);
        this.stepTrails(dt, v);
        if (this.phase === 'playing') this.checkHits();
    }

    /**
     * "The two cars are driving" (user 2026-12-06): grey exhaust puffs from each car's tail and white wind streaks
     * rushing past both sides (more of them as the road speeds up), plus a tiny engine shake. Drawn in one Graphics.
     */
    private stepTrails(dt: number, v: number): void {
        const U = this.U, g = this.trailG;
        const speedK = Math.min(2, v / (this.H / 3.2));
        this.cars.forEach((c, i) => {
            const turning = c.half === 0 && this.levelT > 0;
            const back = c.flipped ? 1 : -1;                     // tail side in screen y
            const tailY = c.y + back * (T.carH / 2 - 2) * U;
            this.puffAcc[i] += dt;
            if (!turning && this.puffAcc[i] > 0.05) {
                this.puffAcc[i] = 0;
                for (const px of [-8, 8]) {                          // twin exhaust pipes
                    this.puffs.push({ x: c.x + (px + Math.random() * 3 - 1.5) * U, y: tailY, vx: (px * 2 + Math.random() * 20 - 10) * U,
                        vy: back * (70 * U + v * 0.3), t: 0, life: 0.55, r: (3.5 + Math.random() * 2) * U });
                }
            }
            this.streakAcc[i] += dt * (0.8 + speedK);
            if (!turning && this.streakAcc[i] > 0.1) {
                this.streakAcc[i] = 0;
                const side = Math.random() < 0.5 ? -1 : 1;
                this.streaks.push({ x: c.x + side * (T.carW / 2 + 6 + Math.random() * 8) * U, y: c.y + (Math.random() * 80 - 40) * U,
                    vy: back * v * 1.6, len: (22 + Math.random() * 20) * U, t: 0, life: 0.32 });
            }
            if (!turning && c.bump <= 0) c.node.setPosition(c.node.position.x, c.y + Math.sin(this.playedMs * 0.05 + i * 1.7) * 0.6 * U);
        });
        g.clear();
        this.puffs = this.puffs.filter((p) => (p.t += dt) < p.life);
        for (const p of this.puffs) {
            p.x += p.vx * dt; p.y += p.vy * dt;
            const k = p.t / p.life;
            g.fillColor = new Color(205, 212, 226, Math.round(170 * (1 - k)));
            g.circle(p.x, p.y, p.r * (1 + k * 1.8)); g.fill();
        }
        this.streaks = this.streaks.filter((s) => (s.t += dt) < s.life);
        g.lineWidth = 2.5 * U; g.lineCap = Graphics.LineCap.ROUND;
        for (const s of this.streaks) {
            s.y += s.vy * dt;
            const k = s.t / s.life;
            g.strokeColor = new Color(255, 255, 255, Math.round(150 * Math.sin(Math.PI * k)));
            g.moveTo(s.x, s.y); g.lineTo(s.x, s.y + Math.sign(s.vy) * -s.len); g.stroke();
        }
    }

    private stepCar(c: PCar, dt: number): void {
        if (c.half === 0 && this.levelT > 0) { this.placeCar(c); return; }   // stepLevel drives it
        const tx = this.laneX(c.half * 2 + c.lane);
        const sp = this.laneW / T.switchTime;
        const d = tx - c.x;
        if (Math.abs(d) > 0.5) {
            c.mdir = Math.sign(d);
            c.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        } else { c.x = tx; c.mdir = 0; }
        const target = c.mdir ? -T.tilt * c.mdir * (c.flipped ? -1 : 1) : 0;
        c.tilt += (target - c.tilt) * Math.min(1, dt * 25);
        c.bump = Math.max(0, c.bump - dt);
        this.placeCar(c);
    }
    private placeCar(c: PCar): void {
        const jx = c.bump > 0 ? Math.sin(c.bump * 70) * 3 * this.U : 0;
        c.node.setPosition(c.x + jx, c.y);
        c.node.angle = (c.flipped ? 180 : 0) + c.tilt;
    }

    private drawDashes(): void {
        const g = this.dashG, U = this.U, H = this.H;
        g.clear();
        g.fillColor = col(this.look.lane);
        const P = 64 * U, L = 34 * U;
        for (const hi of [0, 1]) {
            const h = this.halves[hi];
            if (!h) continue;
            const x = hi === 0 ? -this.W / 4 - 1.5 * U : this.W / 4 - 1.5 * U;
            const ph = h.dash % P;
            const n = Math.ceil(H / P) + 2;
            for (let k = 0; k < n; k++) {
                const yTop = h.dir === 1 ? H / 2 + P - k * P - ph : H / 2 - k * P + ph;
                g.rect(x, yTop - L, 3 * U, L);
            }
        }
        g.fill();
        // curb blocks / grass tufts along the edges, scrolling with each half's road
        const look = this.look;
        if (!look.curb && !look.grass) return;
        const B = 24 * U;
        for (const hi of [0, 1]) {
            const h = this.halves[hi];
            if (!h) continue;
            const ph = h.dash % (B * 2);
            const n = Math.ceil(H / B) + 3;
            if (look.curb) {
                const x = hi === 0 ? -this.W / 2 : this.W / 2 - 8 * U;
                for (let k = 0; k < n; k++) {
                    const yTop = h.dir === 1 ? H / 2 + B * 2 - k * B - ph : H / 2 - k * B + ph;
                    g.fillColor = col(look.curb[k % 2]);
                    g.rect(x, yTop - B, 8 * U, B); g.fill();
                }
            } else if (look.grass) {
                g.fillColor = col(look.grass[1]);
                const x = hi === 0 ? -this.W / 2 + 2 * U : this.W / 2 - 7 * U;
                for (let k = 0; k < n; k++) {
                    const yTop = h.dir === 1 ? H / 2 + B * 2 - k * B - ph : H / 2 - k * B + ph;
                    const xo = (k % 3) * 1.5 * U;
                    g.moveTo(x + xo, yTop - 14 * U); g.lineTo(x + xo + 2.5 * U, yTop - 4 * U); g.lineTo(x + xo + 5 * U, yTop - 14 * U); g.close();
                }
                g.fill();
            }
        }
    }

    // ---------------------------------------------------------------- spawning

    private spawnEdgeY(dir: 1 | -1, h: number): number { return dir === 1 ? this.H / 2 + h / 2 + 10 * this.U : -this.H / 2 - h / 2 - 10 * this.U; }

    private stepSpawn(hi: 0 | 1, dt: number, v: number): void {
        const h = this.halves[hi];
        h.dist += v * dt;
        if (this.levelT > 0 || h.zone === 'warn') return;
        const mult = h.zone === 'on' ? T.oncoming : 1;
        const need = h.prevLen + h.gapSec * v * mult;
        if (h.dist < need) return;
        h.dist = 0;
        const t = TIERS[tierIndex(this.effScore())];
        h.gapSec = rnd(t.gap[0], t.gap[1]);
        // lane inside the half (a blinking car moving into a lane keeps that lane free)
        let local = Math.random() < 0.5 ? 0 : 1;
        if (h.blockLane >= 0) local = 1 - (h.blockLane - hi * 2);
        const lane = hi * 2 + local;
        let kind: OKind;
        if (h.zone === 'on') kind = (['car', 'car', 'taxi', 'moto'] as OKind[])[rndi(0, 3)];
        else {
            const pool = t.kinds;
            let sum = 0; pool.forEach((k) => (sum += WEIGHT[k]));
            let r = Math.random() * sum;
            kind = pool[pool.length - 1];
            for (const k of pool) { r -= WEIGHT[k]; if (r <= 0) { kind = k; break; } }
        }
        const o = this.addObj(kind, hi, lane, h.zone === 'on');
        h.prevLen = o.h;
        if (!o.oncoming && (kind === 'taxi' || kind === 'car') && Math.random() < (kind === 'taxi' ? t.blinkTaxi : t.blinkCar)) {
            o.blink = { state: 'wait', t: 0, toLane: hi * 2 + (1 - local), fromX: 0, toX: 0 };
        }
        // stars: about every 15 obstacles, in the free lane next to this obstacle
        if (h.zone !== 'on' && --h.starIn <= 0 && h.blockLane < 0) {
            h.starIn = rndi(T.starEvery[0], T.starEvery[1]);
            const s = this.addObj('star', hi, hi * 2 + (1 - local), false);
            s.y = o.y;
        }
    }

    private addObj(kind: OKind | 'star', hi: 0 | 1, lane: number, oncoming: boolean): Obj {
        const U = this.U;
        const h = this.halves[hi];
        const info = kind === 'star' ? null : KINDS[kind];
        let spr = kind === 'star' ? STAR : info!.spr;
        if (oncoming && kind === 'car' && Math.random() < 0.5) spr = CAR_GREY;
        const scale = info ? info.scale : 1;
        const w = spr.w * scale * U, hh = spr.h * scale * U;
        const node = makeNode(kind, this.objLayer, w, hh);
        drawSpr(node.addComponent(Graphics), spr, scale * U);
        // vehicles face their driving direction: same as the player's car, oncoming = the other way
        const facesDown = (h.dir === -1) !== oncoming;
        if (info?.vehicle && facesDown) node.angle = 180;
        else if (!info?.vehicle && kind !== 'star' && Math.random() < 0.5 && kind !== 'barrier') node.angle = 180;   // variety for cones / potholes
        let blinkNode: Node | null = null;
        if (kind === 'car' || kind === 'taxi') {
            blinkNode = makeNode('blink', node, w, hh);
            blinkNode.active = false;
        }
        const o: Obj = {
            kind, half: hi, lane, x: this.laneX(lane), y: this.spawnEdgeY(h.dir, hh), w, h: hh, dir: h.dir,
            factor: oncoming ? T.oncoming : info ? info.factor : 1, eff: 1, oncoming, node, blinkNode,
            counted: kind === 'star', hit: false, knock: 0, blink: null,
        };
        o.node.setPosition(o.x, o.y);
        this.objs.push(o);
        return o;
    }

    // ---------------------------------------------------------------- objects

    private progress(o: Obj): number { return o.dir === 1 ? this.H / 2 - o.y : o.y + this.H / 2; }

    private stepObjects(dt: number, v: number): void {
        const U = this.U;
        // keep followers behind leaders in the same lane (no overlapping when a faster object catches up)
        const byLane = new Map<string, Obj[]>();
        for (const o of this.objs) {
            if (o.knock > 0) continue;
            const key = `${o.lane}:${o.dir}`;
            let a = byLane.get(key);
            if (!a) { a = []; byLane.set(key, a); }
            a.push(o);
        }
        byLane.forEach((a) => {
            a.sort((p, q) => this.progress(q) - this.progress(p));   // leader first
            for (let i = 0; i < a.length; i++) {
                const o = a[i];
                o.eff = o.factor;
                if (i > 0) {
                    const lead = a[i - 1];
                    const gap = (this.progress(lead) - lead.h / 2) - (this.progress(o) + o.h / 2);
                    if (gap < 24 * U) o.eff = Math.min(o.eff, lead.eff);
                }
            }
        });
        for (const o of this.objs) {
            o.y -= o.dir * v * o.eff * dt;
            if (o.blink) this.stepBlink(o, dt);
            if (o.knock > 0) {
                o.knock += dt;
                const side = o.half === 0 ? -1 : 1;
                o.x += side * 160 * U * dt;
                o.node.angle += side * -420 * dt;
                const op = o.node.getComponent(UIOpacity) ?? o.node.addComponent(UIOpacity);
                op.opacity = Math.max(0, 255 - o.knock * 400);
            }
            o.node.setPosition(o.x, o.y);
        }
        // passed obstacles (+1) and removal
        const keep: Obj[] = [];
        for (const o of this.objs) {
            if (!o.counted && !o.hit && this.phase === 'playing') {
                const car = this.cars[o.half];
                const sameDir = (car.flipped ? -1 : 1) === o.dir;
                if (sameDir) {
                    const passed = o.dir === 1 ? o.y + o.h / 2 < car.y - T.carH * U / 2 : o.y - o.h / 2 > car.y + T.carH * U / 2;
                    if (passed) { o.counted = true; this.passed++; this.addScore(1); }
                }
            }
            // whoosh when a vehicle goes past one of our cars (either direction), at most every 0.25 s
            if (!o.whoosh && !o.hit && o.kind !== 'star' && KINDS[o.kind as OKind].vehicle && this.phase === 'playing') {
                const car = this.cars[o.half];
                const past = o.dir === 1 ? o.y < car.y : o.y > car.y;
                if (past) {
                    o.whoosh = true;
                    const now = this.playedMs;
                    if (now - this.lastPassAt > 250) { this.lastPassAt = now; this.play('pass', Math.abs(o.x - car.x) < this.laneW * 0.6 ? 0.6 : 0.35); }
                }
            }
            const gone = o.dir === 1 ? o.y + o.h / 2 < -this.H / 2 - 20 * U : o.y - o.h / 2 > this.H / 2 + 20 * U;
            if (gone || o.knock > 0.7) { o.node.destroy(); if (o.blink && o.blink.state !== 'wait') this.halves[o.half].blockLane = -1; continue; }
            keep.push(o);
        }
        this.objs = keep;
    }

    /** Blinking car (user design): blinks ~0.8 s, then moves into the other lane of its half. Only if that lane is
     *  clear around it, so the player always keeps a way through. */
    private stepBlink(o: Obj, dt: number): void {
        const b = o.blink!, U = this.U, h = this.halves[o.half];
        if (b.state === 'wait') {
            if (this.progress(o) < this.H * T.blinkAt) return;
            const clear = this.objs.every((q) => q === o || q.lane !== b.toLane || q.kind === 'star' ||
                Math.abs(this.progress(q) - this.progress(o)) > (q.h + o.h) / 2 + 220 * U);
            if (!clear || h.blockLane >= 0) { o.blink = null; return; }
            b.state = 'blink'; b.t = 0; h.blockLane = b.toLane;
            // the blinker sits on the side the car turns to (in the car's own drawing, which may be rotated)
            const goesRight = this.laneX(b.toLane) > o.x;
            const localRight = o.node.angle === 180 ? !goesRight : goesRight;
            const g = o.blinkNode!.addComponent(Graphics);
            drawSpr(g, blinkSpr(localRight ? 42 : 4), U);
            return;
        }
        b.t += dt;
        if (b.state === 'blink') {
            o.blinkNode!.active = Math.floor(b.t * 8) % 2 === 0;
            if (b.t >= T.blinkTime) { b.state = 'move'; b.t = 0; b.fromX = o.x; b.toX = this.laneX(b.toLane); }
        } else {
            o.blinkNode!.active = Math.floor(b.t * 8) % 2 === 0;
            const k = Math.min(1, b.t / T.blinkMove);
            const e = k * k * (3 - 2 * k);
            o.x = b.fromX + (b.toX - b.fromX) * e;
            const tilt = 10 * Math.sin(k * Math.PI) * (b.toX > b.fromX ? -1 : 1) * (o.node.angle >= 90 || o.node.angle <= -90 ? -1 : 1);
            o.node.angle = (o.node.angle >= 90 || o.node.angle <= -90 ? 180 : 0) + tilt;
            if (k >= 1) { o.lane = b.toLane; o.blink = null; o.blinkNode!.active = false; h.blockLane = -1; }
        }
    }

    // ---------------------------------------------------------------- zones (oncoming traffic) and decor

    private stepZones(dt: number, v: number): void {
        if (this.levelT > 0) return;
        for (const hi of [0, 1] as const) {
            const h = this.halves[hi];
            if (h.zone === 'none') continue;
            h.zoneT -= dt;
            if (h.zoneT > 0) continue;
            if (h.zone === 'warn') {
                h.zone = 'on'; h.zoneT = T.zoneLen;
                h.dist = 0; h.prevLen = 0; h.gapSec = 0.4;
                this.addZoneStrip(hi, v * T.zoneLen);
            } else {
                h.zone = 'none';
                h.dist = 0; h.prevLen = 0; h.gapSec = 0.8;
                this.zoneCool = rnd(T.zoneCool[0], T.zoneCool[1]);
            }
        }
        if (this.halves.some((h) => h.zone !== 'none')) return;
        if (this.effScore() < T.zoneFrom) return;
        this.zoneCool -= dt;
        if (this.zoneCool > 0) return;
        const hi = (Math.random() < 0.5 ? 0 : 1) as 0 | 1;
        const h = this.halves[hi];
        h.zone = 'warn'; h.zoneT = T.zoneWarn;
        this.addSign(hi);
        this.play('warn');
        this.pill(this.ctx.t('oneway'), hi);
    }

    private addSign(hi: 0 | 1): void {
        const U = this.U, h = this.halves[hi];
        const k = 0.9 * U;
        const node = makeNode('sign', this.decorLayer, SIGN.w * k, SIGN.h * k);
        drawSpr(node.addComponent(Graphics), SIGN, k);
        const x = hi === 0 ? -this.W / 2 + 30 * U : this.W / 2 - 30 * U;
        const y = this.spawnEdgeY(h.dir, SIGN.h * k);
        node.setPosition(x, y);
        this.decor.push({ half: hi, y, h: SIGN.h * k, dir: h.dir, node });
    }

    /** Tinted stretch with arrows painted in the direction the oncoming cars drive, white lines at both ends. */
    private addZoneStrip(hi: 0 | 1, len: number): void {
        const U = this.U, h = this.halves[hi];
        const x0 = hi === 0 ? -this.W / 2 + 6 * U : 6 * U, w = this.W / 2 - 12 * U;
        const node = makeNode('zone', this.decorLayer, w, len);
        const g = node.addComponent(Graphics);
        g.fillColor = col('#E8384F21'); g.rect(-w / 2, -len / 2, w, len); g.fill();
        g.fillColor = col('#FFFFFF'); g.rect(-w / 2, -len / 2, w, 6 * U); g.fill(); g.rect(-w / 2, len / 2 - 6 * U, w, 6 * U); g.fill();
        g.fillColor = col('#FFFFFF73');
        const down = h.dir === 1;
        for (const lx of [-w / 4, w / 4]) {
            for (let y = -len / 2 + 60 * U; y < len / 2 - 60 * U; y += 120 * U) {
                const s = down ? 1 : -1;      // arrow tip points down for a normal half (oncoming cars come down)
                g.moveTo(lx - 4 * U, y + s * 27 * U); g.lineTo(lx + 4 * U, y + s * 27 * U); g.lineTo(lx + 4 * U, y - s * 9 * U);
                g.lineTo(lx + 13 * U, y - s * 9 * U); g.lineTo(lx, y - s * 27 * U); g.lineTo(lx - 13 * U, y - s * 9 * U);
                g.lineTo(lx - 4 * U, y - s * 9 * U); g.close(); g.fill();
            }
        }
        const y = h.dir === 1 ? this.H / 2 + len / 2 : -this.H / 2 - len / 2;
        node.setPosition(x0 + w / 2, y);
        node.setSiblingIndex(0);
        this.decor.push({ half: hi, y, h: len, dir: h.dir, node });
    }

    /** Zebra crossing for pedestrians: decoration only (user 2026-11-22). Level 1: across the whole road. */
    private addCrossing(half: 0 | 1 | 2): void {
        const U = this.U;
        const x0 = half === 1 ? 0 : -this.W / 2 + 6 * U;
        const x1 = half === 0 ? 0 : this.W / 2 - 6 * U;
        const w = x1 - x0, sh = 56 * U, bh = sh + 28 * U;
        const node = makeNode('crossing', this.decorLayer, w, bh);
        const g = node.addComponent(Graphics);
        g.fillColor = col(this.look.road); g.rect(-w / 2, -bh / 2, w, bh); g.fill();
        g.fillColor = col(this.look.crossing + 'CC');
        g.rect(-w / 2, bh / 2 - 4 * U, w, 4 * U); g.fill();
        g.rect(-w / 2, -bh / 2, w, 4 * U); g.fill();
        g.fillColor = col(this.look.crossing + 'E0');
        for (let x = -w / 2 + 6 * U; x + 16 * U <= w / 2 - 6 * U; x += 30 * U) { g.rect(x, -sh / 2, 16 * U, sh); }
        g.fill();
        const dir = this.halves[half === 0 ? 0 : 1].dir;
        const y = this.spawnEdgeY(dir, bh);
        node.setPosition((x0 + x1) / 2, y);
        node.setSiblingIndex(0);
        this.decor.push({ half, y, h: bh, dir, node });
    }

    private stepDecor(dt: number, v: number): void {
        // crossings every 8–12 s of road (not while an oncoming stretch is announced / running in that half)
        const sameDir = this.halves[0].dir === this.halves[1].dir;
        for (const hi of [0, 1] as const) {
            const h = this.halves[hi];
            h.crossT -= dt;
            if (h.crossT > 0) continue;
            h.crossT = rnd(T.crossEvery[0], T.crossEvery[1]);
            if (this.levelT > 0 || h.zone !== 'none') continue;
            if (sameDir) {
                if (hi === 1) continue;
                if (this.halves[1].zone !== 'none') continue;
                this.addCrossing(2);
                this.halves[1].crossT = h.crossT;
            } else this.addCrossing(hi);
        }
        const keep: Decor[] = [];
        for (const d of this.decor) {
            d.y -= d.dir * v * dt;
            d.node.setPosition(d.node.position.x, d.y);
            const gone = d.dir === 1 ? d.y + d.h / 2 < -this.H / 2 - 10 : d.y - d.h / 2 > this.H / 2 + 10;
            if (gone) { d.node.destroy(); continue; }
            keep.push(d);
        }
        this.decor = keep;
    }

    // ---------------------------------------------------------------- hits and score

    private checkHits(): void {
        const U = this.U;
        const cw = (T.carW / 2 - T.hitInset) * U, ch = (T.carH / 2 - T.hitInset) * U;
        for (const c of this.cars) {
            if (c.half === 0 && this.levelT > 0) continue;      // turning around: no collisions
            for (const o of this.objs) {
                if (o.half !== c.half || o.hit || o.knock > 0) continue;
                const ins = (o.kind === 'star' ? 2 : KINDS[o.kind as OKind].inset) * U;
                if (Math.abs(o.x - c.x) >= cw + o.w / 2 - ins) continue;
                if (Math.abs(o.y - c.y) >= ch + o.h / 2 - ins) continue;
                if (o.kind === 'star') {
                    o.hit = true; o.y = o.dir === 1 ? -1e6 : 1e6;      // removed by stepObjects
                    // star worth a random +1..+4 (user 2026-12-05; was always +3)
                    const pts = 1 + Math.floor(Math.random() * 4);
                    this.stars++; this.starPts += pts; this.addScore(pts); this.popup('+' + pts, c.x, c.y + 40 * U, '#FFD43B'); this.play('star');
                    continue;
                }
                const info = KINDS[o.kind as OKind];
                if (info.fatal && this.ctx.info.devMode) {       // developer mode: drive through, no crash
                    o.hit = true; c.bump = 0.25; this.play('bump');
                    continue;
                }
                if (info.fatal) { this.crash(c, o); return; }
                o.hit = true;
                if (o.kind === 'cone') { this.cones++; o.knock = 0.001; } else this.potholes++;
                this.addScore(-info.penalty);
                c.bump = 0.25;
                this.popup('−' + info.penalty, c.x, c.y + 40 * U, RED);
                this.play('bump');
            }
        }
    }

    private addScore(n: number): void {
        this.score = Math.max(0, this.score + n);
        if (this.score > this.maxScore) this.maxScore = this.score;
        this.updateHud();
        if (n > 0) {
            const s = this.scoreLabel.node;
            s.setScale(1.15, 1.15, 1);
            tween(s).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
        }
        if (this.level === 1 && this.maxScore >= T.level2At) { this.startLevel2(); return; }
        const t = tierIndex(this.effScore());
        if (t > this.tier) {
            this.tier = t;
            if (Number.isNaN(this.cfg.speed)) this.popup(this.ctx.t('faster'), 0, this.H / 2 - this.ctx.safeInsets.top - 150 * this.U, '#FFFFFF');
        }
    }

    // ---------------------------------------------------------------- level 2

    /** 150 points (user 2026-11-22): "Lên trình!" – the left car drives up to the top and turns around; the left
     *  half then scrolls the other way. Difficulty table starts again from the beginning. */
    private startLevel2(): void {
        this.level = 2;
        this.tier = 0;
        this.levelT = T.levelTime;
        for (const h of this.halves) { h.zone = 'none'; h.blockLane = -1; }
        this.zoneCool = rnd(T.zoneCool[0], T.zoneCool[1]);
        this.play('levelup');
        this.play('uturn');                  // tyre screech while the left car spins round (user 2026-12-06)
        this.updateHud();
        this.banner?.destroy();
        const U = this.U;
        const b = makeNode('levelup', this.hud, this.W, 140 * U);
        outlined(makeText(b, padItalic(this.ctx.t('levelUp')), Math.round(52 * U), YEL, 0, 'italic'), 6 * U, 6 * U).node.setPosition(0, 22 * U);
        const pw = 230 * U, ph = 38 * U;
        const pg = makeNode('pill', b, pw, ph).addComponent(Graphics);
        this.panel(pg, 0, 0, pw, ph, ph / 2, LIGHT, 3 * U, 4 * U);
        pg.node.setPosition(0, -40 * U);
        makeText(pg.node, this.ctx.t('levelFlip'), Math.round(16 * U), INK, 0, 'bold');
        b.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 290 * U);
        b.setScale(0.6, 0.6, 1);
        tween(b).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).delay(1.5)
            .call(() => { const op = b.addComponent(UIOpacity); tween(op).to(0.3, { opacity: 0 }).call(() => b.destroy()).start(); }).start();
        this.banner = b;
    }

    private stepLevel(dt: number): void {
        this.levelT -= dt;
        const c = this.cars[0];
        const k = Math.min(1, (T.levelTime - this.levelT) / T.turnTime);
        const e = k * k * (3 - 2 * k);
        c.y = this.bottomCarY() + (this.topCarY() - this.bottomCarY()) * e;
        c.tilt = 180 * e;
        c.flipped = false;
        if (k >= 1) { c.flipped = true; c.tilt = 0; c.y = this.topCarY(); }
        if (this.levelT <= 0) {
            this.levelT = 0;
            const h = this.halves[0];
            h.dir = -1; h.dist = 0; h.prevLen = 0; h.gapSec = 0.6; h.dash = 0;
            this.halves[1].dist = 0; this.halves[1].prevLen = 0; this.halves[1].gapSec = 0.6;
            c.flipped = true; c.tilt = 0;
        }
    }

    // ---------------------------------------------------------------- crash / end

    private crash(c: PCar, o: Obj): void {
        const U = this.U;
        this.phase = 'crash';
        this.crashT = T.crashTime;
        this.play('crash');
        this.drawCar(c, true);
        c.tilt = c.flipped ? 8 : -8; this.placeCar(c);
        const bx = (c.x + o.x) / 2, by = (c.y + o.y) / 2;
        const burst = makeNode('burst', this.fx, BURST.w * U, BURST.h * U);
        drawSpr(burst.addComponent(Graphics), BURST, U);
        burst.setPosition(bx, by);
        burst.setScale(0.3, 0.3, 1);
        tween(burst).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        const border = makeNode('border', this.fx, this.W, this.H).addComponent(Graphics);
        border.lineWidth = 8 * U; border.strokeColor = col('#E8384F8C');
        border.rect(-this.W / 2 + 4 * U, -this.H / 2 + 4 * U, this.W - 8 * U, this.H - 8 * U); border.stroke();
        const l = outlined(makeText(this.fx, padItalic(this.ctx.t('crash')), Math.round(48 * U), '#FFFFFF', 0, 'italic'), 6 * U, 6 * U);
        l.node.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 380 * U);
        this.shake();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
            extra: { passed: this.passed, stars: this.stars, starPts: this.starPts, cones: this.cones, potholes: this.potholes, level: this.level, maxScore: this.maxScore },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    /** Start screen (design artboard 5): dimmed road, wordmark "Xe Đôi", tagline, two big cars, best, Play / How to play. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.cars.forEach((c) => (c.node.active = false));
        const ov = makeNode('start', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#0E12208C'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        // wordmark: "2" in the left car's colour, "Car" in the right car's colour
        const wm = makeNode('wordmark', ov, W, 130 * U);
        const lay = wm.addComponent(Layout);
        lay.type = Layout.Type.HORIZONTAL; lay.resizeMode = Layout.ResizeMode.CONTAINER; lay.spacingX = 2 * U;
        // official name "Xe Đôi" (user 2026-12-04, was the temporary "2Car"); 84 px so it fits the screen width
        lay.spacingX = 4 * U;
        outlined(makeText(wm, 'Xe ', Math.round(84 * U), CAR_L, 0, 'italic'), 7 * U, 7 * U);
        outlined(makeText(wm, 'Đôi ', Math.round(84 * U), CAR_R, 0, 'italic'), 7 * U, 7 * U);
        wm.setPosition(0, y(170));
        makeText(ov, this.ctx.t('tagline'), Math.round(15 * U), '#C9D3E6', 0, 'semi').node.setPosition(0, y(254));
        drawSpr(g, playerSpr(this.model, CAR_L), 1.3 * U, this.laneX(1), y(384));
        drawSpr(g, playerSpr(this.model, CAR_R), 1.3 * U, this.laneX(2), y(384));
        const best = this.ctx.t('best', { score: Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0) });
        const pw = 150 * U, ph = 38 * U;
        this.panel(g, 0, y(492), pw, ph, ph / 2, LIGHT, 3 * U, 4 * U);
        makeText(ov, best, Math.round(16 * U), INK, 0, 'bold').node.setPosition(0, y(492));
        // the 4 car models (user 2026-12-06): ring = this round's model, locked = faded + lock + "Watch ad"
        this.buildModelRow(ov, y(544));
        const by = y(632);
        this.button(ov, this.ctx.t('play'), 260 * U, 64 * U, CAR_R, () => this.onPlay(), 24, 'play').setPosition(0, by);
        this.button(ov, this.ctx.t('howTo'), 260 * U, 54 * U, LIGHT, () => this.showTutorial(), 18, 'help').setPosition(0, y(714));
        this.overlay = ov;
    }

    private isModelOpen(m: ModelId): boolean {
        return FREE_MODELS.indexOf(m) >= 0 || this.ctx.storage.get<string[]>(KEY_MODELS, []).indexOf(m) >= 0;
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedModel(): ModelId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as ModelId;
        return MODEL_IDS.indexOf(k) >= 0 && this.isModelOpen(k) ? k : 'city';
    }
    /** Open model tapped: driven this round and the next ones. */
    private pickModel(m: ModelId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SEL, m);
        if (m === this.model) return;
        this.model = m;                 // beginPlaying() draws both cars again
        this.showStart();
    }

    private buildModelRow(parent: Node, y: number): void {
        const U = this.U;
        const r = 20 * U, gap = 60 * U;
        MODEL_IDS.forEach((m, i) => {
            const locked = !this.isModelOpen(m);
            const special = SPECIAL_MODELS.indexOf(m) >= 0;
            const n = makeNode('modelPick', parent, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(locked ? MUTED : LIGHT); g.strokeColor = col(INK); g.lineWidth = 2.5 * U;
            g.circle(0, 0, r); g.fill(); g.stroke();
            if (special) { g.strokeColor = col(YEL); g.lineWidth = 2 * U; g.circle(0, 0, r - 0.5 * U); g.stroke(); }
            if (m === this.model) { g.strokeColor = col(YEL); g.lineWidth = 3.5 * U; g.circle(0, 0, r + 4 * U); g.stroke(); }
            const car = makeNode('car', n);
            drawSpr(car.addComponent(Graphics), playerSpr(m, CAR_L), 0.42 * U);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockWithAd(m); else this.pickModel(m); });
            if (!locked) return;
            car.addComponent(UIOpacity).opacity = 100;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(14 * U, 14 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = col(YEL); lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = col(INK); lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = col(INK);
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            makeText(n, this.ctx.t('watchAd'), Math.round(10 * U), '#C9D3E6', 0, 'semi').node.setPosition(0, -r - 10 * U);
        });
    }

    /** Locked model tapped: rewarded ad through Core; watched to the end = open it for good and drive it this round. */
    private unlockWithAd(m: ModelId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_MODELS, []);
            if (list.indexOf(m) < 0) { list.push(m); this.ctx.storage.set(KEY_MODELS, list); }
            this.ctx.storage.set(KEY_SEL, m);
            if (this.phase !== 'start') return;
            this.model = m;
            this.play('star');
            this.showStart();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) this.showTutorial();
        else this.beginPlaying();
    }

    /** How to play (design artboard 2): halves tinted in the cars' colours, tap rings, cars switching, rule card. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.cars.forEach((c) => (c.node.active = false));
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#0E122066'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = col('#FF6B3D29'); g.rect(-W / 2, -H / 2, W / 2, H); g.fill();
        g.fillColor = col('#2BC4E829'); g.rect(0, -H / 2, W / 2, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(32 * U), '#FFFFFF', 0, 'bold'), 0, 3 * U).node.setPosition(0, y(108));
        outlined(makeText(ov, this.ctx.t('tutLeft'), Math.round(15 * U), '#FFFFFF', 160 * U, 'semi'), 0, 2 * U).node.setPosition(-W / 4, y(176));
        outlined(makeText(ov, this.ctx.t('tutRight'), Math.round(15 * U), '#FFFFFF', 160 * U, 'semi'), 0, 2 * U).node.setPosition(W / 4, y(176));
        for (const x of [-W / 4, W / 4]) {
            g.lineWidth = 3 * U; g.strokeColor = col('#FFFFFF'); g.circle(x, y(330), 28.5 * U); g.stroke();
            g.fillColor = col('#FFFFFF'); g.circle(x, y(330), 14 * U); g.fill();
        }
        // rule card
        const cw = W - 48 * U, chh = 168 * U, cy = y(520);
        this.panel(g, 0, cy, cw, chh, 16 * U, LIGHT, 3 * U, 5 * U);
        const lines = [this.ctx.t('tutLine1'), this.ctx.t('tutLine2'), this.ctx.t('tutLine3'), this.ctx.t('tutLine4')];
        const t0 = makeText(ov, this.ctx.t('tutCardTitle'), Math.round(17 * U), INK, cw - 36 * U, 'bold');
        t0.horizontalAlign = HorizontalTextAlignment.LEFT; t0.node.setPosition(0, cy + chh / 2 - 26 * U);
        lines.forEach((s, i) => {
            const l = makeText(ov, s, Math.round(15 * U), INK, cw - 36 * U, 'body');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(0, cy + chh / 2 - 56 * U - i * 26 * U);
        });
        // cars: ghost in the old lane, real one tilted in the new lane
        const carsY = y(684);
        const ghost = makeNode('ghost', ov, 0, 0);
        ghost.addComponent(UIOpacity).opacity = 77;
        const gg = ghost.addComponent(Graphics);
        drawSpr(gg, playerSpr(this.model, CAR_L), U, this.laneX(0), carsY);
        drawSpr(gg, playerSpr(this.model, CAR_R), U, this.laneX(3), carsY);
        const left = makeNode('l', ov, T.carW * U, T.carH * U); drawSpr(left.addComponent(Graphics), playerSpr(this.model, CAR_L), U);
        left.setPosition(this.laneX(1), carsY); left.angle = -12;
        const right = makeNode('r', ov, T.carW * U, T.carH * U); drawSpr(right.addComponent(Graphics), playerSpr(this.model, CAR_R), U);
        right.setPosition(this.laneX(2), carsY); right.angle = 12;
        g.strokeColor = col('#FFFFFF'); g.lineWidth = 4 * U;
        for (const [x0, x1] of [[this.laneX(0) + 20 * U, this.laneX(1) - 26 * U], [this.laneX(3) - 20 * U, this.laneX(2) + 26 * U]]) {
            g.moveTo(x0, carsY); g.lineTo(x1, carsY); g.stroke();
            const s = Math.sign(x1 - x0);
            g.moveTo(x1 - s * 12 * U, carsY + 10 * U); g.lineTo(x1, carsY); g.lineTo(x1 - s * 12 * U, carsY - 10 * U); g.stroke();
        }
        makeText(ov, this.ctx.t('tapToStart'), Math.round(14 * U), '#C9D3E6', 0, 'semi').node
            .setPosition(0, y(786));
        ov.on(Node.EventType.TOUCH_END, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.play('button');
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (design artboards 7 and 8): light card, score, "Kỷ lục mới!", best, unlock progress, rank, buttons. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#0E12208C'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const rows: [string, string][] = [];
        const lines: string[] = [];
        if (!o.trial) {
            rows.push([this.ctx.t('bestLine'), String(o.best)]);
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        }
        const pw = W - 48 * U;
        const ph = (341 + (o.newBest && !o.trial ? 40 : 0) + (o.trial ? 56 : 0) + (rows.length || lines.length ? 20 : 0)
            + rows.length * 40 + lines.length * 36) * U;
        const cy = 30 * U;
        this.panel(g, 0, cy, pw, ph, 22 * U, LIGHT, 3 * U, 8 * U);
        let y = cy + ph / 2 - 36 * U;
        makeText(ov, this.ctx.t(o.trial ? 'trialOver' : 'over'), Math.round(18 * U), MUTED, 0, 'bold').node.setPosition(0, y);
        y -= 58 * U;
        makeText(ov, padItalic(String(o.score)), Math.round(88 * U), INK, 0, 'italic').node.setPosition(0, y);
        y -= 64 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 30 * U;
            this.panel(g, 0, y, bw, bh, bh / 2, YEL, 3 * U, 3 * U);
            makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'bold').node.setPosition(0, y);
            y -= 40 * U;
        }
        const rw = pw - 44 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(15 * U), MUTED, rw, 'body').node.setPosition(0, y - 10 * U);
            y -= 56 * U;
        }
        if (rows.length || lines.length) {
            g.strokeColor = col('#C9D0DC'); g.lineWidth = 2 * U;
            for (let x = -rw / 2; x < rw / 2; x += 10 * U) { g.moveTo(x, y + 4 * U); g.lineTo(Math.min(x + 5 * U, rw / 2), y + 4 * U); }
            g.stroke();
            y -= 20 * U;
        }
        const row = (k: string, v: string) => {
            const a = makeText(ov, k, Math.round(15 * U), INK, rw, 'semi'); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, y);
            const b = makeText(ov, v, Math.round(18 * U), INK, rw, 'bold'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, y);
            y -= 40 * U;
        };
        if (rows.length) row(rows[0][0], rows[0][1]);
        for (const line of lines) {
            const l = makeText(ov, line, Math.round(15 * U), INK, rw, 'semi'); l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(0, y);
            y -= 36 * U;
        }
        for (const r of rows.slice(1)) row(r[0], r[1]);
        y -= 18 * U;
        const bw = 290 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, YEL, () => this.ctx.requestTrialAgain(), 16, 'ad')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, CAR_R, () => this.ctx.requestRestart(), 20, 'retry');
        first.setPosition(0, y - 30 * U);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 54 * U, '#FFFFFF', () => this.ctx.requestExit(), 18, 'map').setPosition(0, y - 30 * U - 80 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 54 * U, '#FFFFFF', () => this.changePick(), 15, 'swap').setPosition(-(hw / 2 + 5 * U), y - 30 * U - 80 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 54 * U, '#FFFFFF', () => this.ctx.requestExit(), 15, 'map').setPosition(hw / 2 + 5 * U, y - 30 * U - 80 * U);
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

    private button(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, size: number, icon: BtnIcon): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, w, h, 16 * U, fill, 3 * U, 6 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, 0, 'bold');
        addBtnIcon(lbl, icon, Math.round(size * 1.05 * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }

    private popup(s: string, x: number, y: number, c: string): void {
        const U = this.U;
        const n = makeNode('pop', this.fx);
        outlined(makeText(n, s, Math.round(22 * U), c, 0, 'bold'), 4 * U, 2 * U);
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.7, { position: new Vec3(0, 40 * U, 0) }).start();
        tween(op).delay(0.4).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    /** Yellow warning pill over one half ("Xe ngược chiều!"), 1.5 s. */
    private pill(s: string, hi: 0 | 1): void {
        const U = this.U;
        const n = makeNode('pill', this.fx, 170 * U, 34 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, 168 * U, 32 * U, 16 * U, YEL, 3 * U, 3 * U);
        makeText(n, s, Math.round(14 * U), INK, 0, 'bold');
        const h = this.halves[hi];
        const y = h.dir === 1 ? this.H / 2 - this.ctx.safeInsets.top - 150 * U : -this.H / 2 + this.ctx.safeInsets.bottom + 220 * U;
        n.setPosition(hi === 0 ? -this.W / 4 : this.W / 4, y);
        const op = n.addComponent(UIOpacity);
        tween(op).delay(T.zoneWarn).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    private shake(): void {
        const root = this.ctx.root;
        const p = root.position.clone();
        const d = 7 * this.U;
        tween(root).to(0.04, { position: new Vec3(p.x + d, p.y) }).to(0.04, { position: new Vec3(p.x - d, p.y) })
            .to(0.04, { position: new Vec3(p.x + d / 2, p.y) }).to(0.04, { position: p }).start();
    }

    private updateHud(): void {
        this.scoreLabel.string = String(this.score);
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        this.subLabel.string = this.level === 2 ? this.ctx.t('levelTag') : this.ctx.t('bestCaps', { score: best });
    }
}

registerGame(NS, (ctx) => new TwoCar(ctx));
