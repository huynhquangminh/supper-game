import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, EventTouch, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-14 – Môtô / Moto (renamed by the user 2026-11-29, was Leo Núi; see GAME-DESIGN.md next to this folder; approved canvas https://claude.ai/artifact/Y8SQEPoYjU5c7imEWskNeQ).
 *
 * Side view: a motorbike rides by itself over endless generated hills. An AIM RAY grows out of the bike inside a fan.
 * Touch and hold anywhere, drag up / down to turn the ray; the bike's nose follows the ray with inertia (spring + damping,
 * so it overshoots). Releasing the finger lets the ray ease back to "straight" (parallel to the road; level in the air).
 *  - On the ground the hill pitches the bike (v2, user 2026-11-29: "hands-off must not survive"): climbing lifts the nose
 *    (throttle + the weight going back), going down dips it. Hands-off, a steep climb flips the bike over backwards and a
 *    steep descent throws it over the front: the player pulls the ray the other way (down on climbs, up on descents).
 *    Ray up = wheelie (+1 per second); past the flip limits = lose.
 *  - In the air (crests throw the bike): a green wedge in the fan shows the slope where it will land.
 *    Landing within 10° of it = "Đáp đẹp!" +2; 10–30° = rough landing (speed lost); more than 30° = crash.
 *  - In the air the ray can be dragged past the fan edge (faster there) and keeps turning: a full turn landed safely =
 *    "Lộn vòng!" +5 per turn. Releasing in the air finishes / undoes the turn to the nearest full circle.
 *  - Low obstacles on flat stretches (from 300 m; rock / hay bale / tea basket / log by background): the front wheel must be
 *    up (wheelie) when it reaches one, else = lose; cleared = +1.
 *  - Gaps from 2 500 m, always right after a crest and never wider than 60 % of the jump at 80 % speed; falling in = lose.
 * Score = 1 point per 10 m + bonuses. Difficulty by distance (5 tiers: steeper hills, more crests, faster).
 * The bike (5) is picked by the player and kept; each round draws a random background (4) and weather (sun 50 % / rain 25 % / snow 25 %, snow only on
 * Đèo đá and Rừng thông). Weather is visual only. Background music: own synthesized loop (art-src/game-14/music.py),
 * follows Core's music switch; engine + effects follow the effects switch.
 *
 * FONTS = the approved design canvas (CLAUDE.md rule 5): own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese.
 *   display = Barlow Condensed ExtraBold Italic 800: "MÔTÔ" (118), HUD score (64), "Đáp đẹp! +2" (22–26),
 *             fail texts (40), "Cách chơi" title (34), result score (52), Play (22) / Play again (22).
 *             Italic is clipped on the right in Cocos: every display string gets a space at both ends (CLAUDE.md).
 *   bold    = Barlow Bold 700: buttons (20), "1.180 m · 62 km/h" (14), hint (14), best chip (15), "+1" pops.
 *   semi    = Barlow SemiBold 600: "PEAK RIDER" tagline (16), result rows.
 *   body    = Barlow Medium 500: explanations (14–15).
 * Colours: main green #3FA34D, bike orange #F28C28, helmet / danger red #E5484D, jacket blue #2F6FB5, dirt #B5793D,
 *          rock #5C7F8E, ray tip yellow #FFC23D, ink #1E2622, paper #FFF8E7.
 *
 * World: design units of a 390-wide screen (20 units = 1 m), x to the right, y up. The world node is scaled by U × zoom.
 * Dev (browser Preview): ?lnStart=M (start at M metres), ?lnBike=cao|phuot|codien|tho|dien, ?lnBg=deo|lua|che|thong,
 *   ?lnWeather=sun|rain|snow, ?lnGod=1 (cannot lose), ?lnSpeed=x (speed multiplier), ?lnK= (nose spring), ?lnD= (damping).
 *   Keyboard: ↑/W and ↓/S turn the ray.
 */
const NS = 'game-14';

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

const DEG = Math.PI / 180;
const T = {
    unit: 20,             // design units per metre
    g: 1100,              // gravity (design units / s²)
    hc: 25,               // centre of mass above the axle line (rider)
    K: 30,                // nose spring towards the ray (1/s²) – weaker than the hill (slopePitch) on steep slopes: hands-off flips
    D: 5,                 // nose damping (1/s) – under-damped on purpose: the nose overshoots (a quick yank into the red flips)
    tMax: 40,             // largest angular acceleration the rider can give (rad/s²)
    gA: 9,                // gravity's angular acceleration about a wheel (rad/s² for a 28-unit lever), real (world) angle
    slopePitch: 55,       // hill pitch: + slopePitch × sin(road angle) (nose up on climbs, down on descents) (rad/s²)
    flipBack: 55,         // wheelie past this (degrees from the road) = flipped over backwards (user 2026-11-29: 70 → 55)
    flipBackWorld: 60,    // ... or the bike past this from level (user 2026-11-29: 80 → 60)
    flipFront: -50,       // nose down past this (from the road) = flipped over the front wheel
    flipFrontWorld: -65,  // ... or past this from level (user 2026-11-29: -75 → -65)
    landPerfect: 10,      // landing within this many degrees of the slope = "Đáp đẹp!" +2
    landCrash: 30,        // more than this = crash (canvas said 40: play-test sim showed riding hands-off then lasted 2500 m)
    perfectAir: 0.35,     // a perfect landing needs at least this much air time (no bonus for tiny hops)
    roughKeep: 0.8,       // speed kept after a rough landing
    wheelieMin: 12,       // wheelie counts (+1 per second) above this angle
    rayMax: 60,           // the ray turns this far either side of "straight"
    rayDrag: 0.45,        // degrees per design unit of finger movement
    rayReturn: 5,         // ease back to straight after release (1/s)
    rayKeys: 150,         // keyboard turn speed (deg/s)
    airDragFast: 1.5,     // in the air, past the fan edge: degrees per design unit (flips)
    rayKeysFast: 420,     // ... and keyboard speed there
    rayAirMax: 720,       // in the air the ray may wind up to two full turns
    flipBonus: 5,         // per full turn landed
    obsBonus: 1,          // per obstacle cleared
    obsHalf: 13,          // obstacle half width
    fanR: 110,            // fan radius (design units)
    accel: 1.6,           // speed spring towards the tier speed (1/s)
    slopeDrag: 260,       // uphill slows, downhill speeds up (units/s² at 90°)
    vMin: 90,
    deadTime: 1.4,
    hintTime: 8,          // the hint card shows for the first seconds of the first rounds
    hintRounds: 3,
    camX: 0.30,           // bike centre on screen, fraction of the width from the left
    camY: 0.40,           // ... and of the height from the bottom
    zoomMin: 0.72,
};

/** Difficulty tiers by distance (GAME-DESIGN D). speed in units/s (÷20 = m/s). */
interface Tier { from: number; slope: number; seg: [number, number]; kick: number; speed: number; obs: number; hole: number }
// obs = chance of a low obstacle on a flat-ish segment; hole = chance that a crest is followed by a gap
const TIERS: Tier[] = [
    // v2 (user 2026-11-29): steep from the start; the hill pitch makes every steep stretch a fight
    { from: 0, slope: 28, seg: [200, 280], kick: 0, speed: 230, obs: 0, hole: 0 },
    { from: 300, slope: 30, seg: [170, 250], kick: 0.25, speed: 265, obs: 0.25, hole: 0 },
    { from: 800, slope: 32, seg: [150, 230], kick: 0.4, speed: 300, obs: 0.3, hole: 0 },
    { from: 1500, slope: 34, seg: [140, 210], kick: 0.5, speed: 335, obs: 0.35, hole: 0 },
    { from: 2500, slope: 36, seg: [130, 200], kick: 0.6, speed: 370, obs: 0.4, hole: 0.45 },
];
const SPEED_STEP = { every: 250, add: 10, max: 470 };   // after the last tier: +10 units/s every 250 m
function tierIndex(m: number): number {
    let k = 0;
    for (let i = 0; i < TIERS.length; i++) if (m >= TIERS[i].from) k = i;
    return k;
}

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#1E2622', GREEN = '#3FA34D', PAPER = '#FFF8E7', RED = '#E5484D', YELLOW = '#FFC23D', MUTED = '#5B6560', WHITE = '#FFFFFF';

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo lên, xuống để giữ thăng bằng',
        title1: 'MÔTÔ', title2: '', sub: 'LEO DỐC · BAY ĐÈO', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục:',
        info: '{m} m · {k} km/h', hint: 'Chạm giữ, kéo lên/xuống để xoay thanh hướng\nLên dốc kéo xuống · xuống dốc kéo lên',
        tut1: 'Chạm giữ, kéo lên/xuống: xoay thanh hướng', tut2: 'Lên dốc xe tự ngóc đầu, xuống dốc xe chúi: kéo thanh ngược lại để giữ xe',
        tut3: 'Đang bay: chĩa thanh vào vùng xanh → Đáp đẹp +2', tut4: 'Bốc đầu +1 mỗi giây · vào vùng đỏ là lật xe',
        tut5: '1 điểm mỗi 10 m', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        perfect: 'Đáp đẹp!', rough: 'Xóc!', wheelie: 'Bốc đầu', tierUp: 'Dốc gắt hơn!',
        tierObs: 'Có chướng ngại: bốc đầu để vượt!', tierHole: 'Có hố trống: phải bay qua!', flip: 'Lộn vòng!', cleared: 'Vượt!',
        tut6: 'Chướng ngại: bốc đầu để vượt +1 · Lộn vòng trên không +5',
        failBack: 'Lật xe!', failFront: 'Lộn đầu!', failLand: 'Đáp lệch!', failHit: 'Vấp rồi!', failHole: 'Rơi hố!', devBack: 'Chế độ dev: chạy tiếp',
        over: 'HẾT VÁN', trialOver: 'HẾT VÁN CHƠI THỬ', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn', rank: 'Hạng tạm thời (3 ngày)',
        changePick: 'Đổi xe', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', pts: 'điểm', distLine: '{n} m',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', watchAd: 'Xem QC',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag up or down to keep your balance',
        title1: 'MOTO', title2: 'HILL', sub: 'CLIMB · JUMP · FLIP', play: 'Play', howTo: 'How to play', best: 'Best:',
        info: '{m} m · {k} km/h', hint: 'Hold and drag up/down to turn the aim ray\nUphill pull down · downhill pull up',
        tut1: 'Hold and drag up/down: turn the aim ray', tut2: 'Uphill the nose rises, downhill it dips: pull the ray the other way',
        tut3: 'In the air: point it into the green zone → Clean landing +2', tut4: 'Wheelie +1 per second · into the red = you flip',
        tut5: '1 point every 10 m', tapToStart: 'TAP TO START',
        perfect: 'Clean landing!', rough: 'Bumpy!', wheelie: 'Wheelie', tierUp: 'Steeper hills!',
        tierObs: 'Obstacles: wheelie over them!', tierHole: 'Gaps ahead: jump them!', flip: 'Flip!', cleared: 'Cleared!',
        tut6: 'Obstacles: wheelie over them +1 · Flip in the air +5',
        failBack: 'Flipped!', failFront: 'Nose dive!', failLand: 'Bad landing!', failHit: 'Crashed!', failHole: 'Fell in!', devBack: 'Dev mode: keep riding',
        over: 'GAME OVER', trialOver: 'TRIAL OVER', newBest: 'New best!', bestLine: 'Your best', rank: 'Temporary rank (3 days)',
        changePick: 'Change bike', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', pts: 'pts', distLine: '{n} m',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', watchAd: 'Watch ad',
    },
};
const SOUNDS = ['engine', 'start', 'jump', 'land', 'perfect', 'rough', 'wheelie', 'crash', 'tier', 'button', 'bump', 'flip', 'fall', 'music'] as const;
type SoundName = typeof SOUNDS[number];
const KEY_TUTORIAL = 'tutorialSeen';
const KEY_ROUNDS = 'rounds';
/** ctx.storage key: bikes opened with a rewarded ad (user 2026-12-05). */
const KEY_BIKES = 'bikes';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'bold' | 'semi' | 'body';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, bold: null, semi: null, body: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/BarlowCondensed-ExtraBoldItalic', bold: 'fonts/Barlow-Bold',
    semi: 'fonts/Barlow-SemiBold', body: 'fonts/Barlow-Medium',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; l.isItalic = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = kind !== 'body'; l.isItalic = kind === 'display'; }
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
    l.string = kind === 'display' ? ` ${s} ` : s;
    return l;
}
function outlined(l: Label, ow: number, sh: number): Label {
    if (ow > 0) { l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow; }
    if (sh > 0) { l.enableShadow = true; l.shadowColor = col(INK); l.shadowOffset = new Vec2(0, -sh); l.shadowBlur = 0; }
    return l;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pick = <X>(a: readonly X[]): X => a[Math.floor(Math.random() * a.length)];
/** Angle wrapped to (-π, π]. */
function wrapA(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
}
/** Deterministic 0..1 hash (background shapes keep their place while the camera moves). */
function hash(k: number, seed: number): number {
    const s = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453;
    return s - Math.floor(s);
}
function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}
function devStr<X extends string>(key: string, allowed: readonly X[]): X | null {
    try {
        if (typeof location === 'undefined') return null;
        const v = new URLSearchParams(location.search).get(key) ?? '';
        return (allowed as readonly string[]).indexOf(v) >= 0 ? v as X : null;
    } catch { return null; }
}
function lerpHex(a: string, b: string, t: number): string {
    const ca = col(a), cb = col(b);
    const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
    return '#' + c(ca.r, cb.r) + c(ca.g, cb.g) + c(ca.b, cb.b);
}

// ---------------------------------------------------------------- terrain (Hermite spline through generated points)

interface Obstacle { x: number; passed: boolean; done: boolean }

class Terrain {
    xs: number[] = [];
    ys: number[] = [];
    holes: [number, number][] = [];
    obs: Obstacle[] = [];
    private lastKickEnd = -1e9;
    private tm: number[] = [];       // tangent limit per point (tan of the tier slope)
    private queue: [number, number][] = [];
    private lastSign = 1;
    private idx = 0;
    private startX = 0;

    reset(startX: number): void {
        this.startX = startX;
        this.xs = [startX - 900, startX - 450, startX, startX + 380];
        this.ys = [0, 0, 0, 0];
        this.tm = [0, 0, 0, Math.tan(16 * DEG)];
        this.queue = [];
        this.lastSign = -1;
        this.idx = 0;
        this.holes = [];
        this.obs = [];
        this.lastKickEnd = -1e9;
    }
    /** Inside a gap (no ground)? */
    gap(x: number): boolean {
        const hs = this.holes;
        for (let i = hs.length - 1; i >= 0; i--) {
            if (x > hs[i][1]) return false;
            if (x > hs[i][0]) return true;
        }
        return false;
    }
    /** The gap that contains x or starts within `ahead` after it. */
    holeNear(x: number, ahead: number): [number, number] | null {
        for (const h of this.holes) if (h[1] > x && h[0] < x + ahead) return h;
        return null;
    }
    /** Ground height, or far below inside a gap. */
    hg(x: number): number { return this.gap(x) ? -1e5 : this.h(x); }
    /** Generates points until x is covered (needs one point past it for the tangent). */
    ensure(x: number, tierAt: (x: number) => Tier): void {
        while (this.xs[this.xs.length - 2] < x + 10) this.add(tierAt(this.xs[this.xs.length - 1]));
    }
    private push(x: number, y: number, tm: number): void { this.xs.push(x); this.ys.push(y); this.tm.push(tm); }
    private add(t: Tier): void {
        const n = this.xs.length;
        const x0 = this.xs[n - 1], y0 = this.ys[n - 1];
        const tm = Math.tan(t.slope * DEG);
        const q = this.queue.shift();
        if (q) { this.push(x0 + q[0], y0 + q[1], tm); this.lastSign = -1; return; }
        if (t.kick > 0 && x0 > this.startX + 600 && Math.random() < t.kick) {
            // crest: short steep ramp up, then a long drop (the bike flies off the top when fast enough)
            const s1 = rnd(70, 100);
            const top = x0 + s1;
            this.push(top, y0 + tm * s1 * 0.85, tm);
            const s2 = rnd(200, 280), d2 = -tm * s2 * rnd(0.4, 0.7);
            this.queue.push([s2, d2]);
            this.lastKickEnd = top + s2;
            if (t.hole > 0 && Math.random() < t.hole) {
                // fair gap: at most 60 % of the jump from the crest at 80 % of the tier speed (as after a rough landing)
                const v = t.speed * 0.8, vy = v * 0.2, k = d2 / s2;
                let land = 0;
                for (let tt = 0; tt < 2; tt += 1 / 120) {
                    const dx = v * tt, dy = vy * tt - 0.5 * T.g * tt * tt;
                    if (tt > 0.05 && dy <= k * dx) { land = dx; break; }
                }
                const w = Math.min(150, land * 0.6 - 14);
                if (w >= 60) this.holes.push([top + 14, top + 14 + w]);
            }
            return;
        }
        const s = rnd(t.seg[0], t.seg[1]);
        const dmax = tm * s * 0.62;
        const sign = Math.random() < 0.72 ? -this.lastSign : this.lastSign;
        const d = sign * dmax * rnd(0.35, 1) + dmax * 0.12;      // + a little: the road climbs on average
        this.lastSign = d >= 0 ? 1 : -1;
        this.push(x0 + s, y0 + d, tm);
        // low obstacle in the middle of a flat-ish segment, never soon after a crest (time to see it and lift the nose)
        if (t.obs > 0 && x0 > this.startX + 800 && x0 > this.lastKickEnd + 150 && Math.abs(d) / s < 0.15 && Math.random() < t.obs) {
            this.obs.push({ x: x0 + s * 0.5, passed: false, done: false });
        }
    }
    private tangent(i: number): number {
        if (i <= 0 || i >= this.xs.length - 1) return 0;
        const m = 0.85 * (this.ys[i + 1] - this.ys[i - 1]) / (this.xs[i + 1] - this.xs[i - 1]);
        return clamp(m, -this.tm[i], this.tm[i]);
    }
    h(x: number): number {
        const xs = this.xs;
        const n = xs.length;
        if (x <= xs[0]) return this.ys[0];
        if (x >= xs[n - 2]) x = xs[n - 2];
        let i = clamp(this.idx, 0, n - 2);
        while (i > 0 && xs[i] > x) i--;
        while (i < n - 2 && xs[i + 1] <= x) i++;
        this.idx = i;
        const x0 = xs[i], dx = xs[i + 1] - x0;
        const t = (x - x0) / dx, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * this.ys[i] + (t3 - 2 * t2 + t) * dx * this.tangent(i)
            + (-2 * t3 + 3 * t2) * this.ys[i + 1] + (t3 - t2) * dx * this.tangent(i + 1);
    }
    slope(x: number): number { return (this.h(x + 3) - this.h(x - 3)) / 6; }
}

// ---------------------------------------------------------------- bikes (canvas board "5 mẫu xe"; drawn y-up)

const BIKE_IDS = ['cao', 'phuot', 'codien', 'tho', 'dien'] as const;
type BikeId = typeof BIKE_IDS[number];
/** User 2026-12-05: the first 2 bikes are open; the other 3 open with 1 rewarded ad each. */
const FREE_BIKES: BikeId[] = ['cao', 'phuot'];
/** exhaust: tail-pipe end in bike space (null = electric, no smoke). */
interface BikeSpec { hw: number; r: number; rim: string; disc: boolean; exhaust: [number, number] | null }
const BIKES: Record<BikeId, BikeSpec> = {
    cao: { hw: 28, r: 12, rim: '#C9CED1', disc: false, exhaust: [-32, 12] },
    phuot: { hw: 30, r: 13, rim: '#C9CED1', disc: false, exhaust: [-38, 9] },
    codien: { hw: 28, r: 12, rim: '#E9E2CF', disc: false, exhaust: [-36, 9] },
    tho: { hw: 26, r: 11, rim: '#C9CED1', disc: false, exhaust: [-30, 7] },
    dien: { hw: 28, r: 12, rim: '#3FD0C9', disc: true, exhaust: null },
};

/** Pen in the canvas bike space (axle line at y = 0, y up). */
class Pen {
    constructor(private readonly g: Graphics, private readonly k = 1) {
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    }
    circ(x: number, y: number, r: number, fill: string, lw = 3): void {
        const g = this.g, k = this.k;
        g.fillColor = col(fill); g.circle(x * k, y * k, r * k); g.fill();
        if (lw > 0) { g.lineWidth = lw * k; g.strokeColor = col(INK); g.circle(x * k, y * k, r * k); g.stroke(); }
    }
    rect(x: number, y: number, w: number, h: number, r: number, fill: string, lw = 3): void {
        const g = this.g, k = this.k;
        g.fillColor = col(fill); g.roundRect(x * k, y * k, w * k, h * k, r * k); g.fill();
        if (lw > 0) { g.lineWidth = lw * k; g.strokeColor = col(INK); g.roundRect(x * k, y * k, w * k, h * k, r * k); g.stroke(); }
    }
    line(pts: number[], w: number, c: string): void {
        const g = this.g, k = this.k;
        g.lineWidth = w * k; g.strokeColor = col(c);
        for (let i = 0; i < pts.length; i += 2) {
            if (i === 0) g.moveTo(pts[0] * k, pts[1] * k); else g.lineTo(pts[i] * k, pts[i + 1] * k);
        }
        g.stroke();
    }
    poly(pts: number[], fill: string, lw = 3): void {
        const g = this.g, k = this.k;
        const path = () => {
            for (let i = 0; i < pts.length; i += 2) {
                if (i === 0) g.moveTo(pts[0] * k, pts[1] * k); else g.lineTo(pts[i] * k, pts[i + 1] * k);
            }
            g.close();
        };
        g.fillColor = col(fill); path(); g.fill();
        if (lw > 0) { g.lineWidth = lw * k; g.strokeColor = col(INK); path(); g.stroke(); }
    }
    curve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, c: string): void {
        const g = this.g, k = this.k;
        g.lineWidth = w * k; g.strokeColor = col(c);
        g.moveTo(x0 * k, y0 * k); g.quadraticCurveTo(cx * k, cy * k, x1 * k, y1 * k); g.stroke();
    }
}

function drawRider(p: Pen, helmet: string, jacket: string): void {
    p.line([-6, 22, -2, 8, 6, 6], 7, '#2C3440');
    p.line([-8, 22, -2, 38], 11, jacket);
    p.line([-2, 34, 12, 30, 18, 30], 6, jacket);
    p.circ(0, 47, 10, helmet);
    p.poly([3, 50, 11, 49, 10, 43, 3, 44], '#9AD8F0', 2);
}
/** Frame, body and rider (the wheels are separate nodes so they can spin). */
function drawBikeBody(g: Graphics, id: BikeId, k = 1): void {
    const p = new Pen(g, k);
    if (id === 'cao') {
        p.line([28, 0, 18, 26], 5, INK);
        p.line([-28, 0, -6, 10, 10, 10], 4, INK);
        p.poly([-30, 16, -12, 20, 6, 24, 20, 22, 16, 12, -2, 10, -22, 10], '#F28C28');
        p.line([-12, 10, -30, 12], 4, '#5B6168');
        p.poly([18, 18, 36, 16, 32, 12], '#F28C28');
        p.line([14, 30, 24, 28], 4, INK);
        drawRider(p, '#E5484D', '#2F6FB5');
    } else if (id === 'phuot') {
        p.line([30, 0, 20, 28], 5, INK);
        p.line([-10, 8, -36, 9], 4, '#5B6168');
        p.rect(-40, 12, 20, 18, 3, '#B8C0C4');
        p.poly([-22, 14, -14, 22, 10, 28, 22, 26, 18, 12, -16, 10], '#4E6B3A');
        p.poly([16, 30, 22, 44, 28, 42, 24, 28], '#BFE3F2');
        p.poly([22, 22, 38, 22, 34, 16], '#4E6B3A');
        drawRider(p, '#FFC23D', '#3A3F45');
    } else if (id === 'codien') {
        p.line([28, 0, 20, 24], 4, INK);
        p.line([-28, 0, -8, 12, 14, 12], 3, INK);
        p.line([-6, 8, -34, 9], 4, '#C9CED1');
        p.poly([-34, 18, -10, 18, -10, 14, -34, 14], '#3A2A22');
        const g2 = g;
        const tank = () => { g2.moveTo(-10 * k, 14 * k); g2.quadraticCurveTo(0, 30 * k, 18 * k, 22 * k); g2.lineTo(14 * k, 14 * k); g2.close(); };
        g2.fillColor = col('#B3261E'); tank(); g2.fill();
        g2.lineWidth = 3 * k; g2.strokeColor = col(INK); tank(); g2.stroke();
        p.curve(-4, 20, 4, 26, 14, 21, 3, '#F3E6C8');
        p.circ(25, 22, 6, '#FFF3C4');
        drawRider(p, '#F3E6C8', '#6B3F2A');
    } else if (id === 'tho') {
        p.line([26, 0, 18, 26], 4, INK);
        p.line([-8, 5, -28, 7], 3.5, '#5B6168');
        p.poly([-26, 0, -14, 14, -4, 10, 14, 24, 20, 20, 6, 6], '#2F8FD0');
        p.rect(-46, 12, 26, 22, 5, '#D9C08A');
        p.line([-42, 26, -24, 26], 2, '#A88A50');
        p.line([-40, 20, -26, 20], 2, '#A88A50');
        p.line([-22, 14, -10, 14], 3, INK);
        p.rect(18, 14, 14, 10, 0, '#C08A55');
        drawRider(p, '#51CF66', '#C8553D');
    } else {
        p.line([28, 0, 19, 26], 5, INK);
        p.poly([-32, 14, -8, 26, 16, 26, 24, 18, 10, 8, -20, 8], '#F4F6F7');
        p.line([-26, 14, 14, 20], 3, '#3FD0C9');
        p.line([20, 24, 30, 22], 4, '#3FD0C9');
        drawRider(p, '#1E2622', '#7B5CFF');
    }
}
function drawWheel(g: Graphics, s: BikeSpec, k = 1): void {
    const p = new Pen(g, k);
    const r = s.r;
    p.circ(0, 0, r, '#2B2B2B');
    if (s.disc) {
        p.circ(0, 0, r - 4, s.rim, 0);
        p.circ(0, r - 6, 1.6, INK, 0);
        p.circ(0, 0, 2.2, INK, 0);
    } else {
        p.line([-r + 4, 0, r - 4, 0], 1.2, s.rim);
        p.line([0, -r + 4, 0, r - 4], 1.2, s.rim);
        p.circ(0, 0, 4.5, s.rim, 0);
    }
}

// ---------------------------------------------------------------- backgrounds (canvas board "4 nền · mưa · tuyết")

const BG_IDS = ['deo', 'lua', 'che', 'thong'] as const;
type BgId = typeof BG_IDS[number];
type Weather = 'sun' | 'rain' | 'snow';
interface Bg { sky: [string, string]; far: string; near: string; dirt: string; grass: string; pebble: string }
const BGS: Record<BgId, Bg> = {
    deo: { sky: ['#7CC7EC', '#FDE7B0'], far: '#8FB0BE', near: '#5C7F8E', dirt: '#B5793D', grass: '#6CBF4A', pebble: '#8E5A2B' },
    lua: { sky: ['#9ED6F0', '#FFF1C9'], far: '#A9C98A', near: '#7FA65A', dirt: '#A8563A', grass: '#C9C443', pebble: '#7E3E28' },
    che: { sky: ['#BFE6F2', '#F4FBF2'], far: '#9FD08A', near: '#6FB552', dirt: '#9C6B3E', grass: '#7DBE5A', pebble: '#74502E' },
    thong: { sky: ['#3E5C7A', '#E8A87C'], far: '#4F6E73', near: '#2F4B3E', dirt: '#6B4E3A', grass: '#4E7A4A', pebble: '#4E3828' },
};
const SNOW_OK: BgId[] = ['deo', 'thong'];

/** Drives LeoNui.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game14LeoNuiTicker')
export class Game14LeoNuiTicker extends Component {
    owner: LeoNui | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'play' | 'dead' | 'result';
type Pivot = 'both' | 'rear' | 'front';
type Fail = 'failBack' | 'failFront' | 'failLand' | 'failHit' | 'failHole';
interface Particle { x: number; y: number; s: number; p: number }
interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number }

// ---------------------------------------------------------------- game

export class LeoNui implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game14LeoNuiTicker;
    private readonly audio: AudioSource;
    private readonly engine: AudioSource;
    private readonly music: AudioSource;
    private sfxOn: boolean;
    private musicOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly cfg = {
        start: devNum('lnStart', 0, 0, 20000),
        bike: devStr('lnBike', BIKE_IDS),
        bg: devStr('lnBg', BG_IDS),
        weather: devStr<Weather>('lnWeather', ['sun', 'rain', 'snow']),
        god: devNum('lnGod', 0, 0, 1) > 0,
        speed: devNum('lnSpeed', 1, 0.3, 3),
        K: devNum('lnK', T.K, 5, 300),
        D: devNum('lnD', T.D, 0, 60),
    };

    // nodes
    private skyG!: Graphics;
    private backG!: Graphics;
    private world!: Node;
    private groundG!: Graphics;
    private fanG!: Graphics;
    private smokeG!: Graphics;
    private bikeNode!: Node;
    private bikeBodyG!: Graphics;
    private wheelR!: Node;
    private wheelF!: Node;
    private wheelRG!: Graphics;
    private wheelFG!: Graphics;
    private tintG!: Graphics;
    private weatherG!: Graphics;
    private screenFx!: Node;
    private hud!: Node;
    private hudOp!: UIOpacity;
    private scoreLabel!: Label;
    private infoLabel!: Label;
    private hintNode!: Node;
    private hintOp!: UIOpacity;
    private hintLabel!: Label;
    private overlay: Node | null = null;

    // round
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private bikeId: BikeId = 'cao';
    private spec: BikeSpec = BIKES.cao;
    private bgId: BgId = 'deo';
    private bg: Bg = BGS.deo;
    private weather: Weather = 'sun';
    private readonly terrain = new Terrain();
    private x0 = 0;               // start x (distance 0)
    private maxX = 0;
    private bonus = 0;
    private score = 0;
    private perfects = 0;
    private jumps = 0;
    private actions = 0;
    private playT = 0;
    private tier = 0;
    private wheelieT = 0;
    private deadT = 0;
    private rounds = 0;
    private lastOutcome: RoundOutcome | null = null;
    // bike
    private ground = true;
    private pivot: Pivot = 'both';
    private xr = 0;               // rear axle x (ground; also kept in sync on front pivot)
    private xf = 0;               // front axle x (front pivot)
    private th = 0;               // bike angle (rad, + = nose up)
    private om = 0;               // angular velocity
    private v = 0;                // ground speed (horizontal)
    private vyp = 0;              // vertical speed of the ground contact (take-off test)
    private px = 0; private py = 0; private vx = 0; private vy = 0;   // air / tumbling: centre and velocity
    private airT = 0;
    private airRot = 0;           // rotation during this flight (rad), for flips
    private wheelA = 0;
    private flips = 0;
    private cleared = 0;
    // aim
    private rayRel = 0;           // degrees from "straight"
    private refA = 0;             // "straight" (rad), smoothed
    private touching = false;
    private lastTouchY = 0;
    private keyUp = false;
    private keyDown = false;
    private landPhi: number | null = null;
    private traj: number[] = [];
    // camera
    private camX = 0;
    private camY = 0;
    private zoom = 1;
    // weather
    private parts: Particle[] = [];
    private puffs: Puff[] = [];
    private puffAcc = 0;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.engine = makeNode('engineAudio', ctx.root).addComponent(AudioSource);
        this.engine.loop = true;
        this.engine.volume = 0.32;
        this.music = makeNode('musicAudio', ctx.root).addComponent(AudioSource);
        this.music.loop = true;
        this.music.volume = 0.3;
        this.musicOn = ctx.audio.music;
        this.ticker = ctx.root.addComponent(Game14LeoNuiTicker);
        this.ticker.owner = this;
        this.rounds = ctx.storage.get<number>(KEY_ROUNDS, 0);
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
        this.touching = false; this.keyUp = false; this.keyDown = false;
        this.engine.pause();
        this.music.pause();
    }
    resume(): void {
        this.paused = false;
        this.touching = false;
        if (this.phase === 'play' && !this.waitN && this.sfxOn) this.engine.play();
        this.playMusic();
    }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void {
        this.sfxOn = a.sfx;
        if (!a.sfx) this.engine.stop();
        else if (this.phase === 'play' && !this.waitN && !this.paused) this.engine.play();
        this.musicOn = a.music;
        if (!a.music) this.music.stop(); else this.playMusic();
    }
    private playMusic(): void {
        if (this.musicOn && !this.paused && this.music.clip && !this.music.playing) this.music.play();
    }
    onLanguageChanged(lang?: string): void {
        void lang;
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.hintLabel.string = this.ctx.t('hint');
        this.updateHud(true);
    }
    destroy(): void {
        this.ticker.owner = null;
        this.engine.stop();
        this.music.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => {
            if (this.snd.engine) this.engine.clip = this.snd.engine;
            if (this.snd.music) this.music.clip = this.snd.music;
        });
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

    private buildScene(): void {
        const { W, H, U } = this;
        const root = this.ctx.root;
        this.skyG = makeNode('sky', root, W, H).addComponent(Graphics);
        const back = makeNode('back', root, W, H);
        back.setScale(U, U, 1);
        this.backG = back.addComponent(Graphics);
        this.world = makeNode('world', root);
        this.groundG = makeNode('ground', this.world).addComponent(Graphics);
        this.groundG.lineJoin = Graphics.LineJoin.ROUND; this.groundG.lineCap = Graphics.LineCap.ROUND;
        this.fanG = makeNode('fan', this.world).addComponent(Graphics);
        this.fanG.lineCap = Graphics.LineCap.ROUND;
        this.smokeG = makeNode('smoke', this.world).addComponent(Graphics);
        this.bikeNode = makeNode('bike', this.world);
        this.wheelR = makeNode('wheelR', this.bikeNode);
        this.wheelRG = this.wheelR.addComponent(Graphics);
        this.wheelF = makeNode('wheelF', this.bikeNode);
        this.wheelFG = this.wheelF.addComponent(Graphics);
        this.bikeBodyG = makeNode('body', this.bikeNode).addComponent(Graphics);
        this.tintG = makeNode('tint', root, W, H).addComponent(Graphics);
        const wn = makeNode('weather', root, W, H);
        wn.setScale(U, U, 1);
        this.weatherG = wn.addComponent(Graphics);
        this.weatherG.lineCap = Graphics.LineCap.ROUND;
        this.screenFx = makeNode('fx', root, W, H);
        // touch: whole screen, drag up / down turns the ray
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => this.press(e));
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.drag(e));
        touch.on(Node.EventType.TOUCH_END, () => this.release());
        touch.on(Node.EventType.TOUCH_CANCEL, () => this.release());
        this.buildHud();
    }

    /** HUD: score + "1.180 m · 62 km/h" at the top centre (Core's pause button owns the top-left corner), hint card at the bottom. */
    private buildHud(): void {
        const { W, H, U } = this;
        const ins = this.ctx.safeInsets;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity);
        const top = H / 2 - ins.top;
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(64 * U), PAPER, 0, 'display'), 3 * U, 4 * U);
        this.scoreLabel.node.setPosition(0, top - 48 * U);
        this.infoLabel = makeText(this.hud, '', Math.round(14 * U), INK, 0, 'bold');
        this.infoLabel.node.setPosition(0, top - 96 * U);
        const hw = W - 40 * U, hh = 62 * U;
        this.hintNode = makeNode('hint', this.hud, hw, hh);
        this.hintNode.setPosition(0, -H / 2 + ins.bottom + 34 * U + hh / 2);
        this.hintOp = this.hintNode.addComponent(UIOpacity); this.hintOp.opacity = 0;
        const hg = this.hintNode.addComponent(Graphics);
        this.panel(hg, 0, 0, hw, hh, 16 * U, PAPER, 3 * U, 4 * U);
        // finger icon
        hg.lineWidth = 2.5 * U; hg.strokeColor = col(INK);
        const fx = -hw / 2 + 28 * U;
        hg.roundRect(fx - 6 * U, -12 * U, 12 * U, 26 * U, 6 * U); hg.stroke();
        hg.moveTo(fx - 12 * U, 18 * U); hg.lineTo(fx, 26 * U); hg.lineTo(fx + 12 * U, 18 * U); hg.stroke();
        this.hintLabel = makeText(this.hintNode, this.ctx.t('hint'), Math.round(14 * U), INK, hw - 72 * U, 'bold');
        this.hintLabel.horizontalAlign = HorizontalTextAlignment.LEFT;
        this.hintLabel.node.setPosition(20 * U, 0);
    }

    // ---------------------------------------------------------------- round setup

    private tierAt = (x: number): Tier => TIERS[tierIndex((x - this.x0) / T.unit + this.cfg.start)];

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.screenFx.destroyAllChildren();
        this.engine.stop();
        this.bikeId = this.cfg.bike ?? this.savedBike();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.spec = BIKES[this.bikeId];
        this.bgId = this.cfg.bg ?? pick(BG_IDS);
        this.bg = BGS[this.bgId];
        if (this.cfg.weather && (this.cfg.weather !== 'snow' || SNOW_OK.indexOf(this.bgId) >= 0)) this.weather = this.cfg.weather;
        else {
            const r = Math.random();
            this.weather = r < 0.5 ? 'sun' : r < 0.75 ? 'rain' : 'snow';
            if (this.weather === 'snow' && SNOW_OK.indexOf(this.bgId) < 0) this.weather = 'rain';
        }
        // terrain: distance 0 at x0; a dev start just shifts the tier table
        this.x0 = 0;
        this.terrain.reset(this.x0);
        this.terrain.ensure(this.x0 + 1600, this.tierAt);
        this.maxX = this.x0;
        this.bonus = 0; this.score = 0; this.perfects = 0; this.jumps = 0; this.actions = 0; this.playT = 0;
        this.flips = 0; this.cleared = 0; this.airRot = 0;
        this.tier = tierIndex(this.cfg.start);
        this.wheelieT = 0;
        // bike on the flat start, standing still
        this.ground = true; this.pivot = 'both';
        this.xr = this.x0 - this.spec.hw; this.th = 0; this.om = 0; this.v = 0; this.vyp = 0; this.airT = 0;
        this.rayRel = 0; this.refA = 0; this.touching = false; this.landPhi = null; this.traj = [];
        this.puffs = []; this.puffAcc = 0;
        this.ctx.root.setPosition(0, 0);
        // bike drawing
        this.bikeBodyG.clear(); drawBikeBody(this.bikeBodyG, this.bikeId);
        this.wheelRG.clear(); drawWheel(this.wheelRG, this.spec);
        this.wheelFG.clear(); drawWheel(this.wheelFG, this.spec);
        this.wheelR.setPosition(-this.spec.hw, 0); this.wheelF.setPosition(this.spec.hw, 0);
        this.bikeNode.angle = 0;
        this.drawSky();
        this.initWeather();
        const c = this.center();
        this.camX = c.x; this.camY = c.y; this.zoom = 1;
        this.render();
        this.updateHud(true);
    }

    private toStart(): void {
        this.newRound();
        this.phase = 'start';
        this.showStart();
        this.playMusic();
    }
    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, this.H * 0.16);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(30, 38, 34, 225); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(YELLOW); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(32 * U), YELLOW, 0, 'display');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), PAPER, 0, 'bold').node.setPosition(0, -24 * U);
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
        this.play('start', 0.8);
        if (this.sfxOn && this.engine.clip) this.engine.play();
    }

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.hudOp.opacity = 255;
        this.phase = 'play';
        this.touching = false;
        this.rounds++;
        this.ctx.storage.set(KEY_ROUNDS, this.rounds);
        this.showWait();
        this.updateHud(true);
    }

    // ---------------------------------------------------------------- input

    private press(e: EventTouch): void {
        if (this.phase !== 'play' || this.paused) return;
        if (this.waitN) this.endWait();
        this.touching = true;
        this.lastTouchY = e.getUILocation().y;
        this.actions++;
    }
    private drag(e: EventTouch): void {
        if (!this.touching || this.phase !== 'play' || this.paused) return;
        const y = e.getUILocation().y;
        const dy = (y - this.lastTouchY) / this.U;
        this.lastTouchY = y;
        if (this.ground) { this.rayRel = clamp(this.rayRel + dy * T.rayDrag, -T.rayMax, T.rayMax); return; }
        // in the air: past the fan edge the ray turns faster and keeps going (flips)
        const out = (this.rayRel >= T.rayMax && dy > 0) || (this.rayRel <= -T.rayMax && dy < 0);
        this.rayRel = clamp(this.rayRel + dy * (out ? T.airDragFast : T.rayDrag), -T.rayAirMax, T.rayAirMax);
    }
    private release(): void { this.touching = false; }
    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        if (e.keyCode === KeyCode.ARROW_UP || e.keyCode === KeyCode.KEY_W) { if (!this.keyUp) this.actions++; this.keyUp = true; }
        if (e.keyCode === KeyCode.ARROW_DOWN || e.keyCode === KeyCode.KEY_S) { if (!this.keyDown) this.actions++; this.keyDown = true; }
    }
    private onKeyUp(e: EventKeyboard): void {
        if (e.keyCode === KeyCode.ARROW_UP || e.keyCode === KeyCode.KEY_W) this.keyUp = false;
        if (e.keyCode === KeyCode.ARROW_DOWN || e.keyCode === KeyCode.KEY_S) this.keyDown = false;
    }

    // ---------------------------------------------------------------- frame

    tick(dt: number): void {
        if (this.paused) return;
        if (this.waitN) this.pulseWait(dt);
        else if (this.phase === 'play') {
            this.playT += dt;
            this.stepAim(dt);
            // two physics sub-steps per frame (steep crests at speed)
            const n = 2, h = dt / n;
            for (let i = 0; i < n && this.phase === 'play'; i++) {
                if (this.ground) this.stepGround(h); else this.stepAir(h);
            }
            if (this.phase === 'play') this.afterStep();
        } else if (this.phase === 'dead') {
            this.stepDead(dt);
        }
        this.stepWeather(dt);
        if (this.phase !== 'loading') this.stepSmoke(dt);
        if (this.phase !== 'loading') {
            this.updateCamera(dt);
            this.render();
            this.updateHud(false);
        }
    }

    private targetSpeed(): number {
        const m = this.meters() + this.cfg.start;
        let s = TIERS[tierIndex(m)].speed;
        const last = TIERS[TIERS.length - 1];
        if (m > last.from) s = Math.min(SPEED_STEP.max, s + Math.floor((m - last.from) / SPEED_STEP.every) * SPEED_STEP.add);
        return s * this.cfg.speed;
    }
    private meters(): number { return Math.max(0, (this.maxX - this.x0) / T.unit); }

    /** Bike angle the rider can sit at on the ground with both wheels down, rear axle at xr. */
    private phiRear(xr: number): number {
        const L = this.spec.hw * 2, t = this.terrain;
        const hr = t.h(xr);
        let phi = Math.atan2(t.h(xr + L) - hr, L);
        phi = Math.asin(clamp((t.h(xr + L * Math.cos(phi)) - hr) / L, -0.99, 0.99));
        return phi;
    }
    private phiFront(xf: number): number {
        const L = this.spec.hw * 2, t = this.terrain;
        const hf = t.h(xf);
        let phi = Math.atan2(hf - t.h(xf - L), L);
        phi = Math.asin(clamp((hf - t.h(xf - L * Math.cos(phi))) / L, -0.99, 0.99));
        return phi;
    }
    /** Nose torque from the rider (spring towards the ray, damped, limited). */
    private ctrl(alpha: number, th: number, om: number): number {
        return clamp(this.cfg.K * wrapA(alpha - th) - this.cfg.D * om, -T.tMax, T.tMax);
    }
    /** Gravity about the rear / front wheel for a bike at world angle th, plus the hill pitch for road angle phi. */
    private torqueRear(th: number, phi: number): number { return -T.gA * (this.spec.hw * Math.cos(th) - T.hc * Math.sin(th)) / 28 + T.slopePitch * Math.sin(phi); }
    private torqueFront(th: number, phi: number): number { return -T.gA * (-this.spec.hw * Math.cos(th) - T.hc * Math.sin(th)) / 28 + T.slopePitch * Math.sin(phi); }
    private aim(): number { return this.refA + this.rayRel * DEG; }

    private stepAim(dt: number): void {
        const air = !this.ground;
        if (this.keyUp) this.rayRel += (air && this.rayRel >= T.rayMax ? T.rayKeysFast : T.rayKeys) * dt;
        if (this.keyDown) this.rayRel -= (air && this.rayRel <= -T.rayMax ? T.rayKeysFast : T.rayKeys) * dt;
        if (!this.touching && !this.keyUp && !this.keyDown) {
            // back to straight; in the air to the nearest full turn (a flip past half way is finished)
            const goal = air ? Math.round(this.rayRel / 360) * 360 : 0;
            this.rayRel = goal + (this.rayRel - goal) * Math.exp(-T.rayReturn * (air && goal !== 0 ? 1.6 : 1) * dt);
        }
        this.rayRel = air ? clamp(this.rayRel, -T.rayAirMax, T.rayAirMax) : clamp(this.rayRel, -T.rayMax, T.rayMax);
        this.refA = this.ground ? (this.pivot === 'front' ? this.phiFront(this.xf) : this.phiRear(this.xr)) : 0;
    }

    private stepGround(dt: number): void {
        const hw = this.spec.hw, L = hw * 2, t = this.terrain;
        t.ensure(this.xr + 900, this.tierAt);
        const phiR = this.phiRear(this.xr);
        const phiNow = this.pivot === 'front' ? this.phiFront(this.xf) : phiR;
        const vT = this.targetSpeed();
        this.v += (T.accel * (vT - this.v) - T.slopeDrag * Math.sin(phiNow)) * dt;
        this.v = clamp(this.v, Math.min(T.vMin, vT), vT * 1.35);
        const alpha = phiNow + this.rayRel * DEG;
        if (this.pivot === 'both') {
            this.th = phiR; this.om = 0;
            const tc = this.ctrl(alpha, phiR, 0);
            if (tc + this.torqueRear(phiR, phiR) > 0) this.pivot = 'rear';
            else if (tc + this.torqueFront(phiR, phiR) < 0) { this.pivot = 'front'; this.xf = this.xr + L * Math.cos(phiR); this.vyp = this.v * t.slope(this.xf); }
        }
        if (this.pivot === 'rear') {
            this.om += (this.ctrl(alpha, this.th, this.om) + this.torqueRear(this.th, phiR)) * dt;
            this.th += this.om * dt;
            const beta = wrapA(this.th - phiR);
            if (beta <= 0) {
                if (this.om < -2.5) this.play('land', 0.5);
                this.pivot = 'both'; this.th = phiR; this.om = 0;
            } else if (beta > T.flipBack * DEG || this.th > T.flipBackWorld * DEG) { this.crash('failBack'); return; }
            if (beta > T.wheelieMin * DEG) {
                this.wheelieT += dt;
                if (this.wheelieT >= 1) {
                    this.wheelieT -= 1;
                    this.bonus += 1;
                    this.play('wheelie');
                    this.popAtBike(`+1 ${this.ctx.t('wheelie')}`, YELLOW, false);
                }
            } else this.wheelieT = 0;
        } else this.wheelieT = 0;
        if (this.pivot === 'front') {
            const phiF = this.phiFront(this.xf);
            this.om += (this.ctrl(alpha, this.th, this.om) + this.torqueFront(this.th, phiF)) * dt;
            this.th += this.om * dt;
            const beta = wrapA(this.th - phiF);
            if (beta >= 0) {
                if (this.om > 2.5) this.play('land', 0.5);
                this.pivot = 'both'; this.xr = this.xf - L * Math.cos(this.th); this.th = this.phiRear(this.xr); this.om = 0;
                this.vyp = this.v * t.slope(this.xr);
            } else if (beta < T.flipFront * DEG || this.th < T.flipFrontWorld * DEG) { this.crash('failFront'); return; }
        }
        // move along, then the take-off test: the ground falls away faster than gravity can follow
        const front = this.pivot === 'front';
        const xOld = front ? this.xf : this.xr;
        const yOld = t.hg(xOld);
        const xNew = xOld + this.v * dt;
        if (front) {
            // front wheel climbing a ramp lifts the nose (the rear in the air keeps its height)
            const yRear = yOld + this.spec.r - L * Math.sin(this.th);
            this.xf = xNew;
            this.th = Math.max(this.th, Math.asin(clamp((t.hg(xNew) + this.spec.r - yRear) / L, -0.99, 0.99)));
            this.xr = xNew - L * Math.cos(this.th);
        } else this.xr = xNew;
        if (this.checkObstacles(phiR)) return;
        const yNew = t.hg(xNew);
        const vyNew = (yNew - yOld) / dt;
        if (vyNew < this.vyp - T.g * dt * 1.05 && this.playT > 0.3) {
            const c = this.center();
            this.ground = false;
            this.px = c.x; this.py = c.y;
            this.vx = this.v; this.vy = this.vyp;
            this.airT = 0;
            this.airRot = 0;
            this.landPhi = null;
            this.rayRel = clamp(this.rayRel + this.refA / DEG, -T.rayMax, T.rayMax);   // same world direction, now measured from level
            this.refA = 0;
            return;
        }
        this.vyp = vyNew;
        this.wheelA -= (this.v * dt / this.spec.r) / DEG;
    }

    /** Front wheel reaching an obstacle must be up (wheelie); the rear wheel rolling over it clears it. true = crashed. */
    private checkObstacles(phiR: number): boolean {
        const t = this.terrain, L = this.spec.hw * 2;
        const fx = this.pivot === 'front' ? this.xf : this.xr + L * Math.cos(this.th);
        for (const o of t.obs) {
            if (o.done) continue;
            if (o.x - T.obsHalf > fx + this.spec.r) break;
            if (!o.passed) {
                const lifted = this.pivot === 'rear' && wrapA(this.th - phiR) > T.wheelieMin * DEG;
                if (!lifted) { o.done = true; this.crash('failHit'); return true; }
                o.passed = true;
            }
            if (this.xr >= o.x) {
                o.done = true;
                this.bonus += T.obsBonus;
                this.cleared++;
                this.play('bump');
                this.popAtBike(`${this.ctx.t('cleared')} +${T.obsBonus}`, YELLOW, false);
            }
        }
        return false;
    }

    private stepAir(dt: number): void {
        const t = this.terrain, hw = this.spec.hw, r = this.spec.r;
        t.ensure(this.px + 900, this.tierAt);
        this.vy -= T.g * dt;
        this.px += this.vx * dt; this.py += this.vy * dt;
        // unwrapped spring: the ray may be wound past a full turn (flips)
        this.om += clamp(this.cfg.K * (this.aim() - this.th) - this.cfg.D * this.om, -T.tMax, T.tMax) * dt;
        this.th += this.om * dt;
        this.airRot += this.om * dt;
        this.airT += dt;
        if (t.gap(this.px) && this.py < t.h(this.px) - 40) { this.crash('failHole'); return; }
        if (this.airT > 0.18 && this.airT - dt <= 0.18) { this.play('jump', 0.7); this.jumps++; }
        const c = Math.cos(this.th), s = Math.sin(this.th);
        const rx = this.px - hw * c, ry = this.py - hw * s;
        const fx = this.px + hw * c, fy = this.py + hw * s;
        const rearHit = ry - r <= t.hg(rx), frontHit = fy - r <= t.hg(fx);
        if (rearHit || frontHit) this.land(rx, fx);
        this.wheelA -= (this.vx * dt / r) / DEG * 0.6;
    }

    private land(rx: number, fx: number): void {
        const phiL = this.phiRear(rx);
        const m = wrapA(this.th - phiL) / DEG;
        if (Math.abs(m) > T.landCrash) { this.crash('failLand'); return; }
        const L = this.spec.hw * 2;
        const aimW = this.aim();
        const turns = Math.floor((Math.abs(this.airRot) + 40 * DEG) / (Math.PI * 2));
        this.th = phiL + m * DEG;                    // drop the full turns
        this.ground = true;
        this.refA = phiL;
        this.rayRel = clamp(wrapA(aimW - phiL) / DEG, -T.rayMax, T.rayMax);
        for (const o of this.terrain.obs) if (!o.done && o.x < fx + 24) o.done = true;   // landed on / past it: no fault
        if (m > 2) { this.pivot = 'rear'; this.xr = rx; }
        else if (m < -2) { this.pivot = 'front'; this.xf = fx; this.xr = fx - L * Math.cos(this.th); }
        else { this.pivot = 'both'; this.xr = rx; this.th = phiL; }
        this.om *= 0.25;
        this.v = this.vx;
        const big = this.airT >= T.perfectAir;
        if (big && Math.abs(m) <= T.landPerfect) {
            this.bonus += 2;
            this.perfects++;
            this.v = Math.min(this.v * 1.05, this.targetSpeed() * 1.35);
            this.play('perfect');
            this.popAtBike(`${this.ctx.t('perfect')} +2`, GREEN, true);
        } else if (Math.abs(m) > T.landPerfect) {
            this.v *= T.roughKeep;
            this.play('rough');
            if (big) this.popAtBike(this.ctx.t('rough'), PAPER, false);
        } else this.play('land', big ? 1 : 0.5);
        if (turns > 0) {
            this.bonus += T.flipBonus * turns;
            this.flips += turns;
            this.play('flip');
            this.popBanner(`${this.ctx.t('flip')}${turns > 1 ? ' ×' + turns : ''} +${T.flipBonus * turns}`, YELLOW, 34);
        }
        this.vyp = this.v * this.terrain.slope(this.pivot === 'front' ? this.xf : this.xr);
        this.landPhi = null;
        this.traj = [];
    }

    /** Distance, score, tier pop, ray-landing prediction. */
    private afterStep(): void {
        const c = this.center();
        if (c.x - this.spec.hw > this.maxX) this.maxX = c.x - this.spec.hw;
        const m = this.meters();
        this.score = Math.floor(m / 10) + this.bonus;
        const ti = tierIndex(m + this.cfg.start);
        if (ti > this.tier) {
            this.tier = ti;
            this.play('tier', 0.8);
            this.popBanner(this.ctx.t(ti === 1 ? 'tierObs' : ti === 4 ? 'tierHole' : 'tierUp'), YELLOW, ti === 1 || ti === 4 ? 24 : 30);
        }
        if (!this.ground) this.predictLanding(); else { this.landPhi = null; this.traj = []; }
    }
    private predictLanding(): void {
        const t = this.terrain, r = this.spec.r;
        let x = this.px, y = this.py, vy = this.vy;
        const vx = this.vx, h = 1 / 60;
        this.traj = [];
        this.landPhi = null;
        for (let i = 0; i < 240; i++) {
            vy -= T.g * h; x += vx * h; y += vy * h;
            if (i % 5 === 4) this.traj.push(x, y);
            if (y - r - 2 <= t.hg(x)) { this.landPhi = this.phiRear(x - this.spec.hw); break; }
        }
    }

    private crash(kind: Fail): void {
        const c = this.center();
        this.px = c.x; this.py = c.y;
        if (this.ground) { this.vx = this.v * 0.6; this.vy = 220; } else { this.vx *= 0.6; this.vy = Math.max(this.vy, 120); }
        this.om = kind === 'failFront' ? -7 : 6;
        this.ground = false;
        this.phase = 'dead';
        this.deadT = T.deadTime;
        this.landPhi = null; this.traj = [];
        this.touching = false;
        this.engine.stop();
        this.play(kind === 'failHole' ? 'fall' : 'crash');
        this.shake();
        this.popBanner(this.ctx.t(kind), PAPER, 40);
    }
    private stepDead(dt: number): void {
        const t = this.terrain;
        this.vy -= T.g * dt;
        this.px += this.vx * dt; this.py += this.vy * dt;
        this.th += this.om * dt;
        const gy = (t.gap(this.px) ? t.h(this.px) - 260 : t.h(this.px)) + 16;
        if (this.py <= gy) {
            this.py = gy;
            this.vy = Math.abs(this.vy) > 200 ? -this.vy * 0.25 : 0;
            this.vx *= Math.pow(0.15, dt);
            this.om *= Math.pow(0.1, dt);
        }
        this.deadT -= dt;
        if (this.deadT <= 0) this.afterDeath();
    }
    private afterDeath(): void {
        if (this.ctx.info.devMode || this.cfg.god) {
            // keep riding from here (dev): bike back on its wheels
            this.ground = true; this.pivot = 'both';
            this.xr = this.px - this.spec.hw;
            const hole = this.terrain.holeNear(this.xr - 60, 160);
            if (hole) this.xr = hole[1] + 10;            // dev: past the gap
            this.th = this.phiRear(this.xr); this.om = 0;
            this.v = this.targetSpeed() * 0.5;
            this.vyp = 0; this.rayRel = 0; this.refA = this.th;
            this.phase = 'play';
            if (this.sfxOn && this.engine.clip) this.engine.play();
            this.popBanner(this.ctx.t('devBack'), PAPER, 18);
            return;
        }
        this.endRound();
    }
    private endRound(): void {
        this.phase = 'result';
        this.engine.stop();
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playT * 1000),
            actions: this.actions,
            extra: { meters: Math.floor(this.meters()), perfects: this.perfects, jumps: this.jumps, flips: this.flips, cleared: this.cleared, startMeters: Math.round(this.cfg.start) },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- bike geometry / camera

    /** Bike centre (middle of the axle line), world units. */
    private center(): { x: number; y: number } {
        if (!this.ground) return { x: this.px, y: this.py };
        const hw = this.spec.hw, r = this.spec.r, t = this.terrain;
        const c = Math.cos(this.th), s = Math.sin(this.th);
        if (this.pivot === 'front') {
            const fy = t.h(this.xf) + r;
            return { x: this.xf - hw * c, y: fy - hw * s };
        }
        const ry = t.h(this.xr) + r;
        return { x: this.xr + hw * c, y: ry + hw * s };
    }
    private updateCamera(dt: number): void {
        const c = this.center();
        const t = this.terrain;
        const above = this.ground ? 0 : Math.max(0, c.y - t.h(c.x));
        const zT = clamp(1 - above / 700, T.zoomMin, 1);
        this.zoom += (zT - this.zoom) * Math.min(1, dt * 2.5);
        this.camX = c.x;
        const look = t.h(c.x + 160);
        const yT = this.ground ? c.y * 0.65 + (look + 30) * 0.35 : c.y * 0.6 + (t.h(c.x) + 40) * 0.4;
        this.camY += (yT - this.camY) * Math.min(1, dt * 4);
    }
    /** World x of the screen's left / right edges. */
    private viewX(): [number, number] {
        const s = this.U * this.zoom;
        const ax = -this.W / 2 + this.W * T.camX;
        return [this.camX - (ax + this.W / 2) / s, this.camX + (this.W / 2 - ax) / s];
    }

    // ---------------------------------------------------------------- drawing

    private render(): void {
        const s = this.U * this.zoom;
        const ax = -this.W / 2 + this.W * T.camX, ay = -this.H / 2 + this.H * T.camY;
        this.world.setScale(s, s, 1);
        this.world.setPosition(ax - this.camX * s, ay - this.camY * s);
        this.drawBack();
        this.drawGround();
        this.drawFan();
        this.drawSmoke();
        // bike
        const c = this.phase === 'dead' || !this.ground ? { x: this.px, y: this.py } : this.center();
        this.bikeNode.setPosition(c.x, c.y);
        this.bikeNode.angle = this.th / DEG;
        this.wheelR.angle = this.wheelA; this.wheelF.angle = this.wheelA;
        this.drawWeather();
    }

    /** Sky gradient + sun (static per round), rain tint. */
    private drawSky(): void {
        const { W, H, U } = this;
        const g = this.skyG;
        g.clear();
        let [a, b] = this.bg.sky;
        if (this.weather === 'rain') { a = '#5B6E80'; b = '#A9B8C2'; }
        if (this.weather === 'snow') { a = '#B9CDDC'; b = '#EEF3F7'; }
        const n = 24;
        for (let i = 0; i < n; i++) {
            g.fillColor = col(lerpHex(a, b, i / (n - 1)));
            g.rect(-W / 2, H / 2 - (i + 1) * H / n - 1, W, H / n + 2);
            g.fill();
        }
        if (this.weather === 'sun') {
            const top = H / 2 - this.ctx.safeInsets.top;
            if (this.bgId === 'thong') { g.fillColor = col('#FFE2B8'); g.circle(120 * U, -H / 2 + H * 0.5, 24 * U); g.fill(); }   // low sunset sun, behind the far pines
            else { g.fillColor = col('#FFF3C4'); g.circle(-110 * U, top - 190 * U, 30 * U); g.fill(); }
        }
        const tg = this.tintG;
        tg.clear();
        if (this.weather === 'rain') { tg.fillColor = col('#24323F2E'); tg.rect(-W / 2, -H / 2, W, H); tg.fill(); }
    }

    /** Parallax layers, screen space in design units (node scaled by U), redrawn every frame. */
    private drawBack(): void {
        const g = this.backG;
        g.clear();
        const hd = this.H / this.U, bottom = -hd / 2;
        const snow = this.weather === 'snow';
        const far = bottom + hd * 0.5, near = bottom + hd * 0.39;
        const bg = this.bg;
        if (this.bgId === 'deo') {
            this.ridge(g, 0.1, far, 70, 40, 120, bg.far, 1, snow);
            this.cones(g, 0.25, near, 95, bg.near, 2, bottom);
        } else if (this.bgId === 'lua') {
            this.hills(g, 0.1, far + 10, 26, 150, bg.far, 3, bottom);
            this.terraces(g, 0.25, near + 30, bottom);
        } else if (this.bgId === 'che') {
            this.hills(g, 0.1, far, 34, 130, bg.far, 4, bottom);
            this.hills(g, 0.25, near + 10, 30, 110, bg.near, 5, bottom, '#5E9F44');
            g.fillColor = col('#FFFFFF59'); g.rect(-200, near + 8, 400, 26); g.fill();
        } else {
            this.pines(g, 0.1, far - 20, 22, 40, 72, bg.far, 6, bottom, snow);
            this.pines(g, 0.25, near - 10, 30, 60, 100, bg.near, 7, bottom, snow);
            g.fillColor = col('#FFFFFF40'); g.rect(-200, near - 20, 400, 36); g.fill();
        }
    }
    private ridge(g: Graphics, f: number, base: number, step: number, lo: number, hi: number, c: string, seed: number, snow: boolean): void {
        const off = this.camX * f;
        const k0 = Math.floor((-200 + off) / step) - 1, k1 = Math.ceil((200 + off) / step) + 1;
        const pt = (k: number): [number, number] => [k * step - off, base + (k % 2 === 0 ? lo + hash(k, seed) * (hi - lo) : hash(k, seed) * lo * 0.6)];
        g.fillColor = col(c);
        for (let k = k0; k < k1; k++) {
            const [x0, y0] = pt(k), [x1, y1] = pt(k + 1);
            g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1, base - 400); g.lineTo(x0, base - 400); g.close();
        }
        g.fill();
        if (snow) {
            g.fillColor = col(WHITE);
            for (let k = k0; k <= k1; k++) {
                if (((k % 2) + 2) % 2 !== 0) continue;
                const [x, y] = pt(k), [xa, ya] = pt(k - 1), [xb, yb] = pt(k + 1);
                const q = 0.3;
                g.moveTo(x, y); g.lineTo(x + (xb - x) * q, y + (yb - y) * q); g.lineTo(x + (xa - x) * q, y + (ya - y) * q); g.close();
            }
            g.fill();
        }
    }
    private cones(g: Graphics, f: number, base: number, step: number, c: string, seed: number, bottom: number): void {
        const off = this.camX * f;
        const k0 = Math.floor((-260 + off) / step), k1 = Math.ceil((260 + off) / step);
        g.fillColor = col(c);
        for (let k = k0; k <= k1; k++) {
            const cx = k * step - off + hash(k, seed) * step * 0.4;
            const w = 30 + hash(k, seed + 1) * 20, hh = 60 + hash(k, seed + 2) * 80;
            g.moveTo(cx - w, base); g.quadraticCurveTo(cx, base + hh * 2, cx + w, base); g.close();
        }
        g.fill();
        g.rect(-200, bottom, 400, base - bottom + 1); g.fill();
    }
    private hills(g: Graphics, f: number, base: number, amp: number, wl: number, c: string, seed: number, bottom: number, rows?: string): void {
        const off = this.camX * f;
        const y = (x: number) => { const u = x + off; return base + amp * (0.6 * Math.sin(u / wl + seed) + 0.4 * Math.sin(u / (wl * 0.47) + seed * 2)); };
        g.fillColor = col(c);
        for (let x = -200; x < 200; x += 8) { g.moveTo(x, y(x)); g.lineTo(x + 8, y(x + 8)); g.lineTo(x + 8, bottom); g.lineTo(x, bottom); g.close(); }
        g.fill();
        if (rows) {
            g.lineWidth = 3; g.strokeColor = col(rows);
            for (let i = 1; i <= 5; i++) {
                for (let x = -200; x <= 200; x += 8) { const yy = y(x) - i * 13; if (x === -200) g.moveTo(x, yy); else g.lineTo(x, yy); }
                g.stroke();
            }
        }
    }
    private terraces(g: Graphics, f: number, base: number, bottom: number): void {
        const off = this.camX * f;
        const top = (k: number, x: number) => base - k * 16 + 9 * Math.sin((x + off) / 80 + k * 0.7);
        const cols = ['#E8B93A', '#D9A22B'];
        for (let k = 0; k < 6; k++) {
            g.fillColor = col(cols[k % 2]);
            for (let x = -200; x < 200; x += 8) {
                const lower = k === 5 ? bottom : top(k + 1, x), lower2 = k === 5 ? bottom : top(k + 1, x + 8);
                g.moveTo(x, top(k, x)); g.lineTo(x + 8, top(k, x + 8)); g.lineTo(x + 8, lower2); g.lineTo(x, lower); g.close();
            }
            g.fill();
            g.lineWidth = 1.5; g.strokeColor = col('#B9852A');
            for (let x = -200; x <= 200; x += 8) { if (x === -200) g.moveTo(x, top(k, x)); else g.lineTo(x, top(k, x)); }
            g.stroke();
        }
        // a stilt house now and then on the top terrace
        const step = 320;
        const k0 = Math.floor((-240 + off) / step), k1 = Math.ceil((240 + off) / step);
        for (let k = k0; k <= k1; k++) {
            if (hash(k, 9) < 0.5) continue;
            const x = k * step - off + hash(k, 10) * 120;
            const y = top(0, x) + 2;
            g.fillColor = col('#C08A55'); g.rect(x - 22, y + 4, 44, 14); g.fill();
            g.fillColor = col('#7A4A2A'); g.moveTo(x - 28, y + 18); g.lineTo(x, y + 32); g.lineTo(x + 28, y + 18); g.close(); g.fill();
            g.lineWidth = 2; g.strokeColor = col('#7A4A2A');
            g.moveTo(x - 16, y + 4); g.lineTo(x - 16, y - 4); g.moveTo(x + 16, y + 4); g.lineTo(x + 16, y - 4); g.stroke();
        }
    }
    private pines(g: Graphics, f: number, base: number, step: number, lo: number, hi: number, c: string, seed: number, bottom: number, snow: boolean): void {
        const off = this.camX * f;
        const k0 = Math.floor((-220 + off) / step), k1 = Math.ceil((220 + off) / step);
        g.fillColor = col(c);
        g.rect(-200, bottom, 400, base - bottom + 1);
        for (let k = k0; k <= k1; k++) {
            const x = k * step - off, h = lo + hash(k, seed) * (hi - lo), w = step * 0.75;
            g.moveTo(x - w, base); g.lineTo(x, base + h); g.lineTo(x + w, base); g.close();
        }
        g.fill();
        if (snow) {
            g.fillColor = col(WHITE);
            for (let k = k0; k <= k1; k++) {
                const x = k * step - off, h = lo + hash(k, seed) * (hi - lo), w = step * 0.75 * 0.35;
                g.moveTo(x - w, base + h * 0.65); g.lineTo(x, base + h); g.lineTo(x + w, base + h * 0.65); g.close();
            }
            g.fill();
        }
    }

    /** Terrain from the left to the right edge: dirt strips, gaps, pebbles, grass (or snow) top, ink outline, obstacles, signs. */
    private drawGround(): void {
        const g = this.groundG, t = this.terrain;
        g.clear();
        const [xa, xb] = this.viewX();
        t.ensure(xb + 40, this.tierAt);
        const step = 6;
        const x0 = Math.floor((xa - 20) / step) * step, x1 = xb + 20;
        const bottom = this.camY - this.H / (this.U * this.zoom) - 100;
        g.fillColor = col(this.bg.dirt);
        for (let x = x0; x < x1; x += step) {
            if (t.gap(x) || t.gap(x + step)) continue;
            g.moveTo(x, t.h(x)); g.lineTo(x + step, t.h(x + step)); g.lineTo(x + step, bottom); g.lineTo(x, bottom); g.close();
        }
        g.fill();
        // gaps: dark pit with the ground's edges
        const holes = t.holes.filter((h) => h[1] > x0 - 10 && h[0] < x1 + 10);
        for (const [a, b] of holes) {
            const top = Math.min(t.h(a), t.h(b));
            g.fillColor = col('#2B211B');
            g.rect(a - 2, bottom, b - a + 4, top - bottom); g.fill();
            g.fillColor = col(this.bg.dirt);
            g.rect(a - step - 1, bottom, step + 1, t.h(a) - bottom); g.rect(b, bottom, step + 1, t.h(b) - bottom); g.fill();
            g.lineWidth = 3; g.strokeColor = col(INK);
            g.moveTo(a, t.h(a)); g.lineTo(a, bottom); g.moveTo(b, t.h(b)); g.lineTo(b, bottom); g.stroke();
        }
        // pebbles
        g.fillColor = col(this.bg.pebble);
        for (let x = Math.floor(x0 / 48) * 48; x < x1; x += 48) {
            const k = x / 48, d = 30 + hash(k, 21) * 160, px = x + hash(k, 22) * 30;
            if (t.gap(px)) continue;
            g.circle(px, t.h(x) - d, 3 + hash(k, 23) * 3);
        }
        g.fill();
        const line = (off: number) => {
            let pen = false;
            for (let x = x0; x <= x1; x += step) {
                if (t.gap(x)) { pen = false; continue; }
                const y = t.h(x) - off;
                if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
            }
        };
        g.lineWidth = 9; g.strokeColor = col(this.weather === 'snow' ? WHITE : this.bg.grass);
        line(4); g.stroke();
        g.lineWidth = 3; g.strokeColor = col(INK);
        line(0); g.stroke();
        if (this.weather === 'rain') {
            // puddles
            g.fillColor = col('#BFD3E0CC');
            for (let x = Math.floor(x0 / 260) * 260; x < x1; x += 260) {
                const k = x / 260;
                if (hash(k, 31) < 0.5) continue;
                const px = x + hash(k, 32) * 120;
                if (Math.abs(t.slope(px)) > 0.12 || t.gap(px)) continue;
                g.ellipse(px, t.h(px) - 6, 16, 3); g.fill();
            }
        }
        // warning sign before every gap
        for (const [a] of t.holes) {
            const sx = a - 130;
            if (sx < x0 - 20 || sx > x1 + 20) continue;
            const sy = t.h(sx);
            g.lineWidth = 4; g.strokeColor = col(INK); g.moveTo(sx, sy); g.lineTo(sx, sy + 46); g.stroke();
            const ty = sy + 46;
            g.fillColor = col(YELLOW); g.moveTo(sx - 15, ty); g.lineTo(sx + 15, ty); g.lineTo(sx, ty + 26); g.close(); g.fill();
            g.lineWidth = 3; g.moveTo(sx - 15, ty); g.lineTo(sx + 15, ty); g.lineTo(sx, ty + 26); g.close(); g.stroke();
            g.lineWidth = 3.5; g.moveTo(sx, ty + 18); g.lineTo(sx, ty + 9); g.stroke();
            g.fillColor = col(INK); g.circle(sx, ty + 5, 2); g.fill();
        }
        // obstacles
        for (const o of t.obs) {
            if (o.x < x0 - 30) continue;
            if (o.x > x1 + 30) break;
            this.drawObstacle(g, o.x, t.h(o.x));
        }
    }
    /** Low obstacle by background: rocks / hay bale / tea basket / log (about 26 x 16, sitting on the ground). */
    private drawObstacle(g: Graphics, x: number, y: number): void {
        const ink = col(INK);
        g.lineWidth = 2.5; g.strokeColor = ink;
        if (this.bgId === 'deo') {
            g.fillColor = col('#8C969B'); g.circle(x - 5, y + 8, 10); g.fill(); g.circle(x - 5, y + 8, 10); g.stroke();
            g.fillColor = col('#A7B0B4'); g.circle(x + 7, y + 6, 8); g.fill(); g.circle(x + 7, y + 6, 8); g.stroke();
        } else if (this.bgId === 'lua') {
            g.fillColor = col('#E3C25A'); g.roundRect(x - 14, y, 28, 18, 5); g.fill(); g.roundRect(x - 14, y, 28, 18, 5); g.stroke();
            g.strokeColor = col('#B8932E'); g.lineWidth = 2;
            g.moveTo(x - 5, y + 2); g.lineTo(x - 5, y + 16); g.moveTo(x + 5, y + 2); g.lineTo(x + 5, y + 16); g.stroke();
        } else if (this.bgId === 'che') {
            const path = () => { g.moveTo(x - 14, y + 18); g.lineTo(x + 14, y + 18); g.lineTo(x + 10, y); g.lineTo(x - 10, y); g.close(); };
            g.fillColor = col('#A0703C'); path(); g.fill(); path(); g.stroke();
            g.strokeColor = col('#6E4A24'); g.lineWidth = 1.6;
            g.moveTo(x - 12, y + 12); g.lineTo(x + 12, y + 12); g.moveTo(x - 11, y + 6); g.lineTo(x + 11, y + 6); g.stroke();
            g.fillColor = col('#5FA04A'); g.circle(x - 4, y + 20, 4); g.circle(x + 4, y + 21, 4); g.fill();
        } else {
            g.fillColor = col('#8A5A35'); g.roundRect(x - 16, y, 30, 15, 7); g.fill(); g.roundRect(x - 16, y, 30, 15, 7); g.stroke();
            g.fillColor = col('#D8A46A'); g.ellipse(x + 12, y + 7.5, 5, 7); g.fill(); g.ellipse(x + 12, y + 7.5, 5, 7); g.stroke();
        }
    }

    /** Aim fan + ray (+ green landing wedge and trajectory dots in the air). */
    private drawFan(): void {
        const g = this.fanG;
        g.clear();
        if (this.phase !== 'play') return;
        const c = this.center();
        const cs = Math.cos(this.th), sn = Math.sin(this.th);
        const ox = c.x + 8 * cs - 22 * sn, oy = c.y + 8 * sn + 22 * cs;
        // trajectory dots
        if (this.traj.length) {
            g.fillColor = col('#FFFFFFCC');
            for (let i = 0; i < this.traj.length; i += 2) g.circle(this.traj[i], this.traj[i + 1], 2.4);
            g.fill();
        }
        const R = T.fanR;
        const wedge = (a0: number, a1: number, fill: string) => {
            g.fillColor = col(fill);
            g.moveTo(ox, oy);
            const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (4 * DEG)));
            for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; g.lineTo(ox + Math.cos(a) * R, oy + Math.sin(a) * R); }
            g.close(); g.fill();
        };
        const ref = this.refA, mx = T.rayMax * DEG;
        wedge(ref - mx, ref + mx, '#FFFFFF47');
        wedge(ref + mx - 15 * DEG, ref + mx, '#E5484D99');   // red from 45°: near the flip limits
        wedge(ref - mx, ref - mx + 15 * DEG, '#E5484D99');
        if (this.landPhi !== null) wedge(this.landPhi - 8 * DEG, this.landPhi + 8 * DEG, '#3FA34DC8');
        if (!this.ground && Math.abs(this.rayRel) > T.rayMax) {
            g.lineWidth = 3; g.strokeColor = col('#FFC23DB3'); g.circle(ox, oy, R); g.stroke();   // flip: the ray keeps turning
        }
        const a = this.aim();
        const ex = ox + Math.cos(a) * (R + 6), ey = oy + Math.sin(a) * (R + 6);
        g.lineWidth = 3; g.strokeColor = col(WHITE);
        g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke();
        g.fillColor = col(YELLOW); g.circle(ex, ey, 6); g.fill();
        g.lineWidth = 2.5; g.strokeColor = col(INK); g.circle(ex, ey, 6); g.stroke();
    }

    /** Exhaust smoke: puffs from the tail pipe, thicker when the engine works hard (pulling away, climbing, wheelie). */
    private stepSmoke(dt: number): void {
        const ex = this.spec.exhaust;
        if (ex && (this.phase === 'play' || this.phase === 'start' || this.phase === 'tutorial')) {
            let rate = 7;                                                     // idle
            if (this.phase === 'play') {
                const vT = this.targetSpeed();
                rate = this.ground ? 16 : 6;
                if (this.ground && this.v < vT * 0.92) rate += 14;           // pulling away / after a rough landing
                if (this.ground && this.refA > 8 * DEG) rate += 10;          // climbing
                if (this.ground && this.pivot === 'rear') rate += 12;        // wheelie
            }
            this.puffAcc += rate * dt;
            const c = this.center();
            const cs = Math.cos(this.th), sn = Math.sin(this.th);
            const px = c.x + ex[0] * cs - ex[1] * sn, py = c.y + ex[0] * sn + ex[1] * cs;
            while (this.puffAcc >= 1) {
                this.puffAcc -= 1;
                const back = 35 + Math.random() * 30;
                this.puffs.push({
                    x: px + rnd(-2, 2), y: py + rnd(-2, 2),
                    vx: -cs * back + rnd(-12, 12), vy: -sn * back + rnd(10, 30),
                    age: 0, life: rnd(0.7, 1.1),
                });
            }
        }
        for (const q of this.puffs) {
            q.age += dt;
            q.x += q.vx * dt; q.y += q.vy * dt;
            q.vx *= Math.pow(0.3, dt); q.vy += 18 * dt;
        }
        if (this.puffs.length && this.puffs[0].age >= this.puffs[0].life) this.puffs = this.puffs.filter((q) => q.age < q.life);
        if (this.puffs.length > 90) this.puffs.splice(0, this.puffs.length - 90);
    }
    private drawSmoke(): void {
        const g = this.smokeG;
        g.clear();
        const base = this.weather === 'snow' ? 'DDE2E6' : this.weather === 'rain' ? '8C949B' : 'A7ADB2';
        for (const q of this.puffs) {
            const k = q.age / q.life;
            const a = Math.round((1 - k) * 9) ;                               // 10 alpha steps (colour cache stays small)
            if (a <= 0) continue;
            g.fillColor = col('#' + base + (a * 14 + 16).toString(16).padStart(2, '0'));
            g.circle(q.x, q.y, 3 + k * 9);
            g.fill();
        }
    }

    private initWeather(): void {
        this.parts = [];
        const hd = this.H / this.U;
        const n = this.weather === 'rain' ? 70 : this.weather === 'snow' ? 60 : 0;
        for (let i = 0; i < n; i++) this.parts.push({ x: rnd(-200, 200), y: rnd(-hd / 2, hd / 2), s: rnd(0.6, 1.2), p: rnd(0, 6.28) });
    }
    private stepWeather(dt: number): void {
        const hd = this.H / this.U;
        const rain = this.weather === 'rain';
        for (const q of this.parts) {
            if (rain) { q.y -= 900 * q.s * dt; q.x -= 220 * q.s * dt; }
            else { q.y -= 55 * q.s * dt; q.p += dt * 1.5; q.x += Math.sin(q.p) * 20 * dt - 12 * dt; }
            if (q.y < -hd / 2 - 20) { q.y += hd + 40; q.x = rnd(-200, 260); }
            if (q.x < -210) q.x += 420;
        }
    }
    private drawWeather(): void {
        const g = this.weatherG;
        g.clear();
        if (!this.parts.length) return;
        if (this.weather === 'rain') {
            g.lineWidth = 1.6; g.strokeColor = col('#FFFFFFB3');
            for (const q of this.parts) { g.moveTo(q.x, q.y); g.lineTo(q.x - 6 * q.s, q.y - 16 * q.s); }
            g.stroke();
        } else {
            g.fillColor = col(WHITE);
            for (const q of this.parts) g.circle(q.x, q.y, 1.5 + q.s * 1.5);
            g.fill();
        }
    }

    private updateHud(force: boolean): void {
        const s = ` ${this.score} `;
        if (force || this.scoreLabel.string !== s) this.scoreLabel.string = s;
        const kmh = Math.round((this.ground ? this.v : this.vx) / T.unit * 3.6);
        const m = Math.floor(this.meters() + this.cfg.start);
        const info = this.ctx.t('info', { m: m.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'), k: this.phase === 'play' ? kmh : 0 });
        if (force || this.infoLabel.string !== info) this.infoLabel.string = info;
        const hint = this.phase === 'play' && !this.waitN && this.playT < T.hintTime && this.rounds <= T.hintRounds;
        const ho = hint ? 255 : 0;
        if (this.hintOp.opacity !== ho) this.hintOp.opacity = ho;
    }

    private popAtBike(s: string, c: string, card: boolean): void {
        const U = this.U, z = this.U * this.zoom;
        const b = this.center();
        const ax = -this.W / 2 + this.W * T.camX, ay = -this.H / 2 + this.H * T.camY;
        this.popText(s, ax + (b.x - this.camX) * z, ay + (b.y - this.camY) * z + 80 * U, card ? 24 : 20, c, card ? 'display' : 'bold', card);
    }
    private popText(s: string, x: number, y: number, size: number, c: string, kind: FontKind, card = false): void {
        const U = this.U;
        const n = makeNode('pop', this.screenFx);
        if (card) {
            const l = makeText(n, s, Math.round(size * U), WHITE, 0, kind);
            const bg = makeNode('card', n, 10, 10);
            bg.setSiblingIndex(0);
            const g = bg.addComponent(Graphics);
            const redraw = () => {
                g.clear();
                const tw = l.node.getComponent(UITransform)!.width + 16 * U, th = size * 1.5 * U;
                this.panel(g, 0, 0, tw, th, 10 * U, c, 3 * U, 3 * U);
            };
            l.node.on(Node.EventType.SIZE_CHANGED, redraw);
            redraw();
            n.angle = 4;
        } else outlined(makeText(n, s, Math.round(size * U), c, 0, kind), 3 * U, 2 * U);
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.9, { position: new Vec3(0, 34 * U, 0) }).start();
        tween(op).delay(0.6).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }
    private popBanner(s: string, c: string, size = 30): void {
        const U = this.U;
        const l = outlined(makeText(this.screenFx, s, Math.round(size * U), c, 0, 'display'), 4 * U, 5 * U);
        l.node.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 170 * U);
        l.node.setScale(0.4, 0.4, 1);
        tween(l.node).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        const op = l.node.addComponent(UIOpacity);
        tween(op).delay(1.1).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    // ---------------------------------------------------------------- screens

    private best(): number {
        return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
    }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (800 * this.U));
    }

    /** Start screen (canvas board "Màn bắt đầu"): LEO / NÚI, tagline, best chip, Play, How to play. The round's scene shows behind. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        const t1 = outlined(makeText(ov, this.ctx.t('title1'), Math.round((this.ctx.t('title2') !== '' ? 96 : 118) * U), YELLOW, 0, 'display'), 4 * U, 6 * U);
        const two = this.ctx.t('title2') !== '';
        t1.node.setPosition(0, y(two ? 110 : 165));
        if (two) outlined(makeText(ov, this.ctx.t('title2'), Math.round(96 * U), YELLOW, 0, 'display'), 4 * U, 6 * U).node.setPosition(0, y(200));
        const sub = makeText(ov, this.ctx.t('sub'), Math.round(16 * U), INK, 0, 'semi');
        sub.node.setPosition(0, y(270));
        // best chip
        const best = this.best();
        const cw = 170 * U, ch = 38 * U, cy = y(318);
        g.fillColor = col(INK); g.roundRect(-cw / 2 - 3 * U, cy - ch / 2 - 3 * U, cw + 6 * U, ch + 6 * U, 13 * U); g.fill();
        g.fillColor = col(PAPER); g.roundRect(-cw / 2, cy - ch / 2, cw, ch, 11 * U); g.fill();
        const bl = makeText(ov, this.ctx.t('best'), Math.round(15 * U), INK, 0, 'semi');
        const bv = makeText(ov, String(best), Math.round(22 * U), INK, 0, 'display');
        const layoutChip = () => {
            if (!bl.isValid || !bv.isValid) return;
            const a = bl.node.getComponent(UITransform)!.width, b = bv.node.getComponent(UITransform)!.width;
            const tot = a + b;
            bl.node.setPosition(-tot / 2 + a / 2, cy); bv.node.setPosition(tot / 2 - b / 2, cy + 1 * U);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layoutChip); bv.node.on(Node.EventType.SIZE_CHANGED, layoutChip);
        layoutChip();
        // the 5 bikes (user 2026-12-05): ring = this round's, locked = faded + lock + "Watch ad"
        this.buildBikeRow(ov, y(398));
        const bw = W - 80 * U;
        this.button(ov, this.ctx.t('play'), bw, 58 * U, GREEN, WHITE, () => this.onPlay(), 22, 'play', 'display').setPosition(0, -H / 2 + this.ctx.safeInsets.bottom + 157 * U);
        this.button(ov, this.ctx.t('howTo'), bw, 58 * U, PAPER, INK, () => this.showTutorial(), 20, 'help', 'bold').setPosition(0, -H / 2 + this.ctx.safeInsets.bottom + 85 * U);
        this.overlay = ov;
    }
    private isBikeOpen(b: BikeId): boolean {
        return FREE_BIKES.indexOf(b) >= 0 || this.ctx.storage.get<string[]>(KEY_BIKES, []).indexOf(b) >= 0;
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedBike(): BikeId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as BikeId;
        return BIKE_IDS.indexOf(k) >= 0 && this.isBikeOpen(k) ? k : 'cao';
    }
    /** Puts another bike on the start line (start screen only). */
    private setBike(b: BikeId): void {
        this.bikeId = b; this.spec = BIKES[b];
        this.bikeBodyG.clear(); drawBikeBody(this.bikeBodyG, b);
        this.wheelRG.clear(); drawWheel(this.wheelRG, this.spec);
        this.wheelFG.clear(); drawWheel(this.wheelFG, this.spec);
        this.wheelR.setPosition(-this.spec.hw, 0); this.wheelF.setPosition(this.spec.hw, 0);
        this.xr = this.x0 - this.spec.hw;
        this.render();
    }
    /** Open bike tapped: ridden this round and the next ones. */
    private pickBike(b: BikeId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SEL, b);
        if (b === this.bikeId) return;
        this.setBike(b);
        this.showStart();
    }

    private buildBikeRow(parent: Node, y: number): void {
        const U = this.U;
        const r = 22 * U, gap = 58 * U;
        BIKE_IDS.forEach((b, i) => {
            const locked = !this.isBikeOpen(b);
            const spec = BIKES[b];
            const n = makeNode('bikePick', parent, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 2) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(locked ? '#E2DCCB' : PAPER); g.strokeColor = col(INK); g.lineWidth = 2.5 * U;
            g.circle(0, 0, r); g.fill(); g.stroke();
            if (b === this.bikeId) { g.strokeColor = col(GREEN); g.lineWidth = 3.5 * U; g.circle(0, 0, r + 4 * U); g.stroke(); }
            const k = 0.42 * U;
            const bk = makeNode('bike', n);
            bk.setPosition(0, -22 * k); bk.setScale(k, k, 1);
            const wr = makeNode('w1', bk); wr.setPosition(-spec.hw, 0); drawWheel(wr.addComponent(Graphics), spec);
            const wf = makeNode('w2', bk); wf.setPosition(spec.hw, 0); drawWheel(wf.addComponent(Graphics), spec);
            drawBikeBody(makeNode('b', bk).addComponent(Graphics), b);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockWithAd(b); else this.pickBike(b); });
            if (!locked) return;
            bk.addComponent(UIOpacity).opacity = 105;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(16 * U, 16 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = col(INK); lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = col(PAPER); lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = col(PAPER);
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            makeText(n, this.ctx.t('watchAd'), Math.round(11 * U), INK, 0, 'semi').node.setPosition(0, -r - 11 * U);
        });
    }

    /** Locked bike tapped: rewarded ad through Core; watched to the end = open it for good and ride it this round. */
    private unlockWithAd(b: BikeId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_BIKES, []);
            if (list.indexOf(b) < 0) { list.push(b); this.ctx.storage.set(KEY_BIKES, list); }
            this.ctx.storage.set(KEY_SEL, b);
            if (this.phase !== 'start') return;
            this.setBike(b);
            this.play('perfect');
            this.showStart();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showTutorial(); return; }
        this.beginPlaying();
    }

    /** How to play: fan illustration + rules, tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#1E2622A6'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(34 * U), PAPER, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(96));
        // illustration: slope, bike in the air, fan with the ray in the green wedge
        const il = makeNode('illus', ov);
        il.setPosition(0, y(300));
        il.setScale(1.5 * U, 1.5 * U, 1);
        const ig = il.addComponent(Graphics);
        ig.fillColor = col(this.bg.dirt);
        ig.moveTo(-130, -10); ig.lineTo(-60, -14); ig.lineTo(-60, -110); ig.lineTo(-130, -110); ig.close(); ig.fill();
        ig.moveTo(10, -60); ig.lineTo(130, -130); ig.lineTo(130, -150); ig.lineTo(10, -150); ig.close(); ig.fill();
        ig.lineWidth = 3; ig.strokeColor = col(INK);
        ig.moveTo(-130, -10); ig.lineTo(-60, -14); ig.stroke();
        ig.moveTo(10, -60); ig.lineTo(130, -130); ig.stroke();
        const fan = (a0: number, a1: number, fill: string) => {
            ig.fillColor = col(fill); ig.moveTo(0, 22);
            for (let i = 0; i <= 12; i++) { const a = (a0 + (a1 - a0) * i / 12) * DEG; ig.lineTo(Math.cos(a) * 90, 22 + Math.sin(a) * 90); }
            ig.close(); ig.fill();
        };
        fan(-60, 60, '#FFFFFF59'); fan(50, 60, '#E5484DAA'); fan(-60, -50, '#E5484DAA'); fan(-38, -22, '#3FA34DDD');
        const ra = -30 * DEG;
        ig.lineWidth = 3; ig.strokeColor = col(WHITE); ig.moveTo(0, 22); ig.lineTo(Math.cos(ra) * 96, 22 + Math.sin(ra) * 96); ig.stroke();
        ig.fillColor = col(YELLOW); ig.circle(Math.cos(ra) * 96, 22 + Math.sin(ra) * 96, 6); ig.fill();
        const bk = makeNode('tutBike', il);
        bk.angle = -26;
        const wr = makeNode('w1', bk); wr.setPosition(-this.spec.hw, 0); drawWheel(wr.addComponent(Graphics), this.spec);
        const wf = makeNode('w2', bk); wf.setPosition(this.spec.hw, 0); drawWheel(wf.addComponent(Graphics), this.spec);
        drawBikeBody(makeNode('b', bk).addComponent(Graphics), this.bikeId);
        // rule card
        const cw = W - 40 * U, chh = 276 * U, cy = y(590);
        this.panel(g, 0, cy, cw, chh, 16 * U, PAPER, 3.5 * U, 5 * U);
        const rows: [string, string, FontKind, number][] = [
            ['tut1', INK, 'bold', 16], ['tut2', INK, 'body', 15], ['tut3', GREEN, 'bold', 15], ['tut4', RED, 'bold', 15],
            ['tut6', '#B07A10', 'bold', 15], ['tut5', MUTED, 'body', 15],
        ];
        rows.forEach(([key, c, kind, size], i) => {
            const l = makeText(ov, this.ctx.t(key), Math.round(size * U), c, cw - 36 * U, kind);
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(0, cy + chh / 2 - 30 * U - i * 43 * U);
        });
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(15 * U), PAPER, 0, 'bold'), 2 * U, 0).node.setPosition(0, y(780));
        ov.on(Node.EventType.TOUCH_END, () => {
            this.play('button');
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout): card, score, distance, "Kỷ lục mới!", best, unlock progress, rank, Play again / Back to map. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#1E26228C'); g.rect(-W / 2, -H / 2, W, H); g.fill();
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
        makeText(ov, `${o.score} ${this.ctx.t('pts')}`, Math.round(52 * U), INK, 0, 'display').node.setPosition(0, y);
        const dist = Math.floor(this.meters() + this.cfg.start).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        makeText(ov, this.ctx.t('distLine', { n: dist }), Math.round(16 * U), MUTED, 0, 'bold').node.setPosition(0, y - 44 * U);
        y -= 84 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 30 * U;
            this.panel(g, 0, y, bw, bh, bh / 2, YELLOW, 3 * U, 3 * U);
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
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, GREEN, WHITE, () => this.ctx.requestTrialAgain(), 16, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, GREEN, WHITE, () => this.ctx.requestRestart(), 22, 'retry', 'display');
        first.setPosition(0, y - 30 * U);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 54 * U, WHITE, INK, () => this.ctx.requestExit(), 18, 'map', 'bold').setPosition(0, y - 30 * U - 80 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 54 * U, WHITE, INK, () => this.changePick(), 15, 'swap', 'bold').setPosition(-(hw / 2 + 5 * U), y - 30 * U - 80 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 54 * U, WHITE, INK, () => this.ctx.requestExit(), 15, 'map', 'bold').setPosition(hw / 2 + 5 * U, y - 30 * U - 80 * U);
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
    private button(parent: Node, s: string, w: number, h: number, fill: string, text: string, onTap: () => void, size: number, icon: BtnIcon, kind: FontKind): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, w, h, 16 * U, fill, 3 * U, 5 * U);
        const lbl = makeText(n, s, Math.round(size * U), text, 0, kind);
        addBtnIcon(lbl, icon, Math.round(size * (kind === 'display' ? 0.85 : 1.05) * U), col(text));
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

registerGame(NS, (ctx) => new LeoNui(ctx));
