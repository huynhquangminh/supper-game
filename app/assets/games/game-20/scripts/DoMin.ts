import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, AudioClip, AudioSource,
    EventTouch, tween, Tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
import { BoardBuilder, BoardSpec, HOLE, VIRUS, neighbours } from './BoardGen';
import {
    INK, CREAM, AMBER, GREEN, ORANGE, SCREEN, PLASTIC_LIP, col, box, dot, burst, drawBurn, poly, line, SkinId, Skin, SKINS,
    drawKey, drawFlag, drawCross, drawBug, BugId, BUG_IDS, HIT_COL, drawFood, FoodId, drawCrt, mixHex,
} from './Art';
const { ccclass } = _decorator;

/**
 * game-20 – Dò Mìn / Bomb Sweep (see GAME-DESIGN.md next to this folder).
 *
 * Number puzzle in an old internet café (user 2026-12-26): the board is a worn keyboard, some keys hide a virus. An opened
 * key shows how many viruses are around it; clear every safe key and move on to the next machine, whose keyboard is bigger and
 * has another shape. Boards never need a guess (BoardGen.ts). Approved additions: quick opening around a number + combo,
 * a clock that keeps running down, a new keyboard shape for every machine, the special key F5 and snacks
 * that give time.
 *
 * FONT = design canvas https://claude.ai/artifact/LuQGQrp95ecbgSN78A2RuS (CLAUDE.md rule 5): VT323 Regular (its only weight,
 * SIL OFL, full Vietnamese), own copy in fonts/. Sizes: title 74, score 31, buttons 26-34, body 20-22, key letters 0.36 of a key.
 * Colours (canvas): wall #17494D, desk #C98B4E, plastic #E4DCC8, screen #10231C, amber #FFB347, green #7BE495, orange #F0642D.
 *
 * Drawing: one Graphics for the case and the pits, one per row for the keys (only the rows that change are redrawn), one Label
 * per key (glyph atlas) for its letter / number. `st` = the rules, `vis` = what is on screen: a big area opens as a wave.
 *
 * On screen they are called "bom" / "bombs" (user 2026-12-26); "virus" lives on in the code only.
 *
 * Dev (browser Preview): ?dmGod=1 (a virus only gets a flag, the clock stands still), ?dmBoard=N (start at machine N),
 * ?dmShow=1 (viruses visible), ?dmTime=N (seconds at the start), ?dmGift=1 (start with 3 F5),
 * ?dmSkin=ivory|sticker|clear|rgb, ?dmBug=virus|eye|red.
 *
 * Graphics ignore a partial UIOpacity (only 0 / 255 works): drawings are scaled away, never faded.
 */
const NS = 'game-20';

// ---------------------------------------------------------------- button icons (own copy in this game)
type BtnIcon = 'play' | 'retry' | 'map' | 'ad' | 'help' | 'key' | 'flag' | 'swap';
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
    } else if (kind === 'flag') {
        g.moveTo(cx - h * 0.6, cy - h); g.lineTo(cx - h * 0.6, cy + h); g.stroke();
        g.moveTo(cx - h * 0.6, cy + h * 0.9); g.lineTo(cx + h * 0.85, cy + h * 0.45); g.lineTo(cx - h * 0.6, cy - h * 0.05); g.close(); g.fill();
    } else if (kind === 'key') {        // finger press: arrow down onto a key
        g.moveTo(cx, cy + h); g.lineTo(cx, cy - h * 0.25); g.stroke();
        g.moveTo(cx - h * 0.5, cy + h * 0.2); g.lineTo(cx, cy - h * 0.32); g.lineTo(cx + h * 0.5, cy + h * 0.2); g.stroke();
        g.moveTo(cx - h * 0.9, cy - h * 0.85); g.lineTo(cx + h * 0.9, cy - h * 0.85); g.stroke();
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
        n.setPosition(base.x - total / 2 + size / 2, base.y - label.fontSize * 0.09);      // level with the letters (VT323 sits low)
        label.node.setPosition(base.x - total / 2 + size + gap + tw / 2, base.y);
    };
    label.node.on(Node.EventType.SIZE_CHANGED, layout);
    layout();
}

// ---------------------------------------------------------------- tunables ([Đề xuất] unless marked; tune after play-testing)

const T = {
    time0: 75,                                      // seconds on the clock at machine 1
    timeAdd: [45, 50, 65, 75, 85, 90, 95],          // added when machine 1, 2, 3... is clean
    timeLess: 5, timeMin: 65,                       // later machines: 5 s less each time, never under 65
    timeMax: 300,
    big: 10, bigTime: 5,                            // this many keys opened at once = +5 s
    comboGap: 3, comboFrom: 4,                      // next opening within 3 s keeps the combo; from the 4th one on: +1 point each
    f5Max: 3, f5Share: 0.6,                         // F5 kept at most / share of the machines (from the 2nd on) that hide one
    hold: 0.3,                                      // finger held this long = flag
    wave: 0.026,                                    // delay per ring when an area opens
    low: 10,
    fuse: 0.24,                                     // the bomb that was hit swells this long, then blows up (user 2026-12-27)
    spreadFrom: 0.4, spread: 0.075,                 // the others follow ring by ring: first delay, delay per key of distance
    crash: 2.6, clear: 1.5, slide: 0.42,
};
/** Snacks that give time: seconds and how many of each on one machine (user 2026-12-26). */
const FOODS: Record<FoodId, { sec: number; max: number }> = {
    tea: { sec: 5, max: 2 }, sausage: { sec: 7, max: 2 }, soda: { sec: 10, max: 1 }, noodle: { sec: 15, max: 1 },
};
const FOOD_IDS: FoodId[] = ['tea', 'sausage', 'soda', 'noodle'];
/** Every machine: 1 or 2 snacks, never more than 20 s together (user). */
const FOOD_MAX = 2, FOOD_SEC_MAX = 20;
export function pickFoods(rnd: () => number = Math.random): FoodId[] {
    const out: FoodId[] = [], n = rnd() < 0.3 ? 1 : FOOD_MAX;
    let sec = 0;
    while (out.length < n) {
        const ok = FOOD_IDS.filter((f) => sec + FOODS[f].sec <= FOOD_SEC_MAX && out.filter((o) => o === f).length < FOODS[f].max);
        if (!ok.length) break;
        const f = ok[Math.floor(rnd() * ok.length)];
        out.push(f); sec += FOODS[f].sec;
    }
    return out;
}
type Gift = 'f5' | FoodId;
const clearPoints = (machine: number) => Math.min(50, 5 + 5 * machine);
const timeAfter = (machine: number) => machine <= T.timeAdd.length ? T.timeAdd[machine - 1] : Math.max(T.timeMin, T.timeAdd[T.timeAdd.length - 1] - T.timeLess * (machine - T.timeAdd.length));

const NUM_COL = ['', '#8FD3FF', '#FFD166', '#FF9DB5', '#C9B6FF', '#7BE495', '#F7F0DF', '#F7F0DF', '#F7F0DF'];
const WALL_DAY = '#17494D', WALL_NIGHT = '#131B3A', DESK_DAY = '#C98B4E', DESK_NIGHT = '#7A4E38';
const RED = '#FF6B4A', MUTED = '#A9BDB2';

// ---------------------------------------------------------------- strings

const STRINGS = {
    vi: {
        title: 'DÒ MÌN', play: 'Chơi', howTo: 'Cách chơi', best: 'Kỷ lục: {n}',
        skinsTitle: 'BÀN PHÍM · CHẠM ĐỂ CHỌN', watchAd: 'Xem QC',
        sIvory: 'Nhựa ngà', sSticker: 'Dán sticker', sClear: 'Trong suốt', sRgb: 'Đèn bảy màu',
        machine: 'Máy số {n}', points: 'Điểm {n}', viruses: '{n} bom', open: 'Gõ phím', flag: 'Cắm cờ',
        how1: 'Số chính là số bom ở 8 phím sát bên cạnh nó.',
        howTip: 'Quanh số 1 chỉ còn 1 phím chưa mở? Phím đó là bom. Cứ suy luận là ra, không cần đoán mò.',      // approved by the user 2026-12-26, word for word
        how2: 'Nghi phím nào có bom thì giữ tay để cắm cờ. Gõ trúng bom là thua.',
        how3: 'Đã cắm đủ cờ quanh một số? Chạm số đó để mở hết phím còn lại. Mở liên tục có thưởng combo.',
        how4: 'Tiền giờ chạy lùi, hết giờ là tắt máy. Sạch máy hoặc mở vùng rộng được cộng giờ.',
        how5: 'F5 soi an toàn vùng 3×3. Trà đá, xúc xích, nước ngọt, mì tôm cộng thêm giờ.',
        tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        mStart: 'Chủ quán: Máy {n} nha con!', mFirst: 'Chủ quán: Giữ tay để cắm cờ nha!', mChord: 'Chủ quán: Đủ cờ rồi, chạm vào số đi!', mLow: 'Chủ quán: Sắp hết giờ rồi con!',
        mBig: 'Mở vùng rộng: +{n} giây', mTea: 'Trà đá mát lạnh: +{n} giây', mSausage: 'Xúc xích nóng hổi: +{n} giây', mSoda: 'Nước ngọt xì tin: +{n} giây', mNoodle: 'Bát mì tôm: +{n} giây', mF5: 'Nhặt được F5: soi vùng 3×3',
        mNoF5: 'Chưa có F5! Mở phím để nhặt.', mScanned: 'Soi xong! Bom đã được cắm cờ.', mScanClear: 'Soi xong! Chỗ này không có bom.', mScan: 'Chạm vào chỗ muốn soi 3×3', mClear: 'MÁY SẠCH! +{p} điểm, +{s} giây', mNight: 'Chủ quán: Khuya rồi, chơi nốt nha!', mPause: 'Tạm dừng: che bàn phím lại',
        combo: 'COMBO ×{n}', sec: '+{n} giây',
        lostVirus: 'TRÚNG BOM RỒI!', lostTime: 'HẾT GIỜ, TẮT MÁY!', trialOver: 'HẾT VÁN CHƠI THỬ', rowClean: 'Số máy đã sạch', rowCombo: 'Combo dài nhất',
        newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục',
        changePick: 'Đổi bàn phím', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', rank: 'Hạng tạm thời (3 ngày)',
    },
    en: {
        title: 'BOMB SWEEP', play: 'Play', howTo: 'How to play', best: 'Best: {n}',
        skinsTitle: 'KEYBOARDS · TAP TO PICK', watchAd: 'Watch ad',
        sIvory: 'Old ivory', sSticker: 'Stickers', sClear: 'See-through', sRgb: 'Rainbow',
        machine: 'PC no. {n}', points: 'Score {n}', viruses: '{n} bombs', open: 'Open', flag: 'Flag',
        how1: 'A number tells how many bombs hide in the 8 keys around it.',
        howTip: 'Only 1 closed key left around a 1? That key is the bomb. Think it through, no guessing.',
        how2: 'Think a key hides a bomb? Hold it to plant a flag. Open a bomb and you lose.',
        how3: 'All flags around a number are set? Tap the number to open the other keys. Keep going for a combo.',
        how4: 'Your paid time runs down and the PC shuts off at zero. A clean PC or a wide area gives time back.',
        how5: 'F5 safely scans 3×3 keys. Tea, sausage, soda and noodles give time.',
        tapToStart: 'TAP TO START',
        mStart: 'Owner: PC {n} is yours!', mFirst: 'Owner: Hold a key to flag it!', mChord: 'Owner: Flags set? Tap the number!', mLow: 'Owner: Your time is almost up!',
        mBig: 'Wide area: +{n} seconds', mTea: 'Iced tea: +{n} seconds', mSausage: 'Hot sausage: +{n} seconds', mSoda: 'Cool soda: +{n} seconds', mNoodle: 'Instant noodles: +{n} seconds', mF5: 'Got F5: scans 3×3 keys',
        mNoF5: 'No F5 yet! Open keys to find one.', mScanned: 'Scanned! Bombs got their flag.', mScanClear: 'Scanned! No bomb here.', mScan: 'Tap the 3×3 spot to scan', mClear: 'PC CLEAN! +{p} points, +{s} s', mNight: 'Owner: It is late, last games!', mPause: 'Paused: keyboard covered',
        combo: 'COMBO ×{n}', sec: '+{n} s',
        lostVirus: 'YOU HIT A BOMB!', lostTime: 'TIME UP, PC OFF!', trialOver: 'TRIAL OVER', rowClean: 'PCs cleaned', rowCombo: 'Longest combo',
        newBest: 'New best!', bestLine: 'Best',
        changePick: 'New keyboard', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', rank: 'Temporary rank (3 days)',
    },
};
const KEY_TUT = 'tutSeen', KEY_SKINS = 'skins', KEY_SELECTED = 'selected';
const FOOD_MSG: Record<FoodId, string> = { tea: 'mTea', sausage: 'mSausage', soda: 'mSoda', noodle: 'mNoodle' };
const SKIN_IDS: SkinId[] = ['ivory', 'sticker', 'clear', 'rgb'];
const FREE_SKINS: SkinId[] = ['ivory', 'sticker'];
const SKIN_NAME: Record<SkinId, string> = { ivory: 'sIvory', sticker: 'sSticker', clear: 'sClear', rgb: 'sRgb' };

/** art-src/game-20/sfx.py */
const SOUNDS = ['key1', 'key2', 'key3', 'flag', 'unflag', 'virus', 'shield', 'scan', 'tea', 'gift', 'clear', 'next', 'combo', 'tick', 'off', 'button', 'lose', 'boom', 'boomlet'] as const;
type SoundName = typeof SOUNDS[number];
const MUSIC_VOL = 0.32;

// ---------------------------------------------------------------- font

let FONT: TTFFont | null = null;
const styled: Label[] = [];
function applyFont(l: Label): void {
    if (FONT) { l.useSystemFont = false; l.font = FONT; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Courier New'; l.isBold = true; }        // fallback until the font has loaded
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string, width = 0, align = 0): Label {
    const n = makeNode('text', parent, width, size * 1.2);
    const l = n.addComponent(Label);
    applyFont(l);
    if (!FONT) styled.push(l);
    l.fontSize = Math.round(size); l.lineHeight = Math.round(size * 1.05);
    l.color = col(c);
    l.horizontalAlign = align < 0 ? HorizontalTextAlignment.LEFT : align > 0 ? HorizontalTextAlignment.RIGHT : HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (width) {
        l.enableWrapText = true;
        l.overflow = Label.Overflow.RESIZE_HEIGHT;
        n.getComponent(UITransform)!.setContentSize(width, size * 1.2);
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

// ---------------------------------------------------------------- game

/** Drives DoMin.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game20DoMinTicker')
export class Game20DoMinTicker extends Component {
    owner: DoMin | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 15)); }
}

const SHUT = 0, OPEN = 1, FLAG = 2, BUG = 3, BOOM = 4;  // only in `vis` / `wave`: BUG = bomb shown after losing, BOOM = it blows up (and stays, on a burnt pit)
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';
type Mode = 'open' | 'flag' | 'scan';

export class DoMin implements GameModule {
    private readonly U: number; private readonly W: number; private readonly H: number;
    private readonly ticker: Game20DoMinTicker;
    private readonly audio: AudioSource;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private sfxOn: boolean;
    private readonly music: AudioSource; private musicOn: boolean; private musicPlaying = false;
    private readonly cfg = {
        god: devNum('dmGod', 0, 0, 1) > 0, board: devNum('dmBoard', 1, 1, 99), show: devNum('dmShow', 0, 0, 1) > 0,
        time: devNum('dmTime', 0, 0, 999), gift: devNum('dmGift', 0, 0, 1) > 0, skin: devStr('dmSkin') as SkinId, bug: devStr('dmBug') as BugId,
    };
    private top = 0; private bottom = 0;

    // nodes
    private bg!: Graphics; private boardLayer!: Node; private board: Node | null = null; private fx!: Node;
    private rowG: Graphics[] = []; private caps: Label[] = [];
    private hud!: Node; private hudOp!: UIOpacity; private crtG!: Graphics;
    private lMachine!: Label; private lClock!: Label; private lPoints!: Label; private lLeft!: Label; private lMsg!: Label;
    private aim!: Graphics;
    private btn: Record<Mode, { node: Node; g: Graphics; l: Label; w: number }> = {} as Record<Mode, { node: Node; g: Graphics; l: Label; w: number }>;
    private overlay: Node | null = null;

    // boards
    private stock = new Map<number, BoardSpec>(); private builder: BoardBuilder | null = null; private lastShape = '';
    private spec!: BoardSpec; private nb: number[][] = [];
    private st = new Uint8Array(0); private vis = new Uint8Array(0);
    private cell = 40; private gap = 2;                 // key size and spacing in pixels
    private gifts = new Map<number, Gift>();
    private wave: { i: number; at: number; to: number }[] = [];
    private dirty = new Set<number>();

    // round
    private phase: Phase = 'loading'; private paused = false;
    private skinId: SkinId = 'ivory';
    private bugId: BugId = 'virus';                     // drawn at random for every round, never the same twice in a row
    private machine = 1; private points = 0; private left = 0; private cleaned = 0; private taps = 0;
    private mode: Mode = 'open'; private f5 = 0;
    private combo = 0; private bestCombo = 0; private lastOpen = -99;
    private playT = 0; private clock = 0; private shownSec = -1;
    private busy = 0;                                   // > 0: machine cleaned / sliding in, no input, the clock stands still
    private pending = false;                            // next machine waits for `busy` to end
    private crashT = 0; private byTime = false; private shakeT = 0;
    private msgT = 0; private flagsUsed = false; private chordUsed = false; private saidLow = false; private saidNight = false;
    private clickAt = 0;
    private lastOutcome: RoundOutcome | null = null;

    // input
    private touchId: number | null = null; private press = -1; private pressT = 0; private held = false; private lit: number[] = [];

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height; this.U = this.W / 390;
        this.sfxOn = ctx.audio.sfx; this.audio = ctx.root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music; this.music = makeNode('music', ctx.root).addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game20DoMinTicker);
        this.ticker.owner = this;
        this.buildScene();
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic();
        Promise.all([this.loadFont(), this.loadSounds()]).then(() => {
            if (this.phase !== 'loading' || !this.ticker.owner) return;
            this.skinId = SKINS[this.cfg.skin] ? this.cfg.skin : this.savedSkin();
            this.bugId = BUG_IDS[Math.floor(Math.random() * BUG_IDS.length)];
            this.phase = 'start'; this.updateMusic(); this.showStart();
        });
    }
    /** The keyboard is covered while paused: no thinking for free. */
    pause(): void { this.paused = true; this.letGo(); this.cover(true); this.updateMusic(); }
    resume(): void { this.paused = false; this.letGo(); this.cover(false); this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.fx.children.slice().forEach((n) => this.kill(n)); this.letGo(); this.cover(false); this.phase = 'start'; this.updateMusic(); this.showStart(); return; }
        this.beginPlaying();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.refreshHud(); this.drawButtons();
    }
    destroy(): void { this.ticker.owner = null; this.music.stop(); }

    // ---------------------------------------------------------------- loading, sound

    /** Bigger file: loads on its own and starts as soon as it arrives. */
    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    private updateMusic(): void {
        const want = this.musicOn && !this.paused && !!this.music.clip && (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'playing');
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
    /** Key click, at most one every 45 ms (a big area opens dozens of keys). */
    private click(vol = 0.8): void {
        if (this.clock - this.clickAt < 0.045) return;
        this.clickAt = this.clock;
        this.play(SOUNDS[Math.floor(Math.random() * 3)], vol);
    }
    private loadFont(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return new Promise<void>((res) => {
            b.load('fonts/VT323-Regular', TTFFont, (err: Error | null, f: TTFFont) => {
                if (!err && f) FONT = f;
                styled.splice(0).forEach((l) => { if (l.isValid) applyFont(l); });
                res();
            });
        });
    }

    // ---------------------------------------------------------------- scene, HUD

    private buildScene(): void {
        const { W, H } = this, root = this.ctx.root, ins = this.ctx.safeInsets;
        this.top = H / 2 - ins.top; this.bottom = -H / 2 + ins.bottom;
        this.bg = makeNode('bg', root, W, H).addComponent(Graphics);
        this.boardLayer = makeNode('boardLayer', root, W, H);
        this.aim = makeNode('aim', root, W, H).addComponent(Graphics);
        this.fx = makeNode('fx', root, W, H);
        this.buildTouch();
        this.buildHud();
        this.drawRoom(1);
    }
    /** Wall and desk; it gets dark outside from machine to machine. */
    private drawRoom(machine: number): void {
        const { W, H, U } = this, g = this.bg, k = clamp((machine - 1) / 6, 0, 1), edge = this.top - 116 * U;
        const desk = mixHex(DESK_DAY, DESK_NIGHT, k), dark = mixHex('#8A5527', '#3F2520', k), grain = mixHex('#BD7F43', '#6E4532', k);
        g.clear();
        box(g, mixHex(WALL_DAY, WALL_NIGHT, k), 0, 0, W, H, 0);
        box(g, desk, 0, (edge - H / 2) / 2, W, edge + H / 2, 0);
        for (let i = 0; i < 9; i++) {
            const y = edge - (40 + i * 84) * U, x = ((i * 137) % 300 - 150) * U;
            line(g, grain, 2 * U, [x - 120 * U, y, x - 20 * U, y + 3 * U, x + 130 * U, y - 2 * U]);
        }
        box(g, dark, 0, edge, W, 8 * U, 0);
    }
    /** Canvas "B": the monitor shows machine, clock, score, viruses left and what the owner says. */
    private buildHud(): void {
        const { W, H, U } = this;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity); this.hudOp.opacity = 0;
        this.crtG = makeNode('crt', this.hud, W, H).addComponent(Graphics);
        const x0 = -W / 2 + 76 * U, x1 = W / 2 - 14 * U, yc = this.top - 64 * U, a = x0 + 26 * U, b = x1 - 26 * U;
        drawCrt(this.crtG, (x0 + x1) / 2, yc, x1 - x0, 118 * U, U);
        const put = (l: Label, x: number, y: number) => { l.node.setPosition(x, y); return l; };
        this.lMachine = put(makeText(this.hud, '', 23 * U, AMBER, 0, -1), a, yc + 33 * U);
        this.lClock = put(makeText(this.hud, '', 27 * U, AMBER, 0, 1), b, yc + 33 * U);
        this.lPoints = put(makeText(this.hud, '', 31 * U, AMBER, 0, -1), a, yc + 7 * U);
        this.lLeft = put(makeText(this.hud, '', 31 * U, GREEN, 0, 1), b, yc + 7 * U);
        this.lMsg = put(makeText(this.hud, '', 17.5 * U, CREAM, 0, -1), a, yc - 20 * U);

        const y = this.bottom + 42 * U, gap = 8 * U, full = W - 28 * U - gap * 2, ws: Record<Mode, number> = { open: full * 0.39, flag: full * 0.37, scan: full * 0.24 };
        let x = -W / 2 + 14 * U;
        for (const m of ['open', 'flag', 'scan'] as Mode[]) {
            const w = ws[m], n = makeNode('btn-' + m, this.hud, w, 66 * U);
            n.setPosition(x + w / 2, y); x += w + gap;
            const g = n.addComponent(Graphics);
            const l = makeText(n, '', 26 * U, INK);
            l.node.setPosition(0, 4 * U);
            if (m !== 'scan') addBtnIcon(l, m === 'open' ? 'key' : 'flag', Math.round(20 * U), col(INK));
            this.btn[m] = { node: n, g, l, w };
            n.on(Node.EventType.TOUCH_START, () => { if (this.phase === 'playing' && !this.paused) n.setScale(0.96, 0.96, 1); });
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.pickMode(m); });
        }
        this.refreshHud(); this.drawButtons();
    }
    private pickMode(m: Mode): void {
        if (this.phase !== 'playing' || this.paused || this.busy > 0) return;
        if (m === 'scan' && this.f5 <= 0) { this.play('unflag', 0.7); this.say('mNoF5'); return; }      // an empty button must not look broken
        if (m === 'scan' && this.mode === 'scan') m = 'open';
        if (m === this.mode) return;
        this.play('button');
        this.mode = m;
        if (m === 'scan') this.say('mScan', {}, 4);
        this.drawButtons();
    }
    private drawButtons(): void {
        if (!this.btn.scan) return;
        const U = this.U, h = 56 * U;
        for (const m of ['open', 'flag', 'scan'] as Mode[]) {
            const { g, l, w } = this.btn[m], on = this.mode === m, none = m === 'scan' && this.f5 <= 0;
            g.clear();
            box(g, '#5E3819', 0, -4 * U, w, h, 10 * U);
            box(g, on ? ORANGE : none ? '#A98C6A' : CREAM, 0, 2 * U, w, h - 4 * U, 10 * U);
            l.color = col(none ? '#4A3520' : INK);
            l.string = m === 'scan' ? (none ? 'F5' : `F5 ×${this.f5}`) : this.ctx.t(m);
        }
    }
    private refreshHud(): void {
        if (!this.lMachine) return;
        this.lMachine.string = this.ctx.t('machine', { n: this.machine });
        this.lPoints.string = this.ctx.t('points', { n: this.points });
        this.lLeft.string = this.ctx.t('viruses', { n: this.spec ? Math.max(0, this.spec.viruses - this.flags()) : 0 });
        this.showClock();
    }
    private showClock(): void {
        const s = Math.max(0, Math.ceil(this.left));
        this.shownSec = s;
        this.lClock.string = `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
        this.lClock.color = col(s <= T.low ? RED : AMBER);
    }
    private flags(): number { let n = 0; for (let i = 0; i < this.st.length; i++) if (this.st[i] === FLAG) n++; return n; }
    /** One line on the monitor, cleared after `sec`. */
    private say(key: string, p: Record<string, string | number> = {}, sec = 3): void {
        this.lMsg.string = this.ctx.t(key, p); this.msgT = sec;
    }

    // ---------------------------------------------------------------- boards

    /** Boards are made a little every frame: machine 1 of the next round, then the machine after this one. */
    private wanted(): number {
        if (!this.stock.has(this.cfg.board)) return this.cfg.board;
        return this.phase === 'playing' && !this.stock.has(this.machine + 1) ? this.machine + 1 : 0;
    }
    private feed(ms: number): void {
        const t0 = Date.now();
        do {
            if (!this.builder) {
                const m = this.wanted();
                if (!m) return;
                this.builder = new BoardBuilder(m, Math.random, this.lastShape);
            }
            this.builder.step();
            if (this.builder.spec) { this.stock.set(this.builder.machine, this.builder.spec); this.lastShape = this.builder.shape; this.builder = null; }
        } while (Date.now() - t0 < ms);
    }
    private take(m: number): BoardSpec {
        if (!this.stock.has(m)) {
            const b = this.builder && this.builder.machine === m ? this.builder : new BoardBuilder(m, Math.random, this.lastShape);
            while (!b.spec) b.step();
            if (b === this.builder) this.builder = null;
            this.stock.set(m, b.spec);
            this.lastShape = b.shape;
        }
        const s = this.stock.get(m)!;
        this.stock.delete(m);
        return s;
    }
    private skin(): Skin { return SKINS[this.skinId]; }
    private cx(i: number): number { return (i % this.spec.w - (this.spec.w - 1) / 2) * (this.cell + this.gap); }
    private cy(i: number): number { return ((this.spec.h - 1) / 2 - Math.floor(i / this.spec.w)) * (this.cell + this.gap); }

    /** Put machine `m` on the desk (old one slides out to the left, new one in from the right). */
    private openMachine(m: number, slide: boolean): void {
        const { U, W } = this, old = this.board;
        if (old) {
            if (slide) tween(old).to(T.slide, { position: new Vec3(-W * 1.1, old.position.y, 0) }, { easing: 'quadIn' }).call(() => old.destroy()).start();
            else { Tween.stopAllByTarget(old); old.destroy(); }
        }
        this.machine = m;
        const s = this.spec = this.take(m), k = this.skin();
        this.nb = neighbours(s.w, s.h, (i) => s.v[i] !== HOLE);
        this.st = new Uint8Array(s.v.length); this.vis = new Uint8Array(s.v.length);
        this.hideGifts(m);
        this.wave = []; this.dirty.clear(); this.lit = [];
        const top = this.top - 138 * U, bot = this.bottom + 90 * U, pad = 9 * U;
        this.gap = 2 * U;
        this.cell = Math.floor(Math.min((W - 14 * U - pad * 2 - this.gap * (s.w - 1)) / s.w, (top - bot - pad * 2 - this.gap * (s.h - 1)) / s.h, 54 * U));
        const board = this.board = makeNode('board', this.boardLayer, W, this.H), c = this.cell, mid = (top + bot) / 2;
        board.setPosition(slide ? W * 1.1 : 0, mid);
        const base = makeNode('case', board, W, this.H).addComponent(Graphics), cells: number[] = [];
        for (let i = 0; i < s.v.length; i++) if (s.v[i] !== HOLE) cells.push(i);
        // the case follows the shape of the keys: shadow, thick front edge, body
        const big = c + this.gap + pad * 2;
        const dusk = clamp((m - 1) / 6, 0, 1), shade = mixHex('#AD7539', '#5E3A2C', dusk);
        for (const i of cells) box(base, shade, this.cx(i) + 3 * U, this.cy(i) - 15 * U, big, big, 12 * U);
        for (const i of cells) box(base, k.lip, this.cx(i), this.cy(i) - 8 * U, big, big, 12 * U);
        for (const i of cells) box(base, k.body, this.cx(i), this.cy(i), big, big, 12 * U);
        for (const i of cells) box(base, k.pit, this.cx(i), this.cy(i), c, c, c * 0.13);
        this.rowG = []; this.caps = [];
        for (let y = 0; y < s.h; y++) this.rowG.push(makeNode('row', board, W, c).addComponent(Graphics));
        const text = makeNode('caps', board, W, this.H);
        for (let i = 0; i < s.v.length; i++) {
            const l = makeText(text, '', c * 0.36, k.legend);
            l.cacheMode = Label.CacheMode.CHAR;
            this.caps.push(l);
            this.setCap(i);
        }
        for (let y = 0; y < s.h; y++) this.drawRow(y);
        this.drawRoom(m);
        if (slide) tween(board).to(T.slide, { position: new Vec3(0, mid, 0) }, { easing: 'quadOut' }).start();
        this.busy = slide ? T.slide + 0.05 : 0.25;
        this.combo = 0; this.lastOpen = -99;
        this.refreshHud();
    }
    /** Under the numbered keys: this machine's snacks and, from the second machine on, sometimes F5. (ESC was removed, user 2026-12-27.) */
    private hideGifts(m: number): void {
        this.gifts.clear();
        const kinds: Gift[] = pickFoods();
        if (m > 1 && Math.random() < T.f5Share) kinds.push('f5');
        kinds.forEach((k, i) => { if (i < this.spec.spots.length) this.gifts.set(this.spec.spots[i], k); });
    }
    /** Letter on a closed key, number on an opened one. */
    private setCap(i: number): void {
        const l = this.caps[i], s = this.spec, v = s.v[i], c = this.cell, k = this.skin(), x = i % s.w, y = Math.floor(i / s.w);
        if (v === HOLE) return;
        if (this.vis[i] === OPEN && v > 0 && v < VIRUS) {
            l.fontSize = Math.round(c * 0.92); l.lineHeight = l.fontSize; l.color = col(NUM_COL[v]); l.string = String(v);
            l.node.setPosition(this.cx(i) + c * 0.02, this.cy(i) + c * 0.075);
        } else if (this.vis[i] === SHUT) {
            const gl = k.glow;
            l.fontSize = Math.round(c * 0.36); l.lineHeight = l.fontSize; l.color = col(gl ? gl[(x + y) % gl.length] : k.legend);
            l.string = this.cfg.show && v === VIRUS ? '*' : 'QWERTYUIOPASDFGHJKLZXCVBNM'[(i * 7 + y) % 26];
            l.node.setPosition(this.cx(i) - c * 0.27, this.cy(i) + c * 0.29);
        } else l.string = '';
    }
    private drawRow(y: number): void {
        const s = this.spec, g = this.rowG[y], c = this.cell, k = this.skin();
        g.clear();
        for (let x = 0; x < s.w; x++) {
            const i = y * s.w + x, w = this.vis[i];
            if (s.v[i] === HOLE || w === OPEN) continue;
            const px = this.cx(i), py = this.cy(i);
            if (w === BUG) { box(g, i === this.hitAt ? HIT_COL[this.bugId] : k.pit, px, py, c, c, c * 0.13); if (this.burnt.has(i)) drawBurn(g, px, py, c); drawBug(g, px, py, c, this.bugId); continue; }
            const down = this.lit.indexOf(i) >= 0;
            drawKey(g, k, px, py, c, x, y, w === FLAG, down);
            if (w !== FLAG) continue;
            if (this.phase === 'crash' && s.v[i] !== VIRUS) { drawFlag(g, px, py + 0.03 * c, c, '#C96A45'); drawCross(g, px, py + 0.05 * c, c, INK); }      // wrong flag
            else drawFlag(g, px, py + (down ? -0.02 : 0.03) * c, c);
        }
    }
    private hitAt = -1;
    private burnt = new Set<number>();                  // pits where a bomb has gone off
    private boomAt = 0;
    private touchRow(i: number): void { this.dirty.add(Math.floor(i / this.spec.w)); }
    private flush(): void { if (this.dirty.size) { this.dirty.forEach((y) => this.drawRow(y)); this.dirty.clear(); } }
    private cover(on: boolean): void {
        if (!this.board || this.phase !== 'playing') return;
        const op = this.boardLayer.getComponent(UIOpacity) || this.boardLayer.addComponent(UIOpacity);
        op.opacity = on ? 0 : 255;
        if (on) this.say('mPause', {}, 0.6);
    }

    // ---------------------------------------------------------------- input

    private buildTouch(): void {
        const touch = makeNode('touch', this.ctx.root, this.W, this.H), ut = touch.getComponent(UITransform)!;
        const at = (e: EventTouch): number => {
            const q = e.getUILocation(), p = ut.convertToNodeSpaceAR(new Vec3(q.x, q.y, 0));
            return this.cellAt(p.x, p.y);
        };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.phase !== 'playing' || this.paused || this.busy > 0 || this.touchId !== null) return;
            const i = at(e);
            if (i < 0) return;
            this.touchId = e.getID(); this.press = i; this.pressT = 0; this.held = false;
            this.light(i);
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (e.getID() !== this.touchId || this.press < 0 || this.held) return;
            const i = at(e);
            if (i === this.press) return;
            if (this.mode === 'scan' && i >= 0) { this.press = i; this.light(i); } else { this.press = -1; this.light(-1); }       // slid off: nothing happens
        });
        const up = (e: EventTouch, tap: boolean) => {
            if (e.getID() !== this.touchId) return;
            const i = this.press, held = this.held;
            this.letGo();
            if (tap && i >= 0 && !held && this.phase === 'playing' && !this.paused && this.busy <= 0) this.tapKey(i);
        };
        touch.on(Node.EventType.TOUCH_END, (e: EventTouch) => up(e, true));
        touch.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => up(e, false));
    }
    private letGo(): void { this.touchId = null; this.press = -1; this.held = false; this.light(-1); }
    private cellAt(x: number, y: number): number {
        if (!this.board || !this.spec) return -1;
        const s = this.spec, p = this.cell + this.gap;
        const a = Math.floor(x / p + s.w / 2), b = Math.floor(s.h / 2 - (y - this.board.position.y) / p);
        if (a < 0 || b < 0 || a >= s.w || b >= s.h || s.v[b * s.w + a] === HOLE) return -1;
        return b * s.w + a;
    }
    /** Keys that go down under the finger: the key itself, or the closed ones around a number; F5 frames its 3×3. */
    private light(i: number): void {
        for (const j of this.lit) this.touchRow(j);
        this.lit = [];
        this.aim.clear();
        if (i >= 0) {
            if (this.mode === 'scan') {
                const w = (this.cell + this.gap) * 3, U = this.U, by = this.board!.position.y;
                this.aim.lineWidth = 4 * U; this.aim.strokeColor = col(GREEN);
                this.aim.roundRect(this.cx(i) - w / 2, by + this.cy(i) - w / 2, w, w, 8 * U); this.aim.stroke();
                this.lit = this.nb[i].concat(i).filter((j) => this.st[j] === SHUT);
            } else this.lit = this.st[i] === OPEN ? this.nb[i].filter((j) => this.st[j] === SHUT) : [i];
            for (const j of this.lit) this.touchRow(j);
        }
        if (this.spec) this.flush();
    }

    // ---------------------------------------------------------------- rules

    private tapKey(i: number): void {
        this.taps++;
        if (this.mode === 'scan') { this.scan(i); return; }
        const s = this.st[i];
        if (s === OPEN) this.chord(i);
        else if (this.mode === 'flag') this.toggleFlag(i);
        else if (s === SHUT) this.reveal([i], 1);
        this.flush();
    }
    private toggleFlag(i: number): void {
        if (this.st[i] === OPEN) return;
        const on = this.st[i] === SHUT;
        this.st[i] = this.vis[i] = on ? FLAG : SHUT;
        this.play(on ? 'flag' : 'unflag');
        if (on) this.flagsUsed = true;
        this.setCap(i); this.touchRow(i); this.flush(); this.refreshHud();
    }
    /** Tap on a number with all its flags set: every other key around it opens at once. */
    private chord(i: number): void {
        const v = this.spec.v[i], shut = this.nb[i].filter((j) => this.st[j] === SHUT);
        if (v <= 0 || !shut.length) return;
        if (this.nb[i].filter((j) => this.st[j] === FLAG).length !== v) { this.play('unflag', 0.5); return; }
        this.chordUsed = true;
        this.reveal(shut, shut.length >= 3 ? 2 : 1);
    }
    /** Open keys the player chose. A bomb among them: the round is over. */
    private reveal(list: number[], steps: number): void {
        const bad = list.filter((j) => this.spec.v[j] === VIRUS);
        for (const j of bad) {
            if (this.cfg.god) {
                this.st[j] = this.vis[j] = FLAG; this.setCap(j); this.touchRow(j);
                this.play('shield'); this.shakeT = 0.25; this.combo = 0;
            } else { this.lose(j); return; }
        }
        const n = this.spread(list.filter((j) => this.st[j] === SHUT));
        if (n && !bad.length) this.addCombo(list[0], steps);
        if (n >= T.big) { this.addTime(T.bigTime); this.say('mBig', { n: T.bigTime }); this.float(list[0], this.ctx.t('sec', { n: T.bigTime }), GREEN, 1); }
        this.flush(); this.refreshHud();
        this.checkClean();
    }
    /** Opens safe keys and everything around the empty ones; on screen as a wave from `from`. Returns how many. */
    private spread(from: number[], quiet = false): number {
        let ring = from.filter((j) => this.st[j] === SHUT), n = 0, d = 0;
        for (const j of ring) this.st[j] = OPEN;
        while (ring.length) {
            const next: number[] = [];
            for (const j of ring) {
                n++;
                this.wave.push({ i: j, at: this.clock + d * T.wave, to: OPEN });
                if (this.spec.v[j] === 0) for (const q of this.nb[j]) if (this.st[q] === SHUT) { this.st[q] = OPEN; next.push(q); }
            }
            ring = next; d++;
        }
        if (!quiet) this.stepWave();
        return n;
    }
    private addCombo(at: number, steps: number): void {
        const gap = this.playT - this.lastOpen;
        this.lastOpen = this.playT;
        this.combo = gap <= T.comboGap ? this.combo + steps : 1;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        if (this.combo < T.comboFrom) return;
        this.points++;
        this.play('combo', clamp(0.4 + this.combo * 0.04, 0, 0.9));
        if (this.comboText && this.comboText.isValid) this.kill(this.comboText);      // one at a time: they must not hide the numbers
        this.comboText = this.float(at, this.ctx.t('combo', { n: this.combo }), AMBER, 0, 26);
    }
    private addTime(s: number): void {
        this.left = Math.min(T.timeMax, this.left + s);
        if (this.left > T.low) this.saidLow = false;
        const n = this.lClock.node;
        Tween.stopAllByTarget(n); n.setScale(1.35, 1.35, 1);
        tween(n).to(0.3, { scale: new Vec3(1, 1, 1) }).start();
    }
    /** F5: the 3×3 around the key, safe keys open and viruses get their flag. Costs one F5. */
    private scan(i: number): void {
        const area = this.nb[i].concat(i).filter((j) => this.st[j] !== OPEN);
        this.mode = 'open';
        if (!area.some((j) => this.st[j] === SHUT)) { this.drawButtons(); return; }
        this.f5--; this.play('scan');
        this.say(area.some((j) => this.spec.v[j] === VIRUS) ? 'mScanned' : 'mScanClear');
        for (const j of area) {
            this.st[j] = this.vis[j] = this.spec.v[j] === VIRUS ? FLAG : SHUT;
            this.setCap(j); this.touchRow(j);
        }
        this.spread(area.filter((j) => this.spec.v[j] !== VIRUS));
        this.lastOpen = this.playT;
        this.drawButtons(); this.flush(); this.refreshHud(); this.checkClean();
    }
    private collect(i: number, kind: Gift): void {
        this.gifts.delete(i);
        const food = kind !== 'f5' ? kind : null, sec = food ? FOODS[food].sec : 0;
        if (food) { this.addTime(sec); this.say(FOOD_MSG[food], { n: sec }); this.play(food === 'tea' || food === 'soda' ? 'tea' : 'gift'); }
        else { this.f5 = Math.min(T.f5Max, this.f5 + 1); this.say('mF5'); this.play('gift'); }
        this.drawButtons(); this.showClock();
        // the special key jumps out of the board
        const U = this.U, n = makeNode('gift', this.fx, 60 * U, 60 * U);
        n.setPosition(clamp(this.cx(i), -this.W / 2 + 62 * U, this.W / 2 - 62 * U), this.board!.position.y + this.cy(i));
        const g = n.addComponent(Graphics);
        if (food) {
            drawFood(g, food, 0, 0, 66 * U);
            const l = makeText(n, ` ${this.ctx.t('sec', { n: sec })} `, 26 * U, GREEN);
            l.enableOutline = true; l.outlineColor = col(SCREEN); l.outlineWidth = 4 * U;
            l.node.setPosition(0, -44 * U);
        } else { drawKey(g, SKINS.ivory, 0, 0, 52 * U, 1, 1, true); makeText(n, 'F5', 24 * U, INK).node.setPosition(0, 2 * U); }
        n.setScale(0.3, 0.3, 1);
        tween(n).to(0.22, { scale: new Vec3(1.25, 1.25, 1), position: new Vec3(n.position.x, n.position.y + 30 * U, 0) }, { easing: 'backOut' }).delay(0.65)
            .to(0.25, { scale: new Vec3(0, 0, 1) }).call(() => n.destroy()).start();
    }
    private checkClean(): void {
        const s = this.spec;
        for (let i = 0; i < s.v.length; i++) if (s.v[i] !== HOLE && s.v[i] !== VIRUS && this.st[i] !== OPEN) return;
        const p = clearPoints(this.machine), t = timeAfter(this.machine);
        this.points += p; this.cleaned++;
        this.busy = T.clear; this.pending = true;
        for (let i = 0; i < s.v.length; i++) if (s.v[i] === VIRUS && this.st[i] !== FLAG) { this.st[i] = FLAG; this.wave.push({ i, at: this.clock + 0.25 + Math.random() * 0.4, to: FLAG }); }
        this.addTime(t);
        this.play('clear'); this.say('mClear', { p, s: t }, 4);
        this.float(-1, `+${p}`, AMBER, 0, 60);
        this.refreshHud();
    }
    private lose(at: number): void {
        this.phase = 'crash'; this.hitAt = at; this.crashT = T.crash;
        this.updateMusic();
        this.play('virus', 0.5);
        const s = this.spec, d = (i: number) => at < 0 ? Math.random() * 6 : Math.hypot(this.cx(i) - this.cx(at), this.cy(i) - this.cy(at)) / this.cell;
        for (let i = 0; i < s.v.length; i++) if (s.v[i] === VIRUS && this.st[i] !== FLAG) {
            if (i === at) this.wave.push({ i, at: this.clock, to: BUG }, { i, at: this.clock + T.fuse, to: BOOM });
            else this.wave.push({ i, at: this.clock + T.fuse + Math.min(1.35, T.spreadFrom + d(i) * T.spread + Math.random() * 0.08), to: BOOM });
        }
        this.swell(at);
        for (let y = 0; y < s.h; y++) this.dirty.add(y);          // wrong flags get their cross
        this.say(this.byTime ? 'lostTime' : 'lostVirus', {}, 9);
        this.lMsg.color = col(RED);
        this.stepWave(); this.flush();
    }
    private timeUp(): void {
        this.byTime = true;
        this.phase = 'crash'; this.hitAt = -1; this.crashT = 1.7;
        this.updateMusic(); this.letGo();
        this.play('off');
        this.say('lostTime', {}, 9); this.lMsg.color = col(RED);
        // the picture on the monitor collapses into a line
        const { U, W } = this, yc = this.top - 59 * U, n = makeNode('off', this.fx, W, 100 * U), g = n.addComponent(Graphics);
        n.setPosition(31 * U, yc);
        box(g, '#DDFBE6', 0, 0, W - 116 * U, 86 * U, 8 * U);
        tween(n).to(0.12, { scale: new Vec3(1, 0.05, 1) }).to(0.18, { scale: new Vec3(0, 0.03, 1) }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- effects

    /** Text that jumps up from a key (-1 = middle of the board). */
    private float(i: number, s: string, c: string, below = 0, size = 30): Node {
        const U = this.U, y = this.board!.position.y, n = makeNode('float', this.fx, 200 * U, 50 * U);
        const x = i < 0 ? 0 : clamp(this.cx(i), -110 * U, 110 * U);
        n.setPosition(x, (i < 0 ? y : y + this.cy(i)) + (below ? -4 : 30) * U);
        const l = makeText(n, ` ${s} `, size * U, c);
        l.enableOutline = true; l.outlineColor = col(SCREEN); l.outlineWidth = 4 * U;
        const op = n.addComponent(UIOpacity);
        n.setScale(0.5, 0.5, 1);
        tween(n).to(0.13, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).by(0.8, { position: new Vec3(0, 34 * U, 0) }).start();
        tween(op).delay(0.6).to(0.3, { opacity: 0 }).call(() => n.destroy()).start();
        return n;
    }
    private comboText: Node | null = null;
    private kill(n: Node): void {
        Tween.stopAllByTarget(n);
        const o = n.getComponent(UIOpacity); if (o) Tween.stopAllByTarget(o);
        n.destroy();
    }
    /** Keys of the wave whose time has come. */
    private stepWave(): void {
        if (!this.wave.length) return;
        let popped = 0;
        const later: typeof this.wave = [];
        for (const w of this.wave) {
            if (w.at > this.clock) { later.push(w); continue; }
            this.vis[w.i] = w.to === BOOM ? BUG : w.to;
            if (w.to === BOOM) this.blast(w.i, w.i === this.hitAt);
            this.setCap(w.i); this.touchRow(w.i);
            if (w.to === OPEN && this.phase === 'playing') {
                popped++;
                if (this.fx.children.length < 18) this.pop(w.i);
                const k = this.gifts.get(w.i);
                if (k) this.collect(w.i, k);
            }
        }
        this.wave = later;
        if (popped) this.click();
        this.flush();
    }
    /** The bomb under the finger puffs up just before it goes off. */
    private swell(i: number): void {
        const c = this.cell, n = makeNode('swell', this.fx, c, c);
        n.setPosition(this.cx(i), this.board!.position.y + this.cy(i));
        drawBug(n.addComponent(Graphics), 0, 0, c, this.bugId);
        tween(n).to(T.fuse * 0.35, { scale: new Vec3(1.3, 1.15, 1) }).to(T.fuse * 0.25, { scale: new Vec3(1.15, 1.35, 1) }).to(T.fuse * 0.4, { scale: new Vec3(1.7, 1.7, 1) }).call(() => n.destroy()).start();
    }
    /** Cartoon explosion on one pit: flash, ring, smoke, sparks. `big` = the one that was hit; the others are light. */
    private blast(i: number, big: boolean): void {
        const c = this.cell, x = this.cx(i), y = this.board!.position.y + this.cy(i), k = big ? 1 : 0.5;
        this.burnt.add(i);
        // closed keys next to the big one are thrown up and drop back (under the fire)
        if (big) for (const j of this.nb[i]) if (this.vis[j] === SHUT && this.spec.v[j] !== VIRUS) this.hop(j);
        const piece = (name: string, draw: (g: Graphics) => void, px = x, py = y): Node => {
            const n = makeNode(name, this.fx, c, c);
            n.setPosition(px, py); draw(n.addComponent(Graphics));
            return n;
        };
        const at = (s: number) => new Vec3(s, s, 1);
        // smoke first: it lies under the flash
        const puffs = big ? 7 : 3;
        for (let q = 0; q < puffs; q++) {
            const a = (q + Math.random() * 0.6) / puffs * Math.PI * 2, far = c * k * (0.75 + Math.random() * 0.5), r = c * k * (0.3 + Math.random() * 0.16);
            const n = piece('smoke', (g) => { dot(g, q % 2 ? '#6B625C' : '#8C827A', 0, 0, r); dot(g, q % 2 ? '#857B73' : '#A89E95', -r * 0.25, r * 0.28, r * 0.55); });
            n.setScale(0.3, 0.3, 1);
            tween(n).to(0.2, { scale: at(1), position: new Vec3(x + Math.cos(a) * far, y + Math.sin(a) * far, 0) }, { easing: 'quadOut' })
                .to(big ? 0.55 : 0.38, { scale: at(0), position: new Vec3(x + Math.cos(a) * far * 1.15, y + Math.sin(a) * far + c * 0.6 * k, 0) }, { easing: 'quadIn' }).call(() => n.destroy()).start();
        }
        const ring = piece('ring', (g) => { g.lineWidth = c * 0.09; g.strokeColor = col('#FFE9A8'); g.circle(0, 0, c * 0.5); g.stroke(); });
        ring.setScale(0.3, 0.3, 1);
        tween(ring).to(big ? 0.26 : 0.18, { scale: at(big ? 4 : 1.9) }, { easing: 'quadOut' }).call(() => ring.destroy()).start();
        const flash = piece('flash', (g) => { const r = c * (big ? 1.5 : 0.78); burst(g, '#F0642D', r, 11); burst(g, '#FFB347', r * 0.76, 11); burst(g, '#FFE36B', r * 0.54, 9); dot(g, '#FFFFFF', 0, 0, r * 0.24); });
        flash.setScale(0.2, 0.2, 1); flash.angle = Math.random() * 60;
        tween(flash).to(0.09, { scale: at(1.12) }, { easing: 'quadOut' }).to(0.08, { scale: at(0.95) }).to(big ? 0.22 : 0.14, { scale: at(0) }, { easing: 'quadIn' }).call(() => flash.destroy()).start();
        const sparks = big ? 10 : 4;
        for (let q = 0; q < sparks; q++) {
            const a = (q + Math.random()) / sparks * Math.PI * 2, far = c * (big ? 1.8 + Math.random() * 1.3 : 0.9 + Math.random() * 0.4), r = c * (big ? 0.085 : 0.06);
            const n = piece('spark', (g) => dot(g, q % 2 ? '#FFE36B' : '#FF8A3D', 0, 0, r));
            tween(n).to(big ? 0.5 : 0.3, { scale: at(0), position: new Vec3(x + Math.cos(a) * far, y + Math.sin(a) * far - c * 0.3, 0) }, { easing: 'quadOut' }).call(() => n.destroy()).start();
        }
        if (big) {
            this.shakeT = 0.62;
            this.play('boom');
        } else {
            this.shakeT = Math.max(this.shakeT, 0.17);
            if (this.clock - this.boomAt > 0.07) this.play('boomlet', 0.55 + Math.random() * 0.25);
        }
        this.boomAt = this.clock;
    }
    private hop(j: number): void {
        const c = this.cell, s = this.spec, x = this.cx(j), y = this.board!.position.y + this.cy(j), n = makeNode('hop', this.fx, c, c), side = (Math.random() - 0.5) * 50;
        n.setPosition(x, y);
        drawKey(n.addComponent(Graphics), this.skin(), 0, 0, c, j % s.w, Math.floor(j / s.w));
        tween(n).to(0.17, { position: new Vec3(x, y + c * 0.5, 0), angle: side, scale: new Vec3(1.15, 1.15, 1) }, { easing: 'quadOut' }).to(0.2, { position: new Vec3(x, y, 0), angle: 0, scale: new Vec3(1, 1, 1) }, { easing: 'quadIn' }).call(() => n.destroy()).start();
    }
    /** The key cap flies off. */
    private pop(i: number): void {
        const n = makeNode('pop', this.fx, this.cell, this.cell), s = this.spec, y = this.board!.position.y + this.cy(i), x = this.cx(i);
        n.setPosition(x, y);
        drawKey(n.addComponent(Graphics), this.skin(), 0, 0, this.cell, i % s.w, Math.floor(i / s.w));
        tween(n).to(0.2, { scale: new Vec3(0, 0, 1), position: new Vec3(x + (Math.random() - 0.5) * this.cell * 0.7, y + this.cell * 0.55, 0) }, { easing: 'quadIn' }).call(() => n.destroy()).start();
        n.angle = (Math.random() - 0.5) * 20;
    }

    // ---------------------------------------------------------------- round

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.fx.children.slice().forEach((n) => this.kill(n));
        this.phase = 'playing';
        this.letGo(); this.cover(false);
        this.points = 0; this.cleaned = 0; this.taps = 0; this.playT = 0; this.hitAt = -1; this.burnt.clear(); this.byTime = false; this.pending = false; this.shakeT = 0;
        this.combo = this.bestCombo = 0; this.lastOpen = -99;
        const others = BUG_IDS.filter((b) => b !== this.bugId);
        this.bugId = BUG_IDS.indexOf(this.cfg.bug) >= 0 ? this.cfg.bug : others[Math.floor(Math.random() * others.length)];
        this.mode = 'open'; this.f5 = this.cfg.gift ? 3 : 0;
        this.saidLow = this.saidNight = this.flagsUsed = this.chordUsed = false;
        this.left = this.cfg.time || T.time0 + (this.cfg.board > 1 ? 60 : 0);
        this.lMsg.color = col(CREAM);
        this.hudOp.opacity = 255;
        this.boardLayer.setPosition(0, 0);
        this.openMachine(this.cfg.board, false);
        this.say('mStart', { n: this.machine });
        this.drawButtons(); this.updateMusic();
        this.ctx.roundStarted();
    }
    tick(dt: number): void {
        if (this.phase === 'loading') return;
        this.feed(this.phase === 'playing' ? 2 : 6);
        if (this.paused) return;
        this.clock += dt;
        if (this.phase !== 'playing' && this.phase !== 'crash') return;
        this.stepWave();
        if (this.shakeT > 0) {
            this.shakeT -= dt;
            const a = this.shakeT > 0 ? this.shakeT * 22 * this.U : 0;
            this.boardLayer.setPosition((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
        }
        if (this.phase === 'crash') { this.crashT -= dt; if (this.crashT <= 0) this.endRound(); return; }
        this.playT += dt;
        if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.idleMessage(); }
        if (this.busy > 0) {
            this.busy -= dt;
            if (this.busy > 0) return;
            if (this.pending) {
                this.pending = false;
                this.openMachine(this.machine + 1, true);
                this.play('next', 0.7);
                if (this.machine >= 6 && !this.saidNight) { this.saidNight = true; this.say('mNight'); } else this.say('mStart', { n: this.machine });
            } else { this.spread([this.spec.start]); this.flush(); this.lastOpen = this.playT; }       // the first area is a present
            return;
        }
        if (this.press >= 0 && !this.held && this.mode === 'open') {
            this.pressT += dt;
            if (this.pressT >= T.hold && this.st[this.press] !== OPEN) { this.held = true; this.taps++; const i = this.press; this.light(-1); this.toggleFlag(i); }
        }
        if (this.cfg.god) return;
        this.left -= dt;
        if (Math.ceil(this.left) !== this.shownSec) {
            this.showClock();
            if (this.left <= T.low && this.left > 0) {
                this.play('tick', 0.8);
                if (!this.saidLow) { this.saidLow = true; this.say('mLow', {}, 4); }
            }
        }
        if (this.left <= 0) this.timeUp();
    }
    /** The monitor's last line when nothing happens: the two things new players miss. */
    private idleMessage(): void {
        if (!this.flagsUsed) this.say('mFirst', {}, 6);
        else if (!this.chordUsed) this.say('mChord', {}, 6);
        else this.lMsg.string = '';
    }
    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.points, durationMs: Math.round(this.playT * 1000), actions: this.taps,
            extra: { machines: this.cleaned, combo: this.bestCombo },
        });
        this.play('lose');
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    private isSkinOpen(k: SkinId): boolean { return FREE_SKINS.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_SKINS, []).indexOf(k) >= 0; }
    private savedSkin(): SkinId {
        const k = this.ctx.storage.get<string>(KEY_SELECTED, '') as SkinId;
        return SKIN_IDS.indexOf(k) >= 0 && this.isSkinOpen(k) ? k : 'ivory';
    }
    /** Vertical room for a layout made for 760 units, notch and home bar left out. */
    private fitScale(): number { return Math.min(1.12, (this.top - this.bottom) / (760 * this.U)); }

    /** The café: big monitor with the title, the chosen keyboard in front of it, keyboards to pick, Play, How to play. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this, sc = this.fitScale(), y = (t: number) => this.top - t * U * sc, q = U * sc;
        this.hudOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H), g = ov.addComponent(Graphics);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        box(g, WALL_DAY, 0, 0, W, H, 0);
        box(g, '#123B3F', 0, H / 2 - 30 * U, W, 60 * U + (H / 2 - this.top), 0);
        const edge = y(282);
        box(g, DESK_DAY, 0, (edge - H / 2) / 2, W, edge + H / 2, 0);
        box(g, '#8A5527', 0, edge, W, 8 * U, 0);
        // monitor on its foot
        poly(g, PLASTIC_LIP, [-46 * q, y(268), 46 * q, y(268), 66 * q, y(304), -66 * q, y(304)]);
        drawCrt(g, 0, y(180), 312 * q, 194 * q, 1.2 * q);
        for (let i = 0; i < 9; i++) box(g, '#FFFFFF', 0, y(100 + i * 17), 280 * q, 2 * q, 0, 8);
        drawBug(g, 108 * q, y(222), 58 * q, 'eye'); drawBug(g, -108 * q, y(222), 58 * q, 'virus');
        const title = this.ctx.t('title');
        makeText(ov, title, (title.length > 8 ? 58 : 88) * q, AMBER).node.setPosition(0, y(160));
        makeText(ov, this.ctx.t('best', { n: this.bestScore() }), 27 * q, GREEN).node.setPosition(0, y(222));
        // the chosen keyboard, two rows of keys, with a few already opened
        const k = this.skin(), c = 38 * q, p = c + 2 * q, ky = y(350);
        box(g, '#000000', -22 * q + 3 * q, ky - 14 * q, p * 7 + 20 * q, p * 2 + 20 * q, 12 * q, 40);
        box(g, k.lip, -22 * q, ky - 8 * q, p * 7 + 18 * q, p * 2 + 18 * q, 12 * q);
        box(g, k.body, -22 * q, ky, p * 7 + 18 * q, p * 2 + 18 * q, 12 * q);
        const demo = ['QWE1  1', 'ASF1 12'];
        demo.forEach((row, r) => row.split('').forEach((ch, x) => {
            const kx = -22 * q + (x - 3) * p, yy = ky + (0.5 - r) * p;
            box(g, k.pit, kx, yy, c, c, c * 0.13);
            const n = ch >= '1' && ch <= '8' ? +ch : 0;
            if (n) { makeText(ov, ch, c * 0.92, NUM_COL[n]).node.setPosition(kx, yy + c * 0.03); return; }
            if (ch === ' ') return;
            const flag = ch === 'F';
            drawKey(g, k, kx, yy, c, x, r, flag);
            if (flag) drawFlag(g, kx, yy + c * 0.03, c); else makeText(ov, ch, c * 0.36, k.glow ? k.glow[(x + r) % 8] : k.legend).node.setPosition(kx - c * 0.27, yy + c * 0.29);
        }));
        drawFood(g, 'tea', 156 * q, y(334), 66 * q);
        this.buildSkinRow(ov, y(482), q);
        this.button(ov, this.ctx.t('play'), 270 * U, 62 * q, ORANGE, () => this.onPlay(), 38, 'play').setPosition(0, y(604));
        this.button(ov, this.ctx.t('howTo'), 200 * U, 46 * q, CREAM, () => this.showTutorial(), 25, 'help').setPosition(0, y(684));
        this.overlay = ov;
    }
    /** 4 keyboards: orange ring = picked; locked = darker + lock + "Xem QC" (rewarded ad). Tap an open one = pick it (user 2026-12-25). */
    private buildSkinRow(parent: Node, y: number, q: number): void {
        const U = this.U, r = 30 * q;
        const pg = parent.getComponent(Graphics)!;
        box(pg, '#8A5527', 0, y - 2 * q, this.W - 24 * U, 126 * q, 14 * U, 110);
        makeText(parent, this.ctx.t('skinsTitle'), 19 * q, CREAM).node.setPosition(0, y + 45 * q);
        SKIN_IDS.forEach((id, i) => {
            const locked = !this.isSkinOpen(id), k = SKINS[id], n = makeNode('skin', parent, 84 * U, 96 * q);
            n.setPosition((i - 1.5) * 90 * U, y - 8 * q);
            const g = n.addComponent(Graphics), s = r * 2;
            if (id === this.skinId) box(g, ORANGE, 0, 6 * q, s + 10 * q, s + 10 * q, 14 * q);
            box(g, k.lip, 0, 4 * q, s, s, 10 * q); box(g, k.body, 0, 8 * q, s, s - 4 * q, 10 * q);
            const c = 22 * q;
            for (let a = 0; a < 4; a++) {
                const kx = (a % 2 - 0.5) * (c + 2 * q), ky = 8 * q + (0.5 - Math.floor(a / 2)) * (c + 2 * q);
                box(g, k.pit, kx, ky, c, c, 3 * q);
                if (a !== 3) drawKey(g, k, kx, ky, c, a === 0 ? 0 : 3 + a, 0, a === 1);
            }
            if (locked) {
                box(g, '#1A0F06', 0, 6 * q, s, s, 10 * q, 135);
                const lx = 0, ly = 9 * q;
                line(g, AMBER, 4 * q, [lx - 7 * q, ly, lx - 7 * q, ly + 8 * q, lx - 4 * q, ly + 12 * q, lx + 4 * q, ly + 12 * q, lx + 7 * q, ly + 8 * q, lx + 7 * q, ly]);
                box(g, AMBER, lx, ly - 7 * q, 26 * q, 20 * q, 4 * q); box(g, INK, lx, ly - 7 * q, 4 * q, 8 * q, 2 * q);
                const ph = 22 * q, pw = 82 * U;
                box(g, INK, 0, -39 * q, pw, ph, ph / 2); box(g, AMBER, 0, -39 * q, pw - 4 * U, ph - 4 * U, ph / 2);
                const l = makeText(n, this.ctx.t('watchAd'), 17 * q, INK);
                l.node.setPosition(0, -37.5 * q);
                addBtnIcon(l, 'ad', Math.round(12 * q), col(INK));
            } else makeText(n, this.ctx.t(SKIN_NAME[id]), 18 * q, id === this.skinId ? '#FFFFFF' : '#FBE6C8').node.setPosition(0, -38 * q);
            n.on(Node.EventType.TOUCH_START, () => n.setScale(0.93, 0.93, 1));
            n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
            n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); if (locked) this.unlockSkin(id); else this.pickSkin(id); });
        });
    }
    private pickSkin(k: SkinId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SELECTED, k);
        if (k !== this.skinId) { this.skinId = k; this.showStart(); }
    }
    /** Rewarded ad through Core; watched to the end = open for good and picked. */
    private unlockSkin(k: SkinId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_SKINS, []);
            if (list.indexOf(k) < 0) { list.push(k); this.ctx.storage.set(KEY_SKINS, list); }
            this.ctx.storage.set(KEY_SELECTED, k);
            this.skinId = k;
            if (this.phase !== 'start') return;
            this.play('gift');
            this.showStart();
        });
    }
    private onPlay(): void { if (this.ctx.storage.get<boolean>(KEY_TUT, false)) this.beginPlaying(); else this.showTutorial(); }

    /** How to play: 6 lines with a picture each; tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.overlay?.destroy();
        const { U, W, H } = this, sc = Math.min(1, this.fitScale()), q = U * sc, y = (t: number) => this.top - t * q;
        const ov = makeNode('tutorial', this.ctx.root, W, H), g = ov.addComponent(Graphics);
        box(g, WALL_DAY, 0, 0, W, H, 0);
        makeText(ov, this.ctx.t('howTo'), 44 * q, AMBER).node.setPosition(0, y(54));
        const w = W - 24 * U, h = 606 * q, cy = y(391);
        drawCrt(g, 0, cy, w, h, U);
        const k = SKINS.ivory, c = 46 * q, x = -w / 2 + 48 * U;
        ['how1', 'howTip', 'how2', 'how3', 'how4', 'how5'].forEach((key, i) => {
            const ly = cy + h / 2 - 60 * q - i * 95 * q;
            if (i) box(g, '#24453A', 0, ly + 47.5 * q, w - 56 * U, 2 * U, 0);
            if (key === 'how1') { box(g, k.pit, x, ly, c, c, 6 * q); makeText(ov, '2', c * 0.92, NUM_COL[2]).node.setPosition(x, ly + 2 * q); }
            else if (key === 'howTip') {      // a 1 with a single closed key next to it: the bomb
                const m = c * 0.52;
                for (let a = 0; a < 4; a++) box(g, a === 1 ? '#A92A1C' : k.pit, x + (a % 2 - 0.5) * m, ly + (0.5 - Math.floor(a / 2)) * m, m * 0.94, m * 0.94, 3 * q);
                makeText(ov, '1', m, NUM_COL[1]).node.setPosition(x - m / 2, ly - m / 2 + q);
                drawBug(g, x + m / 2, ly + m / 2, m * 1.05, 'virus');
            } else if (key === 'how2') { drawKey(g, k, x, ly, c, 1, 1, true); drawFlag(g, x, ly + 1.5 * q, c); }
            else if (key === 'how3') {
                const m = c * 0.48;
                for (let a = 0; a < 4; a++) { const kx = x + (a % 2 - 0.5) * m, ky = ly + (0.5 - Math.floor(a / 2)) * m; if (a === 0) { box(g, k.pit, kx, ky, m * 0.94, m * 0.94, 3 * q); makeText(ov, '1', m, NUM_COL[1]).node.setPosition(kx, ky + q); } else { drawKey(g, k, kx, ky, m * 0.94, 4, 1, a === 1); if (a === 1) drawFlag(g, kx, ky, m); } }
            } else if (key === 'how4') makeText(ov, '0:09', 28 * q, RED).node.setPosition(x, ly);
            else { drawKey(g, k, x - 9 * q, ly + 8 * q, c * 0.8, 1, 1, true); makeText(ov, 'F5', 19 * q, INK).node.setPosition(x - 9 * q, ly + 10 * q); drawFood(g, 'noodle', x + 14 * q, ly - 14 * q, 36 * q); }
            const l = makeText(ov, this.ctx.t(key), 20.5 * q, CREAM, w - 118 * U, -1);
            l.node.setPosition(36 * U, ly);
        });
        makeText(ov, this.ctx.t('tapToStart'), 28 * q, GREEN).node.setPosition(0, y(724));
        ov.on(Node.EventType.TOUCH_END, () => { this.ctx.storage.set(KEY_TUT, true); this.play('button'); this.beginPlaying(); });
        this.overlay = ov;
    }

    /** Result (Core's common layout) on the café's monitor. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('result', this.ctx.root, W, H), g = ov.addComponent(Graphics);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        box(g, '#0B1A1C', 0, 0, W, H, 0, 225);
        const lines: string[] = [], rows: [string, string][] = [[this.ctx.t('rowClean'), String(this.cleaned)], [this.ctx.t('rowCombo'), '×' + this.bestCombo]];
        if (!o.trial) {
            rows.push([this.ctx.t('bestLine'), String(o.best)]);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
        }
        const best = o.newBest && !o.trial, pw = W - 32 * U;
        const ph = (212 + (best ? 38 : 0) + rows.length * 31 + (o.trial ? 62 : 0) + lines.length * 46) * U, cy = 84 * U;
        drawCrt(g, 0, cy, pw, ph, U * 1.15);
        const rw = pw - 74 * U;
        let yy = cy + ph / 2 - 48 * U;
        makeText(ov, this.ctx.t(o.trial ? 'trialOver' : this.byTime ? 'lostTime' : 'lostVirus'), 38 * U, RED).node.setPosition(0, yy);
        yy -= 66 * U;
        makeText(ov, String(o.score), 104 * U, AMBER).node.setPosition(0, yy + 2 * U);
        drawBug(g, -rw / 2 + 36 * U, yy, 72 * U, this.bugId); drawBug(g, rw / 2 - 36 * U, yy, 72 * U, this.bugId);
        yy -= 58 * U;
        if (best) {
            box(g, GREEN, 0, yy, 170 * U, 32 * U, 6 * U);
            makeText(ov, this.ctx.t('newBest'), 26 * U, SCREEN).node.setPosition(0, yy + U);
            yy -= 40 * U;
        }
        for (const [a, b] of rows) {
            makeText(ov, a, 23 * U, CREAM, 0, -1).node.setPosition(-rw / 2, yy);
            makeText(ov, b, 25 * U, AMBER, 0, 1).node.setPosition(rw / 2, yy);
            yy -= 31 * U;
        }
        if (o.trial) makeText(ov, this.ctx.t('trialNote'), 21 * U, MUTED, rw).node.setPosition(0, yy - 14 * U);
        for (const s of lines) { makeText(ov, s, 21 * U, GREEN, rw).node.setPosition(0, yy - 8 * U); yy -= 46 * U; }
        const by = cy - ph / 2 - 58 * U, bw = 310 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), W - 48 * U, 60 * U, ORANGE, () => this.ctx.requestTrialAgain(), 26, 'ad')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, ORANGE, () => this.ctx.requestRestart(), 36, 'retry');
        first.setPosition(0, by);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 50 * U, CREAM, () => this.ctx.requestExit(), 27, 'map').setPosition(0, by - 76 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 50 * U, CREAM, () => this.changePick(), 21, 'swap').setPosition(-(hw / 2 + 5 * U), by - 76 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 50 * U, CREAM, () => this.ctx.requestExit(), 21, 'map').setPosition(hw / 2 + 5 * U, by - 76 * U);
        }
        ov.setScale(0.93, 0.93, 1);
        tween(ov).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    private button(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, size: number, icon: BtnIcon): Node {
        const U = this.U, n = makeNode('btn', parent, w, h + 8 * U), g = n.addComponent(Graphics);
        box(g, '#5E3819', 0, -7 * U, w, h, 12 * U);
        box(g, fill, 0, 0, w, h, 12 * U);
        const l = makeText(n, s, size * U, INK);
        l.node.setPosition(0, size * 0.09 * U);          // VT323 sits low in its line
        addBtnIcon(l, icon, Math.round(size * 0.66 * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }
}

registerGame(NS, (ctx) => new DoMin(ctx));
