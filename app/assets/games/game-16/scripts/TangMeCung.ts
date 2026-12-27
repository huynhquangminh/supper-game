import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, AudioClip, AudioSource, UIOpacity, TTFFont,
    EventTouch, tween, Tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-16 – Tăng Mê Cung / Maze Tanks (see GAME-DESIGN.md next to this folder). STEP 1 (MVP).
 *
 * Top-down tank fight in a maze (user 2026-12-17). The player drives one yellow tank with a virtual stick
 * (drag anywhere: floating stick) and fires with a quick tap anywhere (user 2026-12-17; ?tmFire=double = double tap); paint shots bounce off the walls (true reflection + random ±12°, user) and the
 * player's own shots hurt the player too (user). Enemy shots never hurt enemy tanks (user). Clear every enemy tank
 * -> the gate in the top wall opens -> drive out -> next maze. No time limit (user); 100 HP (user), round over at 0.
 * Half of the enemy tanks patrol, half chase (user). Grid grows with the maze number, tanks shrink with the cells.
 *
 * Done: static + brick mazes, darkness (maze 5+), Xe Thường + Trinh Sát + Xe Giáp (maze 5+, 2 hits), items, skins, gate waves.
 * Later (GAME-DESIGN "Bước 2/3"): darkness, brick walls, moving walls, Xe Pháo / Xe Giáp, items, 4 backgrounds,
 * tank skins unlocked by rewarded ads, icon + cover.
 *
 * FONTS = design canvas https://claude.ai/artifact/Xs51Zd6GyFXLccExHayaLy (CLAUDE.md rule 5),
 * own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese:
 *   display = Black Ops One 400: title (54), "MÊ CUNG n" (26), HUD score (30), Play (28) / Play again (26),
 *             banners ("CỔNG MỞ!", "MÊ CUNG 3"), "+2 DỘI HAY!", result score (84)
 *   bold    = Bai Jamjuree 700: secondary buttons (15–17), "KỶ LỤC", HP number, "Kỷ lục mới!"
 *   semi    = Bai Jamjuree 600: small labels ("KÉO ĐỂ LÁI", "CHẠM ĐỂ BẮN", maze type), result rows
 *   medium  = Bai Jamjuree 500: body text (how-to lines, notes)
 * Colours: olive #6E8B3D (main), ink #1E2416, dark #2B3320, sand #E3D3A0, concrete #A7ACA4, player #F2C230,
 *          enemy #D9483B, player shot #FFD84A, enemy shot #FF6A3D, HP #7BC043, warning #E5484D, cream #FFF6E2.
 *
 * Dev (browser Preview): ?tmMaze=N (start at maze N), ?tmEnemies=N (enemies per maze), ?tmGod=1 (no damage),
 *   ?tmBg=sand|snow|jungle|port (fixed background), ?tmFog=0|1 (darkness off / on in every maze),
 *   ?tmSkin=vang|ranri|tuyet|dem (player tank look),
 *   ?tmFire=double (double tap to fire instead of a single quick tap).
 * Keyboard: arrows / WASD drive, Space fires.
 * Sizes are design px of a 390-wide screen multiplied by U = width / 390. Origin = screen centre, y up.
 * Headings: 0 = up, positive = clockwise. dir(h) = (sin h, cos h). Node angle = -h in degrees.
 * Maze rows count from the top (row 0 = top), columns from the left.
 */
const NS = 'game-16';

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

// ---------------------------------------------------------------- tunables (all [Đề xuất] unless marked, tune after play-testing)

const T = {
    tankK: 0.62,           // tank length = 62 % of a cell
    playerSpeed: 1.98,     // cells / s (−10%, user 2026-12-27: easier to aim)
    playerTurn: Math.PI * 3, // rad / s (540°/s; user 2026-12-17: controls felt hard -> turn faster, drive while turning)
    stickR: 58, knobR: 26, stickDead: 8,
    stickShow: 10,         // a finger must move this far (design px) before the stick appears (a quick tap = fire)
    tapTime: 0.28, tapMove: 14,   // tap = released within this time and moved less than this
    doubleTap: 0.35,       // ?tmFire=double: second tap within this time
    shotSpeed: 4.4,        // cells / s
    shotR: 0.075,          // shot radius, share of a cell
    shotLife: 4, shotBounces: 5,      // enemy shots
    myShotLife: 7,                    // player shots: 7 s, bounce until then (user 2026-12-19: "tạo ra sự hỗn loạn")
    gateTime: 10,                     // open gate closes after 10 s and a new wave comes (user 2026-12-19)
    shotJitter: 12,        // degrees, random turn added at every bounce (user 2026-12-17: true reflection + a little random)
    selfGrace: 0.15,       // a fresh player shot cannot hit the player for this long
    playerShots: 5, fireCd: 0.35,     // 5 in the air (was 3): shots now live 7 s
    enemyShotsMax: 5,      // all enemy shots on screen together (user 2026-12-19: 4 -> 5)
    hpMax: 100,            // user 2026-12-17
    selfDmg: 10,           // own shot bounced back (user 2026-12-19: 20 -> 10)
    invul: 1.5,
    mazeHeal: 10,
    react: 0.6, warn: 0.5, sight: 5,   // enemy: reaction, warning before each shot, sight range (cells)
    lostSight: 3,          // a patrolling tank that saw the player keeps hunting this long
    reloadJitter: 0.3,
    reloadFaster: 0.05, reloadFasterMax: 0.4,   // −5 % per maze, at most −40 %
    intro: 1.3,            // "MÊ CUNG n" banner, nothing moves
    crashTime: 1.4,
    killPts: 1, bankPts: 1, mazePts: 3, cleanPts: 2,
    chainTime: 3, chain2: 2, chain3: 4,   // LIÊN HOÀN: 2 knock-outs within 3 s +2, 3 or more +4 (user 2026-12-17)
};

/** Grid per maze number (user 2026-12-17: bigger grid -> smaller tanks; 8×11 is the ceiling). */
function gridFor(n: number): { cols: number; rows: number; loops: number } {
    if (n === 1) return { cols: 4, rows: 6, loops: 2 };      // small, quick first maze (user 2026-12-17)
    if (n <= 3) return { cols: 5, rows: 7, loops: 3 };
    if (n <= 5) return { cols: 6, rows: 8, loops: 5 };
    if (n <= 9) return { cols: 7, rows: 9, loops: 7 };
    return { cols: 8, rows: 11, loops: 9 + Math.min(4, n - 10) };
}

/** Maze type by number: brick walls from maze 2 (user 2026-12-17), then static / brick alternate. Moving walls = later step. */
type MazeType = 'static' | 'brick';
function mazeTypeFor(n: number): MazeType { return n === 1 ? 'static' : n % 2 === 0 ? 'brick' : 'static'; }
const BRICK_SHARE = 0.22;   // share of inner walls built of bricks in a brick maze
const BRICK_HP = 2;         // shot 1 = cracked, shot 2 = falls (rubble)

/** Items (canvas "Máu và vật phẩm", user 2026-12-17). Floodlight + radar come with the darkness (later step). */
type ItemKind = 'heal' | 'shield' | 'triple' | 'lamp' | 'radar';
const ITEM = {
    perMaze: [1, 2] as [number, number],   // boxes waiting in each maze (dead ends first)
    dropChance: 0.2,                        // a knocked-out enemy leaves a box
    heal: [15, 40] as [number, number],     // random HP
    shieldTime: 10, shieldBlink: 2,
    tripleShots: 6, tripleSpread: 15,       // degrees
    lampTime: 10, lampMul: 3,               // floodlight: 3× light radius for 10 s
    radarTime: 5,                           // radar: every enemy shown through the darkness for 5 s
};
/** Darkness (user 2026-12-19: from maze 5). About 2/3 of the maze starts dark; what the tank has lit stays lit. */
const FOG = { from: 5, startShare: 0.34, light: 1.5, fade: 4, alpha: 1 };   // alpha 1: nothing seen through the dark (user 2026-12-19)

type EnemyKind = 'thuong' | 'trinhsat' | 'giap';
interface EnemySpec { nameKey: string; hp: number; speed: number; reload: number; aimPatrol: number; aimChase: number; dmg: number; pts: number; body: string; dark: string; size: number; maxShots: number; deco: Deco }
const ENEMIES: Record<EnemyKind, EnemySpec> = {
    thuong: { nameKey: 'eThuong', hp: 1, speed: 1.5, reload: 1.8, aimPatrol: 6, aimChase: 3, dmg: 25, pts: 1, body: '#D9483B', dark: '#9C2A20', size: 1, maxShots: 1, deco: '' },
    trinhsat: { nameKey: 'eTrinhSat', hp: 1, speed: 2.25, reload: 2.6, aimPatrol: 8, aimChase: 8, dmg: 25, pts: 1, body: '#E8705F', dark: '#9C2A20', size: 0.85, maxShots: 1, deco: '' },
    // Xe Giáp (user 2026-12-20): 2 hits with an HP bar above it, from maze 5, at most 2 per maze; slow, always chases
    giap: { nameKey: 'eGiap', hp: 2, speed: 1.1, reload: 2.0, aimPatrol: 3, aimChase: 3, dmg: 35, pts: 2, body: '#B23A2E', dark: '#7A231B', size: 1.06, maxShots: 2, deco: 'armor' },
};

// ---------------------------------------------------------------- backgrounds (canvas "4 bối cảnh", user 2026-12-17)

/** Random at the start of a round, then another one (never the same twice in a row) every THEME_EVERY mazes. */
type ThemeId = 'sand' | 'snow' | 'jungle' | 'port';
const THEME_IDS: ThemeId[] = ['sand', 'snow', 'jungle', 'port'];
const THEME_EVERY = 4;
interface ThemeSpec { nameKey: string; floor: string; grid: string; wall: string; hi: string; kind: 'concrete' | 'snow' | 'hedge' | 'container' }
const THEMES: Record<ThemeId, ThemeSpec> = {
    sand: { nameKey: 'bgSand', floor: '#E3D3A0', grid: '#D6C48C', wall: '#A7ACA4', hi: '#C4C8BF', kind: 'concrete' },
    snow: { nameKey: 'bgSnow', floor: '#EEF3F7', grid: '#DDE6ED', wall: '#9FB0BC', hi: '#FFFFFF', kind: 'snow' },
    jungle: { nameKey: 'bgJungle', floor: '#8DB255', grid: '#7FA34A', wall: '#3F6B2A', hi: '#6E9E45', kind: 'hedge' },
    port: { nameKey: 'bgPort', floor: '#7E868D', grid: '#737B82', wall: '#2F7FB8', hi: '#E8C547', kind: 'container' },
};
const CONTAINERS = ['#2F7FB8', '#C8553D', '#3E8E6A', '#D9A33A'];

// ---------------------------------------------------------------- player tanks (canvas "Xe tăng"; CLAUDE.md rule 6)

/** Look only. 2 open from the start, 2 unlocked with a rewarded ad; the player picks one of the open ones, kept for every round (user 2026-12-25). */
type SkinId = 'vang' | 'ranri' | 'tuyet' | 'dem';
type Deco = '' | 'camo' | 'snow' | 'night' | 'armor';
interface SkinSpec { nameKey: string; body: string; dark: string; deco: Deco }
const SKIN_IDS: SkinId[] = ['vang', 'ranri', 'tuyet', 'dem'];
const FREE_SKINS: SkinId[] = ['vang', 'ranri'];
const SKINS: Record<SkinId, SkinSpec> = {
    vang: { nameKey: 'skinVang', body: '#F2C230', dark: '#B38A12', deco: '' },
    ranri: { nameKey: 'skinRanri', body: '#8A9A4E', dark: '#4F5E2A', deco: 'camo' },
    tuyet: { nameKey: 'skinTuyet', body: '#EEF2F3', dark: '#9AA7AD', deco: 'snow' },
    dem: { nameKey: 'skinDem', body: '#3A4150', dark: '#1B1F27', deco: 'night' },
};
const KEY_SKINS = 'skins';
const KEY_SEL = 'selected';   // the picked look (user 2026-12-25)

const GIAP = { from: 5, max: 2, stun: 0.5, inv: 0.3 };

// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#1E2416', DARK = '#2B3320', CREAM = '#FFF6E2', MUTED = '#C9D3A8';
const SAND = '#E3D3A0', CONCRETE = '#A7ACA4';
const YEL = '#F2C230', SHOT_P = '#FFD84A', SHOT_E = '#FF6A3D', RED = '#E5484D', GREEN = '#7BC043';
const WRECK = '#4A4A44', WRECK_DARK = '#2A2B27';
const SHIELD = '#4FC3F7';
const TRACK = '#3A3F33', TRACK_HI = '#7C8270', CARD = '#3B4530', CARD2 = '#4A5538';

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo để lái, chạm để bắn',
        title1: 'TĂNG', title2: 'MÊ CUNG', skinVang: 'Vàng', skinRanri: 'Rằn Ri', skinTuyet: 'Tuyết', skinDem: 'Đêm', watchAd: 'Xem QC', skinsTitle: 'XE CỦA BẠN · CHẠM ĐỂ CHỌN', play: 'Chơi', howTo: 'Cách chơi', best: 'KỶ LỤC',
        maze: 'MÊ CUNG {n}', typeStatic: 'TĨNH', bgSand: 'SA BÀN CÁT', bgSnow: 'TUYẾT', bgJungle: 'RỪNG RẬM', bgPort: 'CẢNG CONTAINER', drive: 'KÉO Ở ĐÂU CŨNG LÁI ĐƯỢC', fire: 'CHẠM NHANH ĐỂ BẮN', fire2: 'CHẠM 2 LẦN ĐỂ BẮN',
        how1: 'Đặt ngón tay ở đâu cũng được rồi kéo để lái', how2: 'Chạm nhanh lên màn hình để bắn (đang lái thì chạm bằng ngón khác)', how2d: 'Chạm 2 lần lên màn hình để bắn (đang lái thì chạm bằng ngón khác)', how3: 'Đạn dội tường — cẩn thận đạn của chính bạn!',
        how4: 'Hạ hết xe địch, cổng mở, lái ra cổng sang mê cung mới', how5: 'Trúng đạn mất máu, hết máu là thua. Nhặt hộp gỗ: Sửa Xe, Khiên, Đạn Ba',
        tapToStart: 'CHẠM ĐỂ BẮT ĐẦU',
        gateOpen: 'CỔNG MỞ!', chipGate: 'CỔNG ĐÓNG SAU {n}s', gateClosed: 'CỔNG ĐÓNG! ĐỢT MỚI', toGate: 'RA CỔNG!', plusHp: '+{n} MÁU', itemShield: 'KHIÊN', itemTriple: 'ĐẠN BA', itemLamp: 'ĐÈN PHA', itemRadar: 'RADAR', chipShield: 'KHIÊN {n}s', chipTriple: 'ĐẠN BA ×{n}', blocked: 'CHẶN!', chain: 'LIÊN HOÀN! +{n}', lastOne: 'XE CUỐI!', plusKill: '+{n}', bank: '+{n} DỘI HAY!', clean: 'SẠCH SẼ! +{n}', mazeDone: 'QUA MÊ CUNG +{n}',
        out: 'BỊ HẠ RỒI!', bySelf: 'Trúng đạn dội của chính bạn', byEnemy: 'Trúng đạn {name}', trialOver: 'HẾT VÁN CHƠI THỬ',
        eThuong: 'Xe Thường', eTrinhSat: 'Xe Trinh Sát', eGiap: 'Xe Giáp', armorHit: 'VỠ GIÁP!',
        rowMazes: 'Qua {n} mê cung', rowKills: 'Hạ {n} xe địch', rowScore: 'Điểm',
        newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục',
        changePick: 'Đổi xe', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', rank: 'Hạng tạm thời (3 ngày)',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag to drive, tap to shoot',
        title1: 'MAZE', title2: 'TANKS', skinVang: 'Gold', skinRanri: 'Camo', skinTuyet: 'Snow', skinDem: 'Night', watchAd: 'Watch ad', skinsTitle: 'YOUR TANK · TAP TO PICK', play: 'Play', howTo: 'How to play', best: 'BEST',
        maze: 'MAZE {n}', typeStatic: 'CLASSIC', bgSand: 'SAND TABLE', bgSnow: 'SNOW', bgJungle: 'JUNGLE', bgPort: 'CONTAINER PORT', drive: 'DRAG ANYWHERE TO DRIVE', fire: 'QUICK TAP TO FIRE', fire2: 'DOUBLE TAP TO FIRE',
        how1: 'Put a finger anywhere and drag to drive', how2: 'Quick tap anywhere to fire (while driving, tap with another finger)', how2d: 'Double tap anywhere to fire (while driving, use another finger)', how3: 'Shots bounce — watch out for your own!',
        how4: 'Knock out every enemy, the gate opens, drive through it', how5: 'Hits cost HP, no HP left: game over. Crates: Repair, Shield, Triple Shot',
        tapToStart: 'TAP TO START',
        gateOpen: 'GATE OPEN!', chipGate: 'GATE CLOSES IN {n}s', gateClosed: 'GATE SHUT! NEW WAVE', toGate: 'TO THE GATE!', plusHp: '+{n} HP', itemShield: 'SHIELD', itemTriple: 'TRIPLE SHOT', itemLamp: 'FLOODLIGHT', itemRadar: 'RADAR', chipShield: 'SHIELD {n}s', chipTriple: 'TRIPLE ×{n}', blocked: 'BLOCKED!', chain: 'COMBO! +{n}', lastOne: 'LAST ONE!', plusKill: '+{n}', bank: '+{n} NICE BANK!', clean: 'FLAWLESS! +{n}', mazeDone: 'MAZE CLEAR +{n}',
        out: 'KNOCKED OUT!', bySelf: 'Hit by your own bounced shot', byEnemy: 'Hit by a {name}', trialOver: 'TRIAL OVER',
        eThuong: 'Tank', eTrinhSat: 'Scout', eGiap: 'Armoured tank', armorHit: 'ARMOUR DOWN!',
        rowMazes: '{n} mazes cleared', rowKills: '{n} enemy tanks out', rowScore: 'Score',
        newBest: 'New best!', bestLine: 'Best',
        changePick: 'Change tank', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', rank: 'Temporary rank (3 days)',
    },
};
const SOUNDS = ['shoot', 'bounce_a', 'bounce_b', 'splat', 'boom', 'brick', 'pickup', 'shieldHit', 'hurt', 'warn', 'gate', 'button', 'lose'] as const;
const MUSIC_VOL = 0.32;
type SoundName = typeof SOUNDS[number];
const KEY_TUT = 'tutSeen';

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'bold' | 'semi' | 'medium';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, bold: null, semi: null, medium: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/BlackOpsOne-Regular', bold: 'fonts/BaiJamjuree-Bold', semi: 'fonts/BaiJamjuree-SemiBold', medium: 'fonts/BaiJamjuree-Medium',
};
const styled: { l: Label; kind: FontKind }[] = [];
function applyFont(l: Label, kind: FontKind): void {
    const f = FONTS[kind];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else { l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = true; }
}

// ---------------------------------------------------------------- helpers

function makeNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function makeText(parent: Node, s: string, size: number, c: string, width = 0, kind: FontKind = 'bold'): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, kind);
    if (!FONTS[kind]) styled.push({ l, kind });
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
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
function outlined(l: Label, ow: number, sh: number): Label {
    if (ow > 0) { l.enableOutline = true; l.outlineColor = col(INK); l.outlineWidth = ow; }
    if (sh > 0) { l.enableShadow = true; l.shadowColor = col(INK); l.shadowOffset = new Vec2(0, -sh); l.shadowBlur = 0; }
    return l;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function shuffle<X>(a: X[]): X[] {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
}
function angDiff(a: number, b: number): number {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}
function devStr(key: string, allowed: string[]): string | null {
    try {
        if (typeof location === 'undefined') return null;
        const v = new URLSearchParams(location.search).get(key) ?? '';
        return allowed.indexOf(v) >= 0 ? v : null;
    } catch { return null; }
}
function devNum(key: string, def: number, min: number, max: number): number {
    try {
        if (typeof location === 'undefined') return def;
        const v = parseFloat(new URLSearchParams(location.search).get(key) ?? '');
        return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
    } catch { return def; }
}
/** Closest point of segment ab to p. */
function closest(px: number, py: number, ax: number, ay: number, bx: number, by: number): { x: number; y: number } {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
    return { x: ax + t * dx, y: ay + t * dy };
}
/** Do segments p1p2 and q1q2 cross? */
function segCross(p1x: number, p1y: number, p2x: number, p2y: number, q1x: number, q1y: number, q2x: number, q2y: number): boolean {
    const d = (p2x - p1x) * (q2y - q1y) - (p2y - p1y) * (q2x - q1x);
    if (Math.abs(d) < 1e-9) return false;
    const t = ((q1x - p1x) * (q2y - q1y) - (q1y - p1y) * (q2x - q1x)) / d;
    const u = ((q1x - p1x) * (p2y - p1y) - (q1y - p1y) * (p2x - p1x)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

// ---------------------------------------------------------------- maze

/** h[r][c]: wall on the TOP side of cell (r, c), r = 0..rows (row `rows` = bottom border).
 *  v[r][c]: wall on the LEFT side of cell (r, c), c = 0..cols (column `cols` = right border). */
interface Maze { cols: number; rows: number; h: boolean[][]; v: boolean[][]; gateCol: number }
interface Brick { hz: boolean; r: number; c: number; hp: number }
interface Seg { ax: number; ay: number; bx: number; by: number; gate: boolean; brick: Brick | null }

/** Random maze (depth-first carve from the start cell) + extra openings so there are loops, not only dead ends. */
function makeMaze(cols: number, rows: number, loops: number): Maze {
    const h: boolean[][] = [], v: boolean[][] = [];
    for (let r = 0; r <= rows; r++) h.push(new Array(cols).fill(true));
    for (let r = 0; r < rows; r++) v.push(new Array(cols + 1).fill(true));
    const seen: boolean[][] = [];
    for (let r = 0; r < rows; r++) seen.push(new Array(cols).fill(false));
    const sr = rows - 1, sc = Math.floor(cols / 2);
    const stack: [number, number][] = [[sr, sc]];
    seen[sr][sc] = true;
    while (stack.length) {
        const [r, c] = stack[stack.length - 1];
        const nb: [number, number, number, number][] = [];
        if (r > 0 && !seen[r - 1][c]) nb.push([r - 1, c, -1, 0]);
        if (r < rows - 1 && !seen[r + 1][c]) nb.push([r + 1, c, 1, 0]);
        if (c > 0 && !seen[r][c - 1]) nb.push([r, c - 1, 0, -1]);
        if (c < cols - 1 && !seen[r][c + 1]) nb.push([r, c + 1, 0, 1]);
        if (!nb.length) { stack.pop(); continue; }
        const [nr, nc, dr, dc] = nb[Math.floor(Math.random() * nb.length)];
        if (dr === -1) h[r][c] = false;
        if (dr === 1) h[r + 1][c] = false;
        if (dc === -1) v[r][c] = false;
        if (dc === 1) v[r][c + 1] = false;
        seen[nr][nc] = true;
        stack.push([nr, nc]);
    }
    let made = 0, guard = 0;
    while (made < loops && guard++ < 500) {
        if (Math.random() < 0.5) {
            const r = 1 + Math.floor(Math.random() * (rows - 1)), c = Math.floor(Math.random() * cols);
            if (h[r][c]) { h[r][c] = false; made++; }
        } else {
            const r = Math.floor(Math.random() * rows), c = 1 + Math.floor(Math.random() * (cols - 1));
            if (v[r][c]) { v[r][c] = false; made++; }
        }
    }
    return { cols, rows, h, v, gateCol: Math.floor(cols / 2) };
}
function openNeighbours(m: Maze, r: number, c: number): [number, number][] {
    const out: [number, number][] = [];
    if (r > 0 && !m.h[r][c]) out.push([r - 1, c]);
    if (r < m.rows - 1 && !m.h[r + 1][c]) out.push([r + 1, c]);
    if (c > 0 && !m.v[r][c]) out.push([r, c - 1]);
    if (c < m.cols - 1 && !m.v[r][c + 1]) out.push([r, c + 1]);
    return out;
}
/** Steps from (r, c) to every cell (-1 = unreachable). */
function bfs(m: Maze, r0: number, c0: number): number[][] {
    const d: number[][] = [];
    for (let r = 0; r < m.rows; r++) d.push(new Array(m.cols).fill(-1));
    d[r0][c0] = 0;
    const q: [number, number][] = [[r0, c0]];
    for (let i = 0; i < q.length; i++) {
        const [r, c] = q[i];
        for (const [nr, nc] of openNeighbours(m, r, c)) if (d[nr][nc] < 0) { d[nr][nc] = d[r][c] + 1; q.push([nr, nc]); }
    }
    return d;
}

// ---------------------------------------------------------------- tank drawing (canvas "Xe tăng": SVG units, length 34, barrel +y)

/** Tracks only. pl / pr = how far (drawing units) the left / right track has rolled: the cleats move with it. */
function drawTracks(g: Graphics, s: number, pl: number, pr: number, lw: number): void {
    g.clear();
    g.lineJoin = Graphics.LineJoin.ROUND;
    for (const [x, ph] of [[-16, pl], [7, pr]]) {
        g.fillColor = col(TRACK); g.roundRect(x * s, -17 * s, 9 * s, 34 * s, 3 * s); g.fill();
        g.lineWidth = Math.max(1, 2 * s); g.strokeColor = col(TRACK_HI);
        const o = ((ph % 6) + 6) % 6;
        for (let y = -17 + o; y < 17; y += 6) {
            if (y < -15.5) continue;
            g.moveTo((x + 1.6) * s, y * s); g.lineTo((x + 7.4) * s, y * s);
        }
        g.stroke();
        g.lineWidth = lw; g.strokeColor = col(INK); g.roundRect(x * s, -17 * s, 9 * s, 34 * s, 3 * s); g.stroke();
    }
}
/** Hull, turret and barrel (barrel = +y). */
/** Skin details on the hull (camo spots, snow stripes, night lights). */
function drawDeco(g: Graphics, s: number, deco: Deco): void {
    if (deco === 'camo') {
        g.fillColor = col('#4F5E2A'); g.circle(-5 * s, -7 * s, 3.5 * s); g.fill(); g.circle(5 * s, 7 * s, 3 * s); g.fill();
        g.fillColor = col('#C2B77A'); g.circle(5 * s, -6 * s, 2.2 * s); g.fill(); g.circle(-5 * s, 8 * s, 2 * s); g.fill();
    } else if (deco === 'snow') {
        g.lineWidth = Math.max(1, 2 * s); g.strokeColor = col('#9AA7AD');
        g.moveTo(-9 * s, -12 * s); g.lineTo(-9 * s, -4 * s); g.moveTo(9 * s, -12 * s); g.lineTo(9 * s, -4 * s); g.stroke();
    } else if (deco === 'night') {
        g.fillColor = col('#5CE1E6'); g.circle(-6 * s, 12 * s, 2 * s); g.fill(); g.circle(6 * s, 12 * s, 2 * s); g.fill();
    } else if (deco === 'armor') {
        // grey armour plates on both sides of the hull, with bolts
        for (const x of [-10.5, 5.5]) {
            g.fillColor = col('#8D9088'); g.roundRect(x * s, -11 * s, 5 * s, 22 * s, 1.5 * s); g.fill();
            g.lineWidth = Math.max(1, 1.6 * s); g.strokeColor = col(INK); g.roundRect(x * s, -11 * s, 5 * s, 22 * s, 1.5 * s); g.stroke();
            g.fillColor = col(INK);
            for (const y of [-7, 0, 7]) { g.circle((x + 2.5) * s, y * s, 0.9 * s); g.fill(); }
        }
    }
}
function drawHull(g: Graphics, s: number, body: string, dark: string, lw: number, deco: Deco = ''): void {
    g.clear();
    g.lineJoin = Graphics.LineJoin.ROUND;
    const rr = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
        g.fillColor = col(fill); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.fill();
        g.lineWidth = lw; g.strokeColor = col(INK); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.stroke();
    };
    rr(-10, -14, 20, 28, 6, body);
    drawDeco(g, s, deco);
    rr(-2.6, 4, 5.2, 20, 2, dark);
    g.fillColor = col(body); g.circle(0, 0, 7.5 * s); g.fill();
    g.lineWidth = lw; g.strokeColor = col(INK); g.circle(0, 0, 7.5 * s); g.stroke();
    g.fillColor = new Color(255, 255, 255, 110); g.circle(-2 * s, 2 * s, 2.2 * s); g.fill();
}
/** Whole tank in one Graphics (start screen picture). */
function drawTank(g: Graphics, s: number, body: string, dark: string, lw: number, deco: Deco = ''): void {
    drawTracks(g, s, 0, 0, lw);
    const keep = g;   // drawHull clears: draw the hull on top without clearing
    keep.lineJoin = Graphics.LineJoin.ROUND;
    const rr = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
        keep.fillColor = col(fill); keep.roundRect(x * s, y * s, w * s, h * s, r * s); keep.fill();
        keep.lineWidth = lw; keep.strokeColor = col(INK); keep.roundRect(x * s, y * s, w * s, h * s, r * s); keep.stroke();
    };
    rr(-10, -14, 20, 28, 6, body);
    drawDeco(keep, s, deco);
    rr(-2.6, 4, 5.2, 20, 2, dark);
    keep.fillColor = col(body); keep.circle(0, 0, 7.5 * s); keep.fill();
    keep.lineWidth = lw; keep.strokeColor = col(INK); keep.circle(0, 0, 7.5 * s); keep.stroke();
}

/** Wooden crate with the item's emblem (canvas "Máu và vật phẩm"), 34 drawing units wide. */
function drawCrate(g: Graphics, kind: ItemKind, s: number, lw: number): void {
    g.clear();
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    const box = (x: number, y: number, w: number, h: number, r: number, fill: string, stroke: boolean) => {
        g.fillColor = col(fill); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.fill();
        if (stroke) { g.lineWidth = lw; g.strokeColor = col(INK); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.stroke(); }
    };
    box(-17, -17, 34, 34, 5, '#C98A4B', true);
    g.lineWidth = Math.max(1, 2 * s); g.strokeColor = col('#8E5A2B');
    g.moveTo(-17 * s, -9 * s); g.lineTo(17 * s, -9 * s); g.moveTo(-17 * s, 9 * s); g.lineTo(17 * s, 9 * s); g.stroke();
    box(-12, -12, 24, 24, 5, '#F4E3C2', true);
    g.lineWidth = Math.max(1, 1.8 * s); g.strokeColor = col(INK);
    if (kind === 'heal') {
        g.fillColor = col(GREEN);
        g.moveTo(-2 * s, 7 * s); g.lineTo(2 * s, 7 * s); g.lineTo(2 * s, 2 * s); g.lineTo(7 * s, 2 * s); g.lineTo(7 * s, -2 * s); g.lineTo(2 * s, -2 * s);
        g.lineTo(2 * s, -7 * s); g.lineTo(-2 * s, -7 * s); g.lineTo(-2 * s, -2 * s); g.lineTo(-7 * s, -2 * s); g.lineTo(-7 * s, 2 * s); g.lineTo(-2 * s, 2 * s); g.close();
        g.fill();
        g.moveTo(-2 * s, 7 * s); g.lineTo(2 * s, 7 * s); g.lineTo(2 * s, 2 * s); g.lineTo(7 * s, 2 * s); g.lineTo(7 * s, -2 * s); g.lineTo(2 * s, -2 * s);
        g.lineTo(2 * s, -7 * s); g.lineTo(-2 * s, -7 * s); g.lineTo(-2 * s, -2 * s); g.lineTo(-7 * s, -2 * s); g.lineTo(-7 * s, 2 * s); g.lineTo(-2 * s, 2 * s); g.close();
        g.stroke();
    } else if (kind === 'shield') {
        const pts: [number, number][] = [[0, 9], [8, 6], [8, 1], [5, -5], [0, -9], [-5, -5], [-8, 1], [-8, 6]];
        g.fillColor = col(SHIELD);
        pts.forEach(([x, y], i) => { if (i) g.lineTo(x * s, y * s); else g.moveTo(x * s, y * s); }); g.close(); g.fill();
        pts.forEach(([x, y], i) => { if (i) g.lineTo(x * s, y * s); else g.moveTo(x * s, y * s); }); g.close(); g.stroke();
    } else if (kind === 'lamp') {
        // floodlight: lamp head + light cone
        g.fillColor = col('#FFE27A');
        g.moveTo(-8 * s, -1 * s); g.lineTo(8 * s, -1 * s); g.lineTo(14 * s, -10 * s); g.lineTo(-14 * s, -10 * s); g.close(); g.fill();
        g.fillColor = col(CREAM);
        g.moveTo(-3 * s, 9 * s); g.lineTo(3 * s, 9 * s); g.lineTo(5 * s, 3 * s); g.lineTo(-5 * s, 3 * s); g.close(); g.fill();
        g.moveTo(-3 * s, 9 * s); g.lineTo(3 * s, 9 * s); g.lineTo(5 * s, 3 * s); g.lineTo(-5 * s, 3 * s); g.close(); g.stroke();
        g.moveTo(-8 * s, -1 * s); g.lineTo(8 * s, -1 * s); g.lineTo(14 * s, -10 * s); g.lineTo(-14 * s, -10 * s); g.close(); g.stroke();
    } else if (kind === 'radar') {
        g.fillColor = col('#1F3A2A'); g.circle(0, 0, 8.5 * s); g.fill(); g.circle(0, 0, 8.5 * s); g.stroke();
        g.lineWidth = Math.max(1, 1.3 * s); g.strokeColor = col('#7BE495'); g.circle(0, 0, 4.5 * s); g.stroke();
        g.lineWidth = Math.max(1, 2 * s); g.moveTo(0, 0); g.lineTo(6 * s, 6 * s); g.stroke();
        g.fillColor = col(SHOT_E); g.circle(-4 * s, -3 * s, 1.8 * s); g.fill();
    } else {
        for (const [x, y] of [[0, 5], [-6, -4], [6, -4]]) {
            g.fillColor = col(SHOT_P); g.circle(x * s, y * s, 3.4 * s); g.fill();
            g.circle(x * s, y * s, 3.4 * s); g.stroke();
        }
    }
}

// ---------------------------------------------------------------- game objects

interface Tank {
    x: number; y: number; h: number; node: Node; op: UIOpacity;
    tracks: Graphics; hull: Graphics; s: number; lw: number;
    pl: number; pr: number;       // track roll (drawing units)
    lx: number; ly: number; lh: number;   // position last frame (track animation)
    body: string; dark: string;
}
interface Enemy extends Tank {
    kind: EnemyKind; spec: EnemySpec; hp: number; chase: boolean; alive: boolean;
    tr: number; tc: number;       // cell it drives to
    pr: number; pc: number;       // cell it came from
    hunt: number;                 // patrol tank: seconds left of hunting after losing sight
    react: number;                // seconds left before it starts the warning
    warnT: number;                // >0: warning shown, fires at 0
    reload: number;
    aimH: number;                 // heading of the coming shot (jitter included)
    seen: boolean;
    reloadMul: number;
    stun: number;                 // >0: just hit, stands still (armoured tank)
    inv: number;                  // >0: cannot be hit again yet (one shot = one hit)
}
interface Item { kind: ItemKind; x: number; y: number; node: Node; alive: boolean }
interface Shot {
    volley: number;
    x: number; y: number; vx: number; vy: number; mine: boolean; from: Enemy | null;
    bounces: number; age: number; alive: boolean; pts: { x: number; y: number }[];
}
type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

/** Drives TangMeCung.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game16TangMeCungTicker')
export class Game16TangMeCungTicker extends Component {
    owner: TangMeCung | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

export class TangMeCung implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game16TangMeCungTicker;
    private readonly audio: AudioSource;
    private readonly musicAudio: AudioSource;
    private musicOn: boolean;
    private musicPlaying = false;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly cfg = {
        maze: devNum('tmMaze', 1, 1, 99),
        enemies: devNum('tmEnemies', 0, 0, 8),
        god: devNum('tmGod', 0, 0, 1) > 0,
        double: devStr('tmFire', ['double', 'tap']) === 'double',
        bg: devStr('tmBg', THEME_IDS) as ThemeId | null,
        fog: devStr('tmFog', ['0', '1']),
        skin: devStr('tmSkin', SKIN_IDS) as SkinId | null,
    };

    // layout (design px, root space)
    private top = 0; private bottom = 0;
    private rowY = 0;             // second HUD row (maze type, enemies left): below Core's pause button
    private ctrlTop = 0;          // top of the control strip (stick + fire button)
    private mazeMidY = 0; private mazeMaxW = 0; private mazeMaxH = 0;

    // nodes
    private mazeRoot!: Node;
    private floorG!: Graphics;
    private splatG!: Graphics;
    private wallG!: Graphics;
    private gateNode: Node | null = null;
    private tankLayer!: Node;
    private dynG!: Graphics;       // shots + enemy warnings, redrawn every frame
    private trailG!: Graphics;
    private trailOp!: UIOpacity;
    private fxLayer!: Node;
    private boomLayer!: Node;
    private hud!: Node;
    private hudOp!: UIOpacity;
    private mazeLabel!: Label;
    private scoreLabel!: Label;
    private hpG!: Graphics;
    private hpLabel!: Label;
    private hpOp!: UIOpacity;
    private enemyIconsG!: Graphics;
    private stickBase!: Node;
    private stickOp!: UIOpacity;
    private knob!: Node;
    private ammoG!: Graphics;
    private touches = new Map<number, { t: number; x: number; y: number; moved: boolean }>();
    private lastTap = -1;
    private stickShown = false;
    private overlay: Node | null = null;

    // maze state
    private maze: Maze | null = null;
    private segs: Seg[] = [];
    private cs = 40;               // cell size
    private x0 = 0; private y0 = 0;   // top-left corner of the maze
    private rt = 12;               // tank radius
    private wr = 3;                // half wall thickness
    private distMap: number[][] = [];
    private distT = 0;
    private gateOpen = false;
    private gateT = 0;             // seconds left before the open gate shuts
    private gateDist: number[][] = [];   // steps to the gate cell (arrow guide)
    private waves = 0;
    private theme: ThemeId = 'sand';
    private skin: SkinId = 'vang';
    private bricks = new Map<string, Brick>();
    private brickG!: Graphics;
    private chain = 0; private lastKillT = -99;
    private items: Item[] = [];
    private itemLayer!: Node;
    private shieldT = 0;
    private lampT = 0;
    private radarT = 0;
    private fogOn = false;
    private fogA: number[][] = [];     // darkness per cell, 1 = dark, 0 = lit
    private fogLit: boolean[][] = [];  // lit for good
    private fogDirty = true;
    private fogG!: Graphics;
    private tripleN = 0;
    private volley = 0;
    private chipNode!: Node;
    private gateChipNode!: Node;
    private shownChip = '';
    private pickups = 0;

    // round state
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private mazeNo = 1;
    private player: Tank | null = null;
    private enemies: Enemy[] = [];
    private shots: Shot[] = [];
    private hp = T.hpMax;
    private invT = 0;
    private fireCd = 0;
    private introT = 0;
    private crashT = 0;
    private playT = 0;
    private points = 0;
    private kills = 0;
    private mazesDone = 0;
    private shotsFired = 0;
    private selfHits = 0;
    private hurtThisMaze = false;
    private lastHitSelf = false;
    private lastHitName = '';
    private bounceFlip = false;
    private bounceCd = 0;
    private joyId: number | null = null;
    private target = 0;            // heading asked by the stick
    private drive = 0;             // 0..1 stick strength
    private keys = { l: false, r: false, u: false, d: false };
    private lastOutcome: RoundOutcome | null = null;
    private shown = { score: -1, hp: -1, enemies: -1, enemiesPrev: 99, ammo: -1, low: false };

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        this.sfxOn = ctx.audio.sfx;
        this.musicOn = ctx.audio.music;
        this.audio = ctx.root.addComponent(AudioSource);
        const mn = new Node('musicAudio');
        ctx.root.addChild(mn);
        this.musicAudio = mn.addComponent(AudioSource);
        this.musicAudio.loop = true;
        this.musicAudio.playOnAwake = false;
        this.musicAudio.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game16TangMeCungTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            if (this.phase === 'loading') this.toStart();
        });
    }
    pause(): void { this.paused = true; this.releaseStick(); this.updateMusic(); }
    resume(): void { this.paused = false; this.releaseStick(); this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
        this.updateMusic();
    }
    onAudioChanged(a: AudioState): void { this.sfxOn = a.sfx; this.musicOn = a.music; this.updateMusic(); }
    onLanguageChanged(_lang?: string): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'tutorial') this.showTutorial();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.refreshHudTexts();
    }
    destroy(): void {
        this.ticker.owner = null;
        this.musicAudio.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        // the music loads on its own (bigger file): it starts as soon as it arrives
        b.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.musicAudio.isValid) return;
            this.musicAudio.clip = c;
            this.updateMusic();
        });
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => undefined);
    }
    /** Music plays on the start / how-to screens and during a round; stops when paused, on the result screen, when switched off. */
    private updateMusic(): void {
        const want = this.musicOn && !this.paused && !!this.musicAudio.clip
            && (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'playing');
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.musicAudio.play(); else this.musicAudio.pause();
    }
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

    private buildScene(): void {
        const { W, H, U } = this;
        const root = this.ctx.root;
        const ins = this.ctx.safeInsets;
        this.top = H / 2 - ins.top;
        this.bottom = -H / 2 + ins.bottom;
        this.ctrlTop = this.bottom + 58 * U;   // only hints + ammo now (user 2026-12-17: tap to fire, drag anywhere)
        this.rowY = Math.min(this.top - 80 * U, H / 2 - this.ctx.reservedTopLeft.height - 12 * U);
        const mazeTop = this.rowY - 14 * U;
        const mazeBottom = this.ctrlTop + 8 * U;
        this.mazeMidY = (mazeTop + mazeBottom) / 2;
        this.mazeMaxW = W - 16 * U;
        this.mazeMaxH = mazeTop - mazeBottom;

        const bg = makeNode('bg', root, W, H).addComponent(Graphics);
        bg.fillColor = col(DARK); bg.rect(-W / 2, -H / 2, W, H); bg.fill();

        this.mazeRoot = makeNode('maze', root, W, H);
        this.floorG = makeNode('floor', this.mazeRoot, W, H).addComponent(Graphics);
        this.splatG = makeNode('splats', this.mazeRoot, W, H).addComponent(Graphics);
        this.wallG = makeNode('walls', this.mazeRoot, W, H).addComponent(Graphics);
        this.brickG = makeNode('bricks', this.mazeRoot, W, H).addComponent(Graphics);
        this.itemLayer = makeNode('items', this.mazeRoot, W, H);
        this.tankLayer = makeNode('tanks', this.mazeRoot, W, H);
        this.fogG = makeNode('fog', this.mazeRoot, W, H).addComponent(Graphics);
        const trailN = makeNode('trail', this.mazeRoot, W, H);
        this.trailG = trailN.addComponent(Graphics);
        this.trailOp = trailN.addComponent(UIOpacity); this.trailOp.opacity = 0;
        this.dynG = makeNode('dyn', this.mazeRoot, W, H).addComponent(Graphics);
        this.boomLayer = makeNode('boom', this.mazeRoot, W, H);
        this.fxLayer = makeNode('fx', root, W, H);

        // touch: the right part of the control strip drives the stick (appears where the finger lands); user 2026-12-17: drive right, fire left
        const touch = makeNode('touch', root, W, H);
        const ut = touch.getComponent(UITransform)!;
        const local = (e: EventTouch): Vec3 => {
            const p = e.getUILocation();
            return ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        };
        // drag anywhere = floating stick (appears once the finger moves); quick tap anywhere = fire
        // (user 2026-12-17: the stick + fire button was hard to use). A second finger can tap while the first drives.
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.phase !== 'playing') return;
            const first = !!this.waitN;
            if (first) { if (this.paused) return; this.endWait(); }
            const p = local(e);
            // t = 0: the starting tap does not fire, the same finger can go on driving
            this.touches.set(e.getID(), { t: first ? 0 : Date.now(), x: p.x, y: p.y, moved: false });
            if (this.joyId === null) {
                this.joyId = e.getID();
                this.stickShown = false;
                this.stickBase.setPosition(p.x, p.y);
            }
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            const rec = this.touches.get(e.getID());
            if (!rec) return;
            const p = local(e);
            const d = Math.hypot(p.x - rec.x, p.y - rec.y);
            if (d > T.tapMove * U) rec.moved = true;
            if (e.getID() !== this.joyId) return;
            if (!this.stickShown && d > T.stickShow * U) {
                this.stickShown = true;
                const R = T.stickR * U;
                // keep the whole stick on screen
                this.stickBase.setPosition(clamp(rec.x, -W / 2 + R, W / 2 - R), clamp(rec.y, this.bottom + R, this.top - R));
                this.stickOp.opacity = 255;
            }
            if (this.stickShown) this.moveStick(p);
        });
        const up = (e: EventTouch) => {
            const id = e.getID();
            const rec = this.touches.get(id);
            this.touches.delete(id);
            if (id === this.joyId) this.releaseStick();
            if (rec && !rec.moved && (Date.now() - rec.t) / 1000 < T.tapTime) this.onTap();
        };
        touch.on(Node.EventType.TOUCH_END, up);
        touch.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => {
            this.touches.delete(e.getID());
            if (e.getID() === this.joyId) this.releaseStick();
        });
        this.buildHud();
    }


    /** HUD (canvas "Màn chơi"): pause corner left empty, "MÊ CUNG n" centre, score + HP right; bottom strip: hints + ammo. The stick appears where a finger drags. */
    private buildHud(): void {
        const { W, U } = this;
        const ins = this.ctx.safeInsets;
        this.hud = makeNode('hud', this.ctx.root, W, this.H);
        this.hudOp = this.hud.addComponent(UIOpacity);
        const top = this.top;
        // enemies left: number + one tank icon, top centre (user 2026-12-17: replaces "MÊ CUNG n" and the row of small icons)
        this.mazeLabel = makeText(this.hud, '', Math.round(32 * U), CREAM, 0, 'display');
        this.mazeLabel.overflow = Label.Overflow.NONE;
        this.mazeLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.mazeLabel.node.setPosition(-12 * U, top - 32 * U);
        this.scoreLabel = makeText(this.hud, '0', Math.round(30 * U), YEL, 0, 'display');
        this.scoreLabel.horizontalAlign = HorizontalTextAlignment.RIGHT;
        this.scoreLabel.overflow = Label.Overflow.NONE;
        this.scoreLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.scoreLabel.node.setPosition(W / 2 - ins.right - 16 * U, top - 26 * U);
        // HP bar: 4 segments × 25 (canvas "Máu và vật phẩm")
        const hpN = makeNode('hp', this.hud, 150 * U, 20 * U);
        hpN.setPosition(W / 2 - ins.right - 16 * U, top - 56 * U);
        this.hpG = hpN.addComponent(Graphics);
        this.hpOp = hpN.addComponent(UIOpacity);
        this.hpLabel = makeText(hpN, '', Math.round(12 * U), CREAM, 0, 'bold');
        this.hpLabel.node.setPosition(-10 * U, 0);
        // second row: maze type left, enemies left (icons) right
        this.chipNode = makeNode('chips', this.hud, W, 24 * U);
        // gate countdown: left of the gate (the gate is always top centre), on the row just above the maze (user 2026-12-19)
        this.gateChipNode = makeNode('gateChip', this.hud, 140 * U, 24 * U);
        this.gateChipNode.setPosition(-W / 2 + ins.left + 16 * U + 68 * U, this.rowY + 2 * U);
        this.enemyIconsG = makeNode('enemyIcon', this.hud, 40 * U, 30 * U).addComponent(Graphics);
        this.enemyIconsG.node.setPosition(12 * U, top - 32 * U);
        // stick
        this.stickBase = makeNode('stick', this.hud, 140 * U, 140 * U);
        this.stickOp = this.stickBase.addComponent(UIOpacity); this.stickOp.opacity = 0;
        const sg = this.stickBase.addComponent(Graphics);
        sg.fillColor = new Color(255, 246, 226, 20); sg.circle(0, 0, T.stickR * U); sg.fill();
        sg.lineWidth = 3 * U; sg.strokeColor = new Color(255, 246, 226, 90); sg.circle(0, 0, T.stickR * U); sg.stroke();
        this.knob = makeNode('knob', this.stickBase, 60 * U, 60 * U);
        const kg = this.knob.addComponent(Graphics);
        kg.fillColor = col(INK); kg.circle(0, -4 * U, T.knobR * U); kg.fill();
        kg.fillColor = col(CREAM); kg.circle(0, 0, T.knobR * U); kg.fill();
        kg.lineWidth = 3 * U; kg.strokeColor = col(INK); kg.circle(0, 0, T.knobR * U); kg.stroke();
        this.stickOp.opacity = 0;
        // bottom strip: "drag anywhere to drive" (left) · ammo (centre) · "quick tap to fire" (right)
        const hy = this.bottom + 26 * U;
        this.ammoG = makeNode('ammo', this.hud, 60 * U, 20 * U).addComponent(Graphics);
        // bottom strip (user 2026-12-19: no hint texts): ammo pips at the very bottom, item / gate chips just above (away from the gate arrows)
        this.ammoG.node.setPosition(0, hy - 10 * U);
        this.chipNode.setPosition(0, hy + 16 * U);
        this.refreshHudTexts();
    }

    private refreshHudTexts(): void {
        if (!this.hud) return;
        this.shown.hp = -1;
        this.updateHud();
    }

    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, vol);
    }

    // ---------------------------------------------------------------- round / maze setup

    private newRound(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.fxLayer.destroyAllChildren();
        this.mazeNo = this.cfg.maze;
        this.skin = this.cfg.skin ?? this.savedSkin();   // the one the player picked, kept for every round (user 2026-12-25; was random)
        this.theme = this.cfg.bg ?? THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)];
        this.hp = T.hpMax; this.invT = 0; this.fireCd = 0;
        this.shieldT = 0; this.tripleN = 0; this.pickups = 0; this.waves = 0; this.lampT = 0; this.radarT = 0;
        this.playT = 0; this.points = 0; this.kills = 0; this.mazesDone = 0; this.shotsFired = 0; this.selfHits = 0;
        this.crashT = 0; this.lastHitSelf = false; this.lastHitName = '';
        this.releaseStick();
        this.buildMaze();
    }

    private buildMaze(): void {
        const g = gridFor(this.mazeNo);
        const m = makeMaze(g.cols, g.rows, g.loops);
        this.maze = m;
        const U = this.U;
        this.cs = Math.floor(Math.min(this.mazeMaxW / m.cols, this.mazeMaxH / m.rows));
        const cs = this.cs;
        this.x0 = -m.cols * cs / 2;
        this.y0 = this.mazeMidY + m.rows * cs / 2;
        this.rt = cs * T.tankK / 2;
        this.wr = Math.max(3 * U, cs * 0.075);
        this.gateOpen = false; this.gateT = 0;
        this.hurtThisMaze = false;
        this.chain = 0; this.lastKillT = -99;
        this.bricks = new Map();
        if (mazeTypeFor(this.mazeNo) === 'brick') {
            const inner: Brick[] = [];
            for (let r = 1; r < m.rows; r++) for (let c = 0; c < m.cols; c++) if (m.h[r][c]) inner.push({ hz: true, r, c, hp: BRICK_HP });
            for (let r = 0; r < m.rows; r++) for (let c = 1; c < m.cols; c++) if (m.v[r][c]) inner.push({ hz: false, r, c, hp: BRICK_HP });
            shuffle(inner).slice(0, Math.max(3, Math.round(inner.length * BRICK_SHARE)))
                .forEach((b) => this.bricks.set(`${b.hz ? 'h' : 'v'}${b.r}_${b.c}`, b));
        }
        this.rebuildSegs();
        this.drawMaze();
        this.splatG.clear();
        this.trailG.clear(); this.trailOp.opacity = 0;
        this.dynG.clear();
        this.boomLayer.destroyAllChildren();
        this.shots = [];
        this.tankLayer.destroyAllChildren();
        this.enemies = [];
        // player: bottom row, middle column, facing up
        const sr = m.rows - 1, sc = Math.floor(m.cols / 2);
        const p = this.cellXY(sr, sc);
        const sk = SKINS[this.skin];
        this.player = this.makeTank(p.x, p.y, 0, sk.body, sk.dark, 1, true, sk.deco);
        this.target = 0;
        this.spawnEnemies(sr, sc);
        this.itemLayer.destroyAllChildren();
        this.items = [];
        this.placeItems(sr, sc);
        this.initFog(sr, sc);
        this.distMap = bfs(m, sr, sc); this.distT = 0;
        this.introT = T.intro;
        this.shown.enemies = -1; this.shown.enemiesPrev = 99;
        this.refreshHudTexts();
    }

    private rebuildSegs(): void {
        const m = this.maze!, cs = this.cs, x0 = this.x0, y0 = this.y0;
        this.segs = [];
        for (let r = 0; r <= m.rows; r++) for (let c = 0; c < m.cols; c++) {
            if (!m.h[r][c]) continue;
            const gate = r === 0 && c === m.gateCol;
            if (gate && this.gateOpen) continue;
            this.segs.push({ ax: x0 + c * cs, ay: y0 - r * cs, bx: x0 + (c + 1) * cs, by: y0 - r * cs, gate, brick: this.bricks.get(`h${r}_${c}`) ?? null });
        }
        for (let r = 0; r < m.rows; r++) for (let c = 0; c <= m.cols; c++) {
            if (!m.v[r][c]) continue;
            this.segs.push({ ax: x0 + c * cs, ay: y0 - r * cs, bx: x0 + c * cs, by: y0 - (r + 1) * cs, gate: false, brick: this.bricks.get(`v${r}_${c}`) ?? null });
        }
    }

    private drawMaze(): void {
        const m = this.maze!, cs = this.cs, x0 = this.x0, y0 = this.y0, U = this.U;
        const w = m.cols * cs, h = m.rows * cs;
        const f = this.floorG;
        f.clear();
        f.fillColor = col('#151A0F'); f.roundRect(x0 - 3 * U, y0 - h - 9 * U, w + 6 * U, h + 12 * U, 10 * U); f.fill();
        const th = THEMES[this.theme];
        f.fillColor = col(th.floor); f.rect(x0, y0 - h, w, h); f.fill();
        f.lineWidth = Math.max(1, U); f.strokeColor = col(th.grid);
        const step = cs / 2;
        for (let x = x0 + step; x < x0 + w - 1; x += step) { f.moveTo(x, y0); f.lineTo(x, y0 - h); }
        for (let y = y0 - step; y > y0 - h + 1; y -= step) { f.moveTo(x0, y); f.lineTo(x0 + w, y); }
        f.stroke();
        this.drawFloorDecor(f, x0, y0, w, h);
        const g = this.wallG;
        g.clear();
        g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        const walls = this.segs.filter((s) => !s.gate && !s.brick);
        const wr = this.wr;
        if (th.kind === 'container') {
            // containers: square ends, one colour each, ribs across
            g.lineCap = Graphics.LineCap.SQUARE;
            g.lineWidth = wr * 2 + 4 * U; g.strokeColor = col(INK);
            for (const s of walls) { g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); }
            g.stroke();
            walls.forEach((s, i) => {
                const hz = s.ay === s.by;
                const x = Math.min(s.ax, s.bx), y = Math.min(s.ay, s.by), L = hz ? Math.abs(s.bx - s.ax) : Math.abs(s.by - s.ay);
                g.fillColor = col(CONTAINERS[(i * 7 + 3) % CONTAINERS.length]);
                if (hz) g.rect(x + U, y - wr, L - 2 * U, wr * 2); else g.rect(x - wr, y + U, wr * 2, L - 2 * U);
                g.fill();
            });
            g.lineWidth = Math.max(1, 1.2 * U); g.strokeColor = new Color(30, 36, 22, 90);
            for (const s of walls) {
                const hz = s.ay === s.by, L = hz ? Math.abs(s.bx - s.ax) : Math.abs(s.by - s.ay);
                for (let t = 6 * U; t < L - 4 * U; t += 7 * U) {
                    if (hz) { const x = Math.min(s.ax, s.bx) + t; g.moveTo(x, s.ay - wr * 0.7); g.lineTo(x, s.ay + wr * 0.7); }
                    else { const y = Math.min(s.ay, s.by) + t; g.moveTo(s.ax - wr * 0.7, y); g.lineTo(s.ax + wr * 0.7, y); }
                }
            }
            g.stroke();
        } else {
            const pass = (lw: number, c: string) => {
                g.lineWidth = lw; g.strokeColor = col(c);
                for (const s of walls) { g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); }
                g.stroke();
            };
            pass(wr * 2 + 4 * U, INK);
            pass(wr * 2, th.wall);
            if (th.kind === 'hedge') {
                // leafy bumps along the hedge
                g.fillColor = col(th.hi);
                for (const s of walls) {
                    const hz = s.ay === s.by, L = hz ? Math.abs(s.bx - s.ax) : Math.abs(s.by - s.ay);
                    for (let t = wr; t < L; t += wr * 1.7) {
                        const x = hz ? Math.min(s.ax, s.bx) + t : s.ax + wr * 0.25, y = hz ? s.ay + wr * 0.25 : Math.min(s.ay, s.by) + t;
                        g.circle(x, y, wr * 0.45); g.fill();
                    }
                }
            } else {
                // highlight line (concrete) / snow cap (snow)
                g.lineWidth = th.kind === 'snow' ? Math.max(1.5, wr * 0.8) : Math.max(1, 1.5 * U); g.strokeColor = col(th.hi);
                const off = th.kind === 'snow' ? 0.35 : 0.45;
                for (const s of walls) {
                    if (s.ay === s.by) { g.moveTo(s.ax + wr * 0.6, s.ay + wr * off); g.lineTo(s.bx - wr * 0.6, s.by + wr * off); }
                    else { g.moveTo(s.ax - wr * off, s.ay - wr * 0.6); g.lineTo(s.bx - wr * off, s.by + wr * 0.6); }
                }
                g.stroke();
            }
        }
        this.drawBricks();
        // gate: yellow / black striped bar in the top wall
        this.gateNode?.destroy();
        const gw = cs - 2 * this.wr, gh = this.wr * 2 + 4 * U;
        const gn = makeNode('gate', this.mazeRoot, gw, gh);
        gn.setPosition(x0 + (m.gateCol + 0.5) * cs, y0);
        const gg = gn.addComponent(Graphics);
        gg.fillColor = col(YEL); gg.rect(-gw / 2, -gh / 2, gw, gh); gg.fill();
        gg.lineWidth = Math.max(2, gh * 0.28); gg.strokeColor = col(INK);
        for (let x = -gw / 2 + gh * 0.3; x + gh * 0.7 < gw / 2; x += gh * 0.9) { gg.moveTo(x, -gh / 2); gg.lineTo(x + gh * 0.7, gh / 2); }
        gg.stroke();
        gg.lineWidth = 2.5 * U; gg.rect(-gw / 2, -gh / 2, gw, gh); gg.stroke();
        gn.addComponent(UIOpacity);
        this.gateNode = gn;
        // keep the gate under the tanks
        gn.setSiblingIndex(this.wallG.node.getSiblingIndex() + 1);
    }

    /** Brick walls (canvas "3 kiểu mê cung"): red bricks, mortar, crack after the first hit. */
    private drawBricks(): void {
        const g = this.brickG, U = this.U, wr = this.wr, cs = this.cs;
        g.clear();
        g.lineJoin = Graphics.LineJoin.ROUND;
        for (const s of this.segs) {
            const b = s.brick;
            if (!b) continue;
            const hz = s.ay === s.by;
            const x = Math.min(s.ax, s.bx), y = Math.min(s.ay, s.by);
            const L = cs, th = wr * 2 + 2 * U;
            const rx = hz ? x - wr * 0.3 : x - th / 2, ry = hz ? y - th / 2 : y - wr * 0.3, rw = hz ? L + wr * 0.6 : th, rh = hz ? th : L + wr * 0.6;
            g.fillColor = col('#B5563A'); g.roundRect(rx, ry, rw, rh, 2 * U); g.fill();
            // mortar: middle line + staggered joints
            g.lineWidth = Math.max(1, 1.2 * U); g.strokeColor = col('#7E3523');
            const n = Math.max(2, Math.round(L / (13 * U)));
            if (hz) {
                g.moveTo(rx, y); g.lineTo(rx + rw, y);
                for (let i = 1; i < n; i++) { const jx = rx + rw * i / n; g.moveTo(jx, y); g.lineTo(jx, ry + rh); }
                for (let i = 0; i < n; i++) { const jx = rx + rw * (i + 0.5) / n; g.moveTo(jx, ry); g.lineTo(jx, y); }
            } else {
                g.moveTo(x, ry); g.lineTo(x, ry + rh);
                for (let i = 1; i < n; i++) { const jy = ry + rh * i / n; g.moveTo(rx, jy); g.lineTo(x, jy); }
                for (let i = 0; i < n; i++) { const jy = ry + rh * (i + 0.5) / n; g.moveTo(x, jy); g.lineTo(rx + rw, jy); }
            }
            g.stroke();
            if (b.hp < BRICK_HP) {
                // crack
                const cx = x + (hz ? L / 2 : 0), cy = y + (hz ? 0 : L / 2);
                g.lineWidth = Math.max(1.5, 2 * U); g.strokeColor = col(INK);
                g.moveTo(cx - th * 0.3, cy + th * 0.5); g.lineTo(cx + th * 0.1, cy + th * 0.1); g.lineTo(cx - th * 0.15, cy - th * 0.1); g.lineTo(cx + th * 0.25, cy - th * 0.5);
                g.stroke();
            }
            g.lineWidth = Math.max(1.5, 2.4 * U); g.strokeColor = col(INK); g.roundRect(rx, ry, rw, rh, 2 * U); g.stroke();
        }
    }

    /** A shot hit a brick wall: crack, then it falls into rubble and the way is open (for enemies too). The shot is used up. */
    private hitBrick(s: Seg): void {
        const b = s.brick!;
        b.hp--;
        const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
        if (b.hp > 0) { this.play('brick', 0.6); this.puff(mx, my); this.drawBricks(); return; }
        const m = this.maze!;
        if (b.hz) m.h[b.r][b.c] = false; else m.v[b.r][b.c] = false;
        this.bricks.delete(`${b.hz ? 'h' : 'v'}${b.r}_${b.c}`);
        this.rebuildSegs();
        this.drawBricks();
        this.distT = 0;   // paths changed
        if (this.gateOpen) this.gateDist = bfs(m, 0, m.gateCol);
        this.play('brick', 1);
        // rubble on the floor (can be driven over)
        const g = this.splatG, U = this.U;
        for (let i = 0; i < 7; i++) {
            const x = mx + (b.hz ? rnd(-0.45, 0.45) * this.cs : rnd(-0.25, 0.25) * this.cs);
            const y = my + (b.hz ? rnd(-0.25, 0.25) * this.cs : rnd(-0.45, 0.45) * this.cs);
            const w = rnd(4, 8) * U, h = rnd(3, 5) * U;
            g.fillColor = col('#B5563A'); g.rect(x - w / 2, y - h / 2, w, h); g.fill();
            g.lineWidth = Math.max(1, 1.2 * U); g.strokeColor = col(INK); g.rect(x - w / 2, y - h / 2, w, h); g.stroke();
        }
        this.puff(mx, my); this.puff(mx + 6 * U, my - 4 * U);
        this.shake(3 * U);
    }

    /** Small floor details per background (no gameplay effect yet: ice / tall grass / oil = later step). */
    private drawFloorDecor(f: Graphics, x0: number, y0: number, w: number, h: number): void {
        const U = this.U, cs = this.cs, kind = THEMES[this.theme].kind;
        const n = Math.round(w * h / (cs * cs) * 1.6);
        if (kind === 'snow') {
            f.fillColor = col('#FFFFFF');
            for (let i = 0; i < n; i++) { f.circle(x0 + Math.random() * w, y0 - Math.random() * h, rnd(1, 2.2) * U); f.fill(); }
        } else if (kind === 'hedge') {
            f.lineWidth = Math.max(1, 1.6 * U); f.strokeColor = col('#6C9440');
            for (let i = 0; i < n; i++) {
                const x = x0 + 6 * U + Math.random() * (w - 12 * U), y = y0 - 6 * U - Math.random() * (h - 12 * U);
                f.moveTo(x - 3 * U, y - 3 * U); f.lineTo(x - U, y + 3 * U); f.lineTo(x, y - 2 * U); f.lineTo(x + U, y + 3 * U); f.lineTo(x + 3 * U, y - 3 * U);
            }
            f.stroke();
        } else if (kind === 'container') {
            f.lineWidth = Math.max(2, 2.5 * U); f.strokeColor = new Color(232, 197, 71, 170);
            for (const c of [0, this.maze!.cols - 1]) {
                const x = x0 + (c + 0.5) * cs;
                for (let y = y0 - 6 * U; y > y0 - h + 6 * U; y -= 24 * U) { f.moveTo(x, y); f.lineTo(x, Math.max(y0 - h + 6 * U, y - 14 * U)); }
            }
            f.stroke();
        } else {
            f.fillColor = col('#CDB97E');
            for (let i = 0; i < n; i++) { f.circle(x0 + Math.random() * w, y0 - Math.random() * h, rnd(0.8, 1.4) * U); f.fill(); }
        }
    }

    private cellXY(r: number, c: number): { x: number; y: number } {
        return { x: this.x0 + (c + 0.5) * this.cs, y: this.y0 - (r + 0.5) * this.cs };
    }
    private cellOf(x: number, y: number): { r: number; c: number } {
        const m = this.maze!;
        return {
            r: clamp(Math.floor((this.y0 - y) / this.cs), 0, m.rows - 1),
            c: clamp(Math.floor((x - this.x0) / this.cs), 0, m.cols - 1),
        };
    }

    private makeTank(x: number, y: number, h: number, body: string, dark: string, size: number, player: boolean, deco: Deco = ''): Tank {
        const s = this.cs * T.tankK / 34 * size;
        const n = makeNode(player ? 'player' : 'enemy', this.tankLayer, 40 * s, 50 * s);
        if (player) {
            const glow = makeNode('glow', n, 0, 0).addComponent(Graphics);
            glow.fillColor = new Color(242, 194, 48, 60); glow.circle(0, 0, 25 * s); glow.fill();
        }
        const lw = Math.max(1.5, 2.4 * s);
        const tracks = makeNode('tracks', n, 40 * s, 50 * s).addComponent(Graphics);
        drawTracks(tracks, s, 0, 0, lw);
        const hull = makeNode('hull', n, 40 * s, 50 * s).addComponent(Graphics);
        drawHull(hull, s, body, dark, lw, deco);
        n.setPosition(x, y);
        n.angle = -h * 180 / Math.PI;
        const op = n.addComponent(UIOpacity);
        return { x, y, h, node: n, op, tracks, hull, s, lw, pl: 0, pr: 0, lx: x, ly: y, lh: h, body, dark };
    }

    private spawnEnemies(pr: number, pc: number): void {
        const m = this.maze!;
        const d = bfs(m, pr, pc);
        // enemies per maze (user 2026-12-19): 1 -> 2, 2–3 -> 5, 4–5 -> 6, 6–9 -> 8, 10+ -> random 9–11
        let count = this.mazeNo === 1 ? 2 : this.mazeNo <= 3 ? 5 : this.mazeNo <= 5 ? 6 : this.mazeNo <= 9 ? 8 : 9 + Math.floor(Math.random() * 3);
        if (this.cfg.enemies > 0) count = this.cfg.enemies;
        const p = this.cellXY(pr, pc);
        let cand: [number, number][] = [];
        for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
            if (d[r][c] < 4) continue;
            const q = this.cellXY(r, c);
            if (this.lineClear(p.x, p.y, q.x, q.y)) continue;   // not in sight at the start
            cand.push([r, c]);
        }
        if (cand.length < count) {   // tiny maze: relax
            cand = [];
            for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) if (d[r][c] >= 3) cand.push([r, c]);
        }
        shuffle(cand);
        // spread them: greedy pick, keep 2 cells apart when possible
        const picked: [number, number][] = [];
        for (const k of cand) {
            if (picked.length >= count) break;
            if (picked.some((q) => Math.abs(q[0] - k[0]) + Math.abs(q[1] - k[1]) < 2)) continue;
            picked.push(k);
        }
        for (const k of cand) { if (picked.length >= count) break; if (picked.indexOf(k) < 0) picked.push(k); }
        const kinds: EnemyKind[] = picked.map(() => 'thuong' as EnemyKind);
        // about 1 scout in 3 from maze 2 [Đề xuất]
        if (this.mazeNo >= 2) for (let i = 0; i < Math.max(1, Math.floor(kinds.length / 3)); i++) kinds[i] = 'trinhsat';
        // armoured tanks (user 2026-12-20): from maze 5, at most 2 per maze (1 in mazes 5–6, 2 from maze 7 [Đề xuất])
        const giapN = this.mazeNo < GIAP.from ? 0 : Math.min(GIAP.max, this.mazeNo < 7 ? 1 : 2);
        for (let i = 0; i < giapN && kinds.length - 1 - i >= 0; i++) kinds[kinds.length - 1 - i] = 'giap';
        shuffle(kinds);
        const chaseN = Math.floor(picked.length / 2);   // user 2026-12-17: half chase, half patrol (odd extra patrols)
        const modes = shuffle(picked.map((_, i) => i < chaseN));
        kinds.forEach((k, i) => { if (k === 'giap') modes[i] = true; });   // the armoured tank always chases
        const faster = Math.min(T.reloadFasterMax, (this.mazeNo - 1) * T.reloadFaster);
        picked.forEach(([r, c], i) => {
            const spec = ENEMIES[kinds[i]];
            const q = this.cellXY(r, c);
            const h = Math.floor(Math.random() * 4) * Math.PI / 2;
            const t = this.makeTank(q.x, q.y, h, spec.body, spec.dark, spec.size, false, spec.deco);
            const e: Enemy = {
                ...t, kind: kinds[i], spec, hp: spec.hp, chase: modes[i], alive: true,
                tr: r, tc: c, pr: r, pc: c, hunt: 0, react: T.react, warnT: 0,
                reload: rnd(0.4, 1.2) + spec.reload * (1 - faster) * 0.3, aimH: 0, seen: false, reloadMul: 1 - faster, stun: 0, inv: 0,
            };
            // drop-in
            t.op.opacity = 0;
            t.node.setScale(1.7, 1.7, 1);
            tween(t.node).delay(0.15 + i * 0.12).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'quadIn' }).start();
            tween(t.op).delay(0.15 + i * 0.12).to(0.25, { opacity: 255 }).start();
            this.enemies.push(e);
        });
    }

    private toStart(): void {
        this.newRound();
        this.phase = 'start';
        this.showStart();
        this.updateMusic();
    }
    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, -this.H * 0.42);      // under the maze, so it can be studied
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(30, 36, 22, 235); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(YEL); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(28 * U), YEL, 0, 'display');
        this.waitL.node.setPosition(0, 15 * U);
        makeText(n, this.ctx.t('waitHint'), Math.round(14 * U), CREAM, 0, 'semi').node.setPosition(0, -24 * U);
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
        this.introT = 0;      // the wait screen was the moment to look at the maze
    }

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.hudOp.opacity = 255;
        this.phase = 'playing';
        this.updateMusic();
        this.showWait();
    }

    // ---------------------------------------------------------------- input

    private moveStick(p: Vec3): void {
        const b = this.stickBase.position, U = this.U;
        let dx = p.x - b.x, dy = p.y - b.y;
        const d = Math.hypot(dx, dy), R = T.stickR * U;
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        this.knob.setPosition(dx, dy);
        if (d > T.stickDead * U) { this.target = Math.atan2(dx, dy); this.drive = Math.min(1, d / (R * 0.6)); }
        else this.drive = 0;
    }
    private releaseStick(): void {
        this.joyId = null;
        this.drive = 0;
        if (!this.knob) return;
        this.knob.setPosition(0, 0);
        this.stickOp.opacity = 0;
        this.stickShown = false;
        this.keys = { l: false, r: false, u: false, d: false };
    }
    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        if (e.keyCode === KeyCode.SPACE) { this.fire(); return; }
        this.setKey(e.keyCode, true);
    }
    private onKeyUp(e: EventKeyboard): void { this.setKey(e.keyCode, false); }
    private setKey(c: KeyCode, on: boolean): void {
        if (c === KeyCode.KEY_A || c === KeyCode.ARROW_LEFT) this.keys.l = on;
        else if (c === KeyCode.KEY_D || c === KeyCode.ARROW_RIGHT) this.keys.r = on;
        else if (c === KeyCode.KEY_W || c === KeyCode.ARROW_UP) this.keys.u = on;
        else if (c === KeyCode.KEY_S || c === KeyCode.ARROW_DOWN) this.keys.d = on;
        else return;
        const x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), y = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
        if (x || y) { this.target = Math.atan2(x, y); this.drive = 1; }
        else if (this.joyId === null) this.drive = 0;
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        if (this.phase === 'crash') {
            this.crashT -= dt;
            this.stepShots(dt);
            this.drawDynamic();
            if (this.crashT <= 0) this.endRound();
            return;
        }
        if (this.phase !== 'playing') return;
        if (this.waitN) { this.pulseWait(dt); this.drawDynamic(); this.updateHud(); return; }
        this.playT += dt;
        if (this.introT > 0) {
            this.introT -= dt;
            this.drawDynamic();
            this.updateHud();
            return;
        }
        this.fireCd = Math.max(0, this.fireCd - dt);
        this.bounceCd = Math.max(0, this.bounceCd - dt);
        this.stepPlayer(dt);
        if (this.phase !== 'playing') return;   // left through the gate
        this.stepItems(dt);
        this.stepFog(dt);
        this.distT -= dt;
        if (this.distT <= 0 && this.player) {
            const c = this.cellOf(this.player.x, this.player.y);
            this.distMap = bfs(this.maze!, c.r, c.c);
            this.distT = 0.3;
        }
        this.stepGate(dt);
        this.stepEnemies(dt);
        this.stepShots(dt);
        if (this.invT > 0 && this.player) {
            this.invT -= dt;
            this.player.op.opacity = this.invT > 0 && Math.floor(this.invT * 10) % 2 === 0 ? 90 : 255;
        }
        this.drawDynamic();
        this.updateHud();
    }

    // ---------------------------------------------------------------- player

    private stepPlayer(dt: number): void {
        const p = this.player!, cs = this.cs;
        if (this.drive > 0) {
            const d = angDiff(this.target, p.h);
            const turn = T.playerTurn * dt;
            p.h += Math.abs(d) <= turn ? d : Math.sign(d) * turn;
            const ad = Math.abs(angDiff(this.target, p.h));
            // drives while it turns; only a sharp U-turn turns in place first
            const k = ad < 0.6 ? 1 : ad < 1.8 ? (1.8 - ad) / 1.2 : 0;
            const v = T.playerSpeed * cs * this.drive * k * dt;
            p.x += Math.sin(p.h) * v; p.y += Math.cos(p.h) * v;
        }
        this.pushOutWalls(p, this.rt);
        // enemy tanks are solid for the player
        for (const e of this.enemies) {
            if (!e.alive) continue;
            const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), min = this.rt * 1.7;
            if (d < min && d > 0.001) { p.x = e.x + dx / d * min; p.y = e.y + dy / d * min; }
        }
        this.pushOutWalls(p, this.rt);
        this.keepBarrelOut(p);
        p.node.setPosition(p.x, p.y);
        p.node.angle = -p.h * 180 / Math.PI;
        this.rollTracks(p);
        // out through the open gate
        if (this.gateOpen && p.y > this.y0 + this.rt * 0.6) this.nextMaze();
    }

    /** The barrel is longer than the hull's circle: push the tank back so the barrel tip stays out of the walls. */
    private keepBarrelOut(t: Tank): void {
        const tip = this.cs * T.tankK * 0.5 * (24 / 17);
        const lim = this.wr + 1.5 * this.U;
        for (let pass = 0; pass < 2; pass++) {
            const tx = t.x + Math.sin(t.h) * tip, ty = t.y + Math.cos(t.h) * tip;
            for (const s of this.segs) {
                const q = closest(tx, ty, s.ax, s.ay, s.bx, s.by);
                const dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy);
                if (d >= lim) continue;
                // which side of the wall is the tank on? push the whole tank that way
                const cq = closest(t.x, t.y, s.ax, s.ay, s.bx, s.by);
                const cx = t.x - cq.x, cy = t.y - cq.y, cd = Math.hypot(cx, cy) || 1;
                const nx = cx / cd, ny = cy / cd;
                const depth = lim - (dx * nx + dy * ny);
                if (depth > 0) { t.x += nx * depth; t.y += ny * depth; }
            }
        }
    }

    private pushOutWalls(t: { x: number; y: number }, r: number): void {
        const lim = r + this.wr;
        for (let pass = 0; pass < 2; pass++) {
            for (const s of this.segs) {
                const q = closest(t.x, t.y, s.ax, s.ay, s.bx, s.by);
                const dx = t.x - q.x, dy = t.y - q.y, d = Math.hypot(dx, dy);
                if (d < lim) {
                    if (d < 0.001) { t.y -= lim; continue; }
                    t.x = q.x + dx / d * lim; t.y = q.y + dy / d * lim;
                }
            }
        }
        // never leave the maze except through the open gate
        const m = this.maze!;
        const left = this.x0 + r, right = this.x0 + m.cols * this.cs - r, bottom = this.y0 - m.rows * this.cs + r;
        t.x = clamp(t.x, left, right);
        if (t.y < bottom) t.y = bottom;
        if (!this.gateOpen && t.y > this.y0 - r) t.y = this.y0 - r;
    }

    /** A quick tap anywhere: fire (or, with ?tmFire=double, fire on the second tap). */
    private onTap(): void {
        if (!this.cfg.double) { this.fire(); return; }
        const now = Date.now() / 1000;
        if (this.lastTap > 0 && now - this.lastTap < T.doubleTap) { this.lastTap = -1; this.fire(); }
        else this.lastTap = now;
    }

    private fire(): void {
        if (this.phase !== 'playing' || this.paused || this.introT > 0 || !this.player) return;
        if (this.fireCd > 0) return;
        // a triple shot counts as one of the 3 shots in the air
        const volleys = new Set(this.shots.filter((s) => s.alive && s.mine).map((s) => s.volley));
        if (volleys.size >= T.playerShots) return;
        const p = this.player;
        const tip = this.cs * T.tankK * 0.5 * (24 / 17);   // barrel tip (drawing unit 24 of a 17 half-length)
        const sp = T.shotSpeed * this.cs;
        const v = ++this.volley;
        const angles = this.tripleN > 0 ? [-ITEM.tripleSpread, 0, ITEM.tripleSpread] : [0];
        for (const da of angles) {
            const h = p.h + da * Math.PI / 180;
            const dx = Math.sin(h), dy = Math.cos(h);
            const s: Shot = {
                volley: v, x: p.x, y: p.y, vx: dx * sp, vy: dy * sp, mine: true, from: null,
                bounces: 0, age: 0, alive: true, pts: [],
            };
            s.pts.push({ x: s.x, y: s.y });
            this.launchShot(s, tip);
            if (s.alive) this.shots.push(s);
        }
        if (this.tripleN > 0) this.tripleN--;
        this.fireCd = T.fireCd;
        this.shotsFired++;
        this.play('shoot', 0.8);
        // recoil
        const n = p.node;
        tween(n).to(0.05, { scale: new Vec3(0.92, 0.92, 1) }).to(0.08, { scale: new Vec3(1, 1, 1) }).start();
    }

    // ---------------------------------------------------------------- items

    /** 1–2 boxes per maze, in dead ends far from the start first, never where an enemy stands. */
    private placeItems(sr: number, sc: number): void {
        const m = this.maze!;
        const d = bfs(m, sr, sc);
        const taken = new Set(this.enemies.map((e) => `${e.tr}_${e.tc}`));
        taken.add(`${sr}_${sc}`);
        const cells: { r: number; c: number; score: number }[] = [];
        for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
            if (taken.has(`${r}_${c}`) || d[r][c] < 2) continue;
            const dead = openNeighbours(m, r, c).length === 1;
            cells.push({ r, c, score: (dead ? 10 : 0) + Math.random() * 6 });
        }
        cells.sort((a, b) => b.score - a.score);
        const n = ITEM.perMaze[0] + Math.floor(Math.random() * (ITEM.perMaze[1] - ITEM.perMaze[0] + 1));
        for (const k of cells.slice(0, n)) {
            const q = this.cellXY(k.r, k.c);
            this.spawnItem(this.pickKind(), q.x, q.y);
        }
    }
    /** Repair more often when HP is low. */
    private pickKind(): ItemKind {
        const heal = this.hp < 50 ? 0.6 : 0.34;
        const r = Math.random();
        if (r < heal) return 'heal';
        const others: ItemKind[] = this.fogOn && this.fogLeft() ? ['shield', 'triple', 'lamp', 'radar'] : ['shield', 'triple'];
        return others[Math.floor((r - heal) / (1 - heal) * others.length) % others.length];
    }
    private spawnItem(kind: ItemKind, x: number, y: number): void {
        const s = this.cs * 0.48 / 34;
        const n = makeNode('item', this.itemLayer, 40 * s, 40 * s);
        n.setPosition(x, y);
        drawCrate(n.addComponent(Graphics), kind, s, Math.max(1.5, 2.4 * s));
        n.angle = rnd(-10, 10);
        n.setScale(0.2, 0.2, 1);
        tween(n).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.items.push({ kind, x, y, node: n, alive: true });
    }
    private stepItems(dt: number): void {
        const p = this.player!;
        if (this.shieldT > 0) this.shieldT = Math.max(0, this.shieldT - dt);
        if (this.lampT > 0) this.lampT = Math.max(0, this.lampT - dt);
        if (this.radarT > 0) this.radarT = Math.max(0, this.radarT - dt);
        for (const it of this.items) {
            if (!it.alive) continue;
            const k = 1 + 0.06 * Math.sin(this.playT * 5 + it.x);
            it.node.setScale(k, k, 1);
            if (Math.hypot(p.x - it.x, p.y - it.y) > this.rt + this.cs * 0.22) continue;
            it.alive = false;
            this.pickups++;
            this.play('pickup');
            const n = it.node;
            tween(n).to(0.15, { scale: new Vec3(1.5, 1.5, 1) }).call(() => { if (n.isValid) n.destroy(); }).start();
            if (it.kind === 'heal') {
                const add = Math.round(rnd(ITEM.heal[0], ITEM.heal[1]));
                this.hp = Math.min(T.hpMax, this.hp + add);
                this.floatText(this.ctx.t('plusHp', { n: add }), p.x, p.y + this.rt * 1.6, GREEN, 19);
            } else if (it.kind === 'shield') {
                this.shieldT = ITEM.shieldTime;
                this.floatText(this.ctx.t('itemShield'), p.x, p.y + this.rt * 1.6, SHIELD, 18);
            } else if (it.kind === 'lamp') {
                this.lampT = ITEM.lampTime;
                this.floatText(this.ctx.t('itemLamp'), p.x, p.y + this.rt * 1.6, '#FFE27A', 18);
            } else if (it.kind === 'radar') {
                this.radarT = ITEM.radarTime;
                this.floatText(this.ctx.t('itemRadar'), p.x, p.y + this.rt * 1.6, '#7BE495', 18);
            } else {
                this.tripleN = ITEM.tripleShots;
                this.floatText(this.ctx.t('itemTriple'), p.x, p.y + this.rt * 1.6, SHOT_P, 18);
            }
        }
        this.items = this.items.filter((i) => i.alive);
        this.updateChips();
    }
    /** Active item chips under the enemy count ("KHIÊN 7s", "ĐẠN BA ×5"). */
    private updateChips(): void {
        // [text, colour, width, icon]; shield: no countdown (user 2026-12-19), the blinking ring is enough
        const parts: [string, string, number, ItemKind | null][] = [];
        // triple shot: the item's crate icon + "×n" (user 2026-12-19)
        if (this.tripleN > 0) parts.push([`×${this.tripleN}`, CREAM, 64, 'triple']);
        const gateTxt = this.gateOpen && this.gateT > 0 ? this.ctx.t('chipGate', { n: Math.ceil(this.gateT) }) : '';
        const key = parts.map((q) => q[0]).join('|') + '#' + gateTxt + (this.gateT <= 3 ? 'r' : '');
        if (key === this.shownChip) return;
        this.shownChip = key;
        const U = this.U;
        this.gateChipNode.destroyAllChildren();
        if (gateTxt) {
            const w = 136 * U, h = 24 * U;
            const n = makeNode('chip', this.gateChipNode, w, h);
            const cg = n.addComponent(Graphics);
            cg.fillColor = col(INK); cg.roundRect(-w / 2 - 2 * U, -h / 2 - 2 * U, w + 4 * U, h + 4 * U, h / 2 + 2 * U); cg.fill();
            cg.fillColor = col(this.gateT <= 3 ? RED : YEL); cg.roundRect(-w / 2, -h / 2, w, h, h / 2); cg.fill();
            makeText(n, gateTxt, Math.round(12 * U), INK, 0, 'bold');
        }
        this.chipNode.destroyAllChildren();
        const h = 24 * U, gap = 8 * U;
        const total = parts.reduce((t, q) => t + q[2] * U, 0) + gap * Math.max(0, parts.length - 1);
        let x = -total / 2;
        for (const [txt, c, w0, icon] of parts) {
            const w = w0 * U;
            const n = makeNode('chip', this.chipNode, w, h);
            n.setPosition(x + w / 2, 0);
            x += w + gap;
            const g = n.addComponent(Graphics);
            g.fillColor = col(INK); g.roundRect(-w / 2 - 2 * U, -h / 2 - 2 * U, w + 4 * U, h + 4 * U, h / 2 + 2 * U); g.fill();
            g.fillColor = col(c); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill();
            if (icon) {
                const ic = makeNode('icon', n, 30 * U, 30 * U);
                ic.setPosition(-w / 2 + 14 * U, 0);
                drawCrate(ic.addComponent(Graphics), icon, 30 * U / 34, 1.6 * U);
                makeText(n, txt, Math.round(15 * U), INK, 0, 'display').node.setPosition(10 * U, 0);
            } else {
                makeText(n, txt, Math.round(12 * U), INK, 0, 'bold');
            }
        }
    }

    // ---------------------------------------------------------------- enemies

    // ---------------------------------------------------------------- darkness

    private initFog(sr: number, sc: number): void {
        const m = this.maze!;
        this.fogOn = this.cfg.fog === '1' || (this.cfg.fog !== '0' && this.mazeNo >= FOG.from);
        this.fogA = []; this.fogLit = [];
        for (let r = 0; r < m.rows; r++) { this.fogA.push(new Array(m.cols).fill(this.fogOn ? 1 : 0)); this.fogLit.push(new Array(m.cols).fill(!this.fogOn)); }
        if (this.fogOn) {
            // light ~1/3 of the maze around the start (nearest cells first)
            const cells: [number, number, number][] = [];
            for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) cells.push([r, c, Math.hypot(r - sr, (c - sc) * 1.15)]);
            cells.sort((a, b) => a[2] - b[2]);
            cells.slice(0, Math.round(cells.length * FOG.startShare)).forEach(([r, c]) => { this.fogLit[r][c] = true; this.fogA[r][c] = 0; });
        }
        this.fogDirty = true;
        this.drawFog();
    }
    /** Any dark cell left? (floodlight / radar boxes only while there is darkness) */
    private fogLeft(): boolean {
        return this.fogLit.some((row) => row.some((v) => !v));
    }
    /** Light the cells around the player (bigger with the floodlight), fade them in, clear all when the gate opens. */
    private stepFog(dt: number): void {
        if (!this.fogOn || !this.maze) return;
        const m = this.maze, p = this.player!, cs = this.cs;
        const R = FOG.light * (this.lampT > 0 ? ITEM.lampMul : 1);
        const all = this.gateOpen;
        for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
            if (!this.fogLit[r][c]) {
                const q = this.cellXY(r, c);
                if (all || Math.hypot(q.x - p.x, q.y - p.y) <= R * cs) this.fogLit[r][c] = true;
            }
            if (this.fogLit[r][c] && this.fogA[r][c] > 0) {
                this.fogA[r][c] = Math.max(0, this.fogA[r][c] - dt * FOG.fade * (all ? 0.5 : 1));
                this.fogDirty = true;
            }
        }
        this.drawFog();
    }
    private drawFog(): void {
        if (!this.fogDirty) return;
        this.fogDirty = false;
        const g = this.fogG, m = this.maze!, cs = this.cs, x0 = this.x0, y0 = this.y0, wr = this.wr;
        g.clear();
        if (!this.fogOn) return;
        // one rectangle per run of equal darkness in a row: no seams between dark cells
        const pad = wr + 2;
        for (let r = 0; r < m.rows; r++) {
            let c = 0;
            while (c < m.cols) {
                const a = this.fogA[r][c];
                let e = c + 1;
                while (e < m.cols && Math.abs(this.fogA[r][e] - a) < 0.02) e++;
                if (a > 0.01) {
                    g.fillColor = new Color(12, 16, 8, Math.round(255 * FOG.alpha * a));
                    const xl = x0 + c * cs - (c === 0 ? pad : 0), xr = x0 + e * cs + (e === m.cols ? pad : 0);
                    const yt = y0 - r * cs + (r === 0 ? pad : 0), yb = y0 - (r + 1) * cs - (r === m.rows - 1 ? pad : 1);   // 1 px overlap: no light seam between rows
                    g.rect(xl, yb, xr - xl, yt - yb);
                    g.fill();
                }
                c = e;
            }
        }
        // second pass: fully dark columns, so no seam is left between rows
        g.fillColor = new Color(12, 16, 8, Math.round(255 * FOG.alpha));
        for (let c = 0; c < m.cols; c++) {
            let r = 0;
            while (r < m.rows) {
                if (this.fogA[r][c] < 0.99) { r++; continue; }
                let e = r + 1;
                while (e < m.rows && this.fogA[e][c] >= 0.99) e++;
                const xl = x0 + c * cs - (c === 0 ? pad : 0), xr = x0 + (c + 1) * cs + (c === m.cols - 1 ? pad : 0);
                const yt = y0 - r * cs + (r === 0 ? pad : 0), yb = y0 - e * cs - (e === m.rows ? pad : 0);
                g.rect(xl, yb, xr - xl, yt - yb);
                g.fill();
                r = e;
            }
        }
    }

    /** No wall between the two points (sight line). */
    private lineClear(ax: number, ay: number, bx: number, by: number): boolean {
        for (const s of this.segs) if (segCross(ax, ay, bx, by, s.ax, s.ay, s.bx, s.by)) return false;
        return true;
    }
    private sees(e: Enemy): boolean {
        const p = this.player!;
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d > T.sight * this.cs) return false;
        // two parallel lines (tank width) so a sight line grazing a wall corner does not count
        const nx = -(p.y - e.y) / (d || 1) * this.rt * 0.3, ny = (p.x - e.x) / (d || 1) * this.rt * 0.3;
        return this.lineClear(e.x + nx, e.y + ny, p.x + nx, p.y + ny) && this.lineClear(e.x - nx, e.y - ny, p.x - nx, p.y - ny);
    }

    private stepEnemies(dt: number): void {
        const p = this.player!, cs = this.cs, m = this.maze!;
        const mineEnemyShots = this.shots.filter((s) => s.alive && !s.mine).length;
        let enemyShots = mineEnemyShots;
        for (const e of this.enemies) {
            if (!e.alive) continue;
            e.reload = Math.max(0, e.reload - dt);
            if (e.inv > 0) e.inv = Math.max(0, e.inv - dt);
            if (e.stun > 0) { e.stun = Math.max(0, e.stun - dt); e.warnT = 0; continue; }
            const see = this.sees(e);
            e.seen = see;
            if (see) {
                e.hunt = T.lostSight;
                const want = Math.atan2(p.x - e.x, p.y - e.y);
                if (e.warnT > 0) {
                    // keep turning to the shot heading chosen when the warning started (+ follow the player a little)
                    e.aimH = e.aimH + angDiff(want, e.aimH) * Math.min(1, dt * 2);
                    this.turnTo(e, e.aimH, 5, dt);
                    e.warnT -= dt;
                    if (e.warnT <= 0) {
                        const own = this.shots.filter((s) => s.alive && s.from === e).length >= e.spec.maxShots;
                        if (!own && enemyShots < T.enemyShotsMax && Math.abs(angDiff(e.aimH, e.h)) < 0.3) {
                            this.enemyFire(e); enemyShots++;
                        }
                        e.warnT = 0;
                        e.reload = e.spec.reload * e.reloadMul + rnd(-T.reloadJitter, T.reloadJitter);
                    }
                } else {
                    this.turnTo(e, want, 4, dt);
                    if (e.react > 0) e.react -= dt;
                    else if (e.reload <= 0) {
                        const aim = (e.chase ? e.spec.aimChase : e.spec.aimPatrol) * Math.PI / 180;
                        e.aimH = want + rnd(-aim, aim);
                        e.warnT = T.warn;
                        this.play('warn', 0.6);
                    }
                }
                e.node.setPosition(e.x, e.y);
                e.node.angle = -e.h * 180 / Math.PI;
                this.rollTracks(e);
                continue;
            }
            // lost sight: cancel the warning, reaction starts again next time
            e.warnT = 0;
            e.react = T.react;
            e.hunt = Math.max(0, e.hunt - dt);
            // drive towards the target cell centre
            const t = this.cellXY(e.tr, e.tc);
            const dx = t.x - e.x, dy = t.y - e.y, dist = Math.hypot(dx, dy);
            if (dist < 1) {
                e.x = t.x; e.y = t.y;
                this.chooseNext(e, m);
            } else {
                const want = Math.atan2(dx, dy);
                this.turnTo(e, want, 6, dt);
                if (Math.abs(angDiff(want, e.h)) < 0.5) {
                    const step = Math.min(dist, e.spec.speed * cs * dt);
                    e.x += dx / dist * step; e.y += dy / dist * step;
                }
            }
            e.node.setPosition(e.x, e.y);
            e.node.angle = -e.h * 180 / Math.PI;
            this.rollTracks(e);
        }
    }

    /** Roll the tracks by what the tank did since last frame: forward distance on both, turning in opposite directions. */
    private rollTracks(t: Tank): void {
        const dx = t.x - t.lx, dy = t.y - t.ly;
        const fwd = (dx * Math.sin(t.h) + dy * Math.cos(t.h)) / t.s;
        const turn = angDiff(t.h, t.lh) * 11.5;   // half track distance (drawing units); clockwise: left track forward
        t.lx = t.x; t.ly = t.y; t.lh = t.h;
        if (Math.abs(fwd) < 0.01 && Math.abs(turn) < 0.01) return;
        // cleats move backwards along the hull as the tank rolls forwards
        t.pl -= fwd + turn; t.pr -= fwd - turn;
        drawTracks(t.tracks, t.s, t.pl, t.pr, t.lw);
    }

    private turnTo(e: Tank, want: number, rate: number, dt: number): void {
        const d = angDiff(want, e.h), s = rate * dt;
        e.h += Math.abs(d) <= s ? d : Math.sign(d) * s;
    }

    /** At a cell centre: chase (or hunting patroller) follows the distance map, patroller wanders. */
    private chooseNext(e: Enemy, m: Maze): void {
        const r = e.tr, c = e.tc;
        const nb = openNeighbours(m, r, c);
        if (!nb.length) return;
        let next: [number, number];
        const hunting = e.chase || e.hunt > 0;
        const occupied = (q: [number, number]) => this.enemies.some((o) => o !== e && o.alive && o.tr === q[0] && o.tc === q[1]);
        if (hunting && this.distMap.length) {
            const here = this.distMap[r][c];
            // keep ~1.5 cells away: do not step into the player's cell or next to it when already close
            const best = nb.filter((q) => this.distMap[q[0]][q[1]] >= 0 && this.distMap[q[0]][q[1]] < here && !occupied(q));
            if (here <= 1 || !best.length) {
                const free = nb.filter((q) => !occupied(q) && this.distMap[q[0]][q[1]] >= 2);
                if (here <= 1 || !free.length) return;   // wait here
                next = free[Math.floor(Math.random() * free.length)];
            } else next = best[Math.floor(Math.random() * best.length)];
        } else {
            let opts = nb.filter((q) => !(q[0] === e.pr && q[1] === e.pc) && !occupied(q));
            if (!opts.length) opts = nb.filter((q) => !occupied(q));
            if (!opts.length) return;
            next = opts[Math.floor(Math.random() * opts.length)];
        }
        e.pr = r; e.pc = c;
        e.tr = next[0]; e.tc = next[1];
    }

    private enemyFire(e: Enemy): void {
        const dx = Math.sin(e.h), dy = Math.cos(e.h);
        const tip = this.cs * T.tankK * 0.5 * e.spec.size * (24 / 17);
        const sp = T.shotSpeed * this.cs;
        const s: Shot = { volley: 0, x: e.x, y: e.y, vx: dx * sp, vy: dy * sp, mine: false, from: e, bounces: 0, age: 0, alive: true, pts: [] };
        s.pts.push({ x: s.x, y: s.y });
        this.launchShot(s, tip);
        if (s.alive) this.shots.push(s);
        this.play('shoot', 0.45);
    }

    // ---------------------------------------------------------------- shots

    private stepShots(dt: number): void {
        const rb = Math.max(2.5 * this.U, this.cs * T.shotR);
        const lim = rb + this.wr;
        for (const s of this.shots) {
            if (!s.alive) continue;
            s.age += dt;
            if (s.age > (s.mine ? T.myShotLife : T.shotLife)) { s.alive = false; continue; }
            if (s.y > this.y0 + this.cs) { s.alive = false; continue; }   // flew out through the open gate
            const dist = Math.hypot(s.vx, s.vy) * dt;
            const n = Math.max(1, Math.ceil(dist / (rb * 0.8)));
            for (let i = 0; i < n && s.alive; i++) {
                s.x += s.vx * dt / n; s.y += s.vy * dt / n;
                if (!this.shotWalls(s, lim)) break;
                if (this.phase === 'playing') this.shotHits(s, rb);
            }
        }
        // shot against shot: both gone
        const live = this.shots.filter((s) => s.alive);
        for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
            const a = live[i], b = live[j];
            if (!a.alive || !b.alive) continue;
            if (a.mine && b.mine && a.volley === b.volley) continue;   // the 3 shots of a triple start together (bug 2026-12-19)
            if (Math.hypot(a.x - b.x, a.y - b.y) < rb * 2) { a.alive = false; b.alive = false; this.puff(a.x, a.y); }
        }
        this.shots = this.shots.filter((s) => s.alive);
    }

    /** Walls against a shot at its current point: bounce, or crack a brick (shot used up). False = the shot is gone. */
    private shotWalls(s: Shot, lim: number): boolean {
        for (const w of this.segs) {
            const q = closest(s.x, s.y, w.ax, w.ay, w.bx, w.by);
            const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy);
            if (d >= lim) continue;
            const nx = d > 0.001 ? dx / d : 0, ny = d > 0.001 ? dy / d : 1;
            const vn = s.vx * nx + s.vy * ny;
            if (w.brick && vn < 0) { s.alive = false; this.hitBrick(w); return false; }
            if (vn < 0) this.bounce(s, nx, ny, vn);
            s.x = q.x + nx * (lim + 0.5); s.y = q.y + ny * (lim + 0.5);
        }
        if (!s.mine && s.bounces > T.shotBounces) { s.alive = false; return false; }
        return true;
    }

    /**
     * A new shot starts at the tank's centre and travels to the barrel tip with the wall rules, so a barrel touching
     * (or poking through) a wall can never put the shot on the other side (bug found by the user 2026-12-17).
     */
    private launchShot(s: Shot, dist: number): void {
        const rb = Math.max(2.5 * this.U, this.cs * T.shotR);
        const lim = rb + this.wr;
        const sp = Math.hypot(s.vx, s.vy) || 1;
        const n = Math.max(1, Math.ceil(dist / (rb * 0.8)));
        for (let i = 0; i < n; i++) {
            s.x += s.vx / sp * dist / n; s.y += s.vy / sp * dist / n;
            if (!this.shotWalls(s, lim)) return;
        }
    }

    /** True reflection + a random turn of up to ±shotJitter°, never back into the wall. */
    private bounce(s: Shot, nx: number, ny: number, vn: number): void {
        let vx = s.vx - 2 * vn * nx, vy = s.vy - 2 * vn * ny;
        const sp = Math.hypot(vx, vy);
        for (let k = 0; k < 4; k++) {
            const a = rnd(-T.shotJitter, T.shotJitter) * Math.PI / 180 * (1 - k * 0.3);
            const rx = vx * Math.cos(a) - vy * Math.sin(a), ry = vx * Math.sin(a) + vy * Math.cos(a);
            if ((rx * nx + ry * ny) / sp > 0.2) { vx = rx; vy = ry; break; }
        }
        s.vx = vx; s.vy = vy;
        s.bounces++;
        s.pts.push({ x: s.x, y: s.y });
        if (this.bounceCd <= 0) {
            this.bounceFlip = !this.bounceFlip;
            this.play(this.bounceFlip ? 'bounce_a' : 'bounce_b', s.mine ? 0.7 : 0.45);
            this.bounceCd = 0.04;
        }
    }

    private shotHits(s: Shot, rb: number): void {
        const p = this.player!;
        // player (enemy shots, or own shots after the grace time)
        if (this.shieldT > 0 && (!s.mine || s.age > T.selfGrace) && Math.hypot(s.x - p.x, s.y - p.y) < this.rt * 1.45 + rb) {
            s.alive = false;
            this.puff(s.x, s.y);
            this.play('shieldHit', 0.7);
            this.floatText(this.ctx.t('blocked'), p.x, p.y + this.rt * 1.8, SHIELD, 15);
            return;
        }
        if ((!s.mine || s.age > T.selfGrace) && Math.hypot(s.x - p.x, s.y - p.y) < this.rt * 0.9 + rb) {
            s.alive = false;
            this.hurtPlayer(s);
            return;
        }
        if (!s.mine) return;   // enemy shots fly through enemy tanks (user 2026-12-17)
        for (const e of this.enemies) {
            if (!e.alive || e.inv > 0) continue;
            if (Math.hypot(s.x - e.x, s.y - e.y) < this.rt * 0.9 * e.spec.size + rb) {
                s.alive = false;
                this.hitEnemy(e, s);
                return;
            }
        }
    }

    private hurtPlayer(s: Shot): void {
        const p = this.player!;
        this.drawSplat(p.x, p.y, SHOT_E, 0.7);
        if (this.invT > 0 || this.cfg.god) { this.play('splat', 0.5); return; }
        const self = s.mine;
        const dmg = self ? T.selfDmg : s.from ? s.from.spec.dmg : 25;
        this.hp = Math.max(0, this.hp - dmg);
        this.invT = T.invul;
        this.hurtThisMaze = true;
        this.lastHitSelf = self;
        this.lastHitName = s.from ? this.ctx.t(s.from.spec.nameKey) : '';
        if (self) this.selfHits++;
        this.play('hurt');
        this.shake(6 * this.U);
        this.showTrail(s);
        this.floatText(`−${dmg}`, p.x, p.y + this.rt * 1.4, RED, 18);
        if (this.hp <= 0) this.crash();
    }

    private hitEnemy(e: Enemy, s: Shot): void {
        e.hp--;
        this.drawSplat(e.x, e.y, SHOT_P, 0.8);
        this.play('splat');
        if (e.hp > 0) {
            // armour knocked off: sparks + plates fly, hull loses its plates, the tank stalls a moment
            e.stun = GIAP.stun; e.inv = GIAP.inv;
            drawHull(e.hull, e.s, e.body, e.dark, e.lw, '');
            this.armorBits(e);
            this.play('brick', 0.8);
            this.floatText(this.ctx.t('armorHit'), e.x, e.y + this.rt * 1.9, CREAM, 15);
            this.shake(2 * this.U);
            return;
        }
        e.alive = false;
        this.kills++;
        let pts = e.spec.pts * T.killPts;
        const banked = s.bounces > 0;
        if (banked) pts += T.bankPts;
        this.points += pts;
        this.floatText(this.ctx.t(banked ? 'bank' : 'plusKill', { n: pts }), e.x, e.y + this.rt * 1.6, banked ? SHOT_P : CREAM, banked ? 17 : 20);
        if (Math.random() < ITEM.dropChance) {
            const ex = e.x, ey = e.y;
            this.scheduleDrop(ex, ey);
        }
        // chain: knocked out within CHAIN_TIME of the previous one (user 2026-12-17)
        this.chain = this.playT - this.lastKillT <= T.chainTime ? this.chain + 1 : 1;
        this.lastKillT = this.playT;
        if (this.chain >= 2) {
            const bonus = this.chain === 2 ? T.chain2 : T.chain3;
            this.points += bonus;
            this.floatText(this.ctx.t('chain', { n: bonus }), e.x, e.y + this.rt * 3.1, '#FF8A2A', 19);
        }
        // the last enemy comes for the player (no hunting around the maze for it)
        const left = this.enemies.filter((o) => o.alive);
        if (left.length === 1 && this.enemies.length > 1) {
            left[0].chase = true; left[0].hunt = 99;
            this.distT = 0;
            this.banner(this.ctx.t('lastOne'), RED);
        }
        this.knockOut(e);
        if (this.enemies.every((o) => !o.alive)) this.openGate();
    }

    /** A box appears where an enemy went out, once the explosion has cleared. */
    private scheduleDrop(x: number, y: number): void {
        const mz = this.mazeNo;
        const n = makeNode('dropTimer', this.boomLayer, 0, 0);
        tween(n).delay(0.6).call(() => {
            if (n.isValid) n.destroy();
            if (this.mazeNo === mz && this.phase === 'playing') this.spawnItem(this.pickKind(), x, y);
        }).start();
    }

    /** Two grey plates and sparks fly off an armoured tank. */
    private armorBits(e: Enemy): void {
        const k = this.cs / 60;
        for (let i = 0; i < 2; i++) {
            const side = i === 0 ? -1 : 1;
            const a = e.h + side * Math.PI / 2 + rnd(-0.4, 0.4);
            const n = makeNode('plate', this.boomLayer, 12 * k, 20 * k);
            n.setPosition(e.x, e.y);
            n.angle = -e.h * 180 / Math.PI;
            const g = n.addComponent(Graphics);
            g.fillColor = col('#8D9088'); g.roundRect(-3 * k, -9 * k, 6 * k, 18 * k, 2 * k); g.fill();
            g.lineWidth = Math.max(1, 1.6 * k); g.strokeColor = col(INK); g.roundRect(-3 * k, -9 * k, 6 * k, 18 * k, 2 * k); g.stroke();
            const d = rnd(26, 38) * k;
            tween(n).to(0.45, { position: new Vec3(e.x + Math.sin(a) * d, e.y + Math.cos(a) * d, 0), angle: n.angle + rnd(-300, 300) }, { easing: 'quadOut' }).start();
            const op = n.addComponent(UIOpacity);
            tween(op).delay(0.35).to(0.3, { opacity: 0 }).call(() => { if (n.isValid) n.destroy(); }).start();
        }
        const sp = makeNode('sparks', this.boomLayer, 40 * k, 40 * k);
        sp.setPosition(e.x, e.y);
        const g = sp.addComponent(Graphics);
        g.lineWidth = Math.max(1.5, 2.5 * k); g.strokeColor = col('#FFD84A'); g.lineCap = Graphics.LineCap.ROUND;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; g.moveTo(Math.cos(a) * 10 * k, Math.sin(a) * 10 * k); g.lineTo(Math.cos(a) * 20 * k, Math.sin(a) * 20 * k); }
        g.stroke();
        sp.setScale(0.5, 0.5, 1);
        tween(sp).to(0.2, { scale: new Vec3(1.3, 1.3, 1) }).start();
        const sop = sp.addComponent(UIOpacity);
        tween(sop).delay(0.1).to(0.2, { opacity: 0 }).call(() => { if (sp.isValid) sp.destroy(); }).start();
    }

    /** Hit enemy: cartoon explosion (user 2026-12-17), the burnt wreck fades away. */
    private knockOut(e: Enemy): void {
        this.explode(e.x, e.y, e.spec.size, e.body, e.dark);
        drawHull(e.hull, e.s, WRECK, WRECK_DARK, e.lw);
        tween(e.op).delay(0.5).to(0.8, { opacity: 0 }).call(() => { if (e.node.isValid) e.node.destroy(); }).start();
    }

    /** Flash + spiky fireball + smoke puffs + flying debris + scorch mark + shake. Cartoon, no people, no lasting fire. */
    private explode(x: number, y: number, size: number, body: string, dark: string): void {
        const U = this.U, k = this.cs / 60 * size;
        const L = this.boomLayer;
        const fade = (n: Node, delay: number, dur: number) => {
            const op = n.addComponent(UIOpacity);
            tween(op).delay(delay).to(dur, { opacity: 0 }).call(() => { if (n.isValid) n.destroy(); }).start();
        };
        // scorch on the floor
        const sg = this.splatG;
        sg.fillColor = new Color(30, 36, 22, 90); sg.circle(x, y, 22 * k); sg.fill();
        sg.fillColor = new Color(30, 36, 22, 60); sg.circle(x + 8 * k, y - 6 * k, 12 * k); sg.fill();
        // smoke puffs (under the fireball)
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(26, 42) * k;
            const n = makeNode('smoke', L, 30 * k, 30 * k);
            n.setPosition(x, y);
            const g = n.addComponent(Graphics);
            const r = rnd(8, 12) * k;
            g.fillColor = col(i % 2 ? '#D9D6CC' : '#BDB9AE'); g.circle(0, 0, r); g.fill();
            g.lineWidth = Math.max(1.5, 2 * k); g.strokeColor = col(INK); g.circle(0, 0, r); g.stroke();
            n.setScale(0.4, 0.4, 1);
            tween(n).to(0.55, { position: new Vec3(x + Math.cos(a) * d, y + Math.sin(a) * d + 8 * k, 0), scale: new Vec3(1.3, 1.3, 1) }, { easing: 'quadOut' }).start();
            fade(n, 0.3, 0.45);
        }
        // debris
        for (let i = 0; i < 6; i++) {
            const a = rnd(0, Math.PI * 2), d = rnd(34, 56) * k;
            const n = makeNode('debris', L, 12 * k, 12 * k);
            n.setPosition(x, y);
            const g = n.addComponent(Graphics);
            const w = rnd(5, 9) * k, h = rnd(4, 6) * k;
            g.fillColor = col(i % 3 === 0 ? TRACK : i % 3 === 1 ? body : dark); g.rect(-w / 2, -h / 2, w, h); g.fill();
            g.lineWidth = Math.max(1, 1.6 * k); g.strokeColor = col(INK); g.rect(-w / 2, -h / 2, w, h); g.stroke();
            tween(n).to(0.5, { position: new Vec3(x + Math.cos(a) * d, y + Math.sin(a) * d, 0), angle: rnd(-540, 540) }, { easing: 'quadOut' }).start();
            fade(n, 0.35, 0.3);
        }
        // fireball: orange star with a yellow core
        const ball = makeNode('fireball', L, 60 * k, 60 * k);
        ball.setPosition(x, y);
        ball.angle = rnd(0, 36);
        const bg = ball.addComponent(Graphics);
        const star = (ro: number, ri: number, fill: string, stroke: boolean) => {
            const n = 10;
            for (let i = 0; i <= n * 2; i++) {
                const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? ri : ro * rnd(0.85, 1.1);
                const px = Math.cos(a) * r, py = Math.sin(a) * r;
                if (i === 0) bg.moveTo(px, py); else bg.lineTo(px, py);
            }
            bg.close();
            bg.fillColor = col(fill); bg.fill();
            if (stroke) { bg.lineWidth = Math.max(1.5, 2.5 * k); bg.strokeColor = col(INK); bg.lineJoin = Graphics.LineJoin.ROUND; bg.stroke(); }
        };
        star(30 * k, 17 * k, '#FF8A2A', true);
        star(19 * k, 11 * k, '#FFD84A', false);
        bg.fillColor = col('#FFFFFF'); bg.circle(0, 0, 6 * k); bg.fill();
        ball.setScale(0.3, 0.3, 1);
        tween(ball).to(0.16, { scale: new Vec3(1.15, 1.15, 1) }, { easing: 'backOut' }).to(0.25, { scale: new Vec3(0.8, 0.8, 1) }).start();
        fade(ball, 0.18, 0.25);
        // flash ring
        const fl = makeNode('flash', L, 80 * k, 80 * k);
        fl.setPosition(x, y);
        const fg = fl.addComponent(Graphics);
        fg.lineWidth = 5 * k; fg.strokeColor = col('#FFF6E2'); fg.circle(0, 0, 26 * k); fg.stroke();
        fl.setScale(0.5, 0.5, 1);
        tween(fl).to(0.22, { scale: new Vec3(1.7, 1.7, 1) }, { easing: 'quadOut' }).start();
        fade(fl, 0.05, 0.18);
        this.play('boom', 0.9);
        this.shake(5 * U * size);
    }

    private openGate(): void {
        if (this.gateOpen) return;
        this.gateOpen = true;
        this.rebuildSegs();
        this.play('gate');
        this.banner(this.ctx.t('gateOpen'), YEL);
        this.gateT = T.gateTime;
        this.gateDist = bfs(this.maze!, 0, this.maze!.gateCol);
        const g = this.gateNode;
        if (g) {
            Tween.stopAllByTarget(g);
            tween(g).to(0.6, { position: new Vec3(g.position.x, this.y0 + this.cs * 0.4, 0) }).start();
            const op = g.getComponent(UIOpacity)!;
            Tween.stopAllByTarget(op);
            tween(op).to(0.6, { opacity: 0 }).start();
        }
    }

    /** 10 s after opening, the gate shuts and a new wave drops in (user 2026-12-19): stay for more points, or go. */
    private stepGate(dt: number): void {
        if (!this.gateOpen || this.gateT <= 0) return;
        const before = Math.ceil(this.gateT);
        this.gateT = Math.max(0, this.gateT - dt);
        const now = Math.ceil(this.gateT);
        if (now !== before && now <= 3 && now > 0) this.play('warn', 0.8);
        if (this.gateT > 0) return;
        // close it again (push the player back inside if standing in the doorway)
        this.gateOpen = false;
        this.rebuildSegs();
        const g = this.gateNode;
        if (g) {
            Tween.stopAllByTarget(g);
            tween(g).to(0.25, { position: new Vec3(g.position.x, this.y0, 0) }, { easing: 'quadIn' }).start();
            const op = g.getComponent(UIOpacity)!;
            Tween.stopAllByTarget(op);
            tween(op).to(0.2, { opacity: 255 }).start();
        }
        this.play('gate', 0.7);
        this.shake(4 * this.U);
        this.banner(this.ctx.t('gateClosed'), RED);
        this.waves++;
        const p = this.player!;
        const c = this.cellOf(p.x, p.y);
        this.enemies = this.enemies.filter((e) => e.alive);
        this.spawnEnemies(c.r, c.c);
        this.distT = 0;
        this.shown.enemies = -1; this.shown.enemiesPrev = 99;
    }

    private nextMaze(): void {
        this.mazesDone++;
        let bonus = T.mazePts;
        this.points += T.mazePts;
        const clean = !this.hurtThisMaze;
        if (clean) { this.points += T.cleanPts; bonus += T.cleanPts; }
        this.hp = Math.min(T.hpMax, this.hp + T.mazeHeal);
        this.mazeNo++;
        if ((this.mazeNo - this.cfg.maze) % THEME_EVERY === 0 && !this.cfg.bg) {
            const others = THEME_IDS.filter((t) => t !== this.theme);
            this.theme = others[Math.floor(Math.random() * others.length)];
        }
        this.buildMaze();
        this.floatText(this.ctx.t(clean ? 'clean' : 'mazeDone', { n: bonus }), 0, this.mazeMidY - 60 * this.U, clean ? GREEN : YEL, 20);
    }

    private crash(): void {
        this.phase = 'crash';
        this.crashT = T.crashTime;
        const p = this.player!;
        p.op.opacity = 255;
        this.explode(p.x, p.y, 1.35, SKINS[this.skin].body, SKINS[this.skin].dark);
        drawHull(p.hull, p.s, WRECK, WRECK_DARK, p.lw);
        this.play('lose', 0.8);
        this.updateMusic();
    }

    // ---------------------------------------------------------------- drawing (dynamic)

    private drawDynamic(): void {
        const g = this.dynG, U = this.U;
        g.clear();
        const rb = Math.max(2.5 * U, this.cs * T.shotR);
        // enemy warnings: red glow on the barrel tip + "!" bubble
        for (const e of this.enemies) {
            if (!e.alive || e.warnT <= 0) continue;
            const tip = this.cs * T.tankK * 0.5 * e.spec.size * (24 / 17);
            const tx = e.x + Math.sin(e.h) * tip, ty = e.y + Math.cos(e.h) * tip;
            const pulse = 0.6 + 0.4 * Math.sin(e.warnT * 30);
            g.fillColor = new Color(255, 59, 48, Math.round(90 * pulse)); g.circle(tx, ty, rb * 2.2); g.fill();
            g.fillColor = col(SHOT_E); g.circle(tx, ty, rb * 1.1); g.fill();
            const bx = e.x + this.rt * 0.5, by = e.y + this.rt * 1.5, br = Math.max(7 * U, this.cs * 0.16);
            g.fillColor = col(CREAM); g.circle(bx, by, br); g.fill();
            g.lineWidth = 2.2 * U; g.strokeColor = col(INK); g.circle(bx, by, br); g.stroke();
            g.lineWidth = Math.max(2, br * 0.3); g.strokeColor = col(RED); g.lineCap = Graphics.LineCap.ROUND;
            g.moveTo(bx, by + br * 0.5); g.lineTo(bx, by - br * 0.05); g.stroke();
            g.fillColor = col(RED); g.circle(bx, by - br * 0.45, br * 0.17); g.fill();
        }
        // HP bar above armoured tanks (user 2026-12-20): hidden in the dark unless already hit
        for (const e of this.enemies) {
            if (!e.alive || e.spec.hp < 2) continue;
            const dark = this.fogOn && this.fogA.length ? this.fogA[this.cellOf(e.x, e.y).r][this.cellOf(e.x, e.y).c] > 0.5 : false;
            if (dark && e.hp === e.spec.hp && this.radarT <= 0) continue;
            const bw = this.rt * 1.6, bh = Math.max(5 * U, this.cs * 0.09), bx = e.x - bw / 2, by = e.y + this.rt * 1.25;
            g.fillColor = col(INK); g.roundRect(bx - 2 * U, by - 2 * U, bw + 4 * U, bh + 4 * U, 3 * U); g.fill();
            const sw = bw / e.spec.hp;
            for (let i = 0; i < e.spec.hp; i++) {
                g.fillColor = col(i < e.hp ? (e.inv > 0 && Math.floor(e.inv * 20) % 2 === 0 ? CREAM : RED) : '#3E4733');
                g.rect(bx + i * sw + (i ? 1 * U : 0), by, sw - (i ? 1 * U : 0), bh); g.fill();
            }
        }
        // darkness: the gate keeps a faint yellow outline; radar shows every enemy
        if (this.fogOn && this.maze && !this.gateOpen) {
            const m = this.maze, cs = this.cs;
            g.lineWidth = 2 * U; g.strokeColor = new Color(242, 194, 48, 150);
            g.rect(this.x0 + m.gateCol * cs + this.wr, this.y0 - this.wr - 2 * U, cs - 2 * this.wr, this.wr * 2 + 4 * U); g.stroke();
        }
        if (this.radarT > 0) {
            const pulse = 0.5 + 0.5 * Math.sin(this.playT * 10);
            for (const e of this.enemies) {
                if (!e.alive) continue;
                g.fillColor = new Color(255, 59, 48, Math.round(80 + 80 * pulse)); g.circle(e.x, e.y, this.rt * (1 + 0.3 * pulse)); g.fill();
                g.lineWidth = 2.2 * U; g.strokeColor = col('#7BE495'); g.circle(e.x, e.y, this.rt * 1.2); g.stroke();
            }
        }
        // open gate: pulsing glow + chevrons, and an arrow next to the player along the way out (user 2026-12-19)
        if (this.gateOpen && this.maze) {
            const m = this.maze, cs = this.cs;
            const gx = this.x0 + (m.gateCol + 0.5) * cs, gy = this.y0;
            const pulse = 0.5 + 0.5 * Math.sin(this.playT * 8);
            g.fillColor = new Color(242, 194, 48, Math.round(60 + 70 * pulse)); g.roundRect(gx - cs * 0.45, gy - cs * 0.5, cs * 0.9, cs * 0.5, 6 * U); g.fill();
            g.lineWidth = 4 * U; g.strokeColor = col(YEL); g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            for (let i = 0; i < 2; i++) {
                const cy = gy + 10 * U + i * 12 * U + pulse * 6 * U;
                g.moveTo(gx - 10 * U, cy - 6 * U); g.lineTo(gx, cy + 4 * U); g.lineTo(gx + 10 * U, cy - 6 * U);
            }
            g.stroke();
            const pl = this.player;
            if (pl && this.gateDist.length) {
                const c = this.cellOf(pl.x, pl.y);
                let tx = gx, ty = gy + cs;
                if (!(c.r === 0 && c.c === m.gateCol)) {
                    const here = this.gateDist[c.r][c.c];
                    const nb = openNeighbours(m, c.r, c.c).filter((q) => this.gateDist[q[0]][q[1]] >= 0 && this.gateDist[q[0]][q[1]] < here);
                    if (nb.length) { const q = this.cellXY(nb[0][0], nb[0][1]); tx = q.x; ty = q.y; }
                }
                const a = Math.atan2(tx - pl.x, ty - pl.y);
                const d = this.rt * 2.1 + pulse * 3 * U;
                const ax = pl.x + Math.sin(a) * d, ay = pl.y + Math.cos(a) * d, k = Math.max(7 * U, cs * 0.14);
                const fx = Math.sin(a), fy = Math.cos(a), sx = fy, sy = -fx;
                g.fillColor = col(YEL);
                g.moveTo(ax + fx * k, ay + fy * k); g.lineTo(ax - fx * k * 0.6 + sx * k * 0.8, ay - fy * k * 0.6 + sy * k * 0.8); g.lineTo(ax - fx * k * 0.6 - sx * k * 0.8, ay - fy * k * 0.6 - sy * k * 0.8); g.close(); g.fill();
                g.lineWidth = 2.2 * U; g.strokeColor = col(INK);
                g.moveTo(ax + fx * k, ay + fy * k); g.lineTo(ax - fx * k * 0.6 + sx * k * 0.8, ay - fy * k * 0.6 + sy * k * 0.8); g.lineTo(ax - fx * k * 0.6 - sx * k * 0.8, ay - fy * k * 0.6 - sy * k * 0.8); g.close(); g.stroke();
            }
        }
        // shield ring around the player (blinks in the last seconds)
        const p = this.player;
        if (p && this.shieldT > 0 && (this.shieldT > ITEM.shieldBlink || Math.floor(this.shieldT * 8) % 2 === 0)) {
            const r = this.rt * 1.45;
            g.fillColor = new Color(79, 195, 247, 55); g.circle(p.x, p.y, r); g.fill();
            g.lineWidth = 3.5 * U; g.strokeColor = col(SHIELD); g.circle(p.x, p.y, r); g.stroke();
            g.lineWidth = 1.5 * U; g.strokeColor = new Color(255, 255, 255, 200);
            for (let i = 0; i < 6; i++) {
                const a = this.playT * 2 + i * Math.PI / 3;
                g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.lineTo(p.x + Math.cos(a + 0.3) * r, p.y + Math.sin(a + 0.3) * r);
            }
            g.stroke();
        }
        // shots
        for (const s of this.shots) {
            if (!s.alive) continue;
            const sp = Math.hypot(s.vx, s.vy) || 1;
            g.lineWidth = rb * 1.1; g.lineCap = Graphics.LineCap.ROUND;
            g.strokeColor = s.mine ? new Color(255, 216, 74, 110) : new Color(255, 106, 61, 110);
            g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx / sp * rb * 3, s.y - s.vy / sp * rb * 3); g.stroke();
            g.fillColor = col(s.mine ? SHOT_P : SHOT_E); g.circle(s.x, s.y, rb); g.fill();
            g.lineWidth = Math.max(1.2, rb * 0.35); g.strokeColor = col(INK); g.circle(s.x, s.y, rb); g.stroke();
        }
    }

    private drawSplat(x: number, y: number, c: string, k: number): void {
        const g = this.splatG, r = this.cs * 0.2 * k;
        const cc = col(c);
        g.fillColor = new Color(cc.r, cc.g, cc.b, 210);
        g.circle(x, y, r); g.fill();
        for (let i = 0; i < 4; i++) {
            const a = Math.random() * Math.PI * 2, d = r * rnd(0.8, 1.3);
            g.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd(0.22, 0.4)); g.fill();
        }
    }

    /** Path of the shot that hit the player, shown 1 s (GAME-DESIGN: the player sees how the bounce came). */
    private showTrail(s: Shot): void {
        const g = this.trailG, U = this.U;
        g.clear();
        g.lineWidth = 3 * U; g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
        g.strokeColor = s.mine ? col(SHOT_P) : col(SHOT_E);
        const pts = s.pts.concat([{ x: s.x, y: s.y }]);
        // dashed polyline
        const dash = 6 * U, gap = 6 * U;
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
            for (let t = 0; t < L; t += dash + gap) {
                const t2 = Math.min(L, t + dash);
                g.moveTo(a.x + (b.x - a.x) * t / L, a.y + (b.y - a.y) * t / L);
                g.lineTo(a.x + (b.x - a.x) * t2 / L, a.y + (b.y - a.y) * t2 / L);
            }
        }
        g.stroke();
        this.trailOp.opacity = 255;
        Tween.stopAllByTarget(this.trailOp);
        tween(this.trailOp).delay(0.6).to(0.5, { opacity: 0 }).start();
    }

    private puff(x: number, y: number): void {
        const U = this.U;
        const n = makeNode('puff', this.fxLayer, 30 * U, 30 * U);
        n.setPosition(x + this.mazeRoot.position.x, y + this.mazeRoot.position.y);
        const g = n.addComponent(Graphics);
        g.fillColor = col('#FFFFFF'); g.circle(0, 0, 7 * U); g.fill();
        g.lineWidth = 2 * U; g.strokeColor = col(INK); g.circle(0, 0, 7 * U); g.stroke();
        const op = n.addComponent(UIOpacity);
        tween(n).to(0.3, { scale: new Vec3(1.6, 1.6, 1) }).start();
        tween(op).to(0.3, { opacity: 0 }).call(() => { if (n.isValid) n.destroy(); }).start();
    }

    private floatText(s: string, x: number, y: number, c: string, size: number): void {
        const U = this.U;
        const l = outlined(makeText(this.fxLayer, ` ${s} `, Math.round(size * U), c, 0, 'display'), 3 * U, 0);
        l.node.setPosition(x, y);
        const op = l.node.addComponent(UIOpacity);
        l.node.setScale(0.5, 0.5, 1);
        tween(l.node).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).by(0.9, { position: new Vec3(0, 26 * U, 0) }).start();
        tween(op).delay(0.75).to(0.3, { opacity: 0 }).call(() => { if (l.node.isValid) l.node.destroy(); }).start();
    }

    private banner(s: string, c: string): void {
        const U = this.U;
        const l = outlined(makeText(this.fxLayer, ` ${s} `, Math.round(40 * U), c, 0, 'display'), 4 * U, 5 * U);
        l.node.setPosition(0, this.mazeMidY);
        const op = l.node.addComponent(UIOpacity);
        l.node.setScale(0.4, 0.4, 1);
        tween(l.node).to(0.22, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(1.0).to(0.3, { opacity: 0 }).call(() => { if (l.node.isValid) l.node.destroy(); }).start();
    }

    private shake(px: number): void {
        const n = this.mazeRoot;
        Tween.stopAllByTarget(n);
        n.setPosition(0, 0);
        tween(n).to(0.04, { position: new Vec3(px, 0, 0) }).to(0.04, { position: new Vec3(-px, px * 0.5, 0) })
            .to(0.04, { position: new Vec3(px * 0.5, -px * 0.5, 0) }).to(0.04, { position: new Vec3(0, 0, 0) }).start();
    }

    private updateHud(): void {
        const U = this.U;
        if (this.points !== this.shown.score) { this.scoreLabel.string = String(this.points); this.shown.score = this.points; }
        const low = this.hp < 25;
        if (this.hp !== this.shown.hp || low !== this.shown.low) {
            this.shown.hp = this.hp; this.shown.low = low;
            const g = this.hpG;
            g.clear();
            const w = 100 * U, h = 14 * U, x = -w, y = -h / 2;
            g.fillColor = col(INK); g.roundRect(x - 2.5 * U, y - 2.5 * U, w + 5 * U, h + 5 * U, 6 * U); g.fill();
            g.fillColor = col('#1A2012'); g.rect(x, y, w, h); g.fill();
            const sw = w / 4;
            for (let i = 0; i < 4; i++) {
                const f = clamp((this.hp - 25 * i) / 25, 0, 1);
                if (f > 0) { g.fillColor = col(low ? RED : GREEN); g.rect(x + i * sw, y, sw * f, h); g.fill(); }
            }
            g.lineWidth = 2 * U; g.strokeColor = col(INK);
            for (let i = 1; i < 4; i++) { g.moveTo(x + i * sw, y); g.lineTo(x + i * sw, y + h); }
            g.stroke();
            this.hpLabel.string = String(this.hp);
            this.hpLabel.node.setPosition(x - 20 * U, 0);
        }
        this.hpOp.opacity = low && this.phase === 'playing' ? (Math.floor(this.playT * 4) % 2 ? 255 : 120) : 255;
        const alive = this.enemies.filter((e) => e.alive).length;
        if (alive !== this.shown.enemies) {
            this.shown.enemies = alive;
            this.mazeLabel.string = String(alive);
            const g = this.enemyIconsG;
            g.clear();
            // one red tank seen from above, barrel to the right (same look as the tanks in the maze)
            const k = 1.25 * U;
            g.lineJoin = Graphics.LineJoin.ROUND;
            g.lineWidth = 2 * U; g.strokeColor = col(INK);
            g.fillColor = col(TRACK); g.roundRect(-13 * k, 5 * k, 24 * k, 6 * k, 2 * k); g.fill(); g.roundRect(-13 * k, 5 * k, 24 * k, 6 * k, 2 * k); g.stroke();
            g.fillColor = col(TRACK); g.roundRect(-13 * k, -11 * k, 24 * k, 6 * k, 2 * k); g.fill(); g.roundRect(-13 * k, -11 * k, 24 * k, 6 * k, 2 * k); g.stroke();
            g.fillColor = col(ENEMIES.thuong.body); g.roundRect(-11 * k, -7 * k, 20 * k, 14 * k, 4 * k); g.fill(); g.roundRect(-11 * k, -7 * k, 20 * k, 14 * k, 4 * k); g.stroke();
            g.fillColor = col(ENEMIES.thuong.dark); g.roundRect(1 * k, -2 * k, 14 * k, 4 * k, 1.5 * k); g.fill(); g.roundRect(1 * k, -2 * k, 14 * k, 4 * k, 1.5 * k); g.stroke();
            g.fillColor = col(ENEMIES.thuong.body); g.circle(-1 * k, 0, 5 * k); g.fill(); g.circle(-1 * k, 0, 5 * k); g.stroke();
            if (alive < this.shown.enemiesPrev) {
                const n = this.mazeLabel.node;
                n.setScale(1.4, 1.4, 1);
                tween(n).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            }
            this.shown.enemiesPrev = alive;
        }
        const ammo = T.playerShots - new Set(this.shots.filter((s) => s.alive && s.mine).map((s) => s.volley)).size;
        if (ammo !== this.shown.ammo) {
            this.shown.ammo = ammo;
            const g = this.ammoG;
            g.clear();
            for (let i = 0; i < T.playerShots; i++) {
                const x = (i - (T.playerShots - 1) / 2) * 14 * U;
                g.fillColor = col(i < ammo ? SHOT_P : '#3E4733'); g.roundRect(x - 4.5 * U, -8 * U, 9 * U, 16 * U, 4.5 * U); g.fill();
                g.lineWidth = 2 * U; g.strokeColor = col(INK); g.roundRect(x - 4.5 * U, -8 * U, 9 * U, 16 * U, 4.5 * U); g.stroke();
            }
        }
    }

    // ---------------------------------------------------------------- round end

    private endRound(): void {
        this.phase = 'result';
        this.updateMusic();
        const outcome = this.ctx.roundEnded({
            score: this.points,
            durationMs: Math.round(this.playT * 1000),
            actions: this.shotsFired,
            extra: { mazes: this.mazesDone, kills: this.kills, selfHits: this.selfHits, mazeReached: this.mazeNo, pickups: this.pickups, waves: this.waves },
        });
        this.showResult(outcome);
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (800 * this.U));
    }

    /** Start screen (canvas "Màn bắt đầu"): picture, title, best, Play, How to play. Tank skins row = step 3. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = col(DARK); g.rect(-W / 2, -H / 2, W, H); g.fill();
        g.lineWidth = 1; g.strokeColor = col('#323B26');
        for (let x = -W / 2; x < W / 2; x += 26 * U) { g.moveTo(x, -H / 2); g.lineTo(x, H / 2); }
        for (let y = -H / 2; y < H / 2; y += 26 * U) { g.moveTo(-W / 2, y); g.lineTo(W / 2, y); }
        g.stroke();
        const top = this.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        // picture: a corner of a maze, a bank shot hitting an enemy
        const pw = 330 * U * sc, ph = 190 * U * sc, px = -pw / 2, py = y(70);
        g.fillColor = col(SAND); g.roundRect(px, py - ph, pw, ph, 10 * U); g.fill();
        g.lineWidth = 4 * U; g.strokeColor = col(INK); g.roundRect(px, py - ph, pw, ph, 10 * U); g.stroke();
        const P = (sx: number, sy: number) => ({ x: px + sx / 330 * pw, y: py - sy / 190 * ph });
        g.lineCap = Graphics.LineCap.ROUND;
        const walls: [number, number, number, number][] = [[120, 6, 120, 86], [120, 86, 190, 86], [250, 60, 250, 184], [190, 140, 250, 140]];
        for (const [lw, c] of [[13 * U * sc, INK], [8 * U * sc, CONCRETE]] as [number, string][]) {
            g.lineWidth = lw; g.strokeColor = col(c);
            for (const [a, b, c2, d] of walls) { const p1 = P(a, b), p2 = P(c2, d); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); }
            g.stroke();
        }
        g.lineWidth = 4 * U * sc; g.strokeColor = col(SHOT_P);
        const path = [P(70, 140), P(183, 86), P(290, 120)];
        for (let i = 0; i < path.length - 1; i++) {
            const a = path[i], b = path[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
            for (let t = 0; t < L; t += 10 * U) {
                const t2 = Math.min(L, t + 3 * U);
                g.moveTo(a.x + (b.x - a.x) * t / L, a.y + (b.y - a.y) * t / L); g.lineTo(a.x + (b.x - a.x) * t2 / L, a.y + (b.y - a.y) * t2 / L);
            }
        }
        g.stroke();
        const tankAt = (sx: number, sy: number, deg: number, body: string, dark: string, k: number, deco: Deco = '') => {
            const p = P(sx, sy);
            const n = makeNode('tank', ov, 60 * U, 60 * U);
            n.setPosition(p.x, p.y);
            n.angle = -deg;
            drawTank(n.addComponent(Graphics), k * U * sc, body, dark, 2.5 * U * sc, deco);
        };
        tankAt(70, 140, 65, SKINS[this.skin].body, SKINS[this.skin].dark, 1.35, SKINS[this.skin].deco);
        tankAt(290, 120, -110, ENEMIES.thuong.body, ENEMIES.thuong.dark, 1.25);
        tankAt(48, 40, 120, ENEMIES.thuong.body, ENEMIES.thuong.dark, 1.1);
        const sp = P(250, 107);
        g.fillColor = col(SHOT_P); g.circle(sp.x, sp.y, 6 * U * sc); g.fill();
        g.lineWidth = 2.2 * U; g.strokeColor = col(INK); g.circle(sp.x, sp.y, 6 * U * sc); g.stroke();
        // title
        const t1 = outlined(makeText(ov, this.ctx.t('title1'), Math.round(54 * U * sc), CREAM, 0, 'display'), 4 * U, 5 * U);
        t1.node.setPosition(0, y(320));
        const t2 = outlined(makeText(ov, this.ctx.t('title2'), Math.round(54 * U * sc), YEL, 0, 'display'), 4 * U, 5 * U);
        t2.node.setPosition(0, y(378));
        // best
        const bw = 200 * U, bh = 54 * U, by = y(456);
        this.panel(g, 0, by, bw, bh, 14 * U, CREAM, 3 * U, 5 * U);
        const bl = makeText(ov, this.ctx.t('best'), Math.round(13 * U), INK, 0, 'bold');
        const bv = makeText(ov, String(this.bestScore()), Math.round(28 * U), INK, 0, 'display');
        const layBest = () => {
            const aw = bl.node.getComponent(UITransform)!.width, vw = bv.node.getComponent(UITransform)!.width;
            const tot = aw + 12 * U + vw;
            bl.node.setPosition(-tot / 2 + aw / 2, by); bv.node.setPosition(tot / 2 - vw / 2, by);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layBest); bv.node.on(Node.EventType.SIZE_CHANGED, layBest); layBest();
        this.buildSkinRow(ov, y(562));
        this.button(ov, this.ctx.t('play'), 280 * U, 66 * U, YEL, () => this.onPlay(), 28, 'play', 'display').setPosition(0, y(664));
        this.button(ov, this.ctx.t('howTo'), 180 * U, 46 * U, CREAM, () => this.showTutorial(), 15, 'help', 'bold').setPosition(0, y(740));
        this.overlay = ov;
    }

    private isSkinOpen(k: SkinId): boolean {
        return FREE_SKINS.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_SKINS, []).indexOf(k) >= 0;
    }

    /** The picked one (KEY_SEL); the first of the row until the player picks. */
    private savedSkin(): SkinId {
        const k = this.ctx.storage.get<string>(KEY_SEL, '') as SkinId;
        return SKIN_IDS.indexOf(k) >= 0 && this.isSkinOpen(k) ? k : 'vang';
    }
    private setSkin(k: SkinId): void {
        this.skin = k;
        // repaint the waiting tank in the maze behind the start screen
        const p = this.player;
        if (p) {
            const sk = SKINS[k];
            drawHull(p.hull, p.s, sk.body, sk.dark, p.lw, sk.deco);
        }
    }
    /** Open tank tapped: used this round and the next ones. */
    private pickSkin(k: SkinId): void {
        if (this.phase !== 'start') return;
        this.ctx.storage.set(KEY_SEL, k);
        if (k === this.skin) return;
        this.setSkin(k);
        this.showStart();
    }

    /** 4 tanks (canvas "Màn bắt đầu"): ring = this round's tank, locked = faded + lock + "Xem QC" (rewarded ad). */
    private buildSkinRow(parent: Node, y: number): void {
        const U = this.U;
        makeText(parent, this.ctx.t('skinsTitle'), Math.round(12 * U), MUTED, 0, 'semi').node.setPosition(0, y + 44 * U);
        const r = 30 * U, gap = 86 * U;
        SKIN_IDS.forEach((k, i) => {
            const locked = !this.isSkinOpen(k);
            const n = makeNode('skin', parent, 2 * r + 10 * U, 2 * r + 10 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(CARD); g.circle(0, 0, r); g.fill();
            g.lineWidth = 4 * U; g.strokeColor = col(k === this.skin ? YEL : CARD2); g.circle(0, 0, r); g.stroke();
            const t = makeNode('tank', n, 2 * r, 2 * r);
            t.angle = 0;
            drawTank(t.addComponent(Graphics), 1.5 * U, SKINS[k].body, SKINS[k].dark, 2 * U, SKINS[k].deco);
            if (locked) {
                t.addComponent(UIOpacity).opacity = 100;
                const lk = makeNode('lock', n, 22 * U, 24 * U);
                lk.setPosition(r * 0.75, r * 0.75);
                const lg = lk.addComponent(Graphics);
                lg.lineWidth = 3 * U; lg.strokeColor = col(INK); lg.lineCap = Graphics.LineCap.ROUND;
                lg.arc(0, 2 * U, 5.5 * U, 0, Math.PI, false); lg.stroke();
                lg.fillColor = col(YEL); lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.fill();
                lg.lineWidth = 2.5 * U; lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.stroke();
                lg.fillColor = col(INK); lg.circle(0, -3 * U, 2 * U); lg.fill();
                // "Xem QC" pill with the ad icon
                const pw = 74 * U, ph = 20 * U;
                const pill = makeNode('ad', n, pw, ph);
                pill.setPosition(0, -r - 16 * U);
                const pg = pill.addComponent(Graphics);
                pg.fillColor = col(INK); pg.roundRect(-pw / 2 - 2 * U, -ph / 2 - 2 * U, pw + 4 * U, ph + 4 * U, ph / 2 + 2 * U); pg.fill();
                pg.fillColor = col(YEL); pg.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); pg.fill();
                const l = makeText(pill, this.ctx.t('watchAd'), Math.round(11 * U), INK, 0, 'bold');
                addBtnIcon(l, 'ad', Math.round(12 * U), col(INK));
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.unlockSkin(k); });
            } else {
                makeText(n, this.ctx.t(SKINS[k].nameKey), Math.round(12 * U), k === this.skin ? YEL : MUTED, 0, 'semi').node.setPosition(0, -r - 16 * U);
                // tap an open one = pick it (user 2026-12-25)
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.pickSkin(k); });
            }
        });
    }

    /** Locked tank tapped: rewarded ad through Core; watched to the end = open for good and used this round. */
    private unlockSkin(k: SkinId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_SKINS, []);
            if (list.indexOf(k) < 0) { list.push(k); this.ctx.storage.set(KEY_SKINS, list); }
            this.ctx.storage.set(KEY_SEL, k);
            if (this.phase !== 'start') return;
            this.setSkin(k);
            this.play('pickup');
            this.showStart();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUT, false)) { this.showTutorial(); return; }
        this.beginPlaying();
    }

    /** How to play: 5 lines + the stick / fire picture; tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial';
        this.updateMusic();
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 255;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(21, 26, 15, 215); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const top = this.top;
        const sc = this.fitScale();
        const y = (t: number) => top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(32 * U), CREAM, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(110));
        const cw = W - 44 * U, ch = 300 * U, cy = y(330);
        this.panel(g, 0, cy, cw, ch, 18 * U, CARD, 3 * U, 6 * U);
        ['how1', this.cfg.double ? 'how2d' : 'how2', 'how3', 'how4', 'how5'].forEach((key, i) => {
            const ly = cy + ch / 2 - 36 * U - i * 57 * U;
            g.fillColor = col(i === 2 || i === 4 ? RED : YEL); g.circle(-cw / 2 + 24 * U, ly, 6 * U); g.fill();
            const l = makeText(ov, this.ctx.t(key), Math.round(15 * U), CREAM, cw - 64 * U, 'medium');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(16 * U, ly);
        });
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(16 * U), YEL, 0, 'bold'), 2 * U, 0).node.setPosition(0, cy - ch / 2 - 30 * U);
        ov.on(Node.EventType.TOUCH_END, () => {
            this.play('button');
            this.ctx.storage.set(KEY_TUT, true);
            this.beginPlaying();
        });
        this.overlay = ov;
    }

    /** Result (Core's common layout). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.fxLayer.destroyAllChildren();
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(21, 26, 15, 225); g.rect(-W / 2, -H / 2, W, H); g.fill();
        // yellow / black stripe on top (gate look)
        for (let x = -W / 2, i = 0; x < W / 2; x += 24 * U, i++) { g.fillColor = col(i % 2 ? INK : YEL); g.rect(x, H / 2 - 10 * U, 24 * U, 10 * U); g.fill(); }
        const lines: string[] = [];
        const rows: [string, string][] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((n) => lines.push(this.ctx.t('unlocked', { game: n })));
            else if (o.progressText) lines.push(o.progressText);
            if (o.rank !== null) rows.push([this.ctx.t('rank'), '#' + o.rank]);
        }
        const pw = W - 48 * U;
        const ph = (330 + (o.newBest && !o.trial ? 40 : 0) + (o.trial ? 60 : 0) + (o.trial ? 0 : 34) + lines.length * 30 + rows.length * 34) * U;
        const cy = 90 * U;
        this.panel(g, 0, cy, pw, ph, 24 * U, CARD, 3 * U, 8 * U);
        let yy = cy + ph / 2 - 40 * U;
        outlined(makeText(ov, ` ${this.ctx.t(o.trial ? 'trialOver' : 'out')} `, Math.round((o.trial ? 30 : 38) * U), RED, 0, 'display'), 3 * U, 0).node.setPosition(0, yy);
        yy -= 40 * U;
        const reason = this.lastHitSelf ? this.ctx.t('bySelf') : this.ctx.t('byEnemy', { name: this.lastHitName || this.ctx.t('eThuong') });
        makeText(ov, reason, Math.round(14 * U), MUTED, pw - 40 * U, 'semi').node.setPosition(0, yy);
        yy -= 62 * U;
        outlined(makeText(ov, ` ${o.score} `, Math.round(84 * U), YEL, 0, 'display'), 4 * U, 0).node.setPosition(0, yy);
        yy -= 66 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 28 * U;
            this.panel(g, 0, yy, bw, bh, bh / 2, YEL, 3 * U, 0);
            const nb = makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'bold');
            nb.node.setPosition(0, yy); nb.node.angle = 3;
            yy -= 40 * U;
        }
        const rw = pw - 44 * U;
        const row = (k: string, v: string, vc: string, kind: FontKind = 'semi') => {
            const a = makeText(ov, k, Math.round(15 * U), CREAM, rw, kind); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, yy);
            const b = makeText(ov, v, Math.round(15 * U), vc, rw, 'bold'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, yy);
            yy -= 28 * U;
        };
        row(this.ctx.t('rowMazes', { n: this.mazesDone }), '', YEL);
        row(this.ctx.t('rowKills', { n: this.kills }), '', YEL);
        g.fillColor = col(CARD2); g.rect(-rw / 2, yy + 12 * U, rw, 2 * U); g.fill();
        yy -= 4 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(14 * U), MUTED, rw, 'medium').node.setPosition(0, yy - 14 * U);
            yy -= 60 * U;
        } else {
            row(this.ctx.t('bestLine'), String(o.best), CREAM, 'bold');
            yy -= 6 * U;
        }
        for (const line of lines) {
            const l = makeText(ov, line, Math.round(13 * U), MUTED, rw, 'medium'); l.horizontalAlign = HorizontalTextAlignment.LEFT; l.node.setPosition(0, yy);
            yy -= 30 * U;
        }
        for (const r of rows) row(r[0], r[1], CREAM);
        const by = cy - ph / 2 - 60 * U;
        const bw = 290 * U;
        const first = o.trial
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, YEL, () => this.ctx.requestTrialAgain(), 16, 'ad', 'bold')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, YEL, () => this.ctx.requestRestart(), 26, 'retry', 'display');
        first.setPosition(0, by);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 50 * U, CREAM, () => this.ctx.requestExit(), 17, 'map', 'bold').setPosition(0, by - 78 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 50 * U, CREAM, () => this.changePick(), 15, 'swap', 'bold').setPosition(-(hw / 2 + 5 * U), by - 78 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 50 * U, CREAM, () => this.ctx.requestExit(), 15, 'map', 'bold').setPosition(hw / 2 + 5 * U, by - 78 * U);
        }
        ov.setScale(0.92, 0.92, 1);
        tween(ov).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.overlay = ov;
    }

    // ---------------------------------------------------------------- drawing helpers

    /** Flat card: dark border + thicker dark bottom edge (Core style). */
    private panel(g: Graphics, cx: number, cy: number, w: number, h: number, r: number, fill: string, border: number, bottom: number): void {
        g.fillColor = col(INK);
        g.roundRect(cx - w / 2 - border, cy - h / 2 - border - bottom, w + border * 2, h + border * 2 + bottom, r + border);
        g.fill();
        g.fillColor = col(fill);
        g.roundRect(cx - w / 2, cy - h / 2, w, h, r);
        g.fill();
    }
    private button(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, size: number, icon: BtnIcon, kind: FontKind): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        const g = n.addComponent(Graphics);
        this.panel(g, 0, 0, w, h, 16 * U, fill, 3 * U, 6 * U);
        const lbl = makeText(n, s, Math.round(size * U), INK, 0, kind);
        addBtnIcon(lbl, icon, Math.round(size * (kind === 'display' ? 0.8 : 1.1) * U), col(INK));
        n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
        n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
        n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); onTap(); });
        return n;
    }
}

registerGame(NS, (ctx) => new TangMeCung(ctx));
