import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment,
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
 * game-03 – Ball Jump (see GAME-DESIGN.md next to this folder, design canvas approved 2026-11-22).
 *
 * The ball flies left/right like Bird Jump (tap = jump, gravity). All four edges are made of colour
 * segments; the ball must touch a segment of ITS OWN colour (wrong colour = round over).
 * A correct touch gives +1; 0.2 s later the ball takes a new colour and every edge is re-coloured
 * (so whichever edge the ball reaches next has the new colour).
 *   - top / bottom edge: the ball bounces straight up / down, then flies to the FARTHER wall (arrow shows it)
 *   - touching two edges at once (corner): both must be the right colour
 *   - level 1 (0–119): 8 tiers (more segments / colours), level 2 (120+): the right segment shrinks to 60
 *     and slides towards one end, the wrong ones grow.
 *   - lucky star (user 2026-11-24): after every 10 edge points a star of ONE colour appears inside the field for a
 *     few seconds. Ball of the same colour touches it -> +2; another colour -> round over (like a wrong bar).
 *     The next 10 points are only counted after the star is gone (caught or timed out).
 *
 * Sizes are in "game units" U: the design is 390 U wide, U = ctx.width / 390.
 */
const NS = 'game-03';

// ---------------------------------------------------------------- tunables (tweak while play-testing)
const T = {
    edge: 16,             // thickness of the colour bars
    gap: 4,               // visual gap between two segments (the touch belongs to the nearest segment)
    corner: 12,           // grey corner square (smaller than the ball radius: decoration only)
    ballR: 18,
    speedX: 160,          // constant horizontal speed (~2 s to cross)
    jumpVy: 357,          // upward speed after a tap
    gravity: 1190 * 1.1,  // +10 % fall speed (user 2026-12-04)
    maxFall: 650 * 1.1,
    bounceVy: 456,        // bottom edge: straight-up bounce speed (380 +20%, user 2026-11-22)
    tbSplit: 0.7,         // level 1, top/bottom with 2 segments: widths 7:3 (random side), user 2026-11-22
    topPushVy: 80,        // top edge: downward speed right after the touch
    topBeat: 0.25,        // top edge: s of falling straight down before flying sideways
    colorDelay: 0.2,      // s after a correct touch before the ball (and the edges) change colour
    minSeg: 50,           // every side segment is at least this long
    secondMatchMax: 60,   // a matching side segment this short or shorter gets a 2nd matching segment (level 1)
    minEdgeSeg: 80,       // every top/bottom segment is at least this wide
    level2At: 120,        // level 2 starts here
    l2MinMatch: 60,       // level 2: the matching segment shrinks down to this
    shrinkBase: 4.0,      // level 2: s to shrink down to l2MinMatch at base speed (was 1.6 s; speed -60%, user 2026-11-22)
    levelUpShow: 0.5,
    trailDots: 10,        // dotted trail behind the ball
    trailStep: 0.05,      // s between two trail dots     // "Level up!" text duration
    deathDelay: 1.0,      // s between the wrong touch and the result screen (shatter effect plays)
    // lucky star (user 2026-11-24)
    starEvery: 10,        // edge points (counted while no star is on screen) before the next star
    starPoints: 2,
    starLife: 6,          // s on screen
    starBlink: 1.5,       // blinks during its last seconds
    starR: 17,            // outer radius of the drawing
    starHit: 0.8,         // hit radius = starR × this (+ ball radius)
    starMargin: 60,       // min distance from the coloured bars
    starFromBall: 130,    // min distance from the ball when it appears
};

// Ball / segment colours: order = order in which tiers add them (3, 4, 5 colours)
/** 7 colours (user 2026-12-15: random instead of the same colours every round): red, yellow, blue, teal, purple,
 *  orange, pink. Each round shuffles them into PALETTE; the tiers still take the first 3 / 4 / 5, so the difficulty
 *  is unchanged but every round has its own set of colours. */
const ALL_COLORS = ['#F0384B', '#FFD23F', '#3D7BFF', '#22C9B5', '#B26BFF', '#FF8A1F', '#FF6FC8'].map((h) => new Color().fromHEX(h));
const PALETTE: Color[] = ALL_COLORS.slice();
function shufflePalette(): void {
    const a = ALL_COLORS.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    PALETTE.splice(0, PALETTE.length, ...a);
}
const C = {
    bg: new Color().fromHEX('#15172B'), field: new Color().fromHEX('#1E2140'), disc: new Color().fromHEX('#23264A'),
    corner: new Color().fromHEX('#3A3F6E'), text: new Color().fromHEX('#F3F4FF'), muted: new Color().fromHEX('#9AA0D6'),
    card: new Color().fromHEX('#262A50'), line: new Color().fromHEX('#33386A'), outline: new Color().fromHEX('#5A5F94'),
    yellow: new Color().fromHEX('#FFD23F'), blue: new Color().fromHEX('#3D7BFF'), red: new Color().fromHEX('#F0384B'),
    teal: new Color().fromHEX('#22C9B5'), white: new Color(255, 255, 255, 255), dark: new Color().fromHEX('#15172B'),
};

/** Level 1 tiers (user, 2026-11-22). */
interface Tier { colors: number; side: number; equal: boolean; edge: number }
const TIERS: { from: number; tier: Tier }[] = [
    { from: 0, tier: { colors: 3, side: 2, equal: true, edge: 2 } },
    { from: 5, tier: { colors: 3, side: 3, equal: true, edge: 2 } },
    { from: 12, tier: { colors: 3, side: 3, equal: false, edge: 2 } },
    { from: 19, tier: { colors: 4, side: 3, equal: false, edge: 3 } },
    { from: 30, tier: { colors: 4, side: 4, equal: false, edge: 3 } },
    { from: 45, tier: { colors: 5, side: 4, equal: false, edge: 3 } },
    { from: 65, tier: { colors: 5, side: 5, equal: false, edge: 4 } },
    { from: 90, tier: { colors: 5, side: 6, equal: false, edge: 4 } },
];
function tierIndex(score: number): number {
    let i = 0;
    TIERS.forEach((t, k) => { if (score >= t.from) i = k; });
    return i;
}
/** Level 2 tiers (user, 2026-11-22): side segments and shrink speed (x base speed). Top/bottom always 2 segments. */
const L2_TIERS: { from: number; side: number; speed: number }[] = [
    { from: 120, side: 2, speed: 1.0 },
    { from: 136, side: 2, speed: 1.3 },          // +30 %
    { from: 151, side: 3, speed: 1.3 * 1.1 },    // +10 % more
];
function l2Tier(score: number): { from: number; side: number; speed: number } {
    let t = L2_TIERS[0];
    for (const x of L2_TIERS) if (score >= x.from) t = x;
    return t;
}
function colorsFor(score: number): number { return score >= T.level2At ? 5 : TIERS[tierIndex(score)].tier.colors; }

const STRINGS = {
    vi: {
        title: 'BÓNG ĐỔI MÀU', subtitle: 'Chạm đúng màu của bóng', tapToStart: 'Chạm để bắt đầu', best: 'Kỷ lục: {score}',
        levelUp: 'Cấp độ cao!', tierUp: 'Lên trình',
        tutTitle: 'Cách chơi', tut1: 'Chạm màn hình để bóng nảy lên', tut2: 'Chạm vào đoạn CÙNG MÀU với bóng', tut3: 'Chạm sai màu là thua',
        roundScore: 'Điểm ván này', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục: {score}', rank: 'Hạng tạm thời: #{rank}',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        title: 'COLOR BOUNCE', subtitle: 'Touch the colour of the ball', tapToStart: 'Tap to start', best: 'Best: {score}',
        levelUp: 'Level up!', tierUp: 'Level up',
        tutTitle: 'How to play', tut1: 'Tap the screen to bounce', tut2: 'Hit the bar of the SAME COLOUR as the ball', tut3: 'Wrong colour = game over',
        roundScore: 'This round', newBest: 'New best!', bestLine: 'Best: {score}', rank: 'Temporary rank: #{rank}',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['bounce', 'score_0', 'score_1', 'score_2', 'score_3', 'score_4', 'wrong', 'levelup', 'button', 'star', 'star_in'] as const;
type SoundName = typeof SOUNDS[number];

/** Drives BallJump.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game03BallJumpTicker')
export class Game03BallJumpTicker extends Component {
    owner: BallJump | null = null;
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
/** Game fonts (own copies in this bundle, SIL OFL), loaded in start():
 *  num  = Fredoka SemiBold (Latin only): score, "+1", English title "COLOR BOUNCE" – same look as the design
 *  text = M PLUS Rounded 1c Bold (Latin + Vietnamese): every translated sentence and the Vietnamese title (Fredoka has no Đ, Ổ) */
const FONTS: { num: TTFFont | null; text: TTFFont | null } = { num: null, text: null };
function applyFont(l: Label, num: boolean): void {
    const f = num ? FONTS.num : FONTS.text;
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }
}
function makeText(parent: Node, s: string, size: number, col: Color, width = 0, num = false): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, num);
    l.fontSize = size; l.lineHeight = Math.round(size * 1.25);
    l.color = col;
    l.horizontalAlign = HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    // fixed-width text: choose the overflow mode and width BEFORE the string, otherwise the label first shrinks
    // its node to a (mis-measured) text width and then wraps every word on its own line
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    }
    l.string = s;
    return l;
}
function rand(n: number): number { return Math.floor(Math.random() * n); }

/** DEV ONLY (browser Preview): `?ballStart=120` starts every round at that score, to test a tier or level 2
 *  without playing up to it. Ignored on native builds (no `location`). Scores of such rounds still go to Core. */
function devStartScore(): number {
    try {
        if (typeof location === 'undefined') return 0;
        const v = parseInt(new URLSearchParams(location.search).get('ballStart') ?? '', 10);
        return Number.isFinite(v) && v > 0 ? Math.min(v, 9999) : 0;
    } catch { return 0; }
}

type Side = -1 | 1;              // -1 = left, 1 = right
type EdgeId = 'L' | 'R' | 'T' | 'B';
const EDGES: EdgeId[] = ['L', 'R', 'T', 'B'];
/** One colour segment: palette index c, range [a, b] along the edge (0 = bottom / left end). */
interface Seg { c: number; a: number; b: number }
/** Level 2: the matching segment idx shrinks from [a0, b0] to l2MinMatch, keeping its low end (anchor -1) or high end (1). */
interface Shrink { idx: number; anchor: Side; a0: number; b0: number; t: number; dur: number }
interface Edge { segs: Seg[]; shrink: Shrink | null }
type Phase = 'loading' | 'ready' | 'playing' | 'dying' | 'result';

// ---------------------------------------------------------------- the game

export class BallJump implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game03BallJumpTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};

    // inner field (where the ball moves), root coordinates
    private xL = 0; private xR = 0; private yB = 0; private yT = 0;
    private discY = 0; private startY = 0;

    // nodes
    private bg!: Graphics;
    private scoreLabel!: Label;
    private ballNode!: Node;
    private ballG!: Graphics;
    private arrowG!: Graphics;
    private trailG!: Graphics;
    private trail: { x: number; y: number }[] = [];   // recent ball positions (dotted trail behind the ball)
    private trailT = 0;
    private fx!: Node;
    private hintNode: Node | null = null;
    private tutorialNode: Node | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private score = 0;
    private taps = 0;
    private playedMs = 0;
    private time = 0;
    private bx = 0; private by = 0; private vy = 0;
    private dir: Side = 1;
    private ball = 0;                         // palette index of the ball colour
    private edges: Record<EdgeId, Edge> = { L: { segs: [], shrink: null }, R: { segs: [], shrink: null }, T: { segs: [], shrink: null }, B: { segs: [], shrink: null } };
    private colorTimer = -1;                  // > 0: colour change pending
    private vMode: 'none' | 'up' | 'down' = 'none';   // straight bounce after the bottom / top edge
    private vTimer = 0;
    private pendingDir: Side = 1;
    private dyingT = 0;
    // lucky star
    private starNode!: Node;
    private starG!: Graphics;
    private starOp!: UIOpacity;
    private star: { x: number; y: number; c: number; t: number } | null = null;
    private starPts = 0;                      // edge points counted towards the next star
    private starsCaught = 0;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game03BallJumpTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            applyFont(this.scoreLabel, true);
            if (this.phase === 'loading') this.toReady();
        });
    }
    pause(): void { this.paused = true; }
    resume(): void { this.paused = false; }
    restart(): void { this.paused = false; this.toReady(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        if (this.phase === 'ready') { this.showHint(); if (this.tutorialNode) this.showTutorial(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
    }
    destroy(): void { this.ticker.owner = null; }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const jobs = SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }));
        return Promise.all(jobs).then(() => undefined);
    }

    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const one = (path: string) => new Promise<TTFFont | null>((res) => {
            b.load(path, TTFFont, (err: Error | null, f: TTFFont) => res(err ? null : f));
        });
        return Promise.all([one('fonts/Fredoka-SemiBold'), one('fonts/MPLUSRounded1c-Bold')]).then(([num, text]) => {
            FONTS.num = num; FONTS.text = text;
        });
    }

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        // full screen (user, 2026-11-22): bars at the screen edges, only the notch / home indicator kept free.
        // Core's pause button is drawn over the top-left corner of the field.
        const topOuter = H / 2 - inset.top;
        const bottomOuter = -H / 2 + inset.bottom;
        this.xL = -W / 2 + inset.left + T.edge * U;
        this.xR = W / 2 - inset.right - T.edge * U;
        this.yT = topOuter - T.edge * U;
        this.yB = bottomOuter + T.edge * U;
        const fh = this.yT - this.yB;
        this.discY = this.yB + fh * 0.6;
        this.startY = this.yB + fh * 0.3;

        const root = this.ctx.root;
        this.bg = makeNode('bg', root, W, H).addComponent(Graphics);
        this.scoreLabel = makeText(root, '0', Math.round(92 * U), C.text, 0, true);
        this.scoreLabel.node.setPosition(0, this.discY);
        this.fx = makeNode('fx', root, W, H);
        this.trailG = makeNode('trail', root, W, H).addComponent(Graphics);
        this.starNode = makeNode('star', root, T.starR * 3 * U, T.starR * 3 * U);
        this.starG = this.starNode.addComponent(Graphics);
        this.starOp = this.starNode.addComponent(UIOpacity);   // hidden with opacity, never node.active
        this.starOp.opacity = 0;
        this.ballNode = makeNode('ball', root, T.ballR * 2 * U, T.ballR * 2 * U);
        this.ballG = this.ballNode.addComponent(Graphics);
        this.arrowG = makeNode('arrow', root, 40 * U, 30 * U).addComponent(Graphics);

        // whole-screen tap catcher (Core's pause button sits above the game and swallows its own taps)
        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => this.onTap());
    }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    // ---------------------------------------------------------------- states

    private toReady(): void {
        this.phase = 'ready';
        this.overlay?.destroy(); this.overlay = null;
        this.fx.destroyAllChildren();
        this.score = devStartScore(); this.taps = 0; this.playedMs = 0; this.time = 0;
        this.bx = 0; this.by = this.startY; this.vy = 0;
        this.dir = Math.random() < 0.5 ? -1 : 1;
        this.vMode = 'none'; this.colorTimer = -1;
        this.trail = []; this.trailT = 0;
        this.clearStar(); this.starPts = 0; this.starsCaught = 0;
        shufflePalette();
        this.ball = rand(colorsFor(this.score));
        this.regenerateEdges();
        this.scoreLabel.string = String(this.score);
        this.ballNode.active = true;
        this.ballNode.setScale(1, 1, 1);
        this.drawBall();
        this.showHint();
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) this.showTutorial();
        this.draw();
    }

    private showHint(): void {
        this.hintNode?.destroy();
        const n = makeNode('hint', this.ctx.root);
        const U = this.U;
        const fh = this.yT - this.yB;
        // Vietnamese title uses the text font: Fredoka has no Đ, Ổ (user 2026-12-28)
        makeText(n, this.ctx.t('title'), Math.round(34 * U), C.white, 0, this.ctx.info.lang !== 'vi').node.setPosition(0, this.yB + fh * 0.9);
        makeText(n, this.ctx.t('subtitle'), Math.round(15 * U), C.muted).node.setPosition(0, this.yB + fh * 0.9 - 40 * U);
        makeText(n, this.ctx.t('tapToStart'), Math.round(20 * U), C.white).node.setPosition(0, this.startY - 70 * U);
        makeText(n, this.ctx.t('best', { score: this.ctx.info.bestScore }), Math.round(15 * U), C.muted).node.setPosition(0, this.startY - 100 * U);
        this.hintNode = n;
    }

    /** First-time tutorial: 3 short lines, tap anywhere to start. */
    private showTutorial(): void {
        this.tutorialNode?.destroy();
        const { U, W, H } = this;
        const n = makeNode('tutorial', this.ctx.root);
        const g = makeNode('dim', n, W, H).addComponent(Graphics);
        g.fillColor = new Color(12, 13, 28, 200); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const cy = (this.yT + this.yB) / 2;
        makeText(n, this.ctx.t('tutTitle'), Math.round(30 * U), C.white).node.setPosition(0, cy + 230 * U);
        // 1. tap
        g.strokeColor = new Color(255, 255, 255, 90); g.lineWidth = 3 * U; g.circle(0, cy + 150 * U, 30 * U); g.stroke();
        g.fillColor = new Color(255, 255, 255, 230); g.circle(0, cy + 150 * U, 18 * U); g.fill();
        makeText(n, this.ctx.t('tut1'), Math.round(16 * U), C.white, W - 40 * U).node.setPosition(0, cy + 95 * U);
        // 2. right colour / 3. wrong colour
        const sample = (y: number, bar: Color, ok: boolean) => {
            this.drawBallAt(g, -55 * U, y, PALETTE[0]);
            g.strokeColor = C.white; g.lineWidth = 4 * U;
            g.moveTo(-25 * U, y); g.lineTo(-2 * U, y); g.stroke();
            g.moveTo(-10 * U, y + 7 * U); g.lineTo(-2 * U, y); g.lineTo(-10 * U, y - 7 * U); g.stroke();
            g.fillColor = bar; g.roundRect(18 * U, y - 28 * U, 16 * U, 56 * U, 5 * U); g.fill();
            g.lineWidth = 5 * U;
            if (ok) {
                g.strokeColor = C.teal;
                g.moveTo(52 * U, y); g.lineTo(60 * U, y - 9 * U); g.lineTo(76 * U, y + 10 * U); g.stroke();
            } else {
                g.strokeColor = C.red;
                g.moveTo(52 * U, y + 9 * U); g.lineTo(70 * U, y - 9 * U); g.stroke();
                g.moveTo(52 * U, y - 9 * U); g.lineTo(70 * U, y + 9 * U); g.stroke();
            }
        };
        sample(cy + 25 * U, PALETTE[0], true);
        makeText(n, this.ctx.t('tut2'), Math.round(16 * U), C.white, W - 40 * U).node.setPosition(0, cy - 25 * U);
        sample(cy - 95 * U, PALETTE[1], false);
        makeText(n, this.ctx.t('tut3'), Math.round(16 * U), C.white, W - 40 * U).node.setPosition(0, cy - 145 * U);
        makeText(n, this.ctx.t('tapToStart'), Math.round(18 * U), C.muted).node.setPosition(0, cy - 230 * U);
        this.tutorialNode = n;
    }

    private onTap(): void {
        if (this.paused) return;
        if (this.phase === 'ready') {
            if (this.tutorialNode) {
                this.tutorialNode.destroy(); this.tutorialNode = null;
                this.ctx.storage.set(KEY_TUTORIAL, true);
            }
            this.phase = 'playing';
            this.hintNode?.destroy(); this.hintNode = null;
            this.ctx.roundStarted();
        }
        if (this.phase !== 'playing') return;
        this.taps++;
        this.vy = T.jumpVy * this.U;
        this.play('bounce');
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        const U = this.U;
        this.time += dt;
        if (this.phase === 'ready') {
            this.by = this.startY + Math.sin(this.time * 4) * 8 * U;
        } else if (this.phase === 'playing') {
            this.playedMs += dt * 1000;
            this.updateShrink(dt);
            if (this.colorTimer > 0) {
                this.colorTimer -= dt;
                if (this.colorTimer <= 0) this.changeColor();
            }
            this.vy = Math.max(-T.maxFall * U, this.vy - T.gravity * U * dt);
            this.by += this.vy * dt;
            if (this.vMode === 'none') this.bx += this.dir * T.speedX * U * dt;
            else if (this.vMode === 'up' && this.vy <= 0) this.endStraight();
            else if (this.vMode === 'down') { this.vTimer -= dt; if (this.vTimer <= 0) this.endStraight(); }
            this.checkEdges();
            if (this.phase === 'playing') this.updateStar(dt);
        } else if (this.phase === 'dying') {
            this.dyingT += dt;
            if (this.dyingT >= T.deathDelay) this.endRound();
        }
        this.ballNode.setPosition(this.bx, this.by);
        this.updateTrail(dt);
        this.drawArrow();
        this.draw();
    }

    // ---------------------------------------------------------------- touching the edges

    /** Colour under the ball's centre projected on that edge (segments cover the edge with no holes). */
    private colorAt(id: EdgeId): number {
        const p = id === 'L' || id === 'R' ? this.by - this.yB : this.bx - this.xL;
        const segs = this.edges[id].segs;
        for (const s of segs) if (p <= s.b) return s.c;
        return segs[segs.length - 1].c;
    }

    private checkEdges(): void {
        const r = T.ballR * this.U;
        let side: EdgeId | null = null;
        let tb: EdgeId | null = null;
        if (this.vMode === 'none') {
            if (this.dir === 1 && this.bx + r >= this.xR) side = 'R';
            else if (this.dir === -1 && this.bx - r <= this.xL) side = 'L';
        }
        if (this.vy < 0 && this.by - r <= this.yB) tb = 'B';
        else if (this.vy > 0 && this.by + r >= this.yT) tb = 'T';
        if (!side && !tb) return;
        // two edges at once (corner): BOTH must be the ball's colour (user, 2026-11-22)
        const wrong = [side, tb].find((e) => e && this.colorAt(e) !== this.ball);
        if (wrong && !this.ctx.info.devMode) { this.die(wrong); return; }      // developer mode: any colour is fine
        if (side) {
            this.bx = side === 'R' ? this.xR - r : this.xL + r;
            this.dir = (side === 'R' ? -1 : 1) as Side;
        }
        if (tb === 'B') {
            this.by = this.yB + r;
            this.vy = T.bounceVy * this.U;
            this.startStraight('up');
        } else if (tb === 'T') {
            this.by = this.yT - r;
            this.vy = -T.topPushVy * this.U;
            this.startStraight('down');
        }
        this.onCorrect(side ?? tb!);
    }

    /** Straight bounce: no sideways move; then fly to the FARTHER wall (ball on the right half -> left). */
    private startStraight(mode: 'up' | 'down'): void {
        this.vMode = mode;
        this.vTimer = T.topBeat;
        this.pendingDir = this.bx > 0 ? -1 : 1;
    }
    private endStraight(): void {
        this.vMode = 'none';
        this.dir = this.pendingDir;
    }

    private onCorrect(at: EdgeId): void {
        this.addPoints(1);
        this.play(`score_${this.score % 5}` as SoundName);
        this.popPlus(at);
        this.colorTimer = T.colorDelay;           // another touch within 0.2 s simply restarts the timer
        if (!this.star && ++this.starPts >= T.starEvery) this.spawnStar();
    }

    /** Adds points, bumps the score and shows "Level up" / tier text when a boundary is crossed (+2 can jump one). */
    private addPoints(n: number): void {
        const prev = this.score;
        this.score += n;
        this.scoreLabel.string = String(this.score);
        this.scoreLabel.node.setScale(1.15, 1.15, 1);
        tween(this.scoreLabel.node).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
        const crossed = (from: number) => prev < from && this.score >= from;
        if (crossed(T.level2At)) this.showLevelUp();
        else if (this.score < T.level2At ? TIERS.some((t) => t.from > 0 && crossed(t.from))
            : L2_TIERS.some((t) => t.from > T.level2At && crossed(t.from))) this.showTierUp();
    }

    // ---------------------------------------------------------------- lucky star

    private spawnStar(): void {
        const U = this.U;
        const m = T.starMargin * U;
        const discR = (88 + T.starR) * U;
        let x = 0, y = 0;
        for (let i = 0; i < 40; i++) {
            x = this.xL + m + Math.random() * (this.xR - this.xL - 2 * m);
            y = this.yB + m + Math.random() * (this.yT - this.yB - 2 * m);
            const farBall = (x - this.bx) ** 2 + (y - this.by) ** 2 >= (T.starFromBall * U) ** 2;
            const offDisc = x * x + (y - this.discY) ** 2 >= discR * discR;   // not over the big score
            if (farBall && offDisc) break;
        }
        this.star = { x, y, c: rand(colorsFor(this.score)), t: 0 };
        const g = this.starG;
        g.clear();
        const R = T.starR * U;
        const col = PALETTE[this.star.c];
        g.fillColor = new Color(col.r, col.g, col.b, 60); g.circle(0, 0, R * 1.45); g.fill();     // soft glow
        const pts: [number, number][] = [];
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5;
            const r = i % 2 ? R * 0.46 : R;
            pts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        g.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
        g.close();
        g.fillColor = col; g.fill();
        g.strokeColor = C.white; g.lineWidth = 3 * U; g.lineJoin = Graphics.LineJoin.ROUND; g.stroke();
        this.starNode.setPosition(x, y);
        this.starNode.setScale(0.2, 0.2, 1);
        this.starOp.opacity = 255;
        tween(this.starNode).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.play('star_in');
    }

    private updateStar(dt: number): void {
        const st = this.star;
        if (!st) return;
        st.t += dt;
        if (st.t >= T.starLife) { this.clearStar(); return; }
        this.starNode.angle = Math.sin(st.t * 3) * 12;
        const left = T.starLife - st.t;
        this.starOp.opacity = left < T.starBlink && Math.floor(st.t * 8) % 2 === 0 ? 70 : 255;
        const hit = (T.ballR + T.starR * T.starHit) * this.U;
        if ((this.bx - st.x) ** 2 + (this.by - st.y) ** 2 > hit * hit) return;
        if (st.c !== this.ball && !this.ctx.info.devMode) { this.die(); return; }   // wrong colour: like a wrong bar
        this.catchStar();
    }

    private catchStar(): void {
        const st = this.star!;
        const U = this.U;
        this.addPoints(T.starPoints);
        this.starsCaught++;
        this.play('star');
        const l = makeText(this.fx, '+' + T.starPoints, Math.round(34 * U), PALETTE[st.c], 0, true);
        l.enableOutline = true; l.outlineColor = C.white; l.outlineWidth = 3 * U;
        l.node.setPosition(st.x, st.y + 30 * U);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.6, { position: new Vec3(0, 40 * U, 0) }).start();
        tween(op).delay(0.3).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
        // sparkles
        for (let i = 0; i < 10; i++) {
            const n = makeNode('spark', this.fx, 8 * U, 8 * U);
            const g = n.addComponent(Graphics);
            g.fillColor = i % 2 ? C.white : PALETTE[st.c]; g.circle(0, 0, (2 + Math.random() * 2.5) * U); g.fill();
            n.setPosition(st.x, st.y);
            const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4, d = (40 + Math.random() * 30) * U;
            const sop = n.addComponent(UIOpacity);
            tween(n).to(0.45, { position: new Vec3(st.x + Math.cos(a) * d, st.y + Math.sin(a) * d, 0) }, { easing: 'quadOut' }).start();
            tween(sop).delay(0.2).to(0.25, { opacity: 0 }).call(() => n.destroy()).start();
        }
        this.clearStar();
    }

    /** Star gone (caught, timed out or new round): the count towards the next one starts again from 0. */
    private clearStar(): void {
        this.star = null;
        this.starPts = 0;
        if (this.starOp) this.starOp.opacity = 0;
    }

    /** Level 1 tier up (user, 2026-11-22): simple "Lên trình" / "Level up", drifts up and fades in 0.5 s. */
    private showTierUp(): void {
        const U = this.U;
        const l = makeText(this.fx, this.ctx.t('tierUp'), Math.round(26 * U), C.white);
        const y = this.discY + 120 * U;
        l.node.setPosition(0, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).to(T.levelUpShow, { position: new Vec3(0, y + 28 * U, 0) }, { easing: 'quadOut' }).start();
        tween(op).delay(T.levelUpShow * 0.3).to(T.levelUpShow * 0.7, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    /** New ball colour (never the same) + every edge re-coloured so the next edge always has it. */
    private changeColor(): void {
        const n = colorsFor(this.score);
        let c = rand(n);
        if (n > 1) while (c === this.ball) c = rand(n);
        this.ball = c;
        this.regenerateEdges();
        this.drawBall();
        this.ballNode.setScale(1.25, 1.25, 1);
        tween(this.ballNode).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
    }

    // ---------------------------------------------------------------- segment generation

    private sideLen(): number { return this.yT - this.yB; }
    private tbLen(): number { return this.xR - this.xL; }

    /** Re-roll every edge until no corner joins two segments of the same colour (user, 2026-11-22: an L-shaped
     *  block of one colour around a corner made an easy farming spot). With 3–5 colours this succeeds in a few tries. */
    private regenerateEdges(): void {
        for (let i = 0; i < 200; i++) {
            this.rollEdges();
            if (this.cornersOk()) return;
        }
    }

    /** Colours touching a corner at one end of an edge: the end segment, plus its neighbour while the end segment
     *  is a level 2 filler still shorter than a normal segment (it grows from zero). */
    private endColors(id: EdgeId, high: boolean): number[] {
        const segs = this.edges[id].segs;
        const i = high ? segs.length - 1 : 0;
        const out = [segs[i].c];
        const j = high ? i - 1 : 1;
        if (segs[j] && segs[i].b - segs[i].a < T.minSeg * this.U) out.push(segs[j].c);
        return out;
    }
    private cornersOk(): boolean {
        const pairs: [EdgeId, boolean, EdgeId, boolean][] = [
            ['L', false, 'B', false],   // bottom-left
            ['L', true, 'T', false],    // top-left
            ['R', false, 'B', true],    // bottom-right
            ['R', true, 'T', true],     // top-right
        ];
        return pairs.every(([a, ah, b, bh]) => {
            const ca = this.endColors(a, ah), cb = this.endColors(b, bh);
            return !ca.some((c) => cb.includes(c));
        });
    }

    private rollEdges(): void {
        const level2 = this.score >= T.level2At;
        const tier = TIERS[tierIndex(this.score)].tier;
        const ncol = colorsFor(this.score);
        for (const id of EDGES) {
            const isSide = id === 'L' || id === 'R';
            const len = isSide ? this.sideLen() : this.tbLen();
            const min = (isSide ? T.minSeg : T.minEdgeSeg) * this.U;
            this.edges[id] = level2
                ? this.genLevel2(isSide ? l2Tier(this.score).side : 2, len, min, ncol)
                : this.genLevel1(isSide ? tier.side : tier.edge, len, min, ncol, isSide && tier.equal, isSide);
        }
    }

    /** n lengths summing to len, each >= min (equal or random). */
    private lengths(n: number, len: number, min: number, equal: boolean): number[] {
        if (equal || n * min >= len) return Array.from({ length: n }, () => len / n);
        const w = Array.from({ length: n }, () => 0.25 + Math.random() * 1.5);
        const sum = w.reduce((s, x) => s + x, 0);
        const extra = len - n * min;
        return w.map((x) => min + (extra * x) / sum);
    }

    /** Colours: matching indexes get the ball colour, the others a random other colour, never like their left neighbour. */
    private colorsList(n: number, ncol: number, match: number[]): number[] {
        const out: number[] = [];
        for (let i = 0; i < n; i++) {
            if (match.includes(i)) { out.push(this.ball); continue; }
            const choices: number[] = [];
            for (let c = 0; c < ncol; c++) if (c !== this.ball && c !== out[i - 1]) choices.push(c);
            out.push(choices.length ? choices[rand(choices.length)] : (this.ball + 1) % ncol);
        }
        return out;
    }

    private toSegs(lens: number[], cols: number[]): Seg[] {
        let p = 0;
        return lens.map((l, i) => { const s = { c: cols[i], a: p, b: p + l }; p += l; return s; });
    }

    private genLevel1(n: number, len: number, min: number, ncol: number, equal: boolean, isSide: boolean): Edge {
        let lens = this.lengths(n, len, min, equal);
        // top/bottom with only 2 segments: 7:3 so the bottom edge is not an easy 50/50 refuge
        if (!isSide && n === 2) lens = Math.random() < 0.5 ? [len * T.tbSplit, len * (1 - T.tbSplit)] : [len * (1 - T.tbSplit), len * T.tbSplit];
        const m = rand(n);
        const match = [m];
        // side walls: a short matching segment gets a second one (top/bottom: always exactly 1)
        if (isSide && n >= 3 && lens[m] <= T.secondMatchMax * this.U) {
            let cand = Array.from({ length: n }, (_, i) => i).filter((i) => Math.abs(i - m) > 1);
            if (!cand.length) cand = Array.from({ length: n }, (_, i) => i).filter((i) => i !== m);
            match.push(cand[rand(cand.length)]);
        }
        return { segs: this.toSegs(lens, this.colorsList(n, ncol, match)), shrink: null };
    }

    /** Level 2: 1 matching segment (the longest, so it starts big) that shrinks towards one random end. */
    private genLevel2(n: number, len: number, min: number, ncol: number): Edge {
        const lens = this.lengths(n, len, min, false);
        let m = 0;
        lens.forEach((l, i) => { if (l > lens[m]) m = i; });
        const cols = this.colorsList(n, ncol, [m]);
        let segs = this.toSegs(lens, cols);
        const anchor: Side = Math.random() < 0.5 ? -1 : 1;
        // the freed space goes to the neighbour on that side; at the very end of the edge a wrong-coloured
        // filler grows from zero length, so the direction can be random even with only 2 segments
        const other = (c0: number) => { const ch: number[] = []; for (let c = 0; c < ncol; c++) if (c !== this.ball && c !== c0) ch.push(c); return ch[rand(ch.length)]; };
        if (anchor === -1 && m === n - 1) segs.push({ c: other(-1), a: len, b: len });
        if (anchor === 1 && m === 0) { segs = [{ c: other(-1), a: 0, b: 0 }, ...segs]; m = 1; }
        const s = segs[m];
        const dur = T.shrinkBase / l2Tier(this.score).speed;
        return { segs, shrink: { idx: m, anchor, a0: s.a, b0: s.b, t: 0, dur } };
    }

    private updateShrink(dt: number): void {
        const minLen = T.l2MinMatch * this.U;
        for (const id of EDGES) {
            const e = this.edges[id];
            const sh = e.shrink;
            if (!sh) continue;
            sh.t = Math.min(sh.dur, sh.t + dt);
            const l0 = sh.b0 - sh.a0;
            const l = l0 <= minLen ? l0 : l0 + (minLen - l0) * (sh.t / sh.dur);
            const s = e.segs[sh.idx];
            if (sh.anchor === -1) { s.b = sh.a0 + l; e.segs[sh.idx + 1].a = s.b; }
            else { s.a = sh.b0 - l; e.segs[sh.idx - 1].b = s.a; }
        }
    }

    // ---------------------------------------------------------------- effects

    private popPlus(at: EdgeId): void {
        const U = this.U;
        const l = makeText(this.fx, '+1', Math.round(28 * U), C.yellow, 0, true);
        const off = 34 * U;
        const x = at === 'L' ? this.bx + off : at === 'R' ? this.bx - off : this.bx + off;
        const y = at === 'T' ? this.by - off : at === 'B' ? this.by + off : this.by + off;
        l.node.setPosition(x, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.5, { position: new Vec3(0, 30 * U, 0) }).start();
        tween(op).delay(0.2).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
        // ring at the contact point
        const ring = makeNode('ring', this.fx, 80 * U, 80 * U);
        ring.setPosition(this.bx, this.by);
        const g = ring.addComponent(Graphics);
        g.strokeColor = PALETTE[this.ball]; g.lineWidth = 3 * U; g.circle(0, 0, 22 * U); g.stroke();
        const rop = ring.addComponent(UIOpacity);
        tween(ring).to(0.3, { scale: new Vec3(1.8, 1.8, 1) }).start();
        tween(rop).to(0.3, { opacity: 0 }).call(() => ring.destroy()).start();
    }

    private showLevelUp(): void {
        const U = this.U;
        this.play('levelup');
        const l = makeText(this.fx, this.ctx.t('levelUp'), Math.round(46 * U), C.yellow);
        l.node.setPosition(0, this.yB + (this.yT - this.yB) * 0.82);
        l.node.setScale(0.6, 0.6, 1);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).to(T.levelUpShow * 0.4, { scale: new Vec3(1.15, 1.15, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(T.levelUpShow * 0.5).to(T.levelUpShow * 0.5, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    // ---------------------------------------------------------------- death & result

    private die(_at?: EdgeId): void {
        this.phase = 'dying';
        this.dyingT = 0;
        this.colorTimer = -1;
        this.play('wrong');
        const { U, W, H } = this;
        this.ballNode.active = false;
        // ball shatters: big shards + small sparks, flying further (user 2026-11-22: stronger)
        const shard = (size: number, dist: number, life: number, white: boolean, k: number, count: number) => {
            const s = size * U;
            const n = makeNode('shard', this.fx, s, s);
            const g = n.addComponent(Graphics);
            g.fillColor = white ? C.white : PALETTE[this.ball];
            if (Math.random() < 0.5) g.rect(-s / 2, -s / 2, s, s);
            else { g.moveTo(-s / 2, -s / 2); g.lineTo(s / 2, -s / 3); g.lineTo(0, s / 2); g.close(); }
            g.fill();
            if (!white) { g.strokeColor = C.white; g.lineWidth = 2 * U; g.stroke(); }
            n.setPosition(this.bx, this.by);
            const a = (Math.PI * 2 * k) / count + Math.random() * 0.6;
            const d = dist * U;
            const op = n.addComponent(UIOpacity);
            tween(n).to(life, { position: new Vec3(this.bx + Math.cos(a) * d, this.by + Math.sin(a) * d - 30 * U), angle: (Math.random() - 0.5) * 720 }, { easing: 'quadOut' }).start();
            tween(op).delay(life * 0.55).to(life * 0.45, { opacity: 0 }).call(() => n.destroy()).start();
        };
        for (let i = 0; i < 18; i++) shard(7 + Math.random() * 9, 50 + Math.random() * 80, 0.75, false, i, 18);
        for (let i = 0; i < 14; i++) shard(3 + Math.random() * 3, 70 + Math.random() * 90, 0.6, true, i, 14);
        // shock ring in the ball colour
        const ring = makeNode('ring', this.fx, 80 * U, 80 * U);
        ring.setPosition(this.bx, this.by);
        const rg = ring.addComponent(Graphics);
        rg.strokeColor = PALETTE[this.ball]; rg.lineWidth = 5 * U; rg.circle(0, 0, 20 * U); rg.stroke();
        const rop = ring.addComponent(UIOpacity);
        tween(ring).to(0.4, { scale: new Vec3(3.2, 3.2, 1) }, { easing: 'quadOut' }).start();
        tween(rop).to(0.4, { opacity: 0 }).call(() => ring.destroy()).start();
        // red flash
        const flash = makeNode('flash', this.fx, W, H);
        const fg = flash.addComponent(Graphics);
        fg.fillColor = new Color(240, 56, 75, 50); fg.rect(-W / 2, -H / 2, W, H); fg.fill();
        // small screen shake
        const root = this.ctx.root;
        const p = root.position.clone();
        tween(root).to(0.04, { position: new Vec3(p.x + 8 * U, p.y) }).to(0.04, { position: new Vec3(p.x - 8 * U, p.y) })
            .to(0.04, { position: new Vec3(p.x + 4 * U, p.y) }).to(0.04, { position: p }).start();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
            extra: { stars: this.starsCaught, level: this.score >= T.level2At ? 2 : 1, tier: this.score >= T.level2At ? L2_TIERS.indexOf(l2Tier(this.score)) + 1 : tierIndex(this.score) + 1 },
        });
        this.showResult(outcome);
    }

    /** Result screen – game style, common layout (score, new best, best, unlock progress, rank, buttons). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);      // block taps to the field
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(12, 13, 28, 190); g.rect(-W / 2, -H / 2, W, H); g.fill();

        const lines: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => lines.push(this.ctx.t('unlocked', { game: name })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) lines.push(this.ctx.t('rank', { rank: o.rank }));
        } else lines.push(this.ctx.t('trialNote'));

        const pw = 318 * U;
        const ph = (250 + lines.length * 30 + (lines.length ? 16 : 0)) * U;
        const cy = (this.yT + this.yB) / 2 + 90 * U;
        g.fillColor = C.card; g.roundRect(-pw / 2, cy - ph / 2, pw, ph, 28 * U); g.fill();
        let y = cy + ph / 2 - 40 * U;
        makeText(ov, this.ctx.t('roundScore'), Math.round(16 * U), C.muted).node.setPosition(0, y);
        y -= 62 * U;
        makeText(ov, String(o.score), Math.round(84 * U), C.white, 0, true).node.setPosition(0, y);
        y -= 62 * U;
        if (o.newBest && !o.trial) {
            const bw = 130 * U, bh = 28 * U;
            g.fillColor = C.yellow; g.roundRect(-bw / 2, y - bh / 2, bw, bh, bh / 2); g.fill();
            makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), C.dark).node.setPosition(0, y);
        }
        y -= 34 * U;
        makeText(ov, this.ctx.t('bestLine', { score: o.best }), Math.round(15 * U), C.muted).node.setPosition(0, y);
        if (lines.length) {
            y -= 24 * U;
            g.fillColor = C.line; g.rect(-pw / 2 + 24 * U, y, pw - 48 * U, 2 * U); g.fill();
            for (const line of lines) {
                y -= 26 * U;
                makeText(ov, line, Math.round(14 * U), C.muted, pw - 40 * U).node.setPosition(0, y);
            }
        }
        const bw = 318 * U, bh = 56 * U;
        const by = cy - ph / 2 - 30 * U - bh / 2;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, bh, true, () => this.ctx.requestTrialAgain(), 'ad')
            : this.button(ov, this.ctx.t('again'), bw, bh, true, () => this.ctx.requestRestart(), 'retry');
        first.setPosition(0, by);
        this.button(ov, this.ctx.t('toMap'), bw, bh, false, () => this.ctx.requestExit(), 'map').setPosition(0, by - bh - 12 * U);
        ov.setScale(0.9, 0.9, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    private button(parent: Node, s: string, w: number, h: number, primary: boolean, onTap: () => void, icon?: BtnIcon): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h);
        const g = n.addComponent(Graphics);
        if (primary) { g.fillColor = C.blue; g.roundRect(-w / 2, -h / 2, w, h, 18 * U); g.fill(); }
        else { g.strokeColor = C.outline; g.lineWidth = 2 * U; g.roundRect(-w / 2, -h / 2, w, h, 18 * U); g.stroke(); }
        const tc = primary ? C.white : C.text;
        const lbl = makeText(n, s, Math.round((primary ? 19 : 18) * U), tc, icon ? 0 : w - 20 * U);
        if (icon) addBtnIcon(lbl, icon, Math.round(20 * U), tc);
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }

    // ---------------------------------------------------------------- drawing

    private drawBallAt(g: Graphics, x: number, y: number, col: Color): void {
        const U = this.U;
        const r = T.ballR * U;
        g.fillColor = col; g.circle(x, y, r); g.fill();
        g.fillColor = new Color(0, 0, 0, 45); g.circle(x + 3 * U, y - 4 * U, r * 0.72); g.fill();
        g.fillColor = col; g.circle(x - 2 * U, y + 2 * U, r * 0.7); g.fill();
        g.strokeColor = C.white; g.lineWidth = 3 * U; g.circle(x, y, r - 1.5 * U); g.stroke();
    }
    private drawBall(): void {
        this.ballG.clear();
        this.drawBallAt(this.ballG, 0, 0, PALETTE[this.ball]);
    }

    /** Dotted trail behind the ball (as in the design): a dot every trailStep s, older dots smaller and fainter. */
    private updateTrail(dt: number): void {
        const g = this.trailG;
        g.clear();
        if (this.phase !== 'playing') { if (this.phase !== 'dying') this.trail = []; return; }
        this.trailT += dt;
        if (this.trailT >= T.trailStep) {
            this.trailT = 0;
            this.trail.unshift({ x: this.bx, y: this.by });
            if (this.trail.length > T.trailDots) this.trail.pop();
        }
        const U = this.U;
        const minGap = (T.ballR + 4) * U;          // no dot hidden under the ball
        this.trail.forEach((p, i) => {
            if ((p.x - this.bx) ** 2 + (p.y - this.by) ** 2 < minGap * minGap) return;
            const k = 1 - i / T.trailDots;
            g.fillColor = new Color(255, 255, 255, Math.round(40 + 150 * k));
            g.circle(p.x, p.y, (1.5 + 2 * k) * U);
            g.fill();
        });
    }

    /** Arrow next to the ball while it bounces straight: where it will fly next. */
    private drawArrow(): void {
        const g = this.arrowG;
        g.clear();
        const ready = this.phase === 'ready';      // start screen: show which way the first flight goes
        if (!ready && (this.phase !== 'playing' || this.vMode === 'none')) return;
        const U = this.U;
        const d = ready ? this.dir : this.pendingDir;
        const nudge = ready ? (Math.sin(this.time * 6) * 0.5 + 0.5) * 6 * U : 0;
        const x = this.bx + d * ((T.ballR + 14) * U + nudge), y = this.by;
        g.strokeColor = C.white; g.lineWidth = 4 * U;
        g.moveTo(x - d * 10 * U, y); g.lineTo(x + d * 10 * U, y); g.stroke();
        g.moveTo(x + d * 3 * U, y + 7 * U); g.lineTo(x + d * 11 * U, y); g.lineTo(x + d * 3 * U, y - 7 * U); g.stroke();
    }

    private draw(): void {
        const g = this.bg;
        const { U, W, H } = this;
        const e = T.edge * U, gap = T.gap * U, rad = 5 * U;
        g.clear();
        g.fillColor = C.bg; g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = C.field; g.rect(this.xL, this.yB, this.xR - this.xL, this.yT - this.yB); g.fill();
        // score disc
        g.fillColor = C.disc; g.circle(0, this.discY, 88 * U); g.fill();
        // colour segments
        for (const id of EDGES) {
            for (const s of this.edges[id].segs) {
                const len = s.b - s.a - gap;
                if (len <= 1) continue;
                g.fillColor = PALETTE[s.c];
                if (id === 'L') g.roundRect(this.xL - e, this.yB + s.a + gap / 2, e, len, rad);
                else if (id === 'R') g.roundRect(this.xR, this.yB + s.a + gap / 2, e, len, rad);
                else if (id === 'T') g.roundRect(this.xL + s.a + gap / 2, this.yT, len, e, rad);
                else g.roundRect(this.xL + s.a + gap / 2, this.yB - e, len, e, rad);
                g.fill();
            }
        }
        // grey corners (decoration)
        const c = T.corner * U;
        g.fillColor = C.corner;
        for (const [x, y] of [[this.xL - e / 2, this.yB - e / 2], [this.xR + e / 2, this.yB - e / 2], [this.xL - e / 2, this.yT + e / 2], [this.xR + e / 2, this.yT + e / 2]]) {
            g.roundRect(x - c / 2, y - c / 2, c, c, 4 * U); g.fill();
        }
    }
}

registerGame(NS, (ctx) => new BallJump(ctx));
