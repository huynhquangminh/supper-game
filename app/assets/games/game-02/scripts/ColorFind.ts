import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, tween, Vec3,
    HorizontalTextAlignment, VerticalTextAlignment, EventTouch, AudioClip, AudioSource, TTFFont,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

// ---------------------------------------------------------------- button icons (own copy in this game)
// Every action button has an icon (CLAUDE.md / design). Simple stroke icons drawn with Graphics in the label colour.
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
/** Puts an icon to the left of a centred label; icon + text stay centred as a pair.
 *  The label's real width is only known after it renders (and changes when a custom font arrives), so the pair is
 *  re-laid out on every SIZE_CHANGED of the label instead of measuring once. */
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

/**
 * game-02 – ColorFind (see GAME-DESIGN.md next to this folder).
 * Step 1 (playable chapter 1): start screen, first-time "how to play" modal, levels 1–7 (level 7 repeats
 * forever until chapter 2 exists), timer, tap the dot whose color equals the background, particle burst
 * + "+points", lose on wrong tap / time out, reveal card, result screen (common layout).
 * Step 1b: sounds (made by art-src/game-02/sfx.py): koto pluck climbing a Japanese scale on every correct dot,
 * level-up chime, wooden tick in the last part of the timer, crack + taiko on a wrong dot, temple bell on time up.
 * Step 2 (2026-11-24): chapter 2 = levels 8–14+ with TWO colour areas split vertically / horizontally /
 * diagonally by an ink line; each area hides one dot of its own background colour, both must be found (any order),
 * wrong dot = game over; from level 13 a "trap" dot in one area has the OTHER area's colour. Intro modal 第二章 the
 * first time (canvas artboard "Chương 2 · giới thiệu"), a short banner afterwards. Background colours now come
 * from a bigger palette drawn like a shuffled deck (no repeats until every colour was used).
 * Not yet: music, game font (system fonts for now).
 * Dev (browser Preview): ?cfLevel=8 starts every run at that level.
 *
 * Sizes are in "mock units" (U): screens were designed 390 U wide (canvas "Game màu — Phác thảo layout"),
 * U = ctx.width / 390. Colors are generated in OKLab so "how different" means the same for every hue.
 */
const NS = 'game-02';

// ---------------------------------------------------------------- tunables (tweak while play-testing)

type Split = 'v' | 'h' | 'd';
/** dots = dots on screen (chapter 2: dots PER AREA). rounds = rounds before the next level, 0 = endless.
 *  two = chapter 2 (two areas); split = possible split kinds (random among them); trap = one trap dot. */
interface Level { dots: number; rounds: number; time: number; two?: boolean; split?: Split[]; trap?: boolean }

/** Chapter 1 levels (user, 2026-11-21) + chapter 2 levels (GAME-DESIGN C, chốt). */
const LEVELS: Level[] = [
    { dots: 2, rounds: 2, time: 3.0 },
    { dots: 3, rounds: 2, time: 3.3 },
    { dots: 5, rounds: 3, time: 3.6 },
    { dots: 7, rounds: 3, time: 4.0 },
    { dots: 8, rounds: 3, time: 4.4 },
    { dots: 10, rounds: 3, time: 4.8 },
    { dots: 12, rounds: 3, time: 5.2 },
    // chapter 2 – two areas
    { dots: 2, rounds: 3, time: 4.0, two: true, split: ['v'] },
    { dots: 3, rounds: 3, time: 4.4, two: true, split: ['h'] },
    { dots: 4, rounds: 3, time: 4.8, two: true, split: ['v', 'h'] },
    { dots: 4, rounds: 3, time: 5.2, two: true, split: ['d'] },
    { dots: 5, rounds: 3, time: 5.6, two: true, split: ['d'] },
    { dots: 6, rounds: 4, time: 6.0, two: true, split: ['v', 'h', 'd'], trap: true },
    { dots: 6, rounds: 0, time: 6.0, two: true, split: ['v', 'h', 'd'], trap: true },   // 14+: endless
];
const CHAPTER2_INDEX = LEVELS.findIndex((l) => l.two);
/** Every level's round time × 0.9 (user 2026-11-25: 10 % less time; table values above unchanged). */
const TIME_MUL = 0.9;

const T = {
    /** Color difference of the wrong dots, in OKLab ΔE × 100 (≈2 is barely visible). */
    deStart: 10,         // level 1, first round
    dePerLevel: 0.9,     // each level starts a bit closer...
    dePerRound: 1.0,     // ...and every round of the same level gets closer (saw-tooth difficulty)
    deMin: 2.6,          // never closer than this
    // "Closest" decoys (user, 2026-11-22): at least this share of ALL dots must be very close to the background,
    // and never fewer than nearMin[level] (levels 1–2: 1, 3–4: 2, 5+: 3). The other decoys are a bit easier.
    nearShare: 0.4,
    nearMin: [1, 1, 2, 2, 3, 3, 3],
    nearBand: [0.85, 1.0] as [number, number],   // × de for the closest decoys
    farBand: [1.25, 1.8] as [number, number],    // × de for the other decoys
    lightShare: 0.45,    // how often the difference is mostly lightness / chroma / hue (color-blind friendly)
    chromaShare: 0.35,
    dotGap: 12,          // min space between two dots (U)
    tapSlop: 6,          // extra tap radius around a dot (U)
    burstParts: 18,
    burstInk: 6,
    tickFrom: 0.35,      // start ticking when this share of the round time is left
    tickSlow: 0.5,       // s between ticks...
    tickFast: 0.25,      // ...and in the last second
    // chapter 2 [Đề xuất, tweak while play-testing]: colours start easier (two areas to search), get closer every
    // level and round, and reach deMin during the endless level 14+
    c2DeStart: 6.0, c2DePerLevel: 0.5, c2DePerRound: 0.4,
    pairMinDe: 25,       // the two area colours are at least this far apart (ΔE×100), so they never look alike
    lineW: 6,            // ink line between the two areas (U)
    lineGap: 8,          // a dot stays this far from the ink line (U, beyond its radius)
    bannerTime: 1.2,
    // background music (user 2026-12-04; art-src/game-02/music.py): stem volumes, layer from level 4 (index 3), fade speed /s
    musicBase: 0.32, musicLayer: 0.26, musicTaiko: 0.3, musicLayerFrom: 3, musicFade: 0.25,     // s of the "第二章" banner when the intro was already seen
};

const SOUNDS = ['pick_0', 'pick_1', 'pick_2', 'pick_3', 'pick_4', 'pick_5', 'pick_6', 'pick_7',
    'levelup', 'tick', 'wrong', 'timeup', 'button', 'chapter2',
    'music_base', 'music_layer', 'music_taiko'] as const;
type SoundName = typeof SOUNDS[number];
const PICK_NOTES = 8;

/** Dot diameter (U) by number of dots. */
function dotSize(n: number): number { return n <= 3 ? 92 : n <= 5 ? 86 : n <= 8 ? 76 : 68; }

const P = {
    washi: '#F3EEE3', ink: '#1B1B1B', muted: '#5E5A52', track: '#DCD4C3', shu: '#C8372D',
    gold: '#D4A83A', dim: '#8C877C', white: '#FFFFFF',
};
/** Background colors: Japanese traditional colors (names not shown – user, 2026-11-21). 30 colours since
 *  2026-11-24 (user: "colours repeat too often"); drawn from a shuffled deck, see ColorFind.nextBg(). */
const BG_COLORS = [
    '#FEDFE1', '#F8B500', '#C5C56A', '#B7282E', '#00A3AF', '#BBA1CB',
    '#68BE8D', '#ED6D3D', '#223A70', '#F4B3C2', '#928C36', '#165E83',
    '#DC9FB4', '#E16B8C', '#F7D94C', '#BEC23F', '#7BA23F', '#00896C',
    '#006284', '#005CAF', '#8B81C3', '#6F3381', '#77428D', '#EEA9A9',
    '#58B2DC', '#7DB9DE', '#A8D8B9', '#F17C67', '#C99833', '#6A4028',
];
const ICON_SLICES = ['#F8B500', '#B7282E', '#00A3AF', '#68BE8D', '#BBA1CB'];
const FAN = ['#FEDFE1', '#F8B500', '#C5C56A', '#B7282E', '#00A3AF', '#BBA1CB', '#223A70'];

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi',
        title: 'Soi Màu', hint: 'Chạm vào chấm trùng màu nền', best: 'Kỷ lục · {score}', play: 'Chơi',
        howTo: 'Cách chơi', level: 'Cấp {n}', round: 'Vòng {i}/{n}', find: 'Tìm chấm cùng màu nền',
        tut1: 'Tìm chấm trùng màu nền và chạm vào nó.', tut2: 'Hết giờ hoặc chạm sai là kết thúc ván.',
        tut3: 'Điểm mỗi vòng = cấp + số giây còn lại.', tut4: 'Lên cấp: thêm chấm, màu sát nhau hơn.',
        tutStart: 'Bắt đầu chơi', tutOk: 'Đã hiểu',
        wrong: 'Lệch một chút!', timeUp: 'Hết giờ!', stoppedAt: 'Dừng ở Cấp {n} · {round}',
        yourPick: 'Bạn chọn', background: 'Màu nền', tapResult: 'Chạm để xem kết quả',
        result: 'Kết quả', points: 'điểm', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn', maxLevel: 'Cấp cao nhất',
        rank: 'Hạng tạm thời (3 ngày)', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Chơi thử thêm',
        trialNote: 'Ván chơi thử – không tính hạng', unlocked: 'Đã mở khóa {game}!',
        roundInf: 'Vòng {i}', found: 'Đã tìm {n}/2 · mỗi vùng 1 chấm', chapter2: 'Chương 2',
        c2Title: 'Chương 2 · Hai vùng màu', c2l1: 'Màn hình chia thành 2 vùng màu.',
        c2l2: 'Mỗi vùng có 1 chấm trùng màu nền của vùng đó. Chọn đủ 2 chấm, thứ tự tùy ý.',
        c2l3: 'Chạm sai 1 chấm là kết thúc. Điểm được cộng khi chọn xong cả 2.', continue: 'Tiếp tục',
    },
    en: {
        waitTap: 'Tap to play',
        title: 'Color Spot', hint: 'Tap the dot that matches the background', best: 'Best · {score}', play: 'Play',
        howTo: 'How to play', level: 'Level {n}', round: 'Round {i}/{n}', find: 'Find the dot matching the background',
        tut1: 'Find the dot that matches the background and tap it.', tut2: 'Run out of time or tap a wrong dot and the game ends.',
        tut3: 'Points per round = level + seconds left.', tut4: 'Each level adds dots and makes colors closer.',
        tutStart: 'Start playing', tutOk: 'Got it',
        wrong: 'So close!', timeUp: "Time's up!", stoppedAt: 'Stopped at Level {n} · {round}',
        yourPick: 'Your pick', background: 'Background', tapResult: 'Tap to see results',
        result: 'Results', points: 'points', newBest: 'New best!', bestLine: 'Your best', maxLevel: 'Highest level',
        rank: 'Temporary rank (3 days)', again: 'Play again', toMap: 'Back to map', trialAgain: 'Try again',
        trialNote: 'Trial round – not ranked', unlocked: '{game} unlocked!',
        roundInf: 'Round {i}', found: 'Found {n}/2 · one per area', chapter2: 'Chapter 2',
        c2Title: 'Chapter 2 · Two colour areas', c2l1: 'The screen is split into 2 colour areas.',
        c2l2: 'Each area hides 1 dot matching its own background. Find both, in any order.',
        c2l3: 'One wrong dot ends the game. Points come when both are found.', continue: 'Continue',
    },
};

const KEY_TUTORIAL = 'tutorialSeen';
const KEY_TUTORIAL2 = 'chapter2Seen';

/** DEV ONLY (browser Preview): `?cfLevel=8` starts every run at that level (1-based). Ignored on native. */
function devStartLevel(): number {
    try {
        if (typeof location === 'undefined') return 0;
        const v = parseInt(new URLSearchParams(location.search).get('cfLevel') ?? '', 10);
        return Number.isFinite(v) && v > 1 ? Math.min(v, LEVELS.length) - 1 : 0;
    } catch { return 0; }
}

/** Drives ColorFind.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game02ColorFindTicker')
export class Game02ColorFindTicker extends Component {
    owner: ColorFind | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 20)); }
}

// ---------------------------------------------------------------- color math (sRGB <-> OKLab)

type Lab = [number, number, number];

function toLinear(c: number): number { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function toGamma(c: number): number { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }

function hexToLab(hex: string): Lab {
    const r = toLinear(parseInt(hex.slice(1, 3), 16) / 255);
    const g = toLinear(parseInt(hex.slice(3, 5), 16) / 255);
    const b = toLinear(parseInt(hex.slice(5, 7), 16) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
        0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    ];
}

/** OKLab -> hex, or null when the color is outside sRGB. */
function labToHex(c: Lab): string | null {
    const l = Math.pow(c[0] + 0.3963377774 * c[1] + 0.2158037573 * c[2], 3);
    const m = Math.pow(c[0] - 0.1055613458 * c[1] - 0.0638541728 * c[2], 3);
    const s = Math.pow(c[0] - 0.0894841775 * c[1] - 1.2914855480 * c[2], 3);
    const rgb = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ];
    let out = '#';
    for (const v of rgb) {
        if (v < -0.001 || v > 1.001) return null;
        const byte = Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, v)))) * 255);
        out += (byte < 16 ? '0' : '') + byte.toString(16).toUpperCase();
    }
    return out;
}

function deltaE(a: Lab, b: Lab): number {
    return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) * 100;
}

/** A color between `lo` and `hi` (ΔE×100) away from `base`, mostly along lightness, chroma or hue. */
function nearColor(base: string, lo: number, hi: number, used: Set<string>): string {
    const de = (lo + hi) / 2;
    const lab = hexToLab(base);
    const C = Math.hypot(lab[1], lab[2]);
    const h = Math.atan2(lab[2], lab[1]);
    for (let tries = 0; tries < 40; tries++) {
        const size = (lo + Math.random() * (hi - lo)) / 100;
        const r = Math.random();
        const main = r < T.lightShare ? 0 : r < T.lightShare + T.chromaShare ? 1 : 2;
        const w = [0.2, 0.2, 0.2].map((x, i) => (i === main ? 1 : (Math.random() - 0.5) * 2 * x));
        const len = Math.hypot(w[0], w[1], w[2]);
        const sign = () => (Math.random() < 0.5 ? -1 : 1);
        const dL = sign() * Math.abs(w[0] / len) * size;
        const dC = sign() * Math.abs(w[1] / len) * size;
        const dArc = sign() * Math.abs(w[2] / len) * size;
        const C2 = Math.max(0, C + dC);
        const h2 = h + dArc / Math.max(C2, 0.03);
        const cand = labToHex([lab[0] + dL, C2 * Math.cos(h2), C2 * Math.sin(h2)]);
        if (!cand || used.has(cand)) continue;
        const real = deltaE(hexToLab(cand), lab);   // 8-bit rounding moves it a little
        if (real < lo * 0.9 || real > hi * 1.1) continue;
        used.add(cand);
        return cand;
    }
    // Fallback: plain lightness step (always in gamut for our palette)
    for (let k = 1; k < 20; k++) {
        const cand = labToHex([lab[0] + (k % 2 ? 1 : -1) * (de / 100) * (1 + k * 0.1), lab[1], lab[2]]);
        if (cand && !used.has(cand)) { used.add(cand); return cand; }
    }
    return base;
}

/** Same color, a bit lighter or darker (for the burst particles, so they show on the same background). */
function shade(hex: string, dL: number): string {
    const lab = hexToLab(hex);
    const L = Math.min(0.98, Math.max(0.05, lab[0] + dL));
    // vivid colors leave sRGB when made lighter/darker: pull chroma in until it fits
    for (let k = 1; k > 0.05; k *= 0.85) {
        const out = labToHex([L, lab[1] * k, lab[2] * k]);
        if (out) return out;
    }
    return hex;
}

// ---------------------------------------------------------------- small helpers (own to this game)

function col(hex: string, alpha = 255): Color { const c = new Color().fromHEX(hex); c.a = alpha; return c; }

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}

interface TextOpts { serif?: boolean; bold?: boolean; width?: number; align?: 'left' | 'center' | 'right'; lineHeight?: number }

/**
 * Fonts of the approved design canvas (artboard "Màn bắt đầu", user 2026-12-04: use them): own copies in fonts/ (SIL OFL),
 * cut to Latin + Vietnamese (the JP one to the few kanji/kana the game shows):
 * - Noto Serif JP 700 / 500: kanji and kana (色探し, 第一章, 得点, 終, 結果, 遊び方…)
 * - Noto Serif 700 / 600: serif Latin text (title "ColorFind", buttons, level, score, result number)
 * - Be Vietnam Pro 600 / 400: body text (hints, "Kỷ lục", tutorial lines, tags)
 * System fonts are only a fallback while the files load (CLAUDE.md rule 5).
 */
type FontKind = 'jpB' | 'jpM' | 'serifB' | 'serifSB' | 'sansSB' | 'sansR';
const FONT_FILES: Record<FontKind, string> = {
    jpB: 'fonts/NotoSerifJP-Bold', jpM: 'fonts/NotoSerifJP-Medium',
    serifB: 'fonts/NotoSerif-Bold', serifSB: 'fonts/NotoSerif-SemiBold',
    sansSB: 'fonts/BeVietnamPro-SemiBold', sansR: 'fonts/BeVietnamPro-Regular',
};
const FONTS: Partial<Record<FontKind, TTFFont>> = {};
const CJK = /[\u3040-\u30ff\u4e00-\u9fff]/;      // plain ranges (no \p{...}: native V8 has no ICU)
function fontKind(s: string, o: TextOpts): FontKind {
    const bold = o.bold ?? true;
    if (o.serif && CJK.test(s)) return bold ? 'jpB' : 'jpM';
    if (o.serif) return bold ? 'serifB' : 'serifSB';
    return bold ? 'sansSB' : 'sansR';
}

function makeText(parent: Node, s: string, size: number, hex: string, o: TextOpts = {}): Label {
    const n = makeNode('text', parent, o.width ?? 0, size * 1.4);
    const l = n.addComponent(Label);
    const f = FONTS[fontKind(s, o)];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else {                                                   // fallback while the font files load only
        l.useSystemFont = true;
        l.fontFamily = o.serif ? 'Times New Roman' : 'Arial';
        l.isBold = o.bold ?? true;
    }
    l.fontSize = Math.round(size); l.lineHeight = Math.round(o.lineHeight ?? size * 1.3);
    l.color = col(hex);
    l.horizontalAlign = o.align === 'left' ? HorizontalTextAlignment.LEFT : o.align === 'right' ? HorizontalTextAlignment.RIGHT : HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    // wrapping labels: wrap mode + width BEFORE the text (with a TTF font the label measured the text right away in
    // NONE mode and kept a very narrow width: the How-to-play lines came out one word per line, bug 2026-12-05)
    if (o.width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(o.width, size * 1.4);
    }
    l.string = s;
    return l;
}

/** Box with ink border and a thick "pressed" bottom edge (the game's own buttons/cards). */
function drawCard(g: Graphics, w: number, h: number, r: number, fill: string, border: number, drop: number): void {
    if (drop > 0) {
        g.fillColor = col(P.ink);
        g.roundRect(-w / 2, -h / 2 - drop, w, h, r); g.fill();
    }
    g.fillColor = col(fill);
    g.roundRect(-w / 2, -h / 2, w, h, r); g.fill();
    if (border > 0) {
        g.lineWidth = border; g.strokeColor = col(P.ink);
        g.roundRect(-w / 2, -h / 2, w, h, r); g.stroke();
    }
}

/** Points of an arc (degrees, math orientation: 0 = right, counter-clockwise). */
function arcPoints(cx: number, cy: number, r: number, fromDeg: number, toDeg: number, steps = 24): [number, number][] {
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
        const a = ((fromDeg + (toDeg - fromDeg) * (i / steps)) * Math.PI) / 180;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
}

// ---------------------------------------------------------------- the game

/** region: 0 / 1 = which area the dot is in (chapter 1: always 0). found: chapter 2, already picked. */
interface Dot { x: number; y: number; d: number; color: string; correct: boolean; node: Node; region: number; found: boolean }
type Phase = 'start' | 'playing' | 'intro' | 'reveal' | 'result';
type Pt = [number, number];

/** Sutherland–Hodgman: the part of a convex polygon where f(x, y) >= 0 (f linear). */
function clipHalf(poly: Pt[], f: (x: number, y: number) => number): Pt[] {
    const out: Pt[] = [];
    for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const fa = f(a[0], a[1]), fb = f(b[0], b[1]);
        if (fa >= 0) out.push(a);
        if ((fa >= 0) !== (fb >= 0)) {
            const t = fa / (fa - fb);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
    }
    return out;
}

export class ColorFind implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game02ColorFindTicker;
    private screen: Node | null = null;
    private modal: Node | null = null;
    private waitL: Label | null = null; private waitT = 0;      // "Tap to play": set = waiting for the first touch
    private phase: Phase = 'start';
    private paused = false;

    // run state
    private level = 0;           // index in LEVELS
    private roundInLevel = 0;
    private roundsDone = 0;
    private score = 0;
    private taps = 0;
    private playedMs = 0;
    private timeLeft = 0;
    private timeTotal = 1;
    private bgColor = BG_COLORS[0];
    private bgDeck: string[] = [];   // shuffled colours still to come (refilled when empty)
    // chapter 2
    private regionBg: [string, string] = [BG_COLORS[0], BG_COLORS[1]];
    private lineA: Pt = [0, 0];      // ink line from lineA to lineB; area 0 = left of A→B (positive side)
    private lineB: Pt = [0, 1];
    private found = 0;
    private dots: Dot[] = [];
    private lastOutcome: RoundOutcome | null = null;
    private lostReason: 'wrong' | 'time' = 'wrong';
    private nextTickAt = 0;      // timeLeft value at which the next tick sound plays
    private noteIndex = 0;       // pitch of the next "correct" pluck (climbs, resets each level)

    // sound
    private readonly audio: AudioSource;
    private readonly snd: Partial<Record<SoundName, AudioClip>> = {};
    private sfxOn: boolean;
    // background music (user 2026-12-04): 3 stems of the same length played together; layers come in by level
    private musicOn: boolean;
    private readonly mBase: AudioSource;
    private readonly mLayer: AudioSource;
    private readonly mTaiko: AudioSource;
    private destroyed = false;

    // play screen parts
    private bgGfx: Graphics | null = null;
    private dotLayer: Node | null = null;
    private fxLayer: Node | null = null;
    private levelLabel: Label | null = null;
    private roundLabel: Label | null = null;
    private scoreLabel: Label | null = null;
    private timeLabel: Label | null = null;
    private barFill: Graphics | null = null;
    private barWidth = 0;
    private barRed = false;
    private tagLabel: Label | null = null;
    private tagGfx: Graphics | null = null;
    private chapterLabel: Label | null = null;
    private areaTop = 0;       // y (centre origin, up) of the play area's top edge
    private areaBottom = 0;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width;
        this.H = ctx.height;
        this.U = ctx.width / 390;
        this.ticker = ctx.root.addComponent(Game02ColorFindTicker);
        this.ticker.owner = this;
        this.sfxOn = ctx.audio.sfx;
        this.musicOn = ctx.audio.music;
        this.audio = ctx.root.addComponent(AudioSource);
        const stem = (name: string) => {
            const a = makeNode(name, ctx.root).addComponent(AudioSource);
            a.loop = true; a.volume = 0; a.playOnAwake = false;
            return a;
        };
        this.mBase = stem('musicBase'); this.mLayer = stem('musicLayer'); this.mTaiko = stem('musicTaiko');
        this.loadSounds();
    }

    private loadSounds(): void {
        const b = this.ctx.bundle;
        if (!b) return;          // fallback mode: silent
        for (const name of SOUNDS) {
            b.load(`sounds/${name}`, AudioClip, (err: Error | null, clip: AudioClip) => { if (!err) this.snd[name] = clip; });
        }
    }

    private play(name: SoundName, volume = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, volume);
    }

    private t(key: string, params?: Record<string, string | number>): string { return this.ctx.t(key, params); }
    private u(v: number): number { return v * this.U; }
    /** y (centre origin) for a distance measured from the top of the safe area. */
    private fromTop(v: number): number { return this.H / 2 - this.ctx.safeInsets.top - v; }
    private fromBottom(v: number): number { return -this.H / 2 + this.ctx.safeInsets.bottom + v; }

    private newScreen(bg: string): Node {
        this.modal = null;
        this.screen?.destroy();
        const s = makeNode('screen', this.ctx.root, this.W, this.H);
        const g = s.addComponent(Graphics);
        g.fillColor = col(bg);
        g.rect(-this.W / 2, -this.H / 2, this.W, this.H); g.fill();
        this.screen = s;
        return s;
    }

    // ---------------------------------------------------------------- GameModule (called by Core)

    /** Fonts first (max ~2.5 s, then system fallback), so every screen is drawn with the design's fonts. */
    start(): void {
        let shown = false;
        const show = () => {
            if (shown || this.destroyed) return;
            shown = true;
            if (this.phase === 'start' && !this.screen) this.showStart();
        };
        this.loadFonts().then(() => {
            // fonts came after the 2.5 s fallback: the start screen was drawn with system fonts, draw it again
            if (shown && !this.destroyed && this.phase === 'start' && !this.modal) this.showStart();
            show();
        });
        setTimeout(show, 2500);
    }
    pause(): void { this.paused = true; this.audio.stop(); this.pauseMusic(); }

    onAudioChanged(a: AudioState): void {
        this.sfxOn = a.sfx; if (!a.sfx) this.audio.stop();
        this.musicOn = a.music;
        if (!a.music) this.stopMusic();
        else if (this.phase === 'playing' && !this.paused) this.startMusic();
    }
    resume(): void {
        this.paused = false;
        if (this.musicOn && this.phase === 'playing') [this.mBase, this.mLayer, this.mTaiko].forEach((m) => { if (m.clip) m.play(); });
    }

    restart(): void {
        this.paused = false;
        this.beginRun();
    }

    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
    }

    destroy(): void {
        this.destroyed = true;
        this.stopMusic();
        this.ticker.owner = null;
        this.screen = null;
    }

    // ---------------------------------------------------------------- fonts + music

    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const kinds = Object.keys(FONT_FILES) as FontKind[];
        return Promise.all(kinds.map((k) => new Promise<void>((res) => {
            if (FONTS[k]) { res(); return; }
            b.load(FONT_FILES[k], TTFFont, (err: Error | null, f: TTFFont) => { if (!err && f) FONTS[k] = f; res(); });
        }))).then(() => undefined);
    }

    /** Target volume of each stem for the current level: base always, layer from level 4, taiko in chapter 2. */
    private musicTargets(): [number, number, number] {
        return [T.musicBase, this.level >= T.musicLayerFrom ? T.musicLayer : 0, this.level >= CHAPTER2_INDEX ? T.musicTaiko : 0];
    }

    /** All stems from the start together (same length, so they stay in step). */
    private startMusic(): void {
        if (!this.musicOn) return;
        const c = [this.snd.music_base, this.snd.music_layer, this.snd.music_taiko];
        const src = [this.mBase, this.mLayer, this.mTaiko];
        const vol = this.musicTargets();
        src.forEach((m, i) => {
            m.stop();
            if (!c[i]) return;
            m.clip = c[i]!;
            m.volume = vol[i];
            m.play();
        });
    }

    private pauseMusic(): void { [this.mBase, this.mLayer, this.mTaiko].forEach((m) => { if (m.playing) m.pause(); }); }
    private stopMusic(): void { [this.mBase, this.mLayer, this.mTaiko].forEach((m) => m.stop()); }

    /** Layers fade in / out smoothly when the level changes. */
    private rampMusic(dt: number): void {
        const vol = this.musicTargets();
        [this.mBase, this.mLayer, this.mTaiko].forEach((m, i) => {
            const d = vol[i] - m.volume;
            if (Math.abs(d) > 0.001) m.volume += Math.sign(d) * Math.min(Math.abs(d), dt * T.musicFade);
        });
    }

    // ---------------------------------------------------------------- buttons

    private button(parent: Node, label: string, w: number, h: number, fill: string, textHex: string, onTap: () => void, icon?: BtnIcon): Node {
        const n = makeNode('button', parent, w, h);
        const face = makeNode('face', n, w, h);
        const g = face.addComponent(Graphics);
        drawCard(g, w, h, this.u(6), fill, this.u(3), 0);
        const drop = makeNode('drop', n, w, h);
        drop.setSiblingIndex(0);
        const dg = drop.addComponent(Graphics);
        dg.fillColor = col(P.ink);
        dg.roundRect(-w / 2, -h / 2 - this.u(5), w, h, this.u(6)); dg.fill();
        const lbl = makeText(face, label, h * 0.36, textHex, { serif: true });
        if (icon) addBtnIcon(lbl, icon, Math.round(h * 0.38), col(textHex));
        const down = new Vec3(0, -this.u(3), 0), up = new Vec3(0, 0, 0);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(down));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(up));
        n.on(Node.EventType.TOUCH_END, () => { face.setPosition(up); this.play('button'); onTap(); });
        return n;
    }

    private pauseCornerSafe(): number { return this.ctx.reservedTopLeft.width; }

    // ---------------------------------------------------------------- start screen

    private showStart(): void {
        this.phase = 'start';
        const s = this.newScreen(P.washi);
        const usable = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        const y = (k: number) => this.fromTop(usable * k);

        const side = makeText(s, '色\n探\nし', this.u(15), P.muted, { serif: true, bold: false, lineHeight: this.u(24) });
        side.node.setPosition(this.W / 2 - this.u(32), this.fromTop(this.u(64)));

        this.drawIcon(s, 0, y(0.24), this.u(96));

        makeText(s, this.t('title'), this.u(42), P.ink, { serif: true }).node.setPosition(0, y(0.45));
        makeText(s, this.t('hint'), this.u(14), P.muted, { bold: false }).node.setPosition(0, y(0.45) - this.u(40));

        // best line between two rules
        const bestY = y(0.555);
        makeText(s, this.t('best', { score: this.ctx.info.bestScore }), this.u(15), P.ink).node.setPosition(0, bestY);
        const rules = makeNode('rules', s);
        const rg = rules.addComponent(Graphics);
        rg.fillColor = col(P.ink);
        const ruleW = this.u(80);
        rg.rect(-this.u(160), bestY - this.u(1), ruleW, this.u(2));
        rg.rect(this.u(80), bestY - this.u(1), ruleW, this.u(2));
        rg.fill();

        this.button(s, this.t('play'), this.u(210), this.u(64), P.shu, P.washi, () => this.onPlay(), 'play').setPosition(0, y(0.65));
        this.outlinePill(s, this.t('howTo'), () => this.showTutorial(false)).setPosition(0, y(0.65) - this.u(78));

        this.drawFan(s);
    }

    private outlinePill(parent: Node, label: string, onTap: () => void): Node {
        const w = this.u(150), h = this.u(44);
        const n = makeNode('pill', parent, w, h);
        const g = n.addComponent(Graphics);
        g.lineWidth = this.u(2); g.strokeColor = col(P.ink);
        g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.stroke();
        const lbl = makeText(n, label, this.u(15), P.ink);
        addBtnIcon(lbl, 'help', Math.round(this.u(17)), col(P.ink));
        n.on(Node.EventType.TOUCH_END, () => { this.play('button'); onTap(); });
        return n;
    }

    /** Game icon: 5-slice "pizza", the bottom slice pulled out with a gold kintsugi crack. */
    private drawIcon(parent: Node, x: number, y: number, r: number): void {
        const n = makeNode('icon', parent, r * 2.2, r * 2.2);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        const k = r / 96;
        g.fillColor = col(P.ink, 38);
        g.ellipse(0, -r * 1.16, r * 0.83, r * 0.1); g.fill();
        for (let i = 0; i < 5; i++) {
            const a0 = 90 - i * 72, a1 = a0 - 72;
            const off = i === 2 ? -9 * k : 0;
            const pts = arcPoints(0, off, r, a0, a1, 16);
            g.moveTo(0, off);
            for (const p of pts) g.lineTo(p[0], p[1]);
            g.close();
            g.fillColor = col(ICON_SLICES[i]);
            g.fill();
            g.lineWidth = 6 * k; g.strokeColor = col(P.ink);
            g.lineJoin = Graphics.LineJoin.ROUND;
            g.stroke();
        }
        const crack: [number, number][] = [[0, -14], [-9, -33], [6, -46], [-7, -65], [3, -82], [-3, -95]];
        const branch: [number, number][] = [[6, -46], [26, -58]];
        const line = (pts: [number, number][], w: number, hex: string) => {
            g.lineWidth = w * k; g.strokeColor = col(hex);
            g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            g.moveTo(pts[0][0] * k, pts[0][1] * k - 9 * k);
            for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * k, pts[i][1] * k - 9 * k);
            g.stroke();
        };
        line(crack, 8, P.ink); line(branch, 7, P.ink);
        line(crack, 4, P.gold); line(branch, 3, P.gold);
    }

    /** Fan of paper color samples at the bottom of the start screen (decoration). */
    private drawFan(parent: Node): void {
        const cardW = this.u(44), cardH = this.u(110);
        const baseY = -this.H / 2 + this.u(30);
        FAN.forEach((hex, i) => {
            const k = i - 3;
            const n = makeNode('fan', parent, cardW, cardH);
            n.setPosition(k * this.u(38), baseY - Math.abs(k) * this.u(4));
            n.angle = -k * 8;
            const g = n.addComponent(Graphics);
            g.fillColor = col(hex);
            g.rect(-cardW / 2, -cardH / 2, cardW, cardH); g.fill();
            g.lineWidth = this.u(2); g.strokeColor = col(P.ink);
            g.rect(-cardW / 2, -cardH / 2, cardW, cardH); g.stroke();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) this.showTutorial(true);
        else this.beginRun();
    }

    // ---------------------------------------------------------------- how-to-play modal

    private showTutorial(thenPlay: boolean): void {
        if (!this.screen) return;
        this.modal?.destroy();
        const m = makeNode('tutorial', this.screen, this.W, this.H);
        this.modal = m;
        const dim = m.addComponent(Graphics);
        dim.fillColor = col(P.ink, 150);
        dim.rect(-this.W / 2, -this.H / 2, this.W, this.H); dim.fill();
        m.on(Node.EventType.TOUCH_END, () => undefined);   // swallow taps behind the modal

        const cw = this.W - this.u(40), ch = this.u(400);
        const card = makeNode('card', m, cw, ch);
        card.setPosition(0, this.u(10));
        drawCard(card.addComponent(Graphics), cw, ch, this.u(10), P.washi, this.u(3), this.u(6));

        const left = -cw / 2 + this.u(22);
        let y = ch / 2 - this.u(40);
        const title = makeText(card, this.t('howTo'), this.u(26), P.ink, { serif: true, align: 'left', width: cw - this.u(120) });
        title.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        title.node.setPosition(left, y);
        makeText(card, '遊び方', this.u(14), P.shu, { serif: true }).node.setPosition(cw / 2 - this.u(52), y);

        y -= this.u(56);
        const nums = ['一', '二', '三', '四'];
        ['tut1', 'tut2', 'tut3', 'tut4'].forEach((key, i) => {
            makeText(card, nums[i], this.u(15), P.shu, { serif: true }).node.setPosition(left + this.u(6), y);
            const l = makeText(card, this.t(key), this.u(15), P.ink, { bold: i === 0, align: 'left', width: cw - this.u(80) });
            l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
            l.node.setPosition(left + this.u(28), y);
            y -= this.u(50);
        });

        const label = thenPlay ? this.t('tutStart') : this.t('tutOk');
        this.button(card, label, cw - this.u(44), this.u(56), P.shu, P.washi, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            m.destroy();
            this.modal = null;
            if (thenPlay) this.beginRun();
        }).setPosition(0, -ch / 2 + this.u(52));
    }

    // ---------------------------------------------------------------- play screen

    private beginRun(): void {
        this.level = devStartLevel(); this.roundInLevel = 0; this.roundsDone = 0;
        this.score = 0; this.taps = 0; this.playedMs = 0;
        this.noteIndex = 0;
        this.buildPlayScreen();
        this.phase = 'playing';
        this.startMusic();
        this.showWait();
    }

    /** "Tap to play" (user 2026-12-27): plain paper, no colour and no dots yet, so nobody can study the answer; the clock waits. */
    private showWait(): void {
        this.dots = [];
        this.timeTotal = this.timeLeft = LEVELS[this.level].time * TIME_MUL;
        this.updateHud();
        this.waitT = 0;
        this.waitL = makeText(this.fxLayer!, this.t('waitTap'), this.u(32), P.ink, { serif: true });
        this.waitL.node.setPosition(0, (this.areaTop + this.areaBottom) / 2);
    }
    private endWait(): void {
        this.waitL?.node.destroy(); this.waitL = null;
        this.ctx.roundStarted();
        this.newRound();
    }

    private buildPlayScreen(): void {
        const s = this.newScreen(P.washi);
        const bg = makeNode('bg', s, this.W, this.H);
        this.bgGfx = bg.addComponent(Graphics);

        const headerH = this.ctx.safeInsets.top + this.u(104);
        this.areaTop = this.H / 2 - headerH - this.u(16);
        this.areaBottom = this.fromBottom(this.u(64));

        this.dotLayer = makeNode('dots', s, this.W, this.H);
        this.fxLayer = makeNode('fx', s, this.W, this.H);

        // one touch catcher for the whole play area: nearest dot within its radius wins (round hit-test)
        const touch = makeNode('touch', s, this.W, this.H);
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => this.onTouch(e, touch));

        // header band (washi, ink rule at the bottom); Core draws its pause button over the top-left corner
        const header = makeNode('header', s, this.W, headerH);
        header.setPosition(0, this.H / 2 - headerH / 2);
        const hg = header.addComponent(Graphics);
        hg.fillColor = col(P.washi);
        hg.rect(-this.W / 2, -headerH / 2, this.W, headerH); hg.fill();
        hg.fillColor = col(P.ink);
        hg.rect(-this.W / 2, -headerH / 2, this.W, this.u(3)); hg.fill();
        header.on(Node.EventType.TOUCH_START, () => undefined);

        const top = headerH / 2 - this.ctx.safeInsets.top;
        const small = makeNode('small', header);
        small.setPosition(0, top - this.u(22));
        this.chapterLabel = makeText(small, '第一章', this.u(12), P.muted, { serif: true, bold: false });
        this.chapterLabel.node.setPosition(-this.u(34), 0);
        this.roundLabel = makeText(small, '', this.u(12), P.muted, { bold: false });
        this.roundLabel.node.setPosition(this.u(30), 0);
        this.levelLabel = makeText(header, '', this.u(24), P.ink, { serif: true });
        this.levelLabel.node.setPosition(0, top - this.u(48));

        // score: red hanko-like box
        const box = makeNode('score', header, this.u(52), this.u(52));
        box.setPosition(this.W / 2 - this.u(42), top - this.u(40));
        box.angle = -4;
        const bg2 = box.addComponent(Graphics);
        bg2.lineWidth = this.u(3); bg2.strokeColor = col(P.shu);
        bg2.roundRect(-this.u(26), -this.u(26), this.u(52), this.u(52), this.u(4)); bg2.stroke();
        makeText(box, '得点', this.u(10), P.shu, { serif: true }).node.setPosition(0, this.u(12));
        this.scoreLabel = makeText(box, '0', this.u(20), P.shu, { serif: true });
        this.scoreLabel.node.setPosition(0, -this.u(8));

        // timer bar + seconds
        const barY = -headerH / 2 + this.u(19);
        this.barWidth = this.W - this.u(160) - this.u(50);
        const track = makeNode('track', header);
        track.setPosition(-this.W / 2 + this.u(80), barY);
        const tg = track.addComponent(Graphics);
        tg.fillColor = col(P.track);
        tg.roundRect(0, -this.u(5), this.barWidth, this.u(10), this.u(5)); tg.fill();
        const fill = makeNode('fill', track);
        this.barFill = fill.addComponent(Graphics);
        this.barRed = false;
        this.drawBarFill();
        this.timeLabel = makeText(header, '', this.u(14), P.ink, { serif: true, align: 'right', width: this.u(44) });
        this.timeLabel.node.setPosition(-this.W / 2 + this.u(80) + this.barWidth + this.u(30), barY);

        // bottom hint tag (chapter 2: two progress circles + "Đã tìm n/2")
        const tag = makeNode('tag', s, this.u(280), this.u(30));
        tag.setPosition(0, this.fromBottom(this.u(40)));
        this.tagGfx = tag.addComponent(Graphics);
        this.tagLabel = makeText(tag, '', this.u(13), P.ink, { bold: false });
        this.drawTag();
    }

    /** The tag under the board is gone (user 2026-12-15): no "Tìm chấm cùng màu nền", no "Đã tìm n/2". */
    private drawTag(): void {
        const g = this.tagGfx, l = this.tagLabel;
        if (!g || !l) return;
        g.clear();
        l.string = '';
    }

    private drawBarFill(): void {
        const g = this.barFill;
        if (!g) return;
        g.clear();
        g.fillColor = col(this.barRed ? P.shu : P.ink);
        g.roundRect(0, -this.u(5), this.barWidth, this.u(10), this.u(5)); g.fill();
    }

    private updateHud(): void {
        if (this.levelLabel) this.levelLabel.string = this.t('level', { n: this.level + 1 });
        if (this.roundLabel) this.roundLabel.string = this.roundText();
        if (this.chapterLabel) {
            const two = !!LEVELS[this.level].two;
            this.chapterLabel.string = two ? '第二章' : '第一章';
            this.chapterLabel.color = col(two ? P.shu : P.muted);
        }
        this.drawTag();
        if (this.scoreLabel) this.scoreLabel.string = String(this.score);
        this.updateTimer();
    }

    private updateTimer(): void {
        const k = Math.max(0, this.timeLeft / this.timeTotal);
        if (this.barFill) this.barFill.node.setScale(new Vec3(Math.max(0.001, k), 1, 1));
        const red = k < 0.35;
        if (red !== this.barRed) { this.barRed = red; this.drawBarFill(); }
        if (this.timeLabel) {
            this.timeLabel.string = `${Math.max(0, this.timeLeft).toFixed(1).replace('.', this.ctx.info.lang === 'vi' ? ',' : '.')}s`;
            this.timeLabel.color = col(red ? P.shu : P.ink);
        }
    }

    private roundText(): string {
        const lv = LEVELS[this.level];
        return lv.rounds > 0 ? this.t('round', { i: Math.min(this.roundInLevel + 1, lv.rounds), n: lv.rounds })
            : this.t('roundInf', { i: this.roundInLevel + 1 });
    }

    /** Difficulty of the current round (ΔE×100 of the wrong dots). */
    private currentDe(): number {
        if (LEVELS[this.level].two) {
            const k = this.level - CHAPTER2_INDEX;
            return Math.max(T.deMin, T.c2DeStart - k * T.c2DePerLevel - Math.min(this.roundInLevel, 8) * T.c2DePerRound);
        }
        return Math.max(T.deMin, T.deStart - this.level * T.dePerLevel - Math.min(this.roundInLevel, 8) * T.dePerRound);
    }

    /** Next background colour from a shuffled deck: every colour comes once before any repeats. */
    private nextBg(avoid: string[] = []): string {
        for (let tries = 0; tries < BG_COLORS.length * 2; tries++) {
            if (this.bgDeck.length === 0) {
                this.bgDeck = BG_COLORS.slice().sort(() => Math.random() - 0.5);
                // never start the new deck with the colour just shown
                if (this.bgDeck[this.bgDeck.length - 1] === this.bgColor) this.bgDeck.unshift(this.bgDeck.pop()!);
            }
            const c = this.bgDeck.pop()!;
            if (c !== this.bgColor && !avoid.includes(c)) return c;
            this.bgDeck.unshift(c);          // not usable now: back to the bottom of the deck
        }
        return BG_COLORS.find((c) => c !== this.bgColor && !avoid.includes(c))!;
    }

    private newRound(): void {
        const lv = LEVELS[this.level];
        if (lv.two) { this.newRound2(lv); return; }
        const bg = this.nextBg();
        this.bgColor = bg;
        if (this.bgGfx) {
            const g = this.bgGfx;
            g.clear();
            g.fillColor = col(bg);
            g.rect(-this.W / 2, -this.H / 2, this.W, this.H); g.fill();
        }

        this.dotLayer?.destroyAllChildren();
        this.dots = [];
        const positions = this.layout(lv.dots, this.u(dotSize(lv.dots)));
        const n = positions.pts.length;
        const correct = Math.floor(Math.random() * n);
        const used = new Set<string>([bg]);
        const de = this.currentDe();
        // which decoys are the "closest" ones (random dots, so they are not always in the same place)
        const nearCount = Math.min(n - 1, Math.max(T.nearMin[this.level] ?? 3, Math.ceil(n * T.nearShare)));
        const decoys = positions.pts.map((_, i) => i).filter((i) => i !== correct).sort(() => Math.random() - 0.5);
        const near = new Set(decoys.slice(0, nearCount));
        positions.pts.forEach((p, i) => {
            const band = near.has(i) ? T.nearBand : T.farBand;
            const color = i === correct ? bg : nearColor(bg, de * band[0], de * band[1], used);
            this.dots.push({ x: p[0], y: p[1], d: positions.size, color, correct: i === correct, node: this.drawDot(p[0], p[1], positions.size, color), region: 0, found: false });
        });
        this.startTimer(lv);
    }

    private startTimer(lv: Level): void {
        const time = lv.time * TIME_MUL;
        this.timeTotal = time;
        this.timeLeft = time;
        this.nextTickAt = time * T.tickFrom;
        this.updateHud();
    }

    // ---------------------------------------------------------------- chapter 2: two areas

    /** Signed distance (px) from the ink line; > 0 = area 0. */
    private side(x: number, y: number): number {
        const [ax, ay] = this.lineA, [bx, by] = this.lineB;
        const len = Math.hypot(bx - ax, by - ay) || 1;
        return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / len;
    }

    private newRound2(lv: Level): void {
        // two clearly different colours (each also new compared with the last round)
        const a = this.nextBg();
        let b = this.nextBg([a]);
        for (let i = 0; i < 12 && deltaE(hexToLab(a), hexToLab(b)) < T.pairMinDe; i++) b = this.nextBg([a]);
        this.regionBg = [a, b];
        this.bgColor = b;

        // the split line (screen centre origin, y up)
        const split = lv.split![Math.floor(Math.random() * lv.split!.length)];
        const top = this.areaTop, bot = this.areaBottom, h = top - bot, mid = (top + bot) / 2;
        const W2 = this.W / 2, H2 = this.H / 2;
        if (split === 'v') { this.lineA = [0, -H2]; this.lineB = [0, H2]; }
        else if (split === 'h') { this.lineA = [-W2, mid]; this.lineB = [W2, mid]; }
        else {
            let yl = top - h * (0.15 + Math.random() * 0.15), yr = bot + h * (0.15 + Math.random() * 0.15);
            if (Math.random() < 0.5) { const t = yl; yl = yr; yr = t; }
            this.lineA = [-W2, yl]; this.lineB = [W2, yr];
        }
        // background: area 1 everywhere, area 0 = the clipped half, then the ink line
        if (this.bgGfx) {
            const g = this.bgGfx;
            g.clear();
            g.fillColor = col(b);
            g.rect(-W2, -H2, this.W, this.H); g.fill();
            const poly = clipHalf([[-W2, -H2], [W2, -H2], [W2, H2], [-W2, H2]], (x, y) => this.side(x, y));
            if (poly.length >= 3) {
                g.fillColor = col(a);
                g.moveTo(poly[0][0], poly[0][1]);
                for (const p of poly.slice(1)) g.lineTo(p[0], p[1]);
                g.close(); g.fill();
            }
            // brush-like ink line: solid stroke + a thinner, slightly offset second pass
            g.lineCap = Graphics.LineCap.ROUND;
            g.strokeColor = col(P.ink);
            g.lineWidth = this.u(T.lineW);
            g.moveTo(this.lineA[0], this.lineA[1]); g.lineTo(this.lineB[0], this.lineB[1]); g.stroke();
            g.strokeColor = col(P.ink, 90);
            g.lineWidth = this.u(T.lineW * 0.45);
            const nx = this.lineB[1] - this.lineA[1], ny = this.lineA[0] - this.lineB[0];
            const nl = Math.hypot(nx, ny) || 1, off = this.u(3.5);
            g.moveTo(this.lineA[0] + nx / nl * off, this.lineA[1] + ny / nl * off);
            g.lineTo(this.lineB[0] + nx / nl * off, this.lineB[1] + ny / nl * off); g.stroke();
        }

        this.dotLayer?.destroyAllChildren();
        this.dots = [];
        this.found = 0;
        const per = lv.dots;
        const pos = this.layout2(per, this.u(dotSize(per * 2)));
        const used = new Set<string>([a, b]);
        const de = this.currentDe();
        // trap (level 13+): one decoy of a random area takes the OTHER area's colour
        const trapRegion = lv.trap ? (Math.random() < 0.5 ? 0 : 1) : -1;
        for (const k of [0, 1]) {
            const pts = pos.pts[k];
            const n = pts.length;
            const bg = this.regionBg[k];
            const correct = Math.floor(Math.random() * n);
            const decoys = pts.map((_, i) => i).filter((i) => i !== correct).sort(() => Math.random() - 0.5);
            const trap = k === trapRegion && decoys.length >= 2 ? decoys.pop()! : -1;
            const nearCount = Math.min(decoys.length, Math.max(1, Math.ceil(n * T.nearShare)));
            const near = new Set(decoys.slice(0, nearCount));
            pts.forEach((p, i) => {
                const band = near.has(i) ? T.nearBand : T.farBand;
                const color = i === correct ? bg : i === trap ? this.regionBg[1 - k] : nearColor(bg, de * band[0], de * band[1], used);
                this.dots.push({ x: p[0], y: p[1], d: pos.size, color, correct: i === correct, region: k, found: false,
                    node: this.drawDot(p[0], p[1], pos.size, color) });
            });
        }
        this.startTimer(lv);
    }

    /** Like layout(), but `per` dots in EACH area, every dot fully inside its area and clear of the ink line. */
    private layout2(per: number, size: number): { pts: [Pt[], Pt[]]; size: number } {
        let pts: [Pt[], Pt[]] = [[], []];
        for (let attempt = 0; attempt < 10; attempt++) {
            pts = [[], []];
            const r = size / 2, gap = this.u(T.dotGap), edge = this.u(10), lineClear = r + this.u(T.lineW / 2 + T.lineGap);
            let ok = true;
            for (const k of [0, 1]) {
                for (let c = 0; c < per && ok; c++) {
                    let found = false;
                    for (let tries = 0; tries < 600 && !found; tries++) {
                        const x = -this.W / 2 + edge + r + Math.random() * (this.W - 2 * (edge + r));
                        const y = this.areaBottom + r + Math.random() * (this.areaTop - this.areaBottom - 2 * r);
                        const sd = this.side(x, y);
                        if ((k === 0 ? sd : -sd) < lineClear) continue;
                        const all = pts[0].concat(pts[1]);
                        if (all.every((q) => Math.hypot(q[0] - x, q[1] - y) >= size + gap)) { pts[k].push([x, y]); found = true; }
                    }
                    ok = found;
                }
            }
            if (ok) return { pts, size };
            size -= this.u(6);
        }
        return { pts, size };
    }

    /** Chapter 2: right dot of one area. The first one shatters and waits; the second one ends the round. */
    private onCorrect2(dot: Dot): void {
        dot.found = true;
        dot.node.getComponent(UIOpacity)!.opacity = 0;
        this.burst(dot);
        this.found++;
        this.drawTag();
        if (this.found < 2) {
            // low note for the first dot, the round's note (higher) for the second
            this.play(`pick_${Math.min(this.noteIndex, PICK_NOTES - 3)}` as SoundName);
            return;
        }
        const points = this.level + 1 + Math.floor(this.timeLeft);
        this.score += points;
        this.floatPoints(dot.x, dot.y, points);
        this.advance(2);
    }

    /** First time: 第二章 intro modal (canvas "Chương 2 · giới thiệu"); later: a short banner. Timer waits. */
    private enterChapter2(): void {
        this.newRound();                  // level 8 board is drawn under the modal
        this.phase = 'intro';
        this.play('chapter2');
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL2, false)) this.showChapter2Intro();
        else this.showChapter2Banner();
    }

    private showChapter2Banner(): void {
        if (!this.screen) return;
        const n = makeNode('c2banner', this.screen, this.W, this.u(120));
        const g = n.addComponent(Graphics);
        g.fillColor = col(P.ink, 215); g.rect(-this.W / 2, -this.u(60), this.W, this.u(120)); g.fill();
        makeText(n, '第二章', this.u(30), P.washi, { serif: true }).node.setPosition(0, this.u(16));
        makeText(n, this.t('chapter2'), this.u(16), P.washi, { serif: true, bold: false }).node.setPosition(0, -this.u(26));
        const op = n.addComponent(UIOpacity);
        op.opacity = 0;
        tween(op).to(0.2, { opacity: 255 }).delay(T.bannerTime - 0.4).to(0.2, { opacity: 0 })
            .call(() => { n.destroy(); if (this.phase === 'intro') this.phase = 'playing'; }).start();
    }

    private showChapter2Intro(): void {
        if (!this.screen) return;
        const m = makeNode('chapter2', this.screen, this.W, this.H);
        const dim = m.addComponent(Graphics);
        dim.fillColor = col(P.ink, 153);
        dim.rect(-this.W / 2, -this.H / 2, this.W, this.H); dim.fill();
        m.on(Node.EventType.TOUCH_END, () => undefined);   // swallow taps behind the modal

        const cw = this.W - this.u(40), ch = this.u(590);
        const sc = Math.min(1, (this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom - this.u(20)) / ch);
        const card = makeNode('card', m, cw, ch);
        card.setScale(sc, sc, 1);
        drawCard(card.addComponent(Graphics), cw, ch, this.u(10), P.washi, this.u(3), this.u(6));
        let y = ch / 2 - this.u(24);

        // ensō with 第二章 written vertically
        y -= this.u(55);
        const enso = makeNode('enso', card, this.u(110), this.u(110));
        enso.setPosition(0, y);
        const eg = enso.addComponent(Graphics);
        eg.lineWidth = this.u(8); eg.strokeColor = col(P.ink); eg.lineCap = Graphics.LineCap.ROUND;
        const pts = arcPoints(0, 0, this.u(46), 152, 152 - 318, 40);
        eg.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts.slice(1)) eg.lineTo(p[0], p[1]);
        eg.stroke();
        makeText(enso, '第\n二\n章', this.u(22), P.ink, { serif: true, lineHeight: this.u(25) });
        y -= this.u(55 + 14 + 18);
        makeText(card, this.t('c2Title'), this.u(24), P.ink, { serif: true }).node.setPosition(0, y);

        // small picture: diagonal split, one ringed dot in each area (as on the canvas)
        y -= this.u(18 + 14 + 60);
        const pic = makeNode('pic', card, this.u(200), this.u(120));
        pic.setPosition(0, y);
        const pg = pic.addComponent(Graphics);
        const X = (v: number) => this.u(v - 100), Y = (v: number) => this.u(60 - v);   // canvas px (top-left) -> local
        pg.fillColor = col('#F8B500'); pg.rect(X(0), Y(120), this.u(200), this.u(120)); pg.fill();
        pg.fillColor = col('#223A70');
        pg.moveTo(X(0), Y(0)); pg.lineTo(X(200), Y(0)); pg.lineTo(X(200), Y(84)); pg.lineTo(X(0), Y(24)); pg.close(); pg.fill();
        pg.lineWidth = this.u(4); pg.strokeColor = col(P.ink);
        pg.moveTo(X(0), Y(24)); pg.lineTo(X(200), Y(84)); pg.stroke();
        const dot = (cx: number, cy: number, hex: string, ring: boolean) => {
            pg.fillColor = col(hex); pg.circle(X(cx), Y(cy), this.u(12)); pg.fill();
            pg.lineWidth = this.u(1.5); pg.strokeColor = col(P.ink, 82); pg.circle(X(cx), Y(cy), this.u(11)); pg.stroke();
            if (ring) { pg.lineWidth = this.u(3); pg.strokeColor = col(P.shu); pg.circle(X(cx), Y(cy), this.u(15.5)); pg.stroke(); }
        };
        dot(153, 27, '#223A70', true); dot(52, 24, '#2A3D72', false); dot(53, 91, '#F8B500', true); dot(132, 96, '#F2B70E', false);
        pg.lineWidth = this.u(2); pg.strokeColor = col(P.ink); pg.roundRect(X(0), Y(120), this.u(200), this.u(120), this.u(6)); pg.stroke();

        // three rules
        y -= this.u(60 + 14 + 14);
        const left = -cw / 2 + this.u(22);
        const nums = ['一', '二', '三'];
        ['c2l1', 'c2l2', 'c2l3'].forEach((key, i) => {
            const l = makeText(card, this.t(key), this.u(14), P.ink, { bold: false, align: 'left', width: cw - this.u(70), lineHeight: this.u(20) });
            l.node.getComponent(UITransform)!.setAnchorPoint(0, 1);
            l.node.setPosition(left + this.u(24), y);
            const num = makeText(card, nums[i], this.u(14), P.shu, { serif: true });
            num.node.setPosition(left + this.u(6), y - this.u(10));
            y -= this.u(i === 0 ? 30 : 50);
        });

        this.button(card, this.t('continue'), cw - this.u(44), this.u(56), P.shu, P.washi, () => {
            this.ctx.storage.set(KEY_TUTORIAL2, true);
            m.destroy();
            if (this.phase === 'intro') this.phase = 'playing';
        }, 'play').setPosition(0, -ch / 2 + this.u(46));
    }

    /** Random non-overlapping dot centres inside the play area (shrinks the dots if they do not fit). */
    private layout(count: number, size: number): { pts: [number, number][]; size: number } {
        let pts: [number, number][] = [];
        for (let attempt = 0; attempt < 8; attempt++) {
            pts = [];
            const r = size / 2, gap = this.u(T.dotGap), edge = this.u(10);
            let ok = true;
            for (let k = 0; k < count && ok; k++) {
                let found = false;
                for (let tries = 0; tries < 500 && !found; tries++) {
                    const x = -this.W / 2 + edge + r + Math.random() * (this.W - 2 * (edge + r));
                    const y = this.areaBottom + r + Math.random() * (this.areaTop - this.areaBottom - 2 * r);
                    if (pts.every((q) => Math.hypot(q[0] - x, q[1] - y) >= size + gap)) { pts.push([x, y]); found = true; }
                }
                ok = found;
            }
            if (ok) return { pts, size };
            size -= this.u(6);
        }
        return { pts, size };
    }

    private drawDot(x: number, y: number, d: number, hex: string): Node {
        const n = makeNode('dot', this.dotLayer!, d, d);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        const r = d / 2;
        // soft short shadow (same for every dot so it never favours one)
        g.fillColor = col(P.ink, 18); g.circle(0, -this.u(3), r + this.u(1.5)); g.fill();
        g.fillColor = col(P.ink, 24); g.circle(0, -this.u(2.5), r); g.fill();
        g.fillColor = col(hex); g.circle(0, 0, r); g.fill();
        // thin, see-through ink rim (user: lighter border, 2026-11-21)
        g.lineWidth = this.u(2); g.strokeColor = col(P.ink, 82);
        g.circle(0, 0, r - this.u(1)); g.stroke();
        n.addComponent(UIOpacity);
        return n;
    }

    private onTouch(e: EventTouch, touch: Node): void {
        if (this.phase !== 'playing' || this.paused) return;
        if (this.waitL) { this.endWait(); return; }
        const loc = e.getUILocation();
        const p = touch.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(loc.x, loc.y, 0));
        let best: Dot | null = null, bestDist = Infinity;
        for (const dot of this.dots) {
            if (dot.found) continue;
            const dist = Math.hypot(dot.x - p.x, dot.y - p.y);
            if (dist <= dot.d / 2 + this.u(T.tapSlop) && dist < bestDist) { best = dot; bestDist = dist; }
        }
        if (!best) return;           // tapping the background does nothing
        this.taps++;
        if (best.correct) { if (LEVELS[this.level].two) this.onCorrect2(best); else this.onCorrect(best); }
        else if (this.ctx.info.devMode) this.play('wrong');      // developer mode: wrong tap does not lose
        else this.lose('wrong', best);
    }

    private onCorrect(dot: Dot): void {
        const points = this.level + 1 + Math.floor(this.timeLeft);
        this.score += points;
        this.burst(dot);
        this.floatPoints(dot.x, dot.y, points);
        this.advance(0);
    }

    /** Round won: next round right away (user, 2026-11-21: no color name, keep the rhythm). */
    private advance(noteUp: number): void {
        this.roundsDone++;
        this.roundInLevel++;
        const lv = LEVELS[this.level];
        if (lv.rounds > 0 && this.roundInLevel >= lv.rounds && this.level < LEVELS.length - 1) {
            this.level++;
            this.roundInLevel = 0;
            this.noteIndex = 0;
            if (this.level === CHAPTER2_INDEX) { this.enterChapter2(); return; }
            this.play('levelup');
        } else {
            // pluck climbs one step per round (stays on the top note once reached)
            this.play(`pick_${Math.min(this.noteIndex + noteUp, PICK_NOTES - 1)}` as SoundName);
            this.noteIndex++;
        }
        this.newRound();
    }

    /** Dot shatters into fine particles of its own color (a bit lighter/darker so they show) + a few ink chips. */
    private burst(dot: Dot): void {
        const layer = this.fxLayer;
        if (!layer) return;
        const make = (w: number, h: number, hex: string, alpha: number, round: boolean, dist: number) => {
            const n = makeNode('p', layer, w, h);
            n.setPosition(dot.x, dot.y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(hex, alpha);
            if (round) g.circle(0, 0, w / 2); else g.rect(-w / 2, -h / 2, w, h);
            g.fill();
            n.angle = round ? 0 : Math.random() * 180;
            const a = Math.random() * Math.PI * 2;
            const to = new Vec3(dot.x + Math.cos(a) * dist, dot.y + Math.sin(a) * dist - this.u(20), 0);
            const op = n.addComponent(UIOpacity);
            tween(n).to(0.55, { position: to, scale: new Vec3(0.4, 0.4, 1) }, { easing: 'quartOut' }).start();
            tween(op).delay(0.1).to(0.5, { opacity: 0 }).call(() => n.destroy()).start();
        };
        for (let i = 0; i < T.burstParts; i++) {
            const s = this.u(4 + Math.random() * 7);
            const dl = (Math.random() < 0.5 ? -1 : 1) * (0.06 + Math.random() * 0.08);
            make(s, s, shade(dot.color, dl), 255, true, this.u(40 + Math.random() * 70));
        }
        for (let i = 0; i < T.burstInk; i++) {
            make(this.u(10), this.u(3), P.ink, 102, false, this.u(34 + Math.random() * 50));
        }
    }

    private floatPoints(x: number, y: number, points: number): void {
        if (!this.fxLayer) return;
        const w = this.u(64), h = this.u(34);
        const n = makeNode('plus', this.fxLayer, w, h);
        n.setPosition(x, y + this.u(40));
        const g = n.addComponent(Graphics);
        g.fillColor = col(P.ink); g.roundRect(-w / 2, -h / 2 - this.u(3), w, h, h / 2); g.fill();
        g.fillColor = col(P.washi); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill();
        g.lineWidth = this.u(2); g.strokeColor = col(P.ink); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.stroke();
        makeText(n, `+${points}`, this.u(20), P.shu, { serif: true });
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.9, { position: new Vec3(0, this.u(60), 0) }, { easing: 'quadOut' }).start();
        tween(op).delay(0.35).to(0.55, { opacity: 0 }).call(() => n.destroy()).start();
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.phase !== 'playing' || this.paused) return;
        if (this.musicOn) this.rampMusic(dt);
        if (this.waitL) { this.waitT += dt; const k = 1 + 0.05 * Math.sin(this.waitT * 5); this.waitL.node.setScale(k, k, 1); return; }
        this.playedMs += dt * 1000;
        this.timeLeft -= dt;
        this.updateTimer();
        if (this.timeLeft <= 0) {
            if (this.ctx.info.devMode) { this.timeLeft = 0; return; }      // developer mode: time up does not lose
            this.lose('time', null); return;
        }
        if (this.timeLeft <= this.nextTickAt) {
            this.play('tick', 0.8);
            this.nextTickAt = this.timeLeft - (this.timeLeft <= 1 ? T.tickFast : T.tickSlow);
        }
    }

    // ---------------------------------------------------------------- losing

    private lose(reason: 'wrong' | 'time', picked: Dot | null): void {
        this.phase = 'reveal';
        this.stopMusic();
        this.lostReason = reason;
        this.play(reason === 'time' ? 'timeup' : 'wrong');
        const roundText = this.roundText();
        // score is saved right away (closing the game from the pause menu keeps it)
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
            extra: { level: this.level + 1, rounds: this.roundsDone, chapter: LEVELS[this.level].two ? 2 : 1 },
        });
        this.lastOutcome = outcome;

        // dim the wrong dots, ring the right one, cross the picked one
        for (const dot of this.dots) {
            if (!dot.correct && dot !== picked) dot.node.getComponent(UIOpacity)!.opacity = 64;
        }
        // ring every right dot not found yet (chapter 2: one per area)
        for (const right of this.dots.filter((d) => d.correct && !d.found)) {
            if (!this.fxLayer) break;
            const ring = makeNode('ring', this.fxLayer);
            ring.setPosition(right.x, right.y);
            const g = ring.addComponent(Graphics);
            g.lineWidth = this.u(5); g.strokeColor = col(P.shu);
            g.circle(0, 0, right.d / 2 + this.u(12)); g.stroke();
        }
        if (picked && this.fxLayer) {
            const x = makeNode('cross', this.fxLayer);
            x.setPosition(picked.x, picked.y);
            const g = x.addComponent(Graphics);
            g.lineWidth = this.u(8); g.strokeColor = col(P.ink); g.lineCap = Graphics.LineCap.ROUND;
            const k = this.u(16);
            g.moveTo(-k, -k); g.lineTo(k, k); g.moveTo(-k, k); g.lineTo(k, -k); g.stroke();
        }
        this.showRevealCard(reason, picked, this.t('stoppedAt', { n: this.level + 1, round: roundText }));
    }

    private showRevealCard(reason: 'wrong' | 'time', picked: Dot | null, sub: string): void {
        if (!this.screen) return;
        const layer = makeNode('reveal', this.screen, this.W, this.H);
        layer.on(Node.EventType.TOUCH_END, () => { if (this.lastOutcome) this.showResult(this.lastOutcome); });

        const cw = this.W - this.u(40);
        const ch = picked ? this.u(236) : this.u(150);
        const card = makeNode('card', layer, cw, ch);
        card.setPosition(0, this.fromBottom(this.u(28) + ch / 2));
        drawCard(card.addComponent(Graphics), cw, ch, this.u(8), P.washi, this.u(3), this.u(6));

        const left = -cw / 2 + this.u(22);
        const topY = ch / 2 - this.u(48);
        const seal = makeNode('seal', card, this.u(56), this.u(56));
        seal.setPosition(left + this.u(28), topY);
        seal.angle = 8;
        const sg = seal.addComponent(Graphics);
        sg.fillColor = col(P.ink); sg.roundRect(-this.u(28), -this.u(28), this.u(56), this.u(56), this.u(6)); sg.fill();
        makeText(seal, '終', this.u(32), P.washi, { serif: true });

        const title = makeText(card, this.t(reason === 'time' ? 'timeUp' : 'wrong'), this.u(24), P.ink, { serif: true, align: 'left', width: cw - this.u(120) });
        title.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        title.node.setPosition(left + this.u(72), topY + this.u(10));
        const subL = makeText(card, sub, this.u(13), P.muted, { bold: false, align: 'left', width: cw - this.u(120) });
        subL.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        subL.node.setPosition(left + this.u(72), topY - this.u(18));

        let y = topY - this.u(56);
        if (picked) {
            const sw = (cw - this.u(44) - this.u(10)) / 2, sh = this.u(52);
            const swatch = (x: number, hex: string, border: string, caption: string) => {
                const n = makeNode('swatch', card, sw, sh);
                n.setPosition(x, y - sh / 2);
                const g = n.addComponent(Graphics);
                g.fillColor = col(hex); g.roundRect(-sw / 2, -sh / 2, sw, sh, this.u(4)); g.fill();
                g.lineWidth = this.u(3); g.strokeColor = col(border); g.roundRect(-sw / 2, -sh / 2, sw, sh, this.u(4)); g.stroke();
                const l = makeText(card, `${caption} · ${hex}`, this.u(12), P.ink, { align: 'left', width: sw });
                l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
                l.node.setPosition(x - sw / 2, y - sh - this.u(14));
            };
            swatch(left + sw / 2, picked.color, P.ink, this.t('yourPick'));
            // chapter 2: the background of the area the picked dot is in
            const bg = LEVELS[this.level].two ? this.regionBg[picked.region] : this.bgColor;
            swatch(left + sw + this.u(10) + sw / 2, bg, P.shu, this.t('background'));
            y -= sh + this.u(40);
        }
        const hint = makeText(card, this.t('tapResult'), this.u(13), P.muted, { bold: false, align: 'left', width: cw - this.u(44) });
        hint.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        hint.node.setPosition(left, picked ? y : topY - this.u(56));
    }

    // ---------------------------------------------------------------- result screen (common layout, own style)

    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.phase = 'result';
        const s = this.newScreen(P.washi);
        const usable = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        const y = (k: number) => this.fromTop(usable * k);

        makeText(s, this.t('result'), this.u(20), P.ink, { serif: true }).node.setPosition(0, this.fromTop(this.u(40)));
        makeText(s, '結\n果', this.u(16), P.ink, { serif: true, lineHeight: this.u(26) }).node.setPosition(this.W / 2 - this.u(32), this.fromTop(this.u(64)));

        // score inside an ensō (brush circle with a gap)
        const cy = y(0.25);
        const enso = makeNode('enso', s);
        enso.setPosition(0, cy);
        const eg = enso.addComponent(Graphics);
        eg.lineWidth = this.u(12); eg.strokeColor = col(P.ink);
        eg.lineCap = Graphics.LineCap.ROUND; eg.lineJoin = Graphics.LineJoin.ROUND;
        const pts = arcPoints(0, 0, this.u(84), 128, 128 - 320, 48);
        eg.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) eg.lineTo(pts[i][0], pts[i][1]);
        eg.stroke();
        makeText(s, String(o.score), this.u(64), P.ink, { serif: true }).node.setPosition(0, cy + this.u(8));
        makeText(s, this.t('points'), this.u(13), P.muted, { bold: false }).node.setPosition(0, cy - this.u(38));

        let rowY = cy - this.u(120);
        if (o.trial) {
            makeText(s, this.t('trialNote'), this.u(15), P.shu).node.setPosition(0, rowY);
        } else if (o.newBest) {
            const stamp = makeNode('newBest', s, this.u(170), this.u(36));
            stamp.setPosition(0, rowY);
            stamp.angle = 3;
            drawCard(stamp.addComponent(Graphics), this.u(170), this.u(36), this.u(4), P.shu, this.u(3), 0);
            makeText(stamp, this.t('newBest'), this.u(16), P.washi, { serif: true });
        }
        rowY -= this.u(50);

        const rowW = this.W - this.u(56);
        const row = (label: string, value: string, highlight = false) => {
            const l = makeText(s, label, this.u(15), highlight ? P.ink : P.ink, { bold: highlight, align: 'left', width: rowW * 0.62 });
            l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
            l.node.setPosition(-rowW / 2, rowY);
            if (value) {
                const v = makeText(s, value, this.u(15), P.ink, { align: 'right', width: rowW * 0.38 });
                v.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
                v.node.setPosition(rowW / 2, rowY);
            }
            const rule = makeNode('rule', s);
            const rg = rule.addComponent(Graphics);
            rg.fillColor = col(P.ink);
            rg.rect(-rowW / 2, rowY - this.u(20), rowW, this.u(2)); rg.fill();
            rowY -= this.u(46);
        };
        row(this.t('bestLine'), String(o.best));
        row(this.t('maxLevel'), `${this.level + 1}`);
        if (!o.trial) {
            for (const name of o.unlockedNames) row(this.t('unlocked', { game: name }), '', true);
            if (o.progressText && o.unlockedNames.length === 0) row(o.progressText, '');
            if (o.rank !== null) row(this.t('rank'), `#${o.rank}`);
        }

        const bw = this.W - this.u(56);
        const by = this.fromBottom(this.u(40) + this.u(27));
        if (o.trial) {
            this.button(s, this.t('trialAgain'), bw, this.u(56), P.shu, P.washi, () => this.ctx.requestTrialAgain(), 'ad').setPosition(0, by + this.u(70));
        } else {
            this.button(s, this.t('again'), bw, this.u(56), P.shu, P.washi, () => this.ctx.requestRestart(), 'retry').setPosition(0, by + this.u(70));
        }
        this.button(s, this.t('toMap'), bw, this.u(52), P.washi, P.ink, () => this.ctx.requestExit(), 'map').setPosition(0, by);
    }
}

registerGame(NS, (ctx) => new ColorFind(ctx));
