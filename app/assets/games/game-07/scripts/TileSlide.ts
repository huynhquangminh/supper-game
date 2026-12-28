import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity,
    TTFFont, tween, Vec3, Vec2, Size, Rect, Sprite, SpriteFrame, Texture2D, ImageAsset, EventTouch,
    HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-07 – Trượt Tranh / Tile Slide (temporary name). See GAME-DESIGN.md next to this folder;
 * design canvas https://claude.ai/artifact/Y54v3rGqUcFRKXZdEXM5pn (user 2026-11-24).
 *
 * Classic slide puzzle in the look of the old plastic toys. A round goes through levels: each level is one picture
 * cut into a grid; like the toy, the grid holds ALL the pieces and there is one extra free slot above the top-left
 * cell (user 2026-11-24). Pieces are shuffled at random; slide them back before the time runs out.
 * Rules (user 2026-11-24): grids 2×2 → 3×3 → 3×4 → 4×4 → 4×5, every grid twice, largest grid 4×5 (level 11+ repeats
 * 4×5 with less time). Each level takes a random picture from the pool of its grid's shape (16 square, 6 × 3:4, 7 × 4:5). Level score = number of pieces + seconds left. Time up = round over.
 * Square grids use toy frame A (yellow), tall grids frame B (cream).
 * Shuffle: random walk of the free cell from the solved board (always solvable), free cell brought back to the slot,
 * at least 70 % of the pieces out of place (2×2: at least 2).
 *
 * Fonts (design): Be Vietnam Pro (SIL OFL, Latin + Vietnamese subset, own copy in fonts/):
 *   ExtraBold 800 – title "TRANH" (66), title tiles "TRƯỢT" (28), score (28), steps (26–34), level pill (16),
 *                   time (18), main buttons (21–24), result score (96), "Ghép xong!" (28), "HẾT GIỜ!" (38), card titles (15–30)
 *   SemiBold 600  – secondary buttons (17), labels "ĐIỂM"/"BƯỚC" (11), "HẾT VÁN" (16), result rows (15), chips (14)
 *   Medium 500    – explanations (13–15)
 * Core's pause button sits over the top-left corner (the HUD leaves it free).
 * Sizes are in design units U: the design is 390 U wide, U = ctx.width / 390.
 *
 * Dev (browser Preview only): ?tsLevel=7 (start level), ?tsTime=0.3 (multiply every time limit, to test "time up").
 */
const NS = 'game-07';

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

// ---------------------------------------------------------------- levels, pictures

/** Grid of a level: C columns × R rows (3×4 = 3 wide, 4 tall). */
/** pic = index into PICS, drawn at random when the level starts (-1 until then). */
interface LevelSpec { level: number; C: number; R: number; time: number; pic: number }
/** Levels 1–10: every grid twice (user 2026-11-24). Times are play-test values. */
const TIERS: { C: number; R: number; time: number }[] = [
    { C: 2, R: 2, time: 20 }, { C: 3, R: 3, time: 60 }, { C: 3, R: 4, time: 100 }, { C: 4, R: 4, time: 180 }, { C: 4, R: 5, time: 270 },
];
/** Pictures (textures/picNN.png). Each level draws one at random from the pool matching its grid (user 2026-11-24). */
const PICS = ['pic01', 'pic02', 'pic03', 'pic04', 'pic05', 'pic06', 'pic07', 'pic08', 'pic09', 'pic10',
    'pic11', 'pic12', 'pic13', 'pic14', 'pic15', 'pic16', 'pic17', 'pic18', 'pic19',
    'pic20', 'pic21', 'pic22', 'pic23', 'pic24',
    'pic25', 'pic26', 'pic27', 'pic28', 'pic29'];   // round 4 (user 2026-12-27, art-src/game-07/pics/round4/prep.py)
type PoolKey = 'sq' | 'p34' | 'p45';
/** Indexes into PICS: square (2×2, 3×3, 4×4), 3:4 (3×4), 4:5 (4×5). */
const POOLS: Record<PoolKey, number[]> = { sq: [0, 1, 2, 3, 6, 7, 17, 19, 20, 21, 22, 24, 25, 26, 27, 28], p34: [4, 5, 10, 11, 12, 18], p45: [8, 9, 13, 14, 15, 16, 23] };
function poolOf(C: number, R: number): PoolKey { return C === R ? 'sq' : (C === 3 ? 'p34' : 'p45'); }
const PIC_NAMES: Record<'vi' | 'en', string[]> = {
    vi: ['Robot Bù Loong', 'Hộp sữa tuổi thơ', 'Rước đèn Trung thu', 'Lợn đàn', 'Toán 1 ngày xưa',
        'Chú Cuội cung trăng', 'Thánh Gióng', 'Đám cưới chuột', 'Thầy trò thỉnh kinh', 'Thả diều trên đê',
        'Phi hành gia và cún', 'Sơn Tinh, Thủy Tinh', 'Tiếng Việt 1 ngày xưa', 'Ngộ Không cưỡi mây', 'Em bé ôm gà', 'Cắm trại dưới sao',
        'Chăn trâu thổi sáo', 'Thả diều đồng lúa chín', 'Nhà ngoại',
        'Cổng trường', 'Bộ đội giúp dân', 'Ô ăn quan', 'Kéo co ngày hội', 'Bản đồ Việt Nam',
        'Hà Nội – Hồ Gươm', 'Ngọa Hổ Tàng Long', 'Sài Gòn', 'Lăng Chủ tịch Hồ Chí Minh', 'Mục đồng Đông Hồ'],
    en: ['Bolt the robot', 'Childhood milk box', 'Mid-Autumn lanterns', 'Pig herd', 'Old maths book',
        'Cuội on the Moon', 'Saint Gióng', 'The mouse wedding', 'Journey to the West', 'Kites on the dyke',
        'Astronaut and pup', 'Mountain god, Sea god', 'Old reading book', 'Monkey King on a cloud', 'Child with a rooster', 'Camping under the stars',
        'Flute on the buffalo', 'Kites over golden rice', "Grandma's house",
        'School gate', 'Soldiers help the farmers', 'Ô ăn quan (pebble game)', 'Tug of war', 'Map of Vietnam',
        'Hanoi – Sword Lake', 'Crouching tiger, hidden dragon', 'Saigon', 'Ho Chi Minh Mausoleum', 'Đông Hồ buffalo boy'],
};
/** Extra seconds on every level from the 3×3 grid on: +2 s (user 2026-12-04), +4 s (user 2026-12-15), +20 s (user 2026-12-27) = 26. */
const EXTRA_FROM_3X3 = 26;
function levelSpec(level: number, timeMul: number): LevelSpec {
    if (level <= 10) {
        const t = TIERS[Math.floor((level - 1) / 2)];
        const extra = t.C * t.R >= 9 ? EXTRA_FROM_3X3 : 0;
        return { level, C: t.C, R: t.R, time: Math.round((t.time + extra) * timeMul), pic: -1 };
    }
    // 11+: 4×5 again, 240 s then −20 s per level (floor 150 s)
    const time = Math.max(150, 240 - 20 * (level - 11)) + EXTRA_FROM_3X3;
    return { level, C: 4, R: 5, time: Math.round(time * timeMul), pic: -1 };
}

// ---------------------------------------------------------------- board with the toy's extra slot

/**
 * Like the old plastic toys (user 2026-11-24): the grid always holds ALL the pieces, and there is ONE extra cell
 * outside the grid, just above the top-left cell. Cells 0..N-1 = grid (row-major), cell N = the extra slot.
 * board[cell] = piece id, EMPTY = the free cell. Solved = every piece in its grid cell (so the slot is empty).
 */
const EMPTY = -1;
/** Share of a step a dragged piece must travel to slide in when released (user 2026-12-27: swipe controls). [Đề xuất] */
const DRAG_COMMIT = 0.35;
function cellRC(cell: number, C: number, R: number): [number, number] {
    return cell === C * R ? [-1, 0] : [Math.floor(cell / C), cell % C];
}
function cellAt(r: number, c: number, C: number, R: number): number {
    if (r === -1 && c === 0) return C * R;
    if (r < 0 || r >= R || c < 0 || c >= C) return -1;
    return r * C + c;
}
function neighbours(cell: number, C: number, R: number): number[] {
    const [r, c] = cellRC(cell, C, R), out: number[] = [];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = cellAt(r + dr, c + dc, C, R);
        if (n >= 0) out.push(n);
    }
    return out;
}
/**
 * Random shuffle that is always solvable: random walk of the free cell from the solved board (no immediate
 * back-step, 40 moves per piece), then the free cell walks back up/left into the slot so the grid starts full,
 * like the toy. Repeated until at least 70 % of the pieces are out of place (2×2: at least 2).
 */
function shuffleBoard(C: number, R: number): number[] {
    const N = C * R, need = N <= 4 ? 2 : Math.ceil(N * 0.7);
    for (;;) {
        const b: number[] = [];
        for (let i = 0; i < N; i++) b.push(i);
        b.push(EMPTY);
        let e = N, prev = -1;
        const steps = 40 * N + 20;
        for (let k = 0; k < steps; k++) {
            const all = neighbours(e, C, R), back = all.filter((n) => n !== prev);
            const nb = back.length ? back : all;   // the slot has one neighbour only
            const n = nb[Math.floor(Math.random() * nb.length)];
            b[e] = b[n]; b[n] = EMPTY; prev = e; e = n;
        }
        while (e !== N) {
            const r = Math.floor(e / C), c = e % C;
            const n = r > 0 ? e - C : (c > 0 ? e - 1 : N);
            b[e] = b[n]; b[n] = EMPTY; e = n;
        }
        let mis = 0;
        for (let i = 0; i < N; i++) if (b[i] !== i) mis++;
        if (mis >= need) return b;
    }
}

// ---------------------------------------------------------------- look

const C = {
    ink: new Color().fromHEX('#2A1E17'), cream: new Color().fromHEX('#FFF3DF'), dot: new Color().fromHEX('#F0DDBB'),
    orange: new Color().fromHEX('#F7743B'), yellow: new Color().fromHEX('#FFC845'), teal: new Color().fromHEX('#1FA88E'),
    sky: new Color().fromHEX('#6EC6F0'), red: new Color().fromHEX('#E8463A'), redText: new Color().fromHEX('#C8321F'),
    blue: new Color().fromHEX('#4DABF7'), muted: new Color().fromHEX('#6B5646'), text2: new Color().fromHEX('#4A3A2E'),
    white: new Color(255, 255, 255, 255), dash: new Color().fromHEX('#E3CFAE'),
    frameA: new Color().fromHEX('#FFC928'), recessA: new Color().fromHEX('#C99512'),
    frameB: new Color().fromHEX('#F1E4C2'), recessB: new Color().fromHEX('#B9A57A'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * a)); }

const STRINGS = {
    vi: {
        title1: 'GHÉP', title2: 'TRANH', sub: 'Ghép lại bức tranh trước khi hết giờ', best: 'Kỷ lục: {score} điểm',
        play: 'Chơi', howTo: 'Cách chơi', gotIt: 'Hiểu rồi, chơi!',
        tut1Title: '1. Vuốt để trượt', tut1: 'Ô trống nằm phía trên góc trái khay. Đặt ngón vào mảnh cạnh ô trống rồi vuốt về phía ô trống.',
        tut2Title: '2. Đẩy cả dãy', tut2: 'Vuốt mảnh cùng hàng hoặc cùng cột với ô trống về phía ô trống: cả dãy trượt theo.',
        tut3Title: '3. Ghép trước khi hết giờ', tut3: 'Mỗi cấp có giờ riêng. Lưới lớn dần: 2×2 → 3×3 → 3×4 → 4×4 → 4×5, mỗi lưới 2 lần.',
        tut4Title: '4. Giữ để xem tranh', tut4: 'Giữ nút con mắt để xem tranh gốc, nhưng đồng hồ chạy nhanh gấp đôi.',
        tutScore: 'Điểm mỗi cấp = số mảnh + số giây còn lại.',
        level: 'CẤP {n}', score: 'ĐIỂM', steps: 'BƯỚC', number: 'Số {n}',
        remember: 'Sẵn sàng!', grid: 'Lưới {g}', seconds: '{s} giây', pieces: '{n} mảnh',
        cleared: 'Ghép xong!', rowPieces: 'Số mảnh (lưới {g})', rowTime: 'Thời gian còn lại ({s} giây)',
        next: 'Tiếp theo: cấp {n} · lưới {g}', tapNext: 'Chạm để tiếp tục',
        timeUp: 'HẾT GIỜ!', almost: 'Suýt nữa thôi!', wrongLeft: 'Còn {n} mảnh sai chỗ', levelsDone: 'Đã ghép xong {n} cấp',
        peekX2: 'Đồng hồ ×2', holdPeek: 'Giữ xem',
        gameOver: 'HẾT VÁN', newBest: 'Kỷ lục mới!', yourBest: 'Kỷ lục của bạn', rank: 'Hạng tạm thời',
        stoppedAt: 'Dừng ở cấp', picsDone: '{n} tranh đã ghép',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván', trialNote: 'Ván chơi thử – không tính hạng',
        unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        title1: 'TILE', title2: 'SLIDE', sub: 'Put the picture back together before time runs out', best: 'Best: {score} points',
        play: 'Play', howTo: 'How to play', gotIt: 'Got it, play!',
        tut1Title: '1. Swipe to slide', tut1: 'The free slot sits above the top-left corner. Put a finger on a piece next to it and swipe towards it.',
        tut2Title: '2. Push a whole line', tut2: 'Swipe a piece in the same row or column as the empty cell towards it: the whole line slides.',
        tut3Title: '3. Beat the clock', tut3: 'Every level has its own time. Grids grow: 2×2 → 3×3 → 3×4 → 4×4 → 4×5, each twice.',
        tut4Title: '4. Hold to peek', tut4: 'Hold the eye button to see the picture, but the clock runs twice as fast.',
        tutScore: 'Level score = number of pieces + seconds left.',
        level: 'LEVEL {n}', score: 'SCORE', steps: 'MOVES', number: 'No. {n}',
        remember: 'Get ready!', grid: '{g} grid', seconds: '{s} sec', pieces: '{n} pieces',
        cleared: 'Done!', rowPieces: 'Pieces ({g} grid)', rowTime: 'Time left ({s} sec)',
        next: 'Next: level {n} · {g} grid', tapNext: 'Tap to continue',
        timeUp: "TIME'S UP!", almost: 'So close!', wrongLeft: '{n} pieces still out of place', levelsDone: '{n} levels completed',
        peekX2: 'Clock ×2', holdPeek: 'Hold',
        gameOver: 'GAME OVER', newBest: 'New best!', yourBest: 'Your best', rank: 'Temporary rank',
        stoppedAt: 'Stopped at level', picsDone: '{n} pictures completed',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again', trialNote: 'Trial round – not ranked',
        unlocked: '{game} unlocked!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const SOUNDS = ['slide', 'shuffle', 'clear', 'tick', 'timeup', 'start', 'button'] as const;
type SoundName = typeof SOUNDS[number];

/** Drives TileSlide.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game07TileSlideTicker')
export class Game07TileSlideTicker extends Component {
    owner: TileSlide | null = null;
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
type FontKind = 'xb' | 'sb' | 'md';
const FONTS: Record<FontKind, TTFFont | null> = { xb: null, sb: null, md: null };
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = k !== 'md'; }   // fallback while loading only
}
function makeText(parent: Node, s: string, size: number, col: Color, k: FontKind = 'sb', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, k);
    l.fontSize = size; l.lineHeight = Math.round(size * 1.35);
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
/** Left-aligned text that is only as wide as its content, anchored at its left edge (x = left edge). */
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
/**
 * Show / hide a node that holds Graphics. Do NOT use node.active for this (CLAUDE.md, bug 2026-11-24): a Graphics
 * switched back on may stay empty until its next redraw – the eye button and HUD vanished / flickered (2026-11-26).
 */
function setShown(n: Node | null, on: boolean): void {
    if (!n || !n.isValid) return;
    const op = n.getComponent(UIOpacity) ?? n.addComponent(UIOpacity);
    op.opacity = on ? 255 : 0;
}
function gridText(s: LevelSpec): string { return `${s.C}×${s.R}`; }

type Phase = 'loading' | 'menu' | 'intro' | 'playing' | 'cleared' | 'timeup' | 'result';

interface Piece { id: number; node: Node; outline: Graphics }

// ---------------------------------------------------------------- the game

export class TileSlide implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game07TileSlideTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private tex: (Texture2D | null)[] = PICS.map(() => null);
    private full: (SpriteFrame | null)[] = PICS.map(() => null);
    private readonly firstLevel: number;
    private readonly timeMul: number;

    private top = 0; private bottom = 0;

    // nodes
    private bgNode!: Node;
    private hud!: Node;
    private levelLabel!: Label;
    private scoreCaption!: Label;
    private scoreLabel!: Label;
    private timeBarG!: Graphics;
    private timeLabel!: Label;
    private stage: Node | null = null;         // frame + board of the current level
    private boardFx: Node | null = null;       // countdown bubble, stamps, peek picture (over the pieces)
    private footer: Node | null = null;
    private stepsLabel: Label | null = null;
    private stepsCaption: Label | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private spec: LevelSpec = levelSpec(1, 1);
    private board: number[] = [];
    private pieces: Piece[] = [];
    private tileW = 0; private tileH = 0; private gap = 0;
    private timeLeft = 0;
    private lastWhole = 0;
    private phaseT = 0;
    private countdownShown = 0;
    private peek = false;
    private peekNode: Node | null = null;
    private score = 0;
    private moves = 0;            // pieces moved in this level
    private totalMoves = 0;
    private taps = 0;
    private peekMs = 0;
    private playedMs = 0;
    private levelsDone = 0;
    private donePics: number[] = [];
    private queues: Record<PoolKey, number[]> = { sq: [], p34: [], p45: [] };
    private lastPic = -1;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.sfxOn = ctx.audio.sfx;
        this.firstLevel = Math.round(devNum('tsLevel', 1, 1, 99));
        this.timeMul = devNum('tsTime', 1, 0.05, 10);
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker = ctx.root.addComponent(Game07TileSlideTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts(), this.loadPictures()]).then(() => {
            [this.levelLabel, this.scoreLabel, this.timeLabel].forEach((l) => applyFont(l, 'xb'));
            applyFont(this.scoreCaption, 'sb');
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; this.setPeek(false); }
    resume(): void { this.paused = false; }
    /** "Play again" (pause menu or result screen): a new round starts right away. */
    restart(): void { this.paused = false; this.startRound(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; }
    onLanguageChanged(): void {
        if (this.phase === 'menu') { if (this.overlay?.name === 'tutorial') this.showTutorial(); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        else this.refreshHudTexts();
    }
    destroy(): void { this.ticker.owner = null; }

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
        return Promise.all([one('fonts/BeVietnamPro-ExtraBold'), one('fonts/BeVietnamPro-SemiBold'), one('fonts/BeVietnamPro-Medium')])
            .then(([xb, sb, md]) => { FONTS.xb = xb; FONTS.sb = sb; FONTS.md = md; });
    }
    /** Pictures are PNG (720 square, 600×800 or 640×800); pieces are sub-rectangles of the same texture. */
    private loadPictures(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(PICS.map((name, i) => new Promise<void>((res) => {
            b.load(`textures/${name}`, ImageAsset, (err: Error | null, img: ImageAsset) => {
                if (!err && img) {
                    const tex = new Texture2D();
                    tex.image = img;
                    tex.setFilters(Texture2D.Filter.LINEAR, Texture2D.Filter.LINEAR);
                    this.tex[i] = tex;
                    this.full[i] = this.frame(tex, 0, 0, img.width, img.height);
                }
                res();
            });
        }))).then(() => undefined);
    }
    private frame(tex: Texture2D, x: number, y: number, w: number, h: number): SpriteFrame {
        const sf = new SpriteFrame();
        sf.reset({ texture: tex, rect: new Rect(x, y, w, h), originalSize: new Size(w, h), offset: new Vec2(0, 0), isRotate: false });
        return sf;
    }
    private sprite(parent: Node, sf: SpriteFrame | null, w: number, h: number): Node {
        const n = makeNode('pic', parent, w, h);
        if (sf) {
            const s = n.addComponent(Sprite);
            s.sizeMode = Sprite.SizeMode.CUSTOM;
            s.trim = false;
            s.spriteFrame = sf;
            n.getComponent(UITransform)!.setContentSize(w, h);
        }
        return n;
    }

    // ---------------------------------------------------------------- scene

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.top = H / 2 - inset.top;
        this.bottom = -H / 2 + inset.bottom;
        const root = this.ctx.root;

        this.bgNode = makeNode('bg', root, W, H);
        this.drawGround(this.bgNode.addComponent(Graphics));

        // HUD: level pill (centre), score (right), time bar. Top-left stays free for Core's pause button.
        this.hud = makeNode('hud', root, W, H);
        const py = this.top - 36 * U;
        const pill = makeNode('pill', this.hud, 120 * U, 40 * U);
        pill.setPosition(0, py);
        const pg = pill.addComponent(Graphics);
        pg.fillColor = C.yellow; pg.strokeColor = C.ink; pg.lineWidth = 3 * U;
        pg.roundRect(-60 * U, -20 * U, 120 * U, 40 * U, 20 * U); pg.fill(); pg.stroke();
        this.levelLabel = makeText(pill, '', Math.round(16 * U), C.ink, 'xb');
        this.scoreCaption = makeText(this.hud, '', Math.round(11 * U), C.muted, 'sb', 120 * U, HorizontalTextAlignment.RIGHT);
        this.scoreCaption.node.setPosition(W / 2 - 16 * U - 60 * U, this.top - 22 * U);
        this.scoreLabel = makeText(this.hud, '0', Math.round(28 * U), C.ink, 'xb', 120 * U, HorizontalTextAlignment.RIGHT);
        this.scoreLabel.node.setPosition(W / 2 - 16 * U - 60 * U, this.top - 46 * U);
        const ty = this.top - 86 * U;
        const clock = makeNode('clock', this.hud, 24 * U, 24 * U);
        clock.setPosition(-W / 2 + 28 * U, ty);
        const cg = clock.addComponent(Graphics);
        cg.strokeColor = C.ink; cg.lineWidth = 2.6 * U; cg.lineCap = Graphics.LineCap.ROUND;
        cg.circle(0, -1 * U, 8.5 * U); cg.stroke();
        cg.moveTo(0, 3 * U); cg.lineTo(0, -1 * U); cg.lineTo(2.5 * U, -3 * U); cg.stroke();
        cg.moveTo(-2.5 * U, 10.5 * U); cg.lineTo(2.5 * U, 10.5 * U); cg.stroke();
        this.timeBarG = makeNode('timebar', this.hud, W, 24 * U).addComponent(Graphics);
        this.timeBarG.node.setPosition(0, ty);
        this.timeLabel = makeText(this.hud, '0:00', Math.round(18 * U), C.ink, 'xb', 52 * U, HorizontalTextAlignment.RIGHT);
        this.timeLabel.node.setPosition(W / 2 - 16 * U - 26 * U, ty);
        setShown(this.hud, false);
        this.refreshHudTexts();
    }

    private drawGround(g: Graphics): void {
        const { U, W, H } = this;
        g.fillColor = C.cream; g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.fillColor = C.dot;
        const step = 20 * U;
        for (let x = -W / 2 + step / 2; x < W / 2; x += step) for (let y = -H / 2 + step / 2; y < H / 2; y += step) g.circle(x, y, 1.6 * U);
        g.fill();
    }

    private play(name: SoundName): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, 1);
    }

    private refreshHudTexts(): void {
        this.levelLabel.string = this.ctx.t('level', { n: this.spec.level });
        this.scoreCaption.string = this.ctx.t('score');
        this.scoreLabel.string = String(this.score);
        if (this.stepsCaption) this.stepsCaption.string = this.ctx.t('steps');
    }

    private drawTimeBar(): void {
        const { U, W } = this;
        const g = this.timeBarG;
        const x0 = -W / 2 + 50 * U, x1 = W / 2 - 16 * U - 60 * U, w = x1 - x0, h = 20 * U;
        const frac = this.spec.time > 0 ? Math.max(0, Math.min(1, this.timeLeft / this.spec.time)) : 0;
        const low = frac <= 0.2;
        g.clear();
        g.fillColor = C.white; g.roundRect(x0, -h / 2, w, h, h / 2); g.fill();
        if (frac > 0) {
            const iw = Math.max(h - 6 * U, (w - 6 * U) * frac);
            g.fillColor = low ? C.red : C.teal;
            g.roundRect(x0 + 3 * U, -h / 2 + 3 * U, iw, h - 6 * U, (h - 6 * U) / 2); g.fill();
        }
        g.strokeColor = C.ink; g.lineWidth = 3 * U; g.roundRect(x0, -h / 2, w, h, h / 2); g.stroke();
        const s = Math.max(0, Math.ceil(this.timeLeft));
        this.timeLabel.string = `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
        this.timeLabel.color = low ? C.redText : C.ink;
    }

    // ---------------------------------------------------------------- overlays: menu, tutorial

    private clearOverlay(): void { this.overlay?.destroy(); this.overlay = null; }

    /** Full-screen overlay that swallows taps (buttons inside handle their own). */
    private newOverlay(name: string, dim = 0): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        if (dim > 0) { g.fillColor = withAlpha(C.ink, dim); g.rect(-W / 2, -H / 2, W, H); g.fill(); }
        else this.drawGround(g);
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design artboard 1): letter tiles "TRƯỢT", big "TRANH", toy frame preview, best, Play + How to play. */
    private showMenu(): void {
        this.phase = 'menu';
        this.clearStage();
        setShown(this.hud, false);
        const { U } = this;
        const { n, g } = this.newOverlay('menu');
        const top = this.top;

        // letter tiles + one empty slot
        const letters = this.ctx.t('title1').split('');
        const fills = [C.orange, C.yellow, C.sky, C.teal, C.white, C.orange];
        const tw = 48 * U, th = 52 * U, gp = 6 * U;
        const slots = letters.length + 1;
        const x0 = -((slots * tw + (slots - 1) * gp) / 2) + tw / 2;
        const ly = top - 118 * U;
        letters.forEach((ch, i) => {
            const t = makeNode('tile', n, tw, th);
            t.setPosition(x0 + i * (tw + gp), ly);
            t.angle = [-4, 3, -2, 4, -3, 2][i % 6];
            const tg = t.addComponent(Graphics);
            tg.fillColor = C.ink; tg.roundRect(-tw / 2, -th / 2 - 4 * U, tw, th, 10 * U); tg.fill();
            tg.fillColor = fills[i % fills.length]; tg.strokeColor = C.ink; tg.lineWidth = 3 * U;
            tg.roundRect(-tw / 2, -th / 2, tw, th, 10 * U); tg.fill(); tg.stroke();
            makeText(t, ch, Math.round(28 * U), C.ink, 'xb');
        });
        const ex = x0 + letters.length * (tw + gp);
        g.strokeColor = new Color().fromHEX('#C9A97E'); g.lineWidth = 3 * U;
        this.dashedRect(g, ex - tw / 2, ly - th / 2, tw, th, 6 * U);
        makeText(n, this.ctx.t('title2'), Math.round(66 * U), C.ink, 'xb').node.setPosition(0, ly - 78 * U);
        makeText(n, this.ctx.t('sub'), Math.round(15 * U), C.muted, 'md', 320 * U).node.setPosition(0, ly - 128 * U);

        // layout from the bottom up: How to play, Play, best score, then the preview frame fills what is left
        const b2 = this.bottom + 52 * U, b1 = b2 + 82 * U, by = b1 + 58 * U;
        const fTop = ly - 152 * U, fBot = by + 34 * U;
        const fs = Math.max(120 * U, Math.min(230 * U, fTop - fBot - 28 * U));
        const fy = (fTop + fBot) / 2;
        // toy frame A preview with picture 3, a few pieces swapped
        this.toyFrame(g, 0, fy, fs + 28 * U, fs + 28 * U, 'A', 22 * U);
        const recess = C.recessA;
        g.fillColor = recess; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(-fs / 2 - 4 * U, fy - fs / 2 - 4 * U, fs + 8 * U, fs + 8 * U, 10 * U); g.fill(); g.stroke();
        const order = [0, 2, 5, 3, 1, -1, 6, 4, 7];
        const tex = this.tex[2];
        const t3 = (fs - 2 * 4 * U) / 3;
        if (tex) {
            const pw = tex.width / 3, ph = tex.height / 3;
            order.forEach((id, cell) => {
                if (id < 0) return;
                const r = Math.floor(cell / 3), c = cell % 3, ir = Math.floor(id / 3), ic = id % 3;
                const p = this.sprite(n, this.frame(tex, ic * pw, ir * ph, pw, ph), t3, t3);
                p.setPosition(-fs / 2 + t3 / 2 + c * (t3 + 4 * U), fy + fs / 2 - t3 / 2 - r * (t3 + 4 * U));
                const og = makeNode('o', p, t3, t3).addComponent(Graphics);
                this.pieceOutline(og, t3, t3, false);
            });
        }

        // best + buttons
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        makeText(n, this.ctx.t('best', { score: best }), Math.round(15 * U), C.ink, 'sb').node.setPosition(0, by);
        this.button(n, this.ctx.t('play'), 0, b1, 300 * U, 62 * U, true, () => this.onPlay(), 'play', 24);
        this.button(n, this.ctx.t('howTo'), 0, b2, 240 * U, 52 * U, false, () => this.showTutorial(), 'help', 17);
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showTutorial(); return; }
        this.startRound();
    }

    /** How to play (design artboard 2): white card with four steps + "Got it, play!". */
    private showTutorial(): void {
        this.phase = 'menu';
        const { U, W } = this;
        const { n, g } = this.newOverlay('tutorial');
        g.fillColor = withAlpha(C.ink, 0.45); g.rect(-W / 2, -this.H / 2, W, this.H); g.fill();
        const cw = W - 44 * U;
        const steps: [string, string, (cx: number, cy: number) => void][] = [
            ['tut1Title', 'tut1', (cx, cy) => this.miniGrid(g, cx, cy, true)],
            ['tut2Title', 'tut2', (cx, cy) => this.miniRow(g, cx, cy)],
            ['tut3Title', 'tut3', (cx, cy) => {
                g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 3 * U;
                g.roundRect(cx - 44 * U, cy - 7 * U, 88 * U, 14 * U, 7 * U); g.fill(); g.stroke();
                g.fillColor = C.teal; g.roundRect(cx - 41 * U, cy - 4 * U, 52 * U, 8 * U, 4 * U); g.fill();
            }],
            ['tut4Title', 'tut4', (cx, cy) => this.eyeButton(g, cx, cy, 26 * U, C.sky, false)],
        ];
        // card between Core's pause button (top-left) and the bottom edge; rows shrink a little on short screens
        const aTop = this.top - 72 * U, aBot = this.bottom + 18 * U;
        const rowH = Math.max(80 * U, Math.min(92 * U, (aTop - aBot - 206 * U) / steps.length));
        const ch = 74 * U + steps.length * rowH + 50 * U + 82 * U;
        const cTop = Math.min(aTop, (aTop + aBot) / 2 + ch / 2);
        g.fillColor = C.ink; g.roundRect(-cw / 2, cTop - ch - 8 * U, cw, ch, 24 * U); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(-cw / 2, cTop - ch, cw, ch, 24 * U); g.fill(); g.stroke();
        const head = makeText(n, this.ctx.t('howTo'), Math.round(26 * U), C.ink, 'xb', cw - 80 * U, HorizontalTextAlignment.LEFT);
        head.node.setPosition(18 * U, cTop - 40 * U);
        const help = makeNode('help', n, 26 * U, 26 * U);
        help.setPosition(-cw / 2 + 34 * U, cTop - 40 * U);
        drawBtnIcon(help.addComponent(Graphics), 'help', 0, 0, 24 * U, C.ink);
        let y = cTop - 74 * U - rowH / 2;
        const tx = -cw / 2 + 130 * U, tw = cw / 2 - 18 * U - tx;
        for (const [tk, bk, art] of steps) {
            art(-cw / 2 + 20 * U + 48 * U, y);
            const tl = makeText(n, this.ctx.t(tk), Math.round(15 * U), C.ink, 'xb', tw, HorizontalTextAlignment.LEFT);
            tl.node.setPosition(tx + tw / 2, y + 26 * U);
            const bl = makeText(n, this.ctx.t(bk), Math.round(13 * U), C.text2, 'md', tw, HorizontalTextAlignment.LEFT);
            bl.verticalAlign = VerticalTextAlignment.TOP;
            bl.node.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
            bl.node.setPosition(tx + tw / 2, y + 14 * U);
            y -= rowH;
        }
        const sy = y + rowH / 2 - 26 * U;
        g.strokeColor = C.dash; g.lineWidth = 2 * U;
        this.dashedLine(g, -cw / 2 + 20 * U, sy + 22 * U, cw / 2 - 20 * U, 6 * U);
        makeText(n, this.ctx.t('tutScore'), Math.round(13 * U), C.text2, 'md', cw - 40 * U, HorizontalTextAlignment.LEFT).node.setPosition(0, sy);
        this.button(n, this.ctx.t('gotIt'), 0, cTop - ch + 48 * U, cw - 40 * U, 58 * U, true, () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.startRound();
        }, 'play', 21);
    }

    private miniGrid(g: Graphics, cx: number, cy: number, arrow: boolean): void {
        const U = this.U, s = 29 * U, gp = 2 * U, bw = 3 * s + 2 * gp + 4 * U;
        g.fillColor = C.recessA; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(cx - bw / 2, cy - bw / 2, bw, bw, 8 * U); g.fill(); g.stroke();
        const cols = [C.orange, C.yellow, C.teal, C.sky, null, C.white, C.red, C.yellow, C.teal];
        cols.forEach((c, i) => {
            if (!c) return;
            const r = Math.floor(i / 3), k = i % 3;
            const x = cx - bw / 2 + 2 * U + k * (s + gp), y = cy + bw / 2 - 2 * U - (r + 1) * s - r * gp;
            g.fillColor = c; g.roundRect(x, y, s, s, 4 * U); g.fill();
            g.strokeColor = C.ink; g.lineWidth = 1.5 * U; g.roundRect(x, y, s, s, 4 * U); g.stroke();
        });
        if (arrow) {
            g.strokeColor = C.white; g.lineWidth = 3.4 * U; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            g.moveTo(cx, cy - 14 * U); g.lineTo(cx, cy + 9 * U); g.moveTo(cx - 6 * U, cy + 3 * U); g.lineTo(cx, cy + 10 * U); g.lineTo(cx + 6 * U, cy + 3 * U); g.stroke();
        }
    }
    private miniRow(g: Graphics, cx: number, cy: number): void {
        const U = this.U, w = 96 * U, h = 34 * U;
        g.fillColor = C.recessA; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(cx - w / 2, cy - h / 2, w, h, 7 * U); g.fill(); g.stroke();
        for (let i = 0; i < 2; i++) {
            g.fillColor = C.yellow; g.roundRect(cx - w / 2 + 2 * U + i * 31 * U, cy - h / 2 + 2 * U, 29 * U, h - 4 * U, 4 * U); g.fill();
            g.strokeColor = C.ink; g.lineWidth = 2 * U; g.roundRect(cx - w / 2 + 2 * U + i * 31 * U, cy - h / 2 + 2 * U, 29 * U, h - 4 * U, 4 * U); g.stroke();
        }
        g.strokeColor = C.white; g.lineWidth = 3.2 * U; g.lineCap = Graphics.LineCap.ROUND;
        const ax = cx + 22 * U;
        g.moveTo(ax - 10 * U, cy); g.lineTo(ax + 10 * U, cy); g.moveTo(ax + 4 * U, cy + 6 * U); g.lineTo(ax + 11 * U, cy); g.lineTo(ax + 4 * U, cy - 6 * U); g.stroke();
    }
    private eyeButton(g: Graphics, cx: number, cy: number, r: number, col: Color, pressed: boolean): void {
        const U = this.U;
        if (!pressed) { g.fillColor = C.ink; g.circle(cx, cy - 5 * U, r); g.fill(); }
        const y = pressed ? cy - 5 * U : cy;
        g.fillColor = col; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.circle(cx, y, r); g.fill(); g.stroke();
        const e = r * 0.62;
        g.lineWidth = 2.4 * U;
        g.moveTo(cx - e, y);
        g.quadraticCurveTo(cx, y + e * 1.05, cx + e, y);
        g.quadraticCurveTo(cx, y - e * 1.05, cx - e, y);
        g.close(); g.stroke();
        g.circle(cx, y, e * 0.32); g.stroke();
    }
    private dashedRect(g: Graphics, x: number, y: number, w: number, h: number, d: number): void {
        const seg = (x1: number, y1: number, x2: number, y2: number) => {
            const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.floor(L / (2 * d)));
            for (let i = 0; i < n; i++) {
                const a = (i * 2 * d) / L, b = Math.min(1, (i * 2 * d + d) / L);
                g.moveTo(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a); g.lineTo(x1 + (x2 - x1) * b, y1 + (y2 - y1) * b);
            }
        };
        seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y);
        g.stroke();
    }
    private dashedLine(g: Graphics, x1: number, y: number, x2: number, d: number): void {
        for (let x = x1; x < x2; x += 2 * d) { g.moveTo(x, y); g.lineTo(Math.min(x2, x + d), y); }
        g.stroke();
    }

    // ---------------------------------------------------------------- toy frame + board

    /** Plastic toy frame: thick dark bottom edge, light top highlight. A = yellow, B = cream. */
    private toyFrame(g: Graphics, cx: number, cy: number, w: number, h: number, kind: 'A' | 'B', r: number): void {
        const U = this.U;
        g.fillColor = C.ink; g.roundRect(cx - w / 2, cy - h / 2 - 10 * U, w, h, r); g.fill();
        g.fillColor = kind === 'A' ? C.frameA : C.frameB; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(cx - w / 2, cy - h / 2, w, h, r); g.fill(); g.stroke();
        g.fillColor = withAlpha(C.white, 0.45);
        g.roundRect(cx - w / 2 + 10 * U, cy + h / 2 - 12 * U, w - 20 * U, 6 * U, 3 * U); g.fill();
    }
    /** Bevel of a printed plastic piece. */
    private pieceOutline(g: Graphics, w: number, h: number, wrong: boolean): void {
        const U = this.U;
        g.clear();
        g.strokeColor = withAlpha(C.white, 0.4); g.lineWidth = 2 * U;
        g.moveTo(-w / 2 + 2 * U, -h / 2 + 3 * U); g.lineTo(-w / 2 + 2 * U, h / 2 - 2 * U); g.lineTo(w / 2 - 3 * U, h / 2 - 2 * U); g.stroke();
        g.strokeColor = withAlpha(C.ink, 0.18); g.lineWidth = 3 * U;
        g.moveTo(w / 2 - 1.5 * U, h / 2 - 2 * U); g.lineTo(w / 2 - 1.5 * U, -h / 2 + 1.5 * U); g.lineTo(-w / 2 + 2 * U, -h / 2 + 1.5 * U); g.stroke();
        g.strokeColor = wrong ? C.red : withAlpha(C.ink, 0.55); g.lineWidth = (wrong ? 4 : 1.5) * U;
        g.rect(-w / 2 + g.lineWidth / 2, -h / 2 + g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); g.stroke();
    }

    private clearStage(): void {
        this.stage?.destroy();
        this.stage = null; this.boardFx = null; this.footer = null;
        this.stepsLabel = null; this.stepsCaption = null; this.peekNode = null;
        this.pieces = [];
    }

    /** Frame + header (title, number, reference picture) + board + footer for the current level. */
    private buildStage(): void {
        this.clearStage();
        const { U, W } = this;
        const s = this.spec, kind: 'A' | 'B' = s.C === s.R ? 'A' : 'B';
        const root = this.ctx.root;
        const stage = makeNode('stage', root, W, this.H);
        stage.setSiblingIndex(this.hud.getSiblingIndex());
        this.stage = stage;
        const g = stage.addComponent(Graphics);

        const fTop = this.top - 112 * U, fBot = this.bottom + 26 * U;
        const headerH = 106 * U, footerH = 86 * U;
        const fw = W - 28 * U;
        const maxBW = fw - 28 * U;
        const gap = 4 * U;
        this.gap = gap;
        // square cells (pictures have the grid's aspect); the board is R rows + the slot row above it
        const availH = (fTop - fBot) - headerH - footerH - 12 * U;
        const t = Math.min((maxBW - (s.C - 1) * gap) / s.C, (availH - s.R * gap) / (s.R + 1));
        this.tileW = t; this.tileH = t;
        const bw = s.C * t + (s.C - 1) * gap, bh = s.R * t + (s.R - 1) * gap;
        const fh = headerH + t + gap + bh + 12 * U + footerH;
        const fcy = (fTop + Math.max(fBot, fTop - fh)) / 2;
        const ftop = fcy + fh / 2;
        this.toyFrame(g, 0, fcy, fw, fh, kind, (kind === 'A' ? 28 : 20) * U);

        // header: title (2 lines) + number and picture name
        const tl = -fw / 2 + 20 * U;
        const c1 = kind === 'A' ? C.red : C.redText, c2 = kind === 'A' ? C.blue : C.redText;
        const ts = Math.round(30 * U), so = 3 * U;
        leftText(stage, this.ctx.t('title1'), ts, C.ink, 'xb', tl + so * 0.6, ftop - 28 * U - so);
        leftText(stage, this.ctx.t('title1'), ts, c1, 'xb', tl, ftop - 28 * U);
        leftText(stage, this.ctx.t('title2'), ts, C.ink, 'xb', tl + so * 0.6, ftop - 58 * U - so);
        leftText(stage, this.ctx.t('title2'), ts, c2, 'xb', tl, ftop - 58 * U);
        const lang = this.ctx.info.lang === 'en' ? 'en' : 'vi';
        const sub = `${this.ctx.t('number', { n: s.level })} · ${PIC_NAMES[lang][s.pic]}`;
        leftText(stage, sub, Math.round(12 * U), C.text2, 'sb', tl, ftop - 84 * U);

        // recess: the grid + the extra slot above its top-left cell, one shape
        const slotY = ftop - headerH - t / 2;                 // centre of the slot row
        const by = slotY - t / 2 - gap - bh / 2;              // centre of the grid
        const L = -bw / 2, o = 5 * U;
        const recess = kind === 'A' ? C.recessA : C.recessB;
        g.fillColor = recess; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(L - o, slotY - t / 2 - o, t + 2 * o, t + gap + 2 * o, 9 * U); g.fill(); g.stroke();
        g.roundRect(L - o, by - bh / 2 - o, bw + 2 * o, bh + 2 * o, 9 * U); g.fill(); g.stroke();
        g.fillColor = recess; g.rect(L - o + 1.5 * U, by + bh / 2 - 2 * U, t + 2 * o - 3 * U, o + 4 * U); g.fill();
        g.fillColor = withAlpha(C.ink, 0.25);
        g.rect(L - 2 * U, slotY + t / 2 - 2 * U, t + 4 * U, 5 * U); g.fill();
        g.rect(L + t + o, by + bh / 2 - 2 * U, bw - t - o + 2 * U, 5 * U); g.fill();

        // reference picture on the slot row, right side
        const thumbH = Math.min(t, 96 * U), thumbW = thumbH * s.C / s.R;
        const thx = bw / 2 - thumbW / 2, thy = slotY;
        g.fillColor = withAlpha(C.ink, 0.25); g.rect(thx - thumbW / 2, thy - thumbH / 2 - 3 * U, thumbW, thumbH); g.fill();
        this.sprite(stage, this.full[s.pic], thumbW, thumbH).setPosition(thx, thy);
        const og = makeNode('thumbline', stage, thumbW, thumbH);
        og.setPosition(thx, thy);
        const ogg = og.addComponent(Graphics);
        ogg.strokeColor = C.ink; ogg.lineWidth = 3 * U; ogg.rect(-thumbW / 2, -thumbH / 2, thumbW, thumbH); ogg.stroke();

        const board = makeNode('board', stage, bw, bh);
        board.setPosition(0, by);
        const tex = this.tex[s.pic];
        const N = s.C * s.R;
        for (let id = 0; id < N; id++) {
            let sf: SpriteFrame | null = null;
            if (tex) {
                const pw = tex.width / s.C, ph = tex.height / s.R;
                sf = this.frame(tex, (id % s.C) * pw, Math.floor(id / s.C) * ph, pw, ph);
            }
            const node = this.sprite(board, sf, t, t);
            const outline = makeNode('o', node, t, t).addComponent(Graphics);
            this.pieceOutline(outline, t, t, false);
            node.setPosition(this.cellPos(id));
            // swipe / drag like the real toy (user 2026-12-27; was: tap to slide)
            node.on(Node.EventType.TOUCH_START, (e: EventTouch) => this.dragStart(id, e));
            node.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => this.dragMove(e));
            node.on(Node.EventType.TOUCH_END, (e: EventTouch) => this.dragEnd(e));
            node.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => this.dragEnd(e));
            this.pieces.push({ id, node, outline });
        }
        this.boardFx = makeNode('boardfx', stage, bw, bh);
        this.boardFx.setPosition(0, by);

        // footer: moves + eye (hold to peek)
        const footer = makeNode('footer', stage, fw, footerH);
        footer.setPosition(0, ftop - fh + footerH / 2 + 4 * U);
        this.footer = footer;
        const fg = footer.addComponent(Graphics);
        const sx = -fw / 2 + 24 * U + 48 * U;
        fg.fillColor = C.white; fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
        fg.roundRect(sx - 48 * U, -28 * U, 96 * U, 56 * U, 12 * U); fg.fill(); fg.stroke();
        this.stepsCaption = makeText(footer, this.ctx.t('steps'), Math.round(11 * U), C.muted, 'sb');
        this.stepsCaption.node.setPosition(sx, 14 * U);
        this.stepsLabel = makeText(footer, '0', Math.round(24 * U), C.ink, 'xb');
        this.stepsLabel.node.setPosition(sx, -8 * U);
        const ex = fw / 2 - 24 * U - 33 * U;
        const eye = makeNode('eye', footer, 76 * U, 76 * U);
        eye.setPosition(ex, 4 * U);
        const eg = eye.addComponent(Graphics);
        const eyeCol = kind === 'A' ? C.red : C.blue;
        const drawEye = (p: boolean) => { eg.clear(); this.eyeButton(eg, 0, 0, 30 * U, eyeCol, p); };
        drawEye(false);
        const capt = makeText(footer, this.ctx.t('holdPeek'), Math.round(12 * U), C.text2, 'sb');
        capt.node.setPosition(ex - 66 * U, 0);
        eye.on(Node.EventType.TOUCH_START, () => { if (this.phase !== 'playing' || this.paused) return; drawEye(true); this.setPeek(true); });
        eye.on(Node.EventType.TOUCH_END, () => { drawEye(false); this.setPeek(false); });
        eye.on(Node.EventType.TOUCH_CANCEL, () => { drawEye(false); this.setPeek(false); });
    }

    private cellPos(cell: number): Vec3 {
        const s = this.spec, [r, c] = cellRC(cell, s.C, s.R);
        const bw = s.C * this.tileW + (s.C - 1) * this.gap, bh = s.R * this.tileH + (s.R - 1) * this.gap;
        return new Vec3(-bw / 2 + this.tileW / 2 + c * (this.tileW + this.gap), bh / 2 - this.tileH / 2 - r * (this.tileH + this.gap), 0);
    }

    // ---------------------------------------------------------------- round / level flow

    private startRound(): void {
        this.clearOverlay();
        this.score = 0; this.totalMoves = 0; this.taps = 0; this.peekMs = 0; this.playedMs = 0;
        this.levelsDone = 0; this.donePics = [];
        this.queues = { sq: [], p34: [], p45: [] };
        setShown(this.hud, true);
        this.ctx.roundStarted();
        this.startLevel(this.firstLevel);
    }

    /** Level start (user 2026-11-24): pieces already shuffled, 3-2-1 countdown, then play. */
    private startLevel(level: number): void {
        this.spec = levelSpec(level, this.timeMul);
        this.spec.pic = this.pickPic(poolOf(this.spec.C, this.spec.R));
        this.moves = 0;
        this.timeLeft = this.spec.time;
        this.lastWhole = Math.ceil(this.timeLeft);
        this.board = shuffleBoard(this.spec.C, this.spec.R);
        this.buildStage();
        this.board.forEach((id, cell) => { if (id !== EMPTY) this.pieces[id].node.setPosition(this.cellPos(cell)); });
        this.play('shuffle');
        this.refreshHudTexts();
        this.drawTimeBar();
        this.updateSteps();
        setShown(this.footer, false);
        // intro banner over the footer area
        const { U } = this;
        const ban = makeNode('intro', this.stage!, this.W, 80 * U);
        ban.setPosition(0, this.footer!.position.y);
        ban.name = 'introBanner';
        makeText(ban, this.ctx.t('remember'), Math.round(20 * U), C.ink, 'xb').node.setPosition(0, 16 * U);
        const chips = [this.ctx.t('grid', { g: gridText(this.spec) }), this.ctx.t('seconds', { s: this.spec.time }),
            this.ctx.t('pieces', { n: this.spec.C * this.spec.R })].join('  ·  ');
        makeText(ban, chips, Math.round(14 * U), C.text2, 'sb').node.setPosition(0, -14 * U);
        this.phase = 'intro';
        this.phaseT = 3;
        this.countdownShown = 0;
    }

    /** Random picture from the pool: every picture once (shuffled) before any repeats; never the same twice in a row. */
    private pickPic(k: PoolKey): number {
        let q = this.queues[k];
        if (!q.length) {
            q = POOLS[k].slice();
            for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
            if (q.length > 1 && q[0] === this.lastPic) [q[0], q[1]] = [q[1], q[0]];
            this.queues[k] = q;
        }
        this.lastPic = q.shift()!;
        return this.lastPic;
    }

    private showCountdown(n: number): void {
        const fx = this.boardFx;
        if (!fx) return;
        fx.removeAllChildren();
        const U = this.U, r = 48 * U;
        const b = makeNode('cd', fx, 2 * r, 2 * r);
        const g = b.addComponent(Graphics);
        g.fillColor = C.ink; g.circle(0, -5 * U, r); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 4 * U; g.circle(0, 0, r); g.fill(); g.stroke();
        makeText(b, String(n), Math.round(54 * U), C.ink, 'xb').node.setPosition(0, 2 * U);
        b.setScale(0.6, 0.6, 1);
        tween(b).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.play('tick');
    }

    /** End of the countdown: remove the bubble and the banner, the clock starts. */
    private beginPlay(): void {
        this.boardFx?.removeAllChildren();
        this.stage?.getChildByName('introBanner')?.destroy();
        setShown(this.footer, true);
        this.play('start');
        this.phase = 'playing';
    }

    /**
     * Drag / swipe (user 2026-12-27: "chạm rồi vuốt vào hướng mình muốn, giống ngoài đời"): put a finger on a piece in
     * the same row or column as the free cell and push it towards the free cell. The piece (and every piece between it
     * and the free cell) follows the finger along that line only; released past DRAG_COMMIT of a step, or flicked
     * fast, the line slides in, otherwise it springs back. Pushing the other way or sideways does nothing.
     */
    private drag: { id: number; cells: number[]; dx: number; dy: number; step: number; sx: number; sy: number; t0: number; off: number } | null = null;
    private dragStart(id: number, e: EventTouch): void {
        if (this.phase !== 'playing' || this.paused || this.drag) return;
        const s = this.spec;
        const i = this.board.indexOf(id), em = this.board.indexOf(EMPTY);
        const [ri, ci] = cellRC(i, s.C, s.R), [re, ce] = cellRC(em, s.C, s.R);
        if (i === em || (ri !== re && ci !== ce)) return;
        const dr = Math.sign(re - ri), dc = Math.sign(ce - ci);       // from the piece towards the free cell
        const cells: number[] = [];
        let r = ri, c = ci;
        while (!(r === re && c === ce)) { cells.push(cellAt(r, c, s.C, s.R)); r += dr; c += dc; }
        const p = e.getUILocation();
        this.drag = { id, cells, dx: dc, dy: -dr, step: dc ? this.tileW + this.gap : this.tileH + this.gap, sx: p.x, sy: p.y, t0: Date.now(), off: 0 };
        cells.forEach((cell) => tween(this.pieces[this.board[cell]].node).stop());
    }
    private dragMove(e: EventTouch): void {
        const d = this.drag;
        if (!d || this.phase !== 'playing' || this.paused) return;
        const p = e.getUILocation();
        const along = (p.x - d.sx) * d.dx + (p.y - d.sy) * d.dy;
        d.off = Math.max(0, Math.min(d.step, along));
        for (const cell of d.cells) {
            const base = this.cellPos(cell);
            this.pieces[this.board[cell]].node.setPosition(base.x + d.dx * d.off, base.y + d.dy * d.off, 0);
        }
    }
    private dragEnd(e: EventTouch): void {
        const d = this.drag;
        if (!d) return;
        this.dragMove(e);
        this.drag = null;
        const dt = Math.max(1, Date.now() - d.t0);
        const flick = d.off > 10 * this.U && d.off / dt > 0.6;          // fast short swipe (px per ms)
        if (this.phase === 'playing' && !this.paused && (d.off >= d.step * DRAG_COMMIT || flick)) { this.slideLine(d.id); return; }
        for (const cell of d.cells) {
            const n = this.pieces[this.board[cell]].node;
            tween(n).stop();
            tween(n).to(0.1, { position: this.cellPos(cell) }, { easing: 'quadOut' }).start();
        }
    }

    /** Slides the line from piece `id` one step towards the free cell (the piece must be in its row or column). */
    private slideLine(id: number): void {
        if (this.phase !== 'playing' || this.paused) return;
        this.taps++;
        const s = this.spec, N = s.C * s.R;
        const i = this.board.indexOf(id);
        let e = this.board.indexOf(EMPTY);
        const [ri, ci] = cellRC(i, s.C, s.R), [re, ce] = cellRC(e, s.C, s.R);
        if (i === e || (ri !== re && ci !== ce)) return;
        const dr = Math.sign(ri - re), dc = Math.sign(ci - ce);
        let moved = 0, r = re, c = ce;
        while (e !== i) {
            r += dr; c += dc;
            const from = cellAt(r, c, s.C, s.R);
            if (from < 0) return;   // cannot happen (same line, inside the board)
            const pid = this.board[from];
            this.board[e] = pid;
            tween(this.pieces[pid].node).stop();
            tween(this.pieces[pid].node).to(0.09, { position: this.cellPos(e) }, { easing: 'quadOut' }).start();
            e = from; moved++;
        }
        this.board[i] = EMPTY;
        this.moves += moved; this.totalMoves += moved;
        this.updateSteps();
        this.play('slide');
        let done = true;
        for (let k = 0; k < N; k++) if (this.board[k] !== k) { done = false; break; }
        if (done) this.onSolved();
    }

    private updateSteps(): void { if (this.stepsLabel) this.stepsLabel.string = String(this.moves); }

    private setPeek(on: boolean): void {
        if (on && (this.phase !== 'playing' || this.paused)) on = false;
        if (on === this.peek) return;
        this.peek = on;
        if (on && this.boardFx) {
            const s = this.spec, bw = s.C * this.tileW + (s.C - 1) * this.gap, bh = s.R * this.tileH + (s.R - 1) * this.gap;
            const n = makeNode('peek', this.boardFx, bw, bh);
            const p = this.sprite(n, this.full[s.pic], bw, bh);
            p.addComponent(UIOpacity).opacity = 240;
            const U = this.U;
            const tag = makeNode('tag', n, 140 * U, 32 * U);
            tag.setPosition(0, bh / 2 - 28 * U);
            const tg = tag.addComponent(Graphics);
            tg.fillColor = C.ink; tg.roundRect(-70 * U, -16 * U, 140 * U, 32 * U, 16 * U); tg.fill();
            makeText(tag, this.ctx.t('peekX2'), Math.round(14 * U), C.white, 'xb');
            this.peekNode = n;
        } else {
            this.peekNode?.destroy();
            this.peekNode = null;
        }
    }

    /** Level complete (design artboard 6): seamless picture, glow, score card, then the next level. */
    private onSolved(): void {
        this.setPeek(false);
        const s = this.spec, N = s.C * s.R;
        const secs = Math.max(0, Math.floor(this.timeLeft));
        const gain = N + secs;
        this.score += gain;
        this.levelsDone++;
        this.donePics.push(s.pic);
        this.refreshHudTexts();
        this.pieces.forEach((p) => p.outline.clear());
        this.play('clear');
        this.phase = 'cleared';
        this.phaseT = 2.2;

        const { U, W } = this;
        // glow around the board
        if (this.boardFx) {
            const bw = s.C * this.tileW + (s.C - 1) * this.gap, bh = s.R * this.tileH + (s.R - 1) * this.gap;
            const gl = makeNode('glow', this.boardFx, bw, bh).addComponent(Graphics);
            gl.strokeColor = withAlpha(C.yellow, 0.9); gl.lineWidth = 6 * U;
            gl.roundRect(-bw / 2 - 2 * U, -bh / 2 - 2 * U, bw + 4 * U, bh + 4 * U, 8 * U); gl.stroke();
        }
        // score card over the footer
        const { n, g } = this.newOverlay('cleared', 0.0001);
        n.on(Node.EventType.TOUCH_END, () => { if (this.phase === 'cleared' && this.phaseT < 1.6) this.phaseT = 0; });
        const cw = W - 48 * U, ch = 150 * U;
        const cy = this.bottom + 40 * U + ch / 2 + 46 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2, cy - ch / 2 - 6 * U, cw, ch, 20 * U); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(-cw / 2, cy - ch / 2, cw, ch, 20 * U); g.fill(); g.stroke();
        const rw = cw - 40 * U;
        makeText(n, this.ctx.t('cleared'), Math.round(28 * U), C.ink, 'xb', rw, HorizontalTextAlignment.LEFT).node.setPosition(0, cy + ch / 2 - 34 * U);
        makeText(n, `+${gain}`, Math.round(30 * U), new Color().fromHEX('#D9541A'), 'xb', rw, HorizontalTextAlignment.RIGHT).node.setPosition(0, cy + ch / 2 - 34 * U);
        const rows: [string, string][] = [
            [this.ctx.t('rowPieces', { g: gridText(s) }), `+${N}`],
            [this.ctx.t('rowTime', { s: secs }), `+${secs}`],
        ];
        let y = cy + ch / 2 - 74 * U;
        for (const [k, v] of rows) {
            makeText(n, k, Math.round(14 * U), C.ink, 'md', rw, HorizontalTextAlignment.LEFT).node.setPosition(0, y);
            makeText(n, v, Math.round(14 * U), C.ink, 'xb', rw, HorizontalTextAlignment.RIGHT).node.setPosition(0, y);
            y -= 26 * U;
        }
        const nx = levelSpec(s.level + 1, this.timeMul);
        makeText(n, this.ctx.t('next', { n: nx.level, g: gridText(nx) }), Math.round(14 * U), C.ink, 'sb').node.setPosition(0, cy - ch / 2 - 30 * U);
        makeText(n, this.ctx.t('tapNext'), Math.round(13 * U), C.muted, 'md').node.setPosition(0, cy - ch / 2 - 52 * U);
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }

    /** Time up (design artboard 7): stamp, wrong pieces outlined red, "so close" card, then the result. */
    private onTimeUp(): void {
        this.setPeek(false);
        this.timeLeft = 0;
        this.drawTimeBar();
        const s = this.spec, N = s.C * s.R;
        let wrong = 0;
        for (let cell = 0; cell <= N; cell++) {
            const id = this.board[cell];
            if (id === EMPTY) continue;
            const p = this.pieces[id];
            const bad = id !== cell;
            if (bad) wrong++;
            this.pieceOutline(p.outline, this.tileW, this.tileH, bad);
            if (!bad) p.node.addComponent(UIOpacity).opacity = 170;
        }
        this.play('timeup');
        const { U, W } = this;
        if (this.boardFx) {
            const st = makeNode('stamp', this.boardFx, 260 * U, 74 * U);
            st.angle = 8;
            const sg = st.addComponent(Graphics);
            sg.fillColor = C.white; sg.strokeColor = C.redText; sg.lineWidth = 5 * U;
            sg.roundRect(-130 * U, -37 * U, 260 * U, 74 * U, 14 * U); sg.fill(); sg.stroke();
            makeText(st, this.ctx.t('timeUp'), Math.round(36 * U), C.redText, 'xb');
            st.setScale(1.6, 1.6, 1);
            tween(st).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'quadIn' }).start();
        }
        const { n, g } = this.newOverlay('timeup', 0.0001);
        const cw = W - 48 * U, ch = 118 * U;
        const cy = this.bottom + 40 * U + ch / 2 + 46 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2, cy - ch / 2 - 6 * U, cw, ch, 20 * U); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(-cw / 2, cy - ch / 2, cw, ch, 20 * U); g.fill(); g.stroke();
        makeText(n, this.ctx.t('almost'), Math.round(24 * U), C.ink, 'xb').node.setPosition(0, cy + 30 * U);
        makeText(n, this.ctx.t('wrongLeft', { n: wrong }), Math.round(14 * U), C.redText, 'sb').node.setPosition(0, cy);
        makeText(n, this.ctx.t('levelsDone', { n: this.levelsDone }), Math.round(14 * U), C.text2, 'md').node.setPosition(0, cy - 26 * U);
        this.phase = 'timeup';
        this.phaseT = 1.8;
    }

    // ---------------------------------------------------------------- frame tick

    tick(dt: number): void {
        if (this.paused) return;
        switch (this.phase) {
            case 'intro': {
                this.phaseT -= dt;
                const n = Math.ceil(this.phaseT);
                if (n > 0 && n !== this.countdownShown) { this.countdownShown = n; this.showCountdown(n); }
                if (this.phaseT <= 0) this.beginPlay();
                break;
            }
            case 'playing': {
                this.playedMs += dt * 1000;
                if (this.peek) this.peekMs += dt * 1000;
                this.timeLeft -= dt * (this.peek ? 2 : 1);
                const whole = Math.ceil(this.timeLeft);
                if (whole !== this.lastWhole) {
                    this.lastWhole = whole;
                    if (this.timeLeft > 0 && this.timeLeft <= this.spec.time * 0.2) this.play('tick');
                }
                this.drawTimeBar();
                if (this.timeLeft <= 0) {
                    if (this.ctx.info.devMode) this.timeLeft = 0;      // developer mode: time up does not end the round
                    else this.onTimeUp();
                }
                break;
            }
            case 'cleared':
                this.phaseT -= dt;
                if (this.phaseT <= 0) { this.clearOverlay(); this.startLevel(this.spec.level + 1); }
                break;
            case 'timeup':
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
            extra: { level: this.spec.level, levelsDone: this.levelsDone, moves: this.totalMoves, peekMs: Math.round(this.peekMs) },
        });
        this.showResult(outcome);
    }

    /** Result (design artboard 8, common layout): GAME OVER, score, new best, pictures done, rows, buttons. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.phase = 'result';
        this.clearStage();
        setShown(this.hud, false);
        const { U, W } = this;
        const { n, g } = this.newOverlay('result');
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

        let y = this.top - 70 * U;
        makeText(n, this.ctx.t('gameOver'), Math.round(16 * U), C.muted, 'sb').node.setPosition(0, y);
        y -= 64 * U;
        makeText(n, String(o.score), Math.round(96 * U), C.ink, 'xb').node.setPosition(0, y);
        y -= 66 * U;
        if (o.newBest && !o.trial) {
            const b = makeNode('badge', n);
            b.setPosition(0, y);
            const bg = b.addComponent(Graphics);
            const bl = makeText(b, this.ctx.t('newBest'), Math.round(15 * U), C.ink, 'xb');
            const draw = () => {
                if (!bl.isValid) return;
                const w = bl.node.getComponent(UITransform)!.width + 28 * U, h = 32 * U;
                bg.clear();
                bg.fillColor = C.ink; bg.roundRect(-w / 2, -h / 2 - 4 * U, w, h, 14 * U); bg.fill();
                bg.fillColor = C.yellow; bg.strokeColor = C.ink; bg.lineWidth = 3 * U;
                bg.roundRect(-w / 2, -h / 2, w, h, 14 * U); bg.fill(); bg.stroke();
            };
            bl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            y -= 50 * U;
        } else y -= 10 * U;

        // pictures completed in this round
        if (this.donePics.length) {
            makeText(n, this.ctx.t('picsDone', { n: this.donePics.length }), Math.round(13 * U), C.muted, 'sb').node.setPosition(0, y);
            y -= 32 * U;
            const shown = this.donePics.slice(-7), ts = 40 * U, gp = 6 * U;
            const x0 = -((shown.length * ts + (shown.length - 1) * gp) / 2) + ts / 2;
            shown.forEach((pi, i) => {
                const x = x0 + i * (ts + gp);
                g.fillColor = C.ink; g.roundRect(x - ts / 2 - 2.5 * U, y - ts / 2 - 2.5 * U, ts + 5 * U, ts + 5 * U, 8 * U); g.fill();
                const tex = this.tex[pi];
                if (tex) {   // centre square crop of the picture
                    const side = Math.min(tex.width, tex.height);
                    this.sprite(n, this.frame(tex, (tex.width - side) / 2, (tex.height - side) / 2, side, side), ts, ts).setPosition(x, y);
                }
            });
            y -= 46 * U;
        }

        const rows: [string, string][] = [[this.ctx.t('stoppedAt'), `${this.spec.level} · ${gridText(this.spec)}`], [this.ctx.t('yourBest'), String(o.best)]];
        const notes: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(this.ctx.t('unlocked', { game: name })));
            else if (o.progressText) notes.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), `#${o.rank}`]);
        } else notes.push(this.ctx.t('trialNote'));
        const cw = W - 48 * U, rowH = 46 * U;
        const ch = rows.length * rowH + notes.length * 34 * U + 12 * U;
        const cTop = y + 6 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2, cTop - ch - 6 * U, cw, ch, 20 * U); g.fill();
        g.fillColor = C.white; g.strokeColor = C.ink; g.lineWidth = 4 * U;
        g.roundRect(-cw / 2, cTop - ch, cw, ch, 20 * U); g.fill(); g.stroke();
        const rw = cw - 40 * U;
        let ry = cTop - 6 * U - rowH / 2;
        rows.forEach(([k, v], i) => {
            makeText(n, k, Math.round(15 * U), C.ink, 'sb', rw, HorizontalTextAlignment.LEFT).node.setPosition(0, ry);
            makeText(n, v, Math.round(18 * U), C.ink, 'xb', rw, HorizontalTextAlignment.RIGHT).node.setPosition(0, ry);
            if (i < rows.length - 1 || notes.length) {
                g.strokeColor = C.dash; g.lineWidth = 2 * U;
                this.dashedLine(g, -rw / 2, ry - rowH / 2, rw / 2, 6 * U);
            }
            ry -= rowH;
        });
        for (const s of notes) {
            makeText(n, s, Math.round(14 * U), new Color().fromHEX('#13806B'), 'xb', rw).node.setPosition(0, ry + rowH / 2 - 17 * U);
            ry -= 34 * U;
        }

        const by = Math.min(cTop - ch - 56 * U, this.bottom + 150 * U);
        if (o.trial) this.button(n, this.ctx.t('trialAgain'), 0, by, 320 * U, 62 * U, true, () => this.ctx.requestTrialAgain(), 'ad', 18);
        else this.button(n, this.ctx.t('again'), 0, by, 300 * U, 62 * U, true, () => this.ctx.requestRestart(), 'retry', 22);
        this.button(n, this.ctx.t('toMap'), 0, by - 82 * U, 240 * U, 52 * U, false, () => this.ctx.requestExit(), 'map', 17);
    }

    /** Design button: flat fill, dark outline, thick bottom edge. Primary = orange, secondary = white; ink text + icon. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, primary: boolean,
        onTap: () => void, icon: BtnIcon, fontSize: number): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2 - (primary ? 6 : 5) * U, w, h, 18 * U); g.fill();
        const face = makeNode('face', n, w, h);
        const fg = face.addComponent(Graphics);
        fg.fillColor = primary ? C.orange : C.white; fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
        fg.roundRect(-w / 2, -h / 2, w, h, (primary ? 18 : 16) * U); fg.fill(); fg.stroke();
        const lbl = makeText(face, s, Math.round(fontSize * U), C.ink, primary ? 'xb' : 'sb');
        addBtnIcon(lbl, icon, Math.round(fontSize * 0.85 * U), C.ink);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(0, -4 * U));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }
}

registerGame(NS, (ctx) => new TileSlide(ctx));
