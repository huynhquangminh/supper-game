import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, AudioClip, AudioSource,
    EventTouch, tween, Tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import { Floor, SIZES, UNDOS, blockedBy, floorTime, isStuck, makeFloor, near, points, praise, repeats } from './Rules';
import { Shape, Theme, THEMES, TILES, TileState } from './TileArt';
const { ccclass } = _decorator;

/**
 * game-21 – Nối số / Number Path (see GAME-DESIGN.md next to this folder).
 *
 * A grid shows a few numbers. The player picks the first cell and draws ONE line through every free cell; the cells count
 * 1, 2, 3... along the line and must agree with the numbers shown (user 2026-12-27). Endless; every floor has its own clock (user 2026-12-27).
 *
 * FONT = design canvas https://claude.ai/artifact/YJPCUZxcXEkBJ8H7sTkRvh (CLAUDE.md rule 5), SIL OFL, full Vietnamese, own copies in fonts/:
 *   Phudu Black 900: title 86 (EN 44), score 60 (result 148), praise 64, titles 46-50, result boxes 36, clock 34, big button 30, step titles 23,
 *                    numbers in the cells 0.62 of their badge
 *   Mulish ExtraBold 800: small buttons 17, message line 18 · Mulish Bold 700: other text 15-18
 * Colours: THEMES in TileArt.ts (one set per floor type; main colour #F2C230).
 *
 * Floor types (user): normal (cement tiles), keyboard, ice, chess board; drawn at random for every round, no ad needed.
 * Start of a floor (user): covered cells -> the lids fly off -> the given numbers spin fast and stop -> only then the clock runs.
 * The line may be taken back ONCE per round (user 2026-12-27): dragging back in one go, cutting it with a tap, starting elsewhere or the
 * button all cost the same single turn. No turn left and nowhere to go: the line is wiped and drawn again, the clock keeps running.
 * Every floor starts with a full clock of its own; running out on any floor ends the round.
 *
 * Dev (browser Preview): ?nsGod=1 (the clock stands still), ?nsSize=1..7 (first grid size), ?nsFloor=tile|key|ice|chess, ?nsTime=N (seconds for every floor).
 *
 * Graphics ignore a partial UIOpacity (only 0 / 255 works): drawings are scaled away, never faded.
 */
const NS = 'game-21';

// ---------------------------------------------------------------- colours, shapes

const cache = new Map<string, Color>();
function col(hex: string, a = 255): Color {
    const key = hex + a;
    let c = cache.get(key);
    if (!c) { c = new Color().fromHEX(hex); c.a = a; cache.set(key, c); }
    return c;
}
function box(g: Graphics, c: string, x: number, y: number, w: number, h: number, r: number, a = 255): void {
    g.fillColor = col(c, a);
    if (r > 0) g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x - w / 2, y - h / 2, w, h);
    g.fill();
}
/** Tile drawing (0..100 box, y down) with its centre at (x, y), s wide. */
function drawTile(g: Graphics, art: Shape[], x: number, y: number, s: number): void {
    const k = s / 100;
    for (const [c, ...polys] of art) {
        g.fillColor = col(c);
        for (const p of polys) {
            for (let i = 0; i < p.length; i += 2) {
                const px = x + (p[i] - 50) * k, py = y + (50 - p[i + 1]) * k;
                if (i) g.lineTo(px, py); else g.moveTo(px, py);
            }
            g.close(); g.fill();
        }
    }
}
function drawRoute(g: Graphics, t: Theme, p: number[], s: number): void {
    if (p.length < 4) return;
    g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
    for (const [c, w] of [[t.edge, 0.26], [t.line, 0.15]] as [string, number][]) {
        g.strokeColor = col(c); g.lineWidth = s * w;
        for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]);
        g.stroke();
    }
}

type BtnIcon = 'play' | 'retry' | 'map' | 'ad' | 'help' | 'erase';
function drawBtnIcon(g: Graphics, kind: BtnIcon, cx: number, cy: number, s: number, c: Color): void {
    const h = s / 2;
    g.lineWidth = Math.max(2, s * 0.13);
    g.strokeColor = c; g.fillColor = c;
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    const arc = (a0: number, a1: number, r: number, ox: number, oy: number, steps = 20) => {
        for (let i = 0; i <= steps; i++) {
            const a = a0 + (a1 - a0) * i / steps, x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
    };
    if (kind === 'play') {
        g.moveTo(cx - h * 0.55, cy + h * 0.8); g.lineTo(cx + h * 0.85, cy); g.lineTo(cx - h * 0.55, cy - h * 0.8); g.close(); g.fill();
    } else if (kind === 'retry') {
        const r = h * 0.78, a0 = Math.PI * 0.62, a1 = a0 + Math.PI * 1.62;
        arc(a0, a1, r, cx, cy); g.stroke();
        const ex = cx + Math.cos(a1) * r, ey = cy + Math.sin(a1) * r, tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1), L = h * 0.55;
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
    } else if (kind === 'erase') {
        const p = (x: number, y: number): [number, number] => [cx + (x - 12) / 12 * h, cy + (12 - y) / 12 * h];
        g.moveTo(...p(9, 20)); g.lineTo(...p(3, 14)); g.lineTo(...p(14, 3)); g.lineTo(...p(21, 10)); g.lineTo(...p(11, 20)); g.close(); g.stroke();
        g.moveTo(...p(8, 9)); g.lineTo(...p(15, 16)); g.stroke();
        g.moveTo(...p(9, 20)); g.lineTo(...p(21, 20)); g.stroke();
    } else {
        g.circle(cx, cy, h * 0.92); g.stroke();
        arc(Math.PI, -Math.PI / 3, h * 0.3, cx, cy + h * 0.28, 12);
        g.lineTo(cx, cy - h * 0.18); g.stroke();
        g.circle(cx, cy - h * 0.52, g.lineWidth * 0.6); g.fill();
    }
}
/** Icon to the left of a centred label; the pair is re-centred whenever the label's size changes (font arrives). */
function addBtnIcon(label: Label, kind: BtnIcon, size: number, c: Color): void {
    label.overflow = Label.Overflow.NONE;
    label.enableWrapText = false;
    const base = label.node.position.clone(), n = makeNode('icon', label.node.parent!, size, size);
    drawBtnIcon(n.addComponent(Graphics), kind, 0, 0, size, c);
    const gap = size * 0.45;
    const layout = () => {
        if (!label.isValid || !n.isValid) return;
        const tw = label.node.getComponent(UITransform)!.width, total = size + gap + tw;
        n.setPosition(base.x - total / 2 + size / 2, base.y);
        label.node.setPosition(base.x - total / 2 + size + gap + tw / 2, base.y);
    };
    label.node.on(Node.EventType.SIZE_CHANGED, layout);
    layout();
}

// ---------------------------------------------------------------- timings ([Đề xuất]; tune after play-testing)

const T = {
    lids: 0.42,                 // a new floor stays covered this long (the first one waits for "Chạm để chơi")
    lidStep: 0.07, lidFly: 0.24,        // the lids fly off diagonal by diagonal
    rollFirst: 0.42, rollNext: 0.17, rollTick: 0.055,       // spinning numbers: first stop, each next one, change of digit
    done: 1.25,                 // praise, then the next floor
    stuck: 0.75,                // the stuck line is shown this long before it is wiped
    over: 2.1,                  // time is up: the machine's line is shown
    note: 1.6, low: 5,
};

// ---------------------------------------------------------------- strings

const STRINGS = {
    vi: {
        title: 'NỐI SỐ', sub: 'Một nét liền, lát kín sàn', best: 'Kỷ lục: {n}', random: 'Mỗi ván một sàn ngẫu nhiên', play: 'Chơi', howTo: 'Cách chơi',
        tile: 'Gạch bông', key: 'Bàn phím', ice: 'Sàn băng', chess: 'Cờ vua',
        s1: 'Chọn ô đầu', s1t: 'Chạm một ô trống. Ô đó là số 1. Nghĩ kỹ nhé, cả ván chỉ được thu hồi 1 lần.', s2: 'Kéo tới số', s2t: 'Mỗi ô đi qua tăng 1. Tới ô số 4 phải đúng là ô thứ 4.',
        s3: 'Lát kín sàn', s3t: 'Một nét qua hết ô trống, vòng qua vật cản. Mỗi sàn có giờ riêng, càng nhanh càng nhiều điểm.',
        waitTap: 'Chạm để chơi', floor: 'Sàn {n}', erase: 'Thu hồi ×{n}', noUndo: 'Hết lượt thu hồi rồi', stuckUndo: 'Bị kẹt! Bạn còn 1 lượt thu hồi', stuck: 'Bị kẹt! Vẽ lại từ đầu nhé',
        first: 'Chạm một ô để bắt đầu nét vẽ', next: 'Ô tiếp theo là số {n}', gain: '+{p} điểm', answer: 'Một cách đi đúng là đây',
        eWall: 'Ô này bị chặn, vẽ vòng qua nhé', eStart: 'Ô này là số {v}, không bắt đầu ở đây được', eOther: 'Ô này là số {v}, nét của bạn mới tới {n}', eTaken: 'Số {n} nằm ở ô kia rồi, đi hướng khác',
        p2a: 'QUÁ GIỎI!', p2b: 'ĐỈNH THẬT!', p1a: 'TUYỆT VỜI!', p1b: 'QUÁ ĐÃ!', p0a: 'KÍN SÀN!', p0b: 'KÍN SÀN!',
        timeUp: 'Hết giờ!', trialOver: 'Hết ván chơi thử', pts: 'điểm', newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục', floors: 'Sàn xong',
        again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng và không tính mở khóa.', unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        title: 'NUMBER PATH', sub: 'One line, the whole floor', best: 'Best: {n}', random: 'A random floor every round', play: 'Play', howTo: 'How to play',
        tile: 'Tiles', key: 'Keyboard', ice: 'Ice', chess: 'Chess',
        s1: 'Pick a cell', s1t: 'Tap an empty cell. It becomes number 1. Think first: only 1 undo per round.', s2: 'Reach the number', s2t: 'Each cell adds 1. The cell marked 4 must be your 4th.',
        s3: 'Fill the floor', s3t: 'One line through every free cell, around the obstacles. Each floor has its own clock: faster means more points.',
        waitTap: 'Tap to play', floor: 'Floor {n}', erase: 'Undo ×{n}', noUndo: 'No undo left', stuckUndo: 'Stuck! You still have 1 undo', stuck: 'Stuck! Draw it again',
        first: 'Tap a cell to start your line', next: 'The next cell is number {n}', gain: '+{p} points', answer: 'Here is one way to do it',
        eWall: 'This cell is blocked, go around it', eStart: 'This cell is number {v}, you cannot start here', eOther: 'This cell is number {v}, your line is only at {n}', eTaken: 'Number {n} is over there, go another way',
        p2a: 'BRILLIANT!', p2b: 'TOP CLASS!', p1a: 'GREAT!', p1b: 'SO GOOD!', p0a: 'FLOOR DONE!', p0b: 'FLOOR DONE!',
        timeUp: 'Time is up!', trialOver: 'Trial over', pts: 'points', newBest: 'New best!', bestLine: 'Best', floors: 'Floors done',
        again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for ranking or unlocking.", unlocked: '{game} unlocked!',
    },
};
const KEY_TUT = 'tutSeen', KEY_LAST = 'lastFloor';

/** art-src/game-21/sfx.py */
const NOTES = 15;
const SOUNDS = ['lid', 'roll', 'stop', 'undo', 'wrong', 'clear', 'praise1', 'praise2', 'tick', 'lose', 'button', 'tex_tile', 'tex_key', 'tex_ice', 'tex_chess'];
for (let i = 1; i <= NOTES; i++) SOUNDS.push(`note${i < 10 ? '0' : ''}${i}`);
const MUSIC_VOL = 0.32;

// ---------------------------------------------------------------- fonts

type Weight = 'black' | 'extra' | 'bold';
const FONT_FILES: Record<Weight, string> = { black: 'Phudu-Black', extra: 'Mulish-ExtraBold', bold: 'Mulish-Bold' };
const FONTS: Partial<Record<Weight, TTFFont>> = {};
const waiting: { l: Label; w: Weight }[] = [];
function applyFont(l: Label, w: Weight): void {
    const f = FONTS[w];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; } else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }     // fallback until the font has loaded
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string, w: Weight, width = 0, align = 0): Label {
    const n = makeNode('text', parent, width, size * 1.3), l = n.addComponent(Label);
    applyFont(l, w);
    if (!FONTS[w]) waiting.push({ l, w });
    l.fontSize = Math.round(size); l.lineHeight = Math.round(size * 1.35);
    l.color = col(c);
    l.horizontalAlign = align < 0 ? HorizontalTextAlignment.LEFT : align > 0 ? HorizontalTextAlignment.RIGHT : HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true; l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.3);
    } else if (align) n.getComponent(UITransform)!.setAnchorPoint(align < 0 ? 0 : 1, 0.5);
    l.string = s;
    return l;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function devStr(key: string): string {
    const loc = (globalThis as { location?: { search?: string } }).location;
    const m = loc && loc.search ? new RegExp('[?&]' + key + '=([0-9a-z]+)').exec(loc.search) : null;
    return m ? m[1] : '';
}
function devNum(key: string, def: number, min: number, max: number): number {
    const v = parseInt(devStr(key), 10);
    return v === v ? clamp(v, min, max) : def;
}

// ---------------------------------------------------------------- one drawn floor

interface BoardView { w: number; h: number; s: number; blocks: number[]; txt: Record<number, string>; path: number[] }
/** Frame, cells, line and numbers of a floor. The start, how-to and result screens draw it once; the game keeps it and updates single cells. */
class BoardArt {
    readonly node: Node;
    private readonly cellG: Graphics[] = []; private readonly cellKey: string[] = [];
    private readonly markG: Graphics[] = []; private readonly markL: Label[] = []; private readonly markKey: string[] = [];
    private readonly routeG: Graphics; private readonly ring: Graphics;
    private lids: Node[] = [];
    readonly w: number; readonly h: number; readonly s: number;

    constructor(parent: Node, private readonly theme: number, v: { w: number; h: number; s: number }) {
        this.w = v.w; this.h = v.h; this.s = v.s;
        const { w, h, s } = this, t = THEMES[theme], pad = s * 0.05 + 3, W = w * s + pad * 2, H = h * s + pad * 2;
        this.node = makeNode('board', parent, W, H);
        const base = makeNode('frame', this.node, W, H).addComponent(Graphics);
        box(base, t.frame, 0, 0, W, H, s * 0.08 + 4);
        box(base, t.grout, 0, 0, w * s, h * s, s * 0.03);
        const cells = makeNode('cells', this.node), marks = makeNode('marks', this.node);
        for (let i = 0; i < w * h; i++) {
            const n = makeNode('cell', cells, s, s);
            n.setPosition(this.cx(i), this.cy(i));
            this.cellG.push(n.addComponent(Graphics)); this.cellKey.push('');
        }
        this.ring = makeNode('ring', this.node).addComponent(Graphics);
        this.routeG = makeNode('route', this.node).addComponent(Graphics);
        marks.setSiblingIndex(99);
        for (let i = 0; i < w * h; i++) {
            const n = makeNode('mark', marks, s, s);
            n.setPosition(this.cx(i), this.cy(i));
            this.markG.push(n.addComponent(Graphics)); this.markKey.push('');
            const l = makeText(n, '', s * 0.34, '#FFFFFF', 'black');
            l.cacheMode = Label.CacheMode.CHAR;
            this.markL.push(l);
        }
    }
    cx(i: number): number { return (i % this.w - (this.w - 1) / 2) * this.s; }
    cy(i: number): number { return ((this.h - 1) / 2 - Math.floor(i / this.w)) * this.s; }
    private dark(i: number): 0 | 1 { return (i % this.w + Math.floor(i / this.w)) % 2 ? 1 : 0; }
    private inner(): number { return this.s - 2 * Math.max(1, this.s * 0.025); }

    /** Redraws only what changed. `spin` = numbers still running, `bare` = no numbers yet, `bad` = cell with the red ring, `plain` = passed cells without a line. */
    update(v: BoardView, o: { spin?: Record<number, string> | null; bare?: boolean; bad?: number; plain?: number[] } = {}): void {
        const t = THEMES[this.theme], { s } = this, bad = o.bad === undefined ? -1 : o.bad;
        for (let i = 0; i < this.w * this.h; i++) {
            const k = v.path.indexOf(i), block = v.blocks.indexOf(i) >= 0;
            const st: TileState = block ? 'block' : k >= 0 || (o.plain && o.plain.indexOf(i) >= 0) ? 'laid' : 'open';
            if (st !== this.cellKey[i]) { this.cellKey[i] = st; this.cellG[i].clear(); drawTile(this.cellG[i], TILES[this.theme][st][this.dark(i)], 0, 0, this.inner()); }
            const given = v.txt[i] !== undefined, spin = o.spin ? o.spin[i] : undefined;
            const text = o.bare || block || (k < 0 && !given) ? '' : spin !== undefined ? spin : given ? v.txt[i] : String(k + 1);
            const look = !text ? '' : i === bad ? 'bad' : spin !== undefined ? 'spin' : given ? 'given' : 'dot';
            const key = look + (given ? 'G' : '') + text.length;
            if (key !== this.markKey[i]) {
                const fresh = this.markKey[i] === '' && look === 'dot';
                this.markKey[i] = key;
                const g = this.markG[i], l = this.markL[i];
                g.clear();
                if (look) {
                    const d = s * (given ? 0.64 : 0.54), b = d - s * 0.07, [bg, fg, rim] = given ? t.given : [t.dot[0], t.dot[1], t.dot[1]];
                    box(g, rim, 0, 0, d, d, given ? s * 0.12 : d / 2);
                    box(g, look === 'bad' ? '#A32420' : look === 'spin' ? t.line : bg, 0, 0, b, b, given ? s * 0.09 : b / 2);
                    l.fontSize = Math.round(d * (text.length > 3 ? 0.36 : text.length > 2 ? 0.44 : 0.62)); l.lineHeight = l.fontSize;
                    l.color = col(look === 'bad' ? '#FFFFFF' : look === 'spin' ? '#101820' : fg);
                }
                if (fresh) this.pop(i, 0.6);
            }
            if (this.markL[i].string !== text) this.markL[i].string = text;
        }
        this.ring.clear();
        if (bad >= 0) {
            this.ring.strokeColor = col('#D9332A'); this.ring.lineWidth = s * 0.06;
            this.ring.roundRect(this.cx(bad) - s / 2, this.cy(bad) - s / 2, s, s, s * 0.08); this.ring.stroke();
        }
        this.routeG.clear();
        const p: number[] = [];
        for (const i of v.path) p.push(this.cx(i), this.cy(i));
        drawRoute(this.routeG, t, p, s);
    }
    pop(i: number, from: number): void {
        const n = this.markG[i].node;
        Tween.stopAllByTarget(n);
        n.setScale(from, from, 1);
        tween(n).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }
    cover(): void {
        for (let i = 0; i < this.w * this.h; i++) {
            const n = makeNode('lid', this.node, this.s, this.s);
            n.setPosition(this.cx(i), this.cy(i));
            drawTile(n.addComponent(Graphics), TILES[this.theme].lid[this.dark(i)], 0, 0, this.inner());
            this.lids.push(n);
        }
    }
    /** Lids of one diagonal fly off. */
    uncover(diag: number): void {
        this.lids.forEach((n, i) => {
            if (i % this.w + Math.floor(i / this.w) !== diag || !n.isValid) return;
            tween(n).to(T.lidFly, { scale: new Vec3(0, 0, 1), position: new Vec3(n.position.x, n.position.y + this.s * 0.35, 0) }, { easing: 'quadIn' }).call(() => n.destroy()).start();
        });
    }
}

// ---------------------------------------------------------------- game

/** Drives NoiSo.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game21NoiSoTicker')
export class Game21NoiSoTicker extends Component {
    owner: NoiSo | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 15)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'result';
/** Inside a round: covered and waiting for the first tap, opening (lids, spinning numbers), drawing, floor finished, time is up. */
type Step = 'wait' | 'open' | 'draw' | 'done' | 'over';

export class NoiSo implements GameModule {
    private readonly U: number; private readonly W: number; private readonly H: number;
    private readonly ticker: Game21NoiSoTicker;
    private readonly audio: AudioSource; private readonly snd: Record<string, AudioClip> = {}; private sfxOn: boolean;
    private readonly music: AudioSource; private musicOn: boolean; private musicPlaying = false;
    private readonly cfg = { god: devNum('nsGod', 0, 0, 1) > 0, size: devNum('nsSize', 1, 1, SIZES.length) - 1, time: devNum('nsTime', 0, 0, 99), floor: THEMES.findIndex((t) => t.id === devStr('nsFloor')) };
    private readonly top: number; private readonly bottom: number;

    // nodes
    private readonly bg: Graphics; private readonly boardLayer: Node; private readonly hud: Node; private readonly fx: Node;
    private lScore: Label | null = null; private lClock: Label | null = null; private lFloor: Label | null = null; private lMsg: Label | null = null; private eraseN: Node | null = null; private bar: Graphics | null = null;
    private overlay: Node | null = null; private board: BoardArt | null = null; private waitN: Node | null = null;
    private boardY = 0; private barY = 0;

    // round
    private phase: Phase = 'loading'; private step: Step = 'wait'; private paused = false;
    private theme = 0;
    private floor!: Floor; private path: number[] = []; private rep = 0; private reps = 1;
    private score = 0; private floors = 0; private fast = 0; private actions = 0;
    private left = 0; private limit = 1; private used = 0; private playT = 0; private shownSec = -1;
    private spin: Record<number, string> | null = null; private spinT = 0;
    private bad = -1; private noteT = 0;
    private undos = UNDOS; private goingBack = false; private stuckAt = 0;       // goingBack: still the same drag backwards, already paid
    private clock = 0; private queue: { at: number; run: () => void }[] = [];
    private lastFloor: BoardView | null = null; private lastOutcome: RoundOutcome | null = null;

    // input
    private touchId: number | null = null; private px = 0; private py = 0; private lastCell = -1;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height; this.U = this.W / 390;
        this.top = this.H / 2 - ctx.safeInsets.top; this.bottom = -this.H / 2 + ctx.safeInsets.bottom;
        const root = ctx.root;
        this.sfxOn = ctx.audio.sfx; this.audio = root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music; this.music = makeNode('music', root).addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.bg = makeNode('bg', root, this.W, this.H).addComponent(Graphics);
        this.boardLayer = makeNode('boardLayer', root, this.W, this.H);
        this.boardLayer.addComponent(UIOpacity);
        this.buildTouch();
        this.hud = makeNode('hud', root, this.W, this.H);
        this.fx = makeNode('fx', root, this.W, this.H);
        this.paintBg();
        this.ticker = root.addComponent(Game21NoiSoTicker);
        this.ticker.owner = this;
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic();
        Promise.all([this.loadFonts(), this.loadSounds()]).then(() => {
            if (this.phase !== 'loading' || !this.ticker.owner) return;
            this.phase = 'start'; this.updateMusic(); this.showStart();
        });
    }
    /** The floor is hidden while paused: no thinking for free. */
    pause(): void { this.paused = true; this.touchId = null; this.hideBoard(this.phase === 'playing'); this.updateMusic(); }
    resume(): void { this.paused = false; this.hideBoard(false); this.updateMusic(); }
    restart(): void { this.paused = false; this.beginPlaying(); }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        else if (this.phase === 'playing') { this.buildHud(); if (this.step === 'wait') this.showWait(); }
    }
    destroy(): void { this.ticker.owner = null; this.queue = []; this.music.stop(); }
    private hideBoard(on: boolean): void { this.boardLayer.getComponent(UIOpacity)!.opacity = on ? 0 : 255; }

    // ---------------------------------------------------------------- loading, sound

    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    private updateMusic(): void {
        const want = this.musicOn && !this.paused && !!this.music.clip && (this.phase === 'start' || this.phase === 'tutorial' || (this.phase === 'playing' && this.step !== 'over'));
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.music.play(); else this.music.pause();
    }
    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => undefined);
    }
    private play(name: string, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn && !this.paused) this.audio.playOneShot(c, vol);
    }
    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all((Object.keys(FONT_FILES) as Weight[]).map((w) => new Promise<void>((res) => {
            if (FONTS[w] && FONTS[w]!.isValid) { res(); return; }
            b.load(`fonts/${FONT_FILES[w]}`, TTFFont, (err: Error | null, f: TTFFont) => { if (!err && f) FONTS[w] = f; res(); });
        }))).then(() => { waiting.splice(0).forEach(({ l, w }) => { if (l.isValid) applyFont(l, w); }); });
    }

    // ---------------------------------------------------------------- scene

    private th(): Theme { return THEMES[this.theme]; }
    private paintBg(): void { this.bg.clear(); box(this.bg, this.th().bg, 0, 0, this.W, this.H, 0); }

    private buildHud(): void {
        this.hud.destroyAllChildren();
        const { U, W, ctx } = this, t = this.th();
        const y0 = this.top - 40 * U;
        this.lScore = makeText(this.hud, '', 60 * U, t.ink, 'black'); this.lScore.node.setPosition(0, y0);
        this.lClock = makeText(this.hud, '', 34 * U, t.ink, 'black', 0, 1); this.lClock.node.setPosition(W / 2 - 18 * U, y0);
        this.barY = Math.min(this.top - 84 * U, this.H / 2 - ctx.reservedTopLeft.height - 10 * U);
        this.bar = makeNode('bar', this.hud, W, 10 * U).addComponent(Graphics); this.bar.node.setPosition(0, this.barY);
        this.lFloor = makeText(this.hud, '', 16 * U, t.ink, 'bold'); this.lFloor.node.setPosition(0, this.barY - 26 * U);
        const by = this.bottom + 46 * U;
        this.lMsg = makeText(this.hud, '', 18 * U, t.ink, 'extra', W - 36 * U); this.lMsg.node.setPosition(0, by + 62 * U);
        this.drawErase();
        this.shownSec = -1;
        this.refreshHud();
    }
    /** "Thu hồi ×1": paler once the turn is used. */
    private drawErase(): void {
        if (this.eraseN && this.eraseN.isValid) this.eraseN.destroy();
        const n = this.eraseN = this.smallButton(this.hud, this.ctx.t('erase', { n: this.undos }), 176 * this.U, () => this.erase(), 'erase', !this.undos);
        n.setPosition(0, this.bottom + 46 * this.U);
    }
    private refreshHud(): void {
        if (!this.lScore || !this.lScore.isValid) return;
        this.lScore.string = String(this.score);
        this.lFloor!.string = this.ctx.t('floor', { n: this.floors + (this.step === 'done' ? 0 : 1) });
        this.showClock(); this.say();
    }
    private showClock(): void {
        const s = Math.max(0, Math.ceil(this.left)), t = this.th(), low = s <= T.low, w = this.W - 36 * this.U, h = 10 * this.U, g = this.bar!;
        if (s !== this.shownSec) {
            this.shownSec = s;
            this.lClock!.string = String(s); this.lClock!.color = col(low ? t.warn : t.ink);
        }
        g.clear();
        box(g, t.track, 0, 0, w, h, h / 2);
        const k = clamp(this.left / this.limit, 0, 1) * w;
        if (k > h) box(g, low ? t.warn : t.ink, -w / 2 + k / 2, 0, k, h, h / 2);
    }
    /** The line under the floor: a passing note, or what comes next. */
    private say(note = '', warn = false, sec = T.note): void {
        if (!this.lMsg || !this.lMsg.isValid) return;
        if (note) { this.noteT = sec; this.lMsg.string = note; this.lMsg.color = col(warn ? this.th().warn : this.th().ink); return; }
        if (this.noteT > 0) return;
        this.lMsg.color = col(this.th().ink);
        this.lMsg.string = this.step !== 'draw' ? '' : this.path.length ? this.ctx.t('next', { n: this.path.length + 1 }) : this.ctx.t('first');
    }
    private view(path = this.path): BoardView {
        const f = this.floor;
        return { w: f.w, h: f.h, s: this.board!.s, blocks: f.blocks, txt: f.txt, path };
    }
    private refreshBoard(): void { this.board!.update(this.view(), { spin: this.spin, bare: this.step === 'wait' || (this.step === 'open' && !this.spin), bad: this.bad }); }

    // ---------------------------------------------------------------- input

    private buildTouch(): void {
        const touch = makeNode('touch', this.ctx.root, this.W, this.H), ut = touch.getComponent(UITransform)!;
        const at = (e: EventTouch): Vec3 => { const q = e.getUILocation(); return ut.convertToNodeSpaceAR(new Vec3(q.x, q.y, 0)); };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.phase !== 'playing' || this.paused || this.touchId !== null) return;
            if (this.step === 'wait') { this.endWait(); return; }        // the starting tap does not draw
            if (this.step !== 'draw' || this.stuckAt) return;
            const p = at(e), c = this.cellAt(p.x, p.y, 0.5);
            this.goingBack = false;
            this.touchId = e.getID(); this.px = p.x; this.py = p.y; this.lastCell = c;
            if (c >= 0) { this.actions++; this.enter(c, false); }
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (e.getID() !== this.touchId || this.paused || !this.board) return;
            const p = at(e), dx = p.x - this.px, dy = p.y - this.py, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / (this.board.s * 0.2)));
            for (let k = 1; k <= n && this.step === 'draw' && !this.stuckAt; k++) {      // a fast swipe must not jump over a cell
                const c = this.cellAt(this.px + dx * k / n, this.py + dy * k / n, 0.4);
                // back into the cell before: only when clearly inside it, a shaky finger must not waste the one undo
                if (c >= 0 && c === this.path[this.path.length - 2] && this.cellAt(this.px + dx * k / n, this.py + dy * k / n, 0.25) < 0) continue;
                if (c >= 0 && c !== this.lastCell) { this.lastCell = c; this.enter(c, true); }
            }
            this.px = p.x; this.py = p.y;
        });
        const up = (e: EventTouch) => { if (e.getID() === this.touchId) this.touchId = null; };
        touch.on(Node.EventType.TOUCH_END, up); touch.on(Node.EventType.TOUCH_CANCEL, up);
    }
    /** Cell under a point. `reach` = how far from its centre still counts (0.5 = all of it), so that a swipe past a corner enters no wrong cell. */
    private cellAt(x: number, y: number, reach: number): number {
        const b = this.board;
        if (!b) return -1;
        const fx = x / b.s + b.w / 2, fy = b.h / 2 - (y - this.boardY) / b.s, cx = Math.floor(fx), cy = Math.floor(fy);
        if (cx < 0 || cy < 0 || cx >= b.w || cy >= b.h) return -1;
        if (Math.max(Math.abs(fx - cx - 0.5), Math.abs(fy - cy - 0.5)) > reach) return -1;
        return cy * b.w + cx;
    }

    // ---------------------------------------------------------------- drawing the line

    /** The finger is on cell `c`. */
    private enter(c: number, moving: boolean): void {
        const f = this.floor, k = this.path.indexOf(c), last = this.path[this.path.length - 1];
        if (k >= 0) {           // back over the line: take it back (dragging: one cell at a time; tapping: cut there)
            const keep = !moving ? k + 1 : k === this.path.length - 2 ? this.path.length - 1 : this.path.length;
            if (keep < this.path.length && (this.goingBack || this.payUndo())) {
                this.goingBack = moving;
                this.path.length = keep; this.clearNote(); this.play('undo', 0.7); this.changed();
            }
            return;
        }
        let base = this.path;
        if (!base.length || !near(last, c, f.w)) { if (moving && base.length) return; base = []; }
        const n = base.length + 1, stop = blockedBy(f, c, n), t = this.ctx;
        if (stop) {
            const v = f.val[c];
            this.fail(stop.cell, stop.kind === 'wall' ? t.t('eWall') : stop.kind === 'taken' ? t.t('eTaken', { n }) : n === 1 ? t.t('eStart', { v }) : t.t('eOther', { v, n }));
            return;
        }
        if (this.path.length && !base.length && !this.payUndo()) return;        // a new line elsewhere = the old one taken back
        this.goingBack = false;
        this.path = base.concat(c);
        this.clearNote();
        const all = f.w * f.h - f.blocks.length, i = Math.round((n - 1) / Math.max(1, all - 1) * (NOTES - 1)) + 1;
        this.play(`note${i < 10 ? '0' : ''}${i}`, 0.85);
        this.play(`tex_${this.th().id}`, 0.7);
        if (n === all) { this.finish(all); return; }
        this.changed();
        if (isStuck(f, this.path)) this.gotStuck();
    }
    private changed(): void { this.refreshBoard(); this.say(); }
    /** Uses the round's undo; false (and a note) when it is gone. */
    private payUndo(): boolean {
        if (this.undos <= 0) {
            if (this.noteT <= 0) this.play('wrong', 0.5);
            this.say(this.ctx.t('noUndo'), true);
            return false;
        }
        this.undos--; this.drawErase();
        return true;
    }
    private gotStuck(): void {
        this.play('wrong', 0.8);
        if (this.undos > 0) { this.say(this.ctx.t('stuckUndo'), true, 2.4); return; }
        this.say(this.ctx.t('stuck'), true, T.stuck + 0.9);
        this.stuckAt = this.clock + T.stuck; this.touchId = null;
    }
    private clearNote(): void { this.noteT = 0; this.bad = -1; }
    private fail(cell: number, note: string): void {
        this.bad = cell;
        this.play('wrong', 0.8);
        this.say(note, true);
        this.refreshBoard(); this.board!.pop(cell, 1.25);
    }
    private erase(): void {
        if (this.phase !== 'playing' || this.paused || this.step !== 'draw' || this.stuckAt || !this.path.length || !this.payUndo()) return;
        this.path = []; this.clearNote(); this.play('undo'); this.changed();
    }
    private finish(n: number): void {
        const sec = this.used, p = points(n, sec), k = praise(n, sec);
        this.step = 'done'; this.touchId = null;
        this.score += p; this.floors++; if (k) this.fast++;
        this.lastFloor = this.view(this.path.slice());
        this.refreshBoard(); this.refreshHud();
        this.say(this.ctx.t('gain', { p }), false, T.done);
        this.later(0.12, () => this.play(['clear', 'praise1', 'praise2'][k]));
        this.cheer(this.ctx.t(`p${k}${Math.random() < 0.5 ? 'a' : 'b'}`));
        this.later(T.done, () => {
            let size = this.floor.size;
            if (++this.rep >= this.reps && size < SIZES.length - 1) { size++; this.rep = 0; this.reps = repeats(size); }
            this.deal(size);
            this.later(T.lids, () => this.open());
        });
    }
    /** Big word across the floor, gone before the next one. */
    private cheer(s: string, sec = T.done - 0.2): void {
        const { U } = this, t = this.th(), n = makeNode('cheer', this.fx, this.W, 90 * U);
        n.setPosition(0, this.boardY); n.angle = 6;
        const l = makeText(n, ` ${s} `, 64 * U, t.cheer[0], 'black');
        l.enableOutline = true; l.outlineColor = col(t.cheer[1]); l.outlineWidth = Math.round(7 * U);
        const k = Math.min(1, (this.W - 24 * U) / (s.length * 36 * U));
        n.setScale(0.3 * k, 0.3 * k, 1);
        tween(n).to(0.3, { scale: new Vec3(k, k, 1) }, { easing: 'backOut' }).delay(Math.max(0, sec - 0.45)).to(0.15, { scale: new Vec3(0, 0, 1) }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- floors

    private later(sec: number, run: () => void): void { this.queue.push({ at: this.clock + sec, run }); }

    /** New floor, covered. */
    private deal(size: number): void {
        const { U, W } = this;
        this.floor = makeFloor(size, this.rep);
        this.goingBack = false; this.stuckAt = 0;
        this.left = this.limit = this.cfg.time || floorTime(size, this.rep);        // its own clock, nothing carried over (user 2026-12-27)
        this.path = []; this.used = 0; this.spin = null; this.clearNote(); this.step = 'open'; this.touchId = null;
        const hi = this.barY - 46 * U, lo = this.bottom + 142 * U, f = this.floor;
        this.boardY = (hi + lo) / 2;
        const s = Math.floor(Math.min(330 * U / f.w, (hi - lo) / (f.h + 0.3), 132 * U));
        this.board?.node.destroy();
        this.board = new BoardArt(this.boardLayer, this.theme, { w: f.w, h: f.h, s });
        this.board.node.setPosition(0, this.boardY);
        this.refreshBoard(); this.board.cover(); this.refreshHud();
        if (s * f.w > W) console.warn('[game-21] floor wider than the screen');
    }
    /** Lids off, then the given numbers spin and stop one after another; the clock starts with the last one (user 2026-12-27). */
    private open(): void {
        const f = this.floor, board = this.board!, diags = f.w + f.h - 1, ids = Object.keys(f.val).map(Number), all = f.w * f.h - f.blocks.length;
        this.step = 'open';
        for (let d = 0; d < diags; d++) this.later(d * T.lidStep, () => { board.uncover(d); this.play('lid', 0.55); });
        this.later((diags - 1) * T.lidStep + T.lidFly, () => {
            this.spin = {}; this.spinT = 0;
            for (const i of ids) this.spin[i] = String(1 + Math.floor(Math.random() * all));
            this.refreshBoard();
            ids.forEach((i, k) => this.later(T.rollFirst + k * T.rollNext, () => {
                if (this.spin) delete this.spin[i];
                if (k === ids.length - 1) { this.spin = null; this.step = 'draw'; }
                this.play('stop', 0.6);
                this.refreshBoard(); board.pop(i, 1.35); this.say();
            }));
        });
    }

    // ---------------------------------------------------------------- round

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.fx.destroyAllChildren();
        this.queue = [];
        // a floor type at random, never the one of the round before
        const last = this.ctx.storage.get<number>(KEY_LAST, -1), pick = THEMES.map((_, i) => i).filter((i) => i !== last);
        this.theme = this.cfg.floor >= 0 ? this.cfg.floor : pick[Math.floor(Math.random() * pick.length)];
        this.ctx.storage.set(KEY_LAST, this.theme);
        this.phase = 'playing';
        this.score = this.floors = this.fast = this.actions = 0; this.playT = 0;
        this.rep = 0; this.reps = repeats(this.cfg.size);
        this.lastFloor = null; this.undos = UNDOS;
        this.hideBoard(false); this.paintBg(); this.buildHud();
        this.deal(this.cfg.size);
        this.step = 'wait'; this.refreshHud(); this.showWait();
        this.updateMusic();
    }
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U } = this, t = this.th(), w = 226 * U, h = 58 * U, n = this.waitN = makeNode('wait', this.fx, w, h), g = n.addComponent(Graphics);
        n.setPosition(0, this.boardY);
        box(g, t.btnLip, 0, -4 * U, w, h, 14 * U); box(g, t.btn, 0, 0, w, h, 14 * U);
        makeText(n, this.ctx.t('waitTap'), 26 * U, t.btnInk, 'black');
        tween(n).repeatForever(tween<Node>().to(0.55, { scale: new Vec3(1.05, 1.05, 1) }, { easing: 'sineInOut' }).to(0.55, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })).start();
    }
    private endWait(): void {
        if (this.waitN?.isValid) { Tween.stopAllByTarget(this.waitN); this.waitN.destroy(); }
        this.waitN = null;
        this.ctx.roundStarted();
        this.play('button');
        this.open();
    }
    tick(dt: number): void {
        if (this.phase !== 'playing' || this.paused) return;
        this.clock += dt;
        if (this.queue.length) {
            const due = this.queue.filter((q) => q.at <= this.clock).sort((a, b) => a.at - b.at);
            if (due.length) { this.queue = this.queue.filter((q) => q.at > this.clock); for (const q of due) q.run(); }
        }
        if (this.phase !== 'playing') return;
        if (this.spin) {
            this.spinT += dt;
            if (this.spinT >= T.rollTick) {
                this.spinT = 0;
                const all = this.floor.w * this.floor.h - this.floor.blocks.length;
                for (const i in this.spin) this.spin[i] = String(1 + Math.floor(Math.random() * all));
                this.play('roll', 0.45); this.refreshBoard();
            }
        }
        if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) { if (this.bad >= 0) { this.bad = -1; this.refreshBoard(); } this.say(); } }
        if (this.step !== 'draw') return;
        this.playT += dt; this.used += dt;
        if (this.stuckAt && this.clock >= this.stuckAt) { this.stuckAt = 0; this.path = []; this.bad = -1; this.play('undo'); this.refreshBoard(); }
        if (this.cfg.god) return;
        const was = Math.ceil(this.left);
        this.left -= dt;
        this.showClock();
        if (Math.ceil(this.left) < was && this.left <= T.low && this.left > 0) this.play('tick', 0.8);
        if (this.left <= 0) this.timeUp();
    }
    /** The machine's own line is shown before the result: the player sees that there was a way. */
    private timeUp(): void {
        this.left = 0; this.step = 'over'; this.touchId = null; this.stuckAt = 0; this.clearNote();
        this.path = this.floor.answer.slice();
        this.updateMusic(); this.play('lose');
        this.refreshHud(); this.refreshBoard();
        this.say(this.ctx.t('answer'), false, 9);
        this.cheer(this.ctx.t('timeUp'), 1.1);
        if (!this.lastFloor) this.lastFloor = this.view(this.path);
        this.later(T.over, () => this.endRound());
    }
    private endRound(): void {
        this.phase = 'result'; this.queue = [];
        const outcome = this.ctx.roundEnded({
            score: this.score, durationMs: Math.round(this.playT * 1000), actions: this.actions, extra: { floors: this.floors, fast: this.fast },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    /** Vertical room for the canvas layout (760 units without notch and home bar). */
    private fit(): number { return Math.min(1.1, (this.top - this.bottom) / (760 * this.U)); }
    private screen(name: string): { ov: Node; y: (t: number) => number; q: number } {
        this.overlay?.destroy();
        const ov = this.overlay = makeNode(name, this.ctx.root, this.W, this.H), sc = this.fit();
        ov.on(Node.EventType.TOUCH_START, () => undefined);         // nothing below gets the touch
        box(ov.addComponent(Graphics), this.th().bg, 0, 0, this.W, this.H, 0);
        return { ov, y: (t) => this.top - t * this.U * sc, q: this.U * Math.min(1, sc) };
    }
    private showStart(): void {
        if (this.theme && this.phase === 'start') { this.theme = 0; this.paintBg(); }
        const { ov, y, q } = this.screen('start'), { U, W } = this, t = this.th(), title = this.ctx.t('title'), best = this.bestScore();
        makeText(ov, title, (title.length > 8 ? 44 : 86) * q, t.ink, 'black').node.setPosition(title.length > 8 ? 22 * U : 0, y(72));
        makeText(ov, this.ctx.t('sub'), 17 * q, t.ink, 'bold').node.setPosition(0, y(124));
        if (best > 0) makeText(ov, this.ctx.t('best', { n: best }), 18 * q, t.ink, 'extra').node.setPosition(0, y(148));
        const hero = new BoardArt(ov, 0, { w: 3, h: 3, s: 80 * q });
        hero.node.setPosition(0, y(293));
        hero.update({ w: 3, h: 3, s: 80 * q, blocks: [], txt: { 1: '4', 8: '7' }, path: [6, 3, 0, 1, 4, 7, 8] });
        makeText(ov, this.ctx.t('random'), 15 * q, t.ink, 'bold').node.setPosition(0, y(446));
        THEMES.forEach((k, i) => {
            const x = (i - 1.5) * (W - 48 * U) / 4, b = new BoardArt(ov, i, { w: 2, h: 2, s: 33 * q });
            b.node.setPosition(x, y(502));
            b.update({ w: 2, h: 2, s: 33 * q, blocks: [], txt: {}, path: [] }, { plain: [0, 3] });
            makeText(ov, this.ctx.t(k.id), 13 * q, t.ink, 'bold').node.setPosition(x, y(553));
        });
        this.bigButton(ov, this.ctx.t('play'), () => { if (this.ctx.storage.get<boolean>(KEY_TUT, false)) this.beginPlaying(); else this.showTutorial(); }, 'play').setPosition(0, y(630));
        const h = makeNode('how', ov, 200 * U, 48 * U), l = makeText(h, this.ctx.t('howTo'), 17 * U, t.ink, 'extra');
        addBtnIcon(l, 'help', Math.round(20 * U), col(t.ink));
        h.setPosition(0, y(704));
        this.tappable(h, () => this.showTutorial());
    }
    /** Three steps with a picture each (canvas "Cách chơi"). */
    private showTutorial(): void {
        this.phase = 'tutorial';
        const { ov, y, q } = this.screen('tutorial'), { U, W } = this, t = this.th();
        makeText(ov, this.ctx.t('howTo'), 46 * q, t.ink, 'black').node.setPosition(0, y(44));
        const bw = 172 * q, x = -W / 2 + 24 * U + bw / 2, tx = x + bw / 2 + 16 * U, tw = W / 2 - 18 * U - tx;
        ([[[0], []], [[0, 1, 2, 5], []], [[0, 1, 2, 5, 4], [3]]] as [number[], number[]][]).forEach(([path, blocks], i) => {
            const cy = y(172 + i * 172), b = new BoardArt(ov, this.theme, { w: 3, h: 2, s: 53 * q });
            b.node.setPosition(x, cy);
            b.update({ w: 3, h: 2, s: 53 * q, blocks, txt: { 5: '4' }, path });
            const head = makeText(ov, this.ctx.t(`s${i + 1}`), 23 * q, t.ink, 'black', tw, -1), body = makeText(ov, this.ctx.t(`s${i + 1}t`), 15 * q, t.ink, 'bold', tw, -1);
            for (const l of [head, body]) { l.node.getComponent(UITransform)!.setAnchorPoint(0, 1); l.verticalAlign = VerticalTextAlignment.TOP; l.lineHeight = Math.round(l.fontSize * 1.32); }
            const place = () => {       // the pair stays centred beside the picture, however many lines it takes
                if (!head.isValid || !body.isValid) return;
                const h1 = head.node.getComponent(UITransform)!.height, h2 = body.node.getComponent(UITransform)!.height;
                head.node.setPosition(tx, cy + (h1 + h2) / 2); body.node.setPosition(tx, cy + (h2 - h1) / 2);
            };
            head.node.on(Node.EventType.SIZE_CHANGED, place); body.node.on(Node.EventType.SIZE_CHANGED, place); place();
        });
        this.bigButton(ov, this.ctx.t('play'), () => { this.ctx.storage.set(KEY_TUT, true); this.beginPlaying(); }, 'play').setPosition(0, y(690));
    }
    /** Result (Core's common layout) in the colours of the floor just played. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.hud.destroyAllChildren(); this.fx.destroyAllChildren(); this.lScore = this.lMsg = null;
        this.board?.node.destroy(); this.board = null;
        const { ov, y, q } = this.screen('result'), { U, W } = this, t = this.th(), best = o.newBest && !o.trial;
        makeText(ov, this.ctx.t(o.trial ? 'trialOver' : 'timeUp'), 44 * q, t.ink, 'black').node.setPosition(0, y(66));
        makeText(ov, String(o.score), 132 * q, t.ink, 'black').node.setPosition(0, y(162));
        if (best) {
            const n = makeNode('best', ov, 180 * q, 34 * q);
            n.setPosition(0, y(241));
            box(n.addComponent(Graphics), t.btn, 0, 0, 180 * q, 34 * q, 17 * q);
            makeText(n, this.ctx.t('newBest'), 19 * q, t.btnInk, 'black');
        } else makeText(ov, this.ctx.t('pts'), 18 * q, t.ink, 'bold').node.setPosition(0, y(244));
        const hw = (W - 68 * U) / 2;
        ([[o.trial ? this.bestScore() : o.best, 'bestLine'], [this.floors, 'floors']] as [number, string][]).forEach(([v, key], i) => {
            const n = makeNode('stat', ov, hw, 78 * q);
            n.setPosition((i - 0.5) * (hw + 12 * U), y(316));
            box(n.addComponent(Graphics), t.panel, 0, 0, hw, 78 * q, 14 * q);
            makeText(n, String(v), 34 * q, t.panelInk, 'black').node.setPosition(0, 13 * q);
            makeText(n, this.ctx.t(key), 15 * q, t.panelInk, 'bold').node.setPosition(0, -22 * q);
        });
        const lines = o.trial ? [this.ctx.t('trialNote')] : o.unlockedNames.length ? o.unlockedNames.map((game) => this.ctx.t('unlocked', { game })) : o.progressText ? [o.progressText] : [];
        if (lines.length) makeText(ov, lines.join('\n'), 17 * q, t.ink, 'extra', W - 56 * U).node.setPosition(0, y(386));
        const f = this.lastFloor;
        if (f) {
            const s = Math.min(136 * q / f.w, 136 * q / f.h), b = new BoardArt(ov, this.theme, { w: f.w, h: f.h, s });
            b.node.setPosition(0, y(492));
            b.update({ ...f, s });
        }
        if (o.trial) this.bigButton(ov, this.ctx.t('trialAgain'), () => this.ctx.requestTrialAgain(), 'ad', 19).setPosition(0, y(628));
        else this.bigButton(ov, this.ctx.t('again'), () => this.ctx.requestRestart(), 'retry').setPosition(0, y(628));
        this.smallButton(ov, this.ctx.t('toMap'), 190 * U, () => this.ctx.requestExit(), 'map').setPosition(0, y(706));
        ov.setScale(0.95, 0.95, 1);
        tween(ov).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }

    // ---------------------------------------------------------------- buttons

    private tappable(n: Node, onTap: () => void): void {
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
    }
    private bigButton(parent: Node, s: string, onTap: () => void, icon: BtnIcon, size = 30): Node {
        const { U } = this, t = this.th(), w = this.W - 56 * U, h = 64 * U, n = makeNode('btn', parent, w, h + 6 * U), g = n.addComponent(Graphics);
        box(g, t.btnLip, 0, -6 * U, w, h, 14 * U); box(g, t.btn, 0, 0, w, h, 14 * U);
        addBtnIcon(makeText(n, s, size * U, t.btnInk, 'black'), icon, Math.round(size * 0.78 * U), col(t.btnInk));
        this.tappable(n, onTap);
        return n;
    }
    private smallButton(parent: Node, s: string, w: number, onTap: () => void, icon: BtnIcon, pale = false): Node {
        const { U } = this, t = this.th(), h = 52 * U, n = makeNode('btn', parent, w, h), g = n.addComponent(Graphics);
        box(g, t.frame, 0, 0, w, h, 14 * U); box(g, pale ? t.grout : t.panel, 0, 0, w - 6 * U, h - 6 * U, 11 * U);
        addBtnIcon(makeText(n, s, 17 * U, t.panelInk, 'extra'), icon, Math.round(20 * U), col(t.panelInk));
        this.tappable(n, onTap);
        return n;
    }
}

registerGame(NS, (ctx) => new NoiSo(ctx));
