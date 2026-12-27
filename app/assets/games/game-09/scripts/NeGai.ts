import {
    _decorator, Component, Node, Graphics, Label, RichText, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity,
    TTFFont, tween, Vec3, EventTouch, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-09 – Né Gai / Spike Dodge (temporary name). See GAME-DESIGN.md next to this folder; design canvas
 * https://claude.ai/artifact/RPTwqSwfEuvU3zrP1RvDMh (approved by the user 2026-11-24).
 *
 * A black blob with a red headband and 3 swept-back hairs runs left/right on the floor and jumps.
 * Balls and spike balls come in from both sides, bounce with a fixed height (inertia) and wrap around the
 * screen edges (out on the left = in on the right). Touching anything = out. Score = seconds alive + 2 per star.
 * Step 1 obstacles (GAME-DESIGN "Chướng ngại", types 1–4): normal ball (random size 32–56), spike ball (40–64),
 * straight-falling ball (red shadow warns first), rolling spike wheel (jump over it).
 * Everything that comes in from a side is announced 1 s before by a blinking red "!" tab on that edge.
 *
 * Controls: quick tap = jump; swipe/drag sideways = run that way while the finger stays down, release = stop.
 * A second finger can tap to jump while the first one holds. Desktop: ←/→ or A/D run, Space/↑/W jump.
 * The player wraps around the edges too.
 *
 * Fonts (design, user 2026-11-24; SIL OFL, Latin + Vietnamese copies in fonts/):
 *   Bungee 400 – title "NÉ GAI" (64), "SPIKE DODGE" (16, red), in-game score (54), star count (16), "CÁCH CHƠI" (28),
 *     "HẾT VÁN" (24), result score (80), "KỶ LỤC MỚI!" (13), main buttons CHƠI (22) / CHƠI LẠI (20), "+2" (22), numbers.
 *   Montserrat Bold 700 – secondary buttons (16), "ĐIỂM" (12), "Kỷ lục:" (15), unlock line (14).
 *   Montserrat SemiBold 600 – how-to rows (15), result stats / rank (14), "Chạm ra ngoài để bỏ qua" (12).
 * Core's pause button sits over the top-left corner (nothing of the game there).
 * Sizes are in design units U: the design is 390 x 844 (status bar 47 and home bar 34 included), U = ctx.width / 390.
 *
 * Sounds (art-src/game-09/sfx.py): jump, star, warn, drop, die, start, button, bounce_0..2 (ball lands, by size),
 *   clank (spike ball lands), roll (wheel comes in).
 * Changes 2026-11-24 (user, after play-testing): floor line raised by 20 % of the screen height so the thumb works
 * on the band below it; character 10 % smaller; spike balls 15 % smaller; the biggest blue balls up to 10 % smaller
 * (small ones unchanged); new SHIELD item every 20 points: taking it = 3 s untouchable (bubble around the player).
 * Sounds added: shield_in, shield_up, shield_off.
 * Dev (browser Preview only): ?ngStart=60 (start as if alive 60 s), ?ngOnly=NSFW (only these kinds, no time gate:
 *   N normal ball, S spike ball, F falling ball, W spike wheel), ?ngGod=1 (cannot die),
 *   ?ngChar=band|cat|pilot|cowboy (character; default = the picked one).
 */
const NS = 'game-09';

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
    const gap = size * 0.5;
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

// ---------------------------------------------------------------- tunables (design units, ×U at run time)
const T = {
    figSize: 68 * 0.9,    // in-game character box (design 68; 10 % smaller, user 2026-11-24)
    hitR: 16 * 0.9,       // player hit circle (forgiving: body is ~37 x 39), shrinks with the character
    floorRaise: 0.2,      // floor line raised by this share of the screen height (thumb area below, user 2026-11-24)
    spikeScale: 0.85,     // spike balls drawn / hit 15 % smaller (user 2026-11-24); speed and bounce unchanged
    bigBallShrink: 0.1,   // blue balls: the biggest (28) is 10 % smaller, the smallest (16) unchanged, linear between
    shieldEvery: 20,      // a shield item comes every 20 points (user 2026-11-24)
    shieldTime: 3,        // s untouchable after taking it
    shieldR: 18,          // item radius
    shieldLife: 7, shieldBlink: 1.5,   // item stays this long, blinks at the end
    shieldWarn: 0.8,      // bubble blinks during its last 0.8 s
    runSpeed: 250,        // U/s
    runAccel: 2400,       // U/s²
    stopDecel: 1900,      // U/s² after the finger is released
    gravity: 2300,        // player
    jumpV: 840,           // => jump height ~153
    coyote: 0.08,         // s: may still jump just after leaving the floor
    jumpBuffer: 0.12,     // s: a tap just before landing still jumps
    tapMove: 14,          // a touch that moved less than this ...
    tapTime: 0.3,         // ... and was shorter than this (s) is a tap = jump
    ballG: 900,           // ball gravity
    dropG: 1400,          // falling ball gravity
    warn: 1.0,            // s of warning before something comes in
    spawnGap: 1.2,        // s between two persistent balls being queued
    maxObjects: 8,        // everything on screen + announced
    starR: 17,
    starLife: 6, starBlink: 1.5,
    starEvery: [3, 5],
    starMax: 2,
    starY: [100, 150],    // star centre above the floor (needs a jump)
    wheelR: 16,
    deathDelay: 1.0,
};

const C = {
    paper: new Color().fromHEX('#F4F4F2'), band: new Color().fromHEX('#E7E7E3'), ink: new Color().fromHEX('#151515'),
    red: new Color().fromHEX('#E3262B'), redDark: new Color().fromHEX('#A3161A'), blue: new Color().fromHEX('#2F5BEA'),
    spike: new Color().fromHEX('#3A3F4A'), spikeCore: new Color().fromHEX('#4D5461'),
    wheel: new Color().fromHEX('#B8641E'), wheelCore: new Color().fromHEX('#D9873A'), wheelHub: new Color().fromHEX('#7A3F10'),
    star: new Color().fromHEX('#FFC23D'), grey: new Color().fromHEX('#C4C4C2'), white: new Color(255, 255, 255, 255),
    text2: new Color().fromHEX('#4A4A46'), text3: new Color().fromHEX('#5E5E5A'), text4: new Color().fromHEX('#6B6B66'),
    pink: new Color().fromHEX('#FDE4E4'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * Math.max(0, Math.min(1, a)))); }

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo để chạy, chạm để nhảy',
        title: 'NÉ GAI', sub: 'SPIKE DODGE', best: 'Kỷ lục:', play: 'CHƠI', howTo: 'Cách chơi', howToTitle: 'CÁCH CHƠI',
        tut1: 'Chạm màn hình để nhảy lên',
        tut2: 'Vuốt trái / phải để chạy qua lại',
        tut3: 'Ra khỏi mép trái thì hiện ở mép phải (và ngược lại)',
        tut4: 'Nhảy chạm ngôi sao: <color=#E3262B>+2</color>',
        tut5: 'Sống thêm mỗi giây: <color=#E3262B>+1</color>',
        tut6: 'Chạm bóng hoặc bóng gai là thua',
        skip: 'Chạm ra ngoài để bỏ qua', scoreCap: 'ĐIỂM',
        gameOver: 'HẾT VÁN', newBest: 'KỶ LỤC MỚI!', stats: 'Sống {sec} giây · {stars} sao (+{bonus})',
        changePick: 'Đổi nhân vật', again: 'CHƠI LẠI', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!', rank: 'Hạng tạm thời: #{rank}', watchAd: 'Xem QC',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag to run, tap to jump',
        title: 'NÉ GAI', sub: 'SPIKE DODGE', best: 'Best:', play: 'PLAY', howTo: 'How to play', howToTitle: 'HOW TO PLAY',
        tut1: 'Tap the screen to jump',
        tut2: 'Swipe left / right to run',
        tut3: 'Leave by the left edge, come back on the right (and the other way)',
        tut4: 'Jump into a star: <color=#E3262B>+2</color>',
        tut5: 'Every second you survive: <color=#E3262B>+1</color>',
        tut6: 'Touch a ball or a spike ball and you are out',
        skip: 'Tap outside to skip', scoreCap: 'SCORE',
        gameOver: 'GAME OVER', newBest: 'NEW BEST!', stats: 'Survived {sec} s · {stars} stars (+{bonus})',
        changePick: 'Change hero', again: 'PLAY AGAIN', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!', rank: 'Temporary rank: #{rank}', watchAd: 'Watch ad',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
/** ctx.storage key: characters opened with a rewarded ad (user 2026-12-05). */
const KEY_CHARS = 'chars';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)
const SOUNDS = ['jump', 'star', 'warn', 'drop', 'die', 'start', 'button', 'bounce_0', 'bounce_1', 'bounce_2', 'clank', 'roll',
    'shield_in', 'shield_up', 'shield_off'] as const;
type SoundName = typeof SOUNDS[number];

/** Drives NeGai.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game09NeGaiTicker')
export class Game09NeGaiTicker extends Component {
    owner: NeGai | null = null;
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
type FontKind = 'bg' | 'b' | 'sb';
const FONTS: Record<FontKind, TTFFont | null> = { bg: null, b: null, sb: null };
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }   // fallback while loading only
}
function makeText(parent: Node, s: string, size: number, col: Color, k: FontKind = 'sb', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.3);
    const l = n.addComponent(Label);
    applyFont(l, k);
    l.fontSize = size; l.lineHeight = Math.round(size * (k === 'bg' ? 1.1 : 1.35));
    l.color = col;
    l.horizontalAlign = align;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.3);
    }
    l.string = s;
    return l;
}
function rand(n: number): number { return Math.floor(Math.random() * n); }
function between(a: number, b: number): number { return a + Math.random() * (b - a); }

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

// ---------------------------------------------------------------- the character (paths of the design SVG, 120 x 120)

type Op = (string | number)[];
const BODY: Op[] = [['M', 30, 54], ['C', 26, 36, 42, 25, 62, 26], ['C', 83, 27, 95, 39, 93, 59], ['C', 92, 78, 83, 93, 63, 95], ['C', 43, 97, 29, 86, 28, 70], ['Z']];
const BAND: Op[] = [['M', 30, 42], ['C', 48, 31, 76, 31, 93, 41], ['L', 94, 51], ['C', 76, 42, 50, 42, 29, 52], ['Z']];
const TAILS: Op[][] = [
    [['M', 34, 42], ['C', 22, 34, 12, 40, 2, 30], ['C', 10, 44, 22, 44, 34, 48], ['Z']],
    [['M', 34, 47], ['C', 22, 50, 14, 58, 4, 56], ['C', 14, 64, 24, 58, 35, 52], ['Z']],
];
const HAIR: Op[][] = [
    [['M', 62, 30], ['C', 54, 14, 40, 9, 24, 13]],
    [['M', 54, 31], ['C', 46, 20, 34, 18, 20, 24]],
    [['M', 47, 34], ['C', 40, 27, 30, 28, 18, 35]],
];
/** SVG point -> local (origin = body centre (60, 62), y up), optionally rotated around (px, py) first. */
function sv(x: number, y: number, s: number, rot = 0, px = 0, py = 0): [number, number] {
    if (rot) {
        const dx = x - px, dy = y - py, c = Math.cos(rot), sn = Math.sin(rot);
        x = px + dx * c - dy * sn; y = py + dx * sn + dy * c;
    }
    return [(x - 60) * s, (62 - y) * s];
}
function tracePath(g: Graphics, ops: Op[], s: number, rot = 0, px = 0, py = 0): void {
    for (const op of ops) {
        const k = op[0] as string, v = op.slice(1) as number[];
        if (k === 'M') { const [x, y] = sv(v[0], v[1], s, rot, px, py); g.moveTo(x, y); }
        else if (k === 'L') { const [x, y] = sv(v[0], v[1], s, rot, px, py); g.lineTo(x, y); }
        else if (k === 'C') {
            const [a, b] = sv(v[0], v[1], s, rot, px, py), [c, d] = sv(v[2], v[3], s, rot, px, py), [e, f] = sv(v[4], v[5], s, rot, px, py);
            g.bezierCurveTo(a, b, c, d, e, f);
        } else g.close();
    }
}
interface FigPose { t: number; move: number; legs: number; dead: boolean }

/**
 * 4 characters, the player picks one of the OPEN ones on the start screen (kept, user 2026-12-25). Same blob body / size / hit box;
 * they differ in what sits on top, what they wear and their accent colour (also used by the motion trail).
 *   band   = original: 3 swept-back hairs + red headband
 *   cat    = cat ears + green neck scarf + whiskers
 *   pilot  = waving sprout leaf + amber goggles on a brown strap + orange scarf tails
 *   cowboy = brown cowboy hat + yellow neck bandana (added 2026-12-05)
 * User 2026-12-05: band + cat open from the start; pilot + cowboy open with 1 rewarded ad each (kept forever).
 */
type LookId = 'band' | 'cat' | 'pilot' | 'cowboy';
const LOOK_IDS: LookId[] = ['band', 'cat', 'pilot', 'cowboy'];
const FREE_LOOKS: LookId[] = ['band', 'cat'];
interface Look { id: LookId; accent: Color; trailY: number }
const LOOKS: Record<LookId, Look> = {
    band: { id: 'band', accent: C.red, trailY: 7 },
    cat: { id: 'cat', accent: new Color().fromHEX('#22A55B'), trailY: -9 },
    pilot: { id: 'pilot', accent: new Color().fromHEX('#FF6A1A'), trailY: 7 },
    cowboy: { id: 'cowboy', accent: new Color().fromHEX('#F2B705'), trailY: -9 },
};
const NECK: Op[] = [['M', 29, 70], ['C', 48, 80, 76, 80, 92, 70], ['L', 91, 80], ['C', 76, 90, 48, 90, 31, 81], ['Z']];
const NECK_TAILS: Op[][] = TAILS.map((tp) => tp.map((op) => op.map((v, i) => (typeof v === 'number' && i % 2 === 0 ? v + 32 : v))));
const EAR_L: Op[] = [['M', 36, 36], ['L', 33, 12], ['L', 55, 27], ['Z']];
const EAR_R: Op[] = [['M', 68, 26], ['L', 84, 9], ['L', 89, 37], ['Z']];

/** Draws the character facing right; `size` = side of its 120-unit box. Hair / tails / ears wave with time. */
function drawFigure(g: Graphics, size: number, p: FigPose, look: Look = LOOKS.band): void {
    const s = size / 120, A = look.accent;
    g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
    let x = 0, y = 0;
    if (look.id === 'band') {
        // 3 swept-back hairs (behind the body)
        g.strokeColor = C.ink; g.lineWidth = 5 * s;
        HAIR.forEach((h, k) => {
            const a = Math.sin(p.t * 9.8 + k * 0.8) * (0.08 + 0.08 * p.move) - 0.05 * p.move;
            tracePath(g, h, s, a, h[0][1] as number, h[0][2] as number); g.stroke();
        });
    } else if (look.id === 'pilot') {
        // sprout: stem + leaf, swaying
        const a = Math.sin(p.t * 8) * (0.15 + 0.12 * p.move) - 0.1 * p.move;
        g.strokeColor = C.ink; g.lineWidth = 4 * s;
        tracePath(g, [['M', 62, 28], ['C', 62, 20, 64, 15, 68, 11]], s, a, 62, 28); g.stroke();
        g.fillColor = new Color().fromHEX('#3FAE5A');
        tracePath(g, [['M', 68, 11], ['C', 74, 2, 86, 4, 88, 8], ['C', 82, 14, 74, 15, 68, 11], ['Z']], s, a, 62, 28); g.fill();
    }
    // tails behind the body: headband tails (band, pilot) or neck-scarf tails (cat)
    g.fillColor = A;
    const neckScarf = look.id === 'cat' || look.id === 'cowboy';
    const tails = neckScarf ? NECK_TAILS : TAILS, py = neckScarf ? 77 : 45;
    tails.forEach((tp, k) => {
        const a = Math.sin(p.t * 14 + k * 1.5) * (0.12 + 0.16 * p.move);
        tracePath(g, tp, s, a, 34, py); g.fill();
    });
    // body + feet
    g.fillColor = C.ink;
    tracePath(g, BODY, s); g.fill();
    if (look.id === 'cat') {
        const w = Math.sin(p.t * 6) * 0.05;
        tracePath(g, EAR_L, s, w, 44, 30); g.fill();
        tracePath(g, EAR_R, s, -w, 78, 30); g.fill();
        g.fillColor = new Color().fromHEX('#F28DA6');
        tracePath(g, [['M', 39, 31], ['L', 37, 18], ['L', 49, 27], ['Z']], s, w, 44, 30); g.fill();
        tracePath(g, [['M', 72, 26], ['L', 82, 15], ['L', 85, 32], ['Z']], s, -w, 78, 30); g.fill();
        g.fillColor = C.ink;
    }
    [x, y] = sv(50, 96 + p.legs, s); g.ellipse(x, y, 8 * s, 6 * s); g.fill();
    [x, y] = sv(73, 95 - p.legs, s); g.ellipse(x, y, 8 * s, 6 * s); g.fill();
    if (look.id === 'cat') {
        // neck scarf + knot, whiskers
        g.fillColor = A;
        tracePath(g, NECK, s); g.fill();
        [x, y] = sv(33, 78, s); g.circle(x, y, 6 * s); g.fill();
        g.strokeColor = C.white; g.lineWidth = 2 * s;
        for (const [ax, ay, bx, by] of [[90, 73, 102, 70], [90, 77, 103, 78]]) {
            const [x1, y1] = sv(ax, ay, s), [x2, y2] = sv(bx, by, s);
            g.moveTo(x1, y1); g.lineTo(x2, y2);
        }
        g.stroke();
    } else if (look.id === 'cowboy') {
        // yellow neck bandana + knot, brown cowboy hat (crown + darker band + wide brim), tilting a little with the hop
        g.fillColor = A;
        tracePath(g, NECK, s); g.fill();
        [x, y] = sv(33, 78, s); g.circle(x, y, 6 * s); g.fill();
        const tilt = Math.sin(p.t * 7) * 0.04 * (0.5 + p.move);
        g.fillColor = new Color().fromHEX('#8B5A2B');
        tracePath(g, [['M', 44, 31], ['C', 44, 13, 52, 8, 62, 13], ['C', 72, 8, 80, 13, 80, 31], ['Z']], s, tilt, 62, 30); g.fill();
        g.fillColor = new Color().fromHEX('#5A3A1A');
        tracePath(g, [['M', 44, 24], ['L', 80, 24], ['L', 80, 30], ['L', 44, 30], ['Z']], s, tilt, 62, 30); g.fill();
        g.fillColor = new Color().fromHEX('#8B5A2B');
        tracePath(g, [['M', 24, 32], ['C', 36, 26, 88, 26, 100, 32], ['C', 88, 38, 36, 38, 24, 32], ['Z']], s, tilt, 62, 30); g.fill();
    } else if (look.id === 'pilot') {
        // brown goggle strap + knot, two amber lenses on the forehead
        g.fillColor = new Color().fromHEX('#6B4A2E');
        tracePath(g, BAND, s); g.fill();
        g.fillColor = A;
        [x, y] = sv(32, 47, s); g.circle(x, y, 6 * s); g.fill();
        for (const [lx, ly, lr] of [[72, 39, 8], [87, 41, 6.5]]) {
            [x, y] = sv(lx, ly, s);
            g.fillColor = C.ink; g.circle(x, y, (lr + 2.5) * s); g.fill();
            g.fillColor = new Color().fromHEX('#FFB23D'); g.circle(x, y, lr * s); g.fill();
            g.fillColor = new Color(255, 255, 255, 200); g.circle(x - lr * 0.35 * s, y + lr * 0.35 * s, lr * 0.3 * s); g.fill();
        }
    } else {
        // headband + knot
        g.fillColor = A;
        tracePath(g, BAND, s); g.fill();
        [x, y] = sv(32, 47, s); g.circle(x, y, 6 * s); g.fill();
    }
    // eyes
    if (!p.dead) {
        g.fillColor = C.white;
        [x, y] = sv(76, 63, s); g.ellipse(x, y, 5 * s, 6 * s); g.fill();
        [x, y] = sv(88, 62, s); g.ellipse(x, y, 4 * s, 5.5 * s); g.fill();
        g.fillColor = C.ink;
        [x, y] = sv(78, 64, s); g.circle(x, y, 2.4 * s); g.fill();
        [x, y] = sv(89.5, 63, s); g.circle(x, y, 2 * s); g.fill();
    } else {
        g.strokeColor = C.white; g.lineWidth = 3.5 * s;
        for (const [ax, ay, bx, by] of [[71, 58, 81, 68], [81, 58, 71, 68], [84, 57, 92, 66], [92, 57, 84, 66]]) {
            const [x1, y1] = sv(ax, ay, s), [x2, y2] = sv(bx, by, s);
            g.moveTo(x1, y1); g.lineTo(x2, y2);
        }
        g.stroke();
    }
}

// ---------------------------------------------------------------- obstacle shapes

function drawBall(g: Graphics, x: number, y: number, r: number, col: Color, a = 1): void {
    g.fillColor = withAlpha(col, a); g.circle(x, y, r); g.fill();
    g.fillColor = new Color(255, 255, 255, Math.round(90 * a)); g.ellipse(x - r * 0.3, y + r * 0.37, r * 0.32, r * 0.21); g.fill();
}
function drawSpiky(g: Graphics, x: number, y: number, r: number, ang: number, outer: Color, core: Color, hub: Color | null, a = 1): void {
    g.fillColor = withAlpha(outer, a);
    for (let i = 0; i < 24; i++) {
        const rr = i % 2 ? r * 0.72 : r, t = ang + i * Math.PI / 12;
        const px = x + Math.cos(t) * rr, py = y + Math.sin(t) * rr;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.close(); g.fill();
    g.fillColor = withAlpha(core, a); g.circle(x, y, r * 0.58); g.fill();
    if (hub) { g.fillColor = withAlpha(hub, a); g.circle(x, y, r * 0.17); g.fill(); }
}
/** Shield item: blue disc, white outline, white shield badge in the middle. */
function drawShieldItem(g: Graphics, x: number, y: number, r: number, U: number): void {
    g.fillColor = withAlpha(C.blue, 0.2); g.circle(x, y, r * 1.35); g.fill();
    g.fillColor = C.blue; g.strokeColor = C.ink; g.lineWidth = 2 * U; g.circle(x, y, r); g.fill(); g.stroke();
    const w = r * 0.62, h = r * 0.75;
    g.fillColor = C.white;
    g.moveTo(x, y + h * 0.95); g.lineTo(x + w, y + h * 0.6); g.lineTo(x + w * 0.85, y - h * 0.2);
    g.lineTo(x, y - h); g.lineTo(x - w * 0.85, y - h * 0.2); g.lineTo(x - w, y + h * 0.6); g.close(); g.fill();
    g.fillColor = C.blue;
    g.moveTo(x, y + h * 0.55); g.lineTo(x + w * 0.5, y + h * 0.35); g.lineTo(x + w * 0.42, y - h * 0.1);
    g.lineTo(x, y - h * 0.55); g.close(); g.fill();
}
function drawStarShape(g: Graphics, x: number, y: number, r: number, lw: number, a = 1): void {
    g.fillColor = withAlpha(C.star, a); g.strokeColor = withAlpha(C.ink, a); g.lineWidth = lw; g.lineJoin = Graphics.LineJoin.ROUND;
    for (let i = 0; i < 10; i++) {
        const t = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.43 : r;
        const px = x + Math.cos(t) * rr, py = y + Math.sin(t) * rr;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.close(); g.fill(); g.stroke();
}

// ---------------------------------------------------------------- world

type Kind = 'N' | 'S' | 'F' | 'W';   // normal ball, spike ball, falling ball, spike wheel
interface Obj {
    kind: Kind; x: number; y: number; vx: number; vy: number; r: number;
    hb: number;           // N/S: bounce height
    ang: number;
    entering: boolean;    // N/S/W: still coming in from outside (no wrap copy yet)
    bounces: number;      // F
    dead: boolean;
}
interface Pending { kind: Kind; side: number; x: number; y: number; r: number; t: number }
interface Star { x: number; y: number; t: number }
/** Obstacle radius: N/S in `r` are the ORIGINAL design sizes (physics); the drawn / hit radius is smaller. */
function drawnR(o: { kind: Kind; r: number }, U: number): number {
    if (o.kind === 'S') return o.r * T.spikeScale;
    if (o.kind === 'N') {
        const rr = o.r / U;
        return o.r * (1 - T.bigBallShrink * Math.max(0, Math.min(1, (rr - 16) / 12)));
    }
    return o.r;
}
interface TouchInfo { x0: number; t0: number; moved: number; dragging: boolean }

/** Wanted number of normal / spike balls alive (GAME-DESIGN D). */
function targetCounts(t: number): [number, number] {
    if (t < 10) return [1, 0];
    if (t < 20) return [2, 0];
    if (t < 35) return [2, 1];
    if (t < 50) return [3, 1];
    if (t < 70) return [3, 2];
    const extra = Math.floor((t - 70) / 20);
    return [3 + Math.ceil(extra / 2), 2 + Math.floor(extra / 2)];
}
const OPENS_AT: Record<Kind, number> = { N: 0, S: 20, F: 30, W: 45 };

type Phase = 'loading' | 'menu' | 'playing' | 'dying' | 'result';

// ---------------------------------------------------------------- the game

export class NeGai implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game09NeGaiTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly startT: number;
    private readonly onlyKinds: Kind[];
    private readonly god: boolean;

    private floorY = 0;
    private groundY = 0;   // player centre when standing

    // nodes
    private trailG!: Graphics;
    private fieldG!: Graphics;
    private figNodes: Node[] = [];
    private figGs: Graphics[] = [];
    private fx!: Node;
    private hud!: Node;
    private scoreCap!: Label;
    private scoreLabel!: Label;
    private starLabel!: Label;
    private starPillG!: Graphics;
    private overlay: Node | null = null;
    private menuFig: { node: Node; g: Graphics; baseY: number; size: number } | null = null;
    private menuDeco: { node: Node; baseY: number; phase: number; spin: number }[] = [];

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private time = 0;
    private alive = 0;
    private playedMs = 0;
    private starsTaken = 0;
    private jumps = 0;
    private actions = 0;
    private maxSeen = 0;
    private shownScore = -1;
    private objs: Obj[] = [];
    private pending: Pending[] = [];
    private stars: Star[] = [];
    private shieldItem: Star | null = null;   // shield item on screen (same fields as a star)
    private shieldT = 0;                       // > 0: player untouchable
    private nextShieldAt = 0;                  // score at which the next shield item comes
    private shieldG!: Graphics;
    private spawnCd = 0;
    private starCd = 0;
    private dropT = 0;
    private wheelT = 0;
    // player
    private px = 0; private py = 0; private vx = 0; private vy = 0;
    private grounded = true; private sinceGround = 0; private jumpReq = 0;
    private facing = 1; private legPhase = 0;
    private trail: { x: number; y: number }[] = [];
    private trailClock = 0;
    private deadSpin = 0;
    private dyingT = 0;
    // input
    private touches = new Map<number, TouchInfo>();
    private touchDir = 0;
    private dragId = -1;
    private keyL = false; private keyR = false;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        this.startT = devNum('ngStart', 0, 0, 3600);
        const only = (devParam('ngOnly') ?? '').toUpperCase();
        this.onlyKinds = Array.from(new Set(only.split('').filter((ch) => 'NSFW'.includes(ch)) as Kind[]));
        this.god = devParam('ngGod') === '1' || ctx.info.devMode;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game09NeGaiTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            applyFont(this.scoreLabel, 'bg'); applyFont(this.scoreCap, 'b'); applyFont(this.starLabel, 'bg');
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; this.releaseInput(); }
    resume(): void { this.paused = false; }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.showMenu(); return; }
        this.startRound();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        this.scoreCap.string = this.ctx.t('scoreCap');
        if (this.phase === 'menu') { if (this.overlay?.name === 'tutorial') this.showTutorial(this.tutorialFromMenu); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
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
        const one = (path: string) => new Promise<TTFFont | null>((res) => {
            b.load(path, TTFFont, (err: Error | null, f: TTFFont) => res(err ? null : f));
        });
        return Promise.all([one('fonts/Bungee-Regular'), one('fonts/Montserrat-Bold'), one('fonts/Montserrat-SemiBold')])
            .then(([bg, bo, sb]) => { FONTS.bg = bg; FONTS.b = bo; FONTS.sb = sb; });
    }

    /** Design y (0 = top of the 844 frame) -> root y, anchored to the top (notch-aware). */
    private dTop(yd: number): number { return this.H / 2 - Math.max(0, this.ctx.safeInsets.top - 47 * this.U) - yd * this.U; }
    /** Design y -> root y, anchored to the bottom (home-bar-aware). */
    private dBot(yd: number): number { return -this.H / 2 + Math.max(0, this.ctx.safeInsets.bottom - 34 * this.U) + (844 - yd) * this.U; }

    private buildScene(): void {
        const { U, W, H } = this;
        const root = this.ctx.root;
        this.floorY = this.dBot(740) + T.floorRaise * H;
        this.groundY = this.floorY + 39 / 120 * T.figSize * U;

        // paper, floor line, band under the floor
        const bg = makeNode('bg', root, W, H).addComponent(Graphics);
        bg.fillColor = C.paper; bg.rect(-W / 2, -H / 2, W, H); bg.fill();
        bg.fillColor = C.band; bg.rect(-W / 2, -H / 2, W, this.floorY - 6 * U + H / 2); bg.fill();
        bg.fillColor = C.ink; bg.rect(-W / 2, this.floorY - 6 * U, W, 6 * U); bg.fill();

        this.trailG = makeNode('trail', root, W, H).addComponent(Graphics);
        this.fieldG = makeNode('field', root, W, H).addComponent(Graphics);
        for (let i = 0; i < 2; i++) {
            const n = makeNode('player' + i, root, T.figSize * U, T.figSize * U);
            this.figNodes.push(n);
            this.figGs.push(n.addComponent(Graphics));
        }
        this.shieldG = makeNode('shield', root, W, H).addComponent(Graphics);   // bubble over the player
        this.fx = makeNode('fx', root, W, H);

        // HUD: "ĐIỂM" + score centred at the top, star pill on the right (Core's pause button is top-left)
        this.hud = makeNode('hud', root, W, H);
        this.scoreCap = makeText(this.hud, this.ctx.t('scoreCap'), Math.round(12 * U), C.text4, 'b');
        this.scoreCap.node.setPosition(0, this.dTop(58));
        this.scoreLabel = makeText(this.hud, '0', Math.round(54 * U), C.ink, 'bg');
        this.scoreLabel.node.setPosition(0, this.dTop(94));
        const pill = makeNode('starPill', this.hud);
        this.starPillG = pill.addComponent(Graphics);
        this.starLabel = makeText(this.hud, '0', Math.round(16 * U), C.ink, 'bg');
        this.starLabel.node.on(Node.EventType.SIZE_CHANGED, () => this.drawStarPill());
        this.drawStarPill();

        // touch layer (whole screen)
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => this.onTouchStart(e));
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.onTouchMove(e));
        touch.on(Node.EventType.TOUCH_END, (e: EventTouch) => this.onTouchEnd(e));
        touch.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => this.onTouchEnd(e));
    }

    private drawStarPill(): void {
        const U = this.U;
        const tw = this.starLabel.node.getComponent(UITransform)!.width;
        const h = 32 * U, w = 12 * U + 18 * U + 6 * U + tw + 12 * U;
        const right = this.W / 2 - 16 * U, cy = this.dTop(78);
        const g = this.starPillG;
        g.clear();
        g.fillColor = C.white; g.roundRect(right - w, cy - h / 2, w, h, h / 2); g.fill();
        drawStarShape(g, right - w + 12 * U + 9 * U, cy, 9 * U, 1.6 * U);
        this.starLabel.node.setPosition(right - 12 * U - tw / 2, cy - 1 * U);
    }

    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, vol);
    }
    /** Floor hits of balls / spike balls: only on screen, at most one every 70 ms (many balls bounce at once). */
    private lastThud = -1;
    private thud(o: Obj): void {
        if (this.phase !== 'playing' || this.time - this.lastThud < 0.07) return;
        if (Math.abs(o.x) > this.W / 2 + o.r * 0.5 && o.entering) return;
        this.lastThud = this.time;
        const rr = o.r / this.U;
        if (o.kind === 'S') this.play('clank', 0.55);
        else this.play(rr > 24 ? 'bounce_0' : rr > 19 ? 'bounce_1' : 'bounce_2', 0.5);
    }

    // ---------------------------------------------------------------- input

    private canControl(): boolean { return this.phase === 'playing' && !this.paused; }

    private onTouchStart(e: EventTouch): void {
        if (!this.canControl()) return;
        const first = !!this.waitN;
        if (first) this.endWait();
        this.actions++;
        // the starting tap is not a jump, but the same finger can go on dragging
        this.touches.set(e.getID(), { x0: e.getUILocation().x, t0: this.time, moved: first ? 1e6 : 0, dragging: false });
    }
    private onTouchMove(e: EventTouch): void {
        const tr = this.touches.get(e.getID());
        if (!tr || !this.canControl()) return;
        const d = e.getUIDelta().x;
        tr.moved += Math.abs(d);
        if (!tr.dragging && Math.abs(e.getUILocation().x - tr.x0) > T.tapMove * this.U) tr.dragging = true;
        if (tr.dragging && Math.abs(d) > 1.2 * this.U) {
            this.touchDir = Math.sign(d);
            this.dragId = e.getID();
        }
    }
    private onTouchEnd(e: EventTouch): void {
        const id = e.getID();
        const tr = this.touches.get(id);
        this.touches.delete(id);
        if (!tr || !this.canControl()) return;
        if (!tr.dragging && tr.moved < T.tapMove * this.U && this.time - tr.t0 < T.tapTime) this.jumpReq = T.jumpBuffer;
        if (id === this.dragId) { this.dragId = -1; this.touchDir = 0; }
    }
    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        const k = e.keyCode;
        if (k === KeyCode.ARROW_LEFT || k === KeyCode.KEY_A) this.keyL = true;
        else if (k === KeyCode.ARROW_RIGHT || k === KeyCode.KEY_D) this.keyR = true;
        else if ((k === KeyCode.SPACE || k === KeyCode.ARROW_UP || k === KeyCode.KEY_W) && this.canControl()) { this.actions++; this.jumpReq = T.jumpBuffer; }
    }
    private onKeyUp(e: EventKeyboard): void {
        const k = e.keyCode;
        if (k === KeyCode.ARROW_LEFT || k === KeyCode.KEY_A) this.keyL = false;
        else if (k === KeyCode.ARROW_RIGHT || k === KeyCode.KEY_D) this.keyR = false;
    }
    private releaseInput(): void {
        this.touches.clear(); this.touchDir = 0; this.dragId = -1; this.keyL = false; this.keyR = false; this.jumpReq = 0;
    }

    // ---------------------------------------------------------------- menu & tutorial

    private clearOverlay(): void {
        this.overlay?.destroy(); this.overlay = null; this.menuFig = null; this.menuDeco = [];
    }

    /** Full-screen overlay that swallows taps. alpha 1 = opaque paper, otherwise dim ink over the field. */
    private newOverlay(name: string, dim: boolean): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        g.fillColor = dim ? withAlpha(C.ink, 0.55) : C.paper; g.rect(-W / 2, -H / 2, W, H); g.fill();
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design artboard "1. Màn bắt đầu"). */
    private showMenu(): void {
        this.phase = 'menu';
        this.loadLook();
        this.resetField();
        const { U, W, H } = this;
        const { n, g } = this.newOverlay('menu', false);
        // floor + band (design: floor line at 600, band below)
        const fy = this.dBot(600);
        g.fillColor = C.band; g.rect(-W / 2, -H / 2, W, fy - 6 * U + H / 2); g.fill();
        g.fillColor = C.ink; g.rect(-W / 2, fy - 6 * U, W, 6 * U); g.fill();

        // floating decorations
        const deco = (x: number, y: number, draw: (dg: Graphics) => void, spin = 0) => {
            const d = makeNode('deco', n, 80 * U, 80 * U);
            d.setPosition(x, y);
            draw(d.addComponent(Graphics));
            this.menuDeco.push({ node: d, baseY: y, phase: Math.random() * 6, spin });
        };
        deco(-W / 2 + 61 * U, this.dTop(177), (dg) => drawBall(dg, 0, 0, 27 * U, C.blue));
        deco(W / 2 - 59 * U, this.dTop(149), (dg) => drawSpiky(dg, 0, 0, 31 * U, 0, C.spike, C.spikeCore, null), 2.6);
        // lower two decorations moved down 2026-12-05 to keep clear of the character row
        deco(W / 2 - 62 * U, this.dTop(425), (dg) => drawBall(dg, 0, 0, 20 * U, C.blue));
        deco(-W / 2 + 60 * U, this.dTop(440), (dg) => drawStarShape(dg, 0, 0, 17 * U, 1.8 * U));

        // title
        makeText(n, this.ctx.t('title'), Math.round(64 * U), C.ink, 'bg').node.setPosition(0, this.dTop(234));
        makeText(n, this.ctx.t('sub'), Math.round(16 * U), C.red, 'bg').node.setPosition(0, this.dTop(282));
        this.buildCharRow(n);

        // the character hopping on the floor (150 px; smaller on short screens so its hop stays under the character row)
        const rowBottom = this.dTop(330) - 36 * U;
        const size = Math.max(100 * U, Math.min(150 * U, (rowBottom - 46 * U - fy) / 0.725));
        const fn = makeNode('fig', n, size, size);
        const baseY = fy + 39 / 120 * size;
        fn.setPosition(0, baseY);
        this.menuFig = { node: fn, g: fn.addComponent(Graphics), baseY, size };

        // best + buttons
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        const by = this.dBot(639);
        const l1 = makeText(n, this.ctx.t('best'), Math.round(15 * U), C.text2, 'b');
        const l2 = makeText(n, String(best), Math.round(15 * U), C.ink, 'bg');
        const lay = () => {
            if (!l1.isValid || !l2.isValid) return;
            const w1 = l1.node.getComponent(UITransform)!.width, w2 = l2.node.getComponent(UITransform)!.width, gap = 5 * U;
            const tot = w1 + gap + w2;
            l1.node.setPosition(-tot / 2 + w1 / 2, by);
            l2.node.setPosition(tot / 2 - w2 / 2, by);
        };
        l1.node.on(Node.EventType.SIZE_CHANGED, lay); l2.node.on(Node.EventType.SIZE_CHANGED, lay); lay();
        this.button(n, this.ctx.t('play'), 0, this.dBot(692), 240 * U, 60 * U, true, () => this.onPlay(), 'play', 22);
        this.button(n, this.ctx.t('howTo'), 0, this.dBot(760), 240 * U, 48 * U, false, () => this.showTutorial(true), 'help', 16);
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showTutorial(false); return; }
        this.startRound();
    }

    private tutorialFromMenu = false;

    /** How to play (design artboard "2. Cách chơi"): white card with 6 rows over the dimmed field. */
    private showTutorial(fromMenu: boolean): void {
        this.tutorialFromMenu = fromMenu;
        this.phase = 'menu';
        this.resetField();
        const { U } = this;
        const { n } = this.newOverlay('tutorial', true);
        // tap outside the card = skip (from the menu: back to the menu; before the first round: start it)
        const skip = () => { this.ctx.storage.set(KEY_TUTORIAL, true); if (this.tutorialFromMenu) this.showMenu(); else this.startRound(); };
        n.on(Node.EventType.TOUCH_END, skip);

        const cw = 350 * U, pad = 22 * U;
        // card background + hit area (drawn / sized at the end, kept below the content)
        const card = makeNode('card', n, cw, 10);
        card.on(Node.EventType.TOUCH_START, (e: EventTouch) => { e.propagationStopped = true; });
        card.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; });
        const cg = card.addComponent(Graphics);
        const top = this.dTop(112);
        let y = top - 26 * U;
        makeText(n, this.ctx.t('howToTitle'), Math.round(28 * U), C.ink, 'bg').node.setPosition(0, y - 17 * U);
        y -= 34 * U + 18 * U;
        const tileX = -cw / 2 + pad + 28 * U;
        const textX = tileX + 28 * U + 14 * U, tw = cw / 2 - pad - textX;
        const ig = makeNode('icons', n).addComponent(Graphics);
        const rows: [string, (cx: number, cy: number) => void][] = [
            ['tut1', (cx, cy) => this.iconTap(ig, cx, cy)],
            ['tut2', (cx, cy) => this.iconSwipe(ig, cx, cy)],
            ['tut3', (cx, cy) => this.iconWrap(ig, cx, cy)],
            ['tut4', (cx, cy) => drawStarShape(ig, cx, cy, 16 * U, 2 * U)],
            ['tut5', (cx, cy) => this.iconClock(ig, cx, cy)],
            ['tut6', (cx, cy) => {
                drawBall(ig, cx - 12 * U, cy, 11 * U, C.blue);
                drawSpiky(ig, cx + 12 * U, cy, 12 * U, 0, C.spike, C.spikeCore, null);
            }],
        ];
        rows.forEach(([key, art], i) => {
            const cy = y - 28 * U;
            ig.fillColor = i === 5 ? C.pink : C.paper;
            ig.roundRect(tileX - 28 * U, cy - 28 * U, 56 * U, 56 * U, 16 * U); ig.fill();
            art(tileX, cy);
            this.richRow(n, this.ctx.t(key), textX + tw / 2, cy, tw);
            y -= 56 * U + 14 * U;
        });
        y += 14 * U;
        this.button(n, this.ctx.t('play'), 0, y - 8 * U - 28 * U, cw - 2 * pad, 56 * U, true, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.startRound();
        }, 'play', 20);
        y -= 8 * U + 56 * U + 14 * U;
        makeText(n, this.ctx.t('skip'), Math.round(12 * U), C.text3, 'sb').node.setPosition(0, y - 8 * U);
        y -= 16 * U + 22 * U;
        const ch = top - y;
        card.getComponent(UITransform)!.setContentSize(cw, ch);
        card.setPosition(0, top - ch / 2);
        cg.fillColor = C.white; cg.roundRect(-cw / 2, -ch / 2, cw, ch, 24 * U); cg.fill();
    }

    private richRow(parent: Node, s: string, x: number, y: number, w: number): void {
        const U = this.U;
        const node = makeNode('row', parent, w, 20 * U);
        node.setPosition(x, y);
        const rt = node.addComponent(RichText);
        if (FONTS.sb) { rt.useSystemFont = false; rt.font = FONTS.sb; } else { rt.useSystemFont = true; rt.fontFamily = 'Arial'; }
        rt.fontSize = Math.round(15 * U); rt.lineHeight = Math.round(15 * 1.4 * U);
        rt.maxWidth = w;
        rt.fontColor = C.ink;
        rt.horizontalAlign = HorizontalTextAlignment.LEFT;
        rt.string = s;
    }

    // tutorial icons (design 40 x 40 boxes, centre cx, cy)
    private q(cx: number, cy: number, x: number, y: number): [number, number] { return [cx + (x - 20) * this.U, cy + (20 - y) * this.U]; }
    private iconTap(g: Graphics, cx: number, cy: number): void {
        const U = this.U;
        g.strokeColor = C.red; g.lineWidth = 2.5 * U;
        let [x, y] = this.q(cx, cy, 20, 14); g.circle(x, y, 9 * U); g.stroke();
        g.strokeColor = C.ink; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        const P = (a: number, b: number) => this.q(cx, cy, a, b);
        [x, y] = P(17, 32); g.moveTo(x, y);
        [x, y] = P(17, 15); g.lineTo(x, y);
        const [a1, b1] = P(17, 12.5), [a2, b2] = P(21, 12.5), [a3, b3] = P(21, 15); g.bezierCurveTo(a1, b1, a2, b2, a3, b3);
        [x, y] = P(21, 22); g.lineTo(x, y);
        [x, y] = P(27, 23); g.lineTo(x, y);
        const [c1, d1] = P(29.5, 23.5), [c2, d2] = P(30, 25), [c3, d3] = P(29.5, 27); g.bezierCurveTo(c1, d1, c2, d2, c3, d3);
        [x, y] = P(28, 33); g.lineTo(x, y);
        g.stroke();
    }
    private iconSwipe(g: Graphics, cx: number, cy: number): void {
        const U = this.U;
        g.strokeColor = C.ink; g.lineWidth = 2.5 * U; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        const line = (pts: number[]) => {
            for (let i = 0; i < pts.length; i += 2) { const [x, y] = this.q(cx, cy, pts[i], pts[i + 1]); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        };
        line([9, 14, 4, 19, 9, 24]); line([31, 14, 36, 19, 31, 24]); line([4, 19, 36, 19]); g.stroke();
        const [x, y] = this.q(cx, cy, 20, 30); g.fillColor = C.red; g.circle(x, y, 3.5 * U); g.fill();
    }
    private iconWrap(g: Graphics, cx: number, cy: number): void {
        const U = this.U;
        g.fillColor = C.ink;
        g.rect(cx - 22 * U, cy - 20 * U, 2 * U, 40 * U); g.rect(cx + 20 * U, cy - 20 * U, 2 * U, 40 * U); g.fill();
        drawBall(g, cx - 13 * U, cy, 8 * U, C.blue, 0.45);
        drawBall(g, cx + 6 * U, cy, 9 * U, C.blue);
        g.strokeColor = C.red; g.lineWidth = 2 * U; g.lineCap = Graphics.LineCap.ROUND;
        g.moveTo(cx + 16 * U, cy - 4 * U); g.lineTo(cx + 19 * U, cy); g.lineTo(cx + 16 * U, cy + 4 * U); g.stroke();
    }
    private iconClock(g: Graphics, cx: number, cy: number): void {
        const U = this.U;
        g.strokeColor = C.ink; g.lineWidth = 2.5 * U; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        g.circle(cx, cy, 14 * U); g.stroke();
        let [x, y] = this.q(cx, cy, 20, 12); g.moveTo(x, y);
        [x, y] = this.q(cx, cy, 20, 20); g.lineTo(x, y);
        [x, y] = this.q(cx, cy, 25, 24); g.lineTo(x, y); g.stroke();
    }

    // ---------------------------------------------------------------- round

    private resetField(): void {
        this.objs = []; this.pending = []; this.stars = [];
        this.shieldItem = null; this.shieldT = 0;
        this.nextShieldAt = (Math.floor(this.startT / T.shieldEvery) + 1) * T.shieldEvery;
        this.shieldG?.clear();
        this.alive = this.startT; this.playedMs = 0; this.starsTaken = 0; this.jumps = 0; this.actions = 0; this.maxSeen = 0;
        this.spawnCd = 0.3; this.starCd = 2.5; this.dropT = between(0, 2); this.wheelT = between(0, 2);
        this.px = 0; this.py = this.groundY; this.vx = 0; this.vy = 0; this.grounded = true; this.sinceGround = 0;
        this.facing = 1; this.trail = []; this.deadSpin = 0; this.squashT = 0;
        this.releaseInput();
        this.hud.active = this.phase !== 'menu' && this.phase !== 'loading';
        this.fx.destroyAllChildren();
        this.shownScore = -1;
        this.updateScore();
        this.starLabel.string = '0';
        for (const nd of this.figNodes) { nd.angle = 0; nd.setScale(1, 1, 1); }
        this.drawWorld();
    }

    /** The character of the round = the picked one, the first of the row until the player picks (dev: ?ngChar=band|cat|pilot|cowboy). */
    private loadLook(): void {
        const forced = devParam('ngChar') as LookId | null;
        const sel = this.ctx.storage.get<string>(KEY_SEL, '') as LookId;
        const id = forced && LOOK_IDS.indexOf(forced) >= 0 ? forced : LOOK_IDS.indexOf(sel) >= 0 && this.isLookOpen(sel) ? sel : FREE_LOOKS[0];
        this.look = LOOKS[id];
    }

    // ---------------------------------------------------------------- characters: open / locked (user 2026-12-05)

    private isLookOpen(id: LookId): boolean {
        return FREE_LOOKS.indexOf(id) >= 0 || this.ctx.storage.get<string[]>(KEY_CHARS, []).indexOf(id) >= 0;
    }

    private charRow: Node | null = null;

    /** Start screen: the 4 characters under the subtitle. Ring = this round's character; locked = faded + lock + "Watch ad". */
    private buildCharRow(parent: Node): void {
        this.charRow?.destroy();
        const U = this.U;
        const row = makeNode('chars', parent);
        row.setPosition(0, this.dTop(330));
        this.charRow = row;
        const r = 21 * U, gap = 56 * U;
        LOOK_IDS.forEach((id, i) => {
            const locked = !this.isLookOpen(id);
            const n = makeNode('char', row, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 1.5) * gap, 0);
            const g = n.addComponent(Graphics);
            g.fillColor = locked ? C.band : C.white; g.strokeColor = C.ink; g.lineWidth = 2 * U;
            g.circle(0, 0, r); g.fill(); g.stroke();
            if (id === this.look.id) { g.strokeColor = C.red; g.lineWidth = 3 * U; g.circle(0, 0, r + 4 * U); g.stroke(); }
            const fsz = 36 * U;
            const f = makeNode('fig', n, fsz, fsz);
            f.setPosition(-1 * U, 2 * U);
            drawFigure(f.addComponent(Graphics), fsz, { t: 0, move: 0, legs: 0, dead: false }, LOOKS[id]);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockWithAd(id); else this.pickLook(id); });
            if (!locked) return;
            f.addComponent(UIOpacity).opacity = 105;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(14 * U, 14 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = C.ink; lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = C.white; lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = C.white;
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            makeText(n, this.ctx.t('watchAd'), Math.round(9 * U), C.text2, 'b').node.setPosition(0, -r - 10 * U);
        });
    }

    /** Open character tapped: used this round and the next ones (the big figure follows this.look every frame). */
    private pickLook(id: LookId): void {
        if (this.phase !== 'menu' || !this.overlay || !this.menuFig) return;
        this.ctx.storage.set(KEY_SEL, id);
        if (id === this.look.id) return;
        this.look = LOOKS[id];
        this.buildCharRow(this.overlay);
    }

    /** Locked character tapped: rewarded ad through Core; watched to the end = open it for good and use it this round. */
    private unlockWithAd(id: LookId): void {
        if (this.phase !== 'menu' || !this.menuFig) return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_CHARS, []);
            if (list.indexOf(id) < 0) { list.push(id); this.ctx.storage.set(KEY_CHARS, list); }
            this.ctx.storage.set(KEY_SEL, id);
            if (this.phase !== 'menu' || !this.overlay || !this.menuFig) return;
            this.look = LOOKS[id];
            this.play('star');
            this.buildCharRow(this.overlay);
        });
    }
    private look: Look = LOOKS.band;

    private startRound(): void {
        this.clearOverlay();
        this.loadLook();
        this.phase = 'playing';
        this.resetField();
        this.showWait();
    }

    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, this.H * 0.08);
        const g = n.addComponent(Graphics);
        g.fillColor = withAlpha(C.ink, 0.92); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = C.red; g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(25 * U), C.white, 'bg');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), C.paper, 'b').node.setPosition(0, -24 * U);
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
    }

    private score(): number { return Math.floor(this.alive) + this.starsTaken * 2; }
    private updateScore(): void {
        const s = this.score();
        if (s === this.shownScore) return;
        this.shownScore = s;
        this.scoreLabel.string = String(s);
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        this.time += dt;
        if (this.phase === 'menu') { this.animateMenu(); return; }
        if (this.waitN) this.pulseWait(dt);
        else if (this.phase === 'playing') {
            this.alive += dt;
            this.playedMs += dt * 1000;
            this.updatePlayer(dt);
            this.director(dt);
            this.updatePending(dt);
            this.updateObjects(dt);
            this.updateStars(dt);
            this.updateShield(dt);
            this.checkHits();
            this.updateScore();
            this.maxSeen = Math.max(this.maxSeen, this.objs.length);
        } else if (this.phase === 'dying') {
            this.dyingT += dt;
            this.vy -= T.gravity * 0.6 * this.U * dt;
            this.py += this.vy * dt;
            this.deadSpin += dt;
            this.updateObjects(dt);
            if (this.dyingT >= T.deathDelay) this.endRound();
        }
        if (this.phase === 'result') {
            // dizzy wobble + pulsing "new best" tag (design: wob .6 s, tag 1 s)
            if (this.resultFig?.isValid) this.resultFig.angle = Math.sin(this.time * Math.PI / 0.6) * 8;
            if (this.resultTag?.isValid) { const k = 1.04 + 0.04 * Math.sin(this.time * Math.PI); this.resultTag.setScale(k, k, 1); }
        } else this.drawWorld();
    }
    private resultFig: Node | null = null;
    private resultTag: Node | null = null;

    private animateMenu(): void {
        const t = this.time, U = this.U;
        for (const d of this.menuDeco) {
            if (!d.node.isValid) continue;
            d.node.setPosition(d.node.position.x, d.baseY + Math.sin(t * 2.4 + d.phase) * 8 * U);
            if (d.spin) d.node.angle = -(t * 150) % 360;
        }
        const m = this.menuFig;
        if (m && m.node.isValid) {
            // hop: 0.44 s up, 0.44 s down, 0.22 s rest (design: translateY(-46px) every 1.1 s)
            const c = t % 1.1;
            const h = c < 0.88 ? Math.sin(Math.PI * c / 0.88) : 0;
            m.node.setPosition(0, m.baseY + h * 46 * U);
            m.g.clear();
            drawFigure(m.g, m.size, { t, move: c < 0.88 ? 0.6 : 0, legs: 0, dead: false }, this.look);
        }
    }

    // ---------------------------------------------------------------- player

    private updatePlayer(dt: number): void {
        const U = this.U, W = this.W;
        const dir = this.touchDir !== 0 ? this.touchDir : (this.keyR ? 1 : 0) - (this.keyL ? 1 : 0);
        const target = dir * T.runSpeed * U;
        const acc = (dir !== 0 ? T.runAccel : T.stopDecel) * U * dt;
        if (this.vx < target) this.vx = Math.min(target, this.vx + acc); else this.vx = Math.max(target, this.vx - acc);
        if (dir !== 0) this.facing = dir;

        // jump (buffered tap, small coyote time)
        this.jumpReq = Math.max(0, this.jumpReq - dt);
        this.sinceGround = this.grounded ? 0 : this.sinceGround + dt;
        if (this.jumpReq > 0 && (this.grounded || this.sinceGround < T.coyote) && this.vy <= 0) {
            this.vy = T.jumpV * U; this.grounded = false; this.sinceGround = T.coyote; this.jumpReq = 0;
            this.jumps++; this.play('jump');
        }
        this.vy -= T.gravity * U * dt;
        this.py += this.vy * dt;
        if (this.py <= this.groundY) {
            if (!this.grounded && this.vy < -300 * U) this.squash();
            this.py = this.groundY; this.vy = 0; this.grounded = true;
        } else this.grounded = false;

        this.px += this.vx * dt;
        if (this.px > W / 2) this.px -= W; else if (this.px < -W / 2) this.px += W;
        if (this.grounded && Math.abs(this.vx) > 20 * U) this.legPhase += dt * 16; else this.legPhase = 0;
        this.squashT = Math.max(0, this.squashT - dt);

        // motion trail (grey body + red band ghosts), like the design "Hiệu ứng bay + vệt mờ"
        this.trailClock += dt;
        if (this.trailClock >= 0.02) {
            this.trailClock = 0;
            const fast = Math.abs(this.vx) > 150 * U || !this.grounded;
            if (fast) { this.trail.unshift({ x: this.px, y: this.py }); if (this.trail.length > 9) this.trail.pop(); }
            else if (this.trail.length) this.trail.pop();
        }
    }

    private squashT = 0;
    private squash(): void { this.squashT = 0.18; }

    // ---------------------------------------------------------------- spawning

    private allowed(k: Kind): boolean {
        if (this.onlyKinds.length) return this.onlyKinds.includes(k);
        return this.alive >= OPENS_AT[k];
    }
    private total(): number { return this.objs.length + this.pending.length; }
    private countKind(k: Kind): number {
        return this.objs.filter((o) => o.kind === k).length + this.pending.filter((p) => p.kind === k).length;
    }

    private director(dt: number): void {
        const t = this.alive;
        let [tn, ts] = targetCounts(t);
        if (this.onlyKinds.length) {   // dev ?ngOnly=: chosen kinds appear right away
            tn = this.onlyKinds.includes('N') ? Math.max(tn, 1) : 0;
            ts = this.onlyKinds.includes('S') ? Math.max(ts, 1) : 0;
        }
        this.spawnCd -= dt;
        if (this.spawnCd <= 0 && this.total() < T.maxObjects) {
            if (this.allowed('N') && this.countKind('N') < tn) { this.queueSide('N'); this.spawnCd = T.spawnGap; }
            else if (this.allowed('S') && this.countKind('S') < ts) { this.queueSide('S'); this.spawnCd = T.spawnGap; }
        }
        if (this.allowed('F')) {
            this.dropT -= dt;
            if (this.dropT <= 0) {
                if (this.total() < T.maxObjects) this.queueDrop();
                this.dropT = t >= 90 ? between(4, 6) : between(6, 9);
            }
        }
        if (this.allowed('W')) {
            this.wheelT -= dt;
            if (this.wheelT <= 0) {
                if (this.total() < T.maxObjects) this.queueSide('W');
                this.wheelT = t >= 90 ? between(5, 7) : between(7, 10);
            }
        }
        // stars
        this.starCd -= dt;
        if (this.starCd <= 0) {
            if (this.stars.length < T.starMax) {
                const U = this.U;
                this.stars.push({ x: between(-this.W / 2 + 30 * U, this.W / 2 - 30 * U), y: this.floorY + between(T.starY[0], T.starY[1]) * U, t: 0 });
            }
            this.starCd = between(T.starEvery[0], T.starEvery[1]);
        }
    }

    /** Balls / spike balls / wheels come in from one side, announced by the red "!" tab. */
    private queueSide(kind: Kind): void {
        const U = this.U, W = this.W;
        const r = (kind === 'N' ? between(16, 28) : kind === 'S' ? between(20, 32) : T.wheelR) * U;
        // prefer the edge farther from the player (70 %)
        const far = this.px > 0 ? -1 : 1;
        const side = Math.random() < 0.7 ? far : -far;
        const y = kind === 'N' ? this.floorY + between(220, 360) * U
            : kind === 'S' ? this.floorY + between(120, 190) * U
                : this.floorY + r;
        this.pending.push({ kind, side, x: side * (W / 2 + r), y, r, t: T.warn });
        this.play('warn');
    }
    /** Ball falling straight down: the red shadow on the floor grows first. */
    private queueDrop(): void {
        const U = this.U, W = this.W;
        const r = between(18, 26) * U;
        let x = Math.random() < 0.4 ? this.px + between(-60, 60) * U : between(-W / 2, W / 2);
        x = Math.max(-W / 2 + r + 10 * U, Math.min(W / 2 - r - 10 * U, x));
        this.pending.push({ kind: 'F', side: 0, x, y: this.H / 2 + r, r, t: T.warn });
    }

    private updatePending(dt: number): void {
        const U = this.U;
        for (const p of this.pending) {
            p.t -= dt;
            if (p.t > 0) continue;
            const rr = p.r / U;
            const o: Obj = { kind: p.kind, x: p.x, y: p.y, vx: 0, vy: 0, r: p.r, hb: 0, ang: 0, entering: p.kind !== 'F', bounces: 0, dead: false };
            if (p.kind === 'N') { o.vx = -p.side * (80 + (28 - rr) * 3) * U; o.hb = (300 - (rr - 16) * 5) * U; }
            else if (p.kind === 'S') { o.vx = -p.side * (140 + (32 - rr) * 3.3) * U; o.hb = (150 - (rr - 20) * 3.3) * U; }
            else if (p.kind === 'W') { o.vx = -p.side * between(200, 240) * U; this.play('roll', 0.6); }
            this.objs.push(o);
        }
        this.pending = this.pending.filter((p) => p.t > 0);
    }

    private updateObjects(dt: number): void {
        const U = this.U, W = this.W;
        for (const o of this.objs) {
            if (o.kind === 'N' || o.kind === 'S') {
                o.vy -= T.ballG * U * dt;
                o.x += o.vx * dt; o.y += o.vy * dt;
                const dr = drawnR(o, U);      // the smaller drawn ball still touches the floor
                if (o.y - dr <= this.floorY) { o.y = this.floorY + dr; o.vy = Math.sqrt(2 * T.ballG * U * o.hb); this.thud(o); }
                if (o.entering) { if (Math.abs(o.x) <= W / 2 - o.r) o.entering = false; }
                else if (o.x > W / 2) o.x -= W; else if (o.x < -W / 2) o.x += W;
                if (o.kind === 'S') o.ang -= o.vx / o.r * dt;
            } else if (o.kind === 'F') {
                o.vy -= T.dropG * U * dt;
                o.y += o.vy * dt;
                if (o.y - o.r <= this.floorY && o.vy < 0) {
                    o.y = this.floorY + o.r;
                    o.bounces++;
                    if (o.bounces === 1) { this.play('drop'); this.dust(o.x, this.floorY); }
                    o.vy = -o.vy * 0.45;
                    if (o.bounces >= 2 || o.vy < 150 * U) { o.dead = true; this.burst(o.x, o.y, C.blue, 10); }
                }
            } else {
                o.x += o.vx * dt;
                o.ang -= o.vx / o.r * dt;
                if (o.entering && Math.abs(o.x) <= W / 2 - o.r) o.entering = false;
                if (!o.entering && ((o.vx > 0 && o.x > W / 2 + o.r) || (o.vx < 0 && o.x < -W / 2 - o.r))) o.dead = true;
            }
        }
        this.objs = this.objs.filter((o) => !o.dead);
    }

    /** Shield item: appears at every 20 points (one at a time), lasts shieldLife s; the bubble lasts shieldTime s. */
    private updateShield(dt: number): void {
        if (this.shieldT > 0) {
            this.shieldT -= dt;
            if (this.shieldT <= 0) { this.shieldT = 0; this.play('shield_off'); }
        }
        if (this.shieldItem) {
            this.shieldItem.t += dt;
            if (this.shieldItem.t >= T.shieldLife) this.shieldItem = null;
        }
        if (this.score() >= this.nextShieldAt) {
            this.nextShieldAt += T.shieldEvery;
            if (!this.shieldItem) {
                const U = this.U;
                this.shieldItem = { x: between(-this.W / 2 + 40 * U, this.W / 2 - 40 * U), y: this.floorY + between(T.starY[0], T.starY[1]) * U, t: 0 };
                this.play('shield_in');
            }
        }
    }

    private updateStars(dt: number): void {
        for (const s of this.stars) s.t += dt;
        this.stars = this.stars.filter((s) => s.t < T.starLife);
    }

    /** Star height including its gentle bob (same as drawn). */
    private starY(s: Star): number { return s.y + Math.sin(this.time * 3.6 + s.x) * 7 * this.U; }
    /** x positions of everything that is drawn: the object itself + its copy on the other edge while straddling it. */
    private objXs(o: Obj): number[] {
        const W = this.W;
        if ((o.kind === 'N' || o.kind === 'S') && !o.entering) {
            if (o.x > W / 2 - o.r) return [o.x, o.x - W];
            if (o.x < -W / 2 + o.r) return [o.x, o.x + W];
        }
        return [o.x];
    }
    private hits(xs: number[], y: number, r: number): boolean {
        const pxs = this.copyShown() ? [this.px, this.copyX()] : [this.px];
        const rr = (T.hitR * this.U + r) ** 2;
        for (const a of pxs) for (const b of xs) { const dx = b - a, dy = y - this.py; if (dx * dx + dy * dy < rr) return true; }
        return false;
    }

    private checkHits(): void {
        const U = this.U;
        // stars
        for (const s of this.stars) {
            if (this.hits([s.x], this.starY(s), T.starR * U)) {
                s.t = T.starLife;
                this.starsTaken++;
                this.starLabel.string = String(this.starsTaken);
                this.play('star');
                this.popText('+2', s.x, this.starY(s) + 10 * U);
                this.sparkle(s.x, this.starY(s));
            }
        }
        // shield item
        const sh = this.shieldItem;
        if (sh && this.hits([sh.x], this.starY(sh), T.shieldR * U)) {
            this.shieldItem = null;
            this.shieldT = T.shieldTime;
            this.play('shield_up');
            this.burst(sh.x, this.starY(sh), C.blue, 8);
        }
        if (this.god || this.shieldT > 0) return;      // developer mode / shield: nothing hurts
        for (const o of this.objs) {
            const k = o.kind === 'N' || o.kind === 'F' ? 0.9 : 0.82;   // forgiving: spikes' tips don't count
            if (this.hits(this.objXs(o), o.y, drawnR(o, U) * k)) { this.die(o); return; }
        }
    }

    // ---------------------------------------------------------------- effects

    private shard(x: number, y: number, size: number, col: Color, dist: number, a: number, life: number): void {
        const U = this.U;
        const n = makeNode('shard', this.fx, size * U, size * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        g.fillColor = col; g.rect(-size * U / 2, -size * U * 0.3, size * U, size * U * 0.6); g.fill();
        n.angle = between(0, 360);
        const d = dist * U;
        const op = n.addComponent(UIOpacity);
        tween(n).to(life, { position: new Vec3(x + Math.cos(a) * d, y + Math.sin(a) * d - 20 * U), angle: n.angle + between(-360, 360) }, { easing: 'quadOut' }).start();
        tween(op).delay(life * 0.5).to(life * 0.5, { opacity: 0 }).call(() => n.destroy()).start();
    }
    private burst(x: number, y: number, col: Color, count: number): void {
        for (let i = 0; i < count; i++) this.shard(x, y, between(5, 9), col, between(30, 70), Math.PI * 2 * i / count + Math.random() * 0.5, 0.5);
    }
    private dust(x: number, y: number): void {
        for (let i = 0; i < 6; i++) this.shard(x, y + 4 * this.U, between(4, 7), C.grey, between(20, 45), i < 3 ? between(2.6, 3.0) : between(0.1, 0.5), 0.4);
    }
    private sparkle(x: number, y: number): void {
        for (let i = 0; i < 8; i++) this.shard(x, y, between(4, 7), C.star, between(25, 55), Math.PI * 2 * i / 8, 0.5);
    }
    private popText(s: string, x: number, y: number): void {
        const U = this.U;
        const l = makeText(this.fx, s, Math.round(22 * U), C.red, 'bg');
        l.node.setPosition(x, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.7, { position: new Vec3(0, 36 * U, 0) }, { easing: 'quadOut' }).start();
        tween(op).delay(0.4).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    // ---------------------------------------------------------------- death & result

    private die(o: Obj): void {
        this.phase = 'dying';
        this.dyingT = 0;
        this.releaseInput();
        this.play('die');
        const U = this.U;
        const x = this.px, y = this.py;
        this.vy = 520 * U;
        this.trail = [];
        for (let i = 0; i < 12; i++) this.shard(x, y, between(6, 11), i % 3 ? C.ink : this.look.accent, between(50, 110), Math.PI * 2 * i / 12 + Math.random() * 0.4, 0.7);
        const hitCol = o.kind === 'S' ? C.spike : o.kind === 'W' ? C.wheel : C.blue;
        this.burst(o.x, o.y, hitCol, 6);
        // white flash ring
        const sr = makeNode('shock', this.fx, 80 * U, 80 * U);
        sr.setPosition(x, y);
        const sg = sr.addComponent(Graphics);
        sg.strokeColor = withAlpha(C.red, 0.8); sg.lineWidth = 4 * U; sg.circle(0, 0, 24 * U); sg.stroke();
        const sop = sr.addComponent(UIOpacity);
        tween(sr).to(0.4, { scale: new Vec3(2.6, 2.6, 1) }, { easing: 'quadOut' }).start();
        tween(sop).to(0.4, { opacity: 0 }).call(() => sr.destroy()).start();
        // shake
        const root = this.ctx.root;
        const p0 = root.position.clone();
        tween(root).to(0.04, { position: new Vec3(p0.x + 8 * U, p0.y) }).to(0.04, { position: new Vec3(p0.x - 8 * U, p0.y) })
            .to(0.04, { position: new Vec3(p0.x + 4 * U, p0.y) }).to(0.04, { position: p0 }).start();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score(),
            durationMs: Math.round(this.playedMs),
            actions: this.actions,
            extra: { seconds: Math.floor(this.alive), stars: this.starsTaken, jumps: this.jumps, maxObjects: this.maxSeen },
        });
        this.showResult(outcome);
    }

    /** Result (design artboard "4. Kết quả", common layout). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        const { U } = this;
        const { n } = this.newOverlay('result', true);
        const cw = 350 * U, pad = 22 * U, iw = cw - 2 * pad;
        const cardG = makeNode('card', n).addComponent(Graphics);
        const top = this.dTop(96);
        let y = top - 24 * U;

        // dizzy character + spike ball
        const fig = makeNode('fig', n, 84 * U, 84 * U);
        fig.setPosition(-4 * U, y - 6 * U - 42 * U);
        drawFigure(fig.addComponent(Graphics), 84 * U, { t: 0.3, move: 0.3, legs: 0, dead: true }, this.look);
        this.resultFig = fig; this.resultTag = null;
        const sp = makeNode('spike', n, 40 * U, 40 * U);
        sp.setPosition(44 * U, y - 20 * U);
        drawSpiky(sp.addComponent(Graphics), 0, 0, 20 * U, 0, C.spike, C.spikeCore, null);
        y -= 92 * U + 12 * U;

        makeText(n, this.ctx.t('gameOver'), Math.round(24 * U), C.text3, 'bg').node.setPosition(0, y - 15 * U);
        y -= 30 * U + 12 * U;
        const sl = makeText(n, String(o.score), Math.round(80 * U), C.ink, 'bg');
        sl.node.setPosition(0, y - 40 * U);
        if (o.newBest && !o.trial) {
            const tag = makeNode('tag', n);
            tag.angle = 4;
            const tg = tag.addComponent(Graphics);
            const tl = makeText(tag, this.ctx.t('newBest'), Math.round(13 * U), C.ink, 'bg');
            const sy = y - 40 * U;
            const draw = () => {
                if (!tl.isValid || !sl.isValid) return;
                const w = tl.node.getComponent(UITransform)!.width + 20 * U, h = 26 * U;
                tg.clear(); tg.fillColor = C.star; tg.roundRect(-w / 2, -h / 2, w, h, 8 * U); tg.fill();
                const sw = sl.node.getComponent(UITransform)!.width;
                tag.setPosition(Math.min(sw / 2 + w / 2 - 6 * U, cw / 2 - w / 2 - 6 * U), sy + 34 * U);
            };
            tl.node.on(Node.EventType.SIZE_CHANGED, draw); sl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            this.resultTag = tag;
        }
        y -= 80 * U + 12 * U;

        const secs = Math.floor(this.alive);
        makeText(n, this.ctx.t('stats', { sec: secs, stars: this.starsTaken, bonus: this.starsTaken * 2 }), Math.round(14 * U), C.text2, 'sb', iw)
            .node.setPosition(0, y - 10 * U);
        y -= 20 * U + 12 * U;
        const b1 = makeText(n, this.ctx.t('best'), Math.round(15 * U), C.ink, 'b');
        const b2 = makeText(n, String(o.best), Math.round(15 * U), C.ink, 'bg');
        const by = y - 10 * U;
        const lay = () => {
            if (!b1.isValid || !b2.isValid) return;
            const w1 = b1.node.getComponent(UITransform)!.width, w2 = b2.node.getComponent(UITransform)!.width, gap = 5 * U;
            b1.node.setPosition(-(w1 + gap + w2) / 2 + w1 / 2, by);
            b2.node.setPosition((w1 + gap + w2) / 2 - w2 / 2, by);
        };
        b1.node.on(Node.EventType.SIZE_CHANGED, lay); b2.node.on(Node.EventType.SIZE_CHANGED, lay); lay();
        y -= 20 * U + 12 * U;

        const notes: string[] = [];
        if (o.trial) notes.push(this.ctx.t('trialNote'));
        else if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(this.ctx.t('unlocked', { game: name })));
        else if (o.progressText) notes.push(o.progressText);
        if (notes.length) {
            const bh = (20 + notes.length * 22) * U;
            cardG.fillColor = C.paper; cardG.roundRect(-iw / 2, y - bh, iw, bh, 14 * U); cardG.fill();
            notes.forEach((s, i) => {
                makeText(n, s, Math.round(14 * U), C.ink, 'b', iw - 28 * U).node.setPosition(0, y - 10 * U - 11 * U - i * 22 * U);
            });
            y -= bh + 12 * U;
        }
        if (!o.trial && o.rank !== null) {
            makeText(n, this.ctx.t('rank', { rank: o.rank }), Math.round(14 * U), C.text2, 'sb').node.setPosition(0, y - 10 * U);
            y -= 20 * U + 12 * U;
        }

        y -= 6 * U;
        if (o.trial) this.button(n, this.ctx.t('trialAgain'), 0, y - 28 * U, iw, 56 * U, true, () => this.ctx.requestTrialAgain(), 'ad', 15);
        else this.button(n, this.ctx.t('again'), 0, y - 28 * U, iw, 56 * U, true, () => this.ctx.requestRestart(), 'retry', 20);
        y -= 56 * U + 10 * U;
        if (o.trial) this.button(n, this.ctx.t('toMap'), 0, y - 25 * U, iw, 50 * U, false, () => this.ctx.requestExit(), 'map', 16);
        else {          // two half-width buttons: change character / back to map
            const hw = (iw - 10 * U) / 2;
            this.button(n, this.ctx.t('changePick'), -(hw / 2 + 5 * U), y - 25 * U, hw, 50 * U, false, () => this.changePick(), 'swap', 14);
            this.button(n, this.ctx.t('toMap'), hw / 2 + 5 * U, y - 25 * U, hw, 50 * U, false, () => this.ctx.requestExit(), 'map', 14);
        }
        y -= 50 * U + 22 * U;

        cardG.node.setSiblingIndex(0);
        const ch = top - y;
        // card behind (drawn last so its height is known; the progress box was drawn in the same Graphics first)
        const back = makeNode('cardBack', n).addComponent(Graphics);
        back.node.setSiblingIndex(0);
        back.fillColor = C.white; back.roundRect(-cw / 2, top - ch, cw, ch, 24 * U); back.fill();
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }

    /** Design buttons: primary = red pill with a darker bottom edge, Bungee; secondary = white pill, ink outline, Montserrat Bold. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, primary: boolean,
        onTap: () => void, icon: BtnIcon, fontSize: number): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        const face = makeNode('face', n, w, h);
        const fg = face.addComponent(Graphics);
        if (primary) {
            g.fillColor = C.redDark; g.roundRect(-w / 2, -h / 2 - 5 * U, w, h, h / 2); g.fill();
            fg.fillColor = C.red; fg.roundRect(-w / 2, -h / 2, w, h, h / 2); fg.fill();
        } else {
            fg.fillColor = C.white; fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
            fg.roundRect(-w / 2 + 1.5 * U, -h / 2 + 1.5 * U, w - 3 * U, h - 3 * U, h / 2); fg.fill(); fg.stroke();
        }
        const tc = primary ? C.white : C.ink;
        const lbl = makeText(face, s, Math.round(fontSize * U), tc, primary ? 'bg' : 'b');
        addBtnIcon(lbl, icon, Math.round(fontSize * (primary ? 1.0 : 1.25) * U), tc);
        n.on(Node.EventType.TOUCH_START, (e: EventTouch) => { e.propagationStopped = true; if (primary) face.setPosition(0, -4 * U); });
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }

    // ---------------------------------------------------------------- drawing

    private drawWorld(): void {
        const U = this.U, W = this.W, g = this.fieldG, t = this.time;
        g.clear();
        // warnings
        for (const p of this.pending) {
            const k = 1 - p.t / T.warn;
            if (p.kind === 'F') {
                const w = p.r * 1.3 * (0.2 + 0.8 * k), h = 5 * U * (0.2 + 0.8 * k);
                g.fillColor = withAlpha(C.red, 0.25 + 0.6 * k);
                g.ellipse(p.x, this.floorY + 2 * U, w, h); g.fill();
            } else {
                const on = Math.floor(p.t * 8) % 2 === 0;
                const a = on ? 1 : 0.25;
                const ex = p.side * W / 2, tabW = 30 * U, tabH = 44 * U;
                const cy = Math.max(this.floorY + tabH / 2 + 2 * U, p.y);
                g.fillColor = withAlpha(C.red, a);
                g.roundRect(p.side > 0 ? ex - tabW : ex - tabW * 0.7, cy - tabH / 2, tabW * 1.7, tabH, tabH / 2); g.fill();
                const mx = ex - p.side * tabW * 0.48;
                g.fillColor = withAlpha(C.white, a);
                g.roundRect(mx - 2.2 * U, cy - 1 * U, 4.4 * U, 13 * U, 2 * U); g.fill();
                g.circle(mx, cy - 6.5 * U, 2.6 * U); g.fill();
            }
        }
        // stars
        for (const s of this.stars) {
            const left = T.starLife - s.t;
            const vis = left > T.starBlink || Math.floor(left * 8) % 2 === 0;
            if (!vis) continue;
            const pop = Math.min(1, s.t / 0.2);
            drawStarShape(g, s.x, this.starY(s), T.starR * U * pop, 2 * U);
        }
        // shield item: blue disc with a white shield, gentle bob, blinks before it goes
        const si = this.shieldItem;
        if (si) {
            const left = T.shieldLife - si.t;
            if (left > T.shieldBlink || Math.floor(left * 8) % 2 === 0) {
                drawShieldItem(g, si.x, this.starY(si), T.shieldR * U * Math.min(1, si.t / 0.2), U);
            }
        }
        // obstacles (+ copy on the other edge while straddling it)
        for (const o of this.objs) {
            for (const x of this.objXs(o)) {
                if (o.kind === 'N' || o.kind === 'F') drawBall(g, x, o.y, drawnR(o, U), C.blue);
                else if (o.kind === 'S') drawSpiky(g, x, o.y, drawnR(o, U), o.ang, C.spike, C.spikeCore, null);
                else drawSpiky(g, x, o.y, o.r, o.ang, C.wheel, C.wheelCore, C.wheelHub);
            }
        }
        // trail
        const tg = this.trailG;
        tg.clear();
        this.trail.forEach((p, i) => {
            if (i === 0) return;
            const a = 0.42 * (1 - i / 10);
            tg.fillColor = withAlpha(C.grey, a); tg.ellipse(p.x, p.y, 21 * U, 15 * U); tg.fill();
            tg.fillColor = withAlpha(this.look.accent, a); tg.ellipse(p.x, p.y + this.look.trailY * U, 19 * U, 4 * U); tg.fill();
        });
        // player (+ wrap copy)
        const dead = this.phase === 'dying' || this.phase === 'result';
        const move = Math.min(1, Math.abs(this.vx) / (T.runSpeed * U) + (this.grounded ? 0 : 0.6));
        const lean = dead ? this.deadSpin * 720 * this.facing : -this.vx / (T.runSpeed * U) * 8 + (this.grounded ? 0 : -this.facing * this.vy / (T.jumpV * U) * 6);
        const pose: FigPose = { t, move, legs: Math.sin(this.legPhase) * 3, dead };
        // landing squash (0.18 s)
        const sq = this.squashT > 0 ? Math.sin(Math.PI * (1 - this.squashT / 0.18)) : 0;
        const sx = 1 + 0.12 * sq, sy = 1 - 0.16 * sq;
        this.figNodes.forEach((nd, i) => {
            const gx = i === 0 ? this.px : this.copyX();
            const show = i === 0 || this.copyShown();
            nd.active = show && this.phase !== 'menu' && this.phase !== 'loading';
            if (!nd.active) return;
            nd.setPosition(gx, this.py - (1 - sy) * 20 * U);
            nd.setScale(this.facing * sx, sy, 1);
            nd.angle = lean;
            const fg = this.figGs[i];
            fg.clear();
            drawFigure(fg, T.figSize * U, pose, this.look);
        });
        // shield bubble around the player (and its wrap copy); blinks during the last shieldWarn s
        const sg = this.shieldG;
        sg.clear();
        if (this.shieldT > 0 && !dead && (this.shieldT > T.shieldWarn || Math.floor(this.shieldT * 10) % 2 === 0)) {
            const R = T.figSize * U * 0.55, pulse = 1 + Math.sin(t * 10) * 0.04;
            for (const x of this.copyShown() ? [this.px, this.copyX()] : [this.px]) {
                sg.fillColor = withAlpha(C.blue, 0.16); sg.circle(x, this.py, R * pulse); sg.fill();
                sg.strokeColor = withAlpha(C.blue, 0.85); sg.lineWidth = 3 * U; sg.circle(x, this.py, R * pulse); sg.stroke();
                sg.strokeColor = withAlpha(C.white, 0.8); sg.lineWidth = 2.5 * U;
                sg.arc(x, this.py, R * pulse * 0.78, Math.PI * 0.55, Math.PI * 0.85, false); sg.stroke();
            }
        }
    }
    /** The player is drawn a second time on the other edge while straddling it. */
    private copyShown(): boolean { return Math.abs(this.px) > this.W / 2 - 40 * this.U; }
    private copyX(): number { return this.px > 0 ? this.px - this.W : this.px + this.W; }
}

registerGame(NS, (ctx) => new NeGai(ctx));
