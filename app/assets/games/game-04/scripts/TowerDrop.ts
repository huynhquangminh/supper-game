import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    Sprite, SpriteFrame, Texture2D, ImageAsset, EventTouch, tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import { PIX, PixelSprite } from './PixelData';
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
 * game-04 – Tí Rơi Tháp / Tower Drop (see GAME-DESIGN.md next to this folder).
 *
 * Platforms keep rising from the bottom. The player drags a finger left/right and Tí Bánh Răng moves by exactly
 * the same distance; walking off a platform makes him fall onto a lower one. Walls on both sides.
 * Lose 1 life (3 per round): pushed into the stakes at the top, falling off the bottom, landing on a spike
 * platform, touching a crawling enemy (beetle / caterpillar), LANDING on a flytrap or a cactus (walking through them is fine).
 * Score: every platform that reaches the stakes +1, coin +1, pearl +2. Heart = +1 life (max 3).
 * After losing a life Tí reappears on the lowest platform and blinks for 2 s (no damage).
 *
 * STEP 1 (play-test build): difficulty is CONSTANT on purpose (user 2026-11-22: play first, then design the
 * difficulty curve). Tweak the numbers in T, or in the browser Preview with ?tdSpeed=6&tdEnemy=0.3&tdStart=50.
 *
 * Units: the art is pixel art, 130 "pixels" across the screen. P = screen px per art pixel = ctx.width / 130.
 * Logic uses art pixels, y up, y = 0 at the bottom of the screen.
 */
const NS = 'game-04';
const WL = 130;

// ---------------------------------------------------------------- tunables (constant for the play-test)
const T = {
    gravity: 520,        // art px / s²
    maxFall: 170,        // art px / s
    gapMin: 40, gapMax: 52,   // vertical distance between two platforms, random (user 2026-11-22)
    // platform widths in art px (1 tile = 16 px; user 2026-11-22): normal 1–3.5 tiles, with a walker 2.5–3.5,
    // spike 1–3 whole tiles, start platform 4 tiles. Half tiles allowed (step 8 px).
    wNormal: [16, 56] as [number, number], wWalker: [40, 56] as [number, number], wSpike: [1, 3] as [number, number], wStart: 64,
    cactusFrom: 15, cactusShare: 0.5,   // cactus = half of the plants (flytrap / cactus) from 15 points
    overhang: 16,        // "always a way down": a new platform sticks out >= 16 px past the one above, on one free side
    safeFirst: 5,        // first platforms of a round: no hazard
    spikeFrom: 10,       // spike platforms appear from this score
    spikeP: 0.15,        // chance of a spike platform (never two in a row)
    walkerSpeed: 16,     // art px / s
    coinP: 0.25, pearlP: 0.06,
    heartEvery: [20, 30] as [number, number],   // a heart every 20–30 platforms (only while lives < 3)
    lives: 3,
    blink: 2,            // s of invincibility after a lost life
    dyingTime: 0.9,
    bg2At: 56, bg3At: 220,   // user 2026-11-22
    bgParallax: 0.3,
    // moving platforms (user 2026-12-15): from 50 points some platforms slide gently left / right
    // long platforms rationed (user 2026-12-27): from 50 points only 1 long platform after 12–20 short / medium ones.
    // long = 3 tiles or more (48 px) [Đề xuất]; short / medium = up to 2.5 tiles (40 px)
    longFrom: 50, longMin: 48, longEvery: [12, 20] as [number, number],
    moveFrom: 50, moveP: 0.45, moveAmp: [8, 14] as [number, number], movePeriod: [3.2, 4.6] as [number, number],
    // from 90 points platforms move more (user 2026-12-27): more of them slide, and wider [Đề xuất: 70 %, 12–20 px]
    moveMoreFrom: 90, moveMoreP: 0.7, moveMoreAmp: [12, 20] as [number, number],
};

/** Difficulty = speed + number of enemies (user 2026-11-22). speed = s for a platform to cross the field.
 *  From 220: 4.5 s, then 0.1 s faster every 20 points down to 3.5 s; walkers 30 % -> 35 % (+1 % / 20 points). */
const TIERS: { from: number; speed: number; walker: number; trap: number }[] = [
    { from: 0, speed: 7.0, walker: 0.10, trap: 0.05 },
    { from: 15, speed: 6.5, walker: 0.20, trap: 0.10 },
    { from: 36, speed: 5.4, walker: 0.15, trap: 0.20 },
    { from: 56, speed: 5.0, walker: 0.20, trap: 0.12 },
    { from: 86, speed: 4.8, walker: 0.25, trap: 0.12 },
    { from: 220, speed: 4.5, walker: 0.30, trap: 0.15 },
];
function tierIndex(score: number): number {
    let i = 0;
    TIERS.forEach((t, k) => { if (score >= t.from) i = k; });
    return i;
}
/** Every tier faster (user 2026-11-24, asked twice: +10 % then another +10 %): the time to cross the field is
 *  divided by 1.1 × 1.1 = 1.21 (table values unchanged). */
const SPEED_BOOST = 1.1 * 1.1;
/** Tí Phù Thủy drawn (and hit-tested) 10 % smaller (user 2026-11-24). Feet stay on the platform. */
const TI_SCALE = 0.9;
/** User 2026-12-06: the start of a round felt slow -> the first two tiers (0–35 points) another +20 % faster.
 *  Keeps the curve rising: 4.8 s, 4.5 s, then 4.5 s (tier 3, unchanged) and faster. */
const START_BOOST = 1.2, START_BOOST_UNTIL = 36;
/** From 50 points everything another +10 % faster (user 2026-12-27): crossing time / 1.1. */
const MID_BOOST = 1.1, MID_BOOST_FROM = 50;
function tierValues(score: number): { speed: number; walker: number; trap: number } {
    const v = baseTierValues(score);
    if (score >= MID_BOOST_FROM) v.speed /= MID_BOOST;
    return v;
}
function baseTierValues(score: number): { speed: number; walker: number; trap: number } {
    const t = TIERS[tierIndex(score)];
    if (t.from < START_BOOST_UNTIL) return { speed: t.speed / SPEED_BOOST / START_BOOST, walker: t.walker, trap: t.trap };
    if (t.from < 220) return { speed: t.speed / SPEED_BOOST, walker: t.walker, trap: t.trap };
    const steps = Math.floor((score - 220) / 20);
    return { speed: Math.max(3.5, 4.5 - steps * 0.1) / SPEED_BOOST, walker: Math.min(0.35, 0.30 + steps * 0.01), trap: t.trap };
}

const INK = new Color().fromHEX('#231F2E');
const C = {
    ink: INK, cream: new Color().fromHEX('#FFF6E0'), orange: new Color().fromHEX('#FF8A3D'), white: new Color(255, 255, 255, 255),
    muted: new Color().fromHEX('#4A4458'), red: new Color().fromHEX('#FF5D6C'), dim: new Color(20, 16, 30, 170),
    tile: new Color(255, 255, 255, 255), gold: new Color().fromHEX('#FFC93C'),
};

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo ngang để di chuyển',
        title: 'Tí Rơi Tháp', subtitle: 'TOWER DROP', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục: {score}',
        tutTitle: 'Cách chơi', tut1: '1. Kéo ngón tay để Tí đi qua lại', tut1b: 'Thanh trôi dần lên. Đi ra khỏi thanh để rơi xuống thanh bên dưới. Hai bên là tường.',
        tut2: '2. Mất 1 mạng khi', tut3: '3. Nhặt để có thêm',
        lStakes: 'Chạm cọc mép trên', lSpike: 'Rơi trúng thanh gai', lFall: 'Rơi khỏi đáy', lBeetle: 'Chạm bọ', lWorm: 'Chạm sâu', lTrap: 'Rơi trúng cây bẫy ruồi', lCactus: 'Rơi trúng xương rồng',
        lCoin: '+1 điểm', lPearl: '+2 điểm', lHeart: '+1 mạng (tối đa 3)',
        tutFoot: 'Mỗi ván có 3 mạng · Mỗi thanh chạm mép trên +1 điểm', tapToStart: 'Chạm để bắt đầu',
        outOfLives: 'Hết mạng!', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục của bạn', rank: 'Hạng tạm thời (3 ngày)',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!', life: '+1 mạng', faster: 'Nhanh hơn!',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag sideways to move',
        title: 'Tower Drop', subtitle: 'TÍ RƠI THÁP', play: 'Play', howTo: 'How to play', best: 'Best: {score}',
        tutTitle: 'How to play', tut1: '1. Drag your finger to move Tí', tut1b: 'Platforms keep rising. Walk off a platform to drop onto a lower one. Walls on both sides.',
        tut2: '2. You lose 1 life when', tut3: '3. Collect',
        lStakes: 'Hit the top stakes', lSpike: 'Land on spikes', lFall: 'Fall off the bottom', lBeetle: 'Touch a beetle', lWorm: 'Touch a caterpillar', lTrap: 'Land on a flytrap', lCactus: 'Land on a cactus',
        lCoin: '+1 point', lPearl: '+2 points', lHeart: '+1 life (max 3)',
        tutFoot: '3 lives per round · Each platform reaching the top +1', tapToStart: 'Tap to start',
        outOfLives: 'Out of lives!', newBest: 'New best!', bestLine: 'Your best', rank: 'Temporary rank (3 days)',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!', life: '+1 life', faster: 'Faster!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['land', 'coin', 'pearl', 'heart', 'hurt', 'gameover', 'button'] as const;
type SoundName = typeof SOUNDS[number];
const BGS = ['bg_workshop', 'bg_tower', 'bg_steam'];
/** Light background music (art-src/game-04/music.py, user 2026-12-27), follows Core's music switch. Kept low. */
const MUSIC_VOL = 0.13;

/** Drives TowerDrop.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game04TowerDropTicker')
export class Game04TowerDropTicker extends Component {
    owner: TowerDrop | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

// ---------------------------------------------------------------- helpers (own to this game)

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
/** Fonts = EXACTLY the fonts of the approved design canvas (CLAUDE.md rule "Font theo thiết kế"):
 *  heavy = Be Vietnam Pro ExtraBold 800 (titles, headings, buttons, labels), bold = Be Vietnam Pro Bold 700,
 *  body = Be Vietnam Pro Medium 500 (paragraphs), num = Press Start 2P (score and big numbers, digits only).
 *  Own copies in this bundle (fonts/, SIL OFL). Loaded in start(); every label is re-styled once they arrive. */
type FontKind = 'heavy' | 'bold' | 'body' | 'num';
const FONTS: Record<FontKind, TTFFont | null> = { heavy: null, bold: null, body: null, num: null };
const FONT_FILES: Record<FontKind, string> = {
    heavy: 'fonts/BeVietnamPro-ExtraBold', bold: 'fonts/BeVietnamPro-Bold', body: 'fonts/BeVietnamPro-Medium', num: 'fonts/PressStart2P-Regular',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = kind !== 'body'; }
}
function makeText(parent: Node, s: string, size: number, col: Color, width = 0, kind: FontKind = 'heavy'): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, kind);
    if (!FONTS[kind]) styled.push({ l, kind });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.25);
    l.color = col;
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
/** Text with a hard pixel shadow (dark copy offset down-right). */
function shadowText(parent: Node, s: string, size: number, col: Color, off: number, kind: FontKind = 'heavy'): Node {
    const n = makeNode('stext', parent);
    makeText(n, s, size, INK, 0, kind).node.setPosition(off, -off);
    makeText(n, s, size, col, 0, kind);
    return n;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const rndi = (a: number, b: number) => Math.floor(rnd(a, b + 1));

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
/** Draws a pixel sprite. (ox, oy) = bottom-left in screen px, p = screen px per art pixel. */
function drawPix(g: Graphics, s: PixelSprite, ox: number, oy: number, p: number, flip = false, clipW = 9999): void {
    for (let ci = 0; ci < s.pal.length; ci++) {
        let any = false;
        const r = s.runs;
        for (let i = 0; i < r.length; i += 4) {
            if (r[i + 3] !== ci) continue;
            const x = flip ? s.w - r[i] - r[i + 2] : r[i];
            const len = Math.min(r[i + 2], clipW - x);
            if (len <= 0) continue;
            g.rect(ox + x * p, oy + r[i + 1] * p, len * p, p);
            any = true;
        }
        if (any) { g.fillColor = col(s.pal[ci]); g.fill(); }
    }
}

function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}

type Kind = 'stone' | 'grass' | 'spike';
type ItemKind = 'coin' | 'pearl' | 'heart';
interface Walker { kind: 'beetle' | 'caterpillar'; off: number; dir: 1 | -1 }
interface Item { kind: ItemKind; off: number }
interface Plat {
    x: number; y: number; prevY: number; w: number; kind: Kind; counted: boolean;
    node: Node; walker: Walker | null; trap: number | null; trapKind: TrapKind; items: Item[];
    move?: { baseX: number; amp: number; speed: number; phase: number };   // slides gently left / right (from MOVE_FROM)
}
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'dying' | 'result';
type Hurt = 'top' | 'fall' | 'spike' | 'enemy' | 'trap';
/** Standing obstacles: only LANDING on them costs a life. Cactus added 2026-11-23 (user). */
type TrapKind = 'flytrap' | 'cactus';

// ---------------------------------------------------------------- the game

export class TowerDrop implements GameModule {
    private readonly P: number;      // screen px per art pixel
    private readonly U: number;      // UI unit (design 390 wide)
    private readonly W: number;
    private readonly H: number;
    private readonly HL: number;     // screen height in art px
    private readonly top: number;    // art y of the top of the field (under the notch)
    private readonly stakeY: number; // art y of the stake tips
    private readonly ticker: Game04TowerDropTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private readonly music: AudioSource;
    private musicOn: boolean;
    private musicPlaying = false;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private bgFrames: (SpriteFrame | null)[] = [null, null, null];
    private readonly cfg = {
        speed: devNum('tdSpeed', NaN, 2, 20),      // DEV: fixed speed instead of the tiers
        walkerP: devNum('tdEnemy', NaN, 0, 1),
        trapP: devNum('tdTrap', NaN, 0, 1),
        start: Math.round(devNum('tdStart', 0, 0, 9999)),
    };

    // nodes
    private bgLayer!: Node;
    private bgNodes: Node[] = [];
    private bgIdx = -1;
    private bgScroll = 0;
    private platLayer!: Node;
    private actors!: Graphics;
    private tiNode!: Node;
    private tiOpacity!: UIOpacity;
    private tiG!: Graphics;
    private hud!: Node;
    private heartsG!: Graphics;
    private scoreLabel!: Label;
    private scoreShadow!: Label;
    private fx!: Node;
    private overlay: Node | null = null;

    // state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private plats: Plat[] = [];
    private made = 0;               // platforms generated this round
    private lastSpike = false;
    private lastPlat: Plat | null = null;   // the lowest platform generated so far (the "one above" the next)
    private tier = 0;
    private heartIn = 25;
    private longIn = 16;          // short / medium platforms left before the next long one (from T.longFrom)
    private score = 0;
    private lives = T.lives;
    private livesLost = 0;
    private coins = 0; private pearls = 0; private heartsTaken = 0; private passed = 0;
    private playedMs = 0;
    private time = 0;
    private tx = 0; private ty = 0; private vy = 0;
    private on: Plat | null = null;
    private face: 1 | -1 = 1;
    private moveT = 0;              // > 0 while the finger moved recently (run animation)
    private inv = 0;                // invincibility timer
    private dyingT = 0;
    private tiKey = '';
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.P = this.W / WL;
        this.U = this.W / 390;
        this.HL = this.H / this.P;
        this.top = this.HL - ctx.safeInsets.top / this.P;
        this.stakeY = this.top - PIX.top_stakes.h;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music;
        const mn = new Node('musicAudio');
        mn.parent = ctx.root;
        this.music = mn.addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game04TowerDropTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadBackgrounds(), this.loadFonts()]).then(() => {
            if (this.phase === 'loading') this.toStart();
        });
        this.loadMusic();
    }
    pause(): void { this.paused = true; this.updateMusic(); }
    resume(): void { this.paused = false; this.updateMusic(); }
    restart(): void {
        this.paused = false;
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
    }
    destroy(): void { this.ticker.owner = null; this.music.stop(); }

    /** Background music, loaded on the side so it never delays the start screen. */
    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    /** Plays on the start / how-to screens and while playing (also while dying); stops on the result screen. */
    private updateMusic(): void {
        const wanted = this.musicOn && this.phase !== 'loading' && this.phase !== 'result';
        const want = wanted && !this.paused && !!this.music.clip;
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.music.play();
        else if (wanted) this.music.pause();
        else this.music.stop();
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

    /** Backgrounds are PNG (130x240, seamless vertically); built into SpriteFrames at runtime with NEAREST filter. */
    private loadBackgrounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(BGS.map((name, i) => new Promise<void>((res) => {
            b.load(`textures/${name}`, ImageAsset, (err: Error | null, img: ImageAsset) => {
                if (!err && img) {
                    const tex = new Texture2D();
                    tex.image = img;
                    tex.setFilters(Texture2D.Filter.NEAREST, Texture2D.Filter.NEAREST);
                    const sf = new SpriteFrame();
                    sf.texture = tex;
                    this.bgFrames[i] = sf;
                }
                res();
            });
        }))).then(() => undefined);
    }

    private buildScene(): void {
        const { W, H, P } = this;
        const root = this.ctx.root;
        const base = makeNode('base', root, W, H).addComponent(Graphics);
        base.fillColor = col('#7A3F28'); base.rect(-W / 2, -H / 2, W, H); base.fill();
        this.bgLayer = makeNode('bg', root, W, H);
        this.platLayer = makeNode('plats', root, W, H);
        this.actors = makeNode('actors', root, W, H).addComponent(Graphics);
        this.tiNode = makeNode('ti', root, 16 * P, 16 * P);
        this.tiG = this.tiNode.addComponent(Graphics);
        this.tiNode.setScale(TI_SCALE, TI_SCALE, 1);
        // blinking uses opacity, not node.active: a Graphics switched off and on can come back empty and drawTi only
        // redraws when the sprite changes, so Tí stayed invisible until he moved (bug 2026-11-24)
        this.tiOpacity = this.tiNode.addComponent(UIOpacity);
        // stakes along the top (drawn once)
        const st = makeNode('stakes', root, W, H).addComponent(Graphics);
        for (let x = 0; x < WL; x += 16) drawPix(st, PIX.top_stakes, -W / 2 + x * P, -H / 2 + this.stakeY * P, P);
        st.fillColor = INK; st.rect(-W / 2, -H / 2 + this.top * P, W, H); st.fill();   // notch area above
        this.fx = makeNode('fx', root, W, H);
        // HUD
        this.hud = makeNode('hud', root, W, H);
        this.scoreLabel = makeText(this.hud, '0', Math.round(30 * this.U), C.cream, 0, 'num');
        this.scoreLabel.node.setPosition(0, this.sy(this.stakeY - 18));
        const sh = makeText(this.hud, '0', Math.round(30 * this.U), INK, 0, 'num');
        sh.node.setPosition(3 * this.U, this.sy(this.stakeY - 18) - 3 * this.U);
        sh.node.setSiblingIndex(0);
        this.scoreShadow = sh;
        this.heartsG = makeNode('hearts', this.hud, W, H).addComponent(Graphics);
        // finger drag over the whole screen (Core's pause button sits above the game and keeps its own taps)
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => { if (this.waitN && !this.paused) this.endWait(); });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.onDrag(e.getUIDelta().x));
    }

    private sx(x: number): number { return -this.W / 2 + x * this.P; }
    private sy(y: number): number { return -this.H / 2 + y * this.P; }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    // ---------------------------------------------------------------- round setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.fx.destroyAllChildren();
        this.plats.forEach((p) => p.node.destroy());
        this.plats = [];
        this.made = 0; this.lastSpike = false; this.lastPlat = null; this.heartIn = rndi(T.heartEvery[0], T.heartEvery[1]); this.longIn = rndi(T.longEvery[0], T.longEvery[1]);
        this.score = this.cfg.start; this.lives = T.lives; this.livesLost = 0;
        this.coins = 0; this.pearls = 0; this.heartsTaken = 0; this.passed = 0;
        this.playedMs = 0; this.inv = 0; this.vy = 0; this.moveT = 0; this.face = 1;
        // start platform: 5 tiles, centred, a bit below the middle
        const sy = Math.round(this.stakeY * 0.55);
        const start = this.addPlat(Math.round((WL - T.wStart) / 2), sy, T.wStart, 'stone');
        this.made = 1; this.lastPlat = start;
        this.tier = tierIndex(this.score);
        let y = sy;
        while (y > -T.gapMax) { y -= rndi(T.gapMin, T.gapMax); this.spawn(y); }
        this.on = start; this.tx = start.x + T.wStart / 2 - 8; this.ty = start.y;
        this.setBg(this.bgFor(this.score), true);
        this.updateHud();
        this.drawAll();
    }

    private addPlat(x: number, y: number, w: number, kind: Kind): Plat {
        const P = this.P;
        const node = makeNode('plat', this.platLayer, w * P, 8 * P);
        const g = node.addComponent(Graphics);
        const spr = kind === 'spike' ? PIX.slab_spike : kind === 'grass' ? PIX.slab_grass : PIX.slab_stone;
        for (let x0 = 0; x0 < w; x0 += 16) drawPix(g, spr, x0 * P, 0, P, false, w - x0);
        // closing outline on the right end (tiles are drawn to connect; a half tile is cut)
        const baseH = kind === 'spike' ? 4 : spr.h;
        g.fillColor = INK; g.rect((w - 1) * P, 0, P, baseH * P); g.fill();
        const p: Plat = { x, y, prevY: y, w, kind, counted: false, node, walker: null, trap: null, trapKind: 'flytrap', items: [] };
        this.placePlat(p);
        this.plats.push(p);
        return p;
    }
    /** Platform y = the surface Tí stands on. Spike slab: base 4 px high, spikes stick up above the surface. */
    private placePlat(p: Plat): void {
        const bottom = p.y - (p.kind === 'spike' ? 4 : 6);
        p.node.setPosition(this.sx(p.x), this.sy(bottom));
    }

    /** Generates the next platform (below the screen) following the GAME-DESIGN rules. */
    private spawn(y: number): void {
        const k = this.made++;
        const safe = k < T.safeFirst;
        const tv = tierValues(this.score);
        const walkerP = Number.isNaN(this.cfg.walkerP) ? tv.walker : this.cfg.walkerP;
        const trapP = Number.isNaN(this.cfg.trapP) ? tv.trap : this.cfg.trapP;
        const spike = !safe && !this.lastSpike && this.score >= T.spikeFrom && Math.random() < T.spikeP;
        this.lastSpike = spike;
        const walker = !spike && !safe && Math.random() < walkerP;
        const half = (r: [number, number]) => 8 * rndi(r[0] / 8, r[1] / 8);
        let w = spike ? 16 * rndi(T.wSpike[0], T.wSpike[1]) : half(walker ? T.wWalker : T.wNormal);
        if (this.score >= T.longFrom) {
            if (!spike && this.longIn <= 0) {
                w = half([T.longMin, T.wNormal[1]]);                    // the long one
                this.longIn = rndi(T.longEvery[0], T.longEvery[1]);
            } else {
                if (w >= T.longMin) w = spike ? 16 * rndi(T.wSpike[0], 2) : half([walker ? T.wWalker[0] : T.wNormal[0], T.longMin - 8]);
                this.longIn--;
            }
        }
        const x = this.pickX(w);
        const kind: Kind = spike ? 'spike' : Math.random() < 0.5 ? 'stone' : 'grass';
        const p = this.addPlat(x, y, w, kind);
        this.lastPlat = p;
        const more = this.score >= T.moveMoreFrom;
        if (!safe && this.score >= T.moveFrom && Math.random() < (more ? T.moveMoreP : T.moveP)) {
            // centre of the swing kept so the platform never leaves the field
            const ar = more ? T.moveMoreAmp : T.moveAmp;
            const amp = Math.min(rnd(ar[0], ar[1]), (WL - w) / 2);
            if (amp >= 4) {
                const baseX = Math.max(amp, Math.min(WL - w - amp, x));
                p.move = { baseX, amp, speed: Math.PI * 2 / rnd(T.movePeriod[0], T.movePeriod[1]), phase: Math.random() * Math.PI * 2 };
                p.x = baseX + Math.sin(p.move.phase) * amp;
            }
        }
        if (spike) return;
        if (walker) {
            const kindW = Math.random() < 0.5 ? 'beetle' : 'caterpillar';
            p.walker = { kind: kindW, off: rnd(0, w - PIX[kindW].w), dir: Math.random() < 0.5 ? 1 : -1 };
        } else if (!safe && Math.random() < trapP) {
            // cactus shares the plant quota with the flytrap: half of the plants from 15 points (proposal 2026-11-23)
            p.trapKind = this.score >= T.cactusFrom && Math.random() < T.cactusShare ? 'cactus' : 'flytrap';
            p.trap = rndi(0, w - PIX[p.trapKind].w);
        }
        // items
        this.heartIn--;
        let item: ItemKind | null = null;
        if (this.heartIn <= 0) {
            if (this.lives >= T.lives) this.heartIn = rndi(T.heartEvery[0], T.heartEvery[1]);   // only while missing a life
            else if (!p.walker) { item = 'heart'; this.heartIn = rndi(T.heartEvery[0], T.heartEvery[1]); }
            // walker on this platform: try the next one
        }
        if (!item) {
            const r = Math.random();
            if (r < T.pearlP) item = 'pearl'; else if (r < T.pearlP + T.coinP) item = 'coin';
        }
        if (item) {
            const iw = PIX[item === 'heart' ? 'heart_item' : item].w;
            let off = rnd(0, w - iw);
            if (p.trap !== null && Math.abs(off - p.trap) < 14) off = p.trap + 14 + iw <= w ? p.trap + 14 : Math.max(0, p.trap - 14);
            p.items.push({ kind: item, off });
        }
    }

    /** "Always a way down" (user 2026-11-22): the new platform must stick out >= T.overhang past the platform right
     *  above it on at least one side where there is room (not against the wall), so walking off that edge lands on it. */
    private pickX(w: number): number {
        const a = this.lastPlat;
        const maxX = WL - w;
        if (!a) return rndi(0, maxX);
        const ok = (x: number) => x <= a.x - T.overhang || x + w >= a.x + a.w + T.overhang;
        for (let i = 0; i < 40; i++) {
            const x = rndi(0, maxX);
            if (ok(x)) return x;
        }
        // fallback (rare): a random x on a side that has room (the platform above is at most 64 px of 130, so one side does)
        if (a.x >= T.overhang) return Math.min(maxX, rndi(0, a.x - T.overhang));
        return rndi(Math.max(0, a.x + a.w + T.overhang - w), maxX);
    }

    private bgFor(score: number): number { return score >= T.bg3At ? 2 : score >= T.bg2At ? 1 : 0; }

    /** Two stacked tiles of the background, scrolled slowly; cross-fade when the background changes. */
    private setBg(i: number, instant = false): void {
        if (i === this.bgIdx) return;
        this.bgIdx = i;
        const sf = this.bgFrames[i];
        if (!sf) return;
        const { P, W } = this;
        const holder = makeNode('bgset', this.bgLayer, W, this.H);
        for (let k = 0; k < 3; k++) {
            const n = makeNode('tile', holder, WL * P, 240 * P);
            const s = n.addComponent(Sprite);
            s.sizeMode = Sprite.SizeMode.CUSTOM;
            s.spriteFrame = sf;
            n.getComponent(UITransform)!.setContentSize(WL * P, 240 * P);
        }
        const old = this.bgNodes.slice();
        this.bgNodes = [holder];
        if (instant || !old.length) { old.forEach((o) => o.destroy()); }
        else {
            const op = holder.addComponent(UIOpacity); op.opacity = 0;
            tween(op).to(0.6, { opacity: 255 }).call(() => {
                // drop the old set from the list BEFORE destroying it: layoutBg() runs every frame and must never touch
                // a destroyed node (that threw every frame from the 1st background change at 56 points and froze the round)
                this.bgNodes = this.bgNodes.filter((o) => old.indexOf(o) < 0);
                old.forEach((o) => { if (o.isValid) o.destroy(); });
            }).start();
            this.bgNodes.push(...old);
        }
        this.layoutBg();
    }
    private layoutBg(): void {
        const tileH = 240 * this.P;
        const off = ((this.bgScroll * this.P) % tileH + tileH) % tileH;
        for (const holder of this.bgNodes) {
            if (!holder.isValid) continue;
            holder.children.forEach((n, k) => n.setPosition(0, -this.H / 2 + tileH / 2 + off + (k - 1) * tileH));
        }
    }

    // ---------------------------------------------------------------- screens

    private toStart(): void {
        this.newRound();
        this.phase = 'start'; this.updateMusic();
        this.showStart();
    }

    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        const ov = makeNode('start', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(35, 31, 46, 90); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const titleY = this.sy(this.stakeY) - 120 * U;
        shadowText(ov, this.ctx.t('title'), Math.round(52 * U), C.cream, 4 * U).setPosition(0, titleY);
        // subtitle on its own dark pill: the background scrolls behind it (clocks, gears), plain text got lost there
        const subY = titleY - 56 * U;
        this.panel(g, 0, subY, 136 * U, 26 * U, 13 * U, INK, 0, 0);
        makeText(ov, this.ctx.t('subtitle'), Math.round(15 * U), C.cream, 0, 'bold').node.setPosition(0, subY);
        // best score pill
        const best = this.ctx.t('best', { score: this.ctx.info.bestScore });
        const pw = 170 * U, ph = 38 * U, py = -H / 2 + this.ctx.safeInsets.bottom + 210 * U;
        this.panel(g, 0, py, pw, ph, ph / 2, C.cream, 3 * U, 0);
        makeText(ov, best, Math.round(16 * U), INK).node.setPosition(0, py);
        const bw = 310 * U;
        const by = -H / 2 + this.ctx.safeInsets.bottom + 130 * U;
        this.button(ov, this.ctx.t('play'), bw, 62 * U, C.orange, () => this.onPlay(), 22, 'play').setPosition(0, by);
        this.button(ov, this.ctx.t('howTo'), bw, 46 * U, C.cream, () => this.showTutorial(), 16, 'help').setPosition(0, by - 66 * U);
        this.overlay = ov;
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) this.showTutorial();
        else this.beginPlaying();
    }

    /** One tutorial screen (design artboard "2 · Hướng dẫn"): drag, what costs a life, what to collect. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(35, 31, 46, 160); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const inset = this.ctx.safeInsets;
        const pw = W - 32 * U;
        const pTop = H / 2 - inset.top - 58 * U, pBot = -H / 2 + inset.bottom + 18 * U;
        const ph = pTop - pBot;
        this.panel(g, 0, (pTop + pBot) / 2, pw, ph, 16 * U, C.cream, 3 * U, 5 * U);
        const sc = Math.min(1, ph / (700 * U));           // squeeze on short screens
        const left = -pw / 2 + 16 * U, iw = pw - 32 * U;
        let y = pTop - 34 * U * sc;
        makeText(ov, this.ctx.t('tutTitle'), Math.round(28 * U), INK).node.setPosition(0, y);
        y -= 40 * U * sc;
        const head = (s: string) => {
            const l = makeText(ov, s, Math.round(16 * U), INK, iw);
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(0, y);
        };
        head(this.ctx.t('tut1'));
        y -= 78 * U * sc;
        // demo: Tí on a stone slab, arrows both ways
        const s3 = 3 * U;
        for (let i = 0; i < 4; i++) drawPix(g, PIX.slab_stone, -32 * s3 + i * 16 * s3, y - 12 * U, s3);
        drawPix(g, PIX.wiz_idle, -14 * s3, y - 12 * U + 6 * s3, s3);
        g.strokeColor = INK; g.lineWidth = 3 * U;
        const ay = y + 10 * U;
        g.moveTo(-110 * U, ay); g.lineTo(-62 * U, ay); g.moveTo(62 * U, ay); g.lineTo(110 * U, ay); g.stroke();
        g.fillColor = INK;
        g.moveTo(-122 * U, ay); g.lineTo(-106 * U, ay + 9 * U); g.lineTo(-106 * U, ay - 9 * U); g.close(); g.fill();
        g.moveTo(122 * U, ay); g.lineTo(106 * U, ay + 9 * U); g.lineTo(106 * U, ay - 9 * U); g.close(); g.fill();
        y -= 40 * U * sc;
        const b1 = makeText(ov, this.ctx.t('tut1b'), Math.round(13 * U), C.muted, iw, 'body');
        b1.horizontalAlign = HorizontalTextAlignment.LEFT;
        b1.node.setPosition(0, y);
        y -= 46 * U * sc;
        head(this.ctx.t('tut2'));
        y -= 22 * U * sc;
        const cellH = 82 * U * sc;
        const grid = (items: [PixelSprite | null, number, string][], rows: number, cols = 3) => {
            const cellW = (iw - (cols - 1) * 8 * U) / cols;
            items.forEach(([spr, s, label], i) => {
                const c = i % cols, r = Math.floor(i / cols);
                const cx = left + cellW / 2 + c * (cellW + 8 * U);
                const cy = y - cellH / 2 - r * (cellH + 8 * U);
                this.panel(g, cx, cy, cellW, cellH, 8 * U, C.tile, 2 * U, 0);
                const ps = s * U;
                if (spr) drawPix(g, spr, cx - spr.w * ps / 2, cy + 2 * U, ps);
                else {   // falling arrow
                    g.strokeColor = INK; g.lineWidth = 3 * U;
                    g.moveTo(cx, cy + 30 * U); g.lineTo(cx, cy + 6 * U); g.stroke();
                    g.moveTo(cx - 8 * U, cy + 14 * U); g.lineTo(cx, cy + 5 * U); g.lineTo(cx + 8 * U, cy + 14 * U); g.stroke();
                }
                // size 11 + 1 U side room: the longest label ("Rơi trúng cây bẫy ruồi") stays on 2 lines (2026-12-26)
                makeText(ov, label, Math.round(11 * U), INK, cellW - 2 * U, 'bold').node.setPosition(cx, cy - cellH / 2 + 16 * U);
            });
            y -= rows * (cellH + 8 * U);
        };
        grid([
            [PIX.top_stakes, 2.4, this.ctx.t('lStakes')], [PIX.slab_spike, 2.4, this.ctx.t('lSpike')], [null, 0, this.ctx.t('lFall')],
            [PIX.beetle, 2.4, this.ctx.t('lBeetle')], [PIX.caterpillar, 2.4, this.ctx.t('lWorm')], [PIX.flytrap, 1.7, this.ctx.t('lTrap')],
            [PIX.cactus, 1.7, this.ctx.t('lCactus')],
        ], 2, 4);
        y -= 8 * U * sc;
        head(this.ctx.t('tut3'));
        y -= 22 * U * sc;
        grid([
            [PIX.coin, 2.6, this.ctx.t('lCoin')], [PIX.pearl, 3.2, this.ctx.t('lPearl')], [PIX.heart_item, 2.8, this.ctx.t('lHeart')],
        ], 1);
        makeText(ov, this.ctx.t('tutFoot'), Math.round(14 * U), INK, iw).node.setPosition(0, pBot + 84 * U);
        this.button(ov, this.ctx.t('tapToStart'), iw, 46 * U, C.orange, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.beginPlaying();
        }, 16, 'play').setPosition(0, pBot + 36 * U);
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, -this.H * 0.2);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(35, 31, 46, 225); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = C.gold; g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(26 * U), C.white, 0, 'heavy');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), C.gold, 0, 'bold').node.setPosition(0, -24 * U);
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
        this.phase = 'playing'; this.updateMusic();
        this.showWait();
    }

    // ---------------------------------------------------------------- input

    private onDrag(dxScreen: number): void {
        if (this.paused || (this.phase !== 'playing')) return;
        const dx = dxScreen / this.P;
        if (Math.abs(dx) < 0.01) return;
        this.tx = Math.max(0, Math.min(WL - 16, this.tx + dx));
        this.face = dx > 0 ? 1 : -1;
        this.moveT = 0.12;
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        this.time += dt;
        if (this.phase === 'dying') {
            this.dyingT -= dt;
            this.drawTi();
            if (this.dyingT <= 0) this.endRound();
            return;
        }
        if (this.phase !== 'playing') { this.drawTi(); return; }
        if (this.waitN) { this.pulseWait(dt); this.drawTi(); return; }
        this.playedMs += dt * 1000;
        const secs = Number.isNaN(this.cfg.speed) ? tierValues(this.score).speed : this.cfg.speed;
        const speed = this.stakeY / secs;
        // background parallax
        this.bgScroll += speed * T.bgParallax * dt;
        this.layoutBg();
        // platforms
        let lowest = Infinity;
        for (const p of this.plats) {
            p.prevY = p.y; p.y += speed * dt;
            if (p.move) {
                const m = p.move;
                m.phase += m.speed * dt;
                const nx = m.baseX + Math.sin(m.phase) * m.amp;
                if (this.on === p) this.tx = Math.max(0, Math.min(WL - 16, this.tx + nx - p.x));   // Tí rides along
                p.x = nx;
            }
            if (!p.counted && p.y >= this.stakeY) { p.counted = true; this.passed++; this.addScore(1); }
            if (p.walker) {
                const w = p.walker, maxOff = p.w - PIX[w.kind].w;
                w.off += w.dir * T.walkerSpeed * dt;
                if (w.off <= 0) { w.off = 0; w.dir = 1; } else if (w.off >= maxOff) { w.off = maxOff; w.dir = -1; }
            }
            lowest = Math.min(lowest, p.y);
        }
        // remove platforms above the screen, spawn new ones below
        this.plats = this.plats.filter((p) => {
            if (p.y - 8 > this.top + 4) { p.node.destroy(); if (this.on === p) this.on = null; return false; }
            return true;
        });
        while (lowest > -T.gapMin) { lowest -= rndi(T.gapMin, T.gapMax); this.spawn(lowest); }
        this.plats.forEach((p) => this.placePlat(p));
        // Tí
        this.inv = Math.max(0, this.inv - dt);
        this.moveT = Math.max(0, this.moveT - dt);
        this.stepTi(dt);
        if (this.phase === 'playing') this.checkHits();
        this.drawAll();
    }

    private tiOverlapsX(x0: number, x1: number): boolean {
        const c = this.tx + 8, half = 5 * TI_SCALE;
        return c - half < x1 && c + half > x0;
    }

    private stepTi(dt: number): void {
        if (this.on) {
            const p = this.on;
            if (!this.tiOverlapsX(p.x, p.x + p.w)) { this.on = null; this.vy = 0; }
            else { this.ty = p.y; }
        }
        if (!this.on) {
            const prev = this.ty;
            this.vy = Math.max(this.vy - T.gravity * dt, -T.maxFall);
            const next = prev + this.vy * dt;
            let landed: Plat | null = null;
            for (const p of this.plats) {
                if (!this.tiOverlapsX(p.x, p.x + p.w)) continue;
                if (prev >= p.prevY - 0.01 && next <= p.y) { if (!landed || p.y > landed.y) landed = p; }
            }
            if (landed) {
                this.ty = landed.y; this.vy = 0; this.on = landed;
                this.onLand(landed);
            } else this.ty = next;
        }
        if (this.phase !== 'playing') return;
        if (this.ty + 18 * TI_SCALE >= this.stakeY) this.hurt('top');      // hat counts up to its brim + a bit
        else if (this.ty < -18) this.hurt('fall');
    }

    private onLand(p: Plat): void {
        if (p.kind === 'spike') { this.hurt('spike'); return; }
        if (p.trap !== null) {
            const x0 = p.x + p.trap + 1, x1 = x0 + PIX[p.trapKind].w - 2;
            if (this.tiOverlapsX(x0, x1)) { this.hurt('trap'); return; }
        }
        this.play('land');
    }

    private checkHits(): void {
        for (const p of this.plats) {
            if (p.walker && this.inv <= 0) {
                const s = PIX[p.walker.kind];
                const x0 = p.x + p.walker.off + 1;
                if (this.tiOverlapsX(x0, x0 + s.w - 2) && this.ty < p.y + s.h - 2 && this.ty + 14 * TI_SCALE > p.y) { this.hurt('enemy'); return; }
            }
            for (let i = p.items.length - 1; i >= 0; i--) {
                const it = p.items[i];
                const s = PIX[it.kind === 'heart' ? 'heart_item' : it.kind];
                const x0 = p.x + it.off;
                if (this.tiOverlapsX(x0, x0 + s.w) && this.ty < p.y + s.h && this.ty + 14 * TI_SCALE > p.y) {
                    p.items.splice(i, 1);
                    this.collect(it.kind, x0 + s.w / 2, p.y + s.h);
                }
            }
        }
    }

    private collect(kind: ItemKind, x: number, y: number): void {
        if (kind === 'coin') { this.coins++; this.addScore(1); this.popup('+1', x, y, C.gold); this.play('coin'); }
        else if (kind === 'pearl') { this.pearls++; this.addScore(2); this.popup('+2', x, y, C.white); this.play('pearl'); }
        else {
            this.heartsTaken++;
            if (this.lives < T.lives) this.lives++;
            this.updateHud();
            this.popup(this.ctx.t('life'), x, y, C.red); this.play('heart');
        }
    }

    private addScore(n: number): void {
        const before = this.bgFor(this.score);
        this.score += n;
        this.updateHud();
        const s = this.scoreLabel.node;
        s.setScale(1.2, 1.2, 1);
        tween(s).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
        const after = this.bgFor(this.score);
        if (after !== before) this.setBg(after);
        const t = tierIndex(this.score);
        if (t > this.tier && Number.isNaN(this.cfg.speed)) {
            this.tier = t;
            this.popup(this.ctx.t('faster'), WL / 2, this.stakeY - 40, C.cream);
        }
    }

    private hurt(why: Hurt): void {
        if (this.inv > 0) {
            if (why === 'fall') this.respawn();          // fell while blinking: back on the lowest platform, no life lost
            return;
        }
        if (this.ctx.info.devMode) {          // developer mode: no life lost, just respawn
            this.play('hurt');
            this.respawn();
            return;
        }
        this.lives--; this.livesLost++;
        this.updateHud();
        this.shake();
        this.popup('−1', this.tx + 8, Math.min(this.ty + 18, this.stakeY - 6), C.red);
        if (this.lives <= 0) {
            this.phase = 'dying'; this.dyingT = T.dyingTime;
            this.play('gameover');
            return;
        }
        this.play('hurt');
        this.respawn();
    }

    /** Lost a life: Tí reappears on the LOWEST visible platform (user 2026-11-22) and blinks for 2 s. */
    private respawn(): void {
        let best: Plat | null = null;
        for (const p of this.plats) {
            if (p.kind === 'spike' || p.y < 10 || p.y > this.stakeY - 30) continue;
            if (!best || p.y < best.y) best = p;
        }
        if (!best) best = this.addPlat(Math.round((WL - T.wStart) / 2), 24, T.wStart, 'stone');
        best.walker = null; best.trap = null;                // make it safe
        this.on = best; this.vy = 0;
        this.tx = Math.max(0, Math.min(WL - 16, best.x + best.w / 2 - 8));
        this.ty = best.y;
        this.inv = T.blink;
    }

    private endRound(): void {
        this.phase = 'result'; this.updateMusic();
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.passed,
            extra: { platforms: this.passed, coins: this.coins, pearls: this.pearls, hearts: this.heartsTaken, livesLost: this.livesLost },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- result

    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(21, 34, 46, 170); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const rows: [string, string][] = [[this.ctx.t('bestLine'), String(o.best)]];
        const lines: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        } else lines.push(this.ctx.t('trialNote'));
        const pw = W - 48 * U;
        const ph = (300 + rows.length * 50 + lines.length * 50) * U;
        const cy = 40 * U;
        this.panel(g, 0, cy, pw, ph, 16 * U, C.cream, 3 * U, 5 * U);
        let y = cy + ph / 2 - 34 * U;
        makeText(ov, this.ctx.t('outOfLives'), Math.round(18 * U), C.muted).node.setPosition(0, y);
        y -= 56 * U;
        makeText(ov, String(o.score), Math.round(54 * U), INK, 0, 'num').node.setPosition(0, y);
        y -= 52 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 30 * U;
            this.panel(g, 0, y, bw, bh, bh / 2, C.orange, 2 * U, 0);
            makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK).node.setPosition(0, y);
        }
        y -= 44 * U;
        const rw = pw - 36 * U;
        for (const [k, v] of rows) {
            this.panel(g, 0, y, rw, 40 * U, 10 * U, C.tile, 2 * U, 0);
            const a = makeText(ov, k, Math.round(15 * U), INK, rw - 28 * U, 'bold'); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, y);
            const b = makeText(ov, v, Math.round(15 * U), INK, rw - 28 * U); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, y);
            y -= 50 * U;
        }
        for (const line of lines) {
            this.panel(g, 0, y, rw, 40 * U, 10 * U, C.tile, 2 * U, 0);
            makeText(ov, line, Math.round(15 * U), INK, rw - 28 * U, 'bold').node.setPosition(0, y);
            y -= 50 * U;
        }
        const bw = pw - 36 * U;
        y -= 14 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 58 * U, C.orange, () => this.ctx.requestTrialAgain(), 18, 'ad')
            : this.button(ov, this.ctx.t('again'), bw, 58 * U, C.orange, () => this.ctx.requestRestart(), 20, 'retry');
        first.setPosition(0, y);
        this.button(ov, this.ctx.t('toMap'), bw, 46 * U, C.cream, () => this.ctx.requestExit(), 16, 'map').setPosition(0, y - 62 * U);
        ov.setScale(0.92, 0.92, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- drawing helpers

    /** Flat panel with a dark border and a thicker bottom edge (game's pixel UI). */
    private panel(g: Graphics, cx: number, cy: number, w: number, h: number, r: number, fill: Color, border: number, bottom: number): void {
        g.fillColor = INK;
        g.roundRect(cx - w / 2 - border, cy - h / 2 - border - bottom, w + border * 2, h + border * 2 + bottom, r + border);
        g.fill();
        g.fillColor = fill;
        g.roundRect(cx - w / 2, cy - h / 2, w, h, r);
        g.fill();
    }

    private button(parent: Node, s: string, w: number, h: number, fill: Color, onTap: () => void, size: number, icon?: BtnIcon): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, w, h, 12 * U, fill, 3 * U, 4 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, icon ? 0 : w - 20 * U);
        if (icon) addBtnIcon(lbl, icon, Math.round(size * 1.05 * U), INK);
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }

    private popup(s: string, x: number, y: number, c: Color): void {
        const U = this.U;
        const n = makeNode('pop', this.fx);
        makeText(n, s, Math.round(14 * U), INK, 0, 'num').node.setPosition(2 * U, -2 * U);
        makeText(n, s, Math.round(14 * U), c, 0, 'num');
        n.setPosition(this.sx(x), this.sy(y));
        const op = n.addComponent(UIOpacity);
        tween(n).by(0.6, { position: new Vec3(0, 30 * U, 0) }).start();
        tween(op).delay(0.3).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
    }

    private shake(): void {
        const root = this.ctx.root;
        const p = root.position.clone();
        const d = 6 * this.U;
        tween(root).to(0.04, { position: new Vec3(p.x + d, p.y) }).to(0.04, { position: new Vec3(p.x - d, p.y) })
            .to(0.04, { position: new Vec3(p.x + d / 2, p.y) }).to(0.04, { position: p }).start();
    }

    private updateHud(): void {
        const s = String(this.score);
        this.scoreLabel.string = s; this.scoreShadow.string = s;
        const g = this.heartsG, P = this.P;
        g.clear();
        const hp = 1.3 * P;
        const y = this.sy(this.top) - (PIX.heart.h + 2) * hp;
        for (let i = 0; i < T.lives; i++) {
            const x = this.W / 2 - this.ctx.safeInsets.right - (T.lives - i) * (PIX.heart.w + 2) * hp - 4 * this.U;
            drawPix(g, i < this.lives ? PIX.heart : PIX.heart_empty, x, y, hp);
        }
    }

    private drawAll(): void {
        const g = this.actors, P = this.P;
        g.clear();
        for (const p of this.plats) {
            if (p.y < -30 || p.y > this.top + 20) continue;
            if (p.trap !== null) drawPix(g, PIX[p.trapKind], this.sx(p.x + p.trap), this.sy(p.y - (p.trapKind === 'flytrap' ? 2 : 0)), P);
            if (p.walker) drawPix(g, PIX[p.walker.kind], this.sx(p.x + p.walker.off), this.sy(p.y), P, p.walker.dir < 0);
            for (const it of p.items) {
                const s = PIX[it.kind === 'heart' ? 'heart_item' : it.kind];
                const bob = Math.round(Math.sin(this.time * 4 + it.off) * 1);
                drawPix(g, s, this.sx(p.x + it.off), this.sy(p.y + 1 + bob), P);
            }
        }
        this.drawTi();
    }

    private drawTi(): void {
        const P = this.P;
        // Tí Phù Thủy (approved 2026-11-23): 24x22 sprite, long scarf trailing behind. The body centre is at sprite
        // column 14 (column 10 when flipped), aligned with the 16 px logic box (tx .. tx+16).
        let spr = 'wiz_idle';
        if (this.phase === 'dying') spr = 'wiz_idle';
        else if (!this.on) spr = 'wiz_fall';
        else if (this.moveT > 0) spr = Math.floor(this.time * 10) % 2 ? 'wiz_run1' : 'wiz_run2';
        const key = spr + this.face;
        if (key !== this.tiKey) {
            this.tiKey = key;
            this.tiG.clear();
            drawPix(this.tiG, PIX[spr], (this.face < 0 ? -10 : -14) * P, 0, P, this.face < 0);
        }
        this.tiNode.setPosition(this.sx(this.tx + 8), this.sy(this.ty));
        const blinking = this.inv > 0 && Math.floor(this.time * 10) % 2 === 0;
        const dyingBlink = this.phase === 'dying' && Math.floor(this.time * 14) % 2 === 0;
        this.tiOpacity.opacity = blinking || dyingBlink ? 0 : 255;
    }
}

registerGame(NS, (ctx) => new TowerDrop(ctx));
