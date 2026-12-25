import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, Sprite, SpriteFrame, ImageAsset,
    AudioClip, AudioSource, UIOpacity, tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment, TTFFont,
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
 * game-01 – Bird Jump (see GAME-DESIGN.md next to this folder).
 * Step 1 (playable core): bird bounces between walls, +1 per wall touch, spikes on the wall it flies to,
 * top/bottom teeth, color theme every 2 points, death + simple result screen.
 * Step 2: worms crawling on the walls, falling objects, cycles from 49 points (see EVENTS below).
 * 2026-12-05 (design art-src/game-01/weather_preview.png, approved): weather per round (snow / rain / sun, a moon on the
 * Night palette; visual only) and 4 birds: Classic + Pilot open, King + Queen locked – the ready screen shows a bird row,
 * a locked bird opens with 1 rewarded ad (GameContext.requestRewardedAd), kept forever in the game's storage.
 * Not yet: tutorial.
 *
 * All sizes are in "game units" (U): the play area is designed 360 U wide, U = ctx.width / 360.
 */
const NS = 'game-01';

// ---------------------------------------------------------------- tunables (tweak while play-testing)
const T = {
    frame: 22,            // outer wall thickness
    teeth: 7,             // top/bottom saw teeth count
    teethDepth: 30 * 0.9,  // -10% (user, 2026-11-21)
    spikeDepth: 30 * 0.9, // side spike length (-10%, user 2026-11-21)
    spikeHalf: 22 * 0.9,  // half of side spike base (-10%)
    slot: 48,             // vertical slot per side spike
    spikeDelayMin: 0.7,   // s after bouncing before spikes grow on the opposite wall:
    spikeDelayMax: 1.1,   //   random between min and max each bounce (user 2026-11-28; was 0.5–1.0 s)
    spikeAnim: 0.15,      // s to grow / retract a spike
    birdBox: 77 * 0.9 * 0.95,   // drawn size of the bird sprite (-10% 2026-11-21, then -5% 2026-11-22)
    birdBody: 22 * 0.9 * 0.95,  // half width used for touching the wall
    birdHit: 16 * 0.9 * 0.95,   // collision radius vs obstacles (smaller than drawn = fair)
    speedX: 140,          // constant horizontal speed (user: never increases)
    jumpVy: 330,          // upward speed after a tap
    gravity: 1100 * 1.1,  // +10 % fall speed (user 2026-12-04)
    maxFall: 600 * 1.1,
    themeEvery: 2,        // change colors every N points (user)
    themeLerp: 6,         // color transition speed
    // worms (user: smaller in game, about the bird's height)
    wormW: 38 * 0.8, wormH: 77 * 0.8,     // -20% (user, 2026-11-21)
    wormSpeed: 70,        // crawl speed along the wall
    wormFps: 7,           // crawl animation frames per second
    wormGap: 2.0,         // s between two worm runs on the same wall (worm series)
    wormHitW: 22 * 0.8, wormHitH: 62 * 0.8,
    // falling objects
    dropSize: 44,
    dropHit: 15,          // collision radius
    dropSpeed: 160,       // "moderate" fall speed
    dropGap: 2.0,         // s after the 1st object lands before the 2nd (user: 2 s)
    // tap effect: white dots behind the tail (user, 2026-11-22)
    puffCount: 3, puffSize: 4.5, puffTime: 0.4,
    tierUpShow: 0.5,      // s: "Lên trình" drifts up and fades (same as game 3)
};

/**
 * Difficulty by score (user, 2026-11-22):
 *   0–4    2 spikes
 *   5–10   2 spikes; at 5: worms start (2 runs per wall, always completed even past 10)
 *   11–20  3 spikes
 *   21–27  3 spikes; at 21: worms start again (2 runs per wall, always completed)
 *   28–40  4 spikes
 *   41–48  4 spikes + falling objects (2 drops)
 *   49+    4 or 5 spikes (random each time), every 7 points (49, 56, 63...): 1 worm run (random wall) + 1 drop
 */
const EVENTS = {
    wormSeriesAt: [5, 21],        // worm series start here: 2 runs per wall, always completed (no stop by score)
    wormRunsPerWall: 2,
    dropSeries: [{ at: 41, count: 2 }],
    cycleFrom: 49, cycleEvery: 7,
};
/** First score of each difficulty band: show "Lên trình" / "Level up" when reached (user, 2026-11-22). */
const TIER_STARTS = [5, 11, 21, 28, 41, 49];

/** Highest spike count for this score (also sent with the round). */
function spikesMax(score: number): number {
    if (score < 11) return 2;
    if (score < 28) return 3;
    if (score < 49) return 4;
    return 5;
}
/** Spike count for one wall: from 49 points it is 4 or 5 at random. */
function spikesFor(score: number): number {
    if (score >= 49) return Math.random() < 0.5 ? 4 : 5;
    return spikesMax(score);
}

// 8 themes, same values as art-src/game-01/themes.json
const THEMES = [
    ['#F0A955', '#F9D9A9', '#FDF2E2', '#6B5B4B'],
    ['#BFC6D1', '#9DB4D6', '#E3EAF4', '#5C6370'],
    ['#6CC4A1', '#BDE8D3', '#EEF9F3', '#3F6B5A'],
    ['#A88BD8', '#D9CBF1', '#F4EFFC', '#5B4A7A'],
    ['#F28CA8', '#FBD0DC', '#FEF1F5', '#7A4A57'],
    ['#E3C84B', '#F6EBB0', '#FDFAEA', '#6E6332'],
    ['#4FB6C9', '#B4E2EA', '#ECF8FA', '#33636D'],
    ['#2E3350', '#4A5280', '#6A73A8', '#E8EBFF'],
].map((row) => row.map((h) => new Color().fromHEX(h)));
// index inside a theme row
const FRAME = 0, FIELD = 1, CIRCLE = 2, DIGIT = 3;

const STRINGS = {
    vi: {
        tapToFly: 'Chạm để bay', tierUp: 'Lên trình', best: 'Kỷ lục: {score}', score: 'Điểm', newBest: 'Kỷ lục mới!',
        bestLine: 'Điểm cao nhất: {score}', rank: 'Hạng tạm thời: #{rank}', again: 'Chơi lại', toMap: 'Về bản đồ',
        trialAgain: 'Chơi thử thêm', trialNote: 'Ván chơi thử – không tính hạng', unlocked: 'Đã mở khóa {game}!',
        watchAd: 'Xem QC',
    },
    en: {
        tapToFly: 'Tap to fly', tierUp: 'Level up', best: 'Best: {score}', score: 'Score', newBest: 'New best!',
        bestLine: 'Your best: {score}', rank: 'Temporary rank: #{rank}', again: 'Play again', toMap: 'Back to map',
        trialAgain: 'Try again', trialNote: 'Trial round – not ranked', unlocked: '{game} unlocked!',
        watchAd: 'Watch ad',
    },
};

const TEXTURES = [
    'bird_flap_1', 'bird_flap_2', 'bird_flap_3', 'bird_dead', 'feather',
    'worm_crawl_1', 'worm_crawl_2', 'worm_crawl_3', 'worm_fall', 'drop_spikeball', 'drop_stone',
] as const;
const WORM_CYCLE = ['worm_crawl_1', 'worm_crawl_2', 'worm_crawl_3', 'worm_crawl_2'] as const;
const SOUNDS = ['flap', 'score', 'swoosh', 'hit', 'fall', 'button'] as const;
type TexName = typeof TEXTURES[number];
/** Bird looks: the player taps an open bird on the ready screen; it is used at once and kept (user 2026-12-25; was random per round).
 *  classic = textures/bird_*.png, others = textures/skins/<id>/bird_*.png. Same size/hitbox for all.
 *  User 2026-12-05: "cool" + "royal" removed; King + Queen added, locked until the player watches 1 rewarded ad each. */
const BIRD_SKINS = ['classic', 'pilot', 'king', 'queen'] as const;
const LOCKED_SKINS: readonly string[] = ['king', 'queen'];
/** ctx.storage key: ids of birds opened with an ad. */
const KEY_BIRDS = 'birds';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)
/** Weather, one picked at random each round, visual only (user 2026-12-05). */
type Weather = 'snow' | 'rain' | 'sun';
const WEATHERS: Weather[] = ['snow', 'rain', 'sun'];
/** Index of the "Night" palette in THEMES: the sun becomes a moon there. */
const NIGHT_THEME = 7;
interface Particle { x: number; y: number; r: number; v: number; ph: number }
const BIRD_FRAMES = ['bird_flap_1', 'bird_flap_2', 'bird_flap_3', 'bird_dead', 'feather'] as const;
type SkinId = typeof BIRD_SKINS[number];
type BirdFrame = typeof BIRD_FRAMES[number];
type SoundName = typeof SOUNDS[number];

/** Drives BirdJump.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game01BirdJumpTicker')
export class Game01BirdJumpTicker extends Component {
    owner: BirdJump | null = null;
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
/** The game's own copy of Baloo 2 ExtraBold (fonts/, SIL OFL) – not Core's file. Null until loaded. */
let gameFont: TTFFont | null = null;
function applyGameFont(l: Label): void {
    if (gameFont) { l.useSystemFont = false; l.font = gameFont; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }
}
function makeText(parent: Node, s: string, size: number, col: Color, width = 0): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyGameFont(l);
    l.string = s; l.fontSize = size; l.lineHeight = Math.round(size * 1.2);
    l.color = col;
    l.horizontalAlign = HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        // fixed width: one line, shrink the text if it is too long (never wrap into a narrow column)
        l.enableWrapText = false;
        l.overflow = Label.Overflow.SHRINK;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    }
    return l;
}
function lerpColor(out: Color, to: Color, k: number): void {
    out.r += (to.r - out.r) * k; out.g += (to.g - out.g) * k; out.b += (to.b - out.b) * k; out.a = 255;
}
/** Circle (cx, cy, r) vs triangle a-b-c. */
function circleHitsTriangle(cx: number, cy: number, r: number, t: number[]): boolean {
    const [ax, ay, bx, by, qx, qy] = t;
    const sign = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
    const d1 = sign(cx, cy, ax, ay, bx, by), d2 = sign(cx, cy, bx, by, qx, qy), d3 = sign(cx, cy, qx, qy, ax, ay);
    const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(neg && pos)) return true; // centre inside
    const seg = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = x2 - x1, dy = y2 - y1;
        const k = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / (dx * dx + dy * dy)));
        const px = x1 + dx * k - cx, py = y1 + dy * k - cy;
        return px * px + py * py <= r * r;
    };
    return seg(ax, ay, bx, by) || seg(bx, by, qx, qy) || seg(qx, qy, ax, ay);
}

/** Circle (cx, cy, r) vs axis-aligned rectangle centred on (rx, ry). */
function circleHitsRect(cx: number, cy: number, r: number, rx: number, ry: number, hw: number, hh: number): boolean {
    const px = Math.max(rx - hw, Math.min(cx, rx + hw)) - cx;
    const py = Math.max(ry - hh, Math.min(cy, ry + hh)) - cy;
    return px * px + py * py <= r * r;
}

interface Spike { y: number; p: number; target: 0 | 1 }
type Side = -1 | 1;   // -1 = left wall, 1 = right wall

interface Worm {
    side: Side;
    node: Node;
    sprite: Sprite;
    y: number;
    dir: 1 | -1;          // 1 = crawling up, -1 = crawling down (second half of the run)
    anim: number;
    repeat: boolean;      // part of a "2 runs per wall" series (starts at 5 and 21)
    falling: boolean;     // hit by the bird: falls with it
    vy: number;
    alpha: UIOpacity;
    gone: boolean;
}
interface Drop { node: Node; x: number; y: number; repeat: boolean; gone: boolean }
interface TimedEvent { t: number; fn: () => void }
type Phase = 'loading' | 'ready' | 'playing' | 'dying' | 'result';

// ---------------------------------------------------------------- the game

export class BirdJump implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game01BirdJumpTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private tex: Partial<Record<TexName, SpriteFrame>> = {};
    private skinTex: Partial<Record<SkinId, Partial<Record<BirdFrame, SpriteFrame>>>> = {};
    private skin: SkinId = 'classic';
    private snd: Partial<Record<SoundName, AudioClip>> = {};

    // field bounds (inner area), in root coordinates
    private left = 0; private right = 0; private top = 0; private bottom = 0;

    // nodes
    private bg!: Graphics;
    private weatherG!: Graphics;   // weather layer: above the field/walls, below the score and the bird
    private scoreLabel!: Label;
    private actors!: Node;         // worms + falling objects (above walls, below the bird)
    private birdNode!: Node;
    private birdSprite: Sprite | null = null;
    private hintNode: Node | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private score = 0;
    private taps = 0;
    private playedMs = 0;
    private bx = 0; private by = 0; private vy = 0;
    private dir: Side = 1;
    private time = 0;           // for hover bobbing
    private flapT = -1;         // wing animation timer (-1 = idle)
    private spikes: Record<Side, Spike[]> = { [-1]: [], [1]: [] } as Record<Side, Spike[]>;
    private pendingSpawn: { side: Side; t: number } | null = null;
    private colors: Color[] = THEMES[0].map((c) => c.clone());
    private themeIdx = 0;
    private themeOrder: number[] = THEMES.map((_, i) => i);
    private dyingT = 0;
    private spin = 0;
    private lastOutcome: RoundOutcome | null = null;
    private worms: Worm[] = [];
    private drops: Drop[] = [];
    private events: TimedEvent[] = [];
    private wormRunsLeft: Record<Side, number> = { [-1]: 0, [1]: 0 } as Record<Side, number>;
    private dropsLeft = 0;
    private wormBusy: Record<Side, boolean> = { [-1]: false, [1]: false } as Record<Side, boolean>;   // a series worm is on / queued for this wall
    private weather: Weather = 'sun';
    private particles: Particle[] = [];
    private sunAngle = 0;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 360;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game01BirdJumpTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadAssets().then(() => {
            if (this.phase === 'loading') this.toReady();
        });
    }
    pause(): void { this.paused = true; }
    resume(): void { this.paused = false; }
    restart(): void { this.paused = false; this.toReady(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        if (this.phase === 'ready') this.showHint();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
    }
    destroy(): void { this.ticker.owner = null; }

    // ---------------------------------------------------------------- setup

    private loadAssets(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();      // fallback mode: bird drawn as a circle
        const one = <A>(path: string, type: new () => A) => new Promise<A | null>((res) => {
            b.load(path, type as never, (err: Error | null, a: A) => res(err ? null : a));
        });
        const texJobs = TEXTURES.map((n) => one(`textures/${n}`, ImageAsset).then((img) => {
            if (img) this.tex[n] = SpriteFrame.createWithImage(img as ImageAsset);
        }));
        const skinJobs: Promise<void>[] = [];
        for (const id of BIRD_SKINS) {
            if (id === 'classic') continue;
            const set: Partial<Record<BirdFrame, SpriteFrame>> = (this.skinTex[id] = {});
            for (const f of BIRD_FRAMES) {
                skinJobs.push(one(`textures/skins/${id}/${f}`, ImageAsset).then((img) => {
                    if (img) set[f] = SpriteFrame.createWithImage(img as ImageAsset);
                }));
            }
        }
        const fontJob = one('fonts/Baloo2-ExtraBold', TTFFont).then((f) => {
            gameFont = (f as TTFFont) ?? null;
            if (this.scoreLabel) applyGameFont(this.scoreLabel);   // created before the font was ready
        });
        const sndJobs = SOUNDS.map((n) => one(`sounds/${n}`, AudioClip).then((c) => { if (c) this.snd[n] = c as AudioClip; }));
        return Promise.all([...texJobs, ...skinJobs, fontJob, ...sndJobs]).then(() => undefined);
    }

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.left = -W / 2 + T.frame * U;
        this.right = W / 2 - T.frame * U;
        this.top = H / 2 - T.frame * U - inset.top;
        this.bottom = -H / 2 + T.frame * U + inset.bottom;

        const root = this.ctx.root;
        this.bg = makeNode('bg', root, W, H).addComponent(Graphics);
        this.weatherG = makeNode('weather', root, W, H).addComponent(Graphics);
        this.scoreLabel = makeText(root, '0', Math.round(130 * U), this.colors[DIGIT]);
        this.actors = makeNode('actors', root, W, H);
        this.birdNode = makeNode('bird', root, T.birdBox * U, T.birdBox * U);

        // whole-screen tap catcher (Core's pause button sits above the game and swallows its own taps)
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => this.onTap());
    }

    /** Frame of the current bird skin (falls back to the classic bird if missing). */
    private birdTex(name: BirdFrame): SpriteFrame | undefined {
        return (this.skin !== 'classic' ? this.skinTex[this.skin]?.[name] : undefined) ?? this.tex[name];
    }

    private setBirdFrame(name: BirdFrame): void {
        const f = this.birdTex(name);
        if (!f) return;
        if (!this.birdSprite) {
            this.birdSprite = this.birdNode.addComponent(Sprite);
            this.birdSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        }
        this.birdSprite.spriteFrame = f;
        this.birdNode.getComponent(UITransform)!.setContentSize(T.birdBox * this.U, T.birdBox * this.U);
    }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    // ---------------------------------------------------------------- states

    private toReady(): void {
        this.phase = 'ready';
        this.overlay?.destroy(); this.overlay = null;
        this.score = 0; this.taps = 0; this.playedMs = 0;
        this.bx = 0; this.by = 0; this.vy = 0; this.time = 0; this.flapT = -1; this.spin = 0;
        this.dir = Math.random() < 0.5 ? -1 : 1;
        this.skin = this.savedBird();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.startWeather();
        this.spikes = { [-1]: [], [1]: [] } as Record<Side, Spike[]>;
        this.pendingSpawn = null;
        this.actors.destroyAllChildren();
        this.worms = []; this.drops = []; this.events = [];
        this.wormRunsLeft = { [-1]: 0, [1]: 0 } as Record<Side, number>;
        this.dropsLeft = 0;
        this.wormBusy = { [-1]: false, [1]: false } as Record<Side, boolean>;
        // random colour order every round (user 2026-12-04: it felt fixed): shuffle the 8 themes, start on the first
        this.themeOrder = THEMES.map((_, i) => i);
        for (let i = this.themeOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.themeOrder[i], this.themeOrder[j]] = [this.themeOrder[j], this.themeOrder[i]];
        }
        this.themeIdx = this.themeOrder[0];
        this.scoreLabel.string = '0';
        this.birdNode.angle = 0;
        this.setBirdFrame('bird_flap_2');
        this.showHint();
        this.draw();
    }

    private showHint(): void {
        this.hintNode?.destroy();
        const n = makeNode('hint', this.ctx.root);
        const U = this.U;
        makeText(n, this.ctx.t('tapToFly'), Math.round(22 * U), this.colors[DIGIT]).node.setPosition(0, -this.H * 0.22);
        makeText(n, this.ctx.t('best', { score: this.ctx.info.bestScore }), Math.round(15 * U), this.colors[DIGIT]).node.setPosition(0, -this.H * 0.22 - 30 * U);
        this.buildBirdRow(n);
        this.hintNode = n;
    }

    // ---------------------------------------------------------------- birds: open / locked (user 2026-12-05)

    private isBirdOpen(id: SkinId): boolean {
        return !LOCKED_SKINS.includes(id) || this.ctx.storage.get<string[]>(KEY_BIRDS, []).includes(id);
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedBird(): SkinId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as SkinId;
        return BIRD_SKINS.indexOf(k) >= 0 && this.isBirdOpen(k) ? k : 'classic';
    }

    private openBird(id: SkinId): void {
        const list = this.ctx.storage.get<string[]>(KEY_BIRDS, []);
        if (!list.includes(id)) { list.push(id); this.ctx.storage.set(KEY_BIRDS, list); }
    }

    /** Ready screen: row of the 4 birds under "Best". Ring = this round's bird; locked = faded + lock + "Watch ad". */
    private buildBirdRow(parent: Node): void {
        const U = this.U;
        const c = THEMES[this.themeIdx];
        const r = 21 * U, gap = 58 * U;
        const y = Math.max(-this.H * 0.22 - 82 * U, this.bottom + T.teethDepth * U + r + 22 * U);
        BIRD_SKINS.forEach((id, i) => {
            const locked = !this.isBirdOpen(id);
            const n = makeNode('birdPick', parent, 2 * r + 8 * U, 2 * r + 8 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            const disc = c[CIRCLE].clone(); disc.a = locked ? 140 : 255;
            g.fillColor = disc; g.circle(0, 0, r); g.fill();
            if (id === this.skin) { g.lineWidth = 3 * U; g.strokeColor = c[DIGIT]; g.circle(0, 0, r + 3 * U); g.stroke(); }
            const frame = (id !== 'classic' ? this.skinTex[id]?.bird_flap_2 : undefined) ?? this.tex.bird_flap_2;
            if (frame) {
                const b = makeNode('b', n, 40 * U, 40 * U);
                const sp = b.addComponent(Sprite);
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
                sp.spriteFrame = frame;
                b.getComponent(UITransform)!.setContentSize(40 * U, 40 * U);
                if (locked) b.addComponent(UIOpacity).opacity = 115;
            }
            // a tap on a bird never reaches the field, so it does not start the round
            n.on(Node.EventType.TOUCH_START, (e: { propagationStopped: boolean }) => { e.propagationStopped = true; n.setScale(0.92, 0.92, 1); });
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, (e: { propagationStopped: boolean }) => {
                e.propagationStopped = true;
                n.setScale(1, 1, 1);
                this.play('button');
                if (locked) this.unlockWithAd(id); else this.pickBird(id);
            });
            if (!locked) return;
            const lk = makeNode('lock', n, 18 * U, 18 * U);
            lk.setPosition(13 * U, 13 * U);
            const lg = lk.addComponent(Graphics);
            lg.fillColor = c[DIGIT]; lg.circle(0, 0, 9 * U); lg.fill();
            lg.fillColor = c[CIRCLE]; lg.roundRect(-4.5 * U, -5.5 * U, 9 * U, 7 * U, 1.5 * U); lg.fill();
            lg.lineWidth = 1.8 * U; lg.strokeColor = c[CIRCLE];
            lg.moveTo(-2.6 * U, 1.5 * U); lg.lineTo(-2.6 * U, 3 * U); lg.arc(0, 3 * U, 2.6 * U, Math.PI, 0, false); lg.lineTo(2.6 * U, 1.5 * U); lg.stroke();
            makeText(n, this.ctx.t('watchAd'), Math.round(10 * U), c[DIGIT]).node.setPosition(0, -r - 11 * U);
        });
    }

    /** Open bird tapped: flies this round and the next ones. */
    private pickBird(id: SkinId): void {
        if (this.phase !== 'ready') return;
        this.ctx.storage.set(KEY_SEL, id);
        if (id === this.skin) return;
        this.skin = id;
        this.setBirdFrame('bird_flap_2');
        this.showHint();
    }

    /** Locked bird tapped: rewarded ad through Core; watched to the end = open it for good and fly it this round. */
    private unlockWithAd(id: SkinId): void {
        if (this.phase !== 'ready') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            this.openBird(id);
            this.ctx.storage.set(KEY_SEL, id);
            if (this.phase !== 'ready') return;
            this.skin = id;
            this.setBirdFrame('bird_flap_2');
            this.play('score');
            this.showHint();
            this.burstFeathers();                        // little celebration in the new bird's colour
        });
    }

    // ---------------------------------------------------------------- weather (visual only, user 2026-12-05)

    private startWeather(): void {
        this.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
        this.particles = [];
        this.sunAngle = 0;
        const U = this.U;
        const area = ((this.right - this.left) * (this.top - this.bottom)) / (316 * 596 * U * U);   // vs the 360x640 design
        const count = this.weather === 'snow' ? Math.round(38 * area) : this.weather === 'rain' ? Math.round(46 * area) : 0;
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: this.left + Math.random() * (this.right - this.left),
                y: this.bottom + Math.random() * (this.top - this.bottom),
                r: this.weather === 'snow' ? (2 + Math.random() * 2.2) * U : (14 + Math.random() * 8) * U,   // flake radius / streak length
                v: this.weather === 'snow' ? (28 + Math.random() * 30) * U : (430 + Math.random() * 140) * U,
                ph: Math.random() * Math.PI * 2,
            });
        }
    }

    private updateWeather(dt: number): void {
        if (this.weather === 'sun') { this.sunAngle += dt * 0.35; return; }
        const U = this.U, snow = this.weather === 'snow';
        for (const p of this.particles) {
            p.y -= p.v * dt;
            p.x += snow ? Math.sin(this.time * 1.2 + p.ph) * 14 * U * dt : -p.v * 0.27 * dt;
            if (p.y < this.bottom - p.r || p.x < this.left - 30 * U) {
                p.y = this.top + p.r;
                p.x = this.left + Math.random() * (this.right - this.left + (snow ? 0 : 60 * U));
            }
        }
    }

    private drawWeather(): void {
        const g = this.weatherG;
        const U = this.U;
        g.clear();
        if (this.weather === 'snow') {
            g.fillColor = new Color(255, 255, 255, 215);
            for (const p of this.particles) {
                if (p.x < this.left || p.x > this.right || p.y > this.top) continue;
                g.circle(p.x, p.y, p.r);
            }
            g.fill();
        } else if (this.weather === 'rain') {
            g.fillColor = new Color(30, 42, 68, 26);
            g.rect(this.left, this.bottom, this.right - this.left, this.top - this.bottom); g.fill();
            g.lineWidth = 2 * U; g.lineCap = Graphics.LineCap.ROUND;
            g.strokeColor = new Color(255, 255, 255, 140);
            for (const p of this.particles) {
                if (p.x < this.left || p.x > this.right || p.y > this.top) continue;
                g.moveTo(p.x, p.y); g.lineTo(p.x - p.r * 0.27, p.y - p.r);
            }
            g.stroke();
        } else {
            const cx = this.right - 46 * U, cy = this.top - 40 * U;
            if (this.themeIdx === NIGHT_THEME) {
                g.fillColor = new Color(255, 243, 191, 242); g.circle(cx, cy, 26 * U); g.fill();
                g.fillColor = this.colors[FIELD]; g.circle(cx + 11 * U, cy + 7 * U, 22 * U); g.fill();
                g.fillColor = new Color(255, 243, 191, 205);
                for (const [sx, sy] of [[0.15, 0.82], [0.31, 0.88], [0.56, 0.77], [0.21, 0.64], [0.84, 0.67]]) {
                    g.circle(this.left + (this.right - this.left) * sx, this.bottom + (this.top - this.bottom) * sy, 2 * U);
                }
                g.fill();
            } else {
                g.lineWidth = 6 * U; g.lineCap = Graphics.LineCap.ROUND;
                g.strokeColor = new Color(255, 212, 59, 180);
                for (let k = 0; k < 12; k++) {
                    const a = this.sunAngle + (k * Math.PI) / 6;
                    g.moveTo(cx + Math.cos(a) * 41 * U, cy + Math.sin(a) * 41 * U);
                    g.lineTo(cx + Math.cos(a) * 55 * U, cy + Math.sin(a) * 55 * U);
                }
                g.stroke();
                g.fillColor = new Color(255, 224, 102, 255); g.circle(cx, cy, 30 * U); g.fill();
                g.fillColor = new Color(255, 243, 191, 150); g.circle(cx, cy, 22 * U); g.fill();
            }
        }
    }

    private onTap(): void {
        if (this.paused) return;
        if (this.phase === 'ready') {
            this.phase = 'playing';
            this.hintNode?.destroy(); this.hintNode = null;
            this.ctx.roundStarted();
        }
        if (this.phase !== 'playing') return;
        this.taps++;
        this.vy = T.jumpVy * this.U;
        this.flapT = 0;
        this.play('flap');
        this.puffDots();
    }

    /** Small white dots popping out behind the tail on each tap, then fading (matches icon / cover). */
    private puffDots(): void {
        const U = this.U;
        const back = -this.dir;                                   // behind the bird
        const tailX = this.bx + back * T.birdBox * 0.42 * U;
        const tailY = this.by - T.birdBox * 0.12 * U;
        for (let i = 0; i < T.puffCount; i++) {
            const r = (T.puffSize * (0.7 + Math.random() * 0.5)) * U;
            const n = makeNode('puff', this.actors, r * 2, r * 2);
            const g = n.addComponent(Graphics);
            g.fillColor = new Color(255, 255, 255, 230);
            g.circle(0, 0, r); g.fill();
            const op = n.addComponent(UIOpacity);
            n.setPosition(tailX, tailY + (Math.random() - 0.5) * 10 * U);
            // drift backwards and slightly down (the bird just pushed up), shrink and fade
            const dx = back * (12 + Math.random() * 16) * U;
            const dy = -(6 + Math.random() * 14) * U + (i - 1) * 6 * U;
            tween(n).to(T.puffTime, { position: new Vec3(tailX + dx, tailY + dy, 0), scale: new Vec3(0.4, 0.4, 1) }, { easing: 'quadOut' }).start();
            tween(op).to(T.puffTime, { opacity: 0 }).call(() => n.destroy()).start();
        }
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        const U = this.U;
        this.time += dt;

        // theme color transition
        const target = THEMES[this.themeIdx];
        const k = Math.min(1, dt * T.themeLerp);
        this.colors.forEach((c, i) => lerpColor(c, target[i], k));
        this.scoreLabel.color = this.colors[DIGIT];

        if (this.phase === 'ready') {
            this.by = Math.sin(this.time * 4) * 8 * U;          // hover
            this.flapT = (this.time * 6) % 3;                  // slow idle flapping
        } else if (this.phase === 'playing') {
            this.playedMs += dt * 1000;
            this.vy = Math.max(-T.maxFall * U, this.vy - T.gravity * U * dt);
            this.by += this.vy * dt;
            this.bx += this.dir * T.speedX * U * dt;
            if (this.flapT >= 0) { this.flapT += dt * 16; if (this.flapT >= 3) this.flapT = -1; }
            this.updateSpikes(dt);
            this.runEvents(dt);
            this.updateWorms(dt);
            this.updateDrops(dt);
            this.checkWall();
            if (this.phase === 'playing' && !this.ctx.info.devMode) {      // developer mode: cannot die
                const worm = this.hitWorm();
                if (worm) this.die(worm);
                else if (this.hitsObstacle()) this.die();
            }
        } else if (this.phase === 'dying') {
            this.dyingT += dt;
            this.vy = Math.max(-T.maxFall * 1.4 * U, this.vy - T.gravity * U * dt);
            this.by += this.vy * dt;
            this.bx += -this.dir * 40 * U * dt;
            this.spin += dt * 540;
            this.updateSpikes(dt);
            this.updateWorms(dt);
            this.updateDrops(dt);
            if (this.dyingT > 1.1 || this.by < -this.H / 2 - 80 * U) this.endRound();
        }

        this.updateWeather(dt);
        this.placeBird();
        this.draw();
        this.drawWeather();
    }

    private placeBird(): void {
        this.birdNode.setPosition(this.bx, this.by);
        this.birdNode.setScale(this.dir, 1, 1);                // sprite faces right; flip for left
        if (this.phase === 'dying' || this.phase === 'result') {
            this.birdNode.angle = this.spin;
            return;
        }
        const tilt = this.phase === 'playing' ? Math.max(-25, Math.min(25, this.vy / this.U * 0.06)) : 0;
        this.birdNode.angle = tilt * this.dir;
        const frame = this.flapT < 0 ? 'bird_flap_2' : (['bird_flap_1', 'bird_flap_2', 'bird_flap_3'] as const)[Math.floor(this.flapT) % 3];
        this.setBirdFrame(frame);
    }

    // ---------------------------------------------------------------- walls & spikes

    private checkWall(): void {
        const reach = T.birdBody * this.U;
        const hitRight = this.dir === 1 && this.bx + reach >= this.right;
        const hitLeft = this.dir === -1 && this.bx - reach <= this.left;
        if (!hitRight && !hitLeft) return;
        const wall = this.dir;
        this.bx = wall === 1 ? this.right - reach : this.left + reach;
        this.dir = (-wall) as Side;
        this.score++;
        this.scoreLabel.string = String(this.score);
        this.scoreLabel.node.setScale(1.15, 1.15, 1);
        tween(this.scoreLabel.node).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
        // spikes on the wall just touched go back in; the opposite wall grows new ones after the delay
        this.spikes[wall].forEach((s) => (s.target = 0));
        this.pendingSpawn = { side: this.dir, t: T.spikeDelayMin + Math.random() * (T.spikeDelayMax - T.spikeDelayMin) };
        const newTheme = this.themeOrder[Math.floor(this.score / T.themeEvery) % THEMES.length];
        if (newTheme !== this.themeIdx) { this.themeIdx = newTheme; this.play('swoosh'); } else this.play('score');
        this.onScore(this.score);
    }

    // ---------------------------------------------------------------- difficulty events (worms, falling objects)

    /** New difficulty band: "Lên trình" / "Level up" above the score disc, drifts up and fades (like game 3). */
    private showTierUp(): void {
        const U = this.U;
        const discR = Math.min(this.W, this.top - this.bottom) * 0.33;
        const l = makeText(this.actors, this.ctx.t('tierUp'), Math.round(26 * U), THEMES[this.themeIdx][DIGIT]);
        const y = discR + 26 * U;
        l.node.setPosition(0, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).to(T.tierUpShow, { position: new Vec3(0, y + 28 * U, 0) }, { easing: 'quadOut' }).start();
        tween(op).delay(T.tierUpShow * 0.3).to(T.tierUpShow * 0.7, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    private after(t: number, fn: () => void): void { this.events.push({ t, fn }); }

    /** Timers that respect pause (run only while playing). */
    private runEvents(dt: number): void {
        const due: TimedEvent[] = [];
        for (const e of this.events) { e.t -= dt; if (e.t <= 0) due.push(e); }
        if (!due.length) return;
        this.events = this.events.filter((e) => e.t > 0);
        due.forEach((e) => e.fn());
    }

    private onScore(score: number): void {
        if (TIER_STARTS.includes(score)) this.showTierUp();
        if (EVENTS.wormSeriesAt.includes(score)) {
            // 2 runs per wall, always completed even after the score leaves the band (user, 2026-11-22);
            // the two walls do not have to crawl at the same time. If a wall is still busy with the
            // previous series, the new runs are simply queued after it (never 2 worms on one wall).
            const first: Side = Math.random() < 0.5 ? -1 : 1;
            const delays: Record<Side, number> = { [first]: 0.3, [-first]: 1.5 + Math.random() * 1.5 } as Record<Side, number>;
            for (const side of [-1, 1] as Side[]) {
                this.wormRunsLeft[side] += EVENTS.wormRunsPerWall;
                if (!this.wormBusy[side]) {
                    this.wormBusy[side] = true;
                    this.after(delays[side], () => this.startWorm(side, true));
                }
            }
        }
        const drops = EVENTS.dropSeries.find((d) => d.at === score);
        if (drops) {
            this.dropsLeft = drops.count;
            this.after(0.3, () => this.spawnDrop(true));
        }
        if (score >= EVENTS.cycleFrom && (score - EVENTS.cycleFrom) % EVENTS.cycleEvery === 0) {
            this.after(0.3, () => this.startWorm(Math.random() < 0.5 ? -1 : 1, false));
            this.after(0.3 + Math.random(), () => this.spawnDrop(false));
        }
    }

    // ---- worms

    private wormRange(): [number, number] {
        const half = (T.wormH / 2) * this.U;
        const margin = T.teethDepth * this.U;
        return [this.bottom + margin + half, this.top - margin - half];
    }

    private startWorm(side: Side, repeat: boolean): void {
        if (this.phase !== 'playing') return;
        if (repeat) {
            if (this.wormRunsLeft[side] <= 0) { this.wormBusy[side] = false; return; }
            this.wormRunsLeft[side]--;
        }
        const U = this.U;
        const w = T.wormW * U, h = T.wormH * U;
        const node = makeNode('worm', this.actors, w, h);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        const f = this.tex.worm_crawl_1;
        if (f) sprite.spriteFrame = f;
        node.getComponent(UITransform)!.setContentSize(w, h);
        const alpha = node.addComponent(UIOpacity);
        alpha.opacity = 0;
        tween(alpha).to(0.25, { opacity: 255 }).start();
        const [lo] = this.wormRange();
        this.worms.push({ side, node, sprite, y: lo, dir: 1, anim: 0, repeat, falling: false, vy: 0, alpha, gone: false });
    }

    private updateWorms(dt: number): void {
        const U = this.U;
        const [lo, hi] = this.wormRange();
        for (const w of this.worms) {
            if (w.gone) continue;
            const x = w.side === -1 ? this.left + (T.wormW / 2) * U : this.right - (T.wormW / 2) * U;
            if (w.falling) {
                w.vy = Math.max(-T.maxFall * 1.4 * U, w.vy - T.gravity * U * dt);
                w.y += w.vy * dt;
                w.node.angle += dt * 400;
                w.node.setPosition(x, w.y);
                if (w.y < -this.H / 2 - 100 * U) this.removeWorm(w);
                continue;
            }
            if (this.phase !== 'playing') continue;         // freeze crawling while the bird falls
            w.y += w.dir * T.wormSpeed * U * dt;
            if (w.dir === 1 && w.y >= hi) { w.y = hi; w.dir = -1; }   // top reached: turn around
            if (w.dir === -1 && w.y <= lo) { w.y = lo; this.endWormRun(w); continue; }
            w.anim += dt * T.wormFps;
            const f = this.tex[WORM_CYCLE[Math.floor(w.anim) % WORM_CYCLE.length]];
            if (f) w.sprite.spriteFrame = f;
            w.node.setPosition(x, w.y);
            // sprite: feet on the LEFT wall, head up -> flip x for the right wall, flip y when crawling down
            w.node.setScale(w.side === -1 ? 1 : -1, w.dir, 1);
        }
        this.worms = this.worms.filter((w) => !w.gone);
    }

    /** One full round trip done: fade out, then maybe the next run on the same wall. */
    private endWormRun(w: Worm): void {
        w.gone = true;
        tween(w.alpha).to(0.25, { opacity: 0 }).call(() => w.node.destroy()).start();
        if (w.repeat) {
            if (this.wormRunsLeft[w.side] > 0) this.after(T.wormGap, () => this.startWorm(w.side, true));
            else this.wormBusy[w.side] = false;
        }
    }

    private removeWorm(w: Worm): void { w.gone = true; w.node.destroy(); }

    private hitWorm(): Worm | null {
        const U = this.U;
        const r = T.birdHit * U;
        for (const w of this.worms) {
            if (w.gone || w.falling) continue;
            const x = w.side === -1 ? this.left + (T.wormW / 2) * U : this.right - (T.wormW / 2) * U;
            if (circleHitsRect(this.bx, this.by, r, x, w.y, (T.wormHitW / 2) * U, (T.wormHitH / 2) * U)) return w;
        }
        return null;
    }

    // ---- falling objects

    private spawnDrop(repeat: boolean): void {
        if (this.phase !== 'playing') return;
        if (repeat) {
            if (this.dropsLeft <= 0) return;
            this.dropsLeft--;
        }
        const U = this.U;
        const size = T.dropSize * U;
        const node = makeNode('drop', this.actors, size, size);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        const f = Math.random() < 0.5 ? this.tex.drop_spikeball : this.tex.drop_stone;
        if (f) sprite.spriteFrame = f;
        node.getComponent(UITransform)!.setContentSize(size, size);
        const margin = (T.spikeDepth + T.dropSize / 2 + 6) * U;
        const x = this.left + margin + Math.random() * (this.right - this.left - margin * 2);
        const y = this.H / 2 + size;                    // enters from above the screen
        node.setPosition(x, y);
        this.drops.push({ node, x, y, repeat, gone: false });
    }

    private updateDrops(dt: number): void {
        const U = this.U;
        const floor = this.bottom + T.teethDepth * U * 0.5 + (T.dropSize / 2) * U;
        for (const d of this.drops) {
            if (d.gone) continue;
            d.y -= T.dropSpeed * U * dt;
            d.node.angle += dt * 90;
            d.node.setPosition(d.x, d.y);
            if (d.y <= floor) this.landDrop(d);
        }
        this.drops = this.drops.filter((d) => !d.gone);
    }

    /** Reached the bottom: pop away; the 2nd object of a drop series (41–48) falls 2 s later. */
    private landDrop(d: Drop): void {
        d.gone = true;
        tween(d.node).to(0.15, { scale: new Vec3(1.25, 0.6, 1) }).to(0.12, { scale: new Vec3(0, 0, 1) })
            .call(() => d.node.destroy()).start();
        if (d.repeat && this.dropsLeft > 0) this.after(T.dropGap, () => this.spawnDrop(true));
    }

    private hitDrop(): boolean {
        const rr = (T.birdHit + T.dropHit) * this.U;
        return this.drops.some((d) => !d.gone && (d.x - this.bx) ** 2 + (d.y - this.by) ** 2 <= rr * rr);
    }

    private updateSpikes(dt: number): void {
        if (this.pendingSpawn && this.phase === 'playing') {
            this.pendingSpawn.t -= dt;
            if (this.pendingSpawn.t <= 0) {
                this.spawnSpikes(this.pendingSpawn.side);
                this.pendingSpawn = null;
            }
        }
        const step = dt / T.spikeAnim;
        for (const side of [-1, 1] as Side[]) {
            for (const s of this.spikes[side]) s.p = s.target ? Math.min(1, s.p + step) : Math.max(0, s.p - step);
            this.spikes[side] = this.spikes[side].filter((s) => s.target === 1 || s.p > 0);
        }
    }

    /** Random slots along the wall, always leaving a gap of 2 free slots so a path exists. */
    private spawnSpikes(side: Side): void {
        const U = this.U;
        const lo = this.bottom + (T.teethDepth + T.spikeHalf + 4) * U;
        const hi = this.top - (T.teethDepth + T.spikeHalf + 4) * U;
        const slotH = T.slot * U;
        const n = Math.max(3, Math.floor((hi - lo) / slotH) + 1);
        const count = Math.min(spikesFor(this.score), n - 2);
        let picked: number[] = [];
        for (let tries = 0; tries < 30; tries++) {
            const all = Array.from({ length: n }, (_, i) => i);
            for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
            picked = all.slice(0, count).sort((a, b) => a - b);
            const free = new Set(Array.from({ length: n }, (_, i) => i).filter((i) => !picked.includes(i)));
            if ([...free].some((i) => free.has(i + 1))) break;
        }
        const step = n > 1 ? (hi - lo) / (n - 1) : 0;
        this.spikes[side] = picked.map((i) => ({ y: lo + i * step, p: 0, target: 1 as const }));
    }

    private spikeTriangle(side: Side, s: Spike): number[] {
        const U = this.U;
        const x = side === -1 ? this.left : this.right;
        const tip = x - side * T.spikeDepth * U * s.p;
        const h = T.spikeHalf * U;
        return [x, s.y - h, tip, s.y, x, s.y + h];
    }

    private hitsObstacle(): boolean {
        const r = T.birdHit * this.U;
        const teeth = T.teethDepth * this.U * 0.7;
        if (this.by + r > this.top - teeth || this.by - r < this.bottom + teeth) return true;
        if (this.hitDrop()) return true;
        for (const side of [-1, 1] as Side[]) {
            for (const s of this.spikes[side]) {
                if (s.p > 0.5 && circleHitsTriangle(this.bx, this.by, r, this.spikeTriangle(side, s))) return true;
            }
        }
        return false;
    }

    // ---------------------------------------------------------------- death & result

    private die(worm?: Worm): void {
        this.phase = 'dying';
        if (worm) {
            // bird and worm fall together (user)
            worm.falling = true;
            worm.vy = 200 * this.U;
            const f = this.tex.worm_fall;
            if (f) worm.sprite.spriteFrame = f;
        }
        this.dyingT = 0;
        this.vy = 260 * this.U;
        this.setBirdFrame('bird_dead');
        this.play('hit');
        this.scheduleFall();
        this.burstFeathers();
        // small screen shake
        const root = this.ctx.root;
        const p = root.position.clone();
        tween(root).to(0.04, { position: new Vec3(p.x + 8 * this.U, p.y) }).to(0.04, { position: new Vec3(p.x - 8 * this.U, p.y) })
            .to(0.04, { position: new Vec3(p.x + 4 * this.U, p.y) }).to(0.04, { position: p }).start();
    }

    private scheduleFall(): void {
        tween(this.birdNode).delay(0.15).call(() => this.play('fall')).start();
    }

    private burstFeathers(): void {
        const f = this.birdTex('feather');
        if (!f) return;
        const U = this.U;
        for (let i = 0; i < 7; i++) {
            const n = makeNode('feather', this.ctx.root, 18 * U, 18 * U);
            const sp = n.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM; sp.spriteFrame = f;
            n.getComponent(UITransform)!.setContentSize(18 * U, 18 * U);
            const op = n.addComponent(UIOpacity);
            n.setPosition(this.bx, this.by);
            const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
            const d = (40 + Math.random() * 40) * U;
            tween(n).to(0.7, { position: new Vec3(this.bx + Math.cos(a) * d, this.by + Math.sin(a) * d - 30 * U), angle: Math.random() * 360 }).start();
            tween(op).delay(0.3).to(0.4, { opacity: 0 }).call(() => n.destroy()).start();
        }
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
            extra: { maxSpikes: spikesMax(this.score) },  // TODO: add worm/drop counts if the server needs them
        });
        this.showResult(outcome);
    }

    /** Result screen – game style, common layout (score, new best, best, unlock progress, rank, buttons). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        const c = THEMES[this.themeIdx];
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);      // block taps to the field
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(0, 0, 0, 110); g.rect(-W / 2, -H / 2, W, H); g.fill();
        // rows from top to bottom (common result layout); each row = [text, font size, colour, row height]
        const pw = 290 * U;
        const tw = pw - 36 * U;                                   // text width inside the panel
        const rows: [string, number, Color, number][] = [];
        rows.push([this.ctx.t('score'), 16, c[DIGIT], 26]);
        rows.push([String(o.score), 70, c[DIGIT], 80]);
        if (o.trial) rows.push([this.ctx.t('trialNote'), 14, c[FRAME], 28]);
        else if (o.newBest) rows.push([this.ctx.t('newBest'), 20, c[FRAME], 30]);
        rows.push([this.ctx.t('bestLine', { score: o.best }), 16, c[DIGIT], 28]);
        if (!o.trial) {
            const extra = o.unlockedNames.length
                ? o.unlockedNames.map((name) => this.ctx.t('unlocked', { game: name }))
                : (o.progressText ? [o.progressText] : []);
            if (o.rank !== null) extra.push(this.ctx.t('rank', { rank: o.rank }));
            for (const line of extra.slice(0, 2)) rows.push([line, 14, c[DIGIT], 26]);
        }
        const padTop = 22, gapToButtons = 22, btnArea = 46 + 24;
        const ph = (padTop + rows.reduce((sum, r) => sum + r[3], 0) + gapToButtons + btnArea) * U;
        g.fillColor = c[CIRCLE]; g.roundRect(-pw / 2, -ph / 2, pw, ph, 24 * U); g.fill();

        let y = ph / 2 - padTop * U;
        for (const [text, size, col, rowH] of rows) {
            makeText(ov, text, Math.round(size * U), col, tw).node.setPosition(0, y - (rowH * U) / 2);
            y -= rowH * U;
        }
        const by = -ph / 2 + (24 + 23) * U;
        const bw = 125 * U, bh = 46 * U;
        const leftBtn = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, bh, c[FRAME], c[DIGIT], () => this.ctx.requestTrialAgain(), 'ad')
            : this.button(ov, this.ctx.t('again'), bw, bh, c[FRAME], c[DIGIT], () => this.ctx.requestRestart(), 'retry');
        leftBtn.setPosition(-bw / 2 - 6 * U, by);
        this.button(ov, this.ctx.t('toMap'), bw, bh, c[DIGIT], c[CIRCLE], () => this.ctx.requestExit(), 'map').setPosition(bw / 2 + 6 * U, by);

        ov.setScale(0.85, 0.85, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    private button(parent: Node, s: string, w: number, h: number, fill: Color, textCol: Color, onTap: () => void, icon?: BtnIcon): Node {
        const n = makeNode('btn', parent, w, h);
        const g = n.addComponent(Graphics);
        g.fillColor = fill; g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill();
        const lbl = makeText(n, s, Math.round(h * 0.34), textCol);
        if (icon) addBtnIcon(lbl, icon, Math.round(h * 0.38), textCol);
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.95, 0.95, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }

    // ---------------------------------------------------------------- drawing (walls, teeth, spikes, score disc)

    private draw(): void {
        const g = this.bg;
        const { U, W, H } = this;
        const [frame, field, circle] = this.colors;
        g.clear();
        g.fillColor = frame; g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = field; g.rect(this.left, this.bottom, this.right - this.left, this.top - this.bottom); g.fill();

        // top and bottom saw teeth
        g.fillColor = frame;
        const tw = (this.right - this.left) / T.teeth, td = T.teethDepth * U;
        for (let i = 0; i < T.teeth; i++) {
            const x0 = this.left + i * tw;
            g.moveTo(x0, this.top); g.lineTo(x0 + tw / 2, this.top - td); g.lineTo(x0 + tw, this.top); g.close(); g.fill();
            g.moveTo(x0, this.bottom); g.lineTo(x0 + tw / 2, this.bottom + td); g.lineTo(x0 + tw, this.bottom); g.close(); g.fill();
        }
        // side spikes
        for (const side of [-1, 1] as Side[]) {
            for (const s of this.spikes[side]) {
                if (s.p <= 0) continue;
                const [ax, ay, bx, by, cx, cy] = this.spikeTriangle(side, s);
                g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.close(); g.fill();
            }
        }
        // score disc
        g.fillColor = circle;
        g.circle(0, 0, Math.min(W, this.top - this.bottom) * 0.33); g.fill();
    }
}

registerGame(NS, (ctx) => new BirdJump(ctx));
