import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity,
    TTFFont, tween, Vec3, EventTouch, HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import {
    Op, Question, Slot, Tile, Shape, MatchBoard, L2_TIERS, genQuestion, genMatchBoard, shapePoints, evalExact, equalsInt, exprText,
} from './MathGen';
const { ccclass } = _decorator;

/**
 * game-12 – Làm Toán / Quick Math. See GAME-DESIGN.md next to this folder;
 * design canvas https://claude.ai/artifact/F1xNUjXvbzejckS6TVFGmx (user approved 2026-11-28).
 *
 * Level 1 (questions 1–70): tap number and operator tiles to build a correct equation. Two question kinds mixed at
 * random: A = result given, build the left side; B = first number given + the result or the first operator, pick the
 * rest (operators included). Tiers: easy 10 q · 1 op · 4 s, medium 30 q · 2 ops · 7 s, hard 30 q · 3 ops · 10 s.
 * Level 2 (from question 71): two shuffled columns, link every expression to its answer; no right/wrong feedback while
 * linking ("Còn chỗ sai" only when everything is linked), wrong links are revealed when time is up.
 * Score: correct = +1 + seconds left (rounded up); answered within the first 40 % of the time = +10 "Quá giỏi!".
 * Level 2 board = +1 per pair + seconds left (+10 within 40 %). Only lose when time is up (devMode: never).
 * Order of operations: × ÷ before + −.
 *
 * Fonts (design, notebook look): Sriracha Regular – title (76), tiles (28–32), equation (34–40), clock (40), score (30),
 *   buttons (24–30), stamps (24–52), result score (76); Patrick Hand Regular – labels, hints, captions (15–22).
 *   Own copies in fonts/ (SIL OFL, Latin + Vietnamese subset).
 * Colours: paper #FBF8EF, rules #B9CBE8 / #DCE5F3, margin #E57373, ink blue #1F3A93, red pen #D7263D,
 *   highlighter #FFE45C, green #2E9E5B, pencil #4B5563, main #2F5BD3.
 * Core's pause button sits over the top-left corner (HUD text starts right of ctx.reservedTopLeft).
 * Sizes are design units U: the design is 390 U wide, U = ctx.width / 390.
 *
 * Dev (browser Preview only): ?ltQ=71 (start at question N; 71 = level 2), ?ltTime=0.3 (multiply time limits),
 *   ?ltMode=A|B (only that kind), ?ltShape=hex|tri|sq|circ.
 */
const NS = 'game-12';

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

// ---------------------------------------------------------------- tiers

/** Level 1 (user 2026-11-28; medium/hard times = Claude's proposal, user agreed). */
const L1_TIERS: { count: number; ops: number; time: number; opset: Op[]; key: string; col: string }[] = [
    { count: 10, ops: 1, time: 4, opset: ['+', '−'], key: 'easy', col: '#2E9E5B' },
    { count: 30, ops: 2, time: 7, opset: ['+', '−', '×'], key: 'medium', col: '#E08A00' },
    { count: 30, ops: 3, time: 10, opset: ['+', '−', '×', '÷'], key: 'hard', col: '#D7263D' },
];
const L1_TOTAL = L1_TIERS.reduce((a, t) => a + t.count, 0);   // 70
/** Every time limit (level 1 and 2) x TIME_MUL: +12 % after play-testing (user 2026-11-28), then +20 %
 *  (user 2026-12-04) = 1.344, rounded to 0.5 s. */
const TIME_MUL = 1.12 * 1.2;
function tmul(sec: number): number { return Math.round(sec * TIME_MUL * 2) / 2; }
const BONUS_FRAC = 0.4;     // "Quá giỏi" window (user 2026-11-28: 40 % of the time)
const BONUS = 10;

// ---------------------------------------------------------------- look

const C = {
    paper: new Color().fromHEX('#FBF8EF'), rule: new Color().fromHEX('#B9CBE8'), grid: new Color().fromHEX('#DCE5F3'),
    margin: new Color().fromHEX('#E57373'), ink: new Color().fromHEX('#1F3A93'), red: new Color().fromHEX('#D7263D'),
    hi: new Color().fromHEX('#FFE45C'), green: new Color().fromHEX('#2E9E5B'), greenBg: new Color().fromHEX('#BFE8CC'),
    greenPale: new Color().fromHEX('#E6F4EA'), redPale: new Color().fromHEX('#FDE7EA'), pencil: new Color().fromHEX('#4B5563'),
    pencil2: new Color().fromHEX('#8A8F99'), text: new Color().fromHEX('#3A3A3A'), muted: new Color().fromHEX('#5A6688'),
    doodle: new Color().fromHEX('#8A96B8'), main: new Color().fromHEX('#2F5BD3'), white: new Color(255, 255, 255, 255),
    orange: new Color().fromHEX('#E08A00'), wood: new Color().fromHEX('#FFC93C'), pink: new Color().fromHEX('#F29BA6'),
    tipWood: new Color().fromHEX('#F2D3A6'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * a)); }

const STRINGS = {
    vi: {
        title: 'Làm Toán', sub: 'Chạm số và phép tính cho ra kết quả đúng', best: 'Kỷ lục của bạn',
        play: 'Chơi', howTo: 'Cách chơi', gotIt: 'Hiểu rồi, chơi!', skip: 'Chạm để bỏ qua',
        tut1: 'Có kết quả: chạm số và phép tính cho ra kết quả.',
        tut2: 'Có sẵn một phần: chọn số, phép tính và kết quả cho khớp.',
        tut3: 'Mỗi câu có đồng hồ. Hết giờ là hết ván. Nhân chia trước, cộng trừ sau.',
        tut4: 'Đúng: +1 điểm + số giây còn lại. Trả lời thật nhanh: +10 Quá giỏi!',
        tut5: 'Cấp độ 2: nối mỗi phép tính với đáp án đúng; nối sai thì gỡ ra nối lại.',
        score: 'Điểm', question: 'Câu {n}/{m}', easy: 'Dễ', medium: 'Trung bình', hard: 'Khó',
        level2: 'Cấp độ 2', tierBoard: 'Bậc {t} · Bảng {b}/{m}', tierBoardInf: 'Bậc {t} · Bảng {b}',
        hintA: 'Chạm số và phép tính để ra kết quả', hintB: 'Chọn số, phép tính và kết quả cho khớp',
        colExpr: 'Phép tính', colAns: 'Đáp án',
        great: 'Quá giỏi!', timeUp: 'Hết giờ!', answer: 'Đáp án:', stillWrong: 'Còn chỗ sai, kiểm tra lại nhé!',
        stillWrongSub: 'Chạm ô đã nối để gỡ ra.',
        tierStamp: '{n} phép tính · {s} giây', l2Up: 'LÊN', l2Title: 'CẤP ĐỘ 2!', l2Sub: 'Nối phép tính với đáp án đúng',
        l2Tier: 'Bậc {t}', l2TierSub: '{r} hàng · {s} giây', tapContinue: 'Chạm để tiếp tục',
        roundScore: 'Điểm ván này', newBest: 'Kỷ lục mới!', yourBest: 'Kỷ lục', correct: 'Câu đúng', greats: 'Quá giỏi',
        reached: 'Tới: {where}', whereL1: '{tier} (câu {n}/{m})', whereL2: 'Cấp độ 2 · bậc {t}', pairs: 'Nối đúng {a}/{b} cặp',
        rank: 'Hạng tạm thời: #{r}',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        title: 'Quick Math', sub: 'Tap numbers and operators to make the result', best: 'Your best',
        play: 'Play', howTo: 'How to play', gotIt: 'Got it, play!', skip: 'Tap to skip',
        tut1: 'Result given: tap numbers and operators that make it.',
        tut2: 'Part given: pick numbers, operators and the result so it matches.',
        tut3: 'Every question has a clock. Time up ends the round. × ÷ come before + −.',
        tut4: 'Correct: +1 point + seconds left. Answer really fast: +10 Brilliant!',
        tut5: 'Level 2: link every expression to its answer; unlink and relink if wrong.',
        score: 'Score', question: 'Q {n}/{m}', easy: 'Easy', medium: 'Medium', hard: 'Hard',
        level2: 'Level 2', tierBoard: 'Tier {t} · Board {b}/{m}', tierBoardInf: 'Tier {t} · Board {b}',
        hintA: 'Tap numbers and operators to get the result', hintB: 'Pick numbers, operators and result to match',
        colExpr: 'Expression', colAns: 'Answer',
        great: 'Brilliant!', timeUp: "Time's up!", answer: 'Answer:', stillWrong: 'Something is wrong, check again!',
        stillWrongSub: 'Tap a linked card to unlink it.',
        tierStamp: '{n} operators · {s} sec', l2Up: 'LEVEL', l2Title: '2 UNLOCKED!', l2Sub: 'Link each expression to its answer',
        l2Tier: 'Tier {t}', l2TierSub: '{r} rows · {s} sec', tapContinue: 'Tap to continue',
        roundScore: 'This round', newBest: 'New best!', yourBest: 'Best', correct: 'Correct', greats: 'Brilliant',
        reached: 'Reached: {where}', whereL1: '{tier} (Q {n}/{m})', whereL2: 'Level 2 · tier {t}', pairs: '{a}/{b} pairs right',
        rank: 'Temporary rank: #{r}',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['tap', 'untap', 'correct', 'wrong', 'great', 'tick', 'timeup', 'levelup', 'link', 'button', 'start'] as const;
type SoundName = typeof SOUNDS[number];

/** Drives LamToan.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game12LamToanTicker')
export class Game12LamToanTicker extends Component {
    owner: LamToan | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 20)); }
}

// ---------------------------------------------------------------- small helpers (own to this game)

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
type FontKind = 's' | 'h';     // s = Sriracha, h = Patrick Hand
const FONTS: Record<FontKind, TTFFont | null> = { s: null, h: null };
const ALL_LABELS: { l: Label; k: FontKind }[] = [];
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = k === 's'; }   // fallback while loading only
}
/** Sriracha is slanted: a space at both ends keeps the last glyph from being clipped (CLAUDE.md, italic fonts). */
function pad(s: string): string { return s ? ` ${s} ` : s; }
function makeText(parent: Node, s: string, size: number, col: Color, k: FontKind = 'h', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, k);
    if (!FONTS[k]) ALL_LABELS.push({ l, k });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
    l.color = col;
    l.horizontalAlign = align;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.4);
    }
    l.string = k === 's' ? pad(s) : s;
    return l;
}
/** Label shrunk to fit a fixed box (expression cards). */
function fitText(parent: Node, s: string, size: number, col: Color, k: FontKind, w: number, h: number): Label {
    const l = makeText(parent, s, size, col, k);
    l.overflow = Label.Overflow.SHRINK;
    l.enableWrapText = false;
    l.node.getComponent(UITransform)!.setContentSize(w, h);
    return l;
}
function leftText(parent: Node, s: string, size: number, col: Color, k: FontKind, x: number, y: number): Label {
    const l = makeText(parent, s, size, col, k);
    l.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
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
/** Show / hide a node with Graphics through UIOpacity – never node.active (CLAUDE.md, bug 2026-11-24). */
function setShown(n: Node | null, on: boolean): void {
    if (!n || !n.isValid) return;
    const op = n.getComponent(UIOpacity) ?? n.addComponent(UIOpacity);
    op.opacity = on ? 255 : 0;
}
/** Hand-drawn round blob (tiles, answer cards): radius wobbles a little, fixed per seed. */
function blob(g: Graphics, cx: number, cy: number, rx: number, ry: number, seed: number): void {
    const n = 30;
    for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2;
        const k = 1 + 0.035 * Math.sin(a * 2 + seed) + 0.02 * Math.sin(a * 3 + seed * 1.7);
        const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.close();
}
/** Slightly uneven rounded box (expression cards, buttons). */
function wobblyBox(g: Graphics, x: number, y: number, w: number, h: number, r: number): void {
    g.roundRect(x, y, w, h, r);
}

type Phase = 'loading' | 'menu' | 'banner' | 'q' | 'solved' | 'timeup' | 'l2intro' | 'board' | 'cleared' | 'reveal' | 'result';

interface TileView { tile: Tile; node: Node; g: Graphics; label: Label; used: number; r: number; seed: number }   // used = slot index or -1
interface SlotView { slot: Slot; node: Node; label: Label; w: number; tile: number }   // tile = index of filling tile or -1
interface CardView { node: Node; g: Graphics; label: Label; w: number; h: number; left: boolean; idx: number; x: number; y: number }

// ---------------------------------------------------------------- the game

export class LamToan implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game12LamToanTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly firstQ: number;
    private readonly timeMul: number;
    private readonly forceMode: 'A' | 'B' | undefined;
    private readonly forceShape: Shape | undefined;

    private top = 0; private bottom = 0; private CL = 0;

    // nodes
    private hud!: Node;
    private hudLabel!: Label;
    private hudSub!: Label;
    private scoreCaption!: Label;
    private scoreLabel!: Label;
    private timeLabel!: Label;
    private timeBarG!: Graphics;
    private stage: Node | null = null;
    private fx: Node | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private qIndex = 0;           // 1-based question number in level 1 (1..70), or > 70 in level 2
    private tier = 0;
    private q: Question | null = null;
    private tiles: TileView[] = [];
    private slots: SlotView[] = [];
    private time = 0;             // limit of the current question / board
    private timeLeft = 0;
    private lastWhole = 0;
    private phaseT = 0;
    private afterBanner: (() => void) | null = null;
    private score = 0;
    private correct = 0;
    private greats = 0;
    private wrongs = 0;
    private taps = 0;
    private playedMs = 0;
    private lastAnswer = '';
    private lastOutcome: RoundOutcome | null = null;
    // level 2
    private l2Tier = 0;
    private l2Board = 0;          // boards done in the current tier
    private l2Total = 0;          // boards done in level 2
    private board: MatchBoard | null = null;
    private cards: CardView[] = [];
    private links: number[] = []; // links[leftIdx] = rightIdx or -1
    private sel: CardView | null = null;
    private linesG: Graphics | null = null;
    private dragG: Graphics | null = null;
    private dragFrom: CardView | null = null;
    private dragMoved = false;
    private wrongNote: Node | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        this.firstQ = Math.round(devNum('ltQ', 1, 1, 999));
        this.timeMul = devNum('ltTime', 1, 0.05, 10);
        const m = devParam('ltMode');
        this.forceMode = m === 'A' || m === 'B' ? m : undefined;
        const s = devParam('ltShape');
        this.forceShape = s === 'hex' || s === 'tri' || s === 'sq' || s === 'circ' ? s : undefined;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game12LamToanTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            for (const { l, k } of ALL_LABELS) if (l.isValid) applyFont(l, k);
            ALL_LABELS.length = 0;
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; this.cancelDrag(); }
    resume(): void { this.paused = false; }
    restart(): void { this.paused = false; this.startRound(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        if (this.phase === 'menu') { if (this.overlay?.name === 'tutorial') this.showTutorial(); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        else this.refreshHud();
    }
    destroy(): void { this.ticker.owner = null; ALL_LABELS.length = 0; }

    // ---------------------------------------------------------------- loading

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
        return Promise.all([one('fonts/Sriracha-Regular'), one('fonts/PatrickHand-Regular')])
            .then(([s, h]) => { FONTS.s = s; FONTS.h = h; });
    }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    // ---------------------------------------------------------------- paper + HUD

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.top = H / 2 - inset.top;
        this.bottom = -H / 2 + inset.bottom;
        this.CL = -W / 2 + 62 * U;
        const root = this.ctx.root;
        this.drawPaper(makeNode('paper', root, W, H).addComponent(Graphics));

        this.hud = makeNode('hud', root, W, H);
        const lx = -W / 2 + Math.max(this.ctx.reservedTopLeft.width + 8 * U, 72 * U);
        this.hudLabel = leftText(this.hud, '', Math.round(20 * U), C.text, 'h', lx, this.top - 26 * U);
        this.hudSub = leftText(this.hud, '', Math.round(17 * U), C.text, 'h', lx, this.top - 52 * U);
        this.scoreCaption = makeText(this.hud, '', Math.round(15 * U), C.muted, 'h', 120 * U, HorizontalTextAlignment.RIGHT);
        this.scoreCaption.node.setPosition(W / 2 - 20 * U - 60 * U, this.top - 22 * U);
        this.scoreLabel = makeText(this.hud, '0', Math.round(30 * U), C.ink, 's', 120 * U, HorizontalTextAlignment.RIGHT);
        this.scoreLabel.node.setPosition(W / 2 - 20 * U - 60 * U, this.top - 48 * U);
        const ty = this.top - 100 * U;
        const clock = makeNode('clock', this.hud, 46 * U, 46 * U);
        clock.setPosition(this.CL + 22 * U, ty);
        this.drawClock(clock.addComponent(Graphics), 0, 0, U);
        this.timeLabel = leftText(this.hud, '0.00s', Math.round(36 * U), C.ink, 's', this.CL + 52 * U, ty + 2 * U);
        this.timeBarG = makeNode('bar', this.hud, W, 20 * U).addComponent(Graphics);
        this.timeBarG.node.setPosition(0, ty);
        setShown(this.hud, false);
        this.refreshHud();
    }

    /** Squared exercise-book paper: 8 U grid, ruled line every 32 U, red margin line (design .vo). */
    private drawPaper(g: Graphics): void {
        const { U, W, H } = this;
        g.fillColor = C.paper; g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.lineWidth = Math.max(1, U);
        g.strokeColor = C.grid;
        for (let x = -W / 2; x < W / 2; x += 8 * U) { g.moveTo(x, -H / 2); g.lineTo(x, H / 2); }
        for (let y = H / 2; y > -H / 2; y -= 8 * U) { g.moveTo(-W / 2, y); g.lineTo(W / 2, y); }
        g.stroke();
        g.strokeColor = C.rule;
        for (let y = H / 2; y > -H / 2; y -= 32 * U) { g.moveTo(-W / 2, y); g.lineTo(W / 2, y); }
        g.stroke();
        g.strokeColor = C.margin; g.lineWidth = 2 * U;
        g.moveTo(-W / 2 + 48 * U, -H / 2); g.lineTo(-W / 2 + 48 * U, H / 2); g.stroke();
    }

    /** Alarm clock (design): white face, hand, two bells, two feet. s = scale (46 U box when s = U). */
    private drawClock(g: Graphics, cx: number, cy: number, s: number, col: Color = C.ink): void {
        g.lineWidth = 2.5 * s; g.strokeColor = col; g.lineCap = Graphics.LineCap.ROUND;
        g.fillColor = C.white; g.circle(cx, cy - 2 * s, 16 * s); g.fill(); g.stroke();
        g.moveTo(cx, cy + 7 * s); g.lineTo(cx, cy - 2 * s); g.lineTo(cx + 6 * s, cy - 6 * s); g.stroke();
        g.moveTo(cx - 15 * s, cy + 12 * s); g.lineTo(cx - 9 * s, cy + 17 * s); g.stroke();
        g.moveTo(cx + 15 * s, cy + 12 * s); g.lineTo(cx + 9 * s, cy + 17 * s); g.stroke();
        g.moveTo(cx - 10 * s, cy - 17 * s); g.lineTo(cx - 13 * s, cy - 21 * s); g.stroke();
        g.moveTo(cx + 10 * s, cy - 17 * s); g.lineTo(cx + 13 * s, cy - 21 * s); g.stroke();
    }

    private inL2(): boolean { return this.qIndex > L1_TOTAL; }

    private refreshHud(): void {
        const t = this.ctx.t.bind(this.ctx);
        if (this.inL2()) {
            const tr = L2_TIERS[this.l2Tier];
            this.hudLabel.string = t('level2');
            this.hudLabel.color = C.red;
            this.hudSub.string = tr.boards ? t('tierBoard', { t: this.l2Tier + 1, b: this.l2Board + 1, m: tr.boards })
                : t('tierBoardInf', { t: this.l2Tier + 1, b: this.l2Board + 1 });
        } else {
            const tr = L1_TIERS[this.tier];
            let before = 0;
            for (let i = 0; i < this.tier; i++) before += L1_TIERS[i].count;
            this.hudLabel.string = `${t('question', { n: Math.max(1, this.qIndex - before), m: tr.count })} · ${t(tr.key)}`;
            this.hudLabel.color = C.text;
            this.hudSub.string = '';
        }
        this.scoreCaption.string = t('score');
        this.scoreLabel.string = pad(String(this.score));
    }

    private drawTime(): void {
        const { U, W } = this;
        const frac = this.time > 0 ? Math.max(0, Math.min(1, this.timeLeft / this.time)) : 0;
        const low = frac <= 0.3;
        this.timeLabel.string = pad(`${Math.max(0, this.timeLeft).toFixed(2)}s`);
        this.timeLabel.color = low ? C.red : C.ink;
        const g = this.timeBarG;
        const x0 = this.CL + 170 * U, x1 = W / 2 - 20 * U, w = x1 - x0, h = 14 * U;
        g.clear();
        g.fillColor = C.white; g.roundRect(x0, -h / 2, w, h, h / 2); g.fill();
        if (frac > 0) {
            g.fillColor = low ? C.red : C.pencil2;
            g.roundRect(x0 + 2 * U, -h / 2 + 2 * U, Math.max(h - 4 * U, (w - 4 * U) * frac), h - 4 * U, (h - 4 * U) / 2); g.fill();
        }
        g.strokeColor = C.text; g.lineWidth = 2 * U; g.roundRect(x0, -h / 2, w, h, h / 2); g.stroke();
    }

    // ---------------------------------------------------------------- overlays: menu, tutorial

    private clearOverlay(): void { this.overlay?.destroy(); this.overlay = null; }
    private newOverlay(name: string, dim = 0): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        if (dim > 0) { g.fillColor = withAlpha(C.paper, dim); g.rect(-W / 2, -H / 2, W, H); g.fill(); }
        else this.drawPaper(g);
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design artboard 1). */
    private showMenu(): void {
        this.phase = 'menu';
        this.clearStage();
        setShown(this.hud, false);
        const { U, W } = this;
        const { n, g } = this.newOverlay('menu');
        const top = this.top, cx = 12 * U;
        // doodles in pencil
        const doodle = (s: string, x: number, y: number, a: number) => {
            const l = makeText(n, s, Math.round(20 * U), C.doodle, 'h'); l.node.setPosition(x, y); l.node.angle = a;
        };
        doodle('2 + 2 = 4', -W / 2 + 110 * U, top - 110 * U, 4);
        doodle('9 × 3 = 27', W / 2 - 70 * U, top - 165 * U, -5);
        doodle('12 ÷ 4 = 3', W / 2 - 80 * U, top - 470 * U, 6);
        doodle('15 − 7 = 8', -W / 2 + 100 * U, top - 400 * U, -3);
        // title with highlighter stroke
        const ty = top - 230 * U;
        const title = makeText(n, this.ctx.t('title'), Math.round(72 * U), C.ink, 's');
        title.node.setPosition(cx, ty);
        const hl = makeNode('hl', n, 10, 10);
        hl.setSiblingIndex(title.node.getSiblingIndex());
        const hg = hl.addComponent(Graphics);
        const drawHl = () => {
            if (!title.isValid) return;
            const tw = title.node.getComponent(UITransform)!.width + 16 * U;
            hg.clear(); hg.fillColor = withAlpha(C.hi, 0.85);
            hg.moveTo(cx - tw / 2, ty - 30 * U); hg.lineTo(cx + tw / 2, ty - 24 * U); hg.lineTo(cx + tw / 2, ty + 0 * U); hg.lineTo(cx - tw / 2, ty - 6 * U);
            hg.close(); hg.fill();
        };
        title.node.on(Node.EventType.SIZE_CHANGED, drawHl); drawHl();
        makeText(n, this.ctx.t('sub'), Math.round(22 * U), C.text, 'h', 280 * U).node.setPosition(cx, ty - 78 * U);
        // best score box (dashed)
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        const by = ty - 175 * U;
        const box = makeNode('best', n, 140 * U, 74 * U);
        box.setPosition(cx, by); box.angle = 2;
        const bg = box.addComponent(Graphics);
        bg.fillColor = C.paper; bg.roundRect(-70 * U, -37 * U, 140 * U, 74 * U, 10 * U); bg.fill();
        bg.strokeColor = C.ink; bg.lineWidth = 2 * U;
        this.dashedRect(bg, -70 * U, -37 * U, 140 * U, 74 * U, 6 * U);
        makeText(box, this.ctx.t('best'), Math.round(16 * U), C.muted, 'h').node.setPosition(0, 16 * U);
        makeText(box, String(best), Math.round(34 * U), C.red, 's').node.setPosition(0, -12 * U);
        // buttons
        const b2 = Math.max(this.bottom + 60 * U, by - 230 * U), b1 = b2 + 76 * U;
        this.button(n, this.ctx.t('play'), cx, b1, 230 * U, 62 * U, true, () => this.onPlay(), 'play', 30);
        this.linkButton(n, this.ctx.t('howTo'), cx, b2, () => this.showTutorial());
        // pencil
        const p = makeNode('pencil', n, 110 * U, 22 * U);
        p.setPosition(W / 2 - 50 * U, this.bottom + 40 * U); p.angle = 28;
        this.drawPencil(p.addComponent(Graphics), U);
        void g;
    }

    private drawPencil(g: Graphics, U: number): void {
        g.lineWidth = 2 * U; g.strokeColor = C.text; g.lineJoin = Graphics.LineJoin.ROUND;
        g.fillColor = C.wood; g.rect(-39 * U, -8 * U, 80 * U, 16 * U); g.fill(); g.stroke();
        g.fillColor = C.pink; g.rect(41 * U, -8 * U, 12 * U, 16 * U); g.fill(); g.stroke();
        g.fillColor = C.tipWood; g.moveTo(-39 * U, 8 * U); g.lineTo(-53 * U, 0); g.lineTo(-39 * U, -8 * U); g.close(); g.fill(); g.stroke();
        g.fillColor = C.text; g.moveTo(-53 * U, 0); g.lineTo(-48 * U, 2.8 * U); g.lineTo(-48 * U, -2.8 * U); g.close(); g.fill();
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showTutorial(); return; }
        this.startRound();
    }

    /** How to play (design artboard 10). */
    private showTutorial(): void {
        this.phase = 'menu';
        const { U } = this;
        const { n } = this.newOverlay('tutorial');
        let y = this.top - 80 * U;
        leftText(n, this.ctx.t('howTo'), Math.round(36 * U), C.ink, 's', this.CL, y);
        y -= 46 * U;
        const tw = this.W / 2 - 18 * U - this.CL - 26 * U;
        const item = (k: string, i: number, extra?: (y: number) => number) => {
            const num = leftText(n, `${i}.`, Math.round(20 * U), C.red, 's', this.CL, 0);
            const l = makeText(n, this.ctx.t(k), Math.round(19 * U), C.text, 'h', tw, HorizontalTextAlignment.LEFT);
            // wrapped height estimated from the text length (the label measures itself only at render time)
            const lines = Math.max(1, Math.ceil(this.ctx.t(k).length * 0.46 * 19 * U / tw));
            const h = Math.max(28 * U, lines * Math.round(19 * U * 1.3));
            l.node.getComponent(UITransform)!.setAnchorPoint(0, 1);
            l.node.setPosition(this.CL + 26 * U, y + 4 * U);
            num.node.setPosition(this.CL, y - 12 * U);
            y -= h + 8 * U;
            if (extra) y = extra(y);
        };
        const mini = (y0: number, parts: [string, 'tile' | 'ink' | 'red' | 'green'][]) => {
            let x = this.CL + 26 * U;
            const g = makeNode('mini', n, 10, 10).addComponent(Graphics);
            for (const [s, k] of parts) {
                if (k === 'tile' || k === 'green') {
                    g.fillColor = C.ink; blob(g, x + 17 * U + 1.5 * U, y0 - 20 * U - 2 * U, 17 * U, 17 * U, x); g.fill();
                    g.fillColor = k === 'green' ? C.greenBg : C.white; g.strokeColor = C.ink; g.lineWidth = 2 * U;
                    blob(g, x + 17 * U, y0 - 20 * U, 17 * U, 17 * U, x); g.fill(); g.stroke();
                    makeText(n, s, Math.round(17 * U), C.ink, 's').node.setPosition(x + 17 * U, y0 - 20 * U);
                    x += 40 * U;
                } else {
                    const l = leftText(n, s, Math.round(22 * U), k === 'red' ? C.red : C.ink, 's', x, y0 - 20 * U);
                    x += Math.max(18, s.length * 12) * U;
                    void l;
                }
            }
            return y0 - 46 * U;
        };
        item('tut1', 1, (yy) => mini(yy, [['5', 'tile'], ['+', 'red'], ['17', 'tile'], ['=', 'ink'], ['22', 'red']]));
        item('tut2', 2, (yy) => mini(yy, [['4', 'ink'], ['×', 'red'], ['6', 'green'], ['=', 'ink'], ['24', 'green']]));
        item('tut3', 3);
        item('tut4', 4);
        item('tut5', 5);
        const by = Math.min(y - 50 * U, this.bottom + 120 * U);
        this.button(n, this.ctx.t('gotIt'), 12 * U, Math.max(this.bottom + 50 * U, by), 260 * U, 58 * U, true, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.startRound();
        }, 'play', 24);
    }

    private dashedRect(g: Graphics, x: number, y: number, w: number, h: number, d: number): void {
        const seg = (x1: number, y1: number, x2: number, y2: number) => {
            const L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(1, Math.floor(L / (2 * d)));
            for (let i = 0; i < k; i++) {
                const a = (2 * i) / (2 * k), b = (2 * i + 1) / (2 * k);
                g.moveTo(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a); g.lineTo(x1 + (x2 - x1) * b, y1 + (y2 - y1) * b);
            }
        };
        seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y);
        g.stroke();
    }

    // ---------------------------------------------------------------- round flow

    private clearStage(): void {
        this.stage?.destroy(); this.stage = null;
        this.fx?.destroy(); this.fx = null;
        this.tiles = []; this.slots = []; this.cards = [];
        this.linesG = null; this.dragG = null; this.dragFrom = null; this.sel = null; this.wrongNote = null;
    }
    private newStage(): Node {
        this.clearStage();
        this.stage = makeNode('stage', this.ctx.root, this.W, this.H);
        this.fx = makeNode('fx', this.ctx.root, this.W, this.H);
        return this.stage;
    }

    private startRound(): void {
        this.clearOverlay();
        this.score = 0; this.correct = 0; this.greats = 0; this.wrongs = 0; this.taps = 0; this.playedMs = 0;
        this.lastAnswer = '';
        this.l2Tier = 0; this.l2Board = 0; this.l2Total = 0;
        setShown(this.hud, true);
        this.ctx.roundStarted();
        this.play('start');
        this.qIndex = this.firstQ - 1;
        if (this.firstQ > L1_TOTAL) {
            // dev start inside level 2: skip whole tiers
            let rest = this.firstQ - L1_TOTAL - 1;
            while (L2_TIERS[this.l2Tier].boards && rest >= L2_TIERS[this.l2Tier].boards) { rest -= L2_TIERS[this.l2Tier].boards; this.l2Tier++; }
            this.l2Board = L2_TIERS[this.l2Tier].boards ? rest : 0;
            this.qIndex = L1_TOTAL;
            this.enterL2(true);
            return;
        }
        this.tier = this.tierOf(this.firstQ);
        this.nextQuestion();
    }

    private tierOf(qn: number): number {
        let acc = 0;
        for (let i = 0; i < L1_TIERS.length; i++) { acc += L1_TIERS[i].count; if (qn <= acc) return i; }
        return L1_TIERS.length - 1;
    }

    private nextQuestion(): void {
        this.qIndex++;
        if (this.qIndex > L1_TOTAL) { this.enterL2(false); return; }
        const t = this.tierOf(this.qIndex);
        const tierChanged = t !== this.tier;
        this.tier = t;
        this.buildQuestion();
        if (tierChanged || this.qIndex === this.firstQ) {   // also before the very first question: a moment to get ready
            const tr = L1_TIERS[t];
            this.showTierStamp(this.ctx.t(tr.key), this.ctx.t('tierStamp', { n: tr.ops, s: this.fmtSec(tmul(tr.time)) }), new Color().fromHEX(tr.col));
            this.phase = 'banner'; this.phaseT = this.qIndex === this.firstQ ? 1.6 : 1.1;
            this.afterBanner = () => { this.fx?.removeAllChildren(); this.phase = 'q'; };
        } else this.phase = 'q';
    }

    // ---------------------------------------------------------------- level 1: one question

    private buildQuestion(): void {
        const { U, W } = this;
        const tr = L1_TIERS[this.tier];
        const q = genQuestion(this.tier, tr.ops, tr.opset, this.forceMode, this.forceShape);
        this.q = q;
        this.time = tmul(tr.time) * this.timeMul;
        this.timeLeft = this.time;
        this.lastWhole = Math.ceil(this.timeLeft);
        this.lastAnswer = exprText(q.solution, q.solution.value);
        const st = this.newStage();
        this.refreshHud(); this.drawTime();

        // equation line: slots, "=", result; scaled to fit the width between the margin and the right edge
        const left = q.slots.filter((s) => !s.isResult), res = q.slots[q.slots.length - 1];
        const avail = W / 2 - 12 * U - this.CL;
        let numW = 54, opW = 40, gap = 8, font = 36;
        const resW = 66, eqW = 30;
        // the result never gets narrower than 85% and its red circle sticks out by ringW, so both are counted apart (2026-12-26:
        // before, a 2-operator question ran past the right edge and the result was cut off)
        const RES_MIN = 0.85, ringW = 12;
        const restW = left.reduce((a, s) => a + (s.kind === 'num' ? numW : opW), 0) + eqW + gap * (left.length + 1);
        const room = avail / U - ringW;
        let k = Math.min(1, room / (restW + resW));
        if (k < RES_MIN) k = (room - resW * RES_MIN) / restW;
        numW *= k; opW *= k; gap *= k; font = Math.round(font * Math.max(0.78, k));
        const totalW = (restW * k + resW * Math.max(k, RES_MIN)) * U;
        let x = Math.min((this.CL + W / 2 - 12 * U) / 2 - totalW / 2, W / 2 - (12 + ringW) * U - totalW);
        const ey = this.top - 190 * U;
        const line = makeNode('eq', st, W, 70 * U);
        line.setPosition(0, ey);
        const lineG = line.addComponent(Graphics);
        this.slots = [];
        const addSlot = (s: Slot, w: number, idx: number) => {
            const sn = makeNode('slot', line, w * U, 60 * U);
            sn.setPosition(x + w * U / 2, 0);
            const given = s.given !== null;
            const col = s.kind === 'op' ? C.red : (s.isResult && given ? C.red : C.ink);
            const lbl = makeText(sn, given ? String(s.given) : '', Math.round((s.isResult ? 42 : font) * U), col, 's');
            lbl.node.setPosition(0, 4 * U);
            if (!given) {
                lineG.strokeColor = C.ink; lineG.lineWidth = 3 * U;
                lineG.moveTo(x + 2 * U, -26 * U); lineG.lineTo(x + w * U - 2 * U, -26 * U); lineG.stroke();
                sn.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; this.onSlotTap(idx); });
            }
            if (s.isResult && given) {   // red pen circle around the target
                lineG.strokeColor = C.red; lineG.lineWidth = 2.2 * U;
                lineG.ellipse(x + w * U / 2, 2 * U, w * U / 2 + 10 * U, 28 * U); lineG.stroke();
            }
            this.slots.push({ slot: s, node: sn, label: lbl, w: w * U, tile: -1 });
            x += w * U + gap * U;
        };
        left.forEach((s, i) => addSlot(s, s.kind === 'num' ? numW : opW, i));
        makeText(line, '=', Math.round(font * U), C.text, 's').node.setPosition(x + eqW * k * U / 2, 4 * U);
        x += eqW * k * U + gap * U;
        addSlot(res, resW * Math.max(k, RES_MIN), left.length);
        makeText(st, this.ctx.t(q.mode === 'A' ? 'hintA' : 'hintB'), Math.round(18 * U), C.muted, 'h', avail)
            .node.setPosition((this.CL + W / 2 - 12 * U) / 2, ey - 66 * U);

        // tiles on the board shape
        const boardTop = ey - 100 * U, boardBot = this.bottom + 40 * U;
        const bcx = (this.CL + W / 2 - 12 * U) / 2 - 6 * U, bcy = (boardTop + boardBot) / 2;
        const pts = shapePoints(q.shape, q.tiles.length);
        let ex = 0, ey2 = 0;
        for (const p of pts) { ex = Math.max(ex, Math.abs(p[0])); ey2 = Math.max(ey2, Math.abs(p[1])); }
        const tileR0 = q.tiles.length >= 9 ? 29 : 32;
        // pitch: tiles r + room, limited by the free area
        let pitch = tileR0 * 2.35 * U;
        pitch = Math.min(pitch, (avail - 2 * tileR0 * U) / (2 * ex + 0.001), (boardTop - boardBot - 2 * tileR0 * U) / (2 * ey2 + 0.001));
        const tileR = Math.min(tileR0 * U, pitch * 0.44);
        // dashed pencil outline joining the outer tiles (hex, tri)
        const og = makeNode('outline', st, W, this.H).addComponent(Graphics);
        og.strokeColor = withAlpha(C.pencil2, 0.7); og.lineWidth = 2 * U;
        if (q.shape === 'hex' || q.shape === 'tri') {
            const ring = q.shape === 'hex' ? pts.slice(0, 6) : this.triCorners(pts);
            for (let i = 0; i < ring.length; i++) {
                const a = ring[i], b = ring[(i + 1) % ring.length];
                this.dashLine(og, bcx + a[0] * pitch, bcy + a[1] * pitch, bcx + b[0] * pitch, bcy + b[1] * pitch, 6 * U);
            }
        } else if (q.shape === 'circ') {
            const R = Math.hypot(pts[0][0], pts[0][1]) * pitch;
            for (let i = 0; i < 48; i += 2) {
                const a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2;
                og.moveTo(bcx + Math.cos(a0) * R, bcy + Math.sin(a0) * R); og.lineTo(bcx + Math.cos(a1) * R, bcy + Math.sin(a1) * R);
            }
            og.stroke();
        }
        this.tiles = q.tiles.map((tile, i) => {
            const n = makeNode('tile', st, tileR * 2.2, tileR * 2.2);
            n.setPosition(bcx + pts[i][0] * pitch, bcy + pts[i][1] * pitch);
            n.angle = ((i * 37) % 9) - 4;
            const g = n.addComponent(Graphics);
            const txt = String(tile.value);
            const fs = Math.round(tileR * (txt.length >= 2 ? 0.92 : 1.0));
            const label = makeText(n, txt, fs, tile.kind === 'op' ? C.red : C.ink, 's');
            label.node.setPosition(0, 2 * U);
            const tv: TileView = { tile, node: n, g, label, used: -1, r: tileR, seed: i * 1.9 + 0.7 };
            this.drawTile(tv, 'normal');
            n.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; this.onTileTap(i); });
            n.setScale(0.6, 0.6, 1);
            tween(n).delay(i * 0.02).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            return tv;
        });
    }

    private triCorners(pts: [number, number][]): [number, number][] {
        let top = pts[0], bl = pts[0], br = pts[0];
        for (const p of pts) {
            if (p[1] > top[1]) top = p;
            if (p[1] < bl[1] || (p[1] === bl[1] && p[0] < bl[0])) bl = p;
            if (p[1] < br[1] || (p[1] === br[1] && p[0] > br[0])) br = p;
        }
        return [top, br, bl];
    }
    private dashLine(g: Graphics, x1: number, y1: number, x2: number, y2: number, d: number): void {
        const L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(1, Math.floor(L / (2 * d)));
        for (let i = 0; i < k; i++) {
            const a = (2 * i) / (2 * k), b = (2 * i + 1) / (2 * k);
            g.moveTo(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a); g.lineTo(x1 + (x2 - x1) * b, y1 + (y2 - y1) * b);
        }
        g.stroke();
    }

    private drawTile(tv: TileView, state: 'normal' | 'used' | 'good' | 'bad'): void {
        const { U } = this;
        const g = tv.g, r = tv.r;
        g.clear();
        const edge = state === 'bad' ? C.red : (state === 'good' ? C.green : C.ink);
        g.fillColor = edge; blob(g, 2 * U, -3 * U, r, r, tv.seed); g.fill();
        g.fillColor = state === 'used' ? C.hi : (state === 'good' ? C.greenBg : (state === 'bad' ? C.redPale : C.white));
        g.strokeColor = edge; g.lineWidth = 2.5 * U;
        blob(g, 0, 0, r, r, tv.seed); g.fill(); g.stroke();
    }

    private onTileTap(i: number): void {
        if (this.phase !== 'q' || this.paused) return;
        this.taps++;
        const tv = this.tiles[i];
        if (tv.used >= 0) { this.unfill(tv.used); return; }
        const si = this.slots.findIndex((s) => s.slot.given === null && s.tile < 0 && s.slot.kind === tv.tile.kind);
        if (si < 0) { this.shake(tv.node); return; }
        const sv = this.slots[si];
        sv.tile = i; tv.used = si;
        sv.label.string = pad(String(tv.tile.value));
        sv.label.color = tv.tile.kind === 'op' ? C.red : C.ink;
        sv.label.node.setScale(0.5, 0.5, 1);
        tween(sv.label.node).to(0.12, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.drawTile(tv, 'used');
        this.play('tap');
        if (this.slots.every((s) => s.slot.given !== null || s.tile >= 0)) this.check();
    }
    private onSlotTap(si: number): void {
        if (this.phase !== 'q' || this.paused) return;
        if (this.slots[si]?.tile >= 0) { this.taps++; this.unfill(si); }
    }
    private unfill(si: number): void {
        const sv = this.slots[si];
        if (sv.tile < 0) return;
        const tv = this.tiles[sv.tile];
        tv.used = -1; sv.tile = -1; sv.label.string = '';
        this.drawTile(tv, 'normal');
        this.play('untap');
    }

    private slotValues(): { nums: number[]; ops: Op[]; res: number } {
        const nums: number[] = [], ops: Op[] = [];
        let res = 0;
        for (const s of this.slots) {
            const v = s.slot.given !== null ? s.slot.given : this.tiles[s.tile].tile.value;
            if (s.slot.isResult) res = v as number;
            else if (s.slot.kind === 'num') nums.push(v as number); else ops.push(v as Op);
        }
        return { nums, ops, res };
    }

    private check(): void {
        const { nums, ops, res } = this.slotValues();
        if (equalsInt(evalExact(nums, ops), res)) { this.onCorrect(nums, ops, res); return; }
        // wrong: shake, clear the player's slots, keep going (clock still running)
        this.wrongs++;
        this.play('wrong');
        for (const s of this.slots) if (s.tile >= 0) this.drawTile(this.tiles[s.tile], 'bad');
        const line = this.slots[0].node.parent!;
        this.shake(line);
        this.phase = 'solved'; this.phaseT = 0.32;
        this.afterBanner = () => {
            for (let i = 0; i < this.slots.length; i++) if (this.slots[i].tile >= 0) {
                const tv = this.tiles[this.slots[i].tile]; tv.used = -1; this.drawTile(tv, 'normal');
                this.slots[i].tile = -1; this.slots[i].label.string = '';
            }
            this.phase = 'q';
        };
    }

    private onCorrect(nums: number[], ops: Op[], res: number): void {
        const { U } = this;
        const elapsed = this.time - this.timeLeft;
        const great = elapsed <= this.time * BONUS_FRAC;
        const secs = Math.ceil(Math.max(0, this.timeLeft) - 1e-6);
        const gain = 1 + secs + (great ? BONUS : 0);
        this.score += gain; this.correct++;
        if (great) this.greats++;
        this.lastAnswer = exprText({ nums, ops }, res);
        this.refreshHud();
        for (const s of this.slots) if (s.tile >= 0) this.drawTile(this.tiles[s.tile], 'good');
        const line = this.slots[0].node.parent!;
        const lg = makeNode('ok', line, 10, 10).addComponent(Graphics);
        const last = this.slots[this.slots.length - 1];
        let cx = last.node.position.x + last.w / 2 + 22 * U, cy = 0;
        if (cx + 14 * U > this.W / 2) { cx = this.W / 2 - 20 * U; cy = 40 * U; }    // long equation: tick above the result, not off screen
        lg.strokeColor = C.green; lg.lineWidth = 4 * U; lg.lineCap = Graphics.LineCap.ROUND; lg.lineJoin = Graphics.LineJoin.ROUND;
        lg.moveTo(cx - 12 * U, cy); lg.lineTo(cx - 4 * U, cy - 9 * U); lg.lineTo(cx + 12 * U, cy + 12 * U); lg.stroke();
        this.floatText(`+${1 + secs}`, line.position.x + this.W / 2 - 60 * U, line.position.y + 40 * U, C.green);
        if (great) {
            this.stamp(`+${BONUS}`, this.ctx.t('great'), 0, line.position.y - 60 * U, -9);
            this.play('great');
        } else this.play('correct');
        this.phase = 'solved'; this.phaseT = great ? 0.95 : 0.5;
        this.afterBanner = () => { this.fx?.removeAllChildren(); this.nextQuestion(); };
    }

    private shake(n: Node): void {
        const p = n.position.clone(), d = 6 * this.U;
        tween(n).to(0.04, { position: new Vec3(p.x - d, p.y, 0) }).to(0.06, { position: new Vec3(p.x + d, p.y, 0) })
            .to(0.06, { position: new Vec3(p.x - d * 0.6, p.y, 0) }).to(0.04, { position: p }).start();
    }
    private floatText(s: string, x: number, y: number, col: Color): void {
        if (!this.fx) return;
        const l = makeText(this.fx, s, Math.round(24 * this.U), col, 's');
        l.node.setPosition(x, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.7, { position: new Vec3(0, 34 * this.U, 0) }).start();
        tween(op).delay(0.35).to(0.35, { opacity: 0 }).start();
    }
    /** Red rubber-stamp: big line + small line, rotated (design "+10 Quá giỏi!", "Hết giờ!"). */
    private stamp(big: string, small: string, x: number, y: number, angle: number, col: Color = C.red, bigSize = 40): Node | null {
        if (!this.fx) return null;
        const { U } = this;
        const n = makeNode('stamp', this.fx, 10, 10);
        n.setPosition(x, y); n.angle = angle;
        const g = n.addComponent(Graphics);
        const lb = makeText(n, big, Math.round(bigSize * U), col, 's');
        const ls = small ? makeText(n, small, Math.round(24 * U), col, 's') : null;
        const h1 = bigSize * 1.1 * U, h2 = small ? 30 * U : 0;
        lb.node.setPosition(0, h2 / 2);
        ls?.node.setPosition(0, -h1 / 2 + 2 * U);
        const draw = () => {
            if (!lb.isValid) return;
            const w = Math.max(lb.node.getComponent(UITransform)!.width, ls ? ls.node.getComponent(UITransform)!.width : 0) + 36 * U;
            const h = h1 + h2 + 14 * U;
            g.clear();
            g.fillColor = withAlpha(C.paper, 0.92); g.strokeColor = col; g.lineWidth = 3.5 * U;
            g.roundRect(-w / 2, -h / 2, w, h, 12 * U); g.fill(); g.stroke();
        };
        lb.node.on(Node.EventType.SIZE_CHANGED, draw); ls?.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
        n.setScale(1.7, 1.7, 1);
        tween(n).to(0.14, { scale: new Vec3(1, 1, 1) }, { easing: 'quadIn' }).start();
        return n;
    }
    private showTierStamp(big: string, small: string, col: Color): void {
        if (!this.fx) return;
        this.fx.removeAllChildren();
        const y = (this.top - 190 * this.U + this.bottom) / 2;
        this.stamp(big, small, 8 * this.U, y, -3, col, 34);
        this.play('levelup');
    }

    // ---------------------------------------------------------------- level 2: matching boards

    private enterL2(fromDev: boolean): void {
        this.qIndex = L1_TOTAL + 1;
        this.newStage();
        this.refreshHud();
        this.time = 0; this.timeLeft = 0; this.drawTime();
        if (fromDev) { this.buildBoard(); this.phase = 'board'; return; }
        // big "LÊN CẤP ĐỘ 2!" stamp + mini example (design artboard 9), tap or 2 s
        const { U } = this;
        const n = makeNode('l2intro', this.fx!, this.W, this.H);
        const y = this.top - 330 * U;
        const s = this.stamp(this.ctx.t('l2Up'), '', 0, y + 34 * U, -7, C.red, 26);
        s?.setParent(n);
        const s2 = this.stamp(this.ctx.t('l2Title'), '', 0, y - 14 * U, -7, C.red, 50);
        s2?.setParent(n);
        makeText(n, this.ctx.t('l2Sub'), Math.round(22 * U), C.text, 'h', 300 * U).node.setPosition(8 * U, y - 90 * U);
        makeText(n, this.ctx.t('tapContinue'), Math.round(17 * U), C.muted, 'h').node.setPosition(8 * U, y - 130 * U);
        n.on(Node.EventType.TOUCH_END, () => { if (this.phase === 'l2intro') this.phaseT = 0; });
        this.play('levelup');
        this.phase = 'l2intro'; this.phaseT = 2;
        this.afterBanner = () => { this.fx?.removeAllChildren(); this.buildBoard(); this.phase = 'board'; };
    }

    private l2Time(): number {
        const tr = L2_TIERS[this.l2Tier];
        if (tr.boards) return tmul(tr.time);
        return tmul(Math.max(24, tr.time - Math.floor(this.l2Board / 3)));   // endless tier: −1 s every 3 boards, floor 24 s
    }
    /** "4.5" / "4,5" (Vietnamese decimal comma); whole numbers without decimals. */
    private fmtSec(s: number): string {
        const t = String(s);
        return this.ctx.info.lang === 'vi' ? t.replace('.', ',') : t;
    }

    private buildBoard(): void {
        const { U, W } = this;
        const tr = L2_TIERS[this.l2Tier];
        this.board = genMatchBoard(tr.rows, tr.ops);
        this.time = this.l2Time() * this.timeMul;
        this.timeLeft = this.time;
        this.lastWhole = Math.ceil(this.timeLeft);
        this.links = this.board.exprs.map(() => -1);
        const st = this.newStage();
        this.refreshHud(); this.drawTime();
        const rightEdge = W / 2 - 14 * U, ansW = 70 * U, gapX = 46 * U;
        const exprW = rightEdge - ansW - gapX - this.CL;
        const headY = this.top - 160 * U;
        makeText(st, this.ctx.t('colExpr'), Math.round(18 * U), C.muted, 'h', exprW).node.setPosition(this.CL + exprW / 2, headY);
        makeText(st, this.ctx.t('colAns'), Math.round(18 * U), C.muted, 'h', ansW + 30 * U).node.setPosition(rightEdge - ansW / 2, headY);
        this.linesG = makeNode('lines', st, W, this.H).addComponent(Graphics);
        this.dragG = makeNode('drag', st, W, this.H).addComponent(Graphics);
        const areaTop = headY - 28 * U, areaBot = this.bottom + 110 * U;
        const n = tr.rows, ch = Math.min(60 * U, (areaTop - areaBot) / (n * 1.45));
        const pitch = Math.min(ch * 1.5, (areaTop - areaBot - ch) / Math.max(1, n - 1));
        const y0 = areaTop - ch / 2 - Math.max(0, (areaTop - areaBot - ch - pitch * (n - 1)) / 2) * 0.5;
        this.cards = [];
        const mk = (left: boolean, idx: number, text: string, x: number, y: number, w: number) => {
            const node = makeNode('card', st, w, ch);
            node.setPosition(x, y);
            const g = node.addComponent(Graphics);
            const label = fitText(node, text, Math.round((left ? 24 : 28) * U), C.ink, 's', w - 16 * U, ch);
            label.node.setPosition(0, 2 * U);
            const cv: CardView = { node, g, label, w, h: ch, left, idx, x, y };
            this.drawCard(cv, 'normal');
            node.on(Node.EventType.TOUCH_START, (e: EventTouch) => this.onCardDown(cv, e));
            node.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.onCardMove(e));
            node.on(Node.EventType.TOUCH_END, (e: EventTouch) => this.onCardUp(e));
            node.on(Node.EventType.TOUCH_CANCEL, () => this.cancelDrag());
            this.cards.push(cv);
        };
        this.board.exprs.forEach((e, i) => mk(true, i, exprText(e), this.CL + exprW / 2, y0 - i * pitch, exprW));
        this.board.answers.forEach((a, i) => mk(false, i, String(a), rightEdge - ansW / 2, y0 - i * pitch, ansW));
        // red-pen colouring of the operators is not possible inside one Label; expressions stay ink blue.
        this.redrawLinks();
    }

    private cardOf(left: boolean, idx: number): CardView { return this.cards.find((c) => c.left === left && c.idx === idx)!; }

    private drawCard(cv: CardView, state: 'normal' | 'sel' | 'linked' | 'good' | 'bad'): void {
        const { U } = this;
        const g = cv.g, w = cv.w, h = cv.h;
        const edge = state === 'good' ? C.green : (state === 'bad' ? C.red : (state === 'linked' ? C.pencil : C.ink));
        const fill = state === 'sel' ? C.hi : (state === 'good' ? C.greenPale : (state === 'bad' ? C.redPale : C.white));
        g.clear();
        g.fillColor = edge;
        if (cv.left) wobblyBox(g, -w / 2 + 2 * U, -h / 2 - 3 * U, w, h, 12 * U); else blob(g, 2 * U, -3 * U, w / 2, h / 2, cv.idx * 1.3);
        g.fill();
        g.fillColor = fill; g.strokeColor = edge; g.lineWidth = 2.5 * U;
        if (cv.left) wobblyBox(g, -w / 2, -h / 2, w, h, 12 * U); else blob(g, 0, 0, w / 2, h / 2, cv.idx * 1.3);
        g.fill(); g.stroke();
        cv.label.color = state === 'good' ? new Color().fromHEX('#2B6B45') : (state === 'bad' ? new Color().fromHEX('#B3182F') : C.ink);
    }

    private anchor(cv: CardView): [number, number] { return cv.left ? [cv.x + cv.w / 2, cv.y] : [cv.x - cv.w / 2, cv.y]; }
    private curve(g: Graphics, a: [number, number], b: [number, number]): void {
        const mx = (a[0] + b[0]) / 2;
        g.moveTo(a[0], a[1]); g.bezierCurveTo(mx, a[1], mx, b[1], b[0], b[1]);
    }

    /** Pencil links (no right/wrong colour while playing – user 2026-11-28). */
    private redrawLinks(): void {
        const g = this.linesG;
        if (!g) return;
        g.clear();
        g.strokeColor = C.pencil; g.lineWidth = 3 * this.U; g.lineCap = Graphics.LineCap.ROUND;
        this.links.forEach((r, l) => {
            if (r < 0) return;
            this.curve(g, this.anchor(this.cardOf(true, l)), this.anchor(this.cardOf(false, r)));
            g.stroke();
        });
        for (const cv of this.cards) {
            const linked = cv.left ? this.links[cv.idx] >= 0 : this.links.indexOf(cv.idx) >= 0;
            this.drawCard(cv, this.sel === cv ? 'sel' : (linked ? 'linked' : 'normal'));
        }
    }

    private toLocal(e: EventTouch): [number, number] {
        const p = e.getUILocation();
        const v = this.ctx.root.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        return [v.x, v.y];
    }
    private cardAt(x: number, y: number): CardView | null {
        for (const c of this.cards) if (Math.abs(x - c.x) <= c.w / 2 + 6 * this.U && Math.abs(y - c.y) <= c.h / 2 + 8 * this.U) return c;
        return null;
    }

    private onCardDown(cv: CardView, e: EventTouch): void {
        if (this.phase !== 'board' || this.paused) return;
        e.propagationStopped = true;
        this.dragFrom = cv; this.dragMoved = false;
    }
    private onCardMove(e: EventTouch): void {
        if (this.phase !== 'board' || this.paused || !this.dragFrom || !this.dragG) return;
        const [x, y] = this.toLocal(e);
        const a = this.anchor(this.dragFrom);
        if (!this.dragMoved && Math.hypot(x - this.dragFrom.x, y - this.dragFrom.y) < 14 * this.U) return;
        this.dragMoved = true;
        const g = this.dragG;
        g.clear(); g.strokeColor = C.ink; g.lineWidth = 2.6 * this.U; g.lineCap = Graphics.LineCap.ROUND;
        // dashed line from the card to the finger
        const L = Math.hypot(x - a[0], y - a[1]), d = 7 * this.U, k = Math.max(1, Math.floor(L / (2 * d)));
        for (let i = 0; i < k; i++) {
            const s = (2 * i) / (2 * k), t = (2 * i + 1) / (2 * k);
            g.moveTo(a[0] + (x - a[0]) * s, a[1] + (y - a[1]) * s); g.lineTo(a[0] + (x - a[0]) * t, a[1] + (y - a[1]) * t);
        }
        g.stroke();
    }
    private onCardUp(e: EventTouch): void {
        if (this.phase !== 'board' || this.paused || !this.dragFrom) { this.cancelDrag(); return; }
        e.propagationStopped = true;
        const from = this.dragFrom;
        const moved = this.dragMoved;
        this.cancelDrag();
        this.taps++;
        if (moved) {
            const [x, y] = this.toLocal(e);
            const to = this.cardAt(x, y);
            if (to && to.left !== from.left) this.makeLink(from, to);
            return;
        }
        this.onCardTap(from);
    }
    private cancelDrag(): void { this.dragFrom = null; this.dragMoved = false; this.dragG?.clear(); }

    /** Tap: select a card; tap a card on the other side to link; tap a linked card (nothing selected) to unlink. */
    private onCardTap(cv: CardView): void {
        if (this.sel === cv) { this.sel = null; this.redrawLinks(); return; }
        if (this.sel && this.sel.left !== cv.left) { this.makeLink(this.sel, cv); return; }
        const linked = cv.left ? this.links[cv.idx] >= 0 : this.links.indexOf(cv.idx) >= 0;
        if (linked && !this.sel) {
            if (cv.left) this.links[cv.idx] = -1; else this.links[this.links.indexOf(cv.idx)] = -1;
            this.play('untap');
            this.afterLinksChanged();
            return;
        }
        this.sel = cv;
        this.play('tap');
        this.redrawLinks();
    }
    private makeLink(a: CardView, b: CardView): void {
        const l = a.left ? a.idx : b.idx, r = a.left ? b.idx : a.idx;
        const old = this.links.indexOf(r);
        if (old >= 0) this.links[old] = -1;      // an answer takes one link only
        this.links[l] = r;
        this.sel = null;
        this.play('link');
        this.afterLinksChanged();
    }
    private afterLinksChanged(): void {
        this.redrawLinks();
        this.wrongNote?.destroy(); this.wrongNote = null;
        if (this.links.some((r) => r < 0) || !this.board) return;
        const ok = this.links.every((r, l) => this.board!.answers[r] === this.board!.exprs[l].value);
        if (ok) { this.onBoardCleared(); return; }
        // everything linked but something is wrong: say so, without telling which (user 2026-11-28)
        const { U } = this;
        const n = makeNode('wrongNote', this.stage!, 10, 10);
        n.setPosition(8 * U, this.bottom + 62 * U); n.angle = -1.5;
        const g = n.addComponent(Graphics);
        const w = this.W - 72 * U, h = 72 * U;
        g.fillColor = withAlpha(C.white, 0.92); g.roundRect(-w / 2, -h / 2, w, h, 12 * U); g.fill();
        g.strokeColor = C.red; g.lineWidth = 2.5 * U; this.dashedRect(g, -w / 2, -h / 2, w, h, 6 * U);
        makeText(n, this.ctx.t('stillWrong'), Math.round(22 * U), C.red, 's', w - 20 * U).node.setPosition(0, 12 * U);
        makeText(n, this.ctx.t('stillWrongSub'), Math.round(16 * U), C.muted, 'h', w - 20 * U).node.setPosition(0, -18 * U);
        this.wrongNote = n;
        this.play('wrong');
    }

    private onBoardCleared(): void {
        const { U } = this;
        const rows = this.links.length;
        const elapsed = this.time - this.timeLeft;
        const great = elapsed <= this.time * BONUS_FRAC;
        const secs = Math.ceil(Math.max(0, this.timeLeft) - 1e-6);
        this.score += rows + secs + (great ? BONUS : 0);
        this.correct += rows;
        if (great) this.greats++;
        this.refreshHud();
        // green pencil lines + cards
        const g = this.linesG!;
        g.clear(); g.strokeColor = C.green; g.lineWidth = 3.4 * U;
        this.links.forEach((r, l) => { this.curve(g, this.anchor(this.cardOf(true, l)), this.anchor(this.cardOf(false, r))); g.stroke(); });
        for (const cv of this.cards) this.drawCard(cv, 'good');
        this.floatText(`+${rows + secs}`, this.W / 2 - 60 * U, this.top - 150 * U, C.green);
        if (great) { this.stamp(`+${BONUS}`, this.ctx.t('great'), 8 * U, this.bottom + 70 * U, -9); this.play('great'); }
        else this.play('correct');
        this.phase = 'cleared'; this.phaseT = great ? 1.1 : 0.8;
        this.afterBanner = () => {
            this.fx?.removeAllChildren();
            this.l2Board++; this.l2Total++;
            const tr = L2_TIERS[this.l2Tier];
            if (tr.boards && this.l2Board >= tr.boards && this.l2Tier < L2_TIERS.length - 1) {
                this.l2Tier++; this.l2Board = 0;
                const nt = L2_TIERS[this.l2Tier];
                this.buildBoard();
                this.showTierStamp(this.ctx.t('l2Tier', { t: this.l2Tier + 1 }), this.ctx.t('l2TierSub', { r: nt.rows, s: this.fmtSec(this.l2Time()) }), C.red);
                this.phase = 'banner'; this.phaseT = 1.1;
                this.afterBanner = () => { this.fx?.removeAllChildren(); this.phase = 'board'; };
                return;
            }
            this.buildBoard();
            this.phase = 'board';
        };
    }

    // ---------------------------------------------------------------- time up

    private onTimeUp(): void {
        this.play('timeup');
        this.cancelDrag();
        const { U } = this;
        if (this.inL2() && this.board) {
            // reveal (design artboard 8): right links green, wrong red, correct pairs of wrong rows dashed green
            this.wrongNote?.destroy(); this.wrongNote = null;
            this.sel = null;
            const g = this.linesG!;
            g.clear(); g.lineCap = Graphics.LineCap.ROUND;
            const b = this.board;
            let right = 0;
            const ansIdx = (v: number) => b.answers.indexOf(v);
            this.links.forEach((r, l) => {
                const good = r >= 0 && b.answers[r] === b.exprs[l].value;
                if (good) right++;
                if (r >= 0) {
                    g.strokeColor = good ? C.green : C.red; g.lineWidth = 3.4 * U;
                    this.curve(g, this.anchor(this.cardOf(true, l)), this.anchor(this.cardOf(false, r))); g.stroke();
                }
                this.drawCard(this.cardOf(true, l), good ? 'good' : 'bad');
                if (!good) {
                    const a = this.anchor(this.cardOf(true, l)), c = this.anchor(this.cardOf(false, ansIdx(b.exprs[l].value)));
                    g.strokeColor = C.green; g.lineWidth = 2.4 * U;
                    const steps = 24;
                    for (let k = 0; k < steps; k += 2) {
                        const p = (t: number): [number, number] => {
                            const mx = (a[0] + c[0]) / 2, u = 1 - t;
                            return [u * u * u * a[0] + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * c[0],
                                u * u * u * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * c[1] + t * t * t * c[1]];
                        };
                        const p0 = p(k / steps), p1 = p((k + 1) / steps);
                        g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]);
                    }
                    g.stroke();
                }
            });
            for (const cv of this.cards) if (!cv.left) {
                const l = this.links.indexOf(cv.idx);
                const good = l >= 0 && b.answers[cv.idx] === b.exprs[l].value;
                this.drawCard(cv, good ? 'good' : (l >= 0 ? 'bad' : 'normal'));
            }
            this.lastAnswer = this.ctx.t('pairs', { a: right, b: this.links.length });
            this.stamp(this.ctx.t('timeUp'), '', 8 * U, this.bottom + 80 * U, -3, C.red, 44);
            this.phase = 'reveal'; this.phaseT = 2.2;
            this.fx!.on(Node.EventType.TOUCH_END, () => { if (this.phase === 'reveal') this.phaseT = 0; });
            return;
        }
        // level 1: write the answer in red pen into the slots
        if (this.q) {
            const e = this.q.solution;
            let ni = 0, oi = 0;
            for (const s of this.slots) {
                if (s.tile >= 0) { this.drawTile(this.tiles[s.tile], 'normal'); s.tile = -1; }
                if (s.slot.given !== null) { if (!s.slot.isResult) { if (s.slot.kind === 'num') ni++; else oi++; } continue; }
                const v = s.slot.isResult ? e.value : (s.slot.kind === 'num' ? e.nums[ni++] : e.ops[oi++]);
                s.label.string = pad(String(v)); s.label.color = C.red;
            }
            this.lastAnswer = exprText(e, e.value);
        }
        this.stamp(this.ctx.t('timeUp'), '', 8 * U, (this.top - 190 * U + this.bottom) / 2, -3, C.red, 44);
        this.phase = 'timeup'; this.phaseT = 1.6;
    }

    // ---------------------------------------------------------------- frame tick

    tick(dt: number): void {
        if (this.paused) return;
        switch (this.phase) {
            case 'q':
            case 'board': {
                this.playedMs += dt * 1000;
                this.timeLeft -= dt;
                const whole = Math.ceil(this.timeLeft);
                if (whole !== this.lastWhole) {
                    this.lastWhole = whole;
                    if (this.timeLeft > 0 && this.timeLeft <= Math.max(1.5, this.time * 0.3)) this.play('tick');
                }
                if (this.timeLeft <= 0) {
                    if (this.ctx.info.devMode) this.timeLeft = 0;    // developer mode: time up never ends the round
                    else { this.timeLeft = 0; this.drawTime(); this.onTimeUp(); break; }
                }
                this.drawTime();
                break;
            }
            case 'solved': case 'banner': case 'cleared': case 'l2intro':
                this.phaseT -= dt;
                if (this.phaseT <= 0) { const f = this.afterBanner; this.afterBanner = null; f?.(); }
                break;
            case 'timeup': case 'reveal':
                this.phaseT -= dt;
                if (this.phaseT <= 0) this.endRound();
                break;
            default:
                break;
        }
    }

    // ---------------------------------------------------------------- result

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
            extra: { question: this.qIndex, correct: this.correct, greats: this.greats, wrongs: this.wrongs, l2Boards: this.l2Total, l2Tier: this.l2Tier + 1 },
        });
        this.showResult(outcome);
    }

    /** Result (design artboard 5). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.phase = 'result';
        this.clearStage();
        setShown(this.hud, false);
        const { U, W } = this;
        const t = this.ctx.t.bind(this.ctx);
        const { n, g } = this.newOverlay('result');
        const cx = 12 * U;
        let y = this.top - 80 * U;
        const tu = makeText(n, t('timeUp'), Math.round(44 * U), C.red, 's'); tu.node.setPosition(cx, y); tu.node.angle = 3;
        y -= 50 * U;
        if (this.lastAnswer) {
            const s = this.inL2() ? this.lastAnswer : `${t('answer')} ${this.lastAnswer}`;
            makeText(n, s, Math.round((this.inL2() ? 20 : 22) * U), this.inL2() ? C.text : C.red, this.inL2() ? 'h' : 's', W - 90 * U)
                .node.setPosition(cx, y);
            y -= 48 * U;
        }
        // score card
        const cw = 230 * U, ch = 128 * U, cy = y - ch / 2;
        g.fillColor = C.ink; g.roundRect(cx - cw / 2 + 3 * U, cy - ch / 2 - 4 * U, cw, ch, 15 * U); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 2.5 * U; g.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 15 * U); g.fill(); g.stroke();
        makeText(n, t('roundScore'), Math.round(18 * U), C.muted, 'h').node.setPosition(cx, cy + 40 * U);
        makeText(n, String(o.score), Math.round(72 * U), C.ink, 's').node.setPosition(cx, cy - 12 * U);
        if (o.newBest && !o.trial) {
            const b = makeNode('newBest', n, 10, 10);
            b.setPosition(cx + cw / 2 - 10 * U, cy + ch / 2 + 4 * U); b.angle = -12;
            const bg = b.addComponent(Graphics);
            const bl = makeText(b, t('newBest'), Math.round(20 * U), C.text, 's');
            const draw = () => {
                if (!bl.isValid) return;
                const w = bl.node.getComponent(UITransform)!.width + 20 * U, h = 34 * U;
                bg.clear(); bg.fillColor = C.hi; bg.strokeColor = C.text; bg.lineWidth = 2 * U;
                bg.roundRect(-w / 2, -h / 2, w, h, 6 * U); bg.fill(); bg.stroke();
            };
            bl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
        }
        y = cy - ch / 2 - 40 * U;
        // stats
        const stats: [string, string, Color][] = [[t('yourBest'), String(o.best), C.ink], [t('correct'), String(this.correct), C.ink], [t('greats'), `×${this.greats}`, C.red]];
        stats.forEach(([k, v, col], i) => {
            const x = cx + (i - 1) * 96 * U;
            makeText(n, k, Math.round(18 * U), C.text, 'h').node.setPosition(x, y + 12 * U);
            makeText(n, v, Math.round(26 * U), col, 's').node.setPosition(x, y - 16 * U);
        });
        y -= 62 * U;
        const where = this.inL2() ? t('whereL2', { t: this.l2Tier + 1 })
            : t('whereL1', { tier: t(L1_TIERS[this.tier].key), n: this.qIndex - L1_TIERS.slice(0, this.tier).reduce((a, x) => a + x.count, 0), m: L1_TIERS[this.tier].count });
        makeText(n, t('reached', { where }), Math.round(18 * U), C.text, 'h', W - 90 * U).node.setPosition(cx, y);
        y -= 32 * U;
        const notes: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(t('unlocked', { game: name })));
            else if (o.progressText) notes.push(o.progressText);
            if (o.rank !== null) notes.push(t('rank', { r: o.rank }));
        } else notes.push(t('trialNote'));
        for (const s of notes) { makeText(n, s, Math.round(17 * U), C.green, 'h', W - 90 * U).node.setPosition(cx, y); y -= 28 * U; }
        const by = Math.max(this.bottom + 120 * U, Math.min(y - 40 * U, this.bottom + 180 * U));
        if (o.trial) this.button(n, t('trialAgain'), cx, by, 300 * U, 58 * U, true, () => this.ctx.requestTrialAgain(), 'ad', 20);
        else this.button(n, t('again'), cx, by, 240 * U, 58 * U, true, () => this.ctx.requestRestart(), 'retry', 26);
        this.button(n, t('toMap'), cx, by - 74 * U, 220 * U, 50 * U, false, () => this.ctx.requestExit(), 'map', 22);
    }

    /** Hand-drawn button: primary = ballpoint blue with white text, secondary = white with blue ink; thick bottom edge. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, primary: boolean,
        onTap: () => void, icon: BtnIcon, fontSize: number): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2 - 5 * U, w, h, 17 * U); g.fill();
        const face = makeNode('face', n, w, h);
        const fg = face.addComponent(Graphics);
        fg.fillColor = primary ? C.main : C.white; fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
        fg.roundRect(-w / 2, -h / 2, w, h, 16 * U); fg.fill(); fg.stroke();
        const col = primary ? C.white : C.ink;
        const lbl = makeText(face, s, Math.round(fontSize * U), col, 's');
        addBtnIcon(lbl, icon, Math.round(fontSize * 0.75 * U), col);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(0, -4 * U));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }
    /** Underlined text button with a "?" icon (design "Cách chơi"). */
    private linkButton(parent: Node, s: string, x: number, y: number, onTap: () => void): void {
        const U = this.U;
        const n = makeNode('link', parent, 200 * U, 44 * U);
        n.setPosition(x, y);
        const lbl = makeText(n, s, Math.round(22 * U), C.ink, 'h');
        addBtnIcon(lbl, 'help', Math.round(22 * U), C.ink);
        const ug = makeNode('u', n, 10, 10).addComponent(Graphics);
        const draw = () => {
            if (!lbl.isValid) return;
            const tw = lbl.node.getComponent(UITransform)!.width, lx = lbl.node.position.x;
            ug.clear(); ug.strokeColor = C.ink; ug.lineWidth = 2 * U;
            ug.moveTo(lx - tw / 2, -14 * U); ug.lineTo(lx + tw / 2, -14 * U); ug.stroke();
        };
        lbl.node.on(Node.EventType.SIZE_CHANGED, () => this.ticker.scheduleOnce(draw, 0));
        lbl.node.on(Node.EventType.TRANSFORM_CHANGED, draw);
        draw();
        n.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; this.play('button'); onTap(); });
    }
}

registerGame(NS, (ctx) => new LamToan(ctx));
