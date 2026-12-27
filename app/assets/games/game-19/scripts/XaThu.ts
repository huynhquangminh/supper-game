import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, AudioClip, AudioSource,
    tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import {
    Stairs, Foe, Hit, Genre, GENRES, ARMS, WeaponId, W as CW, BODY, HEAD, NECK, MIN, MAX, DRIFT, SIZE, BOSS_SHRINK, BOSS_BONUS, gunY, speed, points,
} from './Rules';
import {
    INK, GOLD, DARK, RED, col, rgb, mix, RGB, Pen, WPN, SkinId, SKIN_COLOR, THEMES, bx,
    drawWeapon, drawShot, drawTrail, drawFlash, drawPlayer, drawFoe, drawHelmet, drawPosed, drawWall, drawPattern, drawPetal, wallColor,
} from './Art';
const { ccclass } = _decorator;

/**
 * game-19 – Xạ Thủ / Sharpshooter (see GAME-DESIGN.md next to this folder). STEP 1.
 *
 * The player climbs an endless zig-zag staircase; one enemy waits at the top of every flight. A ray sweeps from low to
 * high: tap = shoot, no tap before the top = it shoots by itself (user 2026-12-26). The shot carries the ray's upward
 * motion, so it leaves a little higher than the ray points (DRIFT, user). Hit: the enemy breaks into little squares and
 * the player hops up; head shot = praise + more points. Miss: the enemy shoots back, one life, round over (user).
 * After 5–8 enemies a boss, after 4–8 a fork with an enemy on each side (user; Rules.ts).
 * 3 genres chosen by the player (user): modern (guns), ancient (bow, crossbow), Japan (shuriken, kunai). Everybody uses
 * the genre's weapons, picked at random; the player keeps one weapon for the whole round (user). A boss that is hit runs up
 * to the next floor and the player climbs after it (user). Ancient and Japan open with a rewarded ad, so do 4 of the 6 characters.
 *
 * FONTS = design canvas https://claude.ai/artifact/GgdAWsVoMsweK4bveJygLV (CLAUDE.md rule 5), own copies in fonts/
 * (SIL OFL), cut to Latin + Vietnamese:
 *   display = Unbounded ExtraBold (800): title 58, score 52 / 84, praise 36, buttons 19–24
 *   bold    = Plus Jakarta Sans Bold (700): labels 14–17, second button
 *   semi    = Plus Jakarta Sans SemiBold (600): body text 15–16
 * Colours (canvas): dark #1B1030, gold #FFD23F, white, red #FF4D5E / #FF6B74; walls per genre in Art.ts THEMES.
 *
 * Dev (browser Preview): ?xtGod=1 (a miss does not kill), ?xtFloor=N (start on floor N), ?xtScore=N (start with N points: ray speed), ?xtGen=gun|bow|nin,
 * ?xtHero=cap|coi|non|san|ninja|band, ?xtAt=boss|duo (start at the first boss / fork), ?xtArm=spear|shotgun|… (player's weapon). Keyboard: space = shoot.
 *
 * Coordinates: canvas units (390 wide), y DOWN; `world` scales them to the screen, node y = -y.
 */
const NS = 'game-19';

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

// ---------------------------------------------------------------- tunables (tune after play-testing)

const T = {
    ready: 0.34,              // pause before the ray starts on a new floor
    readyBig: 0.85,           // the same at a boss / fork (its name is shown)
    readyFirst: 0.7,          // first floor of a round
    hop: 0.125,               // seconds per step
    hopHigh: 15,
    flee: 0.1,                // seconds per step of a boss running away
    bullet: 1500, arrow: 1000,    // speed of a shot (units / s)
    slow: 0.3,                // slow motion after a head shot
    counter: 0.55,            // the enemy aims back
    over: 0.95,               // from the player breaking to the result screen
    base: 0.22,               // the player's feet, this share of the height below the middle
    dial: 146, dialDuo: 110,  // radius of the scale
    ahead: 7, behind: 4,      // flights kept
};

// ---------------------------------------------------------------- strings

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Tia ngắm quét lên, chạm để bắn',
        title: 'XẠ THỦ', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục', bestSmall: 'Kỷ lục {n}',
        genreTitle: 'Chọn thể loại', heroTitle: 'Chọn nhân vật', picked: 'Đang chọn', open: 'Chạm để chọn', watchAd: 'Xem QC',
        gun: 'Hiện đại', bow: 'Cổ trang', nin: 'Nhật Bản',
        cap: 'Lưỡi Trai', coi: 'Nón Cối', non: 'Nón Lá', san: 'Thợ Săn', ninja: 'Ninja', band: 'Băng Đô',
        hint1: 'Chạm để bắn', hint2: 'Tia ngắm tự quét từ dưới lên. Bắn trượt một phát là bị bắn lại.',
        how1: 'Tia ngắm tự quét từ dưới lên. Chạm để bắn. Tia tới vạch đỏ mà chưa chạm thì tự bắn',
        how2: 'Tia đang đi lên nên đạn bay cao hơn tia một chút: hãy bấm sớm hơn',
        how3: 'Trúng thân +1, trúng đầu +2. Trúng đầu liên tiếp được nhiều điểm hơn',
        how4: 'Trùm trúng đạn sẽ chạy lên tầng trên, phải đuổi theo bắn tiếp. Mũ sắt đỡ được một phát vào đầu',
        how5: 'Trượt một phát là hết ván',
        tapToStart: 'Chạm để bắt đầu',
        w1: 'QUÁ ĐỈNH!', w2: 'QUÁ GIỎI!', w3: 'CHÍNH XÁCCCCC!', miss: 'TRƯỢT!', fork: 'NGÃ BA!', helmet: 'VĂNG MŨ!', bossDown: 'HẠ TRÙM RỒI!',
        trum: 'ÔNG TRÙM!', dacnhiem: 'ĐẶC NHIỆM!', caoboi: 'CAO BỒI!', tuongquan: 'TƯỚNG QUÂN!', sontac: 'SƠN TẶC!', quanlon: 'QUAN LỚN!',
        samurai: 'SAMURAI!', matquy: 'MẶT QUỶ!', truonglao: 'TRƯỞNG LÃO!',
        out: 'Bắn trượt rồi!', trialOver: 'Hết ván chơi thử', stats: 'Tầng {f} · {h} phát trúng đầu',
        newBest: 'Kỷ lục mới!', changePick: 'Đổi nhân vật', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'The aim sweeps up, tap to shoot',
        title: 'SHARP\nSHOOTER', play: 'Play', howTo: 'How to play', best: 'Best', bestSmall: 'Best {n}',
        genreTitle: 'Pick a world', heroTitle: 'Pick a character', picked: 'Selected', open: 'Tap to pick', watchAd: 'Watch ad',
        gun: 'Modern', bow: 'Ancient', nin: 'Japan',
        cap: 'Cap', coi: 'Helmet', non: 'Leaf Hat', san: 'Hunter', ninja: 'Ninja', band: 'Headband',
        hint1: 'Tap to shoot', hint2: 'The aim sweeps up by itself. Miss once and they shoot back.',
        how1: 'The aim sweeps up by itself. Tap to shoot. If it reaches the red marks it shoots on its own',
        how2: 'The aim is moving up, so your shot flies a little higher: tap early',
        how3: 'Body +1, head +2. Head shots in a row are worth more',
        how4: 'A boss runs upstairs when hit: chase it. A steel helmet blocks one head shot',
        how5: 'Miss once and the round is over',
        tapToStart: 'Tap to start',
        w1: 'AMAZING!', w2: 'SO GOOD!', w3: 'BULLSEYEEEE!', miss: 'MISSED!', fork: 'BOTH SIDES!', helmet: 'HELMET OFF!', bossDown: 'BOSS DOWN!',
        trum: 'THE BOSS!', dacnhiem: 'SPECIAL AGENT!', caoboi: 'COWBOY!', tuongquan: 'GENERAL!', sontac: 'BANDIT!', quanlon: 'MANDARIN!',
        samurai: 'SAMURAI!', matquy: 'DEMON MASK!', truonglao: 'OLD MASTER!',
        out: 'You missed!', trialOver: 'Trial over', stats: 'Floor {f} · {h} head shots',
        newBest: 'New best!', changePick: 'Change hero', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!',
    },
};
/** Over the enemies' heads when the player misses (user 2026-12-27), same in both languages. */
const LAUGHS = ['hehe', 'haha', 'kaka'];
const KEY_TUT = 'tutSeen', KEY_HEROES = 'heroes', KEY_HERO_SEL = 'heroSel', KEY_GENRES = 'genres', KEY_GENRE_SEL = 'genreSel';
const SKINS: SkinId[] = ['cap', 'coi', 'non', 'san', 'ninja', 'band'];
const FREE_SKINS: SkinId[] = ['cap', 'coi'];
const FREE_GENRES: Genre[] = ['gun'];
/** Figure shown on each genre's card. */
const GENRE_CARD: Record<Genre, [SkinId, WeaponId]> = { gun: ['cap', 'ak'], bow: ['non', 'bow'], nin: ['ninja', 'star'] };

/** art-src/game-19/sfx.py. The three genres have their own shots, hits, jingles and music (user). */
const SOUNDS = ['button', 'step', 'helmet', 'miss', 'lose', 'unlock',
    'shot_pistol', 'shot_revolver', 'shot_ak', 'shot_sniper', 'shot_shotgun', 'shot_bow', 'shot_crossbow', 'shot_spear', 'shot_star', 'shot_kunai',
    'gun_start', 'gun_hit', 'gun_head', 'gun_boss', 'gun_win', 'bow_start', 'bow_hit', 'bow_head', 'bow_boss', 'bow_win',
    'nin_start', 'nin_hit', 'nin_head', 'nin_boss', 'nin_win'] as const;
type SoundName = typeof SOUNDS[number];
const MUSIC_VOL = 0.36;

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'bold' | 'semi';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, bold: null, semi: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/Unbounded-ExtraBold', bold: 'fonts/PlusJakartaSans-Bold', semi: 'fonts/PlusJakartaSans-SemiBold',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }   // fallback until the font has loaded
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string, width = 0, kind: FontKind = 'display'): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, kind);
    if (!FONTS[kind]) styled.push({ l, kind });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.34);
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
function outlined(l: Label, ow: number): Label {
    l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow;
    return l;
}
/** A node with its own drawing. */
function drawn(name: string, parent: Node, paint?: (p: Pen) => void): Node {
    const n = makeNode(name, parent, 10, 10), g = n.addComponent(Graphics);
    if (paint) paint(new Pen(g));
    return n;
}
function show(n: Node, on: boolean): void { (n.getComponent(UIOpacity) || n.addComponent(UIOpacity)).opacity = on ? 255 : 0; }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const DEG = 180 / Math.PI;
function devStr(key: string): string {
    const loc = (globalThis as { location?: { search?: string } }).location;
    const m = loc && loc.search ? new RegExp('[?&]' + key + '=([0-9a-z]+)').exec(loc.search) : null;
    return m ? m[1] : '';
}

// ---------------------------------------------------------------- one person (player or enemy)

class Figure {
    readonly root: Node;
    private readonly flip: Node;
    private readonly arm: Node;
    private readonly full: Node; private readonly empty: Node | null = null;
    private readonly flash: Node | null = null;
    private readonly white: Node;
    private helmet: Node | null = null;
    private bar: Graphics | null = null;
    /** Aim, up = positive (radians). */
    a = 0; kick = 0; hurt = 0; drop = 0; x = 0; y = 0; d: 1 | -1 = 1;

    constructor(parent: Node, readonly weapon: WeaponId, public k: number, readonly bh: number, paint: (p: Pen) => void, readonly foe: Foe | null = null) {
        this.root = makeNode('man', parent, 10, 10);
        this.flip = makeNode('flip', this.root, 10, 10);
        drawn('body', this.flip, paint);
        if (foe && foe.guard) { this.helmet = drawn('helmet', this.flip, drawHelmet); this.helmet.setPosition(0, bh + NECK); }
        this.white = drawn('white', this.flip, (p) => p.fill('#FFFFFF', bx(-BODY / 2, -bh, BODY, bh), 0.6)); show(this.white, false);
        this.arm = makeNode('arm', this.flip, 10, 10);
        const w = WPN[weapon];
        this.full = drawn('weapon', this.arm, (p) => drawWeapon(p, weapon, true));
        if (w.arrow) { this.empty = drawn('empty', this.arm, (p) => drawWeapon(p, weapon, false)); show(this.empty, false); }
        else { this.flash = drawn('flash', this.arm, (p) => drawFlash(p, !!w.quiet)); this.flash.setPosition(w.tip, 0); show(this.flash, false); }
        if (foe && foe.boss) { this.bar = drawn('hp', this.root).getComponent(Graphics)!; this.drawHp(); }
        this.place();
    }
    /** The hand, where shots and the ray start. */
    pivot(): [number, number] { return [this.x + this.d * 8 * this.k, this.y - gunY(this.bh) * this.k]; }
    load(on: boolean): void { if (this.empty) { show(this.full, on); show(this.empty, !on); } }
    loseHelmet(): void { if (this.helmet) show(this.helmet, false); }
    drawHp(): void {
        const g = this.bar, f = this.foe;
        if (!g || !f) return;
        const p = new Pen(g), y = -((this.bh + NECK + 42) * this.k); g.clear();
        for (let i = 0; i < f.max; i++) { const z = (i - f.max / 2) * 15 + 1.5; p.fill(INK, bx(z - 2, y - 2, 16, 11)); p.fill(i < f.hp ? RED : '#6B6680', bx(z, y, 12, 7)); }
    }
    step(dt: number): void {
        this.kick = Math.max(0, this.kick - dt * 6); this.hurt = Math.max(0, this.hurt - dt * 4); this.drop = Math.max(0, this.drop - dt * 3.4);
        const to = this.foe ? this.foe.k : this.k;
        if (this.k > to) { this.k = Math.max(to, this.k - dt * 0.7); this.drawHp(); }      // a boss shrinking after the first hit
        this.place();
    }
    place(): void {
        const sway = this.hurt ? Math.sin(this.hurt * 40) * 4 * this.hurt : 0, gun = !!this.flash;
        this.root.setPosition(this.x + sway, -this.y + this.drop * this.drop * 260);
        this.flip.setScale(this.d * this.k, this.k, 1);
        const q = this.a + (gun ? this.kick * 0.3 : 0), back = gun ? this.kick * 7 : 0;
        this.arm.setPosition(8 - Math.cos(q) * back, gunY(this.bh) - Math.sin(q) * back);
        this.arm.angle = q * DEG;
        if (this.flash) show(this.flash, this.kick > 0.35);
        show(this.white, this.hurt > 0.4);
    }
}

// ---------------------------------------------------------------- game

interface Piece { x: number; y: number; s: number; c: string; o: boolean; vx: number; vy: number; r: number; w: number; t: number }
interface Shot { node: Node; weapon: WeaponId; spin: Node | null; x: number; y: number; tx: number; ty: number; vx: number; vy: number }
interface FlightView { i: number; node: Node; wall: Graphics; key: string }

/** Drives XaThu.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game19XaThuTicker')
export class Game19XaThuTicker extends Component {
    owner: XaThu | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 20)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'result';
/** ready → aim → bullet → wait → climb → ready …; a miss: bullet → counter → back → over. */
type Mode = 'idle' | 'ready' | 'aim' | 'bullet' | 'wait' | 'climb' | 'counter' | 'back' | 'over';

export class XaThu implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game19XaThuTicker;
    private readonly audio: AudioSource;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private sfxOn: boolean;
    private readonly music: AudioSource;
    private readonly tunes: Partial<Record<Genre, AudioClip>> = {};
    private musicOn: boolean; private musicPlaying = false;
    private readonly cfg = {
        god: devStr('xtGod') === '1', floor: clamp(parseInt(devStr('xtFloor'), 10) || 0, 0, 200),
        score: clamp(parseInt(devStr('xtScore'), 10) || 0, 0, 999),
        gen: devStr('xtGen') as Genre, hero: devStr('xtHero') as SkinId, at: devStr('xtAt'), arm: devStr('xtArm') as WeaponId,
    };

    private top = 0; private bottom = 0;
    // nodes
    private sky!: Graphics; private world!: Node; private flightLayer!: Node; private actors!: Node;
    private dial!: Graphics; private men!: Node; private shots!: Node; private dust!: Graphics;
    private air!: Node; private petals: { node: Node; genre: Genre }[] = [];
    private pops!: Node; private hud!: Node; private scoreLabel!: Label; private bestLabel!: Label;
    private hint!: Node; private hint1!: Label; private hint2!: Label;
    private overlay: Node | null = null;

    // choices
    private skin: SkinId = 'cap'; private genre: Genre = 'gun';

    // round
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading'; private mode: Mode = 'idle'; private paused = false;
    private st!: Stairs; private flights: FlightView[] = [];
    private me: Figure | null = null; private foes: Figure[] = [];
    private weapon: WeaponId = 'pistol';
    private flee: [number, number][] = []; private ft = 0;      // a hit boss running up the stairs
    private n = 0; private lv = 0; private cam = 0;
    private th: [RGB, RGB] | null = null;
    private hit: Hit = { k: 'miss', x: 0, y: 0 }; private shot: Shot | null = null;
    private path: [number, number][] = []; private pt = 0; private hops = 0;
    private tm = 0; private slow = 0; private shake = 0; private clock = 0;
    private pieces: Piece[] = []; private rings: { x: number; y: number; t: number; big: boolean }[] = []; private dustOn = false; private dialOn = false;
    private score = 0; private heads = 0; private streak = 0; private bosses = 0; private taps = 0; private playT = 0;
    private lastOutcome: RoundOutcome | null = null;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / CW;
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music;
        this.music = makeNode('music', ctx.root).addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game19XaThuTicker);
        this.ticker.owner = this;
        const g = GENRES.indexOf(this.cfg.gen) >= 0 ? this.cfg.gen : ctx.storage.get<string>(KEY_GENRE_SEL, 'gun') as Genre;
        this.genre = this.cfg.gen === g || this.genreOpen(g) ? g : 'gun';
        const s = SKINS.indexOf(this.cfg.hero) >= 0 ? this.cfg.hero : ctx.storage.get<string>(KEY_HERO_SEL, 'cap') as SkinId;
        this.skin = this.cfg.hero === s || this.skinOpen(s) ? s : 'cap';
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic(this.genre);
        Promise.all([this.loadFonts(), this.loadSounds()]).then(() => { if (this.phase === 'loading' && this.ticker.owner) this.toStart(); });
    }
    pause(): void { this.paused = true; this.updateMusic(); }
    resume(): void { this.paused = false; this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; const last = this.lastOutcome; this.newRound(); this.lastOutcome = last; this.showStart(); return; }
        this.newRound();
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(_lang?: string): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.refreshTexts();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.music.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    }

    // ---------------------------------------------------------------- sound, fonts

    /** One tune per genre; loads on its own and starts as soon as it arrives. */
    private loadMusic(g: Genre): void {
        if (this.tunes[g]) { this.setTune(); return; }
        this.ctx.bundle?.load(`sounds/${g}_music`, AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.tunes[g] = c;
            this.setTune();
        });
    }
    private setTune(): void {
        const c = this.tunes[this.genre] || null;
        if (this.music.clip === c) { this.updateMusic(); return; }
        this.music.stop(); this.musicPlaying = false;
        this.music.clip = c;
        this.updateMusic();
    }
    /** Start / how-to screens and during a round; silent when paused, after the player is hit, on the result screen, when switched off. */
    private updateMusic(): void {
        const want = this.musicOn && !this.paused && !!this.music.clip
            && (this.phase === 'start' || this.phase === 'tutorial' || (this.phase === 'playing' && this.mode !== 'over'));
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
    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn && !this.paused) this.audio.playOneShot(c, vol);
    }
    /** Sound of the chosen genre. */
    private own(name: 'start' | 'hit' | 'head' | 'boss' | 'win', vol = 1): void { this.play(`${this.genre}_${name}` as SoundName, vol); }
    private shotSound(w: WeaponId): void { this.play(`shot_${w === 'star6' ? 'star' : w}` as SoundName, w === 'pistol' ? 0.7 : 0.85); }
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

    // ---------------------------------------------------------------- scene

    private buildScene(): void {
        const { W, H, U } = this, root = this.ctx.root, ins = this.ctx.safeInsets;
        this.top = H / 2 - ins.top; this.bottom = -H / 2 + ins.bottom;
        this.sky = makeNode('sky', root, W, H).addComponent(Graphics);
        this.world = makeNode('world', root, W, H);
        this.world.setScale(U, U, 1);
        this.flightLayer = makeNode('flights', this.world);
        this.actors = makeNode('actors', this.world);
        this.dial = drawn('dial', this.actors).getComponent(Graphics)!;
        this.dust = drawn('dust', this.actors).getComponent(Graphics)!;
        this.men = makeNode('men', this.actors);
        this.shots = makeNode('shots', this.actors);
        this.air = makeNode('air', root); this.air.setScale(U, U, 1);

        const touch = makeNode('touch', root, W, H);
        touch.on(Node.EventType.TOUCH_START, () => this.tap());

        this.pops = makeNode('pops', root, W, H);
        this.hud = makeNode('hud', root, W, H);
        this.scoreLabel = makeText(this.hud, '0', Math.round(52 * U), '#FFFFFF');
        this.scoreLabel.node.setPosition(0, this.top - 36 * U);
        this.bestLabel = makeText(this.hud, '', Math.round(14 * U), '#FFFFFF', 0, 'bold');
        this.bestLabel.node.setPosition(0, this.top - 74 * U);
        this.hint = makeNode('hint', root, W, 100 * U);
        this.hint.setPosition(0, this.bottom + 84 * U);
        this.hint1 = makeText(this.hint, '', Math.round(24 * U), GOLD); this.hint1.node.setPosition(0, 34 * U);
        this.hint2 = makeText(this.hint, '', Math.round(16 * U), '#FFFFFF', W - 48 * U, 'semi'); this.hint2.node.setPosition(0, -10 * U);
        this.showHud(false, false);
        this.refreshTexts();
    }
    private showHud(hud: boolean, hint: boolean): void { show(this.hud, hud); show(this.hint, hint); }
    private refreshTexts(): void {
        this.scoreLabel.string = String(this.score);
        this.bestLabel.string = this.ctx.t('bestSmall', { n: Math.max(this.bestScore(), this.score) });
        this.hint1.string = this.ctx.t('hint1'); this.hint2.string = this.ctx.t('hint2');
    }
    private onKeyDown(e: EventKeyboard): void { if (e.keyCode === KeyCode.SPACE) this.tap(); }
    private tap(): void {
        if (this.waitN) { if (!this.paused) this.endWait(); return; }      // the starting tap does not shoot
        if (this.phase === 'playing' && !this.paused && this.mode === 'aim') this.fire();
    }

    // ---------------------------------------------------------------- round

    private toStart(): void { this.newRound(); this.showStart(); }
    private rnd = Math.random;
    private newRound(): void {
        for (const f of this.flights) f.node.destroy();
        this.flights = [];
        for (const f of this.foes) f.root.destroy();
        this.foes = [];
        this.me?.root.destroy(); this.me = null;
        this.shot?.node.destroy(); this.shot = null;
        this.pops.removeAllChildren();
        this.pieces = []; this.rings = []; this.dust.clear(); this.dial.clear(); this.dustOn = false; this.dialOn = false;
        this.score = this.cfg.score; this.heads = 0; this.streak = 0; this.bosses = 0; this.taps = 0; this.playT = 0;
        this.slow = 0; this.shake = 0; this.mode = 'idle'; this.th = null; this.lastOutcome = null;
        const st = this.st = new Stairs(this.rnd, this.genre);
        this.n = this.cfg.floor;
        if (this.cfg.at === 'boss' || this.cfg.at === 'duo') while (st.plan(this.n) !== this.cfg.at) this.n++;
        this.lv = this.n; this.cam = 0;
        this.growStairs();
        this.cam = st.Y[this.n];
        this.weapon = WPN[this.cfg.arm] ? this.cfg.arm : st.pick(ARMS[this.genre]);
        this.newMe();
        this.spawn();
        for (const f of this.foes) { f.drop = 0; f.place(); }
        for (const p of this.petals) if (p.genre !== this.genre) { p.node.destroy(); }
        this.petals = this.petals.filter((p) => p.genre === this.genre);
        if (this.genre !== 'gun' && !this.petals.length) for (let i = 0; i < 16; i++) this.petals.push({ node: drawn('petal', this.air, (p) => drawPetal(p, this.genre, i)), genre: this.genre });
        this.refreshTexts();
        this.paintWalls(1); this.applyCamera(); this.movePetals();
    }
    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, -this.H * 0.34);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(42, 22, 64, 235); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(GOLD); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(23 * U), GOLD);
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), '#FFFFFF', 0, 'semi').node.setPosition(0, -24 * U);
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
        show(this.hint, true);
        this.announce();
        this.own('start', 0.9);
    }

    private beginPlaying(): void {
        this.phase = 'playing';
        this.overlay?.destroy(); this.overlay = null;
        show(this.actors, true);
        this.mode = 'ready'; this.tm = T.readyFirst;
        this.showHud(true, false);
        this.refreshTexts();
        this.showWait();
        this.updateMusic();
    }

    /** Keep the flights around the player; new ones go behind the others. */
    private growStairs(): void {
        const st = this.st, from = Math.max(0, this.n - T.behind), to = this.n + T.ahead;
        while (st.fl.length <= to + 1) st.addFlight();
        this.flights = this.flights.filter((f) => { if (f.i >= from) return true; f.node.destroy(); return false; });
        for (let i = this.flights.length ? this.flights[this.flights.length - 1].i + 1 : from; i <= to; i++) {
            const node = makeNode('flight', this.flightLayer), wall = drawn('wall', node).getComponent(Graphics)!;
            drawPattern(drawn('pattern', node).getComponent(Graphics)!, st, i, this.genre, this.low(i, from));
            node.setSiblingIndex(0);
            this.flights.push({ i, node, wall, key: '' });
        }
    }
    /** How far down flight i shows: the one before covers the rest. */
    private low(i: number, first: number): number { return i === first ? this.st.Y[i] + 420 : this.st.Y[i - 1] + 24; }
    private paintWalls(dt: number): void {
        const list = THEMES[this.genre], want = list[this.bosses % list.length], k = Math.min(1, dt * 3);
        const old = this.th;
        this.th = old ? [mix(old[0], want[0], k), mix(old[1], want[1], k)] : want;
        const [sky, near] = this.th;
        const first = this.flights.length ? this.flights[0].i : 0;
        for (const f of this.flights) {
            const c = wallColor(f.i - this.lv, sky, near), key = c.map(Math.round).join();
            if (key === f.key) continue;
            f.key = key;
            drawWall(f.wall, this.st, f.i, c, this.low(f.i, first));
        }
        const g = this.sky; g.clear(); g.fillColor = rgb(sky); g.rect(-this.W / 2, -this.H / 2, this.W, this.H); g.fill();
    }

    /** The weapon is picked at random once per round (user). */
    private newMe(): void {
        const x = this.me ? this.me.x : this.st.X(this.n), y = this.me ? this.me.y : this.st.Y[this.n];
        this.me?.root.destroy();
        const m = this.me = new Figure(this.men, this.weapon, SIZE, BODY, (p) => drawPlayer(p, this.skin));
        m.x = x; m.y = y; m.d = this.st.face(this.n); m.a = 0; m.place();
    }
    private spawn(): void {
        this.foes = this.st.foes(this.n, this.bosses).map((f) => {
            const v = new Figure(this.men, f.weapon, f.k, f.bh, (p) => drawFoe(p, { kind: f.kind, genre: this.genre, color: f.color, bh: f.bh, boss: f.boss }), f);
            v.x = f.x; v.y = f.y; v.d = f.d; v.a = -0.45; v.drop = 1; v.place();
            return v;
        });
    }
    /** Name of the boss / fork over the stairs. */
    private announce(): boolean {
        const f = this.foes[0].foe!, duo = this.foes.length > 1;
        if (!f.boss && !duo) return false;
        this.pop(this.ctx.t(duo ? 'fork' : f.kind), 0, this.st.Y[this.n] - 236, 30, GOLD, 0.12);
        if (f.boss) this.own('boss', 0.9);
        return true;
    }

    private fire(): void {
        const m = this.me!, e = this.foes[0], [x, y] = m.pivot();
        // the ray is moving up: so is the shot (user)
        this.hit = this.st.cast(this.n, x, y, m.d, m.a + speed(this.score) * DRIFT, e.foe!);
        this.taps++;
        this.mode = 'bullet';
        show(this.hint, false);
        this.launch(m, this.hit.x, this.hit.y);
    }
    private launch(who: Figure, tx: number, ty: number): void {
        const [x, y] = who.pivot(), l = Math.hypot(tx - x, ty - y) || 1, vx = (tx - x) / l, vy = (ty - y) / l, w = who.weapon, t = Math.min(l, WPN[w].tip * who.k);
        who.kick = 1; who.load(false);
        const node = makeNode('shot', this.shots);
        drawn('trail', node, (p) => drawTrail(p, w));
        const spin = drawn('ammo', node, (p) => drawShot(p, w));
        node.setPosition(x + vx * t, -(y + vy * t));
        node.angle = Math.atan2(-vy, vx) * DEG;
        if (vx < 0) node.setScale(1, -1, 1);            // fletching keeps its right side up
        this.shot = { node, weapon: w, spin: WPN[w].spin ? spin : null, x: x + vx * t, y: y + vy * t, tx, ty, vx, vy };
        this.shotSound(w);
    }
    private endShot(): void { this.shot?.node.destroy(); this.shot = null; }

    /** The player's shot has arrived. */
    private land(): void {
        const h = this.hit, m = this.me!, v = this.foes[0], e = v.foe!;
        this.rings.push({ x: h.x, y: h.y, t: 0, big: h.k === 'head' });
        if (h.k !== 'head' && h.k !== 'body') {
            this.streak = 0;
            this.play('miss', 0.7);
            this.pop(this.ctx.t('miss'), m.x, m.y - 100, 24, '#FF8088');
            const from = Math.floor(Math.random() * LAUGHS.length);
            this.foes.forEach((q, i) => this.pop(LAUGHS[(from + i) % LAUGHS.length], q.x, q.y - (q.bh + 26) * q.k - (q.foe!.boss ? 44 : 16), 24, '#FFFFFF', 0.1 + i * 0.12, q.d * 6, 20));
            if (this.cfg.god) { this.mode = 'wait'; this.tm = 0.4; return; }
            this.mode = 'counter'; this.tm = T.counter;
            return;
        }
        const head = h.k === 'head';
        this.streak = head ? this.streak + 1 : 0;
        if (head) this.heads++;
        let pts = points(this.streak), word = head ? this.ctx.t('w' + ((this.heads - 1) % 3 + 1)) : '', alive = false;
        const topY = e.y - (e.bh + 26) * e.k - (e.boss ? 34 : 0);
        if (e.guard && head) {                           // the steel helmet takes the first head shot
            e.guard = false; alive = true; v.loseHelmet();
            word = this.ctx.t('helmet'); this.play('helmet', 0.9);
            this.chips(h.x, h.y, 16, ['#7D8798', '#B9C1CE'], m.d);
        } else {
            e.hp--;
            if (e.boss && e.hp === e.max - 1) e.k *= BOSS_SHRINK;
            alive = e.hp > 0;
            if (alive) this.chips(h.x, h.y, head ? 14 : 8, [head ? '#FFFFFF' : e.color], -m.d);
            this.own(head ? 'head' : 'hit', 0.9);
        }
        this.shake = head ? 1 : 0.4; if (head) this.slow = 0.32;
        if (alive) { v.hurt = 1; v.drawHp(); }
        else {
            this.shatter(e, e.color, m.d, head ? 1.3 : 0.9);
            if (e.boss) {
                this.shatter(e, GOLD, m.d, 1.6);
                pts += BOSS_BONUS; this.bosses++; word = this.ctx.t('bossDown'); this.shake = 1.6; this.slow = 0.5;
                this.own('win', 0.9);
            }
            v.root.destroy(); this.foes.shift();
        }
        this.score += pts;
        this.refreshTexts();
        if (word) this.pop(word, CW / 2, topY - 46, 36, GOLD, 0, 3.4);
        this.pop(`+${pts}`, e.x, topY - (word ? 2 : 8), 26, '#FFFFFF', 0, 0, 26);
        this.mode = 'wait'; this.tm = alive ? 0.3 : head || e.boss ? 0.42 : 0.25;
    }

    /** After a hit: same enemy again / the other side of the fork / up the stairs. */
    private next(): void {
        const m = this.me!, f = this.foes[0], run = !!f && f.foe!.boss && f.foe!.hp < f.foe!.max;
        if (!f || (run && this.hit.k !== 'wall' && this.hit.k !== 'miss')) {
            this.path = this.st.path(this.n); this.pt = 0; this.hops = 0; this.mode = 'climb'; m.load(true);
            this.flee = run ? this.st.path(this.n + 1) : []; this.ft = 0;
            if (run) f.d = this.st.side(this.n + 1);
            return;
        }
        m.a = MIN; m.load(true);
        m.d = (f.x > m.x ? 1 : -1);
        this.mode = 'ready'; this.tm = 0.24;
    }
    /** Same hops as the player's, a little faster; at the top the boss turns round. True when it has arrived. */
    private runAway(dt: number): boolean {
        const p = this.flee, f = this.foes[0];
        if (!p.length) return true;
        this.ft += dt / T.flee;
        const k = Math.min(p.length - 2, Math.floor(this.ft)), u = Math.min(1, this.ft - k), a = p[k], b = p[k + 1];
        f.x = a[0] + (b[0] - a[0]) * u; f.y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * T.hopHigh; f.a = -0.2;
        if (this.ft < p.length - 1) return false;
        const e = f.foe!;
        [e.x, e.y] = p[p.length - 1]; f.x = e.x; f.y = e.y; f.a = -0.45;
        e.d = f.d = -this.st.side(this.n + 1) as 1 | -1;
        this.flee = [];
        return true;
    }
    private climb(dt: number): void {
        const m = this.me!, p = this.path;
        this.pt += dt / T.hop;
        const k = Math.min(p.length - 2, Math.floor(this.pt)), u = Math.min(1, this.pt - k), a = p[k], b = p[k + 1];
        if (k >= this.hops) { this.hops = k + 1; this.play('step', 0.35); }
        m.x = a[0] + (b[0] - a[0]) * u; m.y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * T.hopHigh; m.a *= 0.85;
        this.lv = this.n + Math.min(1, this.pt / (p.length - 1));
        const there = this.runAway(dt);
        if (this.pt < p.length - 1 || !there) return;
        this.n++; this.lv = this.n;
        m.x = this.st.X(this.n); m.y = this.st.Y[this.n];
        this.pieces = [];
        this.growStairs();
        m.a = MIN;
        if (this.foes.length) { m.d = this.foes[0].x > m.x ? 1 : -1; this.mode = 'ready'; this.tm = T.ready; return; }     // still the same boss
        m.d = this.st.face(this.n);
        this.spawn();
        this.mode = 'ready'; this.tm = this.announce() ? T.readyBig : T.ready;
    }

    private die(d: number): void {
        const m = this.me!;
        this.shatter({ x: m.x, y: m.y, k: m.k, bh: BODY }, SKIN_COLOR[this.skin], d, 1.1);
        show(m.root, false);
        this.shake = 1; this.mode = 'over'; this.tm = T.over;
        this.own('hit', 0.8); this.play('lose', 0.8);
        this.updateMusic();
    }
    private endRound(): void {
        this.phase = 'result'; this.mode = 'idle';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playT * 1000),
            actions: this.taps,
            extra: { floor: this.n + 1, heads: this.heads, bosses: this.bosses },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- every frame

    tick(real: number): void {
        if (this.phase === 'loading' || this.paused) return;
        this.clock += real;
        this.movePetals();
        if (this.phase !== 'playing') return;
        if (this.waitN) { this.pulseWait(real); this.me!.a = MIN; this.drawDial(); return; }
        this.playT += real;
        let dt = real;
        if (this.slow > 0) { this.slow -= real; dt *= T.slow; }
        const m = this.me!, f = this.foes[0];
        this.shake = Math.max(0, this.shake - real * 3.2);
        if (this.mode === 'ready') {
            m.a = MIN; this.tm -= dt;
            if (this.tm <= 0) this.mode = 'aim';
        } else if (this.mode === 'aim') {
            m.a += speed(this.score) * dt;
            if (m.a >= MAX) { m.a = MAX; this.fire(); }
        } else if (this.mode === 'bullet' || this.mode === 'back') this.fly(dt);
        else if (this.mode === 'wait') { this.tm -= dt; if (this.tm <= 0) this.next(); }
        else if (this.mode === 'climb') this.climb(dt);
        else if (this.mode === 'counter') {
            const [x, y] = f.pivot(), to = Math.atan2(y - (m.y - 24 * m.k), Math.abs(m.x - x));
            f.a += (to - f.a) * Math.min(1, dt * 12); this.tm -= dt;
            if (this.tm <= 0) { f.a = to; this.mode = 'back'; this.launch(f, m.x, m.y - 24 * m.k); }
        } else if (this.mode === 'over') { this.tm -= dt; if (this.tm <= 0) { this.endRound(); return; } }
        this.me!.step(dt);
        for (const v of this.foes) v.step(dt);
        const Y = this.st.Y, i = Math.floor(this.lv), to = Y[i] + (this.lv - i) * (Y[i + 1] - Y[i]);
        this.cam += (to - this.cam) * Math.min(1, real * 7);
        this.paintWalls(real);
        this.applyCamera();
        this.drawDial();
        this.stepDust(dt);
    }
    private fly(dt: number): void {
        const s = this.shot!, l = Math.hypot(s.tx - s.x, s.ty - s.y), q = (WPN[s.weapon].arrow ? T.arrow : T.bullet) * dt;
        if (l <= q) {
            const back = this.mode === 'back';
            this.endShot();
            if (back) this.die(this.foes[0].d); else this.land();
            return;
        }
        s.x += s.vx * q; s.y += s.vy * q;
        s.node.setPosition(s.x, -s.y);
        if (s.spin) s.spin.angle -= dt * 1900;
    }
    private applyCamera(): void {
        const U = this.U, q = this.shake;
        this.world.setPosition(-this.W / 2 + Math.sin(this.clock * 90) * q * 5 * U, -this.H * T.base + (this.cam + Math.cos(this.clock * 77) * q * 4) * U);
    }
    private sx(x: number): number { return x * this.U - this.W / 2; }
    private sy(y: number): number { return -this.H * T.base + (this.cam - y) * this.U; }
    private movePetals(): void {
        const h = this.H / this.U, t = this.clock;
        this.petals.forEach(({ node }, i) => {
            const y = (i * 137 + t * (24 + i % 5 * 7)) % (h + 30) - 15, x = (i * 83 + Math.sin(t * 1.1 + i) * 22 + t * 9) % (CW + 20) - 10;
            node.setPosition(x - CW / 2, h / 2 - y);
            node.angle = -(i + t * (0.6 + i % 3 * 0.4)) * DEG;
        });
    }

    /** Scale + fading sweep + one thin ray that stops just before the scale (user: no cross-hair, not up to the enemy). */
    private drawDial(): void {
        const g = this.dial, on = this.mode === 'ready' || this.mode === 'aim';
        if (!on) { if (this.dialOn) { g.clear(); this.dialOn = false; } return; }
        this.dialOn = true;
        const m = this.me!, [px, py] = m.pivot(), d = m.d, a = m.a, R = this.st.fl[this.n].duo ? T.dialDuo : T.dial, u = Math.max(0, a / MAX);
        const c: RGB = u < 0.6 ? mix([255, 255, 255], [255, 210, 63], u / 0.6) : mix([255, 210, 63], [255, 77, 94], Math.min(1, (u - 0.6) / 0.32));
        const X = (q: number, r: number) => px + d * Math.cos(q) * r, Y = (q: number, r: number) => -py + Math.sin(q) * r;
        g.clear();
        const tail = Math.min(a - MIN, 0.5), r0 = R - 9;
        if (tail > 0.01) for (let i = 0; i < 10; i++) {
            const p = i / 10, q0 = a - p * tail, q1 = a - (p + 0.1) * tail;
            g.fillColor = rgb(c, 0.26 * (1 - p) * (1 - p));
            g.moveTo(px, -py); g.lineTo(X(q0, r0), Y(q0, r0)); g.lineTo(X(q1, r0), Y(q1, r0)); g.close(); g.fill();
        }
        g.lineCap = Graphics.LineCap.ROUND;
        // three strokes: passed marks, marks ahead, red end
        const marks = (pick: (i: number, q: number) => boolean, k: Color) => {
            g.strokeColor = k;
            for (const big of [true, false]) {
                let any = false; g.lineWidth = big ? 2.6 : 1.8;
                for (let i = big ? 0 : 1; i <= 34; i += 2) {
                    const q = MIN + i / 34 * (MAX - MIN), h = big ? 5 : 2.5;
                    if (!pick(i, q)) continue;
                    g.moveTo(X(q, R - h), Y(q, R - h)); g.lineTo(X(q, R + h), Y(q, R + h)); any = true;
                }
                if (any) g.stroke();
            }
        };
        marks((_i, q) => q <= a, rgb(c));
        marks((i, q) => q > a && i <= 30, new Color(255, 255, 255, 115));
        marks((i, q) => q > a && i > 30, new Color(255, 77, 94, 242));
        const t0 = WPN[m.weapon].tip * m.k + 3, L = R - 11;
        for (const [w, k] of [[5, 0.22], [1.8, 1]]) { g.strokeColor = rgb(c, k); g.lineWidth = w; g.moveTo(X(a, t0), Y(a, t0)); g.lineTo(X(a, L), Y(a, L)); g.stroke(); }
    }

    // ---------------------------------------------------------------- little squares, rings, words

    /** Breaks into small pieces, no blood (13+, no violence). */
    private shatter(c: { x: number; y: number; k: number; bh: number }, color: string, dx: number, power: number): void {
        const r = Math.random, q = 6.8 * c.k, rows = Math.round(c.bh / 6.8);
        for (let i = 0; i < 5; i++) for (let j = 0; j < rows; j++) this.pieces.push({
            x: c.x + (i - 2) * q, y: c.y - q / 2 - j * q, s: q - 0.6, c: color, o: false,
            vx: dx * (70 + r() * 210) + (r() - 0.5) * 220, vy: -60 - r() * 330 * power, r: 0, w: (r() - 0.5) * 18, t: 0,
        });
        for (let i = 0; i < 14; i++) {
            const a = r() * Math.PI * 2, m = r() * HEAD * c.k;
            this.pieces.push({
                x: c.x + Math.cos(a) * m, y: c.y - (c.bh + NECK) * c.k + Math.sin(a) * m, s: (4 + r() * 5) * c.k, c: '#FFFFFF', o: i % 3 > 0,
                vx: dx * (60 + r() * 230) + (r() - 0.5) * 300, vy: -120 - r() * 380 * power, r: 0, w: (r() - 0.5) * 18, t: 0,
            });
        }
    }
    private chips(x: number, y: number, n: number, colors: string[], dx: number): void {
        const r = Math.random;
        for (let i = 0; i < n; i++) this.pieces.push({ x: x + (r() - 0.5) * 16, y: y + (r() - 0.5) * 26, s: 4 + r() * 6, c: colors[i % colors.length], o: false, vx: dx * (r() * 160 - 60), vy: -90 - r() * 260, r: 0, w: (r() - 0.5) * 18, t: 0 });
    }
    private stepDust(dt: number): void {
        const g = this.dust;
        if (!this.pieces.length && !this.rings.length) { if (this.dustOn) { g.clear(); this.dustOn = false; } return; }
        this.dustOn = true; g.clear();
        for (const p of this.pieces) {
            p.t += dt; p.vy += 980 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt;
            if ((p.x < 3 && p.vx < 0) || (p.x > CW - 3 && p.vx > 0)) p.vx *= -0.55;
            if (p.x > 0 && p.x < CW) {
                const f = this.st.top(this.n, p.x);
                if (p.y > f - p.s / 2 && p.vy > 0 && p.y < f + 26) { p.y = f - p.s / 2; p.vy *= -0.34; p.vx *= 0.6; p.w *= 0.5; }
            }
            const al = Math.round(clamp((1.9 - p.t) * 2.5, 0, 1) * 15) * 17;
            if (al <= 0) continue;
            g.fillColor = col(p.c, al);
            if (p.o) g.circle(p.x, -p.y, p.s / 2);
            else {
                const c = Math.cos(p.r) * p.s / 2, s = Math.sin(p.r) * p.s / 2;
                g.moveTo(p.x - c + s, -p.y - s - c); g.lineTo(p.x + c + s, -p.y + s - c); g.lineTo(p.x + c - s, -p.y + s + c); g.lineTo(p.x - c - s, -p.y - s + c); g.close();
            }
            g.fill();
        }
        this.pieces = this.pieces.filter((p) => p.t < 1.9);
        for (const r of this.rings) {
            r.t += dt; const u = Math.min(1, r.t / 0.4);
            g.strokeColor = new Color(255, 255, 255, Math.round(255 * (1 - u))); g.lineWidth = 6 * (1 - u) + 1;
            g.circle(r.x, -r.y, 8 + u * (r.big ? 80 : 34)); g.stroke();
        }
        this.rings = this.rings.filter((r) => r.t < 0.4);
    }
    /** Word that pops up over the stairs; x, y in world units (x = 0: middle of the screen). */
    private pop(s: string, x: number, y: number, size: number, c: string, delay = 0, tilt = 0, rise = 16): void {
        const U = this.U, n = makeNode('pop', this.pops, 10, 10);
        const l = outlined(makeText(n, ` ${s} `, Math.round(size * U), c), Math.max(2, size * 0.13 * U));
        const fit = () => {
            if (!l.isValid) return;
            const w = l.node.getComponent(UITransform)!.width, max = this.W - 16 * U, k = Math.min(1, max / w), half = w * k / 2;
            l.node.setScale(k, k, 1);
            n.setPosition(clamp(x ? this.sx(x) : 0, half - this.W / 2 + 4 * U, this.W / 2 - half - 4 * U), n.position.y);
        };
        n.setPosition(x ? this.sx(x) : 0, clamp(this.sy(y), -this.H / 2, this.top - 112 * U));
        n.angle = tilt;
        l.node.on(Node.EventType.SIZE_CHANGED, fit); fit();
        const op = n.addComponent(UIOpacity); op.opacity = 0;
        n.setScale(0.4, 0.4, 1);
        tween(n).delay(delay).call(() => { op.opacity = 255; }).to(0.16, { scale: new Vec3(1.2, 1.2, 1) }).to(0.12, { scale: new Vec3(1, 1, 1) })
            .by(0.8, { position: new Vec3(0, rise * U, 0) }).start();
        tween(op).delay(delay + 0.9).to(0.25, { opacity: 0 }).call(() => { if (n.isValid) n.destroy(); }).start();
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    private skinOpen(k: SkinId): boolean { return FREE_SKINS.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_HEROES, []).indexOf(k) >= 0; }
    private genreOpen(k: Genre): boolean { return FREE_GENRES.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_GENRES, []).indexOf(k) >= 0; }

    private veil(name: string, a: number): { ov: Node; g: Graphics } {
        this.overlay?.destroy();
        this.showHud(false, false);
        const { W, H } = this, ov = makeNode(name, this.ctx.root, W, H), g = ov.addComponent(Graphics);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        g.fillColor = new Color(24, 13, 42, a); g.rect(-W / 2, -H / 2, W, H); g.fill();
        this.overlay = ov;
        return { ov, g };
    }

    /** Canvas "Màn bắt đầu": title, best, genre cards, characters, Play, How to play, over this round's stairs. */
    private showStart(): void {
        this.phase = 'start';
        show(this.actors, false);
        this.updateMusic();
        const { ov } = this.veil('start', 168), U = this.U;
        const avail = (this.top - this.bottom) / U, sc = Math.min(1, avail / 725);
        const s = U * sc, y = (t: number) => this.top - (t - 40) * s - Math.max(0, avail - 760) * 0.3 * U;
        const title = this.ctx.t('title'), two = title.indexOf('\n') > 0;
        const tl = makeText(ov, title, Math.round((two ? 40 : 58) * s), GOLD);
        if (two) tl.lineHeight = Math.round(42 * s);
        tl.node.setPosition(0, y(two ? 134 : 139));
        // best
        const bh = 48 * s, by = y(214);
        const bl = makeText(ov, this.ctx.t('best'), Math.round(14 * s), DARK, 0, 'bold'), bv = makeText(ov, String(this.bestScore()), Math.round(24 * s), DARK);
        const box = makeNode('best', ov, 10, 10); box.setSiblingIndex(0); const bg = box.addComponent(Graphics);
        const layBest = () => {
            if (!bl.isValid || !bv.isValid) return;
            const aw = bl.node.getComponent(UITransform)!.width, vw = bv.node.getComponent(UITransform)!.width, tot = aw + 12 * s + vw;
            bl.node.setPosition(-tot / 2 + aw / 2, by); bv.node.setPosition(tot / 2 - vw / 2, by);
            bg.clear(); this.slab(bg, 0, by, tot + 44 * s, bh, 12 * s, '#FFFFFF');
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layBest); bv.node.on(Node.EventType.SIZE_CHANGED, layBest); layBest();

        makeText(ov, this.ctx.t('genreTitle'), Math.round(15 * s), '#FFFFFF', 0, 'bold').node.setPosition(0, y(274));
        GENRES.forEach((k, i) => this.genreCard(ov, k, (i - 1) * 118 * s, y(350), s));
        makeText(ov, this.ctx.t('heroTitle'), Math.round(15 * s), '#FFFFFF', 0, 'bold').node.setPosition(0, y(490));
        SKINS.forEach((k, i) => this.heroCard(ov, k, (i - 2.5) * 60 * s, y(535), s));

        this.button(ov, this.ctx.t('play'), 290 * s, 64 * s, GOLD, () => this.onPlay(), 24 * s, 'play', 'display').setPosition(0, y(649));
        this.button(ov, this.ctx.t('howTo'), 200 * s, 48 * s, '#FFFFFF', () => this.showTutorial(), 16 * s, 'help', 'bold').setPosition(0, y(719));
    }
    private press(n: Node, act: () => void): void {
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.94, 0.94, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); act(); });
    }
    /** Dark cover + padlock: partial opacity does not work on Graphics. */
    private lock(n: Node, w: number, h: number, r: number, z: number): void {
        const k = drawn('lock', n), g = k.getComponent(Graphics)!;
        g.fillColor = new Color(44, 25, 66, 165); g.roundRect(-w / 2, -h / 2, w, h, r); g.fill();
        g.strokeColor = col('#FFFFFF'); g.lineWidth = z * 0.12; g.lineCap = Graphics.LineCap.BUTT;
        g.moveTo(-z * 0.17, 0); g.lineTo(-z * 0.17, z * 0.2);
        for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); g.lineTo(Math.cos(a) * z * 0.17, z * 0.2 + Math.sin(a) * z * 0.17); }
        g.lineTo(z * 0.17, 0); g.stroke();
        g.fillColor = col('#FFFFFF'); g.roundRect(-z * 0.33, -z * 0.42, z * 0.66, z * 0.5, z * 0.08); g.fill();
    }
    private adPill(n: Node, y: number, w: number, h: number, size: number, icon: boolean): void {
        const p = makeNode('ad', n, w, h); p.setPosition(0, y);
        this.slab(p.addComponent(Graphics), 0, 0, w, h, 6 * h / 22, GOLD);
        const l = makeText(p, this.ctx.t('watchAd'), Math.round(size), DARK, 0, 'bold');
        if (icon) addBtnIcon(l, 'ad', Math.round(size * 1.05), col(DARK));
    }
    private genreCard(parent: Node, k: Genre, x: number, y: number, s: number): void {
        const on = k === this.genre, open = this.genreOpen(k), w = 108 * s, h = 116 * s, n = makeNode('genre', parent, w, h + 60 * s), g = n.addComponent(Graphics);
        n.setPosition(x, y);
        this.slab(g, 0, 0, w, h, 12 * s, on ? GOLD : '#6B4F94'); this.slab(g, 0, 0, w - 8 * s, h - 8 * s, 8 * s, '#4A2A6B');
        const [skin, weapon] = GENRE_CARD[k];
        const man = drawn('man', n, (p) => { p.scale(0.98 * s, 0.98 * s); drawPosed(p, () => drawPlayer(p, skin), BODY, weapon); });
        man.setPosition(-17 * s, -32 * s);
        if (!open) this.lock(n, w - 8 * s, h - 8 * s, 8 * s, 30 * s);
        makeText(n, this.ctx.t(k), Math.round(15 * s), on ? GOLD : '#FFFFFF', 0, 'bold').node.setPosition(0, -73 * s);
        if (open) makeText(n, this.ctx.t(on ? 'picked' : 'open'), Math.round(13 * s), '#FFFFFF', 0, 'semi').node.setPosition(0, -99 * s);
        else this.adPill(n, -99 * s, 84 * s, 22 * s, 12 * s, true);
        this.press(n, () => { if (open) this.pickGenre(k); else this.unlock(KEY_GENRES, k, () => this.pickGenre(k)); });
    }
    private heroCard(parent: Node, k: SkinId, x: number, y: number, s: number): void {
        const on = k === this.skin, open = this.skinOpen(k), w = 54 * s, n = makeNode('hero', parent, 58 * s, 92 * s), g = n.addComponent(Graphics);
        n.setPosition(x, y);
        this.slab(g, 0, 0, w, w, 10 * s, on ? GOLD : '#6B4F94'); this.slab(g, 0, 0, w - 6 * s, w - 6 * s, 7 * s, '#4A2A6B');
        const man = drawn('man', n, (p) => { p.scale(0.6 * s, 0.6 * s); drawPlayer(p, k); });
        man.setPosition(0, -18.6 * s);
        if (!open) this.lock(n, w - 6 * s, w - 6 * s, 7 * s, 20 * s);
        if (open) makeText(n, this.ctx.t(k), Math.round(11 * s), on ? GOLD : '#FFFFFF', 0, 'bold').node.setPosition(0, -43 * s);
        else this.adPill(n, -43 * s, 53 * s, 22 * s, 11 * s, false);
        this.press(n, () => { if (open) this.pickSkin(k); else this.unlock(KEY_HEROES, k, () => this.pickSkin(k)); });
    }
    /** Used right away and kept for the next rounds (user 2026-12-25). */
    private pickSkin(k: SkinId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_HERO_SEL, k);
        if (k === this.skin) return;
        this.skin = k; this.newMe(); this.showStart();
    }
    /** The genre brings its own background, enemies, weapons, sounds and music. */
    private pickGenre(k: Genre): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_GENRE_SEL, k);
        if (k === this.genre) return;
        this.genre = k; this.newRound(); this.showStart(); this.loadMusic(k); this.setTune(); this.own('start', 0.8);
    }
    /** Rewarded ad through Core; watched to the end = open for good and picked. */
    private unlock(key: string, k: string, then: () => void): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(key, []);
            if (list.indexOf(k) < 0) { list.push(k); this.ctx.storage.set(key, list); }
            this.play('unlock');
            then();
        });
    }
    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUT, false)) { this.showTutorial(); return; }
        this.beginPlaying();
    }

    /** How to play; tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        const { ov, g } = this.veil('tutorial', 214), { U, W } = this;
        const cw = W - 40 * U, row = 72 * U, ch = 5 * row + 24 * U, cy = 0;
        makeText(ov, this.ctx.t('howTo'), Math.round(30 * U), '#FFFFFF').node.setPosition(0, cy + ch / 2 + 40 * U);
        this.slab(g, 0, cy, cw, ch, 14 * U, '#4A2A6B');
        for (let i = 0; i < 5; i++) {
            const ly = cy + ch / 2 - 12 * U - (i + 0.5) * row;
            this.slab(g, -cw / 2 + 28 * U, ly, 26 * U, 26 * U, 6 * U, i === 4 ? RED : GOLD);
            makeText(ov, String(i + 1), Math.round(13 * U), DARK).node.setPosition(-cw / 2 + 28 * U, ly);
            const l = makeText(ov, this.ctx.t('how' + (i + 1)), Math.round(15 * U), '#FFFFFF', cw - 72 * U, 'semi');
            l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(22 * U, ly);
        }
        makeText(ov, this.ctx.t('tapToStart'), Math.round(17 * U), GOLD).node.setPosition(0, cy - ch / 2 - 40 * U);
        ov.on(Node.EventType.TOUCH_END, () => {
            if (this.phase !== 'tutorial') return;
            this.ctx.storage.set(KEY_TUT, true);
            this.beginPlaying();
        });
    }

    /** Canvas "Màn kết quả" (Core's common order). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.phase = 'result';
        const { ov, g } = this.veil('result', 214), { U, W } = this;
        const lines: string[] = [];
        if (o.trial) lines.push(this.ctx.t('trialNote'));
        else if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
        else if (o.progressText) lines.push(o.progressText);
        const best = o.newBest && !o.trial;
        let yy = 196 * U;
        const text = (s: string, size: number, c: string, gap: number, kind: FontKind, width = 0) => { const l = makeText(ov, s, Math.round(size * U), c, width, kind); l.node.setPosition(0, yy); yy -= gap * U; return l; };
        text(this.ctx.t(o.trial ? 'trialOver' : 'out'), 28, '#FF6B74', 74, 'display');
        text(String(o.score), 84, GOLD, best ? 68 : 66, 'display');
        if (best) {
            this.slab(g, 0, yy, 176 * U, 32 * U, 8 * U, GOLD);
            text(this.ctx.t('newBest'), 15, DARK, 40, 'display');
        } else text(this.ctx.t('bestSmall', { n: o.best }), 17, '#FFFFFF', 27, 'bold');
        text(this.ctx.t('stats', { f: this.n + 1, h: this.heads }), 15, '#FFFFFF', 34, 'semi');
        for (const l of lines) text(l, 15, '#FFFFFF', o.trial ? 52 : 34, 'semi', W - 60 * U);
        yy -= 20 * U;
        const bw = 310 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, GOLD, () => this.ctx.requestTrialAgain(), 16 * U, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, GOLD, () => this.ctx.requestRestart(), 19 * U, 'retry', 'display');
        first.setPosition(0, yy - 12 * U);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 52 * U, '#FFFFFF', () => this.ctx.requestExit(), 17 * U, 'map', 'bold').setPosition(0, yy - 82 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 52 * U, '#FFFFFF', () => this.changePick(), 14.5 * U, 'swap', 'bold').setPosition(-(hw / 2 + 5 * U), yy - 82 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 52 * U, '#FFFFFF', () => this.ctx.requestExit(), 14.5 * U, 'map', 'bold').setPosition(hw / 2 + 5 * U, yy - 82 * U);
        }
        ov.setScale(0.94, 0.94, 1);
        tween(ov).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' }).start();
        g.fillColor = new Color(24, 13, 42, 214);       // the veil is slightly smaller while it opens: cover the edges too
        g.rect(-W, -this.H, W / 2, this.H * 2); g.rect(W / 2, -this.H, W / 2, this.H * 2); g.fill();
    }

    /** Flat rounded box (canvas style: no outline). */
    private slab(g: Graphics, cx: number, cy: number, w: number, h: number, r: number, fill: string): void {
        g.fillColor = col(fill); g.roundRect(cx - w / 2, cy - h / 2, w, h, r); g.fill();
    }
    private button(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, size: number, icon: BtnIcon, kind: FontKind): Node {
        const n = makeNode('btn', parent, w, h);
        this.slab(n.addComponent(Graphics), 0, 0, w, h, 12 * this.U, fill);
        addBtnIcon(makeText(n, s, Math.round(size), DARK, 0, kind), icon, Math.round(size * (kind === 'display' ? 0.95 : 1.2)), col(DARK));
        this.press(n, onTap);
        return n;
    }
}

registerGame(NS, (ctx) => new XaThu(ctx));
