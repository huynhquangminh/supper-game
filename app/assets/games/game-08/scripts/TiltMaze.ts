import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, tween, Tween, Vec3,
    EventTouch, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventAcceleration, EventKeyboard, KeyCode,
    AudioClip, AudioSource,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-08 – Lăn Bi / Tilt Maze (temporary name). See GAME-DESIGN.md next to this folder;
 * design canvas https://claude.ai/artifact/TPkjEeEwW1zjdSN46eFJW8 (approved by the user 2026-11-24).
 *
 * Tilt the phone to roll a steel ball through a maze into the exit hole before the desk clock runs out.
 * The ball drops through the hole into the next maze (the next start cell sits right under the hole).
 * Stars in dead ends: silver +2, gold +4. Every 10 s left on the clock = 1 bonus star (+2, green ring) in the
 * next maze (max 2). Clearing a maze = + the seconds left on the clock (user 2026-12-04; was +1). Time is NOT carried over.
 * Level 1 = one ball (mazes 1–16, tiers 1–8, 2 mazes per tier). Level 2 = two balls (user 2026-12-04, step 2; design
 * "Lên cấp độ 2" + "Màn 17"): from maze 17 a "LEVEL 2" screen, then both balls roll together (same tilt, they bounce off
 * each other), 2 starts in the top corners, 2 exit holes in the bottom corners; each hole takes one ball, a ball that
 * dropped first waits in its hole (the other ball rolls over a full hole). Both in = maze cleared (+ seconds left).
 * Tiers 9–14 (2 mazes each), tier 14 repeats after maze 28.
 * From maze 5 (user 2026-12-15): each maze's clock is cut by 2 s (mazes 5–9), 3 s (10–14), 4 s (15–19)… = +1 s every
 * 5 mazes, never below a floor from the path length (minSeconds); one-ball mazes put the exit hole in a hard spot (a deep dead end inside
 * the board, far from the start, not a corner) and the next start sits in the column under the previous hole.
 * The key (from maze 3) opens both holes; from maze 12 there are 2 keys and both are needed (user 2026-12-27).
 * Sounds (2026-11-24, user asked; synthesized by art-src/game-08/sfx.py): rolling loop (volume follows the ball's
 * speed), wall knock, star chimes (silver / gold / bonus), exit hole plunk + landing thud, tick-tock in the last
 * 5 seconds, alarm bell when time is up, round start, button click.
 *
 * Fonts (design "Thông số" artboard): own copies in fonts/ (SIL OFL, Latin + Vietnamese subset)
 *   Paytone One Regular – title "LĂN BI" (58), big titles (40–52), countdown (34), result score (96),
 *                         buttons (22), HUD score (22), "+2/+4", BẮT ĐẦU / ĐÍCH on the board
 *   Quicksand Bold 700  – normal text (15–16), "MÀN n" label (12), small text (12–14)
 *   Quicksand Medium 500 – explanations in How to play (14)
 * Core's pause button: the game keeps its own top-left area free (HUD starts at x = 70 U).
 * Sizes are in design units U: the design is 390 U wide, U = ctx.width / 390.
 *
 * Controls: tilt (accelerometer). The neutral angle is measured during the 3-2-1 at the start of a round.
 * Fallback (desktop Preview / sensor refused): arrow keys or WASD, or drag anywhere (virtual stick).
 * Dev (browser Preview only): ?lbLevel=N (start maze), ?lbTime=S (seconds per maze), ?lbSens=1 (tilt
 * sensitivity), ?lbFlip=1 (invert tilt if the ball rolls the wrong way on some phone).
 */
const NS = 'game-08';

// ---------------------------------------------------------------- colours (design)
const C = {
    bg: new Color().fromHEX('#2B2350'), bgGlow: new Color().fromHEX('#3A3170'),
    tray: new Color().fromHEX('#FF7A59'), trayEdge: new Color().fromHEX('#C94F35'),
    board: new Color().fromHEX('#FBF3E6'), dot: new Color().fromHEX('#E7D8C2'),
    glass: new Color().fromHEX('#8FD8F2'), glassEdge: new Color().fromHEX('#4FA9D2'),
    ink: new Color().fromHEX('#241B3A'), yellow: new Color().fromHEX('#FFD23F'), green: new Color().fromHEX('#3DBE7A'),
    red: new Color().fromHEX('#FF4D5E'), gold: new Color().fromHEX('#FFC83D'), goldText: new Color().fromHEX('#B9790E'),
    silver: new Color().fromHEX('#D5DCE6'), silverText: new Color().fromHEX('#7D8798'), clockFace: new Color().fromHEX('#FF8A5B'),
    white: new Color(255, 255, 255, 255), soft: new Color().fromHEX('#E4DEFF'), muted: new Color().fromHEX('#BDB4E6'),
    faint: new Color().fromHEX('#9C93C9'), cardText: new Color().fromHEX('#4A3D60'), cardMuted: new Color().fromHEX('#7A6B8F'),
    hole0: new Color().fromHEX('#0E0A1C'), hole1: new Color().fromHEX('#2A2142'), hole2: new Color().fromHEX('#5A4C72'),
    steel0: new Color().fromHEX('#3A4352'), steel1: new Color().fromHEX('#8A96A8'), steel2: new Color().fromHEX('#E3E8EF'),
    steelLine: new Color().fromHEX('#2A303B'),
    // 2nd ball (level 2): copper, design "Màn 17"
    copper0: new Color().fromHEX('#5E2C12'), copper1: new Color().fromHEX('#C46A35'), copper2: new Color().fromHEX('#F3B98E'),
    copperHi: new Color().fromHEX('#FFF4EA'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * Math.max(0, Math.min(1, a)))); }

// ---------------------------------------------------------------- difficulty (design "Bảng độ khó", user 2026-11-24)
interface Tier { w: number; h: number; p: number; loops: number; stars: number; }
/** Level 1 (one ball). Each tier is played for 2 mazes. p = growing-tree randomness (0 long corridors, 1 many dead ends). */
const TIERS: Tier[] = [
    { w: 4, h: 6, p: 0, loops: 0, stars: 1 },
    { w: 5, h: 7, p: 0, loops: 0, stars: 1 },
    { w: 5, h: 8, p: 0.15, loops: 1, stars: 1 },     // 2nd maze of this tier: the star is gold
    { w: 6, h: 9, p: 0.3, loops: 2, stars: 2 },
    { w: 7, h: 10, p: 0.5, loops: 3, stars: 2 },
    { w: 7, h: 11, p: 0.6, loops: 4, stars: 2 },
    { w: 8, h: 12, p: 0.8, loops: 6, stars: 2 },
    { w: 9, h: 13, p: 1, loops: 8, stars: 2 },
];
const LEVEL1_MAZES = TIERS.length * 2;   // 16
/** Level 2 (two balls, design "Bảng độ khó", user 2026-11-24): tiers 9–14, 2 mazes each; tier 14 repeats after maze 28. */
const TIERS2: Tier[] = [
    { w: 5, h: 7, p: 0, loops: 0, stars: 2 },        // 9: breather, get used to 2 balls
    { w: 6, h: 8, p: 0.2, loops: 1, stars: 2 },
    { w: 6, h: 9, p: 0.4, loops: 3, stars: 2 },
    { w: 7, h: 10, p: 0.6, loops: 4, stars: 2 },
    { w: 8, h: 12, p: 0.8, loops: 6, stars: 2 },
    { w: 9, h: 13, p: 1, loops: 8, stars: 2 },
];
const LEVEL2_LAST = LEVEL1_MAZES + TIERS2.length * 2;   // 28
/** Maze number (1-based) is a two-ball maze (level 2)? */
function isTwo(n: number): boolean { return n > LEVEL1_MAZES; }
/** Ball rolls 10 % faster (user 2026-11-24): pull and top speed × 1.1 (same tilt → 10 % more speed). */
const ROLL_BOOST = 1.1;
const T = {
    gravity: 1500 * ROLL_BOOST,   // U/s² at a 90° tilt
    friction: 1.1,        // 1/s velocity damping
    maxSpeed: 950 * ROLL_BOOST,   // U/s
    bounce: 0.35,         // restitution against walls
    deadZone: 0.025,      // tilt below this = flat
    keyTilt: 0.32,        // arrow keys
    dragRange: 110,       // U of finger travel for a full virtual-stick tilt (0.5)
    calib: 3,             // s countdown
    lowTime: 5,           // s: red clock
    dropT: 1.2,           // s maze transition
    bonusEvery: 10,       // s left per bonus star
    bonusMax: 2,
    timeoutT: 1.3,        // s between "time's up" and the result screen
    hintT: 4,             // s the tilt hint stays on maze 1
    ballBounce: 0.6,      // level 2: restitution between the two balls
    levelUpDelay: 0.6,    // s after the last level-1 hole before the "LEVEL 2" screen
};

const STRINGS = {
    vi: {
        gameNo: 'GAME 8', title: 'LĂN BI', subtitle: 'Nghiêng máy lăn bi, nhặt sao, rơi qua lỗ đích',
        best: 'Kỷ lục: {score} điểm', play: 'CHƠI', howTo: 'CÁCH CHƠI', gotIt: 'HIỂU RỒI',
        tut1T: '1. Nghiêng máy', tut1: 'Bi lăn theo hướng bạn nghiêng. Lắc mạnh thì bi lăn nhanh.',
        tut2T: '2. Nhặt sao', tut2: 'Sao bạc +2, sao vàng +4. Sao nằm ở ngõ cụt: đi vòng hay không là tùy bạn.',
        tut3T: '3. Rơi qua lỗ đích', tut3: 'Bi rơi xuống mê cung tiếp theo. Qua màn: cộng số giây còn lại.',
        tut4T: '4. Kịp giờ', tut4: 'Hết giờ là hết ván. Mỗi 10 giây còn dư = thêm 1 sao ở màn sau.',
        calibT: 'Cầm máy thoải mái', calib: 'Góc bạn đang cầm sẽ được coi là mặt phẳng. Nghiêng khỏi góc này để lăn bi.',
        noSensor: 'Không đọc được cảm biến nghiêng: dùng phím mũi tên hoặc kéo trên màn hình để lăn bi.',
        level: 'MÀN {n}', start: 'BẮT ĐẦU', exit: 'ĐÍCH', tiltHint: 'Nghiêng máy để lăn bi · nhặt sao để cộng điểm',
        dragHint: 'Kéo trên màn hình hoặc dùng phím mũi tên để lăn bi',
        cleared: 'TỚI ĐÍCH!', spare: 'Dư {s} giây → thêm {n} sao ở màn sau', timeUp: 'HẾT GIỜ!',
        points: 'ĐIỂM', mazes: '{n} màn · +{s} giây', starPts: 'sao +{n}', newBest: 'KỶ LỤC MỚI!', yourBest: 'Cao nhất: {score}',
        rank: 'Hạng tạm thời: #{rank} (3 ngày)', again: 'CHƠI LẠI', toMap: 'VỀ BẢN ĐỒ', trialAgain: 'XEM QC CHƠI THỬ THÊM',
        trialNote: 'Ván chơi thử – không tính hạng', unlocked: 'Đã mở khóa {game}!',
        keyHint: 'Ăn chìa khóa để mở lỗ đích!', key2Hint: 'Ăn đủ 2 chìa khóa để mở lỗ đích!', keyCount: 'Chìa khóa {n}/2', exitOpen: 'ĐÍCH ĐÃ MỞ!',
        ballsHome: 'Bi về đích: {n}/2', l2Kicker: 'QUA 16 MÀN · LÊN', l2Title: 'CẤP ĐỘ 2', l2Sub: 'Thêm 1 viên bi!',
        l2Line1: '• Cả 2 bi lăn cùng lúc theo độ nghiêng, va vào nhau thì nảy.',
        l2Line2: '• Có 2 lỗ đích, mỗi lỗ nhận 1 bi. Bi rơi trước nằm chờ trong lỗ.',
        l2Line3: '• Cả 2 bi rơi mới qua màn: cộng số giây còn lại.', tapContinue: 'Chạm để tiếp tục',
    },
    en: {
        gameNo: 'GAME 8', title: 'TILT MAZE', subtitle: 'Tilt to roll, grab stars, drop through the exit',
        best: 'Best: {score} points', play: 'PLAY', howTo: 'HOW TO PLAY', gotIt: 'GOT IT',
        tut1T: '1. Tilt the phone', tut1: 'The ball rolls the way you tilt. Tilt harder to roll faster.',
        tut2T: '2. Grab stars', tut2: 'Silver +2, gold +4. Stars sit in dead ends: the detour is up to you.',
        tut3T: '3. Drop through the exit', tut3: 'The ball falls into the next maze. Clear a maze: + the seconds left.',
        tut4T: '4. Beat the clock', tut4: 'Time up = game over. Every 10 s left = 1 extra star in the next maze.',
        calibT: 'Hold the phone comfortably', calib: 'The angle you hold it at now counts as flat. Tilt away from it to roll.',
        noSensor: 'No tilt sensor found: use the arrow keys or drag on the screen to roll the ball.',
        level: 'MAZE {n}', start: 'START', exit: 'EXIT', tiltHint: 'Tilt to roll · grab stars for points',
        dragHint: 'Drag on the screen or use the arrow keys to roll',
        cleared: 'MADE IT!', spare: '{s} s left → {n} extra star(s) next', timeUp: "TIME'S UP!",
        points: 'POINTS', mazes: '{n} mazes · +{s} s', starPts: 'stars +{n}', newBest: 'NEW BEST!', yourBest: 'Best: {score}',
        rank: 'Temporary rank: #{rank} (3 days)', again: 'PLAY AGAIN', toMap: 'BACK TO MAP', trialAgain: 'WATCH AD, TRY AGAIN',
        trialNote: 'Trial round – not ranked', unlocked: '{game} unlocked!',
        keyHint: 'Grab the key to open the exit!', key2Hint: 'Grab both keys to open the exit!', keyCount: 'Key {n}/2', exitOpen: 'EXIT OPEN!',
        ballsHome: 'Balls home: {n}/2', l2Kicker: '16 MAZES CLEARED · UP TO', l2Title: 'LEVEL 2', l2Sub: 'One more ball!',
        l2Line1: '• Both balls roll together with the tilt and bounce off each other.',
        l2Line2: '• Two exit holes, one ball each. The first ball waits in its hole.',
        l2Line3: '• Both balls in = maze cleared: + the seconds left.', tapContinue: 'Tap to continue',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['roll', 'bump', 'star_silver', 'star_gold', 'star_bonus', 'exit', 'land', 'tick', 'tock', 'alarm', 'start', 'button', 'key', 'unlock'] as const;
type SoundName = typeof SOUNDS[number];
/** Accelerometer started once per app run (iOS asks for motion permission on the first start). */
let sensorOn = false;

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

/** Drives TiltMaze.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game08TiltMazeTicker')
export class Game08TiltMazeTicker extends Component {
    owner: TiltMaze | null = null;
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
type FontKind = 'pt' | 'qb' | 'qm';     // Paytone One, Quicksand Bold, Quicksand Medium
const FONTS: Record<FontKind, TTFFont | null> = { pt: null, qb: null, qm: null };
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = k !== 'qm'; }   // fallback while loading only
}
function makeText(parent: Node, s: string, size: number, col: Color, k: FontKind = 'qb', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, k);
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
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
/** White title text with dark outline + dark drop shadow (design: -webkit-text-stroke + text-shadow). */
function bigText(parent: Node, s: string, size: number, col: Color, x: number, y: number, outline: number, drop: number): Label {
    if (drop > 0) {
        const sh = makeText(parent, s, size, C.ink, 'pt');
        sh.enableOutline = true; sh.outlineColor = C.ink; sh.outlineWidth = outline;
        sh.node.setPosition(x, y - drop);
    }
    const l = makeText(parent, s, size, col, 'pt');
    l.enableOutline = true; l.outlineColor = C.ink; l.outlineWidth = outline;
    l.node.setPosition(x, y);
    return l;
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
/** Small seeded PRNG (seeded randomly per maze since 2026-12-04). */
function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ---------------------------------------------------------------- maze

interface Cell { x: number; y: number; }
interface StarSpot { x: number; y: number; value: number; kind: 'silver' | 'gold' | 'bonus'; }
/** Grid maze, row 0 at the TOP. right[x][y] = wall on the right of (x,y); down[x][y] = wall under (x,y). */
interface Maze {
    w: number; h: number;
    right: boolean[][]; down: boolean[][];
    start: Cell; goal: Cell;
    starts: Cell[]; goals: Cell[];   // level 2: 2 starts (top corners) + 2 exits (bottom corners); level 1: [start], [goal]
    path: Cell[];               // shortest path start -> goal (level 2: the longer of the two ball paths)
    junctions: number;          // cells with 3+ openings
    deadEnds: Cell[];           // off the main path, farthest from it first
    stars: StarSpot[];
    keys: Cell[];               // from maze KEY_FROM: the exit stays shut until the ball(s) pick up ALL these keys
    seconds: number;
    minSeconds: number;         // floor for the per-maze time cut (TIME_CUT_FROM)
}
/** Key + locked exit from this maze on (user 2026-12-04). */
const KEY_FROM = 3;
/** Two keys (both needed) from this maze on (user 2026-12-27). */
const KEY2_FROM = 12;
/** From this maze on (user 2026-12-15): the clock is cut by 2 s at mazes 5–9, 3 s at 10–14, 4 s at 15–19… (+1 s every
 *  TIME_CUT_STEP mazes); one-ball exits in hard spots. */
const TIME_CUT_FROM = 5;
const TIME_CUT_STEP = 5;
function timeCut(no: number): number { return no < TIME_CUT_FROM ? 0 : 1 + Math.floor(no / TIME_CUT_STEP); }
const HARD_GOAL_FROM = 5;
/** Time floor: seconds per step of the shortest path (the normal time is 1.2 x TIME_MUL ≈ 0.92 s per step). */
const MIN_SEC_PER_STEP = 0.6;

function openings(m: Maze, x: number, y: number): Cell[] {
    const o: Cell[] = [];
    if (x < m.w - 1 && !m.right[x][y]) o.push({ x: x + 1, y });
    if (x > 0 && !m.right[x - 1][y]) o.push({ x: x - 1, y });
    if (y < m.h - 1 && !m.down[x][y]) o.push({ x, y: y + 1 });
    if (y > 0 && !m.down[x][y - 1]) o.push({ x, y: y - 1 });
    return o;
}

/** Growing-tree maze + a few extra openings (loops). Random each time (size / difficulty from the maze number's tier). */
/** Every maze's time x TIME_MUL: −10 % after play-testing (user 2026-11-28), then −15 % (user 2026-12-04) = 0.765,
 *  rounded to whole seconds. */
const TIME_MUL = 0.9 * 0.85;
/** On top of TIME_MUL (user 2026-12-27): mazes 1–12 −25 %, from maze 13 −10 %. */
function levelTimeMul(no: number): number { return no <= 12 ? 0.75 : 0.9; }

function buildMaze(n: number, tier: Tier, startLeft: boolean, bonus: number, fixedSeconds: number, keyCount = 0, two = false,
    hardGoal = false, startX = -1): Maze {
    // random maze every time (user 2026-12-04; was seeded by the maze number = same maze for everyone)
    const rnd = mulberry32(Math.floor(Math.random() * 0xFFFFFFFF) ^ (n * 7919));
    const { w, h } = tier;
    const right: boolean[][] = [], down: boolean[][] = [];
    for (let x = 0; x < w; x++) { right.push(new Array(h).fill(true)); down.push(new Array(h).fill(true)); }
    // one ball: startX >= 0 = the column under the previous maze's exit hole (hard-goal mazes, 2026-12-15)
    const start: Cell = !two && startX >= 0 ? { x: Math.max(0, Math.min(w - 1, startX)), y: 0 }
        : startLeft || two ? { x: 0, y: 0 } : { x: w - 1, y: 0 };
    let goal: Cell = startLeft ? { x: w - 1, y: h - 1 } : { x: 0, y: h - 1 };
    const starts: Cell[] = two ? [{ x: 0, y: 0 }, { x: w - 1, y: 0 }] : [start];
    let goals: Cell[] = two ? [{ x: 0, y: h - 1 }, { x: w - 1, y: h - 1 }] : [goal];
    const seen: boolean[][] = [];
    for (let x = 0; x < w; x++) seen.push(new Array(h).fill(false));
    const carve = (a: Cell, b: Cell) => {
        if (a.x === b.x) down[a.x][Math.min(a.y, b.y)] = false; else right[Math.min(a.x, b.x)][a.y] = false;
    };
    const active: Cell[] = [start];
    seen[start.x][start.y] = true;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (active.length) {
        const i = rnd() < tier.p ? Math.floor(rnd() * active.length) : active.length - 1;
        const c = active[i];
        const opts: Cell[] = [];
        for (const [dx, dy] of dirs) {
            const nx = c.x + dx, ny = c.y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && !seen[nx][ny]) opts.push({ x: nx, y: ny });
        }
        if (!opts.length) { active.splice(i, 1); continue; }
        const nb = opts[Math.floor(rnd() * opts.length)];
        carve(c, nb); seen[nb.x][nb.y] = true; active.push(nb);
    }
    // loops: open random inner walls
    const cand: [boolean, number, number][] = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
        if (x < w - 1 && right[x][y]) cand.push([true, x, y]);
        if (y < h - 1 && down[x][y]) cand.push([false, x, y]);
    }
    for (let k = 0; k < tier.loops && cand.length; k++) {
        const j = Math.floor(rnd() * cand.length);
        const [isR, x, y] = cand.splice(j, 1)[0];
        if (isR) right[x][y] = false; else down[x][y] = false;
    }
    const m: Maze = { w, h, right, down, start, goal, starts, goals, path: [], junctions: 0, deadEnds: [], stars: [], keys: [], seconds: 0, minSeconds: 0 };
    if (hardGoal && !two) {
        const g = pickHardGoal(m, start, rnd);
        if (g) { goal = g; goals = [g]; m.goal = g; m.goals = goals; }
    }
    // shortest paths (BFS)
    const key = (c: Cell) => c.x * 100 + c.y;
    const shortest = (from: Cell, to: Cell): Cell[] => {
        const par = new Map<number, Cell | null>();
        par.set(key(from), null);
        const q: Cell[] = [from];
        while (q.length) {
            const c = q.shift()!;
            for (const nb of openings(m, c.x, c.y)) if (!par.has(key(nb))) { par.set(key(nb), c); q.push(nb); }
        }
        const out: Cell[] = [];
        let c: Cell | null = to;
        while (c) { out.unshift(c); c = par.get(key(c)) ?? null; }
        return out;
    };
    // level 2: each ball goes to the exit that makes the longer of the two trips shortest
    let paths: Cell[][];
    if (two) {
        const a = [shortest(starts[0], goals[0]), shortest(starts[1], goals[1])];
        const b = [shortest(starts[0], goals[1]), shortest(starts[1], goals[0])];
        const longest = (pp: Cell[][]) => Math.max(pp[0].length, pp[1].length);
        paths = longest(a) <= longest(b) ? a : b;
        paths.sort((p1, p2) => p2.length - p1.length);
    } else paths = [shortest(start, goal)];
    m.path = paths[0];
    const mainCells: Cell[] = [];
    const onPath = new Set<number>();
    paths.forEach((pp) => pp.forEach((p) => { if (!onPath.has(key(p))) { onPath.add(key(p)); mainCells.push(p); } }));
    // distance of every cell from the main path(s)
    const dist = new Map<number, number>();
    const q2: Cell[] = [...mainCells];
    mainCells.forEach((p) => dist.set(key(p), 0));
    while (q2.length) {
        const p = q2.shift()!;
        for (const nb of openings(m, p.x, p.y)) if (!dist.has(key(nb))) { dist.set(key(nb), dist.get(key(p))! + 1); q2.push(nb); }
    }
    const offPath: Cell[] = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
        const k = openings(m, x, y).length;
        if (k >= 3) m.junctions++;
        if (!onPath.has(x * 100 + y)) offPath.push({ x, y });
    }
    const dead = offPath.filter((p) => openings(m, p.x, p.y).length === 1);
    const byDist = (a: Cell, b: Cell) => (dist.get(key(b)) ?? 0) - (dist.get(key(a)) ?? 0);
    dead.sort(byDist);
    const rest = offPath.filter((p) => openings(m, p.x, p.y).length !== 1).sort(byDist);
    m.deadEnds = dead;
    // key: in a dead end off the main path, picked at random among the farther half (or the farthest other cell);
    // the stars then avoid its cell. Its detour (there and back) is added to the time below.
    // 2 keys (user 2026-12-27): different cells, spread out when possible; each detour is added to the time.
    let keyDetour = 0;
    const isGoal = (c: Cell) => goals.some((g) => g.x === c.x && g.y === c.y);
    const taken = (c: Cell) => m.keys.some((k) => k.x === c.x && k.y === c.y);
    for (let k = 0; k < keyCount; k++) {
        const base = dead.length ? dead.slice(0, Math.max(keyCount, Math.ceil(dead.length / 2))) : rest;
        const free = base.filter((c) => !taken(c) && !isGoal(c));
        const far = free.filter((c) => m.keys.every((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) > 2));
        const pool = far.length ? far : free;
        let cell: Cell | null = pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
        if (cell) keyDetour += dist.get(key(cell)) ?? 0;
        else {
            // no dead end left: a cell on the main path (not a start / exit, not used yet)
            const onMain = m.path.filter((c, i) => i > 0 && i < m.path.length - 1 && !taken(c) && !isGoal(c));
            cell = onMain.length ? onMain[Math.floor(onMain.length * (k + 1) / (keyCount + 1))] : null;
        }
        if (cell) m.keys.push(cell);
    }
    const keyFree = (list: Cell[]) => list.filter((p) => m.keys.every((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 1));
    // stars: spread out (Manhattan distance > 2)
    const spots: Cell[] = [];
    const pick = (list: Cell[], count: number) => {
        for (const p of list) {
            if (spots.length >= count) break;
            if (spots.every((s) => Math.abs(s.x - p.x) + Math.abs(s.y - p.y) > 2)) spots.push(p);
        }
    };
    pick(keyFree(dead), tier.stars);
    const normal = spots.length;
    pick(keyFree(dead), normal + bonus);
    if (spots.length < normal + bonus) pick(keyFree(rest), normal + bonus);
    spots.forEach((p, i) => {
        if (i < normal) {
            // the farthest dead end is gold when there are 2 stars; tier 3 gives a gold star on its 2nd maze
            const gold = (tier.stars === 2 && i === 0) || (tier.stars === 1 && tier.p > 0 && n % 2 === 0);
            m.stars.push({ x: p.x, y: p.y, value: gold ? 4 : 2, kind: gold ? 'gold' : 'silver' });
        } else m.stars.push({ x: p.x, y: p.y, value: 2, kind: 'bonus' });
    });
    // time (design D): 1 ball = 5 + 1.2 x shortest path (steps) + 0.3 x junctions;
    // 2 balls = 8 + 1.2 x longer path + 0.6 x shorter path + 0.3 x junctions; + the key detour; rounded UP to 5 s
    const steps = m.path.length - 1;
    const raw = two
        ? 8 + 1.2 * steps + 0.6 * (paths[1].length - 1) + 0.3 * m.junctions + 1.2 * 2 * keyDetour
        : 5 + 1.2 * steps + 0.3 * m.junctions + 1.2 * 2 * keyDetour;
    m.seconds = fixedSeconds > 0 ? fixedSeconds : Math.ceil(raw / 5) * 5;
    const floorSteps = steps + 2 * keyDetour + (two ? 0.5 * (paths[1].length - 1) : 0);
    m.minSeconds = Math.max(10, Math.ceil(4 + MIN_SEC_PER_STEP * floorSteps));
    return m;
}

/**
 * Hard exit spot (user 2026-12-15): a dead end in the lower 60 % of the board, not a corner (a corner is easy: tilt
 * diagonally and the ball rests there), inside the board if possible, at least 70 % of the farthest distance from
 * the start; random among the farthest third. null = keep the corner.
 */
function pickHardGoal(m: Maze, start: Cell, rnd: () => number): Cell | null {
    const { w, h } = m;
    const dist: number[][] = [];
    for (let x = 0; x < w; x++) dist.push(new Array(h).fill(-1));
    dist[start.x][start.y] = 0;
    const q: Cell[] = [start];
    let maxD = 0;
    while (q.length) {
        const c = q.shift()!;
        for (const nb of openings(m, c.x, c.y)) if (dist[nb.x][nb.y] < 0) {
            dist[nb.x][nb.y] = dist[c.x][c.y] + 1; maxD = Math.max(maxD, dist[nb.x][nb.y]); q.push(nb);
        }
    }
    const corner = (c: Cell) => (c.x === 0 || c.x === w - 1) && (c.y === 0 || c.y === h - 1);
    const all: Cell[] = [];
    for (let x = 0; x < w; x++) for (let y = Math.floor(h * 0.4); y < h; y++) {
        const c = { x, y };
        if (!corner(c) && dist[x][y] >= maxD * 0.7) all.push(c);
    }
    const deadEnd = all.filter((c) => openings(m, c.x, c.y).length === 1);
    const inner = deadEnd.filter((c) => c.x > 0 && c.x < w - 1 && c.y < h - 1);
    const pool = inner.length ? inner : deadEnd.length ? deadEnd : all;
    if (!pool.length) return null;
    pool.sort((a, b) => dist[b.x][b.y] - dist[a.x][a.y]);
    const top = pool.slice(0, Math.max(1, Math.ceil(pool.length / 3)));
    return top[Math.floor(rnd() * top.length)];
}

/** Maze number (1-based) -> tier: level 1 = mazes 1–16, level 2 = mazes 17+ (tier 14 repeats after maze 28). */
function tierOf(n: number): Tier {
    if (!isTwo(n)) return TIERS[Math.min(TIERS.length - 1, Math.floor((n - 1) / 2))];
    return TIERS2[Math.min(TIERS2.length - 1, Math.floor((n - LEVEL1_MAZES - 1) / 2))];
}

// ---------------------------------------------------------------- the game

type Phase = 'loading' | 'menu' | 'calib' | 'playing' | 'dropping' | 'levelup' | 'timeup' | 'result';
/** One rolling ball (level 2 has two). `done` = dropped into an exit hole. */
interface BallSt { x: number; y: number; vx: number; vy: number; trail: { x: number; y: number }[]; done: boolean; }
interface Seg { x1: number; y1: number; x2: number; y2: number; }
interface Board {
    node: Node;              // container (moves during the drop transition)
    maze: Maze;
    cs: number;              // cell size
    ox: number; oy: number;  // top-left of the grid in container coordinates
    walls: Seg[];
    wallR: number;           // half wall thickness
    starNodes: (Node | null)[];
    keyNodes: (Node | null)[];   // keys still lying in the maze (null = taken)
    keysLeft: number;        // keys still to pick up before the exit opens
    lidNodes: Node[];        // padlocked lid over each exit hole while locked
    locked: boolean;         // exits shut until every key is taken
    holes: { x: number; y: number; full: boolean }[];   // exit holes (container coordinates); full = a ball waits in it
    balls: { node: Node; g: Graphics; op: UIOpacity }[]; // one per start cell; shown / hidden with UIOpacity (CLAUDE.md)
    trailG: Graphics;
    chip: Node | null;       // level 2: "Balls home n/2" under the board
}

export class TiltMaze implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game08TiltMazeTicker;
    private readonly audio: AudioSource;          // one-shot effects
    private readonly rollSrc: AudioSource;        // looping rolling sound
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private rollVol = 0;
    private lastBumpAt = -1;
    private lastTickSec = -1;
    private readonly fixedSeconds: number;
    private readonly startMaze: number;
    private readonly sens: number;
    private readonly flip: number;

    private top = 0; private bottom = 0; private hudY = 0;
    private areaTop = 0; private areaBottom = 0;

    // nodes
    private stage!: Node;
    private hud!: Node;
    private clockNode!: Node;
    private clockG!: Graphics;
    private timeLabel!: Label;
    private levelLabel!: Label;
    private scoreLabel!: Label;
    private scorePill!: Graphics;
    private edgeG!: Graphics;
    private fx!: Node;
    private hintNode: Node | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private time = 0;
    private board: Board | null = null;
    private oldBoard: Board | null = null;
    private mazeNo = 1;
    private score = 0;
    private mazesCleared = 0;
    private starPoints = 0;
    private starsTaken = { silver: 0, gold: 0, bonus: 0 };
    private wallHits = 0;
    private actions = 0;
    private playedMs = 0;
    private timeLeft = 0;
    private timeTotal = 1;
    private phaseT = 0;
    private balls: BallSt[] = [];
    private landed = false;              // drop transition: the balls of the new maze are in
    private lastOutcome: RoundOutcome | null = null;

    // input
    private acc = { x: 0, y: 0, z: 0 };
    private sensorAt = -1;         // time of the last accelerometer event
    private calibSum = { x: 0, y: 0, z: 0, n: 0 };
    private base: { x: number; y: number; z: number } | null = null;   // neutral gravity direction (unit)
    private sign = 1;              // +1 = spec convention (reaction vector), -1 = inverted platform
    private keys = { l: false, r: false, u: false, d: false };
    private dragFrom: { x: number; y: number } | null = null;
    private drag = { x: 0, y: 0 };

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.fixedSeconds = devNum('lbTime', 0, 0, 999);
        this.startMaze = Math.round(devNum('lbLevel', 1, 1, 999));
        this.sens = devNum('lbSens', 1, 0.2, 5);
        this.flip = devParam('lbFlip') === '1' ? -1 : 1;
        this.ticker = ctx.root.addComponent(Game08TiltMazeTicker);
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.rollSrc = makeNode('rollSound', ctx.root).addComponent(AudioSource);
        this.rollSrc.loop = true;
        this.rollSrc.volume = 0;
        this.ticker.owner = this;
        input.on(Input.EventType.DEVICEMOTION, this.onMotion, this);
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            [this.timeLabel, this.scoreLabel].forEach((l) => applyFont(l, 'pt'));
            applyFont(this.levelLabel, 'qb');
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; this.setRoll(false); }
    resume(): void { this.paused = false; }
    /** "Play again" from the pause menu: a new round starts right away (tap = user gesture, sensor can start). */
    restart(): void { this.paused = false; this.enableSensor(); this.startRound(); }
    onAudioChanged(a: AudioState): void {
        this.sfxOn = a.sfx;
        if (!a.sfx) { this.setRoll(false); this.audio.stop(); }
    }
    onLanguageChanged(): void {
        if (this.phase === 'menu') { if (this.overlay?.name === 'howto') this.showHowTo(); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.updateHud();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.rollSrc.stop();
        this.audio.stop();
        input.off(Input.EventType.DEVICEMOTION, this.onMotion, this);
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        input.setAccelerometerEnabled(false);
        sensorOn = false;
    }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => {
            const roll = this.snd.roll;
            if (roll) this.rollSrc.clip = roll;
        });
    }

    private play(name: SoundName, volume = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, Math.max(0, Math.min(1, volume)));
    }

    /** Rolling loop: plays only while a maze is being played; its volume follows the ball's speed (see playTick). */
    private setRoll(on: boolean): void {
        if (on && this.sfxOn && this.rollSrc.clip) {
            if (!this.rollSrc.playing) { this.rollSrc.volume = 0; this.rollVol = 0; this.rollSrc.play(); }
        } else if (this.rollSrc.playing) { this.rollSrc.pause(); this.rollVol = 0; this.rollSrc.volume = 0; }
    }

    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const one = (path: string) => new Promise<TTFFont | null>((res) => {
            b.load(path, TTFFont, (err: Error | null, f: TTFFont) => res(err ? null : f));
        });
        return Promise.all([one('fonts/PaytoneOne-Regular'), one('fonts/Quicksand-Bold'), one('fonts/Quicksand-Medium')])
            .then(([pt, qb, qm]) => { FONTS.pt = pt; FONTS.qb = qb; FONTS.qm = qm; });
    }

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.top = H / 2 - inset.top;
        this.bottom = -H / 2 + inset.bottom;
        this.hudY = this.top - 50 * U;
        this.areaTop = this.top - 100 * U;
        this.areaBottom = this.bottom + 56 * U;
        const root = this.ctx.root;

        const bg = makeNode('bg', root, W, H).addComponent(Graphics);
        bg.fillColor = C.bg; bg.rect(-W / 2, -H / 2, W, H); bg.fill();
        bg.fillColor = withAlpha(C.bgGlow, 0.55); bg.ellipse(0, H * 0.18, W * 0.75, H * 0.38); bg.fill();
        bg.fillColor = withAlpha(C.bgGlow, 0.35); bg.ellipse(0, H * 0.2, W * 0.5, H * 0.25); bg.fill();

        this.stage = makeNode('stage', root, W, H);
        this.fx = makeNode('fx', root, W, H);

        // HUD (design): desk clock + countdown + "MÀN n", score pill on the right. Starts right of Core's pause button.
        this.hud = makeNode('hud', root, W, 90 * U);
        const left = Math.max(70 * U, this.ctx.reservedTopLeft.width + 8 * U) - W / 2;
        const pillRight = W / 2 - 16 * U;
        const groupCx = (left + pillRight - 80 * U) / 2;
        this.clockNode = makeNode('clock', this.hud, 80 * U, 80 * U);
        this.clockNode.setPosition(groupCx - 40 * U, this.hudY);
        this.clockG = this.clockNode.addComponent(Graphics);
        this.levelLabel = makeText(this.hud, '', Math.round(12 * U), C.muted, 'qb', 0, HorizontalTextAlignment.LEFT);
        this.levelLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.levelLabel.node.setPosition(groupCx + 2 * U, this.hudY + 17 * U);
        this.timeLabel = makeText(this.hud, '0:00', Math.round(34 * U), C.white, 'pt', 0, HorizontalTextAlignment.LEFT);
        this.timeLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.timeLabel.enableOutline = true; this.timeLabel.outlineColor = C.ink; this.timeLabel.outlineWidth = Math.max(1, Math.round(1.5 * U));
        this.timeLabel.node.setPosition(groupCx, this.hudY - 6 * U);
        const pillNode = makeNode('scorePill', this.hud);
        this.scorePill = pillNode.addComponent(Graphics);
        this.scoreLabel = makeText(this.hud, '0', Math.round(22 * U), C.ink, 'pt', 0, HorizontalTextAlignment.RIGHT);
        this.scoreLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.scoreLabel.node.setPosition(pillRight - 12 * U, this.hudY);
        this.scoreLabel.node.on(Node.EventType.SIZE_CHANGED, () => this.drawScorePill());
        this.hud.active = false;

        this.edgeG = makeNode('edge', root, W, H).addComponent(Graphics);

        // fallback control: drag anywhere = virtual stick (finger travel from the touch point)
        const touch = makeNode('touch', root, W, H);
        touch.setSiblingIndex(this.hud.getSiblingIndex());
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            const p = e.getUILocation();
            this.dragFrom = { x: p.x, y: p.y };
            this.drag = { x: 0, y: 0 };
            if (this.phase === 'playing') this.actions++;
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this.dragFrom) return;
            const p = e.getUILocation();
            const k = 0.5 / (T.dragRange * this.U);
            let dx = (p.x - this.dragFrom.x) * k, dy = (p.y - this.dragFrom.y) * k;
            const L = Math.hypot(dx, dy);
            if (L > 0.5) { dx *= 0.5 / L; dy *= 0.5 / L; }
            this.drag = { x: dx, y: dy };
        });
        const endDrag = () => { this.dragFrom = null; this.drag = { x: 0, y: 0 }; };
        touch.on(Node.EventType.TOUCH_END, endDrag);
        touch.on(Node.EventType.TOUCH_CANCEL, endDrag);
    }

    // ---------------------------------------------------------------- input

    /** Must run inside a tap (iOS asks for motion permission only during a user gesture). */
    private enableSensor(): void {
        if (sensorOn) return;
        sensorOn = true;
        input.setAccelerometerInterval(16);
        input.setAccelerometerEnabled(true);
    }
    private onMotion(e: EventAcceleration): void {
        this.acc = { x: e.acc.x, y: e.acc.y, z: e.acc.z };
        this.sensorAt = this.time;
        // calibrate during the 3-2-1, or late (permission granted after the countdown) during the first moments of play
        if (this.phase === 'calib' || (this.phase === 'playing' && !this.base)) {
            this.calibSum.x += e.acc.x; this.calibSum.y += e.acc.y; this.calibSum.z += e.acc.z; this.calibSum.n++;
        }
    }
    private onKeyDown(e: EventKeyboard): void { this.setKey(e.keyCode, true); }
    private onKeyUp(e: EventKeyboard): void { this.setKey(e.keyCode, false); }
    private setKey(k: KeyCode, down: boolean): void {
        if (k === KeyCode.ARROW_LEFT || k === KeyCode.KEY_A) this.keys.l = down;
        else if (k === KeyCode.ARROW_RIGHT || k === KeyCode.KEY_D) this.keys.r = down;
        else if (k === KeyCode.ARROW_UP || k === KeyCode.KEY_W) this.keys.u = down;
        else if (k === KeyCode.ARROW_DOWN || k === KeyCode.KEY_S) this.keys.d = down;
        else return;
        if (down && this.phase === 'playing') this.actions++;
    }
    private sensorLive(): boolean { return this.sensorAt >= 0 && this.time - this.sensorAt < 1; }

    /** Tilt in screen space (x right, y up), roughly sin(angle away from neutral). */
    private tilt(): { x: number; y: number } {
        let tx = 0, ty = 0;
        if (this.base && this.sensorLive()) {
            const s = this.sign;
            const L = Math.hypot(this.acc.x, this.acc.y, this.acc.z) || 1;
            // gravity direction = -(reaction vector) in the spec convention
            const gx = -s * this.acc.x / L, gy = -s * this.acc.y / L;
            tx = (gx - this.base.x) * this.flip * this.sens;
            ty = (gy - this.base.y) * this.flip * this.sens;
        }
        tx += (this.keys.r ? T.keyTilt : 0) - (this.keys.l ? T.keyTilt : 0) + this.drag.x;
        ty += (this.keys.u ? T.keyTilt : 0) - (this.keys.d ? T.keyTilt : 0) + this.drag.y;
        const L = Math.hypot(tx, ty);
        if (L < T.deadZone) return { x: 0, y: 0 };
        return { x: tx, y: ty };
    }

    /** End of the 3-2-1: the angle the player holds becomes "flat". */
    private finishCalibration(): void {
        const c = this.calibSum;
        if (c.n > 0) {
            const ax = c.x / c.n, ay = c.y / c.n, az = c.z / c.n;
            const L = Math.hypot(ax, ay, az) || 1;
            // Players hold the phone top-up: in the spec convention the reaction vector then has y > 0 (z > 0 when flat).
            this.sign = Math.abs(ay / L) > 0.25 ? Math.sign(ay) || 1 : Math.sign(az) || 1;
            this.base = { x: -this.sign * ax / L, y: -this.sign * ay / L, z: -this.sign * az / L };
        } else this.base = null;
    }

    // ---------------------------------------------------------------- overlays

    private clearOverlay(): void { this.overlay?.destroy(); this.overlay = null; }
    private newOverlay(name: string, alpha = 255): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        if (alpha > 0) {
            g.fillColor = withAlpha(C.bg, alpha / 255); g.rect(-W / 2, -H / 2, W, H); g.fill();
            if (alpha === 255) {
                g.fillColor = withAlpha(C.bgGlow, 0.55); g.ellipse(0, H * 0.18, W * 0.75, H * 0.38); g.fill();
                g.fillColor = withAlpha(C.bgGlow, 0.35); g.ellipse(0, H * 0.2, W * 0.5, H * 0.25); g.fill();
            }
        }
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design "Màn bắt đầu"). */
    private showMenu(): void {
        this.phase = 'menu';
        this.hud.active = false;
        this.edgeG.clear();
        const { U } = this;
        const { n } = this.newOverlay('menu');
        const top = this.top;
        makeText(n, this.ctx.t('gameNo'), Math.round(14 * U), C.muted, 'qb').node.setPosition(0, top - 92 * U);
        bigText(n, this.ctx.t('title'), Math.round(58 * U), C.white, 0, top - 138 * U, Math.round(2 * U), 5 * U);
        makeText(n, this.ctx.t('subtitle'), Math.round(15 * U), C.soft, 'qb', this.W - 40 * U).node.setPosition(0, top - 186 * U);
        // tilted tray with a small maze, the ball rolling
        const demo = buildMaze(9001, { w: 6, h: 6, p: 0, loops: 1, stars: 1 }, true, 0, 0);
        const holder = makeNode('demo', n);
        holder.setPosition(0, top - 345 * U);
        holder.angle = 4;
        const b = this.drawBoard(holder, demo, 0, 0, 200 * U, 200 * U, false);
        const at = Math.min(1.5, demo.path.length - 1);
        const p0 = demo.path[Math.floor(at)], p1 = demo.path[Math.ceil(at)];
        const cx = (p0.x + p1.x) / 2, cy = (p0.y + p1.y) / 2;
        b.balls[0].node.setPosition(b.ox + (cx + 0.5) * b.cs, b.oy - (cy + 0.5) * b.cs);
        this.drawBall(b.balls[0].g, b.cs * 0.3, false);
        // best score
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        const by = top - 490 * U;
        const bl = makeText(n, this.ctx.t('best', { score: best }), Math.round(16 * U), C.soft, 'qb');
        bl.node.setPosition(12 * U, by);
        const trophy = makeNode('trophy', n).addComponent(Graphics);
        const placeTrophy = () => {
            if (!bl.isValid) return;
            const tw = bl.node.getComponent(UITransform)!.width;
            trophy.clear();
            this.drawTrophy(trophy, 12 * U - tw / 2 - 16 * U, by, 20 * U, C.yellow);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, placeTrophy); placeTrophy();
        // buttons
        const b1 = this.bottom + 166 * U;
        this.button(n, this.ctx.t('play'), 0, b1, 250 * U, 62 * U, true, () => this.onPlay(), 'play');
        this.button(n, this.ctx.t('howTo'), 0, b1 - 82 * U, 250 * U, 62 * U, false, () => { this.enableSensor(); this.showHowTo(); }, 'help');
    }

    private onPlay(): void {
        this.enableSensor();
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showHowTo(); return; }
        this.startRound();
    }

    /** How to play (design "Cách chơi"): four cards + GOT IT. */
    private showHowTo(): void {
        this.phase = 'menu';
        const { U, W } = this;
        const { n, g } = this.newOverlay('howto');
        bigText(n, this.ctx.t('howTo'), Math.round(36 * U), C.white, 0, this.top - 104 * U, Math.round(1.5 * U), 4 * U);
        const cw = W - 44 * U, ch = 104 * U;
        let cy = this.top - 190 * U;
        const arts: ((g: Graphics, x: number, y: number) => void)[] = [
            (gg, x, y) => this.drawPhone(gg, x, y, 0.42 * U),
            (gg, x, y) => { this.drawStar(gg, x - 14 * U, y + 4 * U, 13 * U, 'silver'); this.drawStar(gg, x + 14 * U, y + 4 * U, 13 * U, 'gold'); },
            (gg, x, y) => this.drawHole(gg, x, y, 18 * U, 46 * U),
            (gg, x, y) => this.drawClock(gg, x, y, 60 * U, 0.6, false),
        ];
        ['1', '2', '3', '4'].forEach((k, i) => {
            g.fillColor = C.ink; g.roundRect(-cw / 2, cy - ch / 2 - 4 * U, cw, ch, 20 * U); g.fill();
            g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.roundRect(-cw / 2, cy - ch / 2, cw, ch, 20 * U); g.fill(); g.stroke();
            const ax = -cw / 2 + 14 * U + 38 * U;
            g.fillColor = C.board; g.strokeColor = C.dot; g.lineWidth = 2 * U;
            g.roundRect(ax - 38 * U, cy - 38 * U, 76 * U, 76 * U, 16 * U); g.fill(); g.stroke();
            const art = makeNode('art', n).addComponent(Graphics);
            arts[i](art, ax, cy);
            const tx = -cw / 2 + 104 * U, tw = cw / 2 - 14 * U - tx;
            const tl = makeText(n, this.ctx.t(`tut${k}T`), Math.round(18 * U), C.ink, 'pt', tw, HorizontalTextAlignment.LEFT);
            tl.node.setPosition(tx + tw / 2, cy + 26 * U);
            const bl = makeText(n, this.ctx.t(`tut${k}`), Math.round(14 * U), C.cardText, 'qm', tw, HorizontalTextAlignment.LEFT);
            bl.verticalAlign = VerticalTextAlignment.TOP;
            bl.node.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
            bl.node.setPosition(tx + tw / 2, cy + 12 * U);
            cy -= ch + 14 * U;
        });
        this.button(n, this.ctx.t('gotIt'), 0, this.bottom + 87 * U, 250 * U, 62 * U, true, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.enableSensor();
            this.startRound();
        }, 'play');
    }

    // ---------------------------------------------------------------- round

    private startRound(): void {
        this.setRoll(false);
        this.clearOverlay();
        this.fx.destroyAllChildren();
        this.hintNode?.destroy(); this.hintNode = null;
        this.stage.destroyAllChildren();
        this.board = null; this.oldBoard = null;
        this.mazeNo = this.startMaze;
        this.keyHintShown = false; this.key2HintShown = false; this.timePoints = 0; this.score = 0; this.mazesCleared = 0; this.starPoints = 0; this.starsTaken = { silver: 0, gold: 0, bonus: 0 };
        this.wallHits = 0; this.actions = 0; this.playedMs = 0;
        this.keys = { l: false, r: false, u: false, d: false };
        this.board = this.makeBoard(this.mazeNo, 0, 0);
        this.placeBallAtStart();
        this.hud.active = true;
        this.updateHud();
        this.drawScorePill();
        this.ctx.roundStarted();
        this.showCalibration();
    }

    /** "Hold the phone comfortably" + 3-2-1 (design "Lấy mốc phẳng"). Measures the neutral angle. */
    private showCalibration(): void {
        this.phase = 'calib';
        this.phaseT = 0;
        this.calibSum = { x: 0, y: 0, z: 0, n: 0 };
        const { U } = this;
        const { n, g } = this.newOverlay('calib', 0);
        // dim only the board area
        g.fillColor = withAlpha(C.ink, 0.55); g.rect(-this.W / 2, this.areaBottom - 20 * U, this.W, this.areaTop - this.areaBottom + 20 * U); g.fill();
        const y0 = this.top - 230 * U;
        const art = makeNode('phone', n).addComponent(Graphics);
        this.drawPhone(art, 0, y0, 1.1 * U);
        bigText(n, this.ctx.t('calibT'), Math.round(26 * U), C.white, 0, y0 - 105 * U, Math.round(1 * U), 0);
        const msg = makeText(n, this.ctx.t('calib'), Math.round(16 * U), C.white, 'qb', 290 * U);
        msg.node.setPosition(0, y0 - 158 * U);
        msg.node.name = 'calibMsg';
        const num = bigText(n, '3', Math.round(110 * U), C.yellow, 0, y0 - 265 * U, Math.round(4 * U), 8 * U);
        num.node.name = 'calibNum';
    }

    private calibTick(dt: number): void {
        this.phaseT += dt;
        const left = Math.max(0, Math.ceil(T.calib - this.phaseT));
        const n = this.overlay;
        if (n) {
            const labels = n.getComponentsInChildren(Label);
            labels.forEach((l: Label) => { if (l.string.length <= 1 && l.fontSize > 60 * this.U) l.string = String(Math.max(1, left)); });
            if (this.phaseT > 1 && !this.sensorLive()) {
                const msg = n.getChildByName('calibMsg')?.getComponent(Label);
                if (msg && msg.string !== this.ctx.t('noSensor')) msg.string = this.ctx.t('noSensor');
            }
        }
        if (this.phaseT >= T.calib) {
            this.finishCalibration();
            this.clearOverlay();
            this.play('start', 0.8);
            this.beginMaze();
            this.showHint();
        }
    }

    private showHint(): void {
        this.hintNode?.destroy();
        const U = this.U;
        const n = makeNode('hint', this.ctx.root);
        const y = this.areaBottom - 22 * U;
        const g = n.addComponent(Graphics);
        const l = makeText(n, this.ctx.t(this.base ? 'tiltHint' : 'dragHint'), Math.round(14 * U), C.white, 'qb');
        l.node.setPosition(0, y);
        const draw = () => {
            if (!l.isValid) return;
            const w = Math.min(this.W - 20 * U, l.node.getComponent(UITransform)!.width + 28 * U), h = 34 * U;
            g.clear(); g.fillColor = new Color(0, 0, 0, 72); g.roundRect(-w / 2, y - h / 2, w, h, 14 * U); g.fill();
        };
        l.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
        this.hintNode = n;
    }

    private beginMaze(): void {
        this.lastTickSec = -1;
        const m = this.board!.maze;
        this.timeTotal = m.seconds;
        this.timeLeft = m.seconds;
        this.phase = 'playing';
        this.phaseT = 0;
        this.updateHud();
        if (m.keys.length >= 2 && !this.key2HintShown) { this.key2HintShown = true; this.keyHintShown = true; this.showKeyHint('key2Hint'); }
        else if (m.keys.length && !this.keyHintShown) { this.keyHintShown = true; this.showKeyHint('keyHint'); }
    }

    /** Every ball of the current maze on its start cell, shown, still. */
    private placeBallAtStart(): void {
        const b = this.board!;
        this.balls = b.maze.starts.map((s, i) => {
            const x = b.ox + (s.x + 0.5) * b.cs, y = b.oy - (s.y + 0.5) * b.cs;
            const bn = b.balls[i];
            Tween.stopAllByTarget(bn.node);
            bn.node.setPosition(x, y);
            bn.node.setScale(1, 1, 1);
            bn.op.opacity = 255;
            this.drawBall(bn.g, b.cs * 0.3, i === 1);
            return { x, y, vx: 0, vy: 0, trail: [], done: false };
        });
        this.updateTwoChip(b);
    }

    /** Level 2 chip under the board: two small balls (done = full + tick) and "Balls home n/2". */
    private updateTwoChip(b: Board): void {
        if (!b.chip || !b.chip.isValid) return;
        const U = this.U;
        const n = b.maze.starts.length === 2 ? this.balls.filter((x) => x.done).length : 0;
        const l = b.chip.getChildByName('text')?.getComponent(Label);
        if (l) l.string = this.ctx.t('ballsHome', { n });
        const ig = b.chip.getChildByName('icons')?.getComponent(Graphics);
        if (!ig) return;
        ig.clear();
        [0, 1].forEach((i) => {
            const done = !!this.balls[i]?.done, x = (i - 0.5) * 20 * U, r = 7.5 * U, a = done ? 1 : 0.45;
            const c0 = i === 1 ? C.copper0 : C.steel0, c1 = i === 1 ? C.copper1 : C.steel1, c2 = i === 1 ? C.copper2 : C.steel2;
            ig.fillColor = withAlpha(c0, a); ig.circle(x, 0, r); ig.fill();
            ig.fillColor = withAlpha(c1, a); ig.circle(x - r * 0.1, r * 0.1, r * 0.78); ig.fill();
            ig.fillColor = withAlpha(c2, a); ig.circle(x - r * 0.25, r * 0.28, r * 0.42); ig.fill();
            ig.strokeColor = withAlpha(C.ink, a); ig.lineWidth = 1.5 * U; ig.circle(x, 0, r); ig.stroke();
            if (done) {
                ig.strokeColor = C.white; ig.lineWidth = 2.4 * U; ig.lineCap = Graphics.LineCap.ROUND; ig.lineJoin = Graphics.LineJoin.ROUND;
                ig.moveTo(x - 4 * U, 0); ig.lineTo(x - 1 * U, -3 * U); ig.lineTo(x + 4 * U, 3 * U); ig.stroke();
            }
        });
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.paused) return;
        this.time += dt;
        switch (this.phase) {
            case 'calib': this.calibTick(dt); break;
            case 'playing': this.playTick(dt); break;
            case 'dropping': this.dropTick(dt); break;
            case 'levelup':
                this.phaseT += dt;
                if (this.phaseT >= T.levelUpDelay && !this.overlay) this.showLevel2Intro();
                break;
            case 'timeup':
                this.phaseT += dt;
                this.clockNode.angle = Math.sin(this.phaseT * 45) * 8 * Math.max(0, 1 - this.phaseT);
                if (this.phaseT >= T.timeoutT) this.endRound();
                break;
            default: break;
        }
    }

    private playTick(dt: number): void {
        const b = this.board!;
        this.playedMs += dt * 1000;
        this.phaseT += dt;
        if (this.hintNode && (this.phaseT > T.hintT || this.mazeNo > this.startMaze)) {
            const h = this.hintNode; this.hintNode = null;
            const op = h.addComponent(UIOpacity);
            tween(op).to(0.3, { opacity: 0 }).call(() => h.destroy()).start();
        }
        if (!this.base && this.calibSum.n >= 12) this.finishCalibration();
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
            this.timeLeft = 0;
            if (!this.ctx.info.devMode) { this.onTimeUp(); return; }      // developer mode: keep playing at 0 s
        }
        // tick-tock every second during the last 5 seconds
        if (this.timeLeft <= T.lowTime) {
            const sec = Math.ceil(this.timeLeft);
            if (sec !== this.lastTickSec) { this.lastTickSec = sec; this.play(sec % 2 === 0 ? 'tick' : 'tock', 0.9); }
        }

        // --- physics (every ball still rolling; same tilt for all)
        const U = this.U;
        const t = this.tilt();
        const ax = t.x * T.gravity * U, ay = t.y * T.gravity * U;
        const damp = Math.exp(-T.friction * dt);
        const maxS = T.maxSpeed * U;
        const r = b.cs * 0.3;
        const hr = b.cs * 0.36;
        const reach = r + b.wallR;
        const live = this.balls.filter((bs) => !bs.done);
        for (const bs of live) {
            bs.vx += ax * dt; bs.vy += ay * dt;
            bs.vx *= damp; bs.vy *= damp;
            const sp = Math.hypot(bs.vx, bs.vy);
            if (sp > maxS) { bs.vx *= maxS / sp; bs.vy *= maxS / sp; }
            const steps = Math.max(1, Math.ceil(Math.hypot(bs.vx, bs.vy) * dt / (r * 0.35)));
            const h = dt / steps;
            for (let s = 0; s < steps; s++) {
                bs.x += bs.vx * h; bs.y += bs.vy * h;
                this.collideWalls(b, bs, reach);
            }
        }
        // level 2: the two balls bounce off each other
        if (live.length === 2) {
            const [p, q] = live;
            const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.0001;
            if (d < 2 * r) {
                const nx = dx / d, ny = dy / d, push = (2 * r - d) / 2;
                p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push;
                const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
                if (rel < 0) {
                    const j = -(1 + T.ballBounce) * rel / 2;
                    p.vx -= j * nx; p.vy -= j * ny; q.vx += j * nx; q.vy += j * ny;
                    if (-rel > 90 * U && this.time - this.lastBumpAt > 0.07) {
                        this.lastBumpAt = this.time;
                        this.play('bump', Math.min(1, -rel / (650 * U)) * 0.8);
                    }
                }
                // a push may have moved a ball into a wall: settle again
                this.collideWalls(b, p, reach); this.collideWalls(b, q, reach);
            }
        }
        // exit holes: gentle pull near a free hole, a ball falls in when its centre is well inside
        if (!b.locked) {
            for (const bs of live) {
                for (let k = 0; k < b.holes.length; k++) {
                    const ho = b.holes[k];
                    if (ho.full) continue;
                    const dh = Math.hypot(ho.x - bs.x, ho.y - bs.y);
                    if (dh < hr) { bs.vx += (ho.x - bs.x) * 18 * dt; bs.vy += (ho.y - bs.y) * 18 * dt; }
                    if (dh < hr * 0.55) { this.sinkBall(b, this.balls.indexOf(bs), k); break; }
                }
            }
        }
        if (this.phase !== 'playing') return;           // the last ball just fell in: next maze
        let fastest = 0;
        this.balls.forEach((bs, i) => {
            if (bs.done) return;
            b.balls[i].node.setPosition(bs.x, bs.y);
            fastest = Math.max(fastest, Math.hypot(bs.vx, bs.vy));
            bs.trail.push({ x: bs.x, y: bs.y });
            if (bs.trail.length > 12) bs.trail.shift();
        });
        // rolling sound: louder when faster (smoothed; the fastest ball)
        this.setRoll(true);
        const target = fastest < 12 * U ? 0 : 0.08 + 0.62 * Math.min(1, fastest / (520 * U));
        this.rollVol += (target - this.rollVol) * Math.min(1, dt * 12);
        this.rollSrc.volume = this.rollVol;
        this.drawTrail(b);

        for (const bs of this.balls) {
            if (bs.done) continue;
            // stars
            b.maze.stars.forEach((st, i) => {
                if (!b.starNodes[i]) return;
                const sx = b.ox + (st.x + 0.5) * b.cs, sy = b.oy - (st.y + 0.5) * b.cs;
                if (Math.hypot(sx - bs.x, sy - bs.y) < r + b.cs * 0.2) this.takeStar(b, i);
            });
            // key
            b.maze.keys.forEach((kc, i) => {
                if (!b.keyNodes[i]) return;
                const kx = b.ox + (kc.x + 0.5) * b.cs, ky = b.oy - (kc.y + 0.5) * b.cs;
                if (Math.hypot(kx - bs.x, ky - bs.y) < r + b.cs * 0.2) this.takeKey(b, i);
            });
        }
        this.updateHud();
    }

    /** Push a ball out of every wall it overlaps and bounce it (with the knock sound). */
    private collideWalls(b: Board, bs: BallSt, reach: number): void {
        const U = this.U;
        for (const w of b.walls) {
            const ex = w.x2 - w.x1, ey = w.y2 - w.y1;
            const L2 = ex * ex + ey * ey;
            let u = L2 > 0 ? ((bs.x - w.x1) * ex + (bs.y - w.y1) * ey) / L2 : 0;
            u = Math.max(0, Math.min(1, u));
            const qx = w.x1 + ex * u, qy = w.y1 + ey * u;
            const dx = bs.x - qx, dy = bs.y - qy;
            const d2 = dx * dx + dy * dy;
            if (d2 >= reach * reach) continue;
            const d = Math.sqrt(d2) || 0.0001;
            const nx = dx / d, ny = dy / d;
            bs.x = qx + nx * reach; bs.y = qy + ny * reach;
            const vn = bs.vx * nx + bs.vy * ny;
            if (vn < 0) {
                bs.vx -= (1 + T.bounce) * vn * nx; bs.vy -= (1 + T.bounce) * vn * ny;
                if (-vn > 160 * U) this.wallHits++;
                if (-vn > 90 * U && this.time - this.lastBumpAt > 0.07) {
                    this.lastBumpAt = this.time;
                    this.play('bump', Math.min(1, -vn / (650 * U)) * 0.9);
                }
            }
        }
    }

    private takeStar(b: Board, i: number): void {
        const st = b.maze.stars[i];
        const sn = b.starNodes[i]!;
        b.starNodes[i] = null;
        this.starPoints += st.value;
        this.starsTaken[st.kind]++;
        this.play(st.kind === 'gold' ? 'star_gold' : st.kind === 'bonus' ? 'star_bonus' : 'star_silver');
        this.setScore(this.score + st.value);
        const op = sn.addComponent(UIOpacity);
        tween(sn).to(0.25, { scale: new Vec3(1.7, 1.7, 1) }, { easing: 'quadOut' }).start();
        tween(op).to(0.25, { opacity: 0 }).call(() => sn.destroy()).start();
        // floating "+2 / +4"
        const p = sn.getWorldPosition();
        const local = this.fx.getComponent(UITransform)!.convertToNodeSpaceAR(p);
        const col = st.kind === 'gold' ? C.gold : st.kind === 'bonus' ? C.green : C.white;
        const l = bigText(this.fx, `+${st.value}`, Math.round(26 * this.U), col, local.x, local.y + 10 * this.U, Math.round(2 * this.U), 0);
        const ln = l.node;
        const lop = ln.addComponent(UIOpacity);
        tween(ln).by(0.7, { position: new Vec3(0, 40 * this.U, 0) }, { easing: 'quadOut' }).start();
        tween(lop).delay(0.4).to(0.3, { opacity: 0 }).call(() => ln.destroy()).start();
    }

    /** Key picked up: it flies to the exit; when it was the last one the lid pops off and the hole opens (user 2026-12-04).
     *  From maze 12 there are 2 keys (user 2026-12-27): the first one only shows "Key 1/2". */
    private takeKey(b: Board, i: number): void {
        const kn = b.keyNodes[i]!;
        const hx = b.holes[0].x, hy = b.holes[0].y;
        b.keyNodes[i] = null;
        b.keysLeft--;
        const last = b.keysLeft <= 0;
        if (last) b.locked = false;
        this.play('key');
        Tween.stopAllByTarget(kn);
        kn.setSiblingIndex(kn.parent!.children.length - 1);
        if (!last && this.board === b && this.phase === 'playing') {
            const tn = makeNode('keyCount', this.fx);
            tn.setPosition(0, this.top - 200 * this.U);
            bigText(tn, this.ctx.t('keyCount', { n: b.maze.keys.length - b.keysLeft }), Math.round(24 * this.U), C.yellow, 0, 0, Math.round(2 * this.U), 3 * this.U);
            this.floatAway(tn, 1.0);
        }
        tween(kn).to(0.45, { position: new Vec3(hx, hy, 0), scale: new Vec3(0.6, 0.6, 1) }, { easing: 'quadInOut' })
            .call(() => {
                kn.destroy();
                if (!b.node.isValid || !last) return;
                this.play('unlock');
                const lids = b.lidNodes;
                b.lidNodes = [];
                for (const lid of lids) {
                    if (!lid.isValid) continue;
                    const op = lid.addComponent(UIOpacity);
                    tween(lid).to(0.3, { scale: new Vec3(1.5, 1.5, 1), angle: 25 }, { easing: 'quadOut' }).start();
                    tween(op).to(0.3, { opacity: 0 }).call(() => lid.destroy()).start();
                }
                if (this.board === b && this.phase === 'playing') {
                    const tn = makeNode('open', this.fx);
                    tn.setPosition(0, this.top - 200 * this.U);
                    bigText(tn, this.ctx.t('exitOpen'), Math.round(28 * this.U), C.yellow, 0, 0, Math.round(2 * this.U), 3 * this.U);
                    this.floatAway(tn, 1.2);
                }
            }).start();
    }

    /** First maze with a key in a round: a short hint chip at the top. */
    private showKeyHint(textKey: 'keyHint' | 'key2Hint'): void {
        const U = this.U;
        const chip = makeNode('keyHint', this.fx);
        chip.setPosition(0, this.top - 250 * U);
        const cg = chip.addComponent(Graphics);
        const kg = makeNode('icon', chip).addComponent(Graphics);
        const cl = makeText(chip, this.ctx.t(textKey), Math.round(15 * U), C.ink, 'qb');
        cl.node.setPosition(12 * U, 0);
        const draw = () => {
            if (!cl.isValid) return;
            const tw = cl.node.getComponent(UITransform)!.width;
            const w = tw + 58 * U, h = 36 * U;
            cg.clear(); cg.fillColor = C.yellow; cg.strokeColor = C.ink; cg.lineWidth = 3 * U;
            cg.roundRect(-w / 2, -h / 2, w, h, 12 * U); cg.fill(); cg.stroke();
            kg.node.setPosition(12 * U - tw / 2 - 18 * U, 0);
            kg.clear(); this.drawKey(kg, 11 * U);
        };
        cl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
        this.floatAway(chip, 3.2);
    }
    private keyHintShown = false;
    private key2HintShown = false;
    private timePoints = 0;

    private setScore(s: number): void { this.score = s; this.updateHud(); }

    // ---------------------------------------------------------------- exit hole → next maze

    /** A ball drops into a free exit hole. Level 2: it waits there (smaller); the maze is cleared when every ball is in. */
    private sinkBall(b: Board, i: number, k: number): void {
        const bs = this.balls[i], ho = b.holes[k];
        bs.done = true; bs.vx = 0; bs.vy = 0; bs.trail = [];
        ho.full = true;
        this.play('exit');
        const left = this.balls.some((x) => !x.done);
        tween(b.balls[i].node).to(0.25, { position: new Vec3(ho.x, ho.y, 0), scale: left ? new Vec3(0.72, 0.72, 1) : new Vec3(0.45, 0.45, 1) },
            { easing: 'quadIn' }).start();
        this.updateTwoChip(b);
        if (!left) this.reachExit();
    }

    /** Every ball is in: score, the next maze below, the drop transition (or the LEVEL 2 screen first). */
    private reachExit(): void {
        const b = this.board!;
        this.phase = 'dropping';
        this.phaseT = 0;
        this.landed = false;
        this.mazesCleared++;
        // score = seconds left on the clock (user 2026-12-04; was +1 per maze), as the clock shows them (rounded up)
        const gain = Math.max(1, Math.ceil(this.timeLeft));
        this.timePoints += gain;
        this.setScore(this.score + gain);
        const spare = Math.floor(this.timeLeft);
        const bonus = Math.min(T.bonusMax, Math.floor(spare / T.bonusEvery));
        b.trailG.clear();
        this.setRoll(false);
        // next maze below; the next start sits under this hole (exit alternates left/right; level 2: both corners)
        this.mazeNo++;
        this.oldBoard = b;
        const next = this.makeBoard(this.mazeNo, bonus, -this.H);
        next.balls.forEach((x) => { x.op.opacity = 0; });
        this.board = next;
        // first two-ball maze: the "LEVEL 2" screen before the drop (clock stopped)
        if (isTwo(this.mazeNo) && !isTwo(this.mazeNo - 1)) this.phase = 'levelup';
        // texts
        const U = this.U;
        // shadow + text in one node so they fade together (the shadow used to stay on screen, black)
        const tn = makeNode('cleared', this.fx);
        tn.setPosition(0, this.top - 200 * U);
        bigText(tn, this.ctx.t('cleared') + '  +' + gain, Math.round(32 * U), C.yellow, 0, 0, Math.round(2 * U), 4 * U);
        this.floatAway(tn, 1.3);
        if (bonus > 0) {
            const chip = makeNode('chip', this.fx);
            chip.setPosition(0, this.top - 250 * U);
            const cg = chip.addComponent(Graphics);
            const cl = makeText(chip, this.ctx.t('spare', { s: spare, n: bonus }), Math.round(15 * U), C.ink, 'qb');
            const draw = () => {
                if (!cl.isValid) return;
                const w = cl.node.getComponent(UITransform)!.width + 28 * U, h = 34 * U;
                cg.clear(); cg.fillColor = C.white; cg.strokeColor = C.ink; cg.lineWidth = 3 * U;
                cg.roundRect(-w / 2, -h / 2, w, h, 12 * U); cg.fill(); cg.stroke();
            };
            cl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            this.floatAway(chip, 1.6);
        }
    }

    private floatAway(n: Node, life: number): void {
        const op = n.addComponent(UIOpacity);
        n.setScale(0.6, 0.6, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(life - 0.3).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    /** Old maze slides up, new maze rises from below, the ball drops in (all tick-driven so pause freezes it). */
    private dropTick(dt: number): void {
        this.phaseT += dt;
        const t = this.phaseT, H = this.H;
        const slide = Math.max(0, Math.min(1, (t - 0.3) / 0.6));
        const e = slide < 0.5 ? 2 * slide * slide : 1 - Math.pow(-2 * slide + 2, 2) / 2;
        if (this.oldBoard) this.oldBoard.node.setPosition(0, e * H);
        this.board!.node.setPosition(0, -H + e * H);
        if (t >= 0.9 && !this.landed) {
            this.landed = true;
            this.oldBoard?.node.destroy(); this.oldBoard = null;
            this.placeBallAtStart();
            for (const bn of this.board!.balls) {
                bn.node.setScale(1.6, 1.6, 1);
                tween(bn.node).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'bounceOut' }).start();
            }
            this.play('land', 0.9);
        }
        if (t >= T.dropT) this.beginMaze();
    }

    /** Design "Lên cấp độ 2": kicker, LEVEL 2, "One more ball!", a small 2-ball maze, 3 rules, tap to continue. */
    private showLevel2Intro(): void {
        const { U } = this;
        const { n } = this.newOverlay('level2', 245);
        const top = this.top;
        makeText(n, this.ctx.t('l2Kicker'), Math.round(14 * U), C.muted, 'qb').node.setPosition(0, top - 92 * U);
        bigText(n, this.ctx.t('l2Title'), Math.round(52 * U), C.yellow, 0, top - 136 * U, Math.round(2 * U), 6 * U);
        bigText(n, this.ctx.t('l2Sub'), Math.round(26 * U), C.white, 0, top - 186 * U, Math.round(1 * U), 0);
        const demo = buildMaze(9002, { w: 6, h: 6, p: 0.2, loops: 1, stars: 2 }, true, 0, 0, 0, true);
        const holder = makeNode('demo', n);
        holder.setPosition(0, top - 362 * U);
        this.drawBoard(holder, demo, 0, 0, 250 * U, 250 * U, false);
        let y = top - 530 * U;
        for (const k of ['l2Line1', 'l2Line2', 'l2Line3']) {
            const l = makeText(n, this.ctx.t(k), Math.round(15 * U), C.white, 'qb', 320 * U, HorizontalTextAlignment.LEFT);
            l.verticalAlign = VerticalTextAlignment.TOP;
            l.node.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
            l.node.setPosition(0, y);
            y -= 46 * U;
        }
        makeText(n, this.ctx.t('tapContinue'), Math.round(14 * U), C.muted, 'qb').node.setPosition(0, this.bottom + 40 * U);
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        n.on(Node.EventType.TOUCH_END, () => {
            if (this.phase !== 'levelup' || this.paused) return;
            this.play('button');
            this.clearOverlay();
            this.phase = 'dropping';
            this.phaseT = 0;
        });
    }

    // ---------------------------------------------------------------- time up & result

    private onTimeUp(): void {
        this.setRoll(false);
        this.play('alarm');
        this.phase = 'timeup';
        this.phaseT = 0;
        this.updateHud();
        const U = this.U;
        bigText(this.fx, this.ctx.t('timeUp'), Math.round(46 * U), C.white, 0, (this.areaTop + this.areaBottom) / 2, Math.round(2 * U), 5 * U);
    }

    private endRound(): void {
        this.setRoll(false);
        this.phase = 'result';
        this.clockNode.angle = 0;
        this.hintNode?.destroy(); this.hintNode = null;
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.actions,
            extra: {
                timePoints: this.timePoints,
                mazes: this.mazesCleared, lastMaze: this.mazeNo, silver: this.starsTaken.silver, gold: this.starsTaken.gold,
                bonus: this.starsTaken.bonus, wallHits: this.wallHits, sensor: this.base ? 1 : 0,
            },
        });
        this.showResult(outcome);
    }

    /** Result (design "Kết quả", common layout): TIME'S UP, score card, new best, best, unlock progress, rank, buttons. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.fx.destroyAllChildren();
        this.edgeG.clear();
        const { U } = this;
        const { n, g } = this.newOverlay('result', 235);
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        let y = this.top - 92 * U;
        // title with a red clock icon
        const title = bigText(n, this.ctx.t('timeUp'), Math.round(40 * U), C.white, 22 * U, y, Math.round(2 * U), 5 * U);
        const ic = makeNode('icon', n).addComponent(Graphics);
        const titleY = y;   // `y` moves on below; the icon is redrawn when the font loads (bug 2026-12-04: icon landed under the notes)
        const placeIcon = () => {
            if (!title.isValid) return;
            const tw = title.node.getComponent(UITransform)!.width;
            ic.clear(); this.drawSmallClock(ic, 22 * U - tw / 2 - 24 * U, titleY, 32 * U, C.red);
        };
        title.node.on(Node.EventType.SIZE_CHANGED, placeIcon); placeIcon();
        // score card (coral tray + cream inside)
        const cw = 290 * U, newBest = o.newBest && !o.trial;
        const ch = (newBest ? 268 : 232) * U;
        const cTop = y - 40 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2 - 4 * U, cTop - ch - 12 * U, cw + 8 * U, ch + 8 * U, 32 * U); g.fill();
        g.fillColor = C.trayEdge; g.roundRect(-cw / 2, cTop - ch - 8 * U, cw, ch, 30 * U); g.fill();
        g.fillColor = C.tray; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(-cw / 2, cTop - ch, cw, ch, 30 * U); g.fill(); g.stroke();
        g.fillColor = C.board; g.roundRect(-cw / 2 + 16 * U, cTop - ch + 16 * U, cw - 32 * U, ch - 32 * U, 20 * U); g.fill();
        let cy = cTop - 46 * U;
        makeText(n, this.ctx.t('points'), Math.round(14 * U), C.cardMuted, 'qb').node.setPosition(0, cy);
        cy -= 56 * U;
        makeText(n, String(o.score), Math.round(96 * U), C.ink, 'pt').node.setPosition(0, cy);
        cy -= 62 * U;
        // chips: "N mazes" + "stars +X"
        const chipRow = makeNode('chips', n);
        chipRow.setPosition(0, cy);
        const c1 = makeText(chipRow, this.ctx.t('mazes', { n: this.mazesCleared, s: this.timePoints }), Math.round(13 * U), C.ink, 'qb');
        const c2 = makeText(chipRow, this.ctx.t('starPts', { n: this.starPoints }), Math.round(13 * U), C.ink, 'qb');
        const chipG = chipRow.addComponent(Graphics);
        const layoutChips = () => {
            if (!c1.isValid || !c2.isValid) return;
            const w1 = c1.node.getComponent(UITransform)!.width + 18 * U, w2 = c2.node.getComponent(UITransform)!.width + 18 * U;
            const gap = 8 * U, total = w1 + gap + w2, h = 26 * U;
            const x1 = -total / 2 + w1 / 2, x2 = total / 2 - w2 / 2;
            c1.node.setPosition(x1, 0); c2.node.setPosition(x2, 0);
            chipG.clear(); chipG.fillColor = C.white; chipG.strokeColor = C.ink; chipG.lineWidth = 2 * U;
            chipG.roundRect(x1 - w1 / 2, -h / 2, w1, h, 10 * U); chipG.fill(); chipG.stroke();
            chipG.roundRect(x2 - w2 / 2, -h / 2, w2, h, 10 * U); chipG.fill(); chipG.stroke();
        };
        c1.node.on(Node.EventType.SIZE_CHANGED, layoutChips); c2.node.on(Node.EventType.SIZE_CHANGED, layoutChips); layoutChips();
        chipG.node.setSiblingIndex(0);
        cy -= 38 * U;
        if (newBest) {
            const bd = makeNode('badge', n);
            bd.setPosition(0, cy); bd.angle = 3;
            const bg = bd.addComponent(Graphics);
            const bl = makeText(bd, this.ctx.t('newBest'), Math.round(18 * U), C.ink, 'pt');
            const draw = () => {
                if (!bl.isValid) return;
                const w = bl.node.getComponent(UITransform)!.width + 28 * U, h = 34 * U;
                bg.clear(); bg.fillColor = C.yellow; bg.strokeColor = C.ink; bg.lineWidth = 3 * U;
                bg.roundRect(-w / 2, -h / 2, w, h, 12 * U); bg.fill(); bg.stroke();
            };
            bl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            cy -= 38 * U;
        }
        const bestL = makeText(n, this.ctx.t('yourBest', { score: o.best }), Math.round(16 * U), C.ink, 'qb');
        bestL.node.setPosition(12 * U, cy);
        const tg = makeNode('trophy', n).addComponent(Graphics);
        const placeT = () => {
            if (!bestL.isValid) return;
            const tw = bestL.node.getComponent(UITransform)!.width;
            tg.clear(); this.drawTrophy(tg, 12 * U - tw / 2 - 14 * U, cy, 18 * U, C.ink);
        };
        bestL.node.on(Node.EventType.SIZE_CHANGED, placeT); placeT();
        // below the card: unlock progress, rank / trial note
        y = cTop - ch - 44 * U;
        const notes: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(this.ctx.t('unlocked', { game: name })));
            else if (o.progressText) notes.push(o.progressText);
            if (o.rank !== null) notes.push(this.ctx.t('rank', { rank: o.rank }));
        } else notes.push(this.ctx.t('trialNote'));
        for (const s of notes) {
            makeText(n, s, Math.round(15 * U), C.white, 'qb', 300 * U).node.setPosition(0, y);
            y -= 30 * U;
        }
        // buttons
        const b1 = this.bottom + 166 * U;
        if (o.trial) this.button(n, this.ctx.t('trialAgain'), 0, b1, 300 * U, 62 * U, true, () => this.ctx.requestTrialAgain(), 'ad', 19);
        else this.button(n, this.ctx.t('again'), 0, b1, 270 * U, 62 * U, true, () => this.ctx.requestRestart(), 'retry');
        this.button(n, this.ctx.t('toMap'), 0, b1 - 82 * U, 270 * U, 62 * U, false, () => this.ctx.requestExit(), 'map');
    }

    /** Design button: flat fill, 4 U dark outline, thick dark bottom edge. Primary = yellow, secondary = white. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, primary: boolean,
        onTap: () => void, icon: BtnIcon, fontSize = 22): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        g.fillColor = C.ink; g.roundRect(-w / 2 - 2 * U, -h / 2 - 8 * U, w + 4 * U, h + 4 * U, 21 * U); g.fill();
        const face = makeNode('face', n, w, h);
        const fg = face.addComponent(Graphics);
        fg.fillColor = primary ? C.yellow : C.white; fg.strokeColor = C.ink; fg.lineWidth = 4 * U;
        fg.roundRect(-w / 2, -h / 2, w, h, 20 * U); fg.fill(); fg.stroke();
        const lbl = makeText(face, s, Math.round(fontSize * U), C.ink, 'pt');
        addBtnIcon(lbl, icon, Math.round(24 * U), C.ink);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(0, -5 * U));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, () => { face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }

    // ---------------------------------------------------------------- HUD

    private updateHud(): void {
        if (!this.hud.active) return;
        const U = this.U;
        const low = this.phase === 'playing' ? this.timeLeft <= T.lowTime : this.phase === 'timeup';
        const sec = Math.max(0, Math.ceil(this.timeLeft));
        const txt = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        if (this.timeLabel.string !== txt) this.timeLabel.string = txt;
        this.timeLabel.color = low ? C.red : C.white;
        const lv = this.ctx.t('level', { n: this.mazeNo });
        if (this.levelLabel.string !== lv) this.levelLabel.string = lv;
        const sc = String(this.score);
        if (this.scoreLabel.string !== sc) this.scoreLabel.string = sc;
        const frac = this.phase === 'calib' ? 1 : Math.max(0, this.timeLeft / this.timeTotal);
        this.clockG.clear();
        this.drawClock(this.clockG, 0, 0, 74 * U, frac, low);
        if (this.phase === 'playing') this.clockNode.angle = low ? -9 + Math.sin(this.time * 40) * 4 : 0;
        // red screen edge when time is low
        this.edgeG.clear();
        if (low) {
            const { W, H } = this;
            const a = 0.45 + 0.35 * Math.sin(this.time * 8);
            this.edgeG.strokeColor = withAlpha(C.red, a); this.edgeG.lineWidth = 6 * U;
            this.edgeG.rect(-W / 2 + 3 * U, -H / 2 + 3 * U, W - 6 * U, H - 6 * U); this.edgeG.stroke();
        }
    }

    private drawScorePill(): void {
        const U = this.U, g = this.scorePill;
        const tw = this.scoreLabel.node.getComponent(UITransform)!.width;
        const right = this.W / 2 - 16 * U;
        const w = tw + 52 * U, h = 38 * U, y = this.hudY;
        g.clear();
        g.fillColor = C.ink; g.roundRect(right - w, y - h / 2 - 3 * U, w, h, 14 * U); g.fill();
        g.fillColor = C.yellow; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(right - w, y - h / 2, w, h, 14 * U); g.fill(); g.stroke();
        this.starShape(g, right - w + 20 * U, y, 9 * U);
        g.fillColor = C.ink; g.fill();
    }

    // ---------------------------------------------------------------- board

    /** Builds a maze container in the stage at vertical offset `yOff`. */
    private makeBoard(no: number, bonus: number, yOff: number): Board {
        const startLeft = no % 2 === 1;
        const two = isTwo(no), hard = !two && no >= HARD_GOAL_FROM;
        // hard-goal mazes: start in the column under the previous maze's exit hole (same spot across the board width)
        const prev = this.board?.maze;
        const tier = tierOf(no);
        const startX = hard && prev && prev.goals.length === 1 ? Math.floor((prev.goal.x + 0.5) / prev.w * tier.w) : -1;
        const maze = buildMaze(no, tier, startLeft, bonus, this.fixedSeconds, no >= KEY2_FROM ? 2 : no >= KEY_FROM ? 1 : 0, two, hard, startX);
        if (this.fixedSeconds <= 0) {
            maze.seconds = Math.max(5, Math.round(maze.seconds * TIME_MUL * levelTimeMul(no)));
            // from maze 5 (user 2026-12-15; replaces "1 s less after maze 28"): −2 s (5–9), −3 s (10–14), −4 s (15–19)…,
            // never below the path-length floor
            const cut = timeCut(no);
            if (cut > 0) maze.seconds = Math.max(Math.min(maze.seconds, maze.minSeconds), maze.seconds - cut);
        }
        const node = makeNode(`maze${no}`, this.stage, this.W, this.H);
        node.setPosition(0, yOff);
        const availW = this.W - 2 * 32 * this.U;
        const availH = this.areaTop - this.areaBottom - 2 * 28 * this.U;
        const cy = (this.areaTop + this.areaBottom) / 2;
        const board = this.drawBoard(node, maze, 0, cy, availW, availH, true);
        if (maze.starts.length === 2) {
            // "Balls home n/2" chip under the board (design "Màn 17"); it slides with the maze
            const U = this.U;
            const chip = makeNode('twoChip', node);
            chip.setPosition(0, this.areaBottom - 22 * U);
            const cg = chip.addComponent(Graphics);
            const icons = makeNode('icons', chip).addComponent(Graphics);
            const tl = makeText(chip, this.ctx.t('ballsHome', { n: 0 }), Math.round(15 * U), C.ink, 'qb');
            tl.node.name = 'text';
            const draw = () => {
                if (!tl.isValid) return;
                const tw = tl.node.getComponent(UITransform)!.width, w = tw + 72 * U, h = 34 * U;
                tl.node.setPosition(-w / 2 + 58 * U + tw / 2, 0);
                icons.node.setPosition(-w / 2 + 30 * U, 0);
                cg.clear(); cg.fillColor = C.white; cg.strokeColor = C.ink; cg.lineWidth = 3 * U;
                cg.roundRect(-w / 2, -h / 2, w, h, 14 * U); cg.fill(); cg.stroke();
            };
            tl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            board.chip = chip;
        }
        return board;
    }

    /** Draws tray + board + walls + stars + exit hole + ball node into `parent`, centred at (cx, cy). */
    private drawBoard(parent: Node, maze: Maze, cx: number, cy: number, availW: number, availH: number, labels: boolean): Board {
        const U = this.U;
        const cs = Math.min(availW / maze.w, availH / maze.h, 70 * U);
        const bw = cs * maze.w, bh = cs * maze.h;
        const sw = Math.max(4 * U, cs * 0.13);
        const pad = sw, trayPad = 10 * U;
        const ox = cx - bw / 2, oy = cy + bh / 2;
        const g = makeNode('board', parent).addComponent(Graphics);
        // tray: dark outline, thick coral bottom edge
        const tx = ox - pad - trayPad - 4 * U, ty = oy + pad + trayPad + 4 * U;
        const tw = bw + 2 * (pad + trayPad + 4 * U), th = bh + 2 * (pad + trayPad + 4 * U);
        g.fillColor = C.ink; g.roundRect(tx - 4 * U, ty - th - 12 * U, tw + 8 * U, th + 8 * U, 32 * U); g.fill();
        g.fillColor = C.trayEdge; g.roundRect(tx, ty - th - 8 * U, tw, th, 30 * U); g.fill();
        g.fillColor = C.tray; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(tx, ty - th, tw, th, 30 * U); g.fill(); g.stroke();
        // board surface + dot pattern
        g.fillColor = C.board; g.roundRect(ox - pad, oy - bh - pad, bw + 2 * pad, bh + 2 * pad, pad + 4 * U); g.fill();
        g.fillColor = C.dot;
        for (let x = 0; x < maze.w * 2; x++) for (let y = 0; y < maze.h * 2; y++) g.circle(ox + (x + 0.5) * cs / 2, oy - (y + 0.5) * cs / 2, 1.1 * U);
        g.fill();
        // start cell tint(s)
        g.fillColor = withAlpha(C.green, 0.18);
        for (const s of maze.starts) {
            g.roundRect(ox + s.x * cs + sw * 0.8, oy - (s.y + 1) * cs + sw * 0.8, cs - sw * 1.6, cs - sw * 1.6, 8 * U); g.fill();
        }
        // exit hole(s)
        const holes = maze.goals.map((gl) => ({ x: ox + (gl.x + 0.5) * cs, y: oy - (gl.y + 0.5) * cs, full: false }));
        for (const ho of holes) this.drawHole(g, ho.x, ho.y, cs * 0.36, cs);
        // walls (segments in container coordinates)
        const walls: Seg[] = [];
        const add = (x1: number, y1: number, x2: number, y2: number) => walls.push({ x1: ox + x1 * cs, y1: oy - y1 * cs, x2: ox + x2 * cs, y2: oy - y2 * cs });
        for (let x = 0; x < maze.w; x++) for (let y = 0; y < maze.h; y++) {
            if (x < maze.w - 1 && maze.right[x][y]) add(x + 1, y, x + 1, y + 1);
            if (y < maze.h - 1 && maze.down[x][y]) add(x, y + 1, x + 1, y + 1);
        }
        add(0, 0, maze.w, 0); add(0, 0, 0, maze.h); add(maze.w, 0, maze.w, maze.h); add(0, maze.h, maze.w, maze.h);
        const stroke = (col: Color, width: number, dx = 0, dy = 0) => {
            g.strokeColor = col; g.lineWidth = width; g.lineCap = Graphics.LineCap.ROUND;
            for (const w of walls) { g.moveTo(w.x1 + dx, w.y1 + dy); g.lineTo(w.x2 + dx, w.y2 + dy); }
            g.stroke();
        };
        stroke(new Color(0, 0, 0, 40), sw + 2 * U, 2 * U, -3 * U);
        stroke(C.glassEdge, sw + 2 * U);
        stroke(C.glass, sw);
        stroke(new Color(255, 255, 255, 190), Math.max(1.2 * U, sw * 0.28), -0.8 * U, 0.8 * U);
        // locked exit: padlocked lid over the hole until every key is picked up
        const lidNodes: Node[] = [];
        if (maze.keys.length) {
            for (const ho of holes) {
                const lid = makeNode('lid', parent, cs, cs);
                lid.setPosition(ho.x, ho.y);
                this.drawLid(lid.addComponent(Graphics), cs * 0.36, cs);
                lidNodes.push(lid);
            }
        }
        // labels on the board
        if (labels) {
            const fs = Math.round(Math.max(8 * U, cs * 0.16));
            for (const s of maze.starts) {
                const sl = makeText(parent, this.ctx.t('start'), fs, C.green, 'pt');
                sl.node.setPosition(ox + (s.x + 0.5) * cs, oy - (s.y + 0.5) * cs);
            }
            for (const ho of holes) {
                const el = makeText(parent, this.ctx.t('exit'), fs, C.ink, 'pt');
                el.node.setPosition(ho.x, ho.y + cs * 0.36 + fs * 0.7);
            }
        }
        // stars
        const starNodes: (Node | null)[] = [];
        for (const st of maze.stars) {
            const n = makeNode('star', parent, cs, cs);
            n.setPosition(ox + (st.x + 0.5) * cs, oy - (st.y + 0.5) * cs);
            const sg = n.addComponent(Graphics);
            const r = cs * 0.27;
            if (st.kind === 'bonus') {
                sg.fillColor = withAlpha(C.green, 0.16); sg.circle(0, r * 0.25, r * 1.35); sg.fill();
                sg.strokeColor = C.green; sg.lineWidth = 2 * U; sg.circle(0, r * 0.25, r * 1.35); sg.stroke();
            }
            this.drawStar(sg, 0, r * 0.25, r, st.kind === 'gold' ? 'gold' : 'silver');
            const vl = makeText(n, `+${st.value}`, Math.round(Math.max(8 * U, r * 0.75)), st.kind === 'gold' ? C.goldText : C.silverText, 'pt');
            vl.node.setPosition(0, -r * 1.1);
            starNodes.push(n);
        }
        // key
        const keyNodes: (Node | null)[] = maze.keys.map((kc) => {
            const keyNode = makeNode('key', parent, cs, cs);
            keyNode.setPosition(ox + (kc.x + 0.5) * cs, oy - (kc.y + 0.5) * cs);
            this.drawKey(keyNode.addComponent(Graphics), cs * 0.3);
            tween(keyNode).repeatForever(tween(keyNode).to(0.6, { scale: new Vec3(1.12, 1.12, 1) }, { easing: 'sineInOut' })
                .to(0.6, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })).start();
            return keyNode;
        });
        // ball(s) (+ motion trail under them); 2nd ball = copper
        const trailG = makeNode('trail', parent).addComponent(Graphics);
        const balls = maze.starts.map((s, i) => {
            const node = makeNode(i === 0 ? 'ball' : 'ball2', parent, cs, cs);
            const bg = node.addComponent(Graphics);
            const op = node.addComponent(UIOpacity);
            this.drawBall(bg, cs * 0.3, i === 1);
            node.setPosition(ox + (s.x + 0.5) * cs, oy - (s.y + 0.5) * cs);
            return { node, g: bg, op };
        });
        return { node: parent, maze, cs, ox, oy, walls, wallR: sw / 2, starNodes, keyNodes, keysLeft: maze.keys.length, lidNodes, locked: maze.keys.length > 0, holes, balls, trailG, chip: null };
    }

    // ---------------------------------------------------------------- drawing

    private drawHole(g: Graphics, x: number, y: number, r: number, cs: number): void {
        const U = this.U;
        // dashed yellow ring
        g.strokeColor = C.yellow; g.lineWidth = Math.max(2 * U, cs * 0.06); g.lineCap = Graphics.LineCap.BUTT;
        const R = r + cs * 0.08, n = 14;
        for (let i = 0; i < n; i++) {
            const a0 = (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2 / n) * 0.55;
            for (let k = 0; k <= 4; k++) {
                const a = a0 + (a1 - a0) * k / 4;
                if (k === 0) g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); else g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
            }
        }
        g.stroke();
        // hole: dark rings for depth
        g.fillColor = C.hole2; g.circle(x, y, r); g.fill();
        g.fillColor = C.hole1; g.circle(x, y + r * 0.08, r * 0.82); g.fill();
        g.fillColor = C.hole0; g.circle(x, y + r * 0.12, r * 0.55); g.fill();
        g.strokeColor = C.ink; g.lineWidth = 2 * U; g.circle(x, y, r); g.stroke();
        // down arrow
        g.strokeColor = C.yellow; g.lineWidth = Math.max(1.6 * U, cs * 0.05); g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        g.moveTo(x, y + r * 0.45); g.lineTo(x, y - r * 0.35);
        g.moveTo(x - r * 0.32, y - r * 0.05); g.lineTo(x, y - r * 0.37); g.lineTo(x + r * 0.32, y - r * 0.05);
        g.stroke();
    }

    private starShape(g: Graphics, x: number, y: number, r: number): void {
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
            const px = x + rr * Math.cos(a), py = y + rr * Math.sin(a);
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.close();
    }
    /** Gold key (ring + shaft + two teeth), centred on (0, 0), about 2r wide. */
    private drawKey(g: Graphics, r: number): void {
        const U = this.U, lw = Math.max(1.5 * U, r * 0.16);
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
        const cx = -r * 0.55, cy = 0, rr = r * 0.45;
        // shaft + teeth (ink outline first, then gold)
        const shape = (w: number, c: Color) => {
            g.strokeColor = c; g.lineWidth = w;
            g.moveTo(cx + rr * 0.9, cy); g.lineTo(r * 1.0, cy);
            g.moveTo(r * 0.55, cy); g.lineTo(r * 0.55, cy - r * 0.38);
            g.moveTo(r * 0.85, cy); g.lineTo(r * 0.85, cy - r * 0.3);
            g.stroke();
        };
        shape(lw + 3 * U, C.ink);
        shape(lw, C.gold);
        // ring
        g.fillColor = C.ink; g.circle(cx, cy, rr + lw * 0.5 + 1.5 * U); g.fill();
        g.fillColor = C.gold; g.circle(cx, cy, rr + lw * 0.5); g.fill();
        g.fillColor = C.board; g.circle(cx, cy, rr * 0.45); g.fill();
        g.strokeColor = C.ink; g.lineWidth = 1.5 * U; g.circle(cx, cy, rr * 0.45); g.stroke();
        g.fillColor = new Color(255, 255, 255, 170); g.circle(cx - rr * 0.35, cy + rr * 0.45, rr * 0.18); g.fill();
    }

    /** Lid over a locked exit hole: metal disc + small padlock. */
    private drawLid(g: Graphics, r: number, cs: number): void {
        const U = this.U, R = r + cs * 0.06;
        g.fillColor = new Color(0, 0, 0, 50); g.circle(1.5 * U, -2.5 * U, R); g.fill();
        g.fillColor = new Color(0x9A, 0xA4, 0xB4, 255); g.circle(0, 0, R); g.fill();
        g.fillColor = new Color(0xC3, 0xCB, 0xD6, 255); g.circle(0, R * 0.08, R * 0.8); g.fill();
        g.strokeColor = C.ink; g.lineWidth = 2 * U; g.circle(0, 0, R); g.stroke();
        // padlock
        const bw = R * 0.82, bh = R * 0.62, by = -R * 0.38;
        g.strokeColor = C.ink; g.lineWidth = Math.max(2 * U, R * 0.16);
        for (let i = 0; i <= 12; i++) {   // shackle: upper half circle
            const a = Math.PI * i / 12, sx = Math.cos(a) * bw * 0.3, sy = by + bh + Math.sin(a) * bw * 0.3;
            if (i === 0) g.moveTo(sx, by + bh * 0.5);
            g.lineTo(sx, sy);
            if (i === 12) g.lineTo(sx, by + bh * 0.5);
        }
        g.stroke();
        g.fillColor = C.gold; g.roundRect(-bw / 2, by, bw, bh, R * 0.12); g.fill();
        g.strokeColor = C.ink; g.lineWidth = 2 * U; g.roundRect(-bw / 2, by, bw, bh, R * 0.12); g.stroke();
        g.fillColor = C.ink; g.circle(0, by + bh * 0.58, R * 0.09); g.fill();
        g.rect(-R * 0.035, by + bh * 0.18, R * 0.07, bh * 0.36); g.fill();
    }

    private drawStar(g: Graphics, x: number, y: number, r: number, kind: 'silver' | 'gold'): void {
        this.starShape(g, x, y, r);
        g.fillColor = kind === 'gold' ? C.gold : C.silver; g.fill();
        this.starShape(g, x, y, r);
        g.strokeColor = C.ink; g.lineWidth = Math.max(1.5 * this.U, r * 0.12); g.lineJoin = Graphics.LineJoin.ROUND; g.stroke();
        g.fillColor = withAlpha(C.white, 0.9); g.circle(x - r * 0.18, y + r * 0.3, r * 0.12); g.fill();
    }

    /** Steel ball without gradients: layered circles + highlight. Drawn around (0,0) of its own node. */
    private drawBall(g: Graphics, r: number, copper = false): void {
        g.clear();
        g.fillColor = new Color(0, 0, 0, 56); g.ellipse(2.5 * this.U, -r * 0.8, r * 0.95, r * 0.45); g.fill();
        g.fillColor = copper ? C.copper0 : C.steel0; g.circle(0, 0, r); g.fill();
        g.fillColor = copper ? C.copper1 : C.steel1; g.circle(-r * 0.1, r * 0.1, r * 0.8); g.fill();
        g.fillColor = copper ? C.copper2 : C.steel2; g.circle(-r * 0.22, r * 0.24, r * 0.48); g.fill();
        g.fillColor = copper ? C.copperHi : C.white; g.circle(-r * 0.35, r * 0.4, r * 0.18); g.fill();
        g.strokeColor = C.steelLine; g.lineWidth = 1.2 * this.U; g.circle(0, 0, r); g.stroke();
    }

    /** Ghost balls + speed lines behind each fast ball (design: the ball's motion effect). */
    private drawTrail(b: Board): void {
        const g = b.trailG, U = this.U;
        g.clear();
        const r = b.cs * 0.3;
        this.balls.forEach((bs, bi) => {
            if (bs.done) return;
            const sp = Math.hypot(bs.vx, bs.vy);
            if (sp < 140 * U || bs.trail.length < 10) return;
            const k = Math.min(1, (sp - 140 * U) / (500 * U));
            const n = bs.trail.length;
            [[n - 10, 0.16], [n - 7, 0.26], [n - 4, 0.42]].forEach(([i, a]) => {
                const p = bs.trail[i];
                g.fillColor = withAlpha(bi === 1 ? C.copper2 : C.steel1, a * k); g.circle(p.x, p.y, r * 0.96); g.fill();
            });
            if (sp > 320 * U) {
                const ux = bs.vx / sp, uy = bs.vy / sp, nx = -uy, ny = ux;
                g.strokeColor = withAlpha(C.ink, 0.35 * k); g.lineWidth = 2 * U; g.lineCap = Graphics.LineCap.ROUND;
                for (const off of [-0.5, 0, 0.5]) {
                    const x0 = bs.x - ux * r * 1.4 + nx * off * r, y0 = bs.y - uy * r * 1.4 + ny * off * r;
                    const L = r * (off === 0 ? 1.6 : 1.1);
                    g.moveTo(x0, y0); g.lineTo(x0 - ux * L, y0 - uy * L);
                }
                g.stroke();
            }
        });
    }

    /** Desk alarm clock (design): yellow body, two bells, white face; orange pie = time left (clockwise from 12). */
    private drawClock(g: Graphics, x: number, y: number, size: number, frac: number, low: boolean): void {
        const s = size / 120, U = this.U;
        const P = (px: number, py: number): [number, number] => [x + px * s, y + py * s];
        const lw = (v: number) => Math.max(1, v * s);
        g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        // legs
        g.strokeColor = C.ink; g.lineWidth = lw(6);
        g.moveTo(...P(-26, -30)); g.lineTo(...P(-35, -44)); g.moveTo(...P(26, -30)); g.lineTo(...P(35, -44)); g.stroke();
        // bells (half discs facing outwards)
        for (const side of [-1, 1]) {
            const bx = 26 * side, by = 36, R = 16;
            const d = Math.atan2(by, bx);
            for (let i = 0; i <= 16; i++) {
                const a = d - Math.PI / 2 + Math.PI * i / 16;
                const [px, py] = P(bx + Math.cos(a) * R, by + Math.sin(a) * R);
                if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.close();
            g.fillColor = C.yellow; g.fill();
            for (let i = 0; i <= 16; i++) {
                const a = d - Math.PI / 2 + Math.PI * i / 16;
                const [px, py] = P(bx + Math.cos(a) * R, by + Math.sin(a) * R);
                if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.close();
            g.strokeColor = C.ink; g.lineWidth = lw(4); g.stroke();
        }
        // knob
        g.strokeColor = C.ink; g.lineWidth = lw(4);
        g.moveTo(...P(0, 38)); g.lineTo(...P(0, 46)); g.moveTo(...P(-6, 48)); g.lineTo(...P(6, 48)); g.stroke();
        // body + face
        g.fillColor = C.yellow; g.circle(x, y, 37 * s); g.fill();
        g.strokeColor = C.ink; g.lineWidth = lw(5); g.circle(x, y, 37 * s); g.stroke();
        g.fillColor = C.white; g.circle(x, y, 29 * s); g.fill();
        g.strokeColor = C.ink; g.lineWidth = lw(3); g.circle(x, y, 29 * s); g.stroke();
        // remaining-time pie
        const col = low ? C.red : C.clockFace;
        if (frac > 0.001) {
            const r = 25, steps = Math.max(2, Math.ceil(48 * frac));
            g.moveTo(...P(0, 0));
            for (let i = 0; i <= steps; i++) {
                const a = Math.PI / 2 - frac * Math.PI * 2 * i / steps;
                g.lineTo(...P(Math.cos(a) * r, Math.sin(a) * r));
            }
            g.close();
            g.fillColor = withAlpha(col, 0.85); g.fill();
        }
        // ticks
        g.strokeColor = C.ink;
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            g.lineWidth = lw(i % 3 === 0 ? 2.4 : 1.4);
            g.moveTo(...P(22 * Math.sin(a), 22 * Math.cos(a))); g.lineTo(...P(25 * Math.sin(a), 25 * Math.cos(a))); g.stroke();
        }
        // hand at the edge of the pie
        const ha = frac * Math.PI * 2;
        g.lineWidth = lw(3.5);
        g.moveTo(...P(0, 0)); g.lineTo(...P(19 * Math.sin(ha), 19 * Math.cos(ha))); g.stroke();
        g.fillColor = C.ink; g.circle(x, y, 4 * s); g.fill();
        // glint
        g.strokeColor = withAlpha(C.white, 0.9); g.lineWidth = lw(3);
        g.moveTo(...P(-14, 24)); g.lineTo(...P(-3, 29)); g.stroke();
        // ringing marks when low
        if (low) {
            g.strokeColor = C.red; g.lineWidth = lw(3);
            g.moveTo(...P(-46, 30)); g.lineTo(...P(-53, 35)); g.moveTo(...P(-48, 18)); g.lineTo(...P(-57, 18));
            g.moveTo(...P(46, 30)); g.lineTo(...P(53, 35)); g.moveTo(...P(48, 18)); g.lineTo(...P(57, 18));
            g.stroke();
        }
        void U;
    }

    private drawSmallClock(g: Graphics, x: number, y: number, size: number, c: Color): void {
        const s = size / 24;
        g.strokeColor = c; g.lineWidth = 3 * s; g.lineCap = Graphics.LineCap.ROUND;
        g.circle(x, y - 1 * s, 8 * s); g.stroke();
        g.moveTo(x, y + 3 * s); g.lineTo(x, y - 1 * s); g.lineTo(x + 2.5 * s, y - 3 * s);
        g.moveTo(x - 2.5 * s, y + 9.5 * s); g.lineTo(x + 2.5 * s, y + 9.5 * s); g.stroke();
    }

    private drawTrophy(g: Graphics, x: number, y: number, size: number, c: Color): void {
        const s = size / 24;
        g.strokeColor = c; g.lineWidth = 2.4 * s; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        g.moveTo(x - 4 * s, y + 8 * s); g.lineTo(x + 4 * s, y + 8 * s); g.lineTo(x + 4 * s, y + 3 * s);
        g.bezierCurveTo(x + 4 * s, y - 3 * s, x - 4 * s, y - 3 * s, x - 4 * s, y + 3 * s); g.close(); g.stroke();
        g.moveTo(x - 4 * s, y + 6 * s); g.lineTo(x - 7 * s, y + 6 * s); g.bezierCurveTo(x - 7 * s, y + 2 * s, x - 5 * s, y + 1 * s, x - 4 * s, y + 1 * s);
        g.moveTo(x + 4 * s, y + 6 * s); g.lineTo(x + 7 * s, y + 6 * s); g.bezierCurveTo(x + 7 * s, y + 2 * s, x + 5 * s, y + 1 * s, x + 4 * s, y + 1 * s);
        g.moveTo(x, y - 1 * s); g.lineTo(x, y - 5 * s); g.moveTo(x - 3.5 * s, y - 8 * s); g.lineTo(x + 3.5 * s, y - 8 * s);
        g.moveTo(x - 2 * s, y - 5 * s); g.lineTo(x + 2 * s, y - 5 * s);
        g.stroke();
    }

    /** Phone tilted with two curved arrows (calibration + how to play art). */
    private drawPhone(g: Graphics, x: number, y: number, k: number): void {
        const rot = -14 * Math.PI / 180, cs = Math.cos(rot), sn = Math.sin(rot);
        const P = (px: number, py: number): [number, number] => [x + (px * cs - py * sn) * k, y + (px * sn + py * cs) * k];
        g.fillColor = new Color(0, 0, 0, 64); g.ellipse(x, y - 70 * k, 52 * k, 9 * k); g.fill();
        // body (rotated rounded rect approximated by a polygon)
        const rect = (w: number, h: number, r: number) => {
            const pts: [number, number][] = [];
            const corners: [number, number, number][] = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
            for (const [cx, cy, a0] of corners) for (let i = 0; i <= 4; i++) {
                const a = (a0 + i * 22.5) * Math.PI / 180;
                pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
            }
            pts.forEach((p, i) => { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); });
            g.close();
        };
        rect(70, 128, 14); g.fillColor = C.white; g.fill();
        rect(70, 128, 14); g.strokeColor = C.ink; g.lineWidth = 5 * k; g.stroke();
        rect(52, 96, 6); g.fillColor = C.board; g.fill();
        const [bx, by] = P(0, -2);
        g.fillColor = C.steel1; g.circle(bx, by, 9 * k); g.fill();
        g.strokeColor = C.ink; g.lineWidth = 2 * k; g.circle(bx, by, 9 * k); g.stroke();
        g.fillColor = C.white; g.circle(bx - 3 * k, by + 3 * k, 2.5 * k); g.fill();
        // arrows
        g.strokeColor = C.yellow; g.lineWidth = 5 * k; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
            for (let i = 0; i <= 10; i++) {
                const a = (a0 + (a1 - a0) * i / 10) * Math.PI / 180;
                const px = x + (cx + Math.cos(a) * r) * k, py = y + (cy + Math.sin(a) * r) * k;
                if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
        };
        arc(0, 0, 60, 155, 125); g.stroke();
        arc(0, 0, 60, -25, -55); g.stroke();
        void sn;
    }
}

registerGame(NS, (ctx) => new TiltMaze(ctx));
