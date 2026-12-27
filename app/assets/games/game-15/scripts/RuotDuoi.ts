import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    EventTouch, tween, Tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-15 – Rượt Đuổi (see GAME-DESIGN.md next to this folder).
 *
 * Top-down car chase on an endless city grid (user 2026-12-04: blocks with roads all around, narrow alleys, open
 * plazas; every place has its own blocks); the camera follows the player's car (north stays up).
 * Drag the virtual stick at the bottom of the screen to steer: the car always drives and turns towards the stick
 * direction. Police cars chase the player; police cars that touch each other (or an obstacle, or a bomb) explode.
 *   - 100 HP. Hit by a police car / hitting one / touching a bomb: −50 (second time = round over). (user 2026-12-01)
 *   - Items: medical box +50 (was a heart, user 2026-12-27), bomb crate = 3 bombs dropped behind the car automatically
 *     (user 2026-12-01), speed boost = faster for 2 s (user 2026-12-27), ram shield from 200 points = a bumper arc in
 *     front of the car for 5 s that flings police cars away and blows them up (user 2026-12-27).
 *   - Score: +1 per second alive, +5 per police car exploded. (user 2026-12-01)
 *   - Police count: 3 at the start, +1 every 3 s, at most 12 at once (user 2026-12-01). A new police type every 30 s.
 * The player picks one of 4 cars (look only, kept for every round); each round draws one of 6 places.
 *
 * FONTS = the approved design canvas https://claude.ai/artifact/FLgSeTSHyy5pB5f3HamS3g (CLAUDE.md rule 5),
 * own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese:
 *   display = Anton 400: "RƯỢT ĐUỔI" (72), HUD score (46), "BÙM! +5" (28), "BỊ BẮT RỒI!" (44), result score (88),
 *             Play (30) / Play again (26), "Cách chơi" title (34)
 *   bold    = Saira Bold 700: secondary buttons (18), timer pill (13), HP label (12), "Kỷ lục mới!" (15), chip values (13)
 *   semi    = Saira SemiBold 600: tagline (16), chip labels (13), breakdown rows (15), reason line (14), hints (12–15)
 * Colours: orange #FF9F1C (main), ink #111318, cream #FFF6E3, dark #20232B / #2C303B, red #E63946, blue #2F7DFF,
 *          yellow #FFC93C, green #51CF66.
 *
 * Dev (browser Preview): ?rdGod=1 (cannot lose), ?rdStart=60 (start the clock at 60 s), ?rdBg=desert|beach|street|snow|site|port,
 *   ?rdCar=pickup|convert|bocat|duarung, ?rdOnly=patrol|moto|suv|van|interceptor|dozer, ?rdSpeed=240, ?rdMax=12, ?rdShieldFrom=0.
 * Keyboard: arrows / WASD steer towards that direction.
 * Sizes are design px of a 390-wide screen multiplied by U = width / 390. Origin = screen centre, y up.
 * Headings: 0 = up, positive = clockwise. dir(h) = (sin h, cos h). Node angle = -h in degrees.
 */
const NS = 'game-15';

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

// ---------------------------------------------------------------- tunables (all [Đề xuất] unless marked, tune after play-testing)

const T = {
    carK: 0.36,           // vehicle drawing scale (drawing units -> design px); user 2026-12-01: −20 % (0.5 -> 0.4), then −10 % (-> 0.36)
    obsDensity: 0.6,      // share of obstacles kept: −40 % (user 2026-12-01)
    speed: 240,           // player speed (design px / s)
    turn: 3.4,            // player turn rate (rad / s)
    camAhead: 70,         // camera looks this far ahead of the car
    carScreenY: -40,      // car's rest position on screen (design px from centre)
    stickR: 70, knobR: 31, stickDead: 10,
    hpMax: 100, hit: 50,                 // user 2026-12-01
    hitFlash: 0.4,        // short blink after a hit (feedback only: no invulnerability, user 2026-12-01)
    copStun: 0.7,         // a police car that bumped the player is pushed back and slowed for this long
    bounce: 14,           // push-apart distance when the player and a police car touch
    copsStart: 3, copsEvery: 2.6, copsMax: 12,   // user 2026-12-01 (max 12: user agreed to try it); every 3 s -> 2.6 s (user 2026-12-04)
    respawn: [1, 2] as [number, number],
    spawnGap: 0.35,
    killPts: 5,                           // user 2026-12-01
    bumpSlow: 0.45, bumpTime: 0.5,
    healthDelay: [4, 7] as [number, number], healthLife: 12,
    crateFirst: 4, crateEvery: [6, 9] as [number, number], crateLife: 12,   // bomb crates twice as often (user 2026-12-04; was 8 / 12–18)
    boostTime: 2,         // speed boost lasts 2 s (user 2026-12-27)
    boostMul: 1.6, boostFirst: 8, boostEvery: [9, 13] as [number, number], boostLife: 12,   // [Đề xuất]
    shieldFrom: 200, shieldTime: 5,   // ram shield: from 200 points, lasts 5 s (user 2026-12-27)
    shieldDelay: 2, shieldEvery: [15, 20] as [number, number], shieldLife: 12, flingDist: 70,   // [Đề xuất]
    treadSpace: 7, treadRate: 0.15,   // rolling tyre treads (user 2026-12-27): line gap (drawing units), scroll share of the real speed
    bombsPerCrate: 3, bombGap: 0.4, bombArm: 0.6, bombLife: 10, bombR: 12, blastR: 46,
    itemR: 20,
    cell: 420,            // ground cell size (design px)
    clearStart: 230,      // no obstacles this close to the start point
    crashTime: 1.3,
    followGap: 26,        // police keep this gap to the police car in front (same direction)
    copLook: 80,          // police look this far ahead (x their speed share) to steer around obstacles
    // city grid (user 2026-12-04) [Đề xuất]: road half-width per cell side, share of cells with a block, of blocks split
    // by an alley, alley width
    roadW: 70, blockChance: 0.78, alleyChance: 0.3, alleyW: 54,
};

/**
 * Police cars [Đề xuất]: speed = share of the player's speed; turn rad/s; grip = how fast the travel direction follows the nose.
 * Most of them are a bit FASTER than the player but turn worse: driving straight gets you caught, sharp turns make them
 * overshoot and run into each other (first play-test 2026-12-01: slower police never caught a car driving straight).
 */
type CopId = 'patrol' | 'moto' | 'suv' | 'van' | 'interceptor' | 'dozer';
const COP_IDS: CopId[] = ['patrol', 'moto', 'suv', 'van', 'interceptor', 'dozer'];
interface CopSpec {
    id: CopId; nameKey: string; speed: number; turn: number; grip: number; from: number; weight: number;
    /** drawing box (units) and body size used for collisions */
    bw: number; bh: number; wid: number; len: number;
    /** light-bar glow centres (drawing units, y down) */
    glow: [number, number, number, number];
    draw: (p: Pen) => void;
}

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#111318', ORANGE = '#FF9F1C', CREAM = '#FFF6E3', CARD = '#2C303B', CARD2 = '#3A3F4C';
const MUTED = '#C9CBD3', RED = '#E63946', BLUE = '#2F7DFF', YEL = '#FFC93C', GREEN = '#51CF66';
const WHEEL = '#1A1A1A', GLASS = '#2B3A4A', POL_W = '#F4F6FA', POL_B = '#1D3F8F';

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo ở nửa dưới màn hình để lái',
        title: 'RƯỢT ĐUỔI', tagline: 'Né cảnh sát, dụ chúng tự tông nhau!', play: 'Chơi', howTo: 'Cách chơi',
        best: 'Kỷ lục:', chipCar: 'Xe:', chipBg: 'Nơi:',
        carPickup: 'Bán Tải', carConvert: 'Mui Trần', carBocat: 'Bọ Cát', carDuarung: 'Đua Rừng',
        bgDesert: 'Sa mạc', bgBeach: 'Bãi biển', bgStreet: 'Đường phố', bgSnow: 'Đồng tuyết', bgSite: 'Công trường', bgPort: 'Bến cảng',
        copPatrol: 'Tuần Tra', copMoto: 'Mô Tô CS', copSuv: 'SUV Chặn Đầu', copVan: 'Xe Thùng', copInterceptor: 'Truy Kích', copDozer: 'Xe Ủi',
        hp: 'Máu {n}/100', stickHint: 'Kéo cần để lái · xe luôn tự chạy',
        tut1: 'Kéo cần điều khiển để lái, xe luôn tự chạy', tut2: 'Dụ xe cảnh sát tông nhau: +5 điểm mỗi xe nổ',
        tut3: 'Bị tông hoặc dính bom: −50 máu. Hết máu là thua', tut4: 'Hộp y tế +50 · tăng tốc 2 giây · thùng bom rải 3 quả',
        tut5: '+1 điểm mỗi giây sống sót', tut6: 'Tông vào đuôi xe CS: xe CS nổ, không mất máu', tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        boom: 'BÙM! +{n}', plusHp: '+50 máu', boost: 'TĂNG TỐC!', shield: 'KHIÊN HẤT TUNG!', bombs: 'Bom ×3', newCop: 'Có {name}!', devBack: 'Chế độ dev: không thua',
        caught: 'BỊ BẮT RỒI!', byCop: 'Xe {name} tông lần 2', byBomb: 'Dính bom', trialOver: 'HẾT VÁN CHƠI THỬ',
        rowAlive: 'Sống sót {n} giây', rowKills: 'Xe cảnh sát nổ ×{n}',
        newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục', rank: 'Hạng tạm thời (3 ngày)',
        changePick: 'Đổi xe', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', watchAd: 'Xem QC',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag on the lower half to steer',
        title: 'HOT PURSUIT', tagline: 'Dodge the police, make them crash!', play: 'Play', howTo: 'How to play',
        best: 'Best:', chipCar: 'Car:', chipBg: 'Place:',
        carPickup: 'Pickup', carConvert: 'Convertible', carBocat: 'Dune Buggy', carDuarung: 'Rally',
        bgDesert: 'Desert', bgBeach: 'Beach', bgStreet: 'City', bgSnow: 'Snowfield', bgSite: 'Building site', bgPort: 'Harbour',
        copPatrol: 'Patrol', copMoto: 'Police bike', copSuv: 'Blocker SUV', copVan: 'Van', copInterceptor: 'Interceptor', copDozer: 'Dozer',
        hp: 'HP {n}/100', stickHint: 'Drag the stick to steer · the car keeps driving',
        tut1: 'Drag the stick to steer, the car keeps driving', tut2: 'Make police cars crash: +5 for each one',
        tut3: 'Hit or bombed: −50 HP. No HP left: game over', tut4: 'Med kit +50 · 2 s speed boost · crate drops 3 bombs',
        tut5: '+1 point every second you survive', tut6: 'Ram a police car from behind: it blows up', tapToStart: 'TAP TO START',
        boom: 'BOOM! +{n}', plusHp: '+50 HP', boost: 'BOOST!', shield: 'RAM SHIELD!', bombs: 'Bombs ×3', newCop: '{name} incoming!', devBack: 'Dev mode: no game over',
        caught: 'BUSTED!', byCop: 'Second hit by the {name}', byBomb: 'Hit by a bomb', trialOver: 'TRIAL OVER',
        rowAlive: 'Survived {n} s', rowKills: 'Police cars wrecked ×{n}',
        newBest: 'New best!', bestLine: 'Best', rank: 'Temporary rank (3 days)',
        changePick: 'Change car', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', watchAd: 'Watch ad',
    },
};
const MUSIC_VOL = 0.16;   // the file is mastered louder than the other games' loops
const SOUNDS = ['siren', 'boom', 'hit', 'pickup', 'boost', 'drop', 'bump', 'button', 'lose'] as const;
type SoundName = typeof SOUNDS[number];
const SIREN_VOL = 0.35;

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'bold' | 'semi';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, bold: null, semi: null };
const FONT_FILES: Record<FontKind, string> = { display: 'fonts/Anton-Regular', bold: 'fonts/Saira-Bold', semi: 'fonts/Saira-SemiBold' };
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
function makeText(parent: Node, s: string, size: number, c: string, width = 0, kind: FontKind = 'bold'): Label {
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
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pick = <X>(a: X[]): X => a[Math.floor(Math.random() * a.length)];
function angDiff(a: number, b: number): number {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}
/** Small deterministic RNG (one per ground cell). */
function mulberry(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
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

// ---------------------------------------------------------------- vector pen (canvas drawings, SVG units, y down)

type PathCmd = (string | number)[];
class Pen {
    constructor(readonly g: Graphics, readonly k: number, private readonly cx: number, private readonly cy: number) {
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    }
    X(x: number): number { return (x - this.cx) * this.k; }
    Y(y: number): number { return (this.cy - y) * this.k; }
    private trace(c: PathCmd): void {
        const g = this.g;
        let i = 0;
        while (i < c.length) {
            const op = c[i++];
            if (op === 'M') { g.moveTo(this.X(c[i] as number), this.Y(c[i + 1] as number)); i += 2; }
            else if (op === 'L') { g.lineTo(this.X(c[i] as number), this.Y(c[i + 1] as number)); i += 2; }
            else if (op === 'Q') {
                g.quadraticCurveTo(this.X(c[i] as number), this.Y(c[i + 1] as number), this.X(c[i + 2] as number), this.Y(c[i + 3] as number));
                i += 4;
            } else if (op === 'Z') g.close();
        }
    }
    path(c: PathCmd, fill: string, stroke = true, lw = 3): void {
        const g = this.g;
        if (fill) { g.fillColor = col(fill); this.trace(c); g.fill(); }
        if (stroke) { g.lineWidth = lw * this.k; g.strokeColor = col(INK); this.trace(c); g.stroke(); }
    }
    lines(c: PathCmd, color: string, lw: number): void {
        this.g.lineWidth = lw * this.k; this.g.strokeColor = col(color); this.trace(c); this.g.stroke();
    }
    rect(x: number, y: number, w: number, h: number, r: number, fill: string, stroke = true, lw = 3): void {
        const g = this.g, k = this.k;
        const draw = () => { if (r > 0) g.roundRect(this.X(x), this.Y(y + h), w * k, h * k, r * k); else g.rect(this.X(x), this.Y(y + h), w * k, h * k); };
        if (fill) { g.fillColor = col(fill); draw(); g.fill(); }
        if (stroke) { g.lineWidth = lw * k; g.strokeColor = col(INK); draw(); g.stroke(); }
    }
    circ(x: number, y: number, r: number, fill: string, stroke = true, lw = 3): void {
        const g = this.g;
        if (fill) { g.fillColor = col(fill); g.circle(this.X(x), this.Y(y), r * this.k); g.fill(); }
        if (stroke) { g.lineWidth = lw * this.k; g.strokeColor = col(INK); g.circle(this.X(x), this.Y(y), r * this.k); g.stroke(); }
    }
    ell(x: number, y: number, rx: number, ry: number, fill: string): void {
        this.g.fillColor = col(fill); this.g.ellipse(this.X(x), this.Y(y), rx * this.k, ry * this.k); this.g.fill();
    }
}

// ---------------------------------------------------------------- player cars (canvas board A, 80 x 150 units, nose up)

type CarId = 'pickup' | 'convert' | 'bocat' | 'duarung';
const CAR_IDS: CarId[] = ['pickup', 'convert', 'bocat', 'duarung'];   // order chosen by the user 2026-12-24
/** The first 2 cars are open (user 2026-12-05 rule); bocat + duarung open with 1 rewarded ad each (ids in storage key KEY_CARS). */
const FREE_CARS: CarId[] = ['pickup', 'convert'];
const KEY_CARS = 'cars';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)
const SHADOW = '#00000040';
/** treads: visible outer strip of each tyre [x0, x1, y0, y1] (drawing units) where the rolling tread lines are drawn. */
const CARS: Record<CarId, { nameKey: string; wid: number; len: number; treads: number[][]; draw: (p: Pen) => void }> = {
    pickup: {
        nameKey: 'carPickup', wid: 58, len: 140,
        treads: [[4.5, 9.5, 25, 45], [70.5, 75.5, 25, 45], [4.5, 9.5, 107, 127], [70.5, 75.5, 107, 127]],
        draw: (p) => {
            p.ell(43, 80, 34, 70, SHADOW);
            p.rect(3, 22, 10, 26, 3, WHEEL); p.rect(67, 22, 10, 26, 3, WHEEL); p.rect(3, 104, 10, 26, 3, WHEEL); p.rect(67, 104, 10, 26, 3, WHEEL);
            p.rect(11, 6, 58, 140, 12, '#2A9D8F');
            p.path(['M', 17, 30, 'L', 63, 30, 'L', 59, 44, 'L', 21, 44, 'Z'], GLASS);
            p.rect(19, 44, 42, 28, 5, '#23877B');
            p.rect(17, 80, 46, 60, 4, '#1C6F65');
            p.rect(21, 86, 18, 18, 2, '#C98B4E'); p.rect(41, 96, 18, 18, 2, '#C98B4E'); p.rect(23, 116, 18, 18, 2, '#B57A40');
            p.rect(17, 8, 46, 5, 2, '#D9DDE3', false);
            p.ell(21, 16, 5, 3, '#FFE27A'); p.ell(59, 16, 5, 3, '#FFE27A');
        },
    },
    // convert + mini redrawn 2026-12-05 (user: they looked bad; design art-src/game-15/cars_redesign.png, approved)
    convert: {
        nameKey: 'carConvert', wid: 56, len: 140,
        treads: [[4.5, 10, 29, 47], [70, 75.5, 29, 47], [4.5, 10, 107, 127], [70, 75.5, 107, 127]],
        draw: (p) => {
            // yellow roadster: pinched waist, darker centre stripe on the hood, open cabin with 2 orange bucket seats,
            // steering wheel, chrome roll bar, rear deck line, black spoiler
            p.ell(43, 80, 34, 70, SHADOW);
            p.rect(3, 26, 10, 24, 3, WHEEL); p.rect(67, 26, 10, 24, 3, WHEEL); p.rect(3, 104, 10, 26, 3, WHEEL); p.rect(67, 104, 10, 26, 3, WHEEL);
            p.path(['M', 20, 10, 'Q', 40, 2, 60, 10, 'L', 66, 34, 'Q', 70, 48, 65, 62, 'L', 68, 124, 'Q', 68, 144, 40, 146, 'Q', 12, 144, 12, 124, 'L', 15, 62, 'Q', 10, 48, 14, 34, 'Z'], YEL);
            p.rect(36, 6, 8, 44, 0, '#E8A800', false);
            p.path(['M', 17, 52, 'Q', 40, 44, 63, 52, 'L', 61, 59, 'L', 19, 59, 'Z'], '#8FD3FF');
            p.rect(18, 59, 44, 46, 9, '#3B2A22');
            p.rect(21, 70, 17, 20, 6, '#F28C28'); p.rect(42, 70, 17, 20, 6, '#F28C28');
            p.rect(22, 88, 15, 10, 4, '#B85A1C'); p.rect(43, 88, 15, 10, 4, '#B85A1C');
            p.circ(29.5, 65, 4.5, '', true, 2.5);
            p.rect(16, 100, 48, 6, 3, '#D9DDE3');
            p.lines(['M', 20, 118, 'L', 60, 118], '#E8A800', 3);
            p.rect(9, 136, 62, 8, 3, INK);
            p.ell(23, 15, 5.5, 3.5, '#FFE27A'); p.ell(57, 15, 5.5, 3.5, '#FFE27A');
        },
    },
    // bocat + duarung added 2026-12-24 (user picked them from art-src/game-15/cars_new.png; Tia Chớp + Mini Cổ removed)
    bocat: {
        nameKey: 'carBocat', wid: 62, len: 146,
        treads: [[2, 11, 23, 47], [69, 78, 23, 47], [2, 12, 101, 129], [68, 78, 101, 129]],
        draw: (p) => {
            // dune buggy: blue open frame, big knobby tyres, light bar, roll cage, 2 orange seats,
            // open engine at the back, spare tyre
            const B = '#2F7DFF', BD = '#1F5BC4';
            p.ell(43, 80, 37, 72, SHADOW);
            p.rect(0, 20, 13, 30, 4, WHEEL); p.rect(67, 20, 13, 30, 4, WHEEL); p.rect(0, 98, 14, 34, 4, WHEEL); p.rect(66, 98, 14, 34, 4, WHEEL);
            p.lines(['M', 4, 26, 'L', 9, 26, 'M', 4, 34, 'L', 9, 34, 'M', 4, 42, 'L', 9, 42, 'M', 71, 26, 'L', 76, 26, 'M', 71, 34, 'L', 76, 34, 'M', 71, 42, 'L', 76, 42], '#3A3F4C', 2.5);
            p.rect(19, 0, 42, 7, 3, INK);
            for (const x of [25, 35, 45, 55]) p.circ(x, 3.5, 2.6, '#FFE27A', false);
            p.path(['M', 20, 10, 'Q', 40, 4, 60, 10, 'L', 64, 42, 'L', 16, 42, 'Z'], B);
            p.rect(30, 15, 20, 16, 3, BD);
            p.rect(14, 42, 52, 56, 7, '#2C303B');
            p.lines(['M', 17, 44, 'L', 17, 96, 'M', 63, 44, 'L', 63, 96, 'M', 17, 46, 'L', 63, 46, 'M', 17, 94, 'L', 63, 94, 'M', 17, 70, 'L', 63, 70], '#D9DDE3', 4.5);
            p.rect(21, 52, 16, 24, 6, '#F28C28'); p.rect(43, 52, 16, 24, 6, '#F28C28');
            p.rect(22, 72, 14, 8, 3, '#B85A1C'); p.rect(44, 72, 14, 8, 3, '#B85A1C');
            p.circ(29, 50, 4.5, '', true, 2.5);
            p.rect(16, 96, 48, 34, 6, BD);
            p.rect(25, 100, 30, 22, 4, '#8D94A1');
            p.lines(['M', 31, 103, 'L', 31, 119, 'M', 37, 103, 'L', 37, 119, 'M', 43, 103, 'L', 43, 119, 'M', 49, 103, 'L', 49, 119], '#D9DDE3', 2.5);
            p.circ(40, 138, 11, WHEEL); p.circ(40, 138, 5, '#8D94A1');
            p.rect(17, 124, 6, 5, 2, RED); p.rect(57, 124, 6, 5, 2, RED);
        },
    },
    duarung: {
        nameKey: 'carDuarung', wid: 56, len: 136,
        treads: [[5.5, 10.5, 27, 45], [69.5, 74.5, 27, 45], [5.5, 10.5, 105, 125], [69.5, 74.5, 105, 125]],
        draw: (p) => {
            // rally hatchback: orange, white diagonal hood stripe, roof pod with 4 lights, number 7, roof rack, mud flaps
            const B = ORANGE, BD = '#E0850A';
            p.ell(43, 80, 34, 70, SHADOW);
            p.rect(4, 24, 10, 24, 3, WHEEL); p.rect(66, 24, 10, 24, 3, WHEEL); p.rect(4, 102, 10, 26, 3, WHEEL); p.rect(66, 102, 10, 26, 3, WHEEL);
            p.rect(12, 8, 56, 136, 14, B);
            p.path(['M', 14, 34, 'L', 52, 9, 'L', 63, 9, 'L', 18, 40, 'Z'], CREAM, false);
            p.rect(30, 16, 20, 9, 3, INK);
            p.path(['M', 18, 42, 'Q', 40, 36, 62, 42, 'L', 59, 54, 'L', 21, 54, 'Z'], GLASS);
            p.rect(18, 54, 44, 54, 7, BD);
            p.rect(18, 54, 44, 11, 3, INK);
            for (const x of [25, 35, 45, 55]) p.circ(x, 59.5, 3.6, '#FFE27A', false);
            p.lines(['M', 22, 70, 'L', 58, 70, 'M', 22, 102, 'L', 58, 102], '#8D94A1', 3);
            p.circ(40, 86, 10, '#FFFFFF');
            p.lines(['M', 35.5, 81, 'L', 44.5, 81, 'L', 38.5, 92], INK, 3.5);
            p.path(['M', 21, 108, 'L', 59, 108, 'L', 57, 118, 'L', 23, 118, 'Z'], GLASS);
            p.circ(9, 50, 3.5, B); p.circ(71, 50, 3.5, B);
            p.rect(16, 130, 8, 6, 2, RED); p.rect(56, 130, 8, 6, 2, RED);
            p.rect(9, 132, 7, 12, 2, INK); p.rect(64, 132, 7, 12, 2, INK);
            p.ell(23, 13, 5.5, 3.5, '#FFE27A'); p.ell(57, 13, 5.5, 3.5, '#FFE27A');
        },
    },
};

// ---------------------------------------------------------------- police cars (canvas board B)

const COPS: Record<CopId, CopSpec> = {
    patrol: {
        id: 'patrol', nameKey: 'copPatrol', speed: 1.05, turn: 2.2, grip: 8, from: 0, weight: 4,
        bw: 80, bh: 150, wid: 58, len: 140, glow: [31, 76, 49, 76],
        draw: (p) => {
            p.ell(43, 80, 34, 70, SHADOW);
            p.rect(4, 24, 9, 24, 3, WHEEL); p.rect(67, 24, 9, 24, 3, WHEEL); p.rect(4, 102, 9, 24, 3, WHEEL); p.rect(67, 102, 9, 24, 3, WHEEL);
            p.rect(11, 6, 58, 140, 16, POL_W);
            p.rect(11, 56, 10, 50, 0, POL_B); p.rect(59, 56, 10, 50, 0, POL_B);
            p.path(['M', 18, 42, 'Q', 40, 34, 62, 42, 'L', 58, 56, 'L', 22, 56, 'Z'], GLASS);
            p.rect(23, 56, 34, 44, 6, '#E3E7EE');
            p.path(['M', 22, 100, 'L', 58, 100, 'L', 61, 112, 'L', 19, 112, 'Z'], GLASS);
            p.rect(22, 72, 18, 9, 2, RED); p.rect(40, 72, 18, 9, 2, BLUE);
        },
    },
    moto: {
        id: 'moto', nameKey: 'copMoto', speed: 1.15, turn: 3.0, grip: 10, from: 30, weight: 3,
        bw: 40, bh: 94, wid: 22, len: 86, glow: [16, 70, 24, 70],
        draw: (p) => {
            p.ell(22, 50, 14, 42, SHADOW);
            p.rect(15, 4, 10, 20, 4, WHEEL); p.rect(15, 70, 10, 20, 4, WHEEL);
            p.rect(11, 18, 18, 58, 8, POL_B);
            p.lines(['M', 4, 26, 'L', 36, 26], INK, 4);
            p.path(['M', 9, 46, 'Q', 9, 33, 20, 33, 'Q', 31, 33, 31, 46, 'Q', 31, 59, 20, 59, 'Q', 9, 59, 9, 46, 'Z'], POL_W);
            p.rect(14, 66, 12, 8, 2, POL_W);
            p.rect(13, 40, 14, 5, 2, GLASS, false);
            p.rect(12, 68, 8, 5, 0, RED, false); p.rect(20, 68, 8, 5, 0, BLUE, false);
        },
    },
    suv: {
        id: 'suv', nameKey: 'copSuv', speed: 1.0, turn: 2.2, grip: 8, from: 60, weight: 3,
        bw: 84, bh: 152, wid: 62, len: 146, glow: [32, 53, 52, 53],
        draw: (p) => {
            p.ell(45, 80, 36, 70, SHADOW);
            p.rect(3, 22, 11, 26, 3, WHEEL); p.rect(70, 22, 11, 26, 3, WHEEL); p.rect(3, 104, 11, 26, 3, WHEEL); p.rect(70, 104, 11, 26, 3, WHEEL);
            p.rect(11, 6, 62, 142, 10, '#23262E');
            p.rect(11, 52, 10, 56, 0, POL_W); p.rect(63, 52, 10, 56, 0, POL_W);
            p.path(['M', 18, 30, 'L', 66, 30, 'L', 62, 44, 'L', 22, 44, 'Z'], GLASS);
            p.rect(22, 44, 40, 72, 5, '#30343E');
            p.lines(['M', 22, 66, 'L', 62, 66, 'M', 22, 92, 'L', 62, 92], INK, 3);
            p.rect(22, 48, 20, 10, 2, RED); p.rect(42, 48, 20, 10, 2, BLUE);
            p.rect(15, 2, 54, 8, 2, '#6B7280');
        },
    },
    van: {
        id: 'van', nameKey: 'copVan', speed: 0.95, turn: 1.5, grip: 7, from: 90, weight: 2,
        bw: 84, bh: 166, wid: 62, len: 158, glow: [31, 45, 53, 45],
        draw: (p) => {
            p.ell(45, 88, 36, 78, SHADOW);
            p.rect(3, 20, 11, 26, 3, WHEEL); p.rect(70, 20, 11, 26, 3, WHEEL); p.rect(3, 118, 11, 26, 3, WHEEL); p.rect(70, 118, 11, 26, 3, WHEEL);
            p.rect(11, 4, 62, 158, 10, '#26355E');
            p.path(['M', 17, 14, 'L', 67, 14, 'L', 64, 30, 'L', 20, 30, 'Z'], GLASS);
            p.rect(18, 38, 48, 116, 4, '#2E4170');
            p.rect(28, 70, 28, 28, 4, '#3A4F86');
            p.rect(18, 122, 48, 6, 0, POL_W);
            p.rect(20, 40, 22, 10, 2, RED); p.rect(42, 40, 22, 10, 2, BLUE);
        },
    },
    interceptor: {
        id: 'interceptor', nameKey: 'copInterceptor', speed: 1.25, turn: 1.4, grip: 2.2, from: 120, weight: 2,
        bw: 80, bh: 150, wid: 56, len: 142, glow: [31, 81, 49, 81],
        draw: (p) => {
            p.ell(43, 80, 34, 70, SHADOW);
            p.rect(4, 28, 9, 24, 3, WHEEL); p.rect(67, 28, 9, 24, 3, WHEEL); p.rect(4, 102, 9, 26, 3, WHEEL); p.rect(67, 102, 9, 26, 3, WHEEL);
            p.path(['M', 22, 6, 'Q', 40, 0, 58, 6, 'L', 67, 42, 'L', 68, 124, 'Q', 68, 144, 40, 145, 'Q', 12, 144, 12, 124, 'L', 13, 42, 'Z'], POL_W);
            p.path(['M', 22, 6, 'Q', 40, 0, 58, 6, 'L', 67, 42, 'L', 13, 42, 'Z'], INK);
            p.path(['M', 18, 50, 'Q', 40, 42, 62, 50, 'L', 57, 66, 'L', 23, 66, 'Z'], GLASS);
            p.rect(23, 66, 34, 34, 6, '#E3E7EE');
            p.path(['M', 23, 100, 'L', 57, 100, 'L', 61, 112, 'L', 19, 112, 'Z'], GLASS);
            p.rect(23, 78, 17, 7, 2, RED); p.rect(40, 78, 17, 7, 2, BLUE);
            p.ell(25, 11, 5, 3, '#FFE27A'); p.ell(55, 11, 5, 3, '#FFE27A');
        },
    },
    dozer: {
        id: 'dozer', nameKey: 'copDozer', speed: 0.9, turn: 0.9, grip: 6, from: 150, weight: 1,
        bw: 88, bh: 172, wid: 66, len: 164, glow: [33, 53, 55, 53],
        draw: (p) => {
            p.ell(47, 92, 38, 78, SHADOW);
            p.rect(4, 30, 12, 28, 3, WHEEL); p.rect(72, 30, 12, 28, 3, WHEEL); p.rect(4, 118, 12, 30, 3, WHEEL); p.rect(72, 118, 12, 30, 3, WHEEL);
            p.path(['M', 4, 4, 'L', 84, 4, 'L', 80, 20, 'L', 8, 20, 'Z'], YEL);
            p.lines(['M', 14, 6, 'L', 22, 18, 'M', 30, 6, 'L', 38, 18, 'M', 46, 6, 'L', 54, 18, 'M', 62, 6, 'L', 70, 18], INK, 4);
            p.rect(13, 20, 62, 46, 6, POL_B);
            p.path(['M', 19, 30, 'L', 69, 30, 'L', 66, 42, 'L', 22, 42, 'Z'], GLASS);
            p.rect(13, 70, 62, 96, 6, '#6B7280');
            p.lines(['M', 13, 102, 'L', 75, 102, 'M', 13, 134, 'L', 75, 134], INK, 3);
            p.rect(22, 48, 22, 10, 2, RED); p.rect(44, 48, 22, 10, 2, BLUE);
        },
    },
};

/**
 * Real police speed (share of the player's speed): the table value −10 %, but never slower than the player
 * (user 2026-12-01). Result: Patrol 1.0, Bike 1.035, SUV 1.0, Van 1.0, Interceptor 1.125, Dozer 1.0.
 */
const COP_SPEED_SCALE = 0.9;
function copSpeed(s: CopSpec): number { return Math.max(1, s.speed * COP_SPEED_SCALE); }

/** Draws one vehicle into a new child node (centred on the drawing box). */
function vehicleNode(parent: Node, bw: number, bh: number, k: number, draw: (p: Pen) => void): Node {
    const n = makeNode('veh', parent, bw * k, bh * k);
    draw(new Pen(n.addComponent(Graphics), k, bw / 2, bh / 2));
    return n;
}

// ---------------------------------------------------------------- places (canvas board G)

type BgId = 'desert' | 'beach' | 'street' | 'snow' | 'site' | 'port';
const BG_IDS: BgId[] = ['desert', 'beach', 'street', 'snow', 'site', 'port'];
/** Tyre-track colour per place (alpha added when drawing). */
const TRACK: Record<BgId, string> = {
    desert: '#7A5A2E', beach: '#8A6E3E', street: '#15161A', snow: '#7F93AA', site: '#3E3020', port: '#16181C',
};
const BG: Record<BgId, { nameKey: string; ground: string; patch: string }> = {
    desert: { nameKey: 'bgDesert', ground: '#E9C27A', patch: '#D9AE62' },
    beach: { nameKey: 'bgBeach', ground: '#F3DDA6', patch: '#E8CC8C' },
    street: { nameKey: 'bgStreet', ground: '#4A4E57', patch: '#555A64' },
    snow: { nameKey: 'bgSnow', ground: '#EEF4FA', patch: '#D3E2F0' },
    site: { nameKey: 'bgSite', ground: '#B98A5E', patch: '#A3784E' },
    port: { nameKey: 'bgPort', ground: '#7C8594', patch: '#727B89' },
};

/** Hard obstacle on the ground: circle (r) or box (hw, hh). Bulldozer flattens the small round ones. */
interface Obs { x: number; y: number; r: number; hw: number; hh: number; box: boolean; node: Node | null; alive: boolean; flat: boolean }
interface Cell { i: number; j: number; node: Node; obs: Obs[] }
/** Numeric map key of ground cell (i, j): no string building in the per-frame obstacle checks. */
function cellKey(i: number, j: number): number { return (i + 32768) * 65536 + (j + 32768); }

// ---------------------------------------------------------------- game objects

interface Body { x: number; y: number; h: number; r: number; d: number }
interface Cop extends Body { spec: CopSpec; node: Node; va: number; age: number; lights: UIOpacity[]; stun: number }
interface Bomb { x: number; y: number; t: number; node: Node; fuse: Graphics; glow: UIOpacity; armed: boolean }
type ItemKind = 'health' | 'crate' | 'boost' | 'shield';
interface Item { kind: ItemKind; x: number; y: number; t: number; node: Node }
function itemLife(k: ItemKind): number {
    return k === 'health' ? T.healthLife : k === 'boost' ? T.boostLife : k === 'shield' ? T.shieldLife : T.crateLife;
}
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

/** Drives RuotDuoi.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game15RuotDuoiTicker')
export class Game15RuotDuoiTicker extends Component {
    owner: RuotDuoi | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

export class RuotDuoi implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly k: number;
    private readonly ticker: Game15RuotDuoiTicker;
    private readonly audio: AudioSource;
    private readonly sirenAudio: AudioSource;
    private readonly music: AudioSource;
    private musicOn: boolean; private musicPlaying = false;
    private sirenOn = false;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private lang: string;
    private readonly god: boolean;
    private readonly cfg = {
        start: devNum('rdStart', 0, 0, 600),
        bg: devStr('rdBg', BG_IDS) as BgId | null,
        car: devStr('rdCar', CAR_IDS) as CarId | null,
        only: devStr('rdOnly', COP_IDS) as CopId | null,
        speed: devNum('rdSpeed', T.speed, 60, 600),
        shieldFrom: devNum('rdShieldFrom', T.shieldFrom, 0, 2000),   // test: ?rdShieldFrom=0
        max: devNum('rdMax', T.copsMax, 1, 30),
    };
    private carId: CarId = 'pickup';
    private bg: BgId = 'desert';
    private seed = 1;

    // nodes
    private groundG!: Graphics;
    private world!: Node;
    private layers!: { cells: Node; marks: Node; items: Node; obs: Node; cars: Node; fx: Node };
    private playerNode: Node | null = null;
    private playerOp: UIOpacity | null = null;
    private arrows: { n: Node; op: UIOpacity }[] = [];
    private screenFx!: Node;
    private hud!: Node;
    private hudOp!: UIOpacity;
    private scoreLabel!: Label;
    private timeLabel!: Label;
    private hpLabel!: Label;
    private hpG!: Graphics;
    private knob!: Node;
    private stickHint!: UIOpacity;
    private overlay: Node | null = null;

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private cells = new Map<number, Cell>();
    private player: Body = { x: 0, y: 0, h: 0, r: 10, d: 10 };
    private camX = 0; private camY = 0;
    private target = 0;           // heading asked by the stick
    private slowT = 0;
    private boostT = 0;          // speed boost time left
    private boostItemT = 0;      // next boost item
    private treadPhase = 0;
    private treadPen: Pen | null = null;
    private flamePen: Pen | null = null;
    private shieldT = 0;         // ram shield time left
    private shieldItemT = 0;     // next shield item (counts only from 200 points)
    private shieldPen: Pen | null = null;
    private hp = T.hpMax;
    private invT = 0;
    private bumpCd = 0;
    private cops: Cop[] = [];
    private bombs: Bomb[] = [];
    private items: Item[] = [];
    private drops: number[] = [];   // pending bomb drop timers
    private spawnT = 0;
    private respawnBlock = 0;
    private healthT = 0;
    private crateT = 0;
    private playT = 0;
    private clock = 0;              // difficulty clock (playT + ?rdStart)
    private kills = 0;
    private hits = 0;
    private pickups = 0;
    private stickMoves = 0;
    private maxCops = 0;
    private unlockedTypes = 0;
    private lastHit: 'cop' | 'bomb' = 'cop';
    private lastHitName = '';
    private crashT = 0;
    private joyId: number | null = null;
    private joy = new Vec2(0, 0);
    private keys = { l: false, r: false, u: false, d: false };
    private lastOutcome: RoundOutcome | null = null;
    private shownScore = -1;
    private shownTime = '';
    private shownHp = -1;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.k = T.carK * this.U;
        this.lang = ctx.info.lang;
        this.sfxOn = ctx.audio.sfx;
        this.god = devNum('rdGod', 0, 0, 1) > 0 || ctx.info.devMode;
        this.audio = ctx.root.addComponent(AudioSource);
        const sn = new Node('sirenAudio');
        ctx.root.addChild(sn);
        this.sirenAudio = sn.addComponent(AudioSource);
        this.sirenAudio.loop = true;
        this.sirenAudio.playOnAwake = false;
        this.sirenAudio.volume = 0;
        this.musicOn = ctx.audio.music;
        const mn = new Node('musicAudio');
        ctx.root.addChild(mn);
        this.music = mn.addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game15RuotDuoiTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic();
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            if (this.phase === 'loading') this.toStart();
        });
    }
    pause(): void { this.paused = true; this.updateSiren(); this.updateMusic(); }
    resume(): void { this.paused = false; this.releaseStick(); this.updateSiren(); this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateSiren(); this.updateMusic(); }
    onLanguageChanged(lang?: string): void {
        if (lang) this.lang = lang;
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.shownHp = -1;
        this.updateHud();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.sirenAudio.stop();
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
        this.groundG = makeNode('ground', root, W, H).addComponent(Graphics);
        this.world = makeNode('world', root, W, H);
        this.layers = {
            cells: makeNode('cells', this.world), marks: makeNode('marks', this.world), items: makeNode('items', this.world),
            obs: makeNode('obs', this.world), cars: makeNode('cars', this.world), fx: makeNode('worldFx', this.world),
        };
        // off-screen police arrows
        const arrowLayer = makeNode('arrows', root, W, H);
        for (let i = 0; i < 30; i++) {
            const n = makeNode('arrow', arrowLayer, 24 * U, 24 * U);
            const g = n.addComponent(Graphics);
            g.lineJoin = Graphics.LineJoin.ROUND;
            g.fillColor = col(RED); g.lineWidth = 2.5 * U; g.strokeColor = col(INK);
            g.moveTo(0, 11 * U); g.lineTo(-10 * U, -7 * U); g.lineTo(10 * U, -7 * U); g.close(); g.fill();
            g.moveTo(0, 11 * U); g.lineTo(-10 * U, -7 * U); g.lineTo(10 * U, -7 * U); g.close(); g.stroke();
            const op = n.addComponent(UIOpacity); op.opacity = 0;
            this.arrows.push({ n, op });
        }
        this.screenFx = makeNode('fx', root, W, H);
        // touch: the lower half of the screen drives the stick
        const touch = makeNode('touch', root, W, H);
        const ut = touch.getComponent(UITransform)!;
        const local = (e: EventTouch): Vec3 => {
            const p = e.getUILocation();
            return ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            const first = !!this.waitN;
            if (first) { if (this.paused) return; this.endWait(); }
            if (this.joyId !== null) return;
            const p = local(e);
            if (p.y > 0) return;
            this.joyId = e.getID();
            this.stickMoves++;
            if (!first) this.moveStick(p);      // the starting tap does not turn the car, dragging on does
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => { if (e.getID() === this.joyId) this.moveStick(local(e)); });
        const up = (e: EventTouch) => { if (e.getID() === this.joyId) this.releaseStick(); };
        touch.on(Node.EventType.TOUCH_END, up);
        touch.on(Node.EventType.TOUCH_CANCEL, up);
        this.buildHud();
    }

    private stickBase(): Vec2 { return new Vec2(0, -this.H / 2 + this.ctx.safeInsets.bottom + 118 * this.U); }

    /** HUD (canvas board C): score + timer at the top centre, HP bar top right, stick at the bottom centre. */
    private buildHud(): void {
        const { W, H, U } = this;
        const ins = this.ctx.safeInsets;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity);
        const top = H / 2 - ins.top;
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(46 * U), CREAM, 0, 'display'), 3 * U, 0);
        this.scoreLabel.node.setPosition(0, top - 40 * U);
        const pill = makeNode('timePill', this.hud, 70 * U, 20 * U);
        pill.setPosition(0, top - 80 * U);
        const pg = pill.addComponent(Graphics);
        pg.fillColor = col(INK); pg.roundRect(-34 * U, -10 * U, 68 * U, 20 * U, 10 * U); pg.fill();
        this.timeLabel = makeText(pill, '00:00', Math.round(13 * U), CREAM, 0, 'bold');
        // HP: two segments in a dark tray + label
        const hpN = makeNode('hp', this.hud, 84 * U, 22 * U);
        hpN.setPosition(W / 2 - ins.right - 16 * U - 42 * U, top - 24 * U);
        this.hpG = hpN.addComponent(Graphics);
        this.hpLabel = outlined(makeText(this.hud, '', Math.round(12 * U), CREAM, 0, 'bold'), 2 * U, 0);
        this.hpLabel.node.setPosition(W / 2 - ins.right - 16 * U - 42 * U, top - 48 * U);
        // stick
        const b = this.stickBase();
        const base = makeNode('stick', this.hud, 140 * U, 140 * U);
        base.setPosition(b.x, b.y);
        const bg = base.addComponent(Graphics);
        bg.fillColor = col('#FFF6E359'); bg.circle(0, 0, T.stickR * U); bg.fill();
        bg.lineWidth = 3 * U; bg.strokeColor = col(INK); bg.circle(0, 0, T.stickR * U); bg.stroke();
        this.knob = makeNode('knob', base, 62 * U, 62 * U);
        const kg = this.knob.addComponent(Graphics);
        kg.fillColor = col(INK); kg.circle(0, -4 * U, T.knobR * U); kg.fill();
        kg.fillColor = col(ORANGE); kg.circle(0, 0, T.knobR * U); kg.fill();
        kg.lineWidth = 3 * U; kg.strokeColor = col(INK); kg.circle(0, 0, T.knobR * U); kg.stroke();
        const hint = outlined(makeText(this.hud, this.ctx.t('stickHint'), Math.round(12 * U), CREAM, 0, 'semi'), 2 * U, 0);
        hint.node.setPosition(0, b.y - 96 * U);
        this.stickHint = hint.node.addComponent(UIOpacity);
        this.updateHud();
    }

    private updateSiren(): void {
        const want = this.sfxOn && !this.paused && this.phase === 'playing' && !this.waitN && !!this.snd.siren;
        if (want === this.sirenOn) return;
        this.sirenOn = want;
        if (want) { this.sirenAudio.clip = this.snd.siren!; this.sirenAudio.volume = 0; this.sirenAudio.play(); }
        else this.sirenAudio.stop();
    }
    /** Background music (own loop, art-src/game-15/music.py). Loaded on the side so it never delays the start screen. */
    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    /** Plays on the start / how-to screens and during a round; holds while paused, stops when the round is lost. */
    private updateMusic(): void {
        const wanted = this.musicOn && (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'playing');
        const want = wanted && !this.paused && !!this.music.clip;
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.music.play();
        else if (wanted) this.music.pause();
        else this.music.stop();
    }
    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, vol);
    }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (830 * this.U));
    }

    // ---------------------------------------------------------------- round setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.screenFx.destroyAllChildren();
        this.layers.fx.destroyAllChildren();
        this.layers.marks.destroyAllChildren();
        this.trackPrev = null; this.trackG = null; this.trackN = 0;
        this.layers.items.destroyAllChildren();
        this.layers.cars.destroyAllChildren();
        this.cells.forEach((c) => { c.node.destroy(); c.obs.forEach((o) => o.node?.destroy()); });
        this.cells.clear();
        this.cops = []; this.bombs = []; this.items = []; this.drops = [];
        this.carId = this.cfg.car ?? this.savedCar();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.bg = this.cfg.bg ?? pick(BG_IDS);
        this.seed = Math.floor(Math.random() * 1e9);
        const { W, H } = this;
        this.groundG.clear(); this.groundG.fillColor = col(BG[this.bg].ground); this.groundG.rect(-W / 2, -H / 2, W, H); this.groundG.fill();
        const spec = CARS[this.carId];
        this.playerNode = this.makePlayerNode(spec.draw);
        this.playerOp = this.playerNode.addComponent(UIOpacity);
        const r = spec.wid / 2 * this.k * 0.95;
        this.player = { x: 0, y: 0, h: 0, r, d: Math.max(0, spec.len / 2 * this.k - r) };
        this.target = 0; this.slowT = 0; this.boostT = 0; this.shieldT = 0; this.treadPhase = 0; this.hp = T.hpMax; this.invT = 0; this.bumpCd = 0;
        this.playT = 0; this.clock = this.cfg.start;
        this.kills = 0; this.hits = 0; this.pickups = 0; this.stickMoves = 0; this.maxCops = 0;
        this.unlockedTypes = COP_IDS.filter((id) => COPS[id].from <= this.clock).length;
        this.spawnT = 0.6; this.respawnBlock = 0;
        this.healthT = rnd(T.healthDelay[0], T.healthDelay[1]); this.crateT = T.crateFirst; this.boostItemT = T.boostFirst; this.shieldItemT = T.shieldDelay;
        this.crashT = 0; this.lastHit = 'cop'; this.lastHitName = '';
        this.releaseStick();
        this.ctx.root.setPosition(0, 0);
        this.placePlayer();
        this.placeCamera(1);
        this.updateCells();
        this.arrows.forEach((a) => { a.op.opacity = 0; });
        this.stickHint.opacity = 255;
        this.shownScore = -1; this.shownTime = ''; this.shownHp = -1;
        this.updateHud();
    }

    private toStart(): void {
        this.newRound();
        this.phase = 'start'; this.updateMusic();
        this.showStart();
    }
    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, this.H * 0.17);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(17, 19, 24, 225); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(ORANGE); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(30 * U), YEL, 0, 'display');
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
        if (this.playerOp) this.playerOp.opacity = 255;
        this.phase = 'playing'; this.updateMusic();
        this.showWait();
        // the first cars are already around when the round begins
        for (let i = 0; i < T.copsStart; i++) this.spawnCop(true);
    }

    // ---------------------------------------------------------------- input

    private moveStick(p: Vec3): void {
        const b = this.stickBase(), U = this.U;
        let dx = p.x - b.x, dy = p.y - b.y;
        const d = Math.hypot(dx, dy), R = T.stickR * U;
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        this.joy.set(dx, dy);
        this.knob.setPosition(dx, dy);
        if (d > T.stickDead * U) this.target = Math.atan2(dx, dy);
    }
    private releaseStick(): void {
        this.joyId = null;
        this.joy.set(0, 0);
        this.knob?.setPosition(0, 0);
    }
    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        this.setKey(e.keyCode, true);
    }
    private onKeyUp(e: EventKeyboard): void { this.setKey(e.keyCode, false); }
    private setKey(c: KeyCode, on: boolean): void {
        if (c === KeyCode.KEY_A || c === KeyCode.ARROW_LEFT) this.keys.l = on;
        else if (c === KeyCode.KEY_D || c === KeyCode.ARROW_RIGHT) this.keys.r = on;
        else if (c === KeyCode.KEY_W || c === KeyCode.ARROW_UP) this.keys.u = on;
        else if (c === KeyCode.KEY_S || c === KeyCode.ARROW_DOWN) this.keys.d = on;
        else return;
        const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), y = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
        if (x || y) { this.target = Math.atan2(x, y); if (on) this.stickMoves++; }
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        this.updateSiren();
        if (this.paused || this.phase === 'loading') return;
        if (this.phase === 'crash') {
            this.crashT -= dt;
            this.stepCops(dt);
            this.collideCops();
            this.stepBombs(dt);
            this.placeCamera(dt);
            this.updateArrows();
            if (this.crashT <= 0) this.endRound();
            return;
        }
        if (this.phase !== 'playing') return;
        if (this.waitN) { this.pulseWait(dt); return; }
        this.playT += dt; this.clock += dt;
        if (this.playT > 5) this.stickHint.opacity = Math.max(0, this.stickHint.opacity - dt * 300);
        this.stepPlayer(dt);
        this.placeCamera(dt);
        this.updateCells();
        this.stepSpawns(dt);
        this.stepCops(dt);
        this.collidePlayer();
        this.collideCops();
        this.stepBombs(dt);
        this.stepItems(dt);
        this.updateArrows();
        this.updateSirenVol();
        this.updateHud();
    }

    private stepPlayer(dt: number): void {
        const p = this.player, U = this.U;
        const d = angDiff(this.target, p.h);
        p.h += clamp(d, -T.turn * dt, T.turn * dt);
        if (this.slowT > 0) this.slowT -= dt;
        if (this.boostT > 0) this.boostT -= dt;
        const v = this.cfg.speed * U * (this.slowT > 0 ? T.bumpSlow : 1) * (this.boostT > 0 ? T.boostMul : 1);
        this.treadPhase = (this.treadPhase + v * dt / this.k * T.treadRate) % T.treadSpace;
        p.x += Math.sin(p.h) * v * dt; p.y += Math.cos(p.h) * v * dt;
        if (this.bumpCd > 0) this.bumpCd -= dt;
        // obstacles: push out and bounce
        for (const c of this.circles(p)) {
            const hit = this.obstacleAt(c.x, c.y, p.r);
            if (!hit) continue;
            p.x += hit.nx * hit.pen; p.y += hit.ny * hit.pen;
            let dx = Math.sin(p.h), dy = Math.cos(p.h);
            const dot = dx * hit.nx + dy * hit.ny;
            if (dot < 0) { dx -= 2 * dot * hit.nx; dy -= 2 * dot * hit.ny; p.h = Math.atan2(dx, dy); this.target = p.h; }
            this.slowT = T.bumpTime;
            if (this.bumpCd <= 0) { this.play('bump', 0.8); this.bumpCd = 0.25; }
            break;
        }
        // short blink after a hit (no invulnerability)
        if (this.invT > 0) {
            this.invT -= dt;
            if (this.playerOp) this.playerOp.opacity = this.invT > 0 && Math.floor(this.invT * 10) % 2 === 0 ? 90 : 255;
        }
        this.placePlayer();
        this.drawTreads();
        this.drawFlames();
        this.drawShield(dt);
        this.stepTracks(dt);
    }

    /**
     * Tyre tracks behind the player's car (user 2026-12-02): two lines from the rear wheels, darker while turning,
     * fading out after a few seconds. Segments are appended to chunk Graphics (30 per chunk) on the marks layer.
     */
    private stepTracks(dt: number): void {
        const p = this.player, U = this.U, k = this.k, spec = CARS[this.carId];
        const fx = Math.sin(p.h), fy = Math.cos(p.h), rx = fy, ry = -fx;
        const back = spec.len * 0.27 * k, side = (spec.wid / 2 + 2.5) * k;
        const bx = p.x - fx * back, by = p.y - fy * back;
        const L = { x: bx - rx * side, y: by - ry * side }, R = { x: bx + rx * side, y: by + ry * side };
        const prev = this.trackPrev;
        const turnRate = dt > 0 ? Math.abs(angDiff(p.h, this.trackH)) / dt : 0;
        this.trackH = p.h;
        if (!prev) { this.trackPrev = { L, R }; return; }
        const moved = Math.hypot(L.x - prev.L.x, L.y - prev.L.y);
        if (moved < 5 * U) return;
        if (moved > 40 * U) { this.trackPrev = { L, R }; return; }
        // the chunk may already have faded out and been destroyed (e.g. after a pause longer than its 4.5 s life)
        if (!this.trackG || !this.trackG.isValid || this.trackN >= 30) {
            const n = makeNode('tracks', this.layers.marks, 10, 10);
            this.trackG = n.addComponent(Graphics);
            this.trackG.lineCap = Graphics.LineCap.BUTT;
            this.trackN = 0;
            const op = n.addComponent(UIOpacity);
            tween(op).delay(3).to(1.5, { opacity: 0 }).call(() => n.destroy()).start();
        }
        const g = this.trackG;
        const hard = turnRate > 1.5;   // turning hard: darker skid marks
        g.lineWidth = 7 * k;
        g.strokeColor = col(TRACK[this.bg] + (hard ? '70' : '38'));
        g.moveTo(prev.L.x, prev.L.y); g.lineTo(L.x, L.y); g.stroke();
        g.moveTo(prev.R.x, prev.R.y); g.lineTo(R.x, R.y); g.stroke();
        this.trackN++;
        this.trackPrev = { L, R };
    }
    /** Player car node + 2 overlays redrawn every frame: rolling tyre treads and boost flames (user 2026-12-27). */
    private makePlayerNode(draw: (p: Pen) => void): Node {
        const n = vehicleNode(this.layers.cars, 80, 150, this.k, draw);
        this.treadPen = new Pen(makeNode('treads', n).addComponent(Graphics), this.k, 40, 75);
        this.flamePen = new Pen(makeNode('flames', n).addComponent(Graphics), this.k, 40, 75);
        this.shieldPen = new Pen(makeNode('shield', n).addComponent(Graphics), this.k, 40, 75);
        this.drawTreads();
        return n;
    }
    /** Short tread lines on the visible part of each tyre, scrolling toward the nose as the car drives. */
    private drawTreads(): void {
        const pen = this.treadPen;
        if (!pen) return;
        pen.g.clear();
        const sp = T.treadSpace, off = sp - this.treadPhase;
        const c: PathCmd = [];
        for (const [x0, x1, y0, y1] of CARS[this.carId].treads) {
            for (let y = y0 + (off % sp); y <= y1; y += sp) c.push('M', x0, y, 'L', x1, y);
        }
        if (c.length) pen.lines(c, '#4A4F5C', 2.4);
    }
    /** Two flickering flames behind the car while the boost is on (shrinking in the last 0.3 s). */
    private drawFlames(): void {
        const pen = this.flamePen;
        if (!pen) return;
        pen.g.clear();
        if (this.boostT <= 0 || this.phase !== 'playing') return;
        const rear = 75 + CARS[this.carId].len / 2 - 2;
        const fade = Math.min(1, this.boostT / 0.3);
        for (const x of [31, 49]) {
            const L = (14 + Math.random() * 10) * fade;
            pen.ell(x, rear + L / 2, 5, L / 2, ORANGE);
            pen.ell(x, rear + L * 0.35, 2.6, L * 0.33, '#FFE27A');
        }
    }
    /** Ram shield (user 2026-12-27): glowing bumper arc in front of the nose while active, blinking in the last second. */
    private drawShield(dt: number): void {
        const pen = this.shieldPen;
        if (!pen) return;
        pen.g.clear();
        if (this.shieldT > 0) this.shieldT -= dt;
        if (this.shieldT <= 0 || this.phase !== 'playing') return;
        if (this.shieldT < 1 && Math.floor(this.shieldT * 8) % 2 === 0) return;
        const bulge = -36 - Math.sin(this.playT * 14) * 3;
        pen.path(['M', -2, 20, 'Q', 40, bulge, 82, 20, 'Q', 40, 4, -2, 20, 'Z'], '#5FE0F566', false);
        pen.lines(['M', -2, 20, 'Q', 40, bulge, 82, 20], INK, 12);
        pen.lines(['M', -2, 20, 'Q', 40, bulge, 82, 20], '#5FE0F5', 7);
        pen.lines(['M', 10, 12, 'Q', 40, bulge + 10, 70, 12], '#FFFFFF', 2);
    }
    /** A police car body touches the shield zone: the box in front of the nose that the arc covers (car-local units). */
    private inShield(c: Cop): boolean {
        const p = this.player, k = this.k, sh = Math.sin(p.h), ch = Math.cos(p.h), rr = c.r / k;
        for (const q of this.circles(c)) {
            const dx = q.x - p.x, dy = q.y - p.y;
            const f = (dx * sh + dy * ch) / k, side = (dx * ch - dy * sh) / k;
            if (f > 45 && f < 83 + rr && Math.abs(side) < 42 + rr) return true;
        }
        return false;
    }
    /** Shield hit: the police car is flung away spinning, then explodes where it lands (+5 at once). */
    private fling(c: Cop): void {
        const i = this.cops.indexOf(c);
        if (i < 0) return;
        this.cops.splice(i, 1);
        const p = this.player, U = this.U;
        let nx = c.x - p.x, ny = c.y - p.y;
        const d = Math.hypot(nx, ny) || 1;
        nx = nx / d + Math.sin(p.h) * 0.6; ny = ny / d + Math.cos(p.h) * 0.6;
        const m = Math.hypot(nx, ny) || 1;
        const tx = c.x + nx / m * T.flingDist * U, ty = c.y + ny / m * T.flingDist * U;
        this.kills++;
        this.boomText(tx, ty, T.killPts);
        this.play('bump', 0.9);
        this.shake(5);
        this.respawnBlock = Math.max(this.respawnBlock, rnd(T.respawn[0], T.respawn[1]));
        const n = c.node;
        tween(n).to(0.3, { position: new Vec3(tx, ty, 0), angle: n.angle + (Math.random() < 0.5 ? 360 : -360), scale: new Vec3(1.25, 1.25, 1) }, { easing: 'quadOut' })
            .call(() => { if (n.isValid) n.destroy(); this.explosion(tx, ty, 1); }).start();
    }
    private trackPrev: { L: { x: number; y: number }; R: { x: number; y: number } } | null = null;
    private trackG: Graphics | null = null;
    private trackN = 0;
    private trackH = 0;

    private placePlayer(): void {
        const p = this.player;
        this.playerNode?.setPosition(p.x, p.y);
        if (this.playerNode) this.playerNode.angle = -p.h * 180 / Math.PI;
    }
    private placeCamera(dt: number): void {
        const p = this.player, U = this.U;
        const tx = p.x + Math.sin(p.h) * T.camAhead * U, ty = p.y + Math.cos(p.h) * T.camAhead * U - T.carScreenY * U - T.camAhead * U * 0.5;
        const a = Math.min(1, dt * 5);
        this.camX += (tx - this.camX) * a; this.camY += (ty - this.camY) * a;
        this.world.setPosition(-this.camX, -this.camY);
    }
    /** The two collision circles of a vehicle (front and back of the body). */
    private circles(b: Body): { x: number; y: number }[] {
        const sx = Math.sin(b.h) * b.d, sy = Math.cos(b.h) * b.d;
        return [{ x: b.x + sx, y: b.y + sy }, { x: b.x - sx, y: b.y - sy }];
    }
    private touching(a: Body, b: Body, extra = 0): boolean {
        const rr = a.r + b.r + extra;
        for (const p of this.circles(a)) for (const q of this.circles(b)) {
            if ((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y) < rr * rr) return true;
        }
        return false;
    }

    // ---------------------------------------------------------------- police

    private copTarget(): number {
        const k = Math.floor(this.clock / T.copsEvery);
        return Math.min(this.cfg.max, T.copsStart + k);
    }
    private stepSpawns(dt: number): void {
        // new police type every 30 s: short message
        const types = COP_IDS.filter((id) => COPS[id].from <= this.clock).length;
        if (types > this.unlockedTypes) {
            this.unlockedTypes = types;
            const spec = COPS[COP_IDS[types - 1]];
            if (!this.cfg.only) this.banner(this.ctx.t('newCop', { name: this.ctx.t(spec.nameKey) }));
        }
        if (this.respawnBlock > 0) this.respawnBlock -= dt;
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.respawnBlock <= 0 && this.cops.length < this.copTarget()) {
            this.spawnCop(false);
            this.spawnT = T.spawnGap;
        }
        this.maxCops = Math.max(this.maxCops, this.cops.length);
    }
    private pickCopType(): CopSpec {
        if (this.cfg.only) return COPS[this.cfg.only];
        const list = COP_IDS.map((id) => COPS[id]).filter((s) => s.from <= this.clock);
        let sum = 0;
        for (const s of list) sum += s.weight;
        let r = Math.random() * sum;
        for (const s of list) { r -= s.weight; if (r <= 0) return s; }
        return list[0];
    }
    /** New police car just outside the screen, mostly behind / beside the player, never straight ahead. */
    private spawnCop(first: boolean): void {
        const { U, W, H } = this;
        const spec = this.pickCopType();
        const p = this.player;
        const R = Math.hypot(W, H) / 2 + (first ? 30 : 70) * U;
        for (let tries = 0; tries < 12; tries++) {
            // first cars: behind; later: 60 % behind / beside, 40 % ahead-left or ahead-right (head-on), never dead ahead
            const rel = first || Math.random() < 0.6 ? Math.PI + rnd(-1, 1) * (first ? 1.0 : 1.6) : (Math.random() < 0.5 ? 1 : -1) * rnd(0.45, 1.5);
            const a = p.h + rel;
            const x = this.camX + Math.sin(a) * R, y = this.camY + Math.cos(a) * R;
            const r = spec.wid / 2 * this.k * 0.95;
            const body: Body = { x, y, h: Math.atan2(p.x - x, p.y - y), r, d: Math.max(0, spec.len / 2 * this.k - r) };
            if (this.obstacleAt(x, y, spec.len / 2 * this.k + 10 * U)) continue;
            if (this.cops.some((c) => this.touching(c, body, 40 * U))) continue;
            const node = vehicleNode(this.layers.cars, spec.bw, spec.bh, this.k, spec.draw);
            const lights: UIOpacity[] = [];
            [[spec.glow[0], spec.glow[1], RED], [spec.glow[2], spec.glow[3], BLUE]].forEach(([gx, gy, c]) => {
                const gn = makeNode('glow', node, 40 * U, 40 * U);
                gn.setPosition((gx as number - spec.bw / 2) * this.k, (spec.bh / 2 - (gy as number)) * this.k);
                const g = gn.addComponent(Graphics);
                g.fillColor = col((c as string) + '59'); g.circle(0, 0, 15 * U); g.fill();
                g.fillColor = col((c as string) + '80'); g.circle(0, 0, 8 * U); g.fill();
                lights.push(gn.addComponent(UIOpacity));
            });
            const cop: Cop = { ...body, spec, node, va: body.h, age: 0, lights, stun: 0 };
            this.cops.push(cop);
            this.placeCop(cop);
            return;
        }
    }
    private placeCop(c: Cop): void {
        c.node.setPosition(c.x, c.y);
        c.node.angle = -c.h * 180 / Math.PI;
    }
    private stepCops(dt: number): void {
        const p = this.player, U = this.U;
        const pv = this.cfg.speed * U;
        const far = Math.hypot(this.W, this.H) * 1.1;
        for (let i = this.cops.length - 1; i >= 0; i--) {
            const c = this.cops[i], s = c.spec;
            c.age += dt;
            if (c.stun > 0) c.stun -= dt;
            // where to go: the player (a bit ahead); the blocker SUV aims well in front of the nose
            const lead = s.id === 'suv' ? 210 * U : Math.min(140 * U, Math.hypot(p.x - c.x, p.y - c.y) * 0.3);
            const tx = p.x + Math.sin(p.h) * lead, ty = p.y + Math.cos(p.h) * lead;
            let want = this.phase === 'playing' ? Math.atan2(tx - c.x, ty - c.y) : c.h;
            // look ahead and steer around buildings / obstacles (the dozer does not care)
            if (s.id !== 'dozer') {
                const L = c.d + c.r + T.copLook * U * s.speed;
                const blocked = (a: number) => !!this.obstacleAt(c.x + Math.sin(a) * L, c.y + Math.cos(a) * L, c.r + 4 * U);
                if (blocked(want) || blocked(c.h)) {
                    const side = angDiff(want, c.h) >= 0 ? 1 : -1;
                    for (const off of [0.5, 1.0, 1.5, 2.1]) {
                        if (!blocked(c.h + side * off)) { want = c.h + side * off; break; }
                        if (!blocked(c.h - side * off)) { want = c.h - side * off; break; }
                    }
                }
            }
            c.h += clamp(angDiff(want, c.h), -s.turn * dt, s.turn * dt);
            c.va += angDiff(c.h, c.va) * Math.min(1, s.grip * dt);
            // no rear-ending: a police car right behind another one in the same direction slows down to follow it.
            // Crashes then mostly come from crossing paths, i.e. from the player's sharp turns. [Đề xuất]
            let v = pv * copSpeed(s) * (c.stun > 0 ? 0.35 : 1);
            for (const o of this.cops) {
                if (o === c) continue;
                const dx = o.x - c.x, dy = o.y - c.y, dist = Math.hypot(dx, dy);
                const gap = c.d + o.d + c.r + o.r + T.followGap * U;
                if (dist > gap || Math.abs(angDiff(o.va, c.va)) > 0.6) continue;
                if (Math.abs(angDiff(Math.atan2(dx, dy), c.va)) > 0.5) continue;
                v = Math.min(v, pv * copSpeed(o.spec) * 0.9);
            }
            c.x += Math.sin(c.va) * v * dt; c.y += Math.cos(c.va) * v * dt;
            this.placeCop(c);
            // flashing light bar
            const on = Math.floor((c.age + i * 0.13) * 4) % 2 === 0;
            c.lights[0].opacity = on ? 255 : 40; c.lights[1].opacity = on ? 40 : 255;
            // left far behind: quietly removed (a new one comes in)
            if (Math.hypot(c.x - this.camX, c.y - this.camY) > far) { c.node.destroy(); this.cops.splice(i, 1); continue; }
            // obstacles
            for (const q of this.circles(c)) {
                const hit = this.obstacleAt(q.x, q.y, c.r);
                if (!hit) continue;
                if (s.id === 'dozer' && hit.obs && !hit.obs.box) { this.flatten(hit.obs); continue; }
                this.wreck(c, true, true);
                break;
            }
        }
    }
    private collideCops(): void {
        const list = this.cops;
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const a = list[i], b = list[j];
                if (a.age < 0.4 || b.age < 0.4 || !this.touching(a, b)) continue;
                const aD = a.spec.id === 'dozer', bD = b.spec.id === 'dozer';
                const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
                let pts = 0;
                if (aD && !bD) { this.wreck(b, true, false); pts = T.killPts; }
                else if (bD && !aD) { this.wreck(a, true, false); pts = T.killPts; }
                else { this.wreck(a, true, false); this.wreck(b, true, false); pts = 2 * T.killPts; }
                if (this.phase === 'playing') this.boomText(x, y, pts);
                return;   // list changed: check again next frame
            }
        }
    }
    /** A police car explodes. scored: counts for the player. */
    private wreck(c: Cop, scored: boolean, text: boolean): void {
        const i = this.cops.indexOf(c);
        if (i < 0) return;
        this.cops.splice(i, 1);
        c.node.destroy();
        this.explosion(c.x, c.y, 1);
        if (scored && this.phase === 'playing') {
            this.kills++;
            if (text) this.boomText(c.x, c.y, T.killPts);
        }
        this.respawnBlock = Math.max(this.respawnBlock, rnd(T.respawn[0], T.respawn[1]));
    }
    /**
     * Player car touches a police car (user 2026-12-01): both bounce apart, the player loses 50 HP, the police car
     * does NOT explode. No invulnerability: another police car can hit right away. The same police car is pushed
     * back and slowed for a moment (copStun) so one touch costs 50 HP once, not every frame.
     * Exceptions: the police car touches our rear quarter -> we are not affected (2026-12-04);
     * we touch the police car's rear quarter -> the police car explodes (+5), we lose nothing (user 2026-12-06).
     */
    private collidePlayer(): void {
        const p = this.player, U = this.U;
        for (const c of this.cops) {
            if (this.shieldT > 0 && this.inShield(c)) { this.fling(c); return; }   // list changed: check again next frame
            if (!this.touching(p, c)) continue;
            if (this.copRearHit(p, c)) {
                // rammed from behind: the police car blows up, our car keeps going untouched (also while it is stunned)
                this.wreck(c, true, true);          // explosion sound + "+5" come from wreck()
                this.shake(5);
                return;   // list changed: check again next frame
            }
            if (c.stun > 0) continue;
            const rear = this.rearHit(p, c);   // measured before the push-apart / bounce
            let nx = p.x - c.x, ny = p.y - c.y;
            const d = Math.hypot(nx, ny) || 1;
            nx /= d; ny /= d;
            const push = T.bounce * U;
            if (rear) {
                // rear-ended (police car touches the rear quarter, user 2026-12-04): our car is not affected at all,
                // only the police car is knocked back (twice the push) and stunned
                c.x -= nx * push * 2; c.y -= ny * push * 2;
                let rx = Math.sin(c.va), ry = Math.cos(c.va);
                const rdot = -(rx * nx + ry * ny);
                if (rdot < 0) { rx += 2 * rdot * nx; ry += 2 * rdot * ny; c.va = Math.atan2(rx, ry); c.h = c.va; }
                c.stun = T.copStun;
                this.placeCop(c);
                this.play('bump', 0.6);
                return;
            }
            p.x += nx * push; p.y += ny * push;
            c.x -= nx * push; c.y -= ny * push;
            // player: reflect the heading if it points into the police car, slow down a moment
            let dx = Math.sin(p.h), dy = Math.cos(p.h);
            const dot = dx * nx + dy * ny;
            if (dot < 0) { dx -= 2 * dot * nx; dy -= 2 * dot * ny; p.h = Math.atan2(dx, dy); this.target = p.h; }
            this.slowT = T.bumpTime;
            // police car: knocked back the other way, stunned
            let cx = Math.sin(c.va), cy = Math.cos(c.va);
            const cdot = -(cx * nx + cy * ny);
            if (cdot < 0) { cx += 2 * cdot * nx; cy += 2 * cdot * ny; c.va = Math.atan2(cx, cy); c.h = c.va; }
            c.stun = T.copStun;
            this.placePlayer(); this.placeCop(c);
            // damage only when the police car touches the front 3/4 of our car (rear quarter: handled above)
            this.lastHit = 'cop'; this.lastHitName = this.ctx.t(c.spec.nameKey);
            this.damage();
            return;
        }
    }
    /** Contact point between two touching bodies (closest pair of their collision circles). */
    private contactPoint(p: Body, c: Body): { x: number; y: number } {
        let best = Infinity, cx = 0, cy = 0;
        for (const a of this.circles(p)) for (const b of this.circles(c)) {
            const d = Math.hypot(b.x - a.x, b.y - a.y);
            if (d < best) { best = d; const k = p.r / (p.r + c.r); cx = a.x + (b.x - a.x) * k; cy = a.y + (b.y - a.y) * k; }
        }
        return { x: cx, y: cy };
    }
    /** True when the contact point lies in the rear quarter of the player's car (before the push-apart). */
    private rearHit(p: Body, c: Body): boolean {
        const q = this.contactPoint(p, c);
        const half = CARS[this.carId].len / 2 * this.k;
        const along = (q.x - p.x) * Math.sin(p.h) + (q.y - p.y) * Math.cos(p.h);   // + towards the nose
        return along < -half / 2;
    }
    /** True when the contact point lies in the rear quarter of the police car (user 2026-12-06: ramming it from behind). */
    private copRearHit(p: Body, c: Cop): boolean {
        const q = this.contactPoint(p, c);
        const half = c.spec.len / 2 * this.k;
        const along = (q.x - c.x) * Math.sin(c.h) + (q.y - c.y) * Math.cos(c.h);   // + towards the police car's nose
        return along < -half / 2;
    }
    private damage(): void {
        this.hits++;
        this.hp -= T.hit;
        this.invT = T.hitFlash;
        this.play('hit');
        this.shake(8);
        if (this.hp <= 0) {
            if (this.god) { this.hp = T.hpMax; this.banner(this.ctx.t('devBack')); return; }
            this.hp = 0;
            this.updateHud();
            this.crash();
        }
    }

    // ---------------------------------------------------------------- bombs & items

    private stepItems(dt: number): void {
        const { U } = this;
        const p = this.player;
        // health box: only while the car has lost HP
        if (this.hp < T.hpMax && !this.items.some((it) => it.kind === 'health')) {
            this.healthT -= dt;
            if (this.healthT <= 0) { this.spawnItem('health'); this.healthT = rnd(T.healthDelay[0], T.healthDelay[1]); }
        }
        this.crateT -= dt;
        if (this.crateT <= 0) { this.spawnItem('crate'); this.crateT = rnd(T.crateEvery[0], T.crateEvery[1]); }
        // speed boost: one on the ground at a time
        if (!this.items.some((it) => it.kind === 'boost')) {
            this.boostItemT -= dt;
            if (this.boostItemT <= 0) { this.spawnItem('boost'); this.boostItemT = rnd(T.boostEvery[0], T.boostEvery[1]); }
        }
        // ram shield: from 200 points, one on the ground at a time, not while one is active
        if (this.score() >= this.cfg.shieldFrom && this.shieldT <= 0 && !this.items.some((it) => it.kind === 'shield')) {
            this.shieldItemT -= dt;
            if (this.shieldItemT <= 0) { this.spawnItem('shield'); this.shieldItemT = rnd(T.shieldEvery[0], T.shieldEvery[1]); }
        }
        for (let i = this.items.length - 1; i >= 0; i--) {
            const it = this.items[i];
            it.t -= dt;
            const life = itemLife(it.kind);
            // bob + blink during the last 3 s
            const age = life - it.t;
            it.node.setScale(1 + Math.sin(age * 5) * 0.06, 1 + Math.sin(age * 5) * 0.06, 1);
            const op = it.node.getComponent(UIOpacity)!;
            op.opacity = it.t < 3 && Math.floor(it.t * 6) % 2 === 0 ? 90 : 255;
            if (it.t <= 0) { it.node.destroy(); this.items.splice(i, 1); continue; }
            const near = this.circles(p).some((q) => Math.hypot(q.x - it.x, q.y - it.y) < p.r + T.itemR * U);
            if (!near) continue;
            this.pickups++;
            it.node.destroy(); this.items.splice(i, 1);
            this.play((it.kind === 'boost' || it.kind === 'shield') && this.snd.boost ? 'boost' : 'pickup');
            if (it.kind === 'shield') {
                this.shieldT = T.shieldTime;
                this.worldText(this.ctx.t('shield'), it.x, it.y, 22, '#5FE0F5');
            } else if (it.kind === 'boost') {
                this.boostT = T.boostTime;
                this.worldText(this.ctx.t('boost'), it.x, it.y, 22, YEL);
            } else if (it.kind === 'health') {
                this.hp = Math.min(T.hpMax, this.hp + 50);
                this.worldText(this.ctx.t('plusHp'), it.x, it.y, 22, GREEN);
            } else {
                for (let b = 0; b < T.bombsPerCrate; b++) this.drops.push(b * T.bombGap);
                this.worldText(this.ctx.t('bombs'), it.x, it.y, 20, ORANGE);
            }
        }
        // pending drops behind the car
        for (let i = this.drops.length - 1; i >= 0; i--) {
            this.drops[i] -= dt;
            if (this.drops[i] <= 0) { this.drops.splice(i, 1); this.dropBomb(); }
        }
    }
    private spawnItem(kind: ItemKind): void {
        const { U } = this;
        const p = this.player;
        for (let tries = 0; tries < 10; tries++) {
            const a = p.h + rnd(-1.6, 1.6), d = rnd(220, 320) * U;
            const x = p.x + Math.sin(a) * d, y = p.y + Math.cos(a) * d;
            if (this.obstacleAt(x, y, 34 * U)) continue;
            const n = makeNode('item', this.layers.items, 48 * U, 48 * U);
            n.setPosition(x, y);
            n.addComponent(UIOpacity);
            drawItem(n.addComponent(Graphics), kind, U);
            this.items.push({ kind, x, y, t: itemLife(kind), node: n });
            return;
        }
    }
    private dropBomb(): void {
        const { U } = this;
        const p = this.player;
        const back = p.d + p.r + 14 * U;
        const x = p.x - Math.sin(p.h) * back, y = p.y - Math.cos(p.h) * back;
        const n = makeNode('bomb', this.layers.items, 40 * U, 40 * U);
        n.setPosition(x, y);
        const glowN = makeNode('glow', n, 40 * U, 40 * U);
        const gg = glowN.addComponent(Graphics);
        gg.fillColor = col('#E6394659'); gg.circle(0, 0, 17 * U); gg.fill();
        const glow = glowN.addComponent(UIOpacity); glow.opacity = 0;
        const g = makeNode('body', n, 40 * U, 40 * U).addComponent(Graphics);
        g.lineWidth = 3 * U; g.strokeColor = col(INK);
        g.fillColor = col('#2B2B2B'); g.circle(0, -2 * U, T.bombR * U); g.fill(); g.circle(0, -2 * U, T.bombR * U); g.stroke();
        g.fillColor = col('#6B7280'); g.rect(-3 * U, 9 * U, 6 * U, 6 * U); g.fill();
        g.fillColor = col('#FFFFFF66'); g.circle(-4 * U, 2 * U, 3.5 * U); g.fill();
        const fuse = makeNode('fuse', n, 12 * U, 12 * U);
        fuse.setPosition(0, 18 * U);
        const fg = fuse.addComponent(Graphics);
        fg.fillColor = col(MUTED); fg.circle(0, 0, 3 * U); fg.fill();
        this.bombs.push({ x, y, t: 0, node: n, fuse: fg, glow, armed: false });
        this.play('drop', 0.8);
        n.setScale(0.4, 0.4, 1);
        tween(n).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }
    private stepBombs(dt: number): void {
        const { U } = this;
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            const b = this.bombs[i];
            b.t += dt;
            if (!b.armed && b.t >= T.bombArm) {
                b.armed = true;
                b.fuse.clear(); b.fuse.fillColor = col(ORANGE); b.fuse.circle(0, 0, 3.5 * U); b.fuse.fill();
            }
            if (b.armed) b.glow.opacity = Math.floor(b.t * 6) % 2 === 0 ? 255 : 110;
            if (b.t >= T.bombLife) {
                b.node.destroy(); this.bombs.splice(i, 1);
                continue;
            }
            if (!b.armed) continue;
            const trig = (body: Body) => this.circles(body).some((q) => Math.hypot(q.x - b.x, q.y - b.y) < body.r + T.bombR * U);
            const hitPlayer = this.phase === 'playing' && trig(this.player);
            const hitCop = this.cops.some((c) => trig(c));
            if (!hitPlayer && !hitCop) continue;
            this.bombs.splice(i, 1);
            this.blast(b);
        }
    }
    /** Bomb goes off: every car within the blast radius is hit. */
    private blast(b: Bomb): void {
        const { U } = this;
        b.node.destroy();
        this.explosion(b.x, b.y, 1.3);
        const R = T.blastR * U;
        const inR = (body: Body) => this.circles(body).some((q) => Math.hypot(q.x - b.x, q.y - b.y) < body.r + R);
        const victims = this.cops.filter(inR);
        victims.forEach((c) => this.wreck(c, true, false));
        if (victims.length && this.phase === 'playing') this.boomText(b.x, b.y, victims.length * T.killPts);
        if (this.phase === 'playing' && inR(this.player)) {
            this.lastHit = 'bomb';
            this.damage();
        }
    }

    // ---------------------------------------------------------------- ground cells + obstacles

    /**
     * Streams ground cells around the camera (perf 2026-12-20, "giật lag"): cells that touch the screen are built at
     * once, the look-ahead ring (0.9 cell) at most ONE per frame, nearest first, so crossing a cell border no longer
     * builds a whole row of Graphics in a single frame. Cells more than 1.3 cells off screen are removed.
     */
    private updateCells(): void {
        const C = T.cell * this.U, cx = this.camX, cy = this.camY, hw = this.W / 2, hh = this.H / 2;
        const x0 = Math.floor((cx - hw - C * 0.9) / C), x1 = Math.floor((cx + hw + C * 0.9) / C);
        const y0 = Math.floor((cy - hh - C * 0.9) / C), y1 = Math.floor((cy + hh + C * 0.9) / C);
        const sx0 = Math.floor((cx - hw) / C), sx1 = Math.floor((cx + hw) / C);
        const sy0 = Math.floor((cy - hh) / C), sy1 = Math.floor((cy + hh) / C);
        let bi = 0, bj = 0, bd = Infinity;
        for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
            const key = cellKey(i, j);
            if (this.cells.has(key)) continue;
            if (i >= sx0 && i <= sx1 && j >= sy0 && j <= sy1) { this.cells.set(key, this.makeCell(i, j)); continue; }
            const dx = (i + 0.5) * C - cx, dy = (j + 0.5) * C - cy, d = dx * dx + dy * dy;
            if (d < bd) { bd = d; bi = i; bj = j; }
        }
        if (bd < Infinity) this.cells.set(cellKey(bi, bj), this.makeCell(bi, bj));
        const rx0 = Math.floor((cx - hw - C * 1.3) / C), rx1 = Math.floor((cx + hw + C * 1.3) / C);
        const ry0 = Math.floor((cy - hh - C * 1.3) / C), ry1 = Math.floor((cy + hh + C * 1.3) / C);
        this.cells.forEach((c, key) => {
            if (c.i >= rx0 && c.i <= rx1 && c.j >= ry0 && c.j <= ry1) return;
            c.node.destroy(); c.obs.forEach((o) => o.node?.destroy());
            this.cells.delete(key);
        });
    }
    private makeCell(i: number, j: number): Cell {
        const U = this.U, C = T.cell * U;
        const rng = mulberry(this.seed ^ Math.imul(i, 73856093) ^ Math.imul(j, 19349663));
        const node = makeNode('cell', this.layers.cells, C, C);
        const ox = i * C, oy = j * C;     // cell's lower-left corner
        node.setPosition(ox, oy);
        const g = node.addComponent(Graphics);
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
        const obs: Obs[] = [];
        const clear = (x: number, y: number, r: number) => Math.hypot(x, y) > T.clearStart * U + r;
        const add = (o: Omit<Obs, 'node' | 'alive'>, draw: (g: Graphics) => void) => {
            const n = makeNode('obs', this.layers.obs, 10, 10);
            n.setPosition(o.x, o.y);
            const og = n.addComponent(Graphics);
            og.lineJoin = Graphics.LineJoin.ROUND; og.lineCap = Graphics.LineCap.ROUND;
            draw(og);
            obs.push({ ...o, node: n, alive: true });
        };
        const bg = this.bg;
        // a few small obstacles of the place inside [x0, x0 + span] x [y0, y0 + span] (round ones: the dozer flattens them)
        const scatter = (n: number, x0: number, y0: number, span: number) => {
            const kinds = OBSTACLES[bg];
            if (!kinds.length) return;
            const placed: { x: number; y: number }[] = [];
            for (let t = 0; t < n * 4 && placed.length < n; t++) {
                const x = x0 + rng() * span, y = y0 + rng() * span;
                if (bg === 'port' && rng() < 0.5) {
                    // port: a short stack of 2 containers (hard box)
                    const vert = rng() < 0.5, hw = (vert ? 22 : 46) * U, hh = (vert ? 46 : 22) * U;
                    if (!clear(x, y, 50 * U) || placed.some((q) => Math.hypot(q.x - x, q.y - y) < 110 * U)) continue;
                    placed.push({ x, y });
                    add({ x, y, r: 0, hw, hh, box: true, flat: false }, (og) => drawBlock(og, bg, hw, hh, U, rng));
                    continue;
                }
                const kind = kinds[Math.floor(rng() * kinds.length)];
                const r = OB_R[kind] * U;
                if (!clear(x, y, r) || placed.some((q) => Math.hypot(q.x - x, q.y - y) < 90 * U)) continue;
                placed.push({ x, y });
                const box = kind === 'barrier';
                add({ x, y, r, hw: box ? 36 * U : 0, hh: box ? 11 * U : 0, box, flat: !box && kind !== 'rock' }, (og) => drawObstacle(og, kind, U));
            }
        };
        if (bg !== 'street') {
            // Open ground (user 2026-12-20: dropped the 2026-12-04 "khu phố lưới" for these 5 places): no roads, no
            // houses, only the place's patches + small obstacles scattered around.
            drawOpenCell(g, bg, C, U, rng);
            scatter(1 + Math.floor(rng() * 3), ox + 24 * U, oy + 24 * U, C - 48 * U);
            return { i, j, node, obs };
        }
        // Street only: city grid (original design "ô phố bàn cờ"): each cell = a block in the middle with a road all
        // around it (T.roadW on each side, so two neighbouring cells make one wide road). Some blocks are split by a
        // narrow alley; some cells are small parks with trees. (0, 0) is always a crossroads.
        // Police steer around blocks but turn badly: lure them into a wall or into each other at a corner.
        const RW = T.roadW * U, maxHalf = C / 2 - RW - 14 * U;
        const cx = ox + C / 2, cy = oy + C / 2;
        drawGroundCell(g, bg, C, U);
        if (rng() < T.blockChance) {
            const block = (hw: number, hh: number) => (og: Graphics) => drawBlock(og, bg, hw, hh, U, rng);
            if (rng() >= T.alleyChance) {
                const hw = maxHalf * (0.84 + rng() * 0.16), hh = maxHalf * (0.84 + rng() * 0.16);
                add({ x: cx, y: cy, r: 0, hw, hh, box: true, flat: false }, block(hw, hh));
            } else {
                // two halves with a narrow alley between them (the player fits, police often clip a corner)
                const vert = rng() < 0.5, a = T.alleyW * U / 2, short = (maxHalf - a) / 2;
                for (const sgn of [-1, 1]) {
                    const x = vert ? cx + sgn * (a + short) : cx, y = vert ? cy : cy + sgn * (a + short);
                    const hw = vert ? short : maxHalf, hh = vert ? maxHalf : short;
                    add({ x, y, r: 0, hw, hh, box: true, flat: false }, block(hw, hh));
                }
            }
        } else {
            drawPlaza(g, bg, C, RW, U, rng);
            scatter(1 + Math.floor(rng() * 3), ox + RW + 24 * U, oy + RW + 24 * U, C - 2 * RW - 48 * U);
        }
        return { i, j, node, obs };
    }
    /** Nearest obstacle touching a circle: push-out normal + depth. */
    private obstacleAt(x: number, y: number, r: number): { nx: number; ny: number; pen: number; obs: Obs | null } | null {
        const C = T.cell * this.U;
        const ci = Math.floor(x / C), cj = Math.floor(y / C);
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
            const cell = this.cells.get(cellKey(i, j));
            if (!cell) continue;
            for (const o of cell.obs) {
                if (!o.alive) continue;
                let px = o.x, py = o.y, rr = r;
                if (o.box) { px = clamp(x, o.x - o.hw, o.x + o.hw); py = clamp(y, o.y - o.hh, o.y + o.hh); }
                else rr = r + o.r;
                const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
                if (d >= rr) continue;
                if (d < 1e-4) return { nx: 0, ny: 1, pen: rr, obs: o };
                return { nx: dx / d, ny: dy / d, pen: rr - d, obs: o };
            }
        }
        return null;
    }
    private flatten(o: Obs): void {
        o.alive = false;
        if (o.node) {
            const n = o.node;
            o.node = null;
            tween(n).to(0.15, { scale: new Vec3(1.3, 0.2, 1) }).call(() => n.destroy()).start();
        }
        this.play('bump', 0.6);
    }

    // ---------------------------------------------------------------- effects

    /**
     * Explosion (softer, user 2026-12-01: "hơi thô, thêm khói nhẹ"): white flash, round fireballs that swell and
     * fade, a few small sparks, then soft grey smoke puffs that drift up, grow and fade (~2 s), plus a scorch mark.
     */
    private explosion(x: number, y: number, size: number): void {
        const u = this.U, U = u * size;
        this.play('boom', 0.9);
        // scorch mark on the ground
        const mark = makeNode('scorch', this.layers.marks, 10, 10);
        mark.setPosition(x, y);
        const mg = mark.addComponent(Graphics);
        mg.fillColor = col('#2B241C55'); mg.ellipse(0, 0, 34 * U, 18 * U); mg.fill();
        mg.fillColor = col('#2B241C40'); mg.ellipse(0, 0, 22 * U, 11 * U); mg.fill();
        const mop = mark.addComponent(UIOpacity);
        tween(mop).delay(5).to(1.5, { opacity: 0 }).call(() => mark.destroy()).start();
        const fade = (n: Node, delay: number, dur: number) => {
            const op = n.addComponent(UIOpacity);
            tween(op).delay(delay).to(dur, { opacity: 0 }).call(() => n.destroy()).start();
            return op;
        };
        // smoke first (drawn under the fire)
        for (let i = 0; i < 7; i++) {
            const s = makeNode('smoke', this.layers.fx, 10, 10);
            const sg = s.addComponent(Graphics);
            const r = rnd(10, 16) * U;
            sg.fillColor = col(i % 2 ? '#7C818C' : '#9AA0AA'); sg.circle(0, 0, r); sg.fill();
            sg.fillColor = col('#C9CDD480'); sg.circle(-r * 0.3, r * 0.3, r * 0.55); sg.fill();
            const a = rnd(0, Math.PI * 2), d0 = rnd(4, 14) * U;
            s.setPosition(x + Math.cos(a) * d0, y + Math.sin(a) * d0);
            s.setScale(0.5, 0.5, 1);
            const op = s.addComponent(UIOpacity);
            op.opacity = 0;
            const t = rnd(1.6, 2.3), d1 = rnd(18, 40) * U;
            const to = new Vec3(x + Math.cos(a) * d1 + rnd(-6, 6) * U, y + Math.sin(a) * d1 + rnd(24, 44) * U, 0);
            tween(s).delay(0.08 + i * 0.03).to(t, { position: to, scale: new Vec3(rnd(1.5, 2), rnd(1.5, 2), 1) }, { easing: 'quadOut' }).start();
            tween(op).delay(0.08 + i * 0.03).to(0.15, { opacity: 170 }).delay(t * 0.35).to(t * 0.6, { opacity: 0 }).call(() => s.destroy()).start();
        }
        // flash
        const fl = makeNode('flash', this.layers.fx, 10, 10);
        fl.setPosition(x, y);
        const fg = fl.addComponent(Graphics);
        fg.fillColor = col('#FFF6E3E6'); fg.circle(0, 0, 30 * U); fg.fill();
        fl.setScale(0.3, 0.3, 1);
        tween(fl).to(0.12, { scale: new Vec3(1.4, 1.4, 1) }, { easing: 'quadOut' }).start();
        fade(fl, 0.05, 0.15);
        // fireballs
        const fire = ['#FFC93C', '#FF9F1C', '#FF6B2C', '#FFE27A', '#FF9F1C'];
        for (let i = 0; i < 5; i++) {
            const f = makeNode('fire', this.layers.fx, 10, 10);
            const g = f.addComponent(Graphics);
            const r = rnd(11, 18) * U;
            g.fillColor = col(fire[i]); g.circle(0, 0, r); g.fill();
            g.fillColor = col('#FFF6E399'); g.circle(-r * 0.25, r * 0.25, r * 0.45); g.fill();
            const a = rnd(0, Math.PI * 2), d = (i === 0 ? 0 : rnd(8, 18)) * U;
            f.setPosition(x + Math.cos(a) * d, y + Math.sin(a) * d);
            f.setScale(0.3, 0.3, 1);
            const s1 = rnd(1.1, 1.4);
            tween(f).delay(i * 0.02).to(0.18, { scale: new Vec3(s1, s1, 1) }, { easing: 'quadOut' })
                .to(0.35, { scale: new Vec3(0.5, 0.5, 1), position: new Vec3(f.position.x, f.position.y + 10 * U, 0) }, { easing: 'quadIn' }).start();
            fade(f, 0.22 + i * 0.02, 0.3);
        }
        // small sparks
        for (let i = 0; i < 6; i++) {
            const d = makeNode('spark', this.layers.fx, 10, 10);
            const dg = d.addComponent(Graphics);
            const r = rnd(2.5, 4.5) * u;
            dg.fillColor = col(i % 2 ? '#FFE27A' : '#3A3F4C'); dg.circle(0, 0, r); dg.fill();
            d.setPosition(x, y);
            const a = rnd(0, Math.PI * 2), dist = rnd(36, 70) * U;
            tween(d).to(0.4, { position: new Vec3(x + Math.cos(a) * dist, y + Math.sin(a) * dist, 0) }, { easing: 'quadOut' }).start();
            fade(d, 0.25, 0.2);
        }
        if (size >= 1) this.shake(3);
    }
    private boomText(x: number, y: number, pts: number): void {
        this.worldText(this.ctx.t('boom', { n: pts }), x, y + 30 * this.U, 28, YEL, 'display');
    }
    private worldText(s: string, x: number, y: number, size: number, c: string, kind: FontKind = 'bold'): void {
        const U = this.U;
        const n = makeNode('pop', this.layers.fx);
        outlined(makeText(n, s, Math.round(size * U), c, 0, kind), 3 * U, 0);
        n.setPosition(x, y);
        n.angle = rnd(-8, 4);
        const op = n.addComponent(UIOpacity);
        n.setScale(0.5, 0.5, 1);
        tween(n).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).by(0.8, { position: new Vec3(0, 30 * U, 0) }).start();
        tween(op).delay(0.75).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }
    /** Short message under the HUD (new police type, dev mode). */
    private banner(s: string): void {
        const U = this.U;
        const n = makeNode('banner', this.screenFx);
        outlined(makeText(n, s, Math.round(26 * U), ORANGE, 0, 'display'), 3 * U, 3 * U);
        n.setPosition(0, this.H / 2 - this.ctx.safeInsets.top - 130 * U);
        const op = n.addComponent(UIOpacity);
        n.setScale(0.4, 0.4, 1);
        tween(n).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(1.6).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }
    private shake(px: number): void {
        const root = this.ctx.root;
        const d = px * this.U;
        Tween.stopAllByTarget(root);
        root.setPosition(0, 0);
        tween(root).to(0.04, { position: new Vec3(d, 0) }).to(0.04, { position: new Vec3(-d, 0) })
            .to(0.04, { position: new Vec3(d / 2, 0) }).to(0.04, { position: new Vec3(0, 0) }).start();
    }
    /** Red arrows on the screen edge pointing at police cars outside the screen. */
    private updateArrows(): void {
        const { U, W, H } = this;
        const m = 18 * U;
        const hw = W / 2 - m, hh = H / 2 - m - this.ctx.safeInsets.top * 0.5;
        let k = 0;
        for (const c of this.cops) {
            const sx = c.x - this.camX, sy = c.y - this.camY;
            if (Math.abs(sx) < W / 2 + 10 * U && Math.abs(sy) < H / 2 + 10 * U) continue;
            if (k >= this.arrows.length) break;
            const s = Math.min(hw / Math.max(1e-3, Math.abs(sx)), hh / Math.max(1e-3, Math.abs(sy)));
            const a = this.arrows[k++];
            a.n.setPosition(sx * s, sy * s);
            a.n.angle = -Math.atan2(sx, sy) * 180 / Math.PI;
            a.op.opacity = 255;
        }
        for (; k < this.arrows.length; k++) this.arrows[k].op.opacity = 0;
    }
    private updateSirenVol(): void {
        if (!this.sirenOn) return;
        let dmin = Infinity;
        for (const c of this.cops) dmin = Math.min(dmin, Math.hypot(c.x - this.player.x, c.y - this.player.y));
        const v = SIREN_VOL * clamp(1 - dmin / (650 * this.U), 0.15, 1);
        this.sirenAudio.volume += (v - this.sirenAudio.volume) * 0.1;
    }

    // ---------------------------------------------------------------- crash / end

    private crash(): void {
        this.phase = 'crash'; this.updateMusic();
        this.boostT = 0; this.flamePen?.g.clear();
        this.shieldT = 0; this.shieldPen?.g.clear();
        this.crashT = T.crashTime;
        this.releaseStick();
        this.updateSiren();
        this.play('lose');
        const p = this.player;
        this.explosion(p.x, p.y, 1.5);
        if (this.playerNode) {
            const n = this.playerNode;
            tween(n).to(0.6, { angle: n.angle + 200, scale: new Vec3(0.8, 0.8, 1) }, { easing: 'quadOut' }).start();
            if (this.playerOp) this.playerOp.opacity = 160;
        }
        const l = outlined(makeText(this.screenFx, this.ctx.t('caught'), Math.round(44 * this.U), RED, 0, 'display'), 4 * this.U, 5 * this.U);
        l.node.setPosition(0, 60 * this.U);
        l.node.setScale(0.4, 0.4, 1);
        tween(l.node).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }
    private score(): number { return Math.floor(this.playT) + this.kills * T.killPts; }
    private endRound(): void {
        this.phase = 'result'; this.updateMusic();
        this.updateSiren();
        const outcome = this.ctx.roundEnded({
            score: this.score(),
            durationMs: Math.round(this.playT * 1000),
            actions: this.stickMoves,
            extra: { kills: this.kills, hits: this.hits, pickups: this.pickups, maxCops: this.maxCops },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }

    /** Start screen (canvas board D): road, title, tagline, car + 2 police cars, chips, best, buttons. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        if (this.playerOp) this.playerOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#2B2F38'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = col(CARD2); g.rect(-100 * U, -H / 2, 200 * U, H); g.fill();
        g.fillColor = col(MUTED); g.rect(-110 * U, -H / 2, 10 * U, H); g.fill(); g.rect(100 * U, -H / 2, 10 * U, H); g.fill();
        g.lineWidth = 5 * U; g.strokeColor = col(YEL);
        for (let y = -H / 2; y < H / 2; y += 48 * U) { g.moveTo(0, y); g.lineTo(0, y + 26 * U); }
        g.stroke();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        // glows + cars
        g.fillColor = col('#E639462E'); g.circle(-45 * U, y(530), 66 * U); g.fill();
        g.fillColor = col('#2F7DFF2E'); g.circle(51 * U, y(530), 66 * U); g.fill();
        const car = CARS[this.carId];
        vehicleNode(ov, 80, 150, 0.78 * U, car.draw).setPosition(0, y(360));
        const c1 = vehicleNode(ov, 80, 150, 0.66 * U, COPS.patrol.draw); c1.setPosition(-45 * U, y(525)); c1.angle = -8;
        const c2 = vehicleNode(ov, 80, 150, 0.66 * U, COPS.patrol.draw); c2.setPosition(51 * U, y(535)); c2.angle = 8;
        // title + tagline
        const t = outlined(makeText(ov, this.ctx.t('title'), Math.round(72 * U), ORANGE, 0, 'display'), 4 * U, 6 * U);
        t.node.setPosition(0, y(150));
        const tag = makeText(ov, this.ctx.t('tagline'), Math.round(16 * U), CREAM, 0, 'semi');
        tag.node.setPosition(0, y(214));
        const tw = Math.min(W - 40 * U, 340 * U);
        g.fillColor = col('#11131899'); g.roundRect(-tw / 2, y(214) - 15 * U, tw, 30 * U, 10 * U); g.fill();
        // the 4 cars (user 2026-12-05): ring = this round's, locked = faded + lock + "Watch ad"
        this.buildCarRow(ov, y(258));
        // chips: car + place
        const chip = (label: string, value: string, cx: number) => {
            const w = 150 * U, h = 28 * U, cy = y(642);
            g.fillColor = col(INK); g.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
            const a = makeText(ov, label, Math.round(13 * U), CREAM, 0, 'semi');
            const b = makeText(ov, value, Math.round(13 * U), ORANGE, 0, 'bold');
            const lay = () => {
                const aw = a.node.getComponent(UITransform)!.width, bw = b.node.getComponent(UITransform)!.width;
                const tot = aw + 5 * U + bw;
                a.node.setPosition(cx - tot / 2 + aw / 2, cy); b.node.setPosition(cx + tot / 2 - bw / 2, cy);
            };
            a.node.on(Node.EventType.SIZE_CHANGED, lay); b.node.on(Node.EventType.SIZE_CHANGED, lay); lay();
        };
        chip(this.ctx.t('chipCar'), this.ctx.t(car.nameKey), -80 * U);
        chip(this.ctx.t('chipBg'), this.ctx.t(BG[this.bg].nameKey), 80 * U);
        // best
        const bl = makeText(ov, this.ctx.t('best'), Math.round(16 * U), CREAM, 0, 'bold');
        const bv = makeText(ov, String(this.bestScore()), Math.round(22 * U), YEL, 0, 'display');
        const layBest = () => {
            const aw = bl.node.getComponent(UITransform)!.width, bw = bv.node.getComponent(UITransform)!.width;
            const tot = aw + 8 * U + bw;
            bl.node.setPosition(-tot / 2 + aw / 2, y(680)); bv.node.setPosition(tot / 2 - bw / 2, y(680));
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layBest); bv.node.on(Node.EventType.SIZE_CHANGED, layBest); layBest();
        this.button(ov, this.ctx.t('play'), 240 * U, 64 * U, ORANGE, () => this.showTutorial(), 30, 'play', 'display').setPosition(0, y(732));
        this.button(ov, this.ctx.t('howTo'), 240 * U, 50 * U, CREAM, () => this.showTutorial(), 18, 'help', 'bold').setPosition(0, y(800));
        this.overlay = ov;
    }

    private isCarOpen(c: CarId): boolean {
        return FREE_CARS.indexOf(c) >= 0 || this.ctx.storage.get<string[]>(KEY_CARS, []).indexOf(c) >= 0;
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedCar(): CarId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as CarId;
        return CAR_IDS.indexOf(k) >= 0 && this.isCarOpen(k) ? k : 'pickup';
    }
    /** Swaps the waiting car (drawing + hit circles) on the start screen. */
    private setCar(c: CarId): void {
        this.carId = c;
        const spec = CARS[c];
        const old = this.playerNode;
        this.playerNode = this.makePlayerNode(spec.draw);
        this.playerOp = this.playerNode.addComponent(UIOpacity);
        if (old) { this.playerNode.setPosition(old.position); this.playerNode.angle = old.angle; old.destroy(); }
        const r = spec.wid / 2 * this.k * 0.95;
        this.player.r = r; this.player.d = Math.max(0, spec.len / 2 * this.k - r);
    }
    /** Open car tapped: driven this round and the next ones. */
    private pickCar(c: CarId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SEL, c);
        if (c === this.carId) return;
        this.setCar(c);
        this.showStart();
    }

    private buildCarRow(parent: Node, y: number): void {
        const U = this.U;
        const r = 18 * U, gap = 52 * U;
        CAR_IDS.forEach((c, i) => {
            const locked = !this.isCarOpen(c);
            const n = makeNode('carPick', parent, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(locked ? CARD : INK); g.strokeColor = col(CREAM); g.lineWidth = 2 * U;
            g.circle(0, 0, r); g.fill(); g.stroke();
            if (c === this.carId) { g.strokeColor = col(ORANGE); g.lineWidth = 3.5 * U; g.circle(0, 0, r + 4 * U); g.stroke(); }
            const v = vehicleNode(n, 80, 150, 0.2 * U, CARS[c].draw);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockWithAd(c); else this.pickCar(c); });
            if (!locked) return;
            v.addComponent(UIOpacity).opacity = 100;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(13 * U, 13 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = col(ORANGE); lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = col(INK); lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = col(INK);
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            makeText(n, this.ctx.t('watchAd'), Math.round(10 * U), CREAM, 0, 'semi').node.setPosition(0, -r - 10 * U);
        });
    }

    /** Locked car tapped: rewarded ad through Core; watched to the end = open it for good and drive it this round. */
    private unlockWithAd(c: CarId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_CARS, []);
            if (list.indexOf(c) < 0) { list.push(c); this.ctx.storage.set(KEY_CARS, list); }
            this.ctx.storage.set(KEY_SEL, c);
            if (this.phase !== 'start') return;
            this.setCar(c);
            this.play('pickup');
            this.showStart();
        });
    }

    /** How to play: shown before every round started from the start screen. */
    private showTutorial(): void {
        this.phase = 'tutorial'; this.updateMusic();
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        if (this.playerOp) this.playerOp.opacity = 255;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#111318B3'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = H / 2 - this.ctx.safeInsets.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(34 * U), CREAM, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(110));
        // rule card
        // 6th row added 2026-12-06: ramming a police car from behind (card 45 U taller, centre 22 U lower)
        const cw = W - 44 * U, ch = 285 * U, cy = y(312);
        this.panel(g, 0, cy, cw, ch, 18 * U, CARD, 3 * U, 6 * U);
        ['tut1', 'tut2', 'tut3', 'tut4', 'tut5', 'tut6'].forEach((key, i) => {
            const ly = cy + ch / 2 - 30 * U - i * 45 * U;
            g.fillColor = col(i === 2 ? RED : i === 3 || i === 5 ? GREEN : ORANGE); g.circle(-cw / 2 + 24 * U, ly, 6 * U); g.fill();
            const l = makeText(ov, this.ctx.t(key), Math.round(15 * U), CREAM, cw - 64 * U, 'semi');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(16 * U, ly);
        });
        // stick picture with arrows around the real stick position
        const b = this.stickBase();
        const R = T.stickR * U;
        g.fillColor = col('#FFF6E359'); g.circle(b.x, b.y, R); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(INK); g.circle(b.x, b.y, R); g.stroke();
        g.fillColor = col(ORANGE); g.circle(b.x - 20 * U, b.y + 26 * U, T.knobR * U); g.fill();
        g.strokeColor = col(INK); g.circle(b.x - 20 * U, b.y + 26 * U, T.knobR * U); g.stroke();
        g.lineWidth = 4 * U; g.strokeColor = col(CREAM);
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
            const ax = b.x + Math.sin(a) * (R + 22 * U), ay = b.y + Math.cos(a) * (R + 22 * U);
            const tx = Math.sin(a), ty = Math.cos(a), nx = ty, ny = -tx;
            g.moveTo(ax - tx * 8 * U + nx * 8 * U, ay - ty * 8 * U + ny * 8 * U); g.lineTo(ax, ay);
            g.lineTo(ax - tx * 8 * U - nx * 8 * U, ay - ty * 8 * U - ny * 8 * U); g.stroke();
        }
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(15 * U), CREAM, 0, 'bold'), 2 * U, 0).node.setPosition(0, cy - ch / 2 - 18 * U);
        ov.on(Node.EventType.TOUCH_END, () => {
            this.play('button');
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout, canvas board E). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.arrows.forEach((a) => { a.op.opacity = 0; });
        this.screenFx.destroyAllChildren();
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col('#20232BE6'); g.rect(-W / 2, -H / 2, W, H); g.fill();
        // red / blue stripe on top
        for (let x = -W / 2, i = 0; x < W / 2; x += 40 * U, i++) { g.fillColor = col(i % 2 ? BLUE : RED); g.rect(x, H / 2 - 10 * U, 40 * U, 10 * U); g.fill(); }
        const lines: string[] = [];
        const rows: [string, string][] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        }
        const pw = W - 48 * U;
        const ph = (330 + (o.newBest && !o.trial ? 40 : 0) + (o.trial ? 60 : 0) + (o.trial ? 0 : 34) + lines.length * 30 + rows.length * 34) * U;
        const cy = 70 * U + 20 * U;
        this.panel(g, 0, cy, pw, ph, 24 * U, CARD, 3 * U, 8 * U);
        let yy = cy + ph / 2 - 40 * U;
        outlined(makeText(ov, this.ctx.t(o.trial ? 'trialOver' : 'caught'), Math.round((o.trial ? 34 : 44) * U), RED, 0, 'display'), 3 * U, 0).node.setPosition(0, yy);
        yy -= 40 * U;
        const reason = this.lastHit === 'bomb' ? this.ctx.t('byBomb') : this.ctx.t('byCop', { name: this.lastHitName });
        makeText(ov, reason, Math.round(14 * U), MUTED, 0, 'semi').node.setPosition(0, yy);
        yy -= 62 * U;
        outlined(makeText(ov, ` ${o.score} `, Math.round(88 * U), YEL, 0, 'display'), 4 * U, 0).node.setPosition(0, yy);
        yy -= 66 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 28 * U;
            this.panel(g, 0, yy, bw, bh, bh / 2, ORANGE, 3 * U, 0);
            const nb = makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'bold');
            nb.node.setPosition(0, yy); nb.node.angle = 3;
            yy -= 40 * U;
        }
        const rw = pw - 44 * U;
        const row = (k: string, v: string, vc: string, kind: FontKind = 'semi') => {
            const a = makeText(ov, k, Math.round(15 * U), CREAM, rw, kind); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, yy);
            const b = makeText(ov, v, Math.round(15 * U), vc, rw, 'bold'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, yy);
            yy -= 28 * U;
        };
        row(this.ctx.t('rowAlive', { n: Math.floor(this.playT) }), '+' + Math.floor(this.playT), YEL);
        row(this.ctx.t('rowKills', { n: this.kills }), '+' + this.kills * T.killPts, YEL);
        g.fillColor = col(CARD2); g.rect(-rw / 2, yy + 12 * U, rw, 2 * U); g.fill();
        yy -= 4 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(14 * U), MUTED, rw, 'semi').node.setPosition(0, yy - 14 * U);
            yy -= 60 * U;
        } else {
            row(this.ctx.t('bestLine'), String(o.best), CREAM, 'bold');
            yy -= 6 * U;
        }
        for (const line of lines) {
            const l = makeText(ov, line, Math.round(13 * U), MUTED, rw, 'semi'); l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(0, yy);
            yy -= 30 * U;
        }
        for (const r of rows) row(r[0], r[1], CREAM);
        const by = cy - ph / 2 - 60 * U;
        const bw = 290 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, ORANGE, () => this.ctx.requestTrialAgain(), 16, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, ORANGE, () => this.ctx.requestRestart(), 26, 'retry', 'display');
        first.setPosition(0, by);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 50 * U, CREAM, () => this.ctx.requestExit(), 18, 'map', 'bold').setPosition(0, by - 78 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 50 * U, CREAM, () => this.changePick(), 15, 'swap', 'bold').setPosition(-(hw / 2 + 5 * U), by - 78 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 50 * U, CREAM, () => this.ctx.requestExit(), 15, 'map', 'bold').setPosition(hw / 2 + 5 * U, by - 78 * U);
        }
        ov.setScale(0.92, 0.92, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- drawing helpers

    /** Flat card: dark border + thicker dark bottom edge. */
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
        this.panel(g, 0, 0, w, h, 18 * U, fill, 3 * U, 6 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, 0, kind);
        addBtnIcon(lbl, icon, Math.round(size * (kind === 'display' ? 0.8 : 1.1) * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }

    private updateHud(): void {
        const U = this.U;
        const s = this.score();
        if (s !== this.shownScore) { this.scoreLabel.string = String(s); this.shownScore = s; }
        const sec = Math.floor(this.playT);
        const t = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        if (t !== this.shownTime) { this.timeLabel.string = t; this.shownTime = t; }
        if (this.hp !== this.shownHp) {
            this.shownHp = this.hp;
            const g = this.hpG;
            g.clear();
            g.fillColor = col(INK); g.roundRect(-42 * U, -11 * U, 84 * U, 22 * U, 10 * U); g.fill();
            const segs = T.hpMax / T.hit;
            const sw = (76 * U - (segs - 1) * 4 * U) / segs;
            for (let i = 0; i < segs; i++) {
                g.fillColor = col(this.hp > i * T.hit ? GREEN : '#4A4F5C');
                g.roundRect(-38 * U + i * (sw + 4 * U), -7 * U, sw, 14 * U, 5 * U); g.fill();
            }
            this.hpLabel.string = this.ctx.t('hp', { n: this.hp });
        }
    }
}

// ---------------------------------------------------------------- ground drawings (canvas board G)

/** Road look per place (the lot in the middle of each cell keeps the place's ground colour). */
const ROAD: Record<Exclude<BgId, 'street'>, { road: string; curb: string; line: string }> = {
    desert: { road: '#D8AE66', curb: '#B98A4E', line: '#F6E3B4' },
    beach: { road: '#E6CB8C', curb: '#C9A86A', line: '#FFF6E3' },
    snow: { road: '#D5E2EF', curb: '#A9C0D8', line: '#FFFFFF' },
    site: { road: '#A47750', curb: '#7E5A3A', line: '#FFC93C' },
    port: { road: '#69717F', curb: '#4E5562', line: '#FFC93C' },
};
/** Cell ground: roads all around (centre dashes on the cell border), the lot in the middle with a curb. */
function drawGroundCell(g: Graphics, bg: BgId, C: number, U: number): void {
    if (bg === 'street') { drawStreetCell(g, C, U); return; }
    const S = ROAD[bg], RW = T.roadW * U;
    g.fillColor = col(S.road); g.rect(0, 0, C, C); g.fill();
    g.fillColor = col(BG[bg].ground); g.roundRect(RW - 6 * U, RW - 6 * U, C - 2 * RW + 12 * U, C - 2 * RW + 12 * U, 14 * U); g.fill();
    g.lineWidth = 3 * U; g.strokeColor = col(S.curb);
    g.roundRect(RW - 6 * U, RW - 6 * U, C - 2 * RW + 12 * U, C - 2 * RW + 12 * U, 14 * U); g.stroke();
    g.lineWidth = 4 * U; g.strokeColor = col(S.line + '99');
    for (let t = RW + 6 * U; t < C - RW - 6 * U; t += 40 * U) {
        g.moveTo(0, t); g.lineTo(0, t + 20 * U);
        g.moveTo(t, 0); g.lineTo(t + 20 * U, 0);
    }
    g.stroke();
}
/** Open ground cell (every place but the street): the place's ground, 2 patches, the place's decoration (no collision). */
function drawOpenCell(g: Graphics, bg: BgId, C: number, U: number, rng: () => number): void {
    g.fillColor = col(BG[bg].ground); g.rect(0, 0, C, C); g.fill();
    drawPlaza(g, bg, C, 0, U, rng);
}
/** Open plaza look inside the lot (no collision). */
function drawPlaza(g: Graphics, bg: BgId, C: number, RW: number, U: number, rng: () => number): void {
    const L = RW + 10 * U, S = C - 2 * L;
    if (bg === 'street') { g.fillColor = col('#7DB356'); g.roundRect(RW, RW, C - 2 * RW, C - 2 * RW, 10 * U); g.fill(); return; }
    for (let t = 0; t < 2; t++) {
        const x = L + rng() * S, y = L + rng() * S, w = (70 + rng() * 80) * U;
        g.fillColor = col(BG[bg].patch); g.ellipse(x, y, w / 2, w / 5); g.fill();
    }
    if (bg === 'beach' && rng() < 0.5) {
        g.fillColor = col('#3FB6D9'); g.ellipse(C / 2, C / 2, 70 * U, 36 * U); g.fill();
        g.lineWidth = 4 * U; g.strokeColor = col(CREAM); g.ellipse(C / 2, C / 2, 70 * U, 36 * U); g.stroke();
    }
    if (bg === 'snow' && rng() < 0.5) {
        g.fillColor = col('#BFE3F5'); g.ellipse(C / 2, C / 2, 64 * U, 32 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(INK); g.ellipse(C / 2, C / 2, 64 * U, 32 * U); g.stroke();
    }
    if (bg === 'port') {
        g.lineWidth = 2 * U; g.strokeColor = col('#FFFFFF55');
        for (let x = L + 20 * U; x < C - L; x += 60 * U) { g.moveTo(x, L + 10 * U); g.lineTo(x, L + 40 * U); }
        g.stroke();
    }
}
/** One city block of the place (hard box, half sizes hw x hh), with a drop shadow, seen from above. */
function drawBlock(g: Graphics, bg: BgId, hw: number, hh: number, U: number, rng: () => number): void {
    const lw = 3 * U;
    g.fillColor = col('#00000040'); g.rect(-hw + 8 * U, -hh - 8 * U, hw * 2, hh * 2); g.fill();
    const box = (fill: string, inset = 0, r = 6 * U) => fillStroke(g, fill, lw, () => g.roundRect(-hw + inset, -hh + inset, (hw - inset) * 2, (hh - inset) * 2, r));
    const bits = (n: number, c1: string, c2: string, minS: number, maxS: number) => {
        for (let i = 0; i < n; i++) {
            const w = (minS + rng() * (maxS - minS)) * U, h = (minS + rng() * (maxS - minS)) * U;
            if (w > hw * 2 - 24 * U || h > hh * 2 - 24 * U) continue;
            const x = (rng() - 0.5) * (hw * 2 - w - 20 * U), y = (rng() - 0.5) * (hh * 2 - h - 20 * U);
            fillStroke(g, i % 2 ? c1 : c2, 2 * U, () => g.rect(x - w / 2, y - h / 2, w, h));
        }
    };
    if (bg === 'street') {
        const roofs = ['#C96A4B', '#5D8FC9', '#8CA46A', '#D9A441', '#B07CC6', '#E07A5F'];
        box(roofs[Math.floor(rng() * roofs.length)]);
        bits(2 + Math.floor(rng() * 3), '#D9DDE3', '#00000026', 20, 46);
    } else if (bg === 'desert') {
        // adobe houses: flat sand roof, raised parapet, water tank
        box('#D9A066'); box('#E8B97E', 9 * U, 4 * U);
        bits(2, '#B97F45', '#C98E52', 16, 30);
        const tx = (rng() - 0.5) * hw, ty = (rng() - 0.5) * hh;
        fillStroke(g, '#9FB4C2', 2 * U, () => g.circle(tx, ty, 11 * U));
    } else if (bg === 'beach') {
        // beach resort huts: thatched roof with ridge lines
        box('#C98B4B');
        g.lineWidth = 2 * U; g.strokeColor = col('#A86E36');
        const vert = hh > hw;
        for (let t = -0.75; t <= 0.76; t += 0.25) {
            if (vert) { g.moveTo(-hw + 6 * U, t * hh); g.lineTo(hw - 6 * U, t * hh); }
            else { g.moveTo(t * hw, -hh + 6 * U); g.lineTo(t * hw, hh - 6 * U); }
        }
        g.stroke();
        fillStroke(g, '#E0A964', lw, () => vert ? g.rect(-5 * U, -hh + 4 * U, 10 * U, hh * 2 - 8 * U) : g.rect(-hw + 4 * U, -5 * U, hw * 2 - 8 * U, 10 * U));
    } else if (bg === 'snow') {
        // snow-covered gable roofs: white side + blue shadow side, chimney
        const vert = hh > hw;
        fillStroke(g, '#FFFFFF', lw, () => g.roundRect(-hw, -hh, hw * 2, hh * 2, 6 * U));
        g.fillColor = col('#C9DCEE');
        if (vert) g.rect(0, -hh + 2 * U, hw - 2 * U, hh * 2 - 4 * U); else g.rect(-hw + 2 * U, -hh + 2 * U, hw * 2 - 4 * U, hh - 2 * U);
        g.fill();
        g.lineWidth = lw; g.strokeColor = col(INK);
        if (vert) { g.moveTo(0, -hh); g.lineTo(0, hh); } else { g.moveTo(-hw, 0); g.lineTo(hw, 0); }
        g.stroke();
        fillStroke(g, '#B5543C', 2 * U, () => g.rect(hw * 0.4 - 8 * U, hh * 0.4 - 8 * U, 16 * U, 16 * U));
        g.lineWidth = lw; g.strokeColor = col(INK); g.roundRect(-hw, -hh, hw * 2, hh * 2, 6 * U); g.stroke();
    } else if (bg === 'site') {
        // building under construction: concrete slab, column grid, orange scaffold edge
        box('#FF9F1C');
        box('#BDB6A8', 7 * U, 3 * U);
        g.fillColor = col('#6E6A62');
        const step = 34 * U;
        for (let x = -hw + 22 * U; x <= hw - 22 * U; x += step) for (let y = -hh + 22 * U; y <= hh - 22 * U; y += step) g.rect(x - 4 * U, y - 4 * U, 8 * U, 8 * U);
        g.fill();
    } else {
        // port: a stack of containers in one block
        const vert = hh > hw;
        const cs = ['#E8453C', '#2F7DD1', '#2BA39A', '#FFC93C', '#F7743B'];
        const n = Math.max(2, Math.round((vert ? hw : hh) * 2 / (44 * U)));
        const w = (vert ? hw * 2 : hh * 2) / n;
        for (let k = 0; k < n; k++) {
            const c = cs[Math.floor(rng() * cs.length)];
            const a = -(vert ? hw : hh) + k * w;
            fillStroke(g, c, lw, () => vert ? g.rect(a, -hh, w, hh * 2) : g.rect(-hw, a, hw * 2, w));
            g.lineWidth = 2 * U; g.strokeColor = col('#11131866');
            if (vert) for (let y = -hh + 10 * U; y < hh; y += 10 * U) { g.moveTo(a + 4 * U, y); g.lineTo(a + w - 4 * U, y); }
            else for (let x = -hw + 10 * U; x < hw; x += 10 * U) { g.moveTo(x, a + 4 * U); g.lineTo(x, a + w - 4 * U); }
            g.stroke();
        }
    }
}
type ObKind = 'cactus' | 'rock' | 'palm' | 'castle' | 'buoy' | 'pine' | 'snowman' | 'barrel' | 'cone' | 'barrier' | 'tree';
const OBSTACLES: Record<BgId, ObKind[]> = {
    desert: ['cactus', 'cactus', 'rock'], beach: ['palm', 'castle', 'buoy'], street: ['tree'],
    snow: ['pine', 'pine', 'snowman', 'rock'], site: ['barrel', 'cone', 'barrier'], port: ['barrel', 'barrier'],
};
const OB_R: Record<ObKind, number> = {
    cactus: 18, rock: 24, palm: 20, castle: 20, buoy: 15, pine: 20, snowman: 17, barrel: 16, cone: 12, barrier: 30, tree: 22,
};

function fillStroke(g: Graphics, fill: string, lw: number, shape: () => void): void {
    g.fillColor = col(fill); shape(); g.fill();
    g.lineWidth = lw; g.strokeColor = col(INK); shape(); g.stroke();
}
function drawObstacle(g: Graphics, kind: ObKind, U: number): void {
    const lw = 3 * U;
    g.fillColor = col('#00000033'); g.ellipse(4 * U, -5 * U, OB_R[kind] * U, OB_R[kind] * 0.7 * U); g.fill();
    if (kind === 'cactus') {
        fillStroke(g, '#4E9A3E', lw, () => g.roundRect(-8 * U, -26 * U, 16 * U, 52 * U, 8 * U));
        fillStroke(g, '#4E9A3E', lw, () => g.roundRect(-22 * U, -4 * U, 12 * U, 24 * U, 6 * U));
        fillStroke(g, '#4E9A3E', lw, () => g.roundRect(10 * U, -14 * U, 12 * U, 20 * U, 6 * U));
    } else if (kind === 'rock') {
        fillStroke(g, '#B98A4E', lw, () => g.ellipse(0, 0, 26 * U, 19 * U));
        g.fillColor = col('#CFA064'); g.ellipse(-7 * U, 6 * U, 11 * U, 7 * U); g.fill();
    } else if (kind === 'palm') {
        fillStroke(g, '#8A6A40', lw, () => g.circle(0, 0, 9 * U));
        fillStroke(g, '#4E9A3E', lw, () => {
            const pts = [0, 30, 10, 8, 30, 10, 12, -2, 22, -24, 0, -10, -22, -24, -12, -2, -30, 10, -10, 8];
            for (let i = 0; i < pts.length; i += 2) { if (i === 0) g.moveTo(pts[i] * U, pts[i + 1] * U); else g.lineTo(pts[i] * U, pts[i + 1] * U); }
            g.close();
        });
        fillStroke(g, '#8A6A40', 2 * U, () => g.circle(0, 0, 5 * U));
    } else if (kind === 'castle') {
        fillStroke(g, '#E8B46A', lw, () => g.rect(-20 * U, -16 * U, 40 * U, 32 * U));
        fillStroke(g, '#D9A050', lw, () => g.rect(-9 * U, -7 * U, 18 * U, 14 * U));
        for (const [x, y] of [[-20, 16], [20, 16], [-20, -16], [20, -16]]) fillStroke(g, '#E8B46A', lw, () => g.circle(x * U, y * U, 6 * U));
    } else if (kind === 'buoy') {
        fillStroke(g, RED, lw, () => g.circle(0, 0, 15 * U));
        g.lineWidth = 4 * U; g.strokeColor = col(CREAM);
        g.moveTo(-15 * U, 0); g.lineTo(15 * U, 0); g.moveTo(0, -15 * U); g.lineTo(0, 15 * U); g.stroke();
        g.lineWidth = lw; g.strokeColor = col(INK); g.circle(0, 0, 15 * U); g.stroke();
    } else if (kind === 'pine') {
        fillStroke(g, '#2F7A52', lw, () => g.circle(0, 0, 21 * U));
        fillStroke(g, '#3C9465', lw, () => g.circle(0, 0, 13 * U));
        g.fillColor = col('#FFFFFF'); g.circle(-6 * U, 7 * U, 4 * U); g.fill(); g.circle(8 * U, -4 * U, 3 * U); g.fill();
    } else if (kind === 'snowman') {
        fillStroke(g, '#FFFFFF', lw, () => g.circle(0, -4 * U, 16 * U));
        fillStroke(g, '#FFFFFF', lw, () => g.circle(0, 12 * U, 10 * U));
        g.fillColor = col(ORANGE); g.moveTo(0, 12 * U); g.lineTo(9 * U, 10 * U); g.lineTo(0, 9 * U); g.close(); g.fill();
        g.fillColor = col(INK); g.circle(-3 * U, 14 * U, 1.6 * U); g.fill(); g.circle(3 * U, 14 * U, 1.6 * U); g.fill();
    } else if (kind === 'barrel') {
        fillStroke(g, '#E8453C', lw, () => g.circle(0, 0, 16 * U));
        g.lineWidth = 2.5 * U; g.strokeColor = col(INK); g.circle(0, 0, 9 * U); g.stroke();
        g.fillColor = col('#FFFFFF55'); g.circle(-5 * U, 5 * U, 4 * U); g.fill();
    } else if (kind === 'cone') {
        fillStroke(g, '#FF7A1A', lw, () => g.circle(0, 0, 12 * U));
        fillStroke(g, CREAM, 2 * U, () => g.circle(0, 0, 6 * U));
        fillStroke(g, '#FF7A1A', 2 * U, () => g.circle(0, 0, 3 * U));
    } else if (kind === 'barrier') {
        fillStroke(g, YEL, lw, () => g.rect(-36 * U, -11 * U, 72 * U, 22 * U));
        g.lineWidth = 5 * U; g.strokeColor = col(INK);
        for (let x = -28; x <= 20; x += 16) { g.moveTo(x * U, -10 * U); g.lineTo((x + 10) * U, 10 * U); }
        g.stroke();
        g.lineWidth = lw; g.rect(-36 * U, -11 * U, 72 * U, 22 * U); g.stroke();
    } else {
        fillStroke(g, '#3E7A35', lw, () => g.circle(0, 0, 22 * U));
        g.fillColor = col('#5FB24D'); g.circle(-7 * U, 6 * U, 9 * U); g.fill(); g.circle(8 * U, -5 * U, 7 * U); g.fill();
    }
}
function drawStreetCell(g: Graphics, C: number, U: number): void {
    const RW = 70 * U;
    // sidewalk block
    g.fillColor = col('#9A9EA8'); g.roundRect(RW - 6 * U, RW - 6 * U, C - 2 * RW + 12 * U, C - 2 * RW + 12 * U, 12 * U); g.fill();
    g.lineWidth = 3 * U; g.strokeColor = col(INK); g.roundRect(RW - 6 * U, RW - 6 * U, C - 2 * RW + 12 * U, C - 2 * RW + 12 * U, 12 * U); g.stroke();
    // yellow centre dashes along the left and bottom roads (centre lines on the cell border)
    g.lineWidth = 4 * U; g.strokeColor = col(YEL);
    for (let t = RW + 6 * U; t < C - RW - 6 * U; t += 40 * U) {
        g.moveTo(0, t); g.lineTo(0, t + 20 * U);
        g.moveTo(t, 0); g.lineTo(t + 20 * U, 0);
    }
    g.stroke();
    // zebra crossing on the bottom road, next to the corner
    g.lineWidth = 9 * U; g.strokeColor = col('#FFFFFFB3');
    for (let k = 0; k < 6; k++) {
        const v = -RW + 14 * U + k * 22 * U;
        g.moveTo(RW + 10 * U, v); g.lineTo(RW + 38 * U, v);
    }
    g.stroke();
}
function drawItem(g: Graphics, kind: ItemKind, U: number): void {
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    const lw = 3 * U;
    g.fillColor = col('#00000033'); g.roundRect(-20 * U, -24 * U, 44 * U, 40 * U, 10 * U); g.fill();
    if (kind === 'health') {
        // medical box (user 2026-12-27, was a heart): white square, red cross, small handle on top
        g.lineWidth = lw; g.strokeColor = col(INK); g.roundRect(-8 * U, 17 * U, 16 * U, 8 * U, 3 * U); g.stroke();
        fillStroke(g, '#FFFFFF', lw, () => g.roundRect(-20 * U, -20 * U, 40 * U, 40 * U, 7 * U));
        const a = 5 * U, b = 13 * U;
        fillStroke(g, RED, 2.5 * U, () => {
            g.moveTo(-a, b); g.lineTo(a, b); g.lineTo(a, a); g.lineTo(b, a); g.lineTo(b, -a); g.lineTo(a, -a);
            g.lineTo(a, -b); g.lineTo(-a, -b); g.lineTo(-a, -a); g.lineTo(-b, -a); g.lineTo(-b, a); g.lineTo(-a, a); g.close();
        });
    } else if (kind === 'shield') {
        // ram shield (user 2026-12-27): dark square, a car nose with the glowing bumper arc in front of it
        fillStroke(g, CARD2, lw, () => g.roundRect(-20 * U, -20 * U, 40 * U, 40 * U, 10 * U));
        fillStroke(g, RED, 2.5 * U, () => { g.moveTo(-9 * U, -16 * U); g.lineTo(-9 * U, -2 * U); g.quadraticCurveTo(0, 4 * U, 9 * U, -2 * U); g.lineTo(9 * U, -16 * U); g.close(); });
        for (const [w, c] of [[9, INK], [5, '#5FE0F5']] as [number, string][]) {
            g.lineWidth = w * U; g.strokeColor = col(c);
            g.moveTo(-14 * U, 2 * U); g.quadraticCurveTo(0, 20 * U, 14 * U, 2 * U); g.stroke();
        }
    } else if (kind === 'boost') {
        // speed boost (user 2026-12-27): blue square, two yellow chevrons pointing forward
        fillStroke(g, '#2F7DFF', lw, () => g.roundRect(-20 * U, -20 * U, 40 * U, 40 * U, 10 * U));
        for (const [w, c] of [[10, INK], [5, YEL]] as [number, string][]) {
            g.lineWidth = w * U; g.strokeColor = col(c);
            for (const dy of [-7, 5]) { g.moveTo(-10 * U, (dy - 5) * U); g.lineTo(0, (dy + 5) * U); g.lineTo(10 * U, (dy - 5) * U); }
            g.stroke();
        }
    } else {
        fillStroke(g, CARD2, lw, () => g.roundRect(-22 * U, -20 * U, 44 * U, 40 * U, 10 * U));
        g.fillColor = col('#2B2B2B'); g.circle(0, -3 * U, 10 * U); g.fill();
        g.lineWidth = 2 * U; g.strokeColor = col(CREAM); g.circle(0, -3 * U, 10 * U); g.stroke();
        g.moveTo(0, 7 * U); g.quadraticCurveTo(4 * U, 13 * U, 9 * U, 12 * U); g.stroke();
        g.fillColor = col(ORANGE); g.circle(10 * U, 12 * U, 2.5 * U); g.fill();
    }
}

registerGame(NS, (ctx) => new RuotDuoi(ctx));
