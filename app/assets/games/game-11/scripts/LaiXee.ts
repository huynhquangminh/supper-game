import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    EventTouch, tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, Layout, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-11 – Lái Xee (see GAME-DESIGN.md next to this folder).
 *
 * Top-down driving on an endless, procedurally built country road that scrolls upwards. Hold the LEFT half of the
 * screen to steer left, the RIGHT half to steer right, no touch = straight. The vehicle is articulated: the front unit
 * turns first and the trailer is dragged behind it (trailer follows the hitch). Speed starts at 40 km/h and grows
 * +5 km/h every 15 s ("TĂNG TỐC!") up to 120 km/h. Score = 1 point per 100 m (distance "fast-forwarded" x10). Leaving the road
 * ends the round (developer mode: the vehicle is put back on the road instead).
 *
 * Every round draws at random: one of 4 công nông looks (goc / dua / bat / rom), one of 6 roads (red dirt, highway,
 * village road with square corners, rice fields, desert, snow) and day or night (35 %). Score: 1 point per 100 m.
 *
 * FONTS = the approved design canvas (CLAUDE.md rule 5): own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese.
 *   display = Dela Gothic One 400: "Lái Xee" (58), HUD km (32), "TĂNG TỐC!" (46), "Cách chơi" (30),
 *             "Ra khỏi đường!" (40), result km (60), Play (30) / Play again (22)
 *   bold    = Mali Bold 700: secondary buttons (18–20), HUD units (15–16), compliment bubble (18), "+5 km/h" (16),
 *             best (18), "Ván này bốc được" (15), chip values (14)
 *   semi    = Mali SemiBold 600: explanations / small lines (14–15), chip labels (11), tagline (15)
 * Colours: red dirt #C4553A (main), ruts #A84630, grass #7DB356, coffee bushes #3E7A35, yellow #FFC93C,
 *          cream #FFF6E3, ink #1E1E1E, engine red #E8453C, trailer blue #2F7DD1.
 *
 * Dev (browser Preview): ?lxSpeed=80 (fixed km/h), ?lxK=1 (road curviness 0..1 from the start), ?lxGod=1 (cannot lose).
 * Keyboard: ← / A = left, → / D = right (hold).
 * Sizes are design px of a 390-wide screen multiplied by U = width / 390. Origin = screen centre, y up.
 * Headings: 0 = up the screen, positive = clockwise (to the right). dir(h) = (sin h, cos h), right(h) = (cos h, -sin h).
 */
const NS = 'game-11';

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
    roadW: 101,           // road width (design px); +10% (user 2026-11-26, was 92)
    sample: 8,            // distance between two centre-line points
    carScale: 0.35,       // vehicle drawing scale (drawing is 160 x 300 units)
    carScreenY: 250,      // front axle height above the safe bottom edge
    rMin: 70,             // tightest turning radius of the vehicle at full lock (any speed)
    steerResp: 7,         // how fast the turn rate follows the finger (1/s): steering inertia
    startKmh: 36, stepKmh: 5, stepEvery: 15, maxKmh: 120,   // start -10% (user 2026-11-26, was 40)
    pxPerKmh: 4.5,        // screen speed: 40 km/h = 180 px/s
    kmFactor: 10,         // distance is "fast-forwarded" x10 so the numbers look good (1 minute ≈ 8 km)
    kFull: 24000,         // road length (design px) after which the road is at its curviest
    crashTime: 1.1,
    praiseEvery: [15, 30] as [number, number], praiseShow: 1.5,
    puffEvery: 0.12,
};

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#1E1E1E', DIRT = '#C4553A', RUT = '#A84630', GRASS = '#7DB356', BUSH = '#3E7A35', YEL = '#FFC93C', CREAM = '#FFF6E3';
const MUTED = '#6B6257', BODY = '#4A4238';
const ENG = '#E8453C', ENG_D = '#A73129', TRAILER = '#2F7DD1';

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Giữ nửa trái, nửa phải để lái',
        tagline: 'Lái xe trên những con đường quen', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục: {n} điểm',
        picked: 'Ván này bốc được', chipCar: 'Xe', chipRoad: 'Đường', chipSky: 'Trời', carGoc: 'Công nông', carDua: 'Chở dừa', carBat: 'Mui bạt', carRom: 'Chở rơm',
        roadDat: 'Đất đỏ', roadQl: 'Quốc lộ', roadLang: 'Đường làng', roadLua: 'Ruộng lúa', roadCat: 'Sa mạc', roadTuyet: 'Tuyết', skyDay: 'Sáng', skyNight: 'Tối',
        left: 'Trái', right: 'Phải', km: 'km', kmh: 'km/h', pts: 'điểm',
        tutLeft: 'Chạm giữ nửa trái:\nrẽ trái', tutRight: 'Chạm giữ nửa phải:\nrẽ phải', tutCardTitle: 'Không chạm: xe đi thẳng',
        tutLine1: '1 điểm cho mỗi 100 m đường', tutLine2: 'Xe nhanh dần, đường cong dần', tutLine3: 'Thùng xe kéo theo sau: cua rộng tay',
        tutLine4: 'Bánh xe ra khỏi đường: hết ván', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        boost: 'TĂNG TỐC!', boostPlus: '+{n} km/h', offRoad: 'Ra khỏi đường!', devBack: 'Chế độ dev: về đường',
        over: 'HẾT VÁN', trialOver: 'HẾT VÁN CHƠI THỬ', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn', rank: 'Hạng tạm thời (3 ngày)',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!',
        praise0: 'Trời đẹp quá!', praise1: 'Lái giỏi quá!', praise2: 'Chạy tốt lắm!', praise3: 'Vững tay lái!',
        praise4: 'Cua đẹp đó!', praise5: 'Êm ru!', praise6: 'Bon bon!',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Hold the left or right half to steer',
        tagline: 'Drive the roads you know', play: 'Play', howTo: 'How to play', best: 'Best: {n} pts',
        picked: 'This round', chipCar: 'Vehicle', chipRoad: 'Road', chipSky: 'Sky', carGoc: 'Classic', carDua: 'Coconuts', carBat: 'Tarp', carRom: 'Straw',
        roadDat: 'Red dirt', roadQl: 'Highway', roadLang: 'Village road', roadLua: 'Rice fields', roadCat: 'Desert', roadTuyet: 'Snow', skyDay: 'Day', skyNight: 'Night',
        left: 'Left', right: 'Right', km: 'km', kmh: 'km/h', pts: 'pts',
        tutLeft: 'Hold the left half:\nturn left', tutRight: 'Hold the right half:\nturn right', tutCardTitle: 'No touch: drive straight',
        tutLine1: '1 point every 100 m of road', tutLine2: 'Faster and faster, curvier and curvier', tutLine3: 'The trailer follows: take wide turns',
        tutLine4: 'A wheel off the road: game over', tapToStart: 'TAP TO START',
        boost: 'SPEED UP!', boostPlus: '+{n} km/h', offRoad: 'Off the road!', devBack: 'Dev mode: back on the road',
        over: 'GAME OVER', trialOver: 'TRIAL OVER', newBest: 'New best!', bestLine: 'Your best', rank: 'Temporary rank (3 days)',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!',
        praise0: 'Lovely day!', praise1: 'Great driving!', praise2: 'Nice run!', praise3: 'Steady hands!',
        praise4: 'Sweet turn!', praise5: 'Smooth!', praise6: 'Zooming!',
    },
};
const PRAISE_COUNT = 7;
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['engine', 'boost', 'praise', 'crash', 'button'] as const;
type SoundName = typeof SOUNDS[number];
const ENGINE_VOL = 0.4;

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'bold' | 'semi';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, bold: null, semi: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/DelaGothicOne-Regular', bold: 'fonts/Mali-Bold', semi: 'fonts/Mali-SemiBold',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }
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
/** Fixed-width single line aligned left / right inside its box. */
function boxText(parent: Node, s: string, size: number, c: string, width: number, align: 'left' | 'right', kind: FontKind): Label {
    const l = makeText(parent, s, size, c, 0, kind);
    l.overflow = Label.Overflow.CLAMP;
    l.enableWrapText = false;
    l.node.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    l.horizontalAlign = align === 'left' ? HorizontalTextAlignment.LEFT : HorizontalTextAlignment.RIGHT;
    return l;
}
function outlined(l: Label, ow: number, sh: number): Label {
    if (ow > 0) { l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow; }
    if (sh > 0) { l.enableShadow = true; l.shadowColor = col(INK); l.shadowOffset = new Vec2(0, -sh); l.shadowBlur = 0; }
    return l;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const DEG = Math.PI / 180;
/** Smallest signed difference a - b of two angles (radians). */
function angDiff(a: number, b: number): number {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}

function devStr(key: string, allowed: string[]): string | null {
    try {
        if (typeof location === 'undefined') return null;
        const v = new URLSearchParams(location.search).get(key) ?? '';
        return allowed.indexOf(v) >= 0 ? v : null;
    } catch { return null; }
}
const pick = <X>(a: X[]): X => a[Math.floor(Math.random() * a.length)];
/** Share of rounds played at night [Đề xuất]. */
const NIGHT_CHANCE = 0.35;

function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}

// ---------------------------------------------------------------- vehicle drawing (same drawings as the canvas, 160 x 300 units, y down)

class Pen {
    constructor(private readonly g: Graphics, private readonly k: number, private readonly py = 150) {
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    }
    private X(x: number): number { return (x - 80) * this.k; }
    private Y(y: number): number { return (this.py - y) * this.k; }
    /** fill '' = outline only. */
    rect(x: number, y: number, w: number, h: number, r: number, fill: string, stroke = true, lw = 3): void {
        const g = this.g, k = this.k;
        if (fill) { g.fillColor = col(fill); g.roundRect(this.X(x), this.Y(y + h), w * k, h * k, r * k); g.fill(); }
        if (stroke) { g.lineWidth = lw * k; g.strokeColor = col(INK); g.roundRect(this.X(x), this.Y(y + h), w * k, h * k, r * k); g.stroke(); }
    }
    circ(x: number, y: number, r: number, fill: string, stroke = true, lw = 3): void {
        const g = this.g;
        g.fillColor = col(fill);
        g.circle(this.X(x), this.Y(y), r * this.k); g.fill();
        if (stroke) { g.lineWidth = lw * this.k; g.strokeColor = col(INK); g.circle(this.X(x), this.Y(y), r * this.k); g.stroke(); }
    }
    ring(x: number, y: number, r: number, c: string, lw: number): void {
        this.g.lineWidth = lw * this.k; this.g.strokeColor = col(c);
        this.g.circle(this.X(x), this.Y(y), r * this.k); this.g.stroke();
    }
    line(pts: number[], w: number, c: string): void {
        const g = this.g;
        g.lineWidth = w * this.k; g.strokeColor = col(c);
        for (let i = 0; i < pts.length; i += 2) {
            if (i === 0) g.moveTo(this.X(pts[0]), this.Y(pts[1])); else g.lineTo(this.X(pts[i]), this.Y(pts[i + 1]));
        }
        g.stroke();
    }
    poly(pts: number[], fill: string): void {
        const g = this.g;
        g.fillColor = col(fill);
        for (let i = 0; i < pts.length; i += 2) {
            if (i === 0) g.moveTo(this.X(pts[0]), this.Y(pts[1])); else g.lineTo(this.X(pts[i]), this.Y(pts[i + 1]));
        }
        g.close(); g.fill();
    }
}

type CarId = 'goc' | 'dua' | 'bat' | 'rom';
/**
 * One vehicle: drawings + geometry. The drawing is split at the joint (pivotY): the REAR part (trailer)
 * and the FRONT part (engine unit) turn separately; `rigid` keeps both at the same angle.
 * Wheel offsets are lateral distances of the wheel centres from the axle centre (drawing units) – used by the lose rule.
 */
interface VSpec {
    id: CarId; nameKey: string;
    pivotY: number; frontAxleY: number; rearAxleY: number;
    frontWheels: number[]; rearWheels: number[];
    rigid: boolean;
    grip: number;              // how fast the direction of travel follows the nose (1/s); lower = slides more
    exhaust: [number, number]; // smoke point on the front part
    beams: number[][];         // headlight beam polygons (night)
    rear(p: Pen): void; front(p: Pen): void; top?(p: Pen): void;
}
const SKIN = '#F5C28B';
function shade(hex: string, f: number): string {
    const n = parseInt(hex.slice(1), 16);
    const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
    return '#' + c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255);
}

/**
 * Công nông in 4 looks (user 2026-11-26: ba gác / xe lôi dropped, "2–3 improved công nông" drawn at random instead).
 * Same shape, joint and handling; different colours, load and extras (canvas board D "Các mẫu công nông").
 *   goc = classic (red engine, blue trailer, rice + melons) · dua = coconuts + red/white sun umbrella
 *   bat = tarp roped over the load + 2 extra headlights · rom = straw pile + red flag
 */
const LOOK: Record<CarId, { eng: string; trailer: string; nameKey: string }> = {
    goc: { eng: '#E8453C', trailer: '#2F7DD1', nameKey: 'carGoc' },
    dua: { eng: '#3FAE5A', trailer: '#FFC93C', nameKey: 'carDua' },
    bat: { eng: '#F28C28', trailer: '#22A6A0', nameKey: 'carBat' },
    rom: { eng: '#2F7DD1', trailer: '#E8453C', nameKey: 'carRom' },
};
function congNong(id: CarId): VSpec {
    const look = LOOK[id], eng = look.eng, engD = shade(eng, 0.72);
    const beam = [72, 16, 44, -66, 116, -66, 88, 16];
    return {
        id, nameKey: look.nameKey, pivotY: 150, frontAxleY: 65, rearAxleY: 237,
        frontWheels: [-56, 56], rearWheels: [-55, 55], rigid: false, grip: 9, exhaust: [103, 34],
        beams: id === 'bat' ? [beam, [50, 18, 26, -50, 70, -60, 64, 18], [96, 18, 90, -60, 134, -50, 110, 18]] : [beam],
        rear(p) {
            p.rect(34, 156, 110, 140, 8, '#0000002E', false);
            p.rect(18, 214, 14, 46, 4, '#2E2E2E'); p.rect(128, 214, 14, 46, 4, '#2E2E2E');
            p.rect(28, 148, 104, 140, 9, look.trailer);
            p.rect(37, 157, 86, 122, 5, '#D9A066');
            for (const x of [58, 80, 102]) p.line([x, 160, x, 276], 2.5, '#A86E37');
            if (id === 'goc') {
                p.rect(42, 190, 36, 46, 13, '#EADBB8'); p.line([52, 194, 68, 194], 2.5, INK);
                p.rect(42, 232, 36, 44, 13, '#E2CFA4'); p.line([52, 236, 68, 236], 2.5, INK);
                for (const [cx, cy] of [[102, 208], [104, 252]]) {
                    p.circ(cx, cy, 15, '#3FAE5A');
                    p.line([cx - 10, cy - 10, cx - 5, cy, cx - 10, cy + 10], 2.5, '#1F7A3A');
                    p.line([cx, cy - 14, cx, cy + 14], 2.5, '#1F7A3A');
                    p.line([cx + 10, cy - 10, cx + 5, cy, cx + 10, cy + 10], 2.5, '#1F7A3A');
                }
            } else if (id === 'dua') {
                const nut = (x: number, y: number, c: string, hi: string) => { p.circ(x, y, 11, c); p.circ(x - 2, y - 2, 4, hi, false); };
                [200, 222, 244, 266].forEach((y, row) => (row % 2 ? [60, 82, 104] : [50, 72, 94, 114]).forEach((x) => nut(x, y, '#4F9A3A', '#8BC34A')));
                for (const [x, y] of [[62, 212], [92, 232], [74, 256]]) nut(x, y, '#5DAE45', '#9CD45C');
            } else if (id === 'bat') {
                p.rect(30, 184, 100, 100, 10, '#2F7DD1');
                for (const y of [206, 228, 250, 270]) p.line([34, y, 126, y], 3, '#1F5FA8');
                p.line([34, 188, 126, 280], 3, '#F3D27A'); p.line([126, 188, 34, 280], 3, '#F3D27A');
                for (const [x, y] of [[34, 188], [126, 188], [34, 280], [126, 280]]) p.circ(x, y, 3.5, '#F3D27A', true, 2);
            } else {
                p.poly([40, 206, 46, 190, 58, 188, 68, 182, 80, 186, 94, 180, 106, 188, 120, 192, 122, 206, 126, 232, 120, 256,
                    122, 274, 104, 280, 80, 286, 56, 280, 38, 274, 40, 256, 34, 232], '#F3D27A');
                p.line([40, 206, 46, 190, 58, 188, 68, 182, 80, 186, 94, 180, 106, 188, 120, 192, 122, 206, 126, 232, 120, 256,
                    122, 274, 104, 280, 80, 286, 56, 280, 38, 274, 40, 256, 34, 232, 40, 206], 3, INK);
                for (const l of [[52, 204, 62, 214], [74, 196, 80, 208], [98, 200, 92, 212], [60, 236, 70, 244], [94, 232, 102, 242],
                    [70, 260, 78, 268], [106, 258, 98, 268], [48, 226, 54, 220]]) p.line(l, 2.5, '#C9A24A');
                p.poly([112, 196, 136, 204, 112, 212], '#E8453C'); p.line([112, 196, 136, 204, 112, 212, 112, 196], 3, INK);
                p.circ(112, 204, 3.5, '#8B5A2B', true, 2);
            }
        },
        front(p) {
            p.rect(20, 46, 134, 56, 8, '#0000002E', false);
            p.rect(74, 98, 12, 56, 3, '#3A3A3A');
            p.rect(34, 60, 92, 10, 3, '#3A3A3A');
            for (const x of [12, 124]) {
                p.rect(x, 36, 24, 58, 6, '#2E2E2E');   // tread lines: drawWheels() (rolling, user 2026-12-02)
            }
            p.line([62, 100, 50, 144], 9, INK); p.line([62, 100, 50, 144], 4, '#7A7A7A');
            p.line([98, 100, 110, 144], 9, INK); p.line([98, 100, 110, 144], 4, '#7A7A7A');
            p.rect(46, 28, 68, 74, 11, eng);
            p.rect(113, 46, 8, 32, 3, '#C9D2DC');
            p.rect(56, 42, 48, 40, 8, engD);
            p.line([62, 50, 76, 50], 3, '#FFFFFF99');
            p.circ(80, 62, 8, '#B8C1CC');
            p.rect(60, 20, 40, 10, 3, engD);
            p.rect(69, 11, 22, 10, 4, '#FFE066');
            if (id === 'bat') { p.rect(50, 14, 14, 9, 3, '#FFE066'); p.rect(96, 14, 14, 9, 3, '#FFE066'); }
            p.circ(103, 34, 6, '#3A3A3A'); p.circ(103, 34, 2.5, INK, false);
            p.line([70, 166, 50, 146], 9, INK); p.line([70, 166, 50, 146], 4, '#8BD35A');
            p.line([90, 166, 110, 146], 9, INK); p.line([90, 166, 110, 146], 4, '#8BD35A');
            p.circ(50, 145, 4.5, SKIN, true, 2.5); p.circ(110, 145, 4.5, SKIN, true, 2.5);
        },
        top(p) {   // driver's nón lá (sits on the trailer); "dua" look: under a red / white sun umbrella
            if (id === 'dua') {
                p.circ(80, 168, 34, '#FFFFFF');
                const r = 34, pt = (a: number) => [80 + Math.cos(a * DEG) * r, 168 + Math.sin(a * DEG) * r];
                for (const a0 of [0, 90, 180, 270]) {
                    const pts = [80, 168];
                    for (let a = a0; a <= a0 + 45; a += 9) pts.push(...pt(a));
                    p.poly(pts, '#E8453C');
                }
                p.ring(80, 168, 34, INK, 3);
                p.circ(80, 168, 3.5, INK, false);
                return;
            }
            p.circ(80, 168, 21, '#F3D27A');
            p.ring(80, 168, 12, '#C9A24A', 2);
            p.line([80, 149, 80, 156], 2, '#C9A24A'); p.line([80, 180, 80, 187], 2, '#C9A24A');
            p.line([61, 168, 68, 168], 2, '#C9A24A'); p.line([92, 168, 99, 168], 2, '#C9A24A');
            p.line([67, 155, 72, 160], 2, '#C9A24A'); p.line([88, 176, 93, 181], 2, '#C9A24A');
            p.line([93, 155, 88, 160], 2, '#C9A24A'); p.line([72, 176, 67, 181], 2, '#C9A24A');
            p.circ(80, 168, 2.5, '#C9A24A', false);
        },
    };
}
const CAR_IDS: CarId[] = ['goc', 'dua', 'bat', 'rom'];
const VEHICLES: Record<CarId, VSpec> = { goc: congNong('goc'), dua: congNong('dua'), bat: congNong('bat'), rom: congNong('rom') };

interface CarNodes { trailer: Node; front: Node; hat: Node; wheelsT: Graphics; wheelsF: Graphics }
function makeCar(parent: Node): CarNodes {
    const trailer = makeNode('trailer', parent); trailer.addComponent(Graphics);
    const front = makeNode('front', parent); front.addComponent(Graphics);
    const hat = makeNode('hat', parent); hat.addComponent(Graphics);
    // rolling tread overlays (children: drawn above their part, turn with it)
    const wheelsT = makeNode('wheelsT', trailer).addComponent(Graphics);
    const wheelsF = makeNode('wheelsF', front).addComponent(Graphics);
    return { trailer, front, hat, wheelsT, wheelsF };
}
/**
 * Rolling wheels (user 2026-12-02): tread lines scroll with the distance travelled (`phase` in drawing units).
 * Seen from above, the top of a rolling tyre moves forward relative to the body, so the lines run towards the nose.
 * Front tyres: lines across the whole tyre; rear tyres: only the part not hidden under the trailer box.
 */
function drawWheels(c: CarNodes, v: VSpec, k: number, phase: number): void {
    const gf = c.wheelsF, gt = c.wheelsT;
    gf.clear(); gt.clear();
    const pf = new Pen(gf, k, v.pivotY), pt = new Pen(gt, k, v.pivotY);
    const rows = (y0: number, span: number, step: number, draw: (y: number) => void) => {
        const off = ((phase % step) + step) % step;
        for (let y = off; y < span; y += step) draw(y0 + span - y);
    };
    for (const x of [12, 124]) rows(44, 45, 9, (y) => pf.line([x + 2, y, x + 22, y], 3, '#5A5A5A'));
    for (const [a, b] of [[20, 26], [134, 140]]) rows(218, 40, 8, (y) => pt.line([a, y, b, y], 2.5, '#5A5A5A'));
}
/** (Re)draws a vehicle into its three nodes; all three nodes sit on the joint. Night = headlight beams. */
function drawCar(c: CarNodes, v: VSpec, k: number, night: boolean): void {
    const gt = c.trailer.getComponent(Graphics)!, gf = c.front.getComponent(Graphics)!, gh = c.hat.getComponent(Graphics)!;
    gt.clear(); gf.clear(); gh.clear();
    const pf = new Pen(gf, k, v.pivotY);
    if (night) v.beams.forEach((b) => pf.poly(b, '#FFF3B08C'));
    v.rear(new Pen(gt, k, v.pivotY));
    v.front(pf);
    if (v.top) v.top(new Pen(gh, k, v.pivotY));
    drawWheels(c, v, k, 0);
}
function bigCar(parent: Node, v: VSpec, k: number, bend = 0): Node {
    const n = makeNode('car', parent);
    const c = makeCar(n);
    drawCar(c, v, k, false);
    if (v.rigid) n.angle = -bend; else c.front.angle = -bend;
    return n;
}

/** Drives LaiXee.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game11LaiXeeTicker')
export class Game11LaiXeeTicker extends Component {
    owner: LaiXee | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

// ---------------------------------------------------------------- road (procedural centre line)

interface RPt { x: number; y: number; h: number; d: number }   // h = heading (radians), d = distance along the road

/**
 * Endless road: straights + circular arcs, always moving up (heading within ±90°), kept inside the screen width.
 * Curviness k (0..1) grows with the generated length: long straights and gentle bends at first, then short straights,
 * sharp bends and finally hairpins (switchbacks) one above the other.
 */
class RoadGen {
    readonly pts: RPt[] = [];
    private x = 0; private y = 0; private h = 0;   // h in degrees
    private len = 0;
    constructor(private readonly U: number, private readonly halfW: number, private readonly kOverride: number) {}

    /** square = village road: only 90° corners (and 180° hairpins late), following the rice-field banks. */
    private square = false;
    reset(startY: number, firstStraight: number, square = false): void {
        this.pts.length = 0;
        this.square = square;
        this.x = 0; this.y = startY; this.h = 0; this.len = 0;
        this.pts.push({ x: 0, y: startY, h: 0, d: 0 });
        this.straight(firstStraight);
    }
    get topY(): number { return this.y; }
    private k(): number {
        if (!Number.isNaN(this.kOverride)) return this.kOverride;
        return clamp(this.len / (T.kFull * this.U), 0, 1);
    }
    private xMax(): number { return this.halfW - (T.roadW / 2 + 12) * this.U; }
    private add(x: number, y: number, hDeg: number): void {
        this.len += Math.hypot(x - this.x, y - this.y);
        this.pts.push({ x, y, h: hDeg * DEG, d: this.len });
        this.x = x; this.y = y; this.h = hDeg;
    }
    private straight(L: number, bound = this.xMax()): void {
        const sx = Math.sin(this.h * DEG), sy = Math.cos(this.h * DEG);
        if (Math.abs(sx) > 0.02) {
            const lim = sx > 0 ? (bound - this.x) / sx : (-bound - this.x) / sx;
            L = Math.min(L, Math.max(0, lim));
        }
        const n = Math.max(1, Math.ceil(L / (T.sample * this.U)));
        const x0 = this.x, y0 = this.y, h = this.h;
        for (let i = 1; i <= n; i++) this.add(x0 + sx * L * i / n, y0 + sy * L * i / n, h);
    }
    /** Points of an arc from the current point (not added yet). dir +1 = clockwise (right), -1 = left. */
    private arcPts(dir: number, r: number, h2: number): { x: number; y: number; h: number }[] {
        const h = this.h * DEG;
        const cx = this.x + dir * r * Math.cos(h), cy = this.y - dir * r * Math.sin(h);
        const delta = Math.abs(h2 - this.h);
        const n = Math.max(2, Math.ceil(r * delta * DEG / (T.sample * this.U)));
        const out: { x: number; y: number; h: number }[] = [];
        for (let i = 1; i <= n; i++) {
            const ht = this.h + dir * delta * i / n;
            const a = ht * DEG;
            out.push({ x: cx - dir * r * Math.cos(a), y: cy + dir * r * Math.sin(a), h: ht });
        }
        return out;
    }
    private fits(p: { x: number }[]): boolean {
        const m = this.xMax();
        return p.every((q) => Math.abs(q.x) <= m + 0.5);
    }
    /** Village road: a 90° corner to cross to another lane, or a corner back up (180° hairpin rows late in the round). */
    private pieceSquare(): void {
        const U = this.U, k = this.k(), r = 62 * U, xm = this.xMax();
        if (Math.abs(this.h) < 1) {
            let dir = this.x <= 0 ? 1 : -1;
            if (Math.abs(this.x + dir * 2 * r) > xm) dir = -dir;
            const lo = this.x + dir * 2 * r;
            const tgt = dir > 0 ? rnd(Math.min(xm, lo), xm) : rnd(-xm, Math.max(-xm, lo));
            for (const q of this.arcPts(dir, r, dir * 90)) this.add(q.x, q.y, q.h);
            this.straight(Math.max(0, Math.abs(tgt - this.x) - r), xm - r);
        } else {
            const back = this.h > 0 ? -1 : 1;
            const hairpinP = clamp((k - 0.45) * 1.6, 0, 0.8);
            if (Math.random() < hairpinP) {
                for (const q of this.arcPts(back, r, -this.h)) this.add(q.x, q.y, q.h);
                this.straight(400 * U, xm - r);
            } else {
                for (const q of this.arcPts(back, r, 0)) this.add(q.x, q.y, q.h);
                this.straight(lerp(300, 60, k) * rnd(0.8, 1.2) * U);
            }
        }
    }
    /** Adds one bend + the straight after it. */
    piece(): void {
        if (this.square) { this.pieceSquare(); return; }
        const U = this.U, k = this.k();
        const r = lerp(130, 85, k) * U;
        let dir: number;
        if (this.h > 15) dir = -1;
        else if (this.h < -15) dir = 1;
        else dir = this.x < -20 * U ? 1 : this.x > 20 * U ? -1 : (Math.random() < 0.5 ? 1 : -1);
        const hairpinP = clamp((k - 0.55) * 1.6, 0, 0.8);
        const hairpin = Math.abs(this.h) >= 75 && Math.random() < hairpinP;
        let h2: number;
        if (hairpin) h2 = -this.h;
        else {
            const m = clamp(lerp(22, 85, k) + rnd(-8, 8), 15, 90);
            h2 = dir * m;
            if (Math.abs(h2 - this.h) < 20) h2 = clamp(this.h + dir * 20, -90, 90);
        }
        let arc = this.arcPts(dir, r, h2);
        if (!this.fits(arc)) {
            // try the other way, then straight up towards the centre
            const alt = this.arcPts(-dir, r, -h2);
            if (!hairpin && this.fits(alt)) { arc = alt; h2 = -h2; dir = -dir; }
            else {
                dir = this.h > 0 ? -1 : this.h < 0 ? 1 : (this.x > 0 ? -1 : 1);
                h2 = 0;
                arc = this.arcPts(dir, r, h2);
            }
        }
        for (const q of arc) this.add(q.x, q.y, q.h);
        // straight after the bend: long rows when the road runs sideways late in the round (switchbacks)
        let L = lerp(320, 45, k) * rnd(0.8, 1.2) * U;
        if (Math.abs(h2) >= 70 && k > 0.5) L = 400 * U;
        // keep room for the next bend's outward bulge (r * (1 - cos h)): a hairpin needs a full radius
        this.straight(L, this.xMax() - r * (1 - Math.cos(h2 * DEG)) * 1.05);
    }
}

// ---------------------------------------------------------------- road styles (canvas board B)

type RoadId = 'dat' | 'ql' | 'lang' | 'lua' | 'cat' | 'tuyet';
/** One stroke along the centre line, bottom to top. w in design px. dash = [on, off]; ticks = cross lines every N px. */
interface Stroke { w: number; c: string; dash?: [number, number]; ticks?: number }
interface RoadStyle { id: RoadId; nameKey: string; bg: string; square: boolean; strokes: Stroke[] }
const R = T.roadW;
const ROADS: Record<RoadId, RoadStyle> = {
    dat: { id: 'dat', nameKey: 'roadDat', bg: GRASS, square: false, strokes: [
        { w: R + 8, c: INK }, { w: R, c: DIRT }, { w: R * 0.6, c: RUT }, { w: R * 0.45, c: DIRT }] },
    ql: { id: 'ql', nameKey: 'roadQl', bg: '#9BCB6A', square: false, strokes: [
        { w: R + 24, c: '#C9B994' }, { w: R + 8, c: INK }, { w: R, c: '#4A4E57' }, { w: R - 10, c: '#FFFFFF' },
        { w: R - 16, c: '#4A4E57' }, { w: 4, c: YEL, dash: [18, 14] }] },
    lang: { id: 'lang', nameKey: 'roadLang', bg: '#A6D96A', square: true, strokes: [
        { w: R + 8, c: INK }, { w: R, c: '#DAD4C6' }, { w: 2.5, c: '#B5AC99', ticks: 34 }] },
    lua: { id: 'lua', nameKey: 'roadLua', bg: '#8CCB4E', square: false, strokes: [
        { w: R + 8, c: INK }, { w: R, c: '#5E9E2E' }, { w: R - 18, c: '#D9B48A' }, { w: 3, c: '#C9A06E', dash: [4, 14] }] },
    cat: { id: 'cat', nameKey: 'roadCat', bg: '#F2D29B', square: false, strokes: [
        { w: R + 20, c: '#E8C27A' }, { w: R + 8, c: INK }, { w: R, c: '#6B5E55' }, { w: 3, c: '#FFFFFF', dash: [20, 16] }] },
    tuyet: { id: 'tuyet', nameKey: 'roadTuyet', bg: '#EAF2F8', square: false, strokes: [
        { w: R + 22, c: '#FFFFFF' }, { w: R + 8, c: INK }, { w: R, c: '#9AA7B8' }, { w: R * 0.62, c: '#7D8B9E' }, { w: R * 0.42, c: '#9AA7B8' }] },
};
const ROAD_IDS: RoadId[] = ['dat', 'ql', 'lang', 'lua', 'cat', 'tuyet'];
const STROKE_LAYERS = 6;

/** Horizontal dashed line (rice rows). */
function dashH(g: Graphics, x0: number, x1: number, y: number, on: number, off: number): void {
    for (let x = x0; x < x1; x += on + off) { g.moveTo(x, y); g.lineTo(Math.min(x + on, x1), y); }
}

// ---------------------------------------------------------------- the game

interface Chunk { from: number; to: number; maxY: number; nodes: Node[] }
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

export class LaiXee implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game11LaiXeeTicker;
    private readonly audio: AudioSource;
    private readonly engineAudio: AudioSource;
    private engineOn = false;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private lang: string;
    private readonly cfg = {
        speed: devNum('lxSpeed', NaN, 10, 300),
        k: devNum('lxK', NaN, 0, 1),
        god: devNum('lxGod', 0, 0, 1) > 0,
        car: devStr('lxCar', CAR_IDS) as CarId | null,
        road: devStr('lxRoad', ROAD_IDS) as RoadId | null,
        night: devNum('lxNight', NaN, 0, 1),
    };
    /** This round's random pick (user 2026-11-26: vehicle, road and day / night are drawn when entering a round). */
    private veh: VSpec = VEHICLES.goc;
    private style: RoadStyle = ROADS.dat;
    private night = false;
    private readonly road: RoadGen;
    private readonly k: number;          // vehicle drawing scale (screen px per drawing unit)

    // nodes
    private world!: Node;
    private layers!: { decor: Node; strokes: Node[]; tint: Node; lamps: Node; car: Node; fx: Node };
    private bgG!: Graphics;
    private tintOp!: UIOpacity;
    private car!: CarNodes;
    private carOp!: UIOpacity;
    private screenFx!: Node;
    private hud!: Node;
    /** HUD shown / hidden with opacity, never node.active (Graphics can come back empty, CLAUDE.md). */
    private hudOp!: UIOpacity;
    private kmLabel!: Label;
    private kmhLabel!: Label;
    private kmUnit!: Label;
    private overlay: Node | null = null;
    private bubble: Node | null = null;

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private chunks: Chunk[] = [];
    private chunked = 0;          // road points already turned into chunks
    private bushRow = 0;          // next bush row index
    private camY = 0;
    private fx = 0; private fy = 0;      // front axle (world)
    private th = 0;                      // nose heading (rad)
    private vAng = 0;                    // direction of travel (rad)
    private omega = 0;                   // turn rate (rad/s)
    private phi = 0;                     // trailer heading (rad)
    private idx = 0;                     // nearest road point to the front axle
    private idxT = 0;                    // nearest road point to the trailer axle
    private km = 0;
    private kmh = T.startKmh;
    private maxKmh = T.startKmh;
    private playT = 0;
    private praiseIn = 0; private bubbleT = 0;
    private puffT = 0;
    private crashT = 0;
    private devMsgT = 0;
    private steerPresses = 0; private praises = 0;
    private touches = new Map<number, -1 | 1>();
    private keys = { l: false, r: false };
    private lastSteer = 0;
    private lastOutcome: RoundOutcome | null = null;
    private shownKm = '';

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.k = T.carScale * this.U;
        this.lang = ctx.info.lang;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        const en = new Node('engineAudio');
        ctx.root.addChild(en);
        this.engineAudio = en.addComponent(AudioSource);
        this.engineAudio.loop = true;
        this.engineAudio.playOnAwake = false;
        this.engineAudio.volume = ENGINE_VOL;
        this.road = new RoadGen(this.U, this.W / 2, this.cfg.k);
        this.ticker = ctx.root.addComponent(Game11LaiXeeTicker);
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
    pause(): void { this.paused = true; this.updateEngine(); }
    resume(): void { this.paused = false; this.touches.clear(); this.updateEngine(); }
    restart(): void {
        this.paused = false;
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.updateEngine(); }
    onLanguageChanged(lang?: string): void {
        if (lang) this.lang = lang;
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.kmUnit.string = this.ctx.t('pts');
        this.shownKm = '';
        this.updateHud();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.engineAudio.stop();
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

    private buildScene(): void {
        const { W, H, U } = this;
        const root = this.ctx.root;
        this.bgG = makeNode('ground', root, W, H).addComponent(Graphics);
        this.world = makeNode('world', root, W, H);
        const decor = makeNode('decor', this.world);
        const strokes: Node[] = [];
        for (let i = 0; i < STROKE_LAYERS; i++) strokes.push(makeNode('road' + i, this.world));
        // night: a dark sheet over the ground and road (follows the camera); lamps, vehicle and effects stay above it
        const tint = makeNode('night', this.world, W, H + 200 * U);
        const tg = tint.addComponent(Graphics);
        tg.fillColor = col('#0F1D38A0'); tg.rect(-W / 2, -H / 2 - 100 * U, W, H + 200 * U); tg.fill();
        this.tintOp = tint.addComponent(UIOpacity); this.tintOp.opacity = 0;
        this.layers = { decor, strokes, tint, lamps: makeNode('lamps', this.world), car: makeNode('car', this.world), fx: makeNode('worldFx', this.world) };
        this.car = makeCar(this.layers.car);
        this.carOp = this.layers.car.addComponent(UIOpacity);
        this.screenFx = makeNode('fx', root, W, H);
        // touch: whole screen, left / right half (multi-touch)
        const touch = makeNode('touch', root, W, H);
        const ut = touch.getComponent(UITransform)!;
        const side = (e: EventTouch): -1 | 1 => {
            const p = e.getUILocation();
            return ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0)).x < 0 ? -1 : 1;
        };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.waitN) { if (!this.paused) this.endWait(); return; }      // the starting tap does not steer
            this.touches.set(e.getID(), side(e));
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => { if (this.touches.has(e.getID())) this.touches.set(e.getID(), side(e)); });
        const up = (e: EventTouch) => { this.touches.delete(e.getID()); };
        touch.on(Node.EventType.TOUCH_END, up);
        touch.on(Node.EventType.TOUCH_CANCEL, up);
        this.buildHud();
    }

    /** HUD: km + speed card at the top right (Core's pause button owns the top-left corner) */
    private buildHud(): void {
        const { W, H, U } = this;
        const ins = this.ctx.safeInsets;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity);
        const cw = 168 * U, chh = 74 * U;
        const card = makeNode('kmCard', this.hud, cw, chh);
        card.setPosition(W / 2 - ins.right - 14 * U - cw / 2, H / 2 - ins.top - 16 * U - chh / 2);
        const g = card.addComponent(Graphics);
        this.panel(g, 0, 0, cw, chh, 16 * U, CREAM, 3.5 * U, 4 * U);
        // score (points) + unit
        this.kmLabel = boxText(card, '0', Math.round(32 * U), INK, 104 * U, 'right', 'display');
        this.kmLabel.node.setPosition(-cw / 2 + 12 * U + 52 * U, 12 * U);
        this.kmUnit = boxText(card, this.ctx.t('pts'), Math.round(16 * U), INK, 44 * U, 'left', 'bold');
        this.kmUnit.node.setPosition(-cw / 2 + 12 * U + 104 * U + 4 * U + 22 * U, 6 * U);
        // speed: small gauge + "55 km/h"
        g.lineWidth = 2.5 * U; g.strokeColor = col(INK);
        const gx = -cw / 2 + 24 * U, gy = -20 * U;
        g.arc(gx, gy, 9 * U, Math.PI, 0, false); g.stroke();
        g.strokeColor = col(ENG); g.moveTo(gx, gy); g.lineTo(gx + 5 * U, gy + 7 * U); g.stroke();
        g.fillColor = col(INK); g.circle(gx, gy, 2 * U); g.fill();
        this.kmhLabel = boxText(card, '', Math.round(15 * U), BODY, 96 * U, 'right', 'bold');
        this.kmhLabel.node.setPosition(cw / 2 - 12 * U - 48 * U, -16 * U);
        // no Left / Right pads (user 2026-11-28): the how-to board before every round explains the two halves
        this.updateHud();
    }

    /** Engine loop: only while driving. */
    private updateEngine(): void {
        const want = this.sfxOn && !this.paused && this.phase === 'playing' && !this.waitN && !!this.snd.engine;
        if (want === this.engineOn) return;
        this.engineOn = want;
        if (want) {
            this.engineAudio.clip = this.snd.engine!;
            this.engineAudio.volume = ENGINE_VOL;
            this.engineAudio.play();
        } else this.engineAudio.stop();
    }
    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    /** Start / tutorial screens are laid out for a 844-tall design screen; squeeze vertically on shorter screens. */
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (830 * this.U));
    }
    private screenCarY(): number { return -this.H / 2 + this.ctx.safeInsets.bottom + T.carScreenY * this.U; }

    // ---------------------------------------------------------------- round setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.bubble?.destroy(); this.bubble = null;
        this.screenFx.destroyAllChildren();
        this.layers.fx.destroyAllChildren();
        for (const c of this.chunks) c.nodes.forEach((n) => n.destroy());
        this.layers.decor.destroyAllChildren();
        this.chunks = []; this.chunked = 0; this.bushRow = 0;
        const U = this.U, W = this.W, H = this.H;
        // random pick for this round (dev overrides: ?lxCar= ?lxRoad= ?lxNight=)
        this.veh = VEHICLES[this.cfg.car ?? pick<CarId>(CAR_IDS)];
        this.style = ROADS[this.cfg.road ?? pick<RoadId>(ROAD_IDS)];
        this.night = Number.isNaN(this.cfg.night) ? Math.random() < NIGHT_CHANCE : this.cfg.night > 0;
        this.bgG.clear(); this.bgG.fillColor = col(this.style.bg); this.bgG.rect(-W / 2, -H / 2, W, H); this.bgG.fill();
        this.tintOp.opacity = this.night ? 255 : 0;
        drawCar(this.car, this.veh, this.k, this.night);
        this.road.reset(-this.H, this.H + 260 * U, this.style.square);
        this.fx = 0; this.fy = 0; this.th = 0; this.vAng = 0; this.omega = 0; this.phi = 0;
        this.trailerPos = null;
        this.idx = 0; this.idxT = 0;
        this.camY = 0;
        this.km = 0; this.playT = 0;
        this.kmh = Number.isNaN(this.cfg.speed) ? T.startKmh : this.cfg.speed;
        this.maxKmh = this.kmh;
        this.praiseIn = rnd(T.praiseEvery[0], T.praiseEvery[1]); this.bubbleT = 0;
        this.puffT = 0; this.crashT = 0; this.devMsgT = 0;
        this.steerPresses = 0; this.praises = 0; this.lastSteer = 0;
        this.touches.clear();
        this.ctx.root.setPosition(0, 0);
        this.extendRoad();
        this.idx = this.nearest(this.fx, this.fy, 0, this.road.pts.length - 1).i;
        this.idxT = this.idx;
        this.placeCar();
        this.placeCamera(1);
        this.shownKm = '';
        this.updateHud();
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
        n.setPosition(0, -this.H * 0.39);      // below the car, the first bend stays in sight
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(30, 30, 30, 225); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(YEL); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(24 * U), YEL, 0, 'display');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), CREAM, 0, 'bold').node.setPosition(0, -24 * U);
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
        this.hudOp.opacity = 255;
        this.carOp.opacity = 255;
        this.phase = 'playing';
        this.showWait();
    }

    // ---------------------------------------------------------------- input

    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        const c = e.keyCode;
        if (c === KeyCode.KEY_A || c === KeyCode.ARROW_LEFT) this.keys.l = true;
        else if (c === KeyCode.KEY_D || c === KeyCode.ARROW_RIGHT) this.keys.r = true;
    }
    private onKeyUp(e: EventKeyboard): void {
        const c = e.keyCode;
        if (c === KeyCode.KEY_A || c === KeyCode.ARROW_LEFT) this.keys.l = false;
        else if (c === KeyCode.KEY_D || c === KeyCode.ARROW_RIGHT) this.keys.r = false;
    }
    /** -1 left, +1 right, 0 straight (nothing, or both halves held). */
    private steer(): number {
        let l = this.keys.l, r = this.keys.r;
        this.touches.forEach((s) => { if (s < 0) l = true; else r = true; });
        return (r ? 1 : 0) - (l ? 1 : 0);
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
        this.playT += dt;
        // speed steps
        if (Number.isNaN(this.cfg.speed)) {
            const want = Math.min(T.maxKmh, T.startKmh + T.stepKmh * Math.floor(this.playT / T.stepEvery));
            if (want > this.kmh) { const d = want - this.kmh; this.kmh = want; this.boost(d); }
        }
        this.maxKmh = Math.max(this.maxKmh, this.kmh);
        const v = this.kmh * T.pxPerKmh * this.U;
        // steering with inertia
        const s = this.steer();
        if (s !== 0 && s !== this.lastSteer) this.steerPresses++;
        this.lastSteer = s;
        const target = s * v / (T.rMin * this.U);
        this.omega += (target - this.omega) * Math.min(1, T.steerResp * dt);
        this.th += this.omega * dt;
        this.vAng += angDiff(this.th, this.vAng) * Math.min(1, this.veh.grip * dt);
        this.fx += Math.sin(this.vAng) * v * dt;
        this.fy += Math.cos(this.vAng) * v * dt;
        this.placeCar();
        this.wheelPhase = (this.wheelPhase + v * dt / this.k) % 720;
        drawWheels(this.car, this.veh, this.k, this.wheelPhase);
        this.km += this.kmh * dt / 3600 * T.kmFactor;
        // world
        this.placeCamera(dt);
        this.extendRoad();
        this.dropChunks();
        this.stepPuffs(dt, v);
        this.stepPraise(dt);
        this.updateHud();
        this.checkRoad(dt);
    }

    /** Hitch, trailer and the three car nodes from the front axle position + headings. */
    private placeCar(): void {
        const k = this.k, v = this.veh;
        const fa = (v.pivotY - v.frontAxleY) * k, ra = (v.rearAxleY - v.pivotY) * k;
        const jx = this.fx - Math.sin(this.th) * fa, jy = this.fy - Math.cos(this.th) * fa;
        if (v.rigid) this.phi = this.th;
        else {
            // rear axle is dragged towards the joint (tow-bar constraint)
            const tx0 = jx - Math.sin(this.phi) * ra, ty0 = jy - Math.cos(this.phi) * ra;
            const prevT = this.trailerPos ?? { x: tx0, y: ty0 };
            const dx = jx - prevT.x, dy = jy - prevT.y;
            if (Math.hypot(dx, dy) > 1e-3) this.phi = Math.atan2(dx, dy);
        }
        this.trailerPos = { x: jx - Math.sin(this.phi) * ra, y: jy - Math.cos(this.phi) * ra };
        const { trailer, front, hat } = this.car;
        trailer.setPosition(jx, jy); trailer.angle = -this.phi / DEG;
        hat.setPosition(jx, jy); hat.angle = -this.phi / DEG;
        front.setPosition(jx, jy); front.angle = -this.th / DEG;
        this.hitch = { x: jx, y: jy };
    }
    private trailerPos: { x: number; y: number } | null = null;
    private wheelPhase = 0;
    private hitch = { x: 0, y: 0 };

    private placeCamera(dt: number): void {
        this.camY += (this.fy - this.camY) * Math.min(1, dt * 5);
        this.world.setPosition(0, this.screenCarY() - this.camY);
        this.layers.tint.setPosition(0, this.camY - this.screenCarY());
    }
    private camBottom(): number { return this.camY - (this.screenCarY() + this.H / 2); }

    // ---------------------------------------------------------------- road building / drawing

    private extendRoad(): void {
        const top = this.camBottom() + this.H + 420 * this.U;
        while (this.road.topY < top) this.road.piece();
        const pts = this.road.pts;
        while (pts.length - 1 - this.chunked >= 40) this.buildChunk(this.chunked, this.chunked + 40);
    }

    private buildChunk(from: number, to: number): void {
        const U = this.U, pts = this.road.pts, st = this.style;
        const nodes: Node[] = [];
        st.strokes.forEach((s, j) => {
            const n = makeNode('road', this.layers.strokes[j]);
            const g = n.addComponent(Graphics);
            g.lineJoin = Graphics.LineJoin.ROUND;
            g.lineCap = s.dash || s.ticks ? Graphics.LineCap.BUTT : Graphics.LineCap.ROUND;
            g.lineWidth = s.w * U; g.strokeColor = col(s.c);
            if (s.dash) this.dashAlong(g, from, to, s.dash[0] * U, s.dash[1] * U);
            else if (s.ticks) this.ticksAlong(g, from, to, s.ticks * U, T.roadW * U);
            else for (let i = from; i <= to; i++) { if (i === from) g.moveTo(pts[i].x, pts[i].y); else g.lineTo(pts[i].x, pts[i].y); }
            g.stroke();
            nodes.push(n);
        });
        let maxY = -Infinity;
        for (let i = from; i <= to; i++) maxY = Math.max(maxY, pts[i].y);
        // scenery on a global grid of 44 px rows, every row up to this chunk's top
        const dn = makeNode('decor', this.layers.decor);
        const dg = dn.addComponent(Graphics);
        dg.lineJoin = Graphics.LineJoin.ROUND; dg.lineCap = Graphics.LineCap.ROUND;
        const step = 44 * U;
        while (this.bushRow * step - this.H < maxY) {
            this.decorRow(dg, this.bushRow * step - this.H, this.bushRow);
            this.bushRow++;
        }
        nodes.push(dn);
        // night: street lamps beside the road every ~240 px, alternating sides
        if (this.night) {
            const ln = makeNode('lamps', this.layers.lamps);
            const lg = ln.addComponent(Graphics);
            const every = 240 * U;
            for (let i = Math.max(1, from); i <= to; i++) {
                const a = pts[i - 1].d, b = pts[i].d;
                if (Math.floor(b / every) === Math.floor(a / every)) continue;
                const side = Math.floor(b / every) % 2 ? 1 : -1, h = pts[i].h, off = (T.roadW / 2 + 18) * U;
                const x = pts[i].x + Math.cos(h) * side * off, y = pts[i].y - Math.sin(h) * side * off;
                lg.fillColor = col('#FFE7A040'); lg.circle(x, y, 70 * U); lg.fill();
                lg.fillColor = col('#FFE066'); lg.circle(x, y, 7 * U); lg.fill();
                lg.lineWidth = 2.5 * U; lg.strokeColor = col(INK); lg.circle(x, y, 7 * U); lg.stroke();
            }
            nodes.push(ln);
        }
        this.chunks.push({ from, to, maxY: Math.max(maxY, (this.bushRow - 1) * step - this.H + 40 * U), nodes });
        this.chunked = to;
    }

    /**
     * Dashes along the centre line, continuous across chunks (pattern counted on the road distance).
     * Walks whole pattern periods by index: stepping a float position forward froze the game (bug 2026-11-26:
     * far along the road `s + (P - s % P)` could round back to `s`, an endless loop).
     */
    private dashAlong(g: Graphics, from: number, to: number, on: number, off: number): void {
        const pts = this.road.pts, P = on + off;
        for (let i = from; i < to; i++) {
            const p = pts[i], q = pts[i + 1], a = p.d, b = q.d;
            if (b - a < 1e-6) continue;
            const m0 = Math.floor(a / P), m1 = Math.floor(b / P);
            for (let m = m0; m <= m1; m++) {
                const s = Math.max(a, m * P), e = Math.min(b, m * P + on);
                if (e <= s) continue;
                const t0 = (s - a) / (b - a), t1 = (e - a) / (b - a);
                g.moveTo(lerp(p.x, q.x, t0), lerp(p.y, q.y, t0)); g.lineTo(lerp(p.x, q.x, t1), lerp(p.y, q.y, t1));
            }
        }
    }

    /** Cross lines every `every` px (joints between concrete slabs of the village road). */
    private ticksAlong(g: Graphics, from: number, to: number, every: number, width: number): void {
        const pts = this.road.pts;
        for (let i = Math.max(1, from); i <= to; i++) {
            const a = pts[i - 1].d, b = pts[i].d;
            if (Math.floor(b / every) === Math.floor(a / every)) continue;
            const h = pts[i].h, rx = Math.cos(h) * width / 2, ry = -Math.sin(h) * width / 2;
            g.moveTo(pts[i].x - rx, pts[i].y - ry); g.lineTo(pts[i].x + rx, pts[i].y + ry);
        }
    }

    /** One row (44 px) of scenery for this round's road style (canvas board B). */
    private decorRow(g: Graphics, y: number, row: number): void {
        const U = this.U, W = this.W, step = 44 * U;
        const x0 = -W / 2 - 20 * U, x1 = W / 2 + 20 * U;
        const blob = (x: number, yy: number, r: number, fill: string) => {
            g.fillColor = col(fill); g.circle(x, yy, r); g.fill();
            g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.circle(x, yy, r); g.stroke();
        };
        switch (this.style.id) {
            case 'dat':      // coffee hills
                for (let x = x0 + 10 * U + (row % 2) * step / 2; x < x1; x += step) blob(x + rnd(-5, 5) * U, y + rnd(-5, 5) * U, 15 * U, BUSH);
                break;
            case 'ql':       // roadside trees
                for (let n = 0; n < 2; n++) if (Math.random() < 0.35) blob(rnd(x0, x1), y + rnd(-10, 10) * U, rnd(13, 19) * U, '#3E8A3A');
                break;
            case 'lang':     // rice rows, ponds, bamboo clumps
                g.lineWidth = 3 * U; g.strokeColor = col('#86BF4E');
                dashH(g, x0 + (row % 2) * 7 * U, x1, y, 6 * U, 8 * U); dashH(g, x0, x1, y + 22 * U, 6 * U, 8 * U); g.stroke();
                if (Math.random() < 0.1) {
                    const px = rnd(x0, x1), r = rnd(26, 40) * U;
                    blob(px, y, r, '#8FD3E8');
                    g.lineWidth = 3 * U; g.strokeColor = col('#FFFFFF'); g.moveTo(px - r * 0.4, y + r * 0.2); g.lineTo(px, y + r * 0.2); g.stroke();
                }
                if (Math.random() < 0.22) {
                    const bx = rnd(x0, x1);
                    blob(bx, y, 11 * U, '#3FAE5A'); blob(bx + 15 * U, y - 9 * U, 11 * U, '#3FAE5A'); blob(bx + 4 * U, y - 17 * U, 11 * U, '#3FAE5A');
                }
                break;
            case 'lua':      // rice field rows, irrigation canal every 4th row, white herons
                g.lineWidth = 3.5 * U; g.strokeColor = col('#6FAE38');
                for (let j = 0; j < 4; j++) dashH(g, x0 + ((row + j) % 2) * 4 * U, x1, y + j * 11 * U, 3 * U, 5 * U);
                g.stroke();
                if (row % 4 === 0) {
                    g.fillColor = col('#9FD9E6'); g.rect(x0, y - 8 * U, x1 - x0, 16 * U); g.fill();
                    g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.rect(x0, y - 8 * U, x1 - x0, 16 * U); g.stroke();
                }
                if (Math.random() < 0.06) {
                    const hx = rnd(x0 + 30 * U, x1 - 30 * U), hy = y + 22 * U;
                    g.fillColor = col('#FFFFFF'); g.ellipse(hx, hy, 9 * U, 6 * U); g.fill();
                    g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.ellipse(hx, hy, 9 * U, 6 * U); g.stroke();
                    blob(hx + 9 * U, hy + 5 * U, 3.5 * U, '#FFFFFF');
                    g.lineWidth = 2.5 * U; g.strokeColor = col('#F5A623'); g.moveTo(hx + 12 * U, hy + 5 * U); g.lineTo(hx + 18 * U, hy + 6 * U); g.stroke();
                }
                break;
            case 'cat':      // desert: sand ripples, cacti, rocks
                g.lineWidth = 3 * U; g.strokeColor = col('#D9B06C');
                for (let x = x0 + (row % 2) * 30 * U; x < x1; x += 80 * U) { g.moveTo(x, y); g.quadraticCurveTo(x + 16 * U, y + 7 * U, x + 32 * U, y); }
                g.stroke();
                if (Math.random() < 0.18) {
                    const cx = rnd(x0, x1);
                    blob(cx + 17 * U, y + 7 * U, 6.5 * U, '#5BAA4A'); blob(cx - 15 * U, y - 9 * U, 6.5 * U, '#5BAA4A');
                    blob(cx, y, 12 * U, '#5BAA4A');
                    g.lineWidth = 2.5 * U; g.strokeColor = col('#3E7A35');
                    g.moveTo(cx, y - 9 * U); g.lineTo(cx, y + 9 * U); g.moveTo(cx - 9 * U, y); g.lineTo(cx + 9 * U, y); g.stroke();
                }
                if (Math.random() < 0.12) {
                    const rx = rnd(x0, x1), ex = rnd(10, 16) * U;
                    g.fillColor = col('#C9A27A'); g.ellipse(rx, y + 14 * U, ex, ex * 0.62); g.fill();
                    g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.ellipse(rx, y + 14 * U, ex, ex * 0.62); g.stroke();
                }
                break;
            case 'tuyet':    // snow: drifts, snowy pines
                if (Math.random() < 0.15) {
                    const sx = rnd(x0, x1), ex = rnd(28, 42) * U;
                    g.fillColor = col('#FFFFFF'); g.ellipse(sx, y, ex, ex * 0.42); g.fill();
                    g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.ellipse(sx, y, ex, ex * 0.42); g.stroke();
                }
                for (let n = 0; n < 2; n++) if (Math.random() < 0.3) {
                    const px = rnd(x0, x1), py = y + rnd(-10, 10) * U, r = rnd(15, 20) * U;
                    blob(px, py, r, '#2E6B4F');
                    g.fillColor = col('#3E8A63'); g.circle(px, py, r * 0.58); g.fill();
                    g.fillColor = col('#FFFFFF'); g.circle(px, py, r * 0.2); g.fill();
                    g.circle(px - r * 0.45, py + r * 0.35, r * 0.15); g.fill(); g.circle(px + r * 0.4, py - r * 0.4, r * 0.13); g.fill();
                }
                break;
        }
    }

    private dropChunks(): void {
        const limit = this.camBottom() - 80 * this.U;
        while (this.chunks.length && this.chunks[0].maxY < limit) {
            this.chunks.shift()!.nodes.forEach((n) => n.destroy());
        }
    }

    /** Nearest road segment to (x, y) among points [a, b]: index of the segment start + distance. */
    private nearest(x: number, y: number, a: number, b: number): { i: number; d: number } {
        const pts = this.road.pts;
        a = Math.max(0, a); b = Math.min(pts.length - 2, b);
        let best = { i: a, d: Infinity };
        for (let i = a; i <= b; i++) {
            const p = pts[i], q = pts[i + 1];
            const ux = q.x - p.x, uy = q.y - p.y;
            const L2 = ux * ux + uy * uy || 1;
            const t = clamp(((x - p.x) * ux + (y - p.y) * uy) / L2, 0, 1);
            const d = Math.hypot(x - (p.x + ux * t), y - (p.y + uy * t));
            if (d < best.d) best = { i, d };
        }
        return best;
    }

    private checkRoad(dt: number): void {
        const U = this.U, half = T.roadW / 2 * U;
        const f = this.nearest(this.fx, this.fy, this.idx - 30, this.idx + 80);
        this.idx = f.i;
        const tp = this.trailerPos!;
        const t = this.nearest(tp.x, tp.y, this.idxT - 30, this.idx + 10);
        this.idxT = t.i;
        // Lose rule (user 2026-11-26, "khó"): any of the 4 wheels with MORE THAN HALF of its width outside the road,
        // i.e. the wheel's centre beyond the road edge. Front wheel centres: 56 drawing units left/right of the front
        // axle centre, rear wheel centres around the rear axle (per vehicle, see VSpec).
        const k = this.k;
        const wheelOff = (cx: number, cy: number, ang: number, side: number, a: number, b: number): boolean => {
            const x = cx + Math.cos(ang) * side * k, y = cy - Math.sin(ang) * side * k;
            return this.nearest(x, y, a, b).d > half;
        };
        const v = this.veh;
        const off = v.frontWheels.some((w) => wheelOff(this.fx, this.fy, this.th, w, this.idx - 30, this.idx + 80))
            || v.rearWheels.some((w) => wheelOff(tp.x, tp.y, this.phi, w, this.idxT - 40, this.idx + 10));
        if (!off) return;
        if (this.ctx.info.devMode || this.cfg.god) {
            // developer mode: cannot lose – put the vehicle back on the centre line, nose along the road
            const p = this.road.pts[this.idx];
            this.fx = p.x; this.fy = p.y; this.th = p.h; this.vAng = p.h; this.omega = 0; this.phi = p.h;
            this.trailerPos = null;
            this.placeCar();
            this.idxT = this.idx;
            this.devMsgT -= dt;
            if (this.devMsgT <= 0) { this.popText(this.ctx.t('devBack'), 0, 60 * U, 16, '#FFFFFF'); this.devMsgT = 1.5; }
            return;
        }
        this.crash();
    }

    // ---------------------------------------------------------------- effects

    private stepPuffs(dt: number, v: number): void {
        this.puffT -= dt * (0.7 + v / (T.startKmh * T.pxPerKmh * this.U) * 0.3);
        if (this.puffT > 0) return;
        this.puffT = T.puffEvery;
        const k = this.k;
        // exhaust pipe on the front part (drawing coords -> lateral / ahead of the joint)
        const ex = this.veh.exhaust, lat = (ex[0] - 80) * k, ahead = (this.veh.pivotY - ex[1]) * k;
        const rx = Math.cos(this.th), ry = -Math.sin(this.th), dx = Math.sin(this.th), dy = Math.cos(this.th);
        const x = this.hitch.x + rx * lat + dx * ahead, y = this.hitch.y + ry * lat + dy * ahead;
        const n = makeNode('puff', this.layers.fx);
        const g = n.addComponent(Graphics);
        g.fillColor = col('#9A9A9A'); g.circle(0, 0, 3 * this.U); g.fill();
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity); op.opacity = 170;
        tween(n).to(0.6, { scale: new Vec3(2.4, 2.4, 1) }).start();
        tween(op).to(0.6, { opacity: 0 }).call(() => n.destroy()).start();
    }

    private stepPraise(dt: number): void {
        if (this.bubble) {
            this.bubbleT -= dt;
            this.bubble.setPosition(this.fx, this.fy + 70 * this.U);
            if (this.bubbleT <= 0) {
                const b = this.bubble; this.bubble = null;
                const op = b.getComponent(UIOpacity)!;
                tween(op).to(0.25, { opacity: 0 }).call(() => b.destroy()).start();
            }
            return;
        }
        this.praiseIn -= dt;
        if (this.praiseIn > 0) return;
        this.praiseIn = rnd(T.praiseEvery[0], T.praiseEvery[1]);
        const U = this.U;
        const s = this.ctx.t('praise' + Math.floor(Math.random() * PRAISE_COUNT));
        const n = makeNode('bubble', this.layers.fx);
        const g = n.addComponent(Graphics);
        const l = makeText(n, s, Math.round(18 * U), INK, 0, 'bold');
        const draw = () => {
            if (!n.isValid) return;
            const w = l.node.getComponent(UITransform)!.width + 30 * U, h = 40 * U;
            g.clear();
            this.panel(g, 0, 0, w, h, 16 * U, '#FFFFFF', 3.5 * U, 4 * U);
            // tail
            g.fillColor = col(INK);
            g.moveTo(-10 * U, -h / 2 - 2 * U); g.lineTo(0, -h / 2 - 16 * U); g.lineTo(10 * U, -h / 2 - 2 * U); g.close(); g.fill();
            g.fillColor = col('#FFFFFF');
            g.moveTo(-6 * U, -h / 2 + 1 * U); g.lineTo(0, -h / 2 - 10 * U); g.lineTo(6 * U, -h / 2 + 1 * U); g.close(); g.fill();
        };
        l.node.on(Node.EventType.SIZE_CHANGED, draw);
        draw();
        n.angle = 3;
        n.addComponent(UIOpacity);
        n.setScale(0.4, 0.4, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        n.setPosition(this.fx, this.fy + 70 * U);
        this.bubble = n; this.bubbleT = T.praiseShow;
        this.praises++;
        this.play('praise');
    }

    /** "TĂNG TỐC! +5 km/h": pops in the middle of the screen, fades after ~1 s. */
    private boost(plus: number): void {
        const U = this.U;
        this.play('boost');
        const n = makeNode('boost', this.screenFx);
        n.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 250 * U);
        n.angle = 4;
        const l = outlined(makeText(n, this.ctx.t('boost'), Math.round(46 * U), YEL, 0, 'display'), 3 * U, 5 * U);
        l.node.setPosition(0, 14 * U);
        const pill = makeNode('pill', n, 100 * U, 30 * U);
        pill.setPosition(0, -34 * U);
        this.panel(pill.addComponent(Graphics), 0, 0, 96 * U, 26 * U, 13 * U, YEL, 3 * U, 0);
        makeText(pill, this.ctx.t('boostPlus', { n: plus }), Math.round(16 * U), INK, 0, 'bold');
        const op = n.addComponent(UIOpacity);
        n.setScale(0.3, 0.3, 1);
        tween(n).to(0.2, { scale: new Vec3(1.1, 1.1, 1) }, { easing: 'backOut' }).to(0.1, { scale: new Vec3(1, 1, 1) }).start();
        tween(op).delay(0.95).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    private popText(s: string, x: number, y: number, size: number, c: string): void {
        const U = this.U;
        const n = makeNode('pop', this.screenFx);
        outlined(makeText(n, s, Math.round(size * U), c, 0, 'bold'), 3 * U, 2 * U);
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.9, { position: new Vec3(0, 30 * U, 0) }).start();
        tween(op).delay(0.6).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- crash / end

    private crash(): void {
        const U = this.U;
        this.phase = 'crash';
        this.crashT = T.crashTime;
        this.updateEngine();
        this.play('crash');
        // dust burst around the front axle
        for (let i = 0; i < 10; i++) {
            const n = makeNode('dust', this.layers.fx);
            const g = n.addComponent(Graphics);
            const r = rnd(5, 9) * U;
            g.fillColor = col(i % 2 ? '#D9A066' : '#C98A4B'); g.circle(0, 0, r); g.fill();
            g.lineWidth = 2 * U; g.strokeColor = col(INK); g.circle(0, 0, r); g.stroke();
            n.setPosition(this.fx, this.fy);
            const a = rnd(0, Math.PI * 2), d = rnd(24, 54) * U;
            const op = n.addComponent(UIOpacity);
            tween(n).to(0.5, { position: new Vec3(this.fx + Math.cos(a) * d, this.fy + Math.sin(a) * d, 0) }, { easing: 'quadOut' }).start();
            tween(op).delay(0.3).to(0.5, { opacity: 0 }).call(() => n.destroy()).start();
        }
        const l = outlined(makeText(this.screenFx, this.ctx.t('offRoad'), Math.round(40 * U), '#FFFFFF', 0, 'display'), 4 * U, 5 * U);
        l.node.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 300 * U);
        l.node.setScale(0.4, 0.4, 1);
        tween(l.node).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.shake();
    }

    private endRound(): void {
        this.phase = 'result';
        this.bubble?.destroy(); this.bubble = null;
        const outcome = this.ctx.roundEnded({
            score: this.points(),
            durationMs: Math.round(this.playT * 1000),
            actions: this.steerPresses,
            extra: { km10: Math.floor(this.km * 10), maxKmh: this.maxKmh, praises: this.praises },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    private fmtKm(km: number): string {
        const s = (Math.floor(km * 10) / 10).toFixed(1);
        return this.lang === 'vi' ? s.replace('.', ',') : s;
    }
    /** Score: 1 point per 100 m of (fast-forwarded) road (user 2026-12-04: score coefficient lowered, ~80 points a minute;
     *  was 1 point per 10 m, ~800 a minute). */
    private points(): number { return Math.floor(this.km * 10); }
    private bestKm(): number {
        return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
    }

    /** Start screen (canvas board C, phone 1): dimmed road, name board, big vehicle, "this round" card, buttons, best. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.carOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#1E1E1E73'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        // name board, slightly tilted
        const board = makeNode('board', ov, 292 * U, 130 * U);
        board.setPosition(0, y(162)); board.angle = 2;
        this.panel(board.addComponent(Graphics), 0, 0, 292 * U, 124 * U, 22 * U, CREAM, 4 * U, 6 * U);
        const wm = makeNode('wordmark', board, 280 * U, 80 * U);
        const lay = wm.addComponent(Layout);
        lay.type = Layout.Type.HORIZONTAL; lay.resizeMode = Layout.ResizeMode.CONTAINER; lay.spacingX = 14 * U;
        makeText(wm, 'Lái', Math.round(58 * U), INK, 0, 'display');
        makeText(wm, 'Xee', Math.round(58 * U), DIRT, 0, 'display');
        wm.setPosition(0, 16 * U);
        makeText(board, this.ctx.t('tagline'), Math.round(15 * U), MUTED, 0, 'bold').node.setPosition(0, -38 * U);
        // big vehicle
        bigCar(ov, this.veh, 0.7 * U).setPosition(0, y(352));
        // "this round" card with three chips
        const cw = W - 62 * U, chh = 92 * U, cy = y(520);
        this.panel(g, 0, cy, cw, chh, 18 * U, CREAM, 3.5 * U, 5 * U);
        const head = boxText(ov, this.ctx.t('picked'), Math.round(15 * U), INK, cw - 64 * U, 'left', 'bold');
        head.node.setPosition(14 * U, cy + 26 * U);
        // dice icon
        const dx = -cw / 2 + 24 * U, dy = cy + 26 * U;
        g.fillColor = col('#FFFFFF'); g.roundRect(dx - 10 * U, dy - 10 * U, 20 * U, 20 * U, 5 * U); g.fill();
        g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.roundRect(dx - 10 * U, dy - 10 * U, 20 * U, 20 * U, 5 * U); g.stroke();
        g.fillColor = col(INK);
        for (const d of [-5, 0, 5]) { g.circle(dx + d * U, dy - d * U, 1.8 * U); g.fill(); }
        const chips: [string, string][] = [['chipCar', this.veh.nameKey], ['chipRoad', this.style.nameKey], ['chipSky', this.night ? 'skyNight' : 'skyDay']];
        const chW = (cw - 24 * U - 16 * U) / 3, chH = 42 * U;
        chips.forEach(([a, b], i) => {
            const cx = -cw / 2 + 12 * U + chW / 2 + i * (chW + 8 * U), ccy = cy - 16 * U;
            g.fillColor = col(INK); g.roundRect(cx - chW / 2 - 3 * U, ccy - chH / 2 - 3 * U, chW + 6 * U, chH + 6 * U, 12 * U); g.fill();
            g.fillColor = col('#FFFFFF'); g.roundRect(cx - chW / 2, ccy - chH / 2, chW, chH, 10 * U); g.fill();
            makeText(ov, this.ctx.t(a), Math.round(11 * U), MUTED, 0, 'semi').node.setPosition(cx, ccy + 9 * U);
            makeText(ov, this.ctx.t(b), Math.round(14 * U), INK, 0, 'bold').node.setPosition(cx, ccy - 8 * U);
        });
        // buttons + best
        this.button(ov, this.ctx.t('play'), 288 * U, 72 * U, YEL, () => this.onPlay(), 30, 'play', 'display').setPosition(0, y(640));
        this.button(ov, this.ctx.t('howTo'), 288 * U, 56 * U, '#FFFFFF', () => this.showTutorial(), 20, 'help', 'bold').setPosition(0, y(724));
        makeText(ov, this.ctx.t('best', { n: this.bestKm() }), Math.round(18 * U), CREAM, 0, 'bold').node.setPosition(0, y(792));
        this.overlay = ov;
    }

    /** "Chơi": the how-to board is shown before every round started from the start screen (user 2026-11-28). */
    private onPlay(): void {
        this.showTutorial();
    }

    /** How to play: tinted halves, finger rings, rule card, a vehicle turning, "tap to start". */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.carOp.opacity = 0;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#1E1E1E73'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = col('#C4553A40'); g.rect(-W / 2, -H / 2, W / 2, H); g.fill();
        g.fillColor = col('#FFC93C33'); g.rect(0, -H / 2, W / 2, H); g.fill();
        g.lineWidth = 2 * U; g.strokeColor = col('#FFFFFF80');
        for (let yy = -H / 2; yy < H / 2; yy += 16 * U) { g.moveTo(0, yy); g.lineTo(0, yy + 8 * U); }
        g.stroke();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(30 * U), '#FFFFFF', 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(104));
        outlined(makeText(ov, this.ctx.t('tutLeft'), Math.round(15 * U), '#FFFFFF', 170 * U, 'bold'), 3 * U, 0).node.setPosition(-W / 4, y(176));
        outlined(makeText(ov, this.ctx.t('tutRight'), Math.round(15 * U), '#FFFFFF', 170 * U, 'bold'), 3 * U, 0).node.setPosition(W / 4, y(176));
        for (const x of [-W / 4, W / 4]) {
            g.lineWidth = 3 * U; g.strokeColor = col('#FFFFFF'); g.circle(x, y(284), 28.5 * U); g.stroke();
            g.fillColor = col('#FFFFFF'); g.circle(x, y(284), 14 * U); g.fill();
        }
        // rule card
        const cw = W - 48 * U, chh = 172 * U, cy = y(470);
        this.panel(g, 0, cy, cw, chh, 16 * U, CREAM, 3.5 * U, 5 * U);
        const t0 = makeText(ov, this.ctx.t('tutCardTitle'), Math.round(17 * U), INK, cw - 36 * U, 'bold');
        t0.horizontalAlign = HorizontalTextAlignment.LEFT; t0.node.setPosition(0, cy + chh / 2 - 26 * U);
        ['tutLine1', 'tutLine2', 'tutLine3', 'tutLine4'].forEach((key, i) => {
            const l = makeText(ov, this.ctx.t(key), Math.round(15 * U), BODY, cw - 36 * U, 'semi');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(0, cy + chh / 2 - 58 * U - i * 27 * U);
        });
        // a vehicle turning right: front unit turned, trailer straight
        bigCar(ov, this.veh, 0.42 * U, 22).setPosition(0, y(668));
        g.strokeColor = col('#FFFFFF'); g.lineWidth = 4 * U;
        const ax = 70 * U, ay = y(640);
        g.moveTo(ax - 10 * U, ay - 26 * U); g.quadraticCurveTo(ax + 6 * U, ay + 6 * U, ax + 34 * U, ay + 14 * U); g.stroke();
        g.moveTo(ax + 22 * U, ay + 24 * U); g.lineTo(ax + 34 * U, ay + 14 * U); g.lineTo(ax + 20 * U, ay + 6 * U); g.stroke();
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(14 * U), '#FFFFFF', 0, 'semi'), 2 * U, 0).node.setPosition(0, y(792));
        ov.on(Node.EventType.TOUCH_END, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.play('button');
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout): card, km, "Kỷ lục mới!", best, unlock progress, rank, Play again / Back to map. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#1E1E1E8C'); g.rect(-W / 2, -H / 2, W, H); g.fill();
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
        this.panel(g, 0, cy, pw, ph, 22 * U, CREAM, 3.5 * U, 8 * U);
        let y = cy + ph / 2 - 36 * U;
        makeText(ov, this.ctx.t(o.trial ? 'trialOver' : 'over'), Math.round(18 * U), MUTED, 0, 'bold').node.setPosition(0, y);
        y -= 58 * U;
        makeText(ov, `${o.score} ${this.ctx.t('pts')}`, Math.round(52 * U), INK, 0, 'display').node.setPosition(0, y);
        makeText(ov, `${this.fmtKm(this.km)} ${this.ctx.t('km')}`, Math.round(16 * U), MUTED, 0, 'bold').node.setPosition(0, y - 44 * U);
        y -= 84 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 30 * U;
            this.panel(g, 0, y, bw, bh, bh / 2, YEL, 3 * U, 3 * U);
            makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'bold').node.setPosition(0, y);
            y -= 40 * U;
        }
        const rw = pw - 44 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(15 * U), MUTED, rw, 'semi').node.setPosition(0, y - 10 * U);
            y -= 56 * U;
        }
        if (rows.length || lines.length) {
            g.strokeColor = col('#D8CDBA'); g.lineWidth = 2 * U;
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
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, YEL, () => this.ctx.requestTrialAgain(), 16, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, YEL, () => this.ctx.requestRestart(), 22, 'retry', 'display');
        first.setPosition(0, y - 30 * U);
        this.button(ov, this.ctx.t('toMap'), bw, 54 * U, '#FFFFFF', () => this.ctx.requestExit(), 18, 'map', 'bold').setPosition(0, y - 30 * U - 80 * U);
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

    private updateHud(): void {
        const s = String(this.points());
        if (s !== this.shownKm) { this.kmLabel.string = s; this.shownKm = s; }
        const v = `${Math.round(this.kmh)} ${this.ctx.t('kmh')}`;
        if (this.kmhLabel.string !== v) this.kmhLabel.string = v;
    }
}

registerGame(NS, (ctx) => new LaiXee(ctx));
