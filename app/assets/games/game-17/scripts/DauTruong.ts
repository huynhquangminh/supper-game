import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, AudioClip, AudioSource,
    EventTouch, tween, Tween, Vec3, Vec2, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-17 – Đấu Trường / Arena Brawl (tên tạm; see GAME-DESIGN.md next to this folder). STEP 1 (MVP).
 *
 * Round Roman arena seen from above, fighters drawn side-on (user 2026-12-19). 4 gates always open: every random
 * 2–4 s one enemy walks out of a random gate, no cap on enemies (hidden safety cap 30, user OK). Drag anywhere:
 * the gladiator follows the finger and faces the horizontal drag direction; quick tap = slash, hits only in front
 * (user). Enemies walk to the player and slash every random 2–4 s without warning (user refused the "!").
 * 5 HP, no clock (user), score = enemy level. Dead enemies turn black and dissolve into smoke (user).
 *
 * Step 1 = arena + Roman background, Tân Binh, drag / turn / slash, the 3 level-1 enemies (Ngư Thủ, Lính Gậy,
 * Lính Giáo from 10 points), HP, score, start / how-to / result screens, sound effects (user 2026-12-19).
 * The round opens with 3 enemies from 3 different gates (user 2026-12-19).
 * Step 2: level 2–3 enemies, difficulty table, items, cheer texts, sounds ("bịch bịch"). Step 3: character row
 * unlocked by rewarded ads, icon + cover, music.
 *
 * FONTS = design canvas https://claude.ai/artifact/8pzJRwvMRGLZKqEGPJpQ5K (CLAUDE.md rule 5): Be Vietnam Pro,
 * own copies in fonts/ (SIL OFL), cut to Latin + Vietnamese:
 *   display = Be Vietnam Pro 800 (ExtraBold): title (~52), HUD score (34), Play (24) / Play again, banners, "+1", result score, buttons
 *   semi    = Be Vietnam Pro 600 (SemiBold): labels ("MÁU", "KỶ LỤC", "Kỷ lục n"), result rows, small buttons
 *   medium  = Be Vietnam Pro 500 (Medium): body text (how-to lines, notes)
 * Colours (canvas): main bronze #9A6A3A, ink #1B2030, sky #2A2140, sand #E0C08A, arena wall #6B4A2E, stone #B88D5E,
 *   HP #E5484D, gold #FFD45C, enemy eyes #FF4D4D.
 *
 * Fighters = the canvas component "Hero" (SVG 200×250, feet at (100, 222)), redrawn here with Graphics, one node per
 * part (legs, body, weapon) so the parts can move: legs step, body bobs, the weapon swings around the hand.
 * A fighter faces right when drawn; facing left = the "flip" node scaled -1 on x.
 *
 * Dev (browser Preview): ?daGod=1 (no damage), ?daScore=N (start with N points, to see later enemies),
 *   ?daSword=1 (Kiếm Dài drops right away and again 2 s after it runs out).
 * Keyboard: arrows / WASD walk, Space slashes.
 * Sizes: design px of the 390×844 canvas × S (S = U·k, U = width / 390, k shrinks short screens). Origin = screen
 * centre, y up. Arena positions are relative to the arena centre.
 */
const NS = 'game-17';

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

// ---------------------------------------------------------------- tunables ([Đề xuất] unless marked; tune after play-testing)

const T = {
    hpMax: 100,               // user 2026-12-19: one continuous bar, green -> red
    potionHeal: 30,           // [Đề xuất] Bình Máu heals 30
    potionBelow: 50,          // user: the potion only shows up while HP < 50
    potionFirst: 1.5, potionGap: 6,   // [Đề xuất] first potion 1.5 s after HP drops under 50, then every 6 s while still under 50
    itemFrom: 5,              // user: items appear from 5 points
    itemLife: 8, itemBlink: 2, pickR: 22,
    shieldTime: 10,
    // Kiếm Dài (user 2026-12-29): longer blade for 5 s, one slash hits up to 4 enemies. Reach / height / timing [Đề xuất]
    swordTime: 5, swordMaxHits: 4, swordReach: 92, swordTall: 34,
    swordExtra: 85,           // blade gets longer by this (SVG units; × playerScale = 34 design px, same as the extra reach)
    swordFrom: 10, swordFirst: 4, swordGap: 18,
    rageMax: 100, rageHit: 10,          // [Đề xuất] each hit fills 10% of the rage bar (user 2026-12-27: thanh nộ)
    holdTime: 0.35, spinR: 74, spinMax: 5,   // hold a finger still 0.35 s = spin slash; kills up to 5 enemies within 74 px (user: tối đa 5)
    comboGap: 2,                        // kills less than 2 s apart = combo
    cheerEvery: 4,                      // [Đề xuất] the crowd roars at combo 4, 8, 12...
    giftChance: 0.5, potionSmall: 15,   // [Đề xuất] then throws a small potion half of the time
    booHits: 3, booWindow: 6, booCd: 8, // [Đề xuất] 3 hits taken within 6 s = boos (at most every 8 s)
    inv: 0.8,                 // [Đề xuất] seconds without damage after a hit
    playerSpeed: 240,         // max walking speed (design px/s)
    dragGain: 1,              // player moves 1:1 with the finger
    dragLag: 90,              // finger movement not walked yet is capped to this (design px)
    tapTime: 0.25, tapMove: 12,
    slashCd: 0.32,
    slashReach: 58, slashBack: 6, slashTall: 26,   // hit zone in front of the player (design px)
    slashMaxHits: 2,          // user 2026-12-19: one slash hits only the 2 closest enemies in front
    backShare: 0.5,           // user 2026-12-19: enemies also go round to the player's back ([Đề xuất] half of them)
    spawnMin: 1.5, spawnMax: 2.5, // user 2026-12-19: one enemy every random 1.5–2.5 s (was 2–4)
    atkMin: 2, atkMax: 4,     // user: each enemy slashes every random 2–4 s, no warning
    maxEnemies: 30,           // hidden safety cap (user OK 2026-12-19)
    firstSpawn: 1.0,
    openingEnemies: 3,        // user 2026-12-19: 3 enemies when the round starts
    floorR: 178, wallR: 194, crowdR: 218, gateR: 186,   // user 2026-12-19: bigger arena (was 154 / 170 / 190)
    playerScale: 0.4, enemyScale: 0.35,
};

type EnemyKind = 'ngu' | 'gay' | 'giao' | 'rieu' | 'khien' | 'muung' | 'khonglo' | 'chuy' | 'cung';
/** dmg (user 2026-12-19): level 1 = 15, level 2 = 25, level 3 = 40 HP. */
interface EnemySpec { lv: number; hits: number; speed: number; reach: number; dmg: number; from: number; top: number; nameKey: string }   // top = SVG y of the head top (HP bar above it)
/** GAME-DESIGN "Kẻ địch" (levels / hits / damage: user; speed, reach, first score: [Đề xuất]). */
const ENEMIES: Record<EnemyKind, EnemySpec> = {
    ngu:  { lv: 1, hits: 1, speed: 62, reach: 60, dmg: 15, from: 0,  top: 100, nameKey: 'eNgu' },
    gay:  { lv: 1, hits: 1, speed: 48, reach: 42, dmg: 15, from: 0,  top: 92,  nameKey: 'eGay' },
    giao: { lv: 1, hits: 1, speed: 50, reach: 60, dmg: 15, from: 10, top: 97,  nameKey: 'eGiao' },
    khien:   { lv: 2, hits: 2, speed: 40, reach: 44, dmg: 25, from: 0, top: 92, nameKey: 'eKhien' },
    muung:   { lv: 2, hits: 2, speed: 60, reach: 50, dmg: 25, from: 0, top: 86, nameKey: 'eMuUng' },
    khonglo: { lv: 3, hits: 3, speed: 30, reach: 56, dmg: 40, from: 0, top: 70, nameKey: 'eKhongLo' },
    // user 2026-12-24: Lính Rìu (level 1, axe) and Thủ Lĩnh Chùy (level 3, spiked mace); speed / reach [Đề xuất]
    rieu:    { lv: 1, hits: 1, speed: 54, reach: 48, dmg: 15, from: 0, top: 88, nameKey: 'eRieu' },
    chuy:    { lv: 3, hits: 3, speed: 44, reach: 52, dmg: 40, from: 0, top: 64, nameKey: 'eChuy' },
    // Cung Thủ (user 2026-12-20): from 40 points, shoots from the edge. [Đề xuất] 1 hit, arrow -15, +2 points
    cung:    { lv: 1, hits: 1, speed: 70, reach: 0,  dmg: 15, from: 40, top: 84, nameKey: 'eCung' },
};
/** Archers (user 2026-12-20; numbers [Đề xuất]). */
/** From 90 points (user 2026-12-20): every 5 points one more level-2 enemy, every 10 points one more level-3, right away. */
const LATE = { from: 90, l2Every: 5, l3Every: 10 };
const ARCHER = { from: 40, chance: 0.22, max: 3,   // max 3: user 2026-12-27
    edge: 0.86, pause: 0.5, aim: 0.75, after: 0.5, arrowSpeed: 330, points: 2 };
/** Level 1 kinds drawn at random; level 2 / 3 come by count (user 2026-12-19): every 10 level-1 -> 2 level-2, every 20 level-1 -> 1 level-3. */
const ENEMY_IDS: EnemyKind[] = ['ngu', 'gay', 'giao', 'rieu'];
const LEVEL3: EnemyKind[] = ['khonglo', 'chuy'];
const LEVEL2: EnemyKind[] = ['khien', 'muung'];


// ---------------------------------------------------------------- colours / strings

const colorCache = new Map<string, Color>();
function col(hex: string): Color {
    let c = colorCache.get(hex);
    if (!c) { c = new Color().fromHEX(hex); colorCache.set(hex, c); }
    return c;
}
const INK = '#1B2030', CREAM = '#FFF6E2', GOLD = '#FFD45C', MUTED = '#B7B0D6', RED = '#E5484D', HP_OFF = '#3A2A30';
const SKY = '#2A2140', SAND = '#E0C08A', SAND_LINE = '#C9A46A', WALL = '#6B4A2E', STONE = '#B88D5E', STONE_DARK = '#9A7448';
const ARCH = '#3A2A1E', GATE = '#1A1209', BANNER = '#B3242C', BRONZE = '#E0A93B', GROUND = '#4A3A30', GROUND_DARK = '#3A2D25';
const COLUMN = '#D8C3A0', COLUMN_LINE = '#B8A07A', FLAME = '#FF9F1C', CARD = '#2E2448', CARD2 = '#3D3160';
const DEAD = '#15141A';
const CROWD = ['#E5484D', '#F6C64F', '#6CC0B3', '#EFE6D2', '#8F5CF0', '#C46B3C'];

const STRINGS = {
    vi: {
        waitTap: 'Chạm để chơi', waitHint: 'Kéo để đi, chạm để chém',
        heroesTitle: 'ĐẤU SĨ CỦA BẠN · CHẠM ĐỂ CHỌN', watchAd: 'Xem QC', hTan: 'Tân Binh', hRiu: 'Lực Sĩ Rìu', hBach: 'Bách Phu Trưởng', hVoDich: 'Nhà Vô Địch',
        title: 'ĐẤU TRƯỜNG', play: 'Chơi', howTo: 'Cách chơi', best: 'KỶ LỤC', hp: 'MÁU', bestSmall: 'Kỷ lục {n}',
        drag1: 'KÉO TAY Ở ĐÂY', drag2: 'Kéo để đi · Chạm để chém',
        how1: 'Kéo tay ở đâu cũng được: đấu sĩ đi theo và tự quay mặt theo hướng kéo',
        how2: 'Chạm nhanh để chém, chỉ trúng kẻ địch phía trước mặt',
        how3: 'Kẻ địch ra từ 4 cửa, càng lúc càng đông. Đứng trước mặt chúng là bị chém',
        how4: 'Hạ địch để ghi điểm. Đi qua để nhặt Bình Máu, Vùng Khiên, Kiếm Dài (chém 4 địch). Hết máu là thua',
        minusHp: '-{n} MÁU', plusHp: '+{n} MÁU', blocked: 'CHẶN!', gotShield: 'VÙNG KHIÊN!',
        chipShield: 'VÙNG KHIÊN {n}s', gotSword: 'KIẾM DÀI!', chipSword: 'KIẾM DÀI {n}s',
        tapToStart: 'CHẠM ĐỂ BẮT ĐẦU', fight: 'ĐẤU!', plus: '+{n}',
        out: 'GỤC NGÃ!', byEnemy: 'Bị {name} hạ', trialOver: 'HẾT VÁN CHƠI THỬ',
        eNgu: 'Ngư Thủ', eGay: 'Lính Gậy', eGiao: 'Lính Giáo', eKhien: 'Lính Khiên', eMuUng: 'Mũ Ưng', eKhongLo: 'Gã Khổng Lồ', eCung: 'Cung Thủ', eRieu: 'Lính Rìu', eChuy: 'Thủ Lĩnh Chùy',
        hit1: 'TRÚNG RỒI!', hit2: 'THÊM NHÁT NỮA!', kill2a: 'TUYỆT!', kill2b: 'ĐẸP LẮM!', kill3a: 'QUÁ ĐỈNH!', kill3b: 'VÔ ĐỊCH!',
        rowKills: 'Hạ {n} kẻ địch', rowTime: 'Trụ được {n} giây',
        newBest: 'Kỷ lục mới!', bestLine: 'Kỷ lục',
        rage: 'NỘ', rageFull: 'ĐẦY NỘ! GIỮ NGÓN TAY ĐỂ CHÉM XOAY', spin: 'CHÉM XOAY!', combo: 'LIÊN HOÀN ×{n}', crowdCheer: 'KHÁN GIẢ REO HÒ!', crowdBoo: 'KHÁN GIẢ LA Ó!',
        changePick: 'Đổi nhân vật', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Xem QC chơi thử thêm 1 ván',
        trialNote: 'Ván chơi thử không tính hạng\nvà không tính mở khóa.', unlocked: 'Đã mở khóa {game}!', rank: 'Hạng tạm thời (3 ngày)',
    },
    en: {
        waitTap: 'Tap to play', waitHint: 'Drag to move, tap to strike',
        heroesTitle: 'YOUR GLADIATOR · TAP TO PICK', watchAd: 'Watch ad', hTan: 'Recruit', hRiu: 'Axe Brawler', hBach: 'Centurion', hVoDich: 'Champion',
        title: 'ARENA BRAWL', play: 'Play', howTo: 'How to play', best: 'BEST', hp: 'HP', bestSmall: 'Best {n}',
        drag1: 'DRAG HERE', drag2: 'Drag to move · Tap to slash',
        how1: 'Drag anywhere: your gladiator follows and turns the way you drag',
        how2: 'Quick tap to slash. It only hits foes in front of you',
        how3: 'Foes walk out of 4 gates, more and more of them. Stand in front of one and you get hit',
        how4: 'Take foes down to score. Walk over a Potion, Back Guard or Long Blade (5 s, hits 4 foes). No HP left: it is over',
        minusHp: '-{n} HP', plusHp: '+{n} HP', blocked: 'BLOCKED!', gotShield: 'BACK GUARD!',
        chipShield: 'BACK GUARD {n}s', gotSword: 'LONG BLADE!', chipSword: 'LONG BLADE {n}s',
        tapToStart: 'TAP TO START', fight: 'FIGHT!', plus: '+{n}',
        out: 'DEFEATED!', byEnemy: 'Taken down by a {name}', trialOver: 'TRIAL OVER',
        eNgu: 'Net Fighter', eGay: 'Club Brute', eGiao: 'Spear Rookie', eKhien: 'Shield Guard', eMuUng: 'Hawk Helm', eKhongLo: 'Iron Giant', eCung: 'Archer', eRieu: 'Axe Raider', eChuy: 'Mace Captain',
        hit1: 'HIT!', hit2: 'ONE MORE!', kill2a: 'GREAT!', kill2b: 'NICE ONE!', kill3a: 'AWESOME!', kill3b: 'CHAMPION!',
        rowKills: '{n} foes down', rowTime: 'Survived {n} s',
        newBest: 'New best!', bestLine: 'Best',
        rage: 'RAGE', rageFull: 'RAGE FULL! HOLD A FINGER TO SPIN', spin: 'SPIN SLASH!', combo: 'COMBO ×{n}', crowdCheer: 'THE CROWD ROARS!', crowdBoo: 'THE CROWD BOOS!',
        changePick: 'Change hero', again: 'Play again', toMap: 'Back to map', trialAgain: 'Watch an ad to try again',
        trialNote: "Trial rounds don't count for\nranking or unlocking.", unlocked: '{game} unlocked!', rank: 'Temporary rank (3 days)',
    },
};
const KEY_TUT = 'tutSeen';

type ItemKind = 'potion' | 'shield' | 'sword' | 'gift';   // gift = small potion thrown by the crowd (user 2026-12-27)
/** Items (user 2026-12-19): Vùng Khiên from 5 points; Bình Máu whenever HP < 50 (own timer); Kiếm Dài from 10 points (own timer, user 2026-12-29). Giày Gió dropped (user). At most one of each on the sand. */
interface Item { kind: ItemKind; x: number; y: number; t: number; node: Node; op: UIOpacity }
const HP_FULL = '#6CC58A', HP_MID = '#F6C64F';
/** art-src/game-17/sfx.py. hit = "bịch bịch" (user 2026-12-19). */
const MUSIC_VOL = 0.16;   // the file is mastered louder than the other games' loops
const SOUNDS = ['hit', 'swing', 'smoke', 'hurt', 'fight', 'button', 'lose', 'pickup', 'block', 'cheer', 'boo', 'rage', 'spin'] as const;
type SoundName = typeof SOUNDS[number];

// ---------------------------------------------------------------- fonts

type FontKind = 'display' | 'semi' | 'medium';
const FONTS: Record<FontKind, TTFFont | null> = { display: null, semi: null, medium: null };
const FONT_FILES: Record<FontKind, string> = {
    display: 'fonts/BeVietnamPro-ExtraBold', semi: 'fonts/BeVietnamPro-SemiBold', medium: 'fonts/BeVietnamPro-Medium',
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
/** HP bar colour: green (full) -> yellow (half) -> red (empty). */
function hpColor(f: number): Color {
    const a = new Color().fromHEX(f > 0.5 ? HP_MID : RED), b = new Color().fromHEX(f > 0.5 ? HP_FULL : HP_MID);
    const t = f > 0.5 ? (f - 0.5) * 2 : f * 2;
    return new Color(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, 255);
}
function devNum(key: string, def: number, min: number, max: number): number {
    const loc = (globalThis as { location?: { search?: string } }).location;
    if (!loc || !loc.search) return def;
    const m = new RegExp('[?&]' + key + '=([0-9]+)').exec(loc.search);
    return m ? clamp(parseInt(m[1], 10), min, max) : def;
}

// ---------------------------------------------------------------- fighters (canvas component "Hero", SVG 200×250, feet at (100, 222))

type Part = 'back' | 'legL' | 'legR' | 'body' | 'weapon';   // back = cape behind the legs, moves with the body
type Shape =
    | { t: 'r'; p: Part; x: number; y: number; w: number; h: number; r: number; f: string }
    | { t: 'c'; p: Part; x: number; y: number; r: number; f: string; lw: number }
    | { t: 'p'; p: Part; d: string; f: string }
    | { t: 'l'; p: Part; d: string; s: string; lw: number };
interface HeroSpec { shapes: Shape[]; pivot: [number, number] }
const R = (p: Part, x: number, y: number, w: number, h: number, r: number, f: string): Shape => ({ t: 'r', p, x, y, w, h, r, f });
const C = (p: Part, x: number, y: number, r: number, f: string, lw = 3): Shape => ({ t: 'c', p, x, y, r, f, lw });
const P = (p: Part, d: string, f: string): Shape => ({ t: 'p', p, d, f });
const L = (p: Part, d: string, s: string, lw: number): Shape => ({ t: 'l', p, d, s, lw });

/** Tân Binh (Recruit), the player in step 1: closest to the user's original layer. */
const HERO_TAN_BINH: HeroSpec = {
    pivot: [126, 150],
    shapes: [
        R('legL', 86, 186, 12, 36, 0, '#3C4A66'), R('legR', 104, 186, 12, 36, 0, '#3C4A66'),
        R('body', 78, 138, 46, 50, 4, '#B7C6E6'), R('body', 78, 170, 46, 7, 0, '#6B4A33'),
        R('body', 83, 100, 34, 38, 5, '#D3DEF3'), R('body', 100, 114, 12, 4, 1, INK),
        P('weapon', 'M121 148 L94 38 L101 26 L107 40 L129 146 Z', '#EEF3F8'),
        L('weapon', 'M100 40 L124 144', '#B9C4D2', 2),
        P('weapon', 'M107 151 L141 140 L143 147 L109 158 Z', BRONZE),
        C('weapon', 126, 150, 7, '#B7C6E6'),
    ],
};
/** Level-1 enemies (canvas "Kẻ địch"), red eyes. */
const HERO_ENEMY: Record<EnemyKind, HeroSpec> = {
    ngu: {
        pivot: [137.5, 152],
        shapes: [
            R('legL', 86, 186, 12, 36, 0, '#2F4A52'), R('legR', 104, 186, 12, 36, 0, '#2F4A52'),
            R('body', 78, 138, 46, 50, 4, '#6CC0B3'), R('body', 78, 170, 46, 7, 0, '#2F4A52'),
            R('body', 83, 100, 34, 38, 5, '#BFE6DF'), R('body', 83, 106, 34, 6, 0, '#E05A4F'),
            R('body', 100, 118, 12, 4, 1, '#FF4D4D'),
            P('body', 'M74 134 L94 140 L92 156 L72 150 Z', '#C9D3DD'),
            C('body', 66, 178, 15, '#D8C79A'),
            L('body', 'M56 170 L76 186 M56 186 L76 170 M66 163 L66 193', INK, 2),
            R('weapon', 134, 44, 7, 176, 2, '#8B5A35'),
            P('weapon', 'M123 60 L123 36 L127 30 L130 36 L130 52 L134 52 L134 26 L137.5 18 L141 26 L141 52 L145 52 L145 36 L148 30 L152 36 L152 60 Z', '#E8EEF5'),
            C('weapon', 137.5, 152, 6, '#6CC0B3'),
        ],
    },
    gay: {
        pivot: [131, 164],
        shapes: [
            R('legL', 86, 188, 12, 34, 0, '#4B3F33'), R('legR', 104, 188, 12, 34, 0, '#4B3F33'),
            P('body', 'M78 138 L124 138 L124 186 L118 194 L112 186 L106 194 L100 186 L94 194 L88 186 L82 194 L78 186 Z', '#9C8F7A'),
            L('body', 'M78 166 L124 170', '#5A4636', 4),
            R('body', 83, 100, 34, 38, 5, '#E8C39E'),
            P('body', 'M83 110 L83 100 L90 93 L96 100 L102 92 L108 100 L114 93 L117 100 L117 110 Z', '#4B3326'),
            R('body', 100, 118, 12, 4, 1, '#FF4D4D'),
            P('weapon', 'M126 164 L131 104 Q137 90 147 99 L137 166 Z', '#8B5A35'),
            C('weapon', 137, 112, 2.5, '#5A3A22', 1.5), C('weapon', 135, 130, 2.5, '#5A3A22', 1.5),
            C('weapon', 131, 164, 6, '#E8C39E'),
        ],
    },
    giao: {
        pivot: [137, 156],
        shapes: [
            R('legL', 86, 186, 12, 36, 0, '#3A4A2C'), R('legR', 104, 186, 12, 36, 0, '#3A4A2C'),
            R('body', 78, 138, 46, 50, 4, '#7FA860'), R('body', 78, 170, 46, 7, 0, '#5A4636'),
            R('body', 83, 100, 34, 38, 5, '#E8C39E'), R('body', 81, 97, 38, 15, 6, '#9AA6B2'),
            R('body', 100, 119, 12, 4, 1, '#FF4D4D'),
            R('weapon', 134, 60, 6, 160, 2, '#8B5A35'),
            P('weapon', 'M130 64 L137 34 L144 64 Z', '#E8EEF5'),
            C('weapon', 137, 156, 6, '#7FA860'),
        ],
    },
    khien: {
        pivot: [130, 162],
        shapes: [
            R('legL', 86, 186, 12, 36, 0, '#5A4636'),
            R('legR', 104, 186, 12, 36, 0, '#5A4636'),
            R('legL', 83, 198, 18, 16, 2, '#D9A55B'),
            R('body', 78, 138, 46, 50, 4, '#E9D3AD'),
            R('body', 78, 168, 46, 8, 0, '#7A4A2B'),
            P('body', 'M90 92 L112 92 L109 101 L93 101 Z', '#C0392B'),
            R('body', 83, 100, 34, 38, 5, '#D9A55B'),
            R('body', 98, 114, 15, 5, 1, '#FF4D4D'),
            P('weapon', 'M126 152 L126 106 L130 96 L134 106 L134 152 Z', '#E8EEF5'),
            R('weapon', 118, 150, 24, 6, 2, '#E0A93B'),
            R('weapon', 127, 156, 6, 12, 0, '#7A4A2B'),
            C('weapon', 130, 171, 4, '#E0A93B', 3),
            R('body', 56, 128, 36, 62, 6, '#C0392B'),
            L('body', 'M62 134 L86 134 L86 184 L62 184 Z', '#E0A93B', 2.5),
            C('body', 74, 159, 6, '#E0A93B', 3),
        ],
    },
    muung: {
        pivot: [132, 165],
        shapes: [
            R('legL', 86, 186, 12, 36, 0, '#3B2A3A'),
            R('legR', 104, 186, 12, 36, 0, '#3B2A3A'),
            R('legL', 84, 192, 16, 26, 3, '#D9A55B'),
            R('legR', 102, 192, 16, 26, 3, '#D9A55B'),
            R('body', 78, 138, 46, 50, 4, '#8E4A6B'),
            R('body', 78, 170, 46, 7, 0, '#E0A93B'),
            P('body', 'M88 100 Q98 74 122 88 L114 100 Z', '#E0E6EE'),
            R('body', 83, 100, 34, 38, 5, '#C9A24A'),
            R('body', 77, 112, 46, 6, 3, '#C9A24A'),
            R('body', 98, 123, 15, 4, 1, '#FF4D4D'),
            P('weapon', 'M128 156 L130 120 Q132 98 149 91 Q139 105 137 122 L136 156 Z', '#EEF3F8'),
            R('weapon', 120, 154, 24, 6, 2, '#E0A93B'),
            C('weapon', 132, 165, 6, '#8E4A6B', 3),
            R('body', 58, 134, 30, 36, 4, '#3D6FB3'),
            C('body', 73, 152, 5, '#E0A93B', 3),
        ],
    },
    khonglo: {
        pivot: [147.5, 160],
        shapes: [
            R('legL', 80, 188, 18, 36, 0, '#3A2E2E'),
            R('legR', 104, 188, 18, 36, 0, '#3A2E2E'),
            R('body', 66, 124, 70, 66, 6, '#7A2F2F'),
            R('body', 66, 168, 70, 10, 0, '#3A2E2E'),
            R('body', 94, 166, 14, 14, 2, '#E0A93B'),
            P('body', 'M62 128 Q72 112 88 124 L88 138 L62 138 Z', '#A07850'),
            P('body', 'M140 128 Q130 112 114 124 L114 138 L140 138 Z', '#A07850'),
            P('body', 'M82 92 Q68 84 70 68 Q76 82 86 86 Z', '#EFE6D2'),
            P('body', 'M120 92 Q134 84 132 68 Q126 82 116 86 Z', '#EFE6D2'),
            R('body', 80, 82, 42, 44, 6, '#5C6470'),
            R('body', 92, 100, 22, 6, 1, '#FF4D4D'),
            R('weapon', 144, 58, 7, 122, 2, '#6B4A33'),
            R('weapon', 130, 42, 36, 26, 3, '#8A93A0'),
            L('weapon', 'M138 42 L138 68 M158 42 L158 68', '#1B2030', 2),
            C('weapon', 147.5, 160, 8, '#7A2F2F', 3),
        ],
    },
    cung: {
        pivot: [134, 150],
        shapes: [
            R('back', 68, 122, 14, 48, 3, '#8B5A35'),
            P('back', 'M69 122 L72 110 L75 122 Z', '#E5484D'),
            P('back', 'M75 122 L78 108 L81 122 Z', '#E5484D'),
            R('legL', 86, 186, 12, 36, 0, '#3E3428'),
            R('legR', 104, 186, 12, 36, 0, '#3E3428'),
            R('body', 78, 138, 46, 50, 4, '#6E9152'),
            R('body', 78, 170, 46, 7, 0, '#5A4636'),
            L('body', 'M80 142 L122 174', '#5A4636', 4),
            R('body', 83, 100, 34, 38, 5, '#E8C39E'),
            P('body', 'M79 124 L79 104 Q79 90 100 84 Q121 90 121 104 L121 124 L115 124 L115 108 Q100 100 85 108 L85 124 Z', '#3F5E3A'),
            R('body', 100, 114, 12, 4, 1, '#FF4D4D'),
            L('weapon', 'M130 102 Q156 150 130 198', '#1B2030', 8),
            L('weapon', 'M130 102 Q156 150 130 198', '#A0643C', 4.5),
            L('weapon', 'M130 102 L130 198', '#EFE6D2', 1.5),
            L('weapon', 'M126 150 L160 150', '#1B2030', 2.5),
            P('weapon', 'M160 145 L168 150 L160 155 Z', '#E8EEF5'),
            C('weapon', 134, 150, 6, '#6E9152', 3),
        ],
    },
    rieu: {
        pivot: [137, 160],
        shapes: [
            R('legL', 86, 186, 12, 36, 0, '#3F3A4A'),
            R('legR', 104, 186, 12, 36, 0, '#3F3A4A'),
            R('body', 78, 138, 46, 50, 4, '#5E7A99'),
            R('body', 78, 138, 14, 50, 3, '#7A4A2B'),
            R('body', 110, 138, 14, 50, 3, '#7A4A2B'),
            R('body', 78, 170, 46, 7, 0, '#3A2A22'),
            P('body', 'M90 101 Q100 86 110 101 Z', '#6B3E22'),
            R('body', 83, 100, 34, 38, 5, '#E8C39E'),
            P('body', 'M83 121 L117 121 L117 128 Q100 146 83 128 Z', '#6B3E22'),
            R('body', 100, 112, 12, 4, 1, '#FF4D4D'),
            R('weapon', 134, 88, 6, 94, 2, '#8B5A35'),
            P('weapon', 'M139 90 Q164 84 166 108 Q152 101 139 110 Z', '#C9D3DD'),
            P('weapon', 'M134 96 L125 100 L134 104 Z', '#C9D3DD'),
            C('weapon', 137, 160, 6, '#5E7A99', 3),
        ],
    },
    chuy: {
        pivot: [143.5, 166],
        shapes: [
            P('back', 'M76 136 L126 136 L140 222 L62 222 Z', '#5C1F2A'),
            R('legL', 84, 186, 14, 36, 0, '#2B2F3A'),
            R('legR', 104, 186, 14, 36, 0, '#2B2F3A'),
            R('legL', 82, 196, 18, 20, 3, '#6E7684'),
            R('legR', 102, 196, 18, 20, 3, '#6E7684'),
            R('body', 74, 132, 54, 58, 5, '#3A3F4C'),
            P('body', 'M80 138 L122 138 L118 166 Q101 174 84 166 Z', '#6E7684'),
            R('body', 74, 170, 54, 8, 0, '#1F2330'),
            R('body', 96, 168, 10, 12, 2, '#E0A93B'),
            C('body', 76, 138, 10, '#6E7684', 3),
            C('body', 126, 138, 10, '#6E7684', 3),
            P('body', 'M92 90 Q100 62 122 66 Q110 74 110 90 Z', '#C0392B'),
            R('body', 81, 90, 40, 44, 6, '#6E7684'),
            R('body', 92, 108, 22, 5, 1, '#FF4D4D'),
            R('weapon', 140, 96, 7, 76, 2, '#5A3A22'),
            P('weapon', 'M143.5 70 L148 79 L139 79 Z M163 90 L154 95 L154 85 Z M124 90 L133 85 L133 95 Z M143.5 110 L139 101 L148 101 Z', '#C9D3DD'),
            C('weapon', 143.5, 90, 13, '#8A93A0', 3),
            C('weapon', 143.5, 166, 7, '#3A3F4C', 3),
        ],
    },
};

/** Lực Sĩ Rìu (Axe Brawler), open from the start (user 2026-12-27: replaces Sừng Trâu). Single squared axe blade, red bandana. */
const HERO_LUC_SI_RIU: HeroSpec = {
    pivot: [131, 160],
    shapes: [
        R('legL', 86, 186, 12, 36, 0, '#4A3A2A'),
        R('legR', 104, 186, 12, 36, 0, '#4A3A2A'),
        R('body', 78, 138, 46, 50, 4, '#D9A441'),
        L('body', 'M80 140 L122 176', '#7A4A2B', 5),
        R('body', 78, 170, 46, 7, 0, '#7A4A2B'),
        P('body', 'M84 104 L71 97 L73 112 Z', '#C0392B'),
        R('body', 83, 100, 34, 38, 5, '#F2C9A0'),
        P('body', 'M83 124 L117 124 L117 130 Q100 142 83 130 Z', '#5A3A22'),
        R('body', 83, 100, 34, 9, 4, '#C0392B'),
        R('body', 102, 114, 10, 4, 1, '#1B2030'),
        R('weapon', 128, 74, 6, 100, 2, '#8B5A35'),
        P('weapon', 'M134 76 L158 72 L158 100 L134 96 Z', '#D3DEF3'),   // one straight, squared blade (user 2026-12-27)
        L('weapon', 'M156 74 L156 98', '#F4F7FB', 2),
        R('weapon', 126, 80, 10, 18, 2, '#E0A93B'),
        C('weapon', 131, 160, 6, '#D9A441', 3),
    ],
};
/** Bách Phu Trưởng (Centurion), unlocked with a rewarded ad. */
const HERO_BACH_PHU: HeroSpec = {
    pivot: [132.5, 166],
    shapes: [
        P('back', 'M80 140 L122 140 L136 224 L66 224 Z', '#B3242C'),
        L('back', 'M70 216 L132 216', '#E0A93B', 3),
        R('legL', 86, 186, 12, 36, 0, '#3B3346'),
        R('legR', 104, 186, 12, 36, 0, '#3B3346'),
        L('body', 'M86 196 L98 192 M86 206 L98 202 M104 196 L116 192 M104 206 L116 202', '#B3242C', 2.5),
        R('body', 78, 138, 46, 50, 4, '#E0A93B'),
        L('body', 'M78 152 L124 152 M78 164 L124 164 M78 176 L124 176', '#1B2030', 2),
        C('body', 92, 146, 3, '#F4EFE3', 2),
        C('body', 110, 146, 3, '#F4EFE3', 2),
        R('body', 72, 136, 14, 14, 4, '#D4DBE6'),
        R('body', 116, 136, 14, 14, 4, '#D4DBE6'),
        P('body', 'M74 103 Q100 70 126 103 Z', '#D4313B'),
        L('body', 'M86 94 L88 101 M100 86 L100 100 M114 94 L112 101', '#1B2030', 2),
        R('body', 83, 100, 34, 38, 5, '#D4DBE6'),
        R('body', 83, 100, 34, 7, 0, '#E0A93B'),
        R('body', 98, 116, 15, 5, 1, '#1B2030'),
        P('body', 'M85 122 L95 122 L95 136 L85 136 Z', '#C1C9D6'),
        P('weapon', 'M128 156 L128 84 L132.5 72 L137 84 L137 156 Z', '#EEF3F8'),
        L('weapon', 'M132.5 84 L132.5 150', '#B9C4D2', 2),
        R('weapon', 118, 154, 29, 7, 3, '#E0A93B'),
        R('weapon', 129, 161, 7, 12, 0, '#5A2A1E'),
        C('weapon', 132.5, 176, 5, '#E0A93B', 3),
    ],
};
/** Nhà Vô Địch (Champion), unlocked with a rewarded ad. */
const HERO_VO_DICH: HeroSpec = {
    pivot: [126, 150],
    shapes: [
        P('back', 'M79 140 L123 140 L140 226 L62 226 Z', '#6D3FC4'),
        L('back', 'M66 218 L136 218', '#FFD45C', 3),
        R('legL', 86, 186, 12, 36, 0, '#3A2A5C'),
        R('legR', 104, 186, 12, 36, 0, '#3A2A5C'),
        R('legL', 83, 196, 18, 20, 3, '#F6C64F'),
        R('legR', 101, 196, 18, 20, 3, '#F6C64F'),
        R('body', 78, 138, 46, 50, 4, '#F4EFE3'),
        P('body', 'M82 142 L120 142 L118 168 Q101 176 84 168 Z', '#F6C64F'),
        L('body', 'M92 152 Q96 156 100 152 Q104 156 110 152', '#1B2030', 2),
        P('body', 'M78 176 L124 158 L124 166 L78 184 Z', '#8F5CF0'),
        P('body', 'M100 96 Q100 66 128 62 Q118 74 116 96 Z', '#8F5CF0'),
        R('body', 83, 96, 34, 42, 6, '#F6C64F'),
        L('body', 'M94 110 L112 110 M103 110 L103 126', '#1B2030', 5),
        P('body', 'M85.6 106.3 L86.5 109.2 L86.6 111.9 L85.7 113.8 L84.1 114.6 L82.1 114.0 L80.0 112.3 L78.4 109.7 L77.5 106.8 L77.4 104.1 L78.3 102.2 L79.9 101.4 L81.9 102.0 L84.0 103.7 Z', '#4CAF50'),
        P('body', 'M83.9 119.3 L84.1 122.4 L83.4 125.0 L82.1 126.6 L80.3 126.9 L78.5 125.8 L77.0 123.6 L76.1 120.7 L75.9 117.6 L76.6 115.0 L77.9 113.4 L79.7 113.1 L81.5 114.2 L83.0 116.4 Z', '#4CAF50'),
        P('body', 'M121.6 109.7 L120.0 112.3 L117.9 114.0 L115.9 114.6 L114.3 113.8 L113.4 111.9 L113.5 109.2 L114.4 106.3 L116.0 103.7 L118.1 102.0 L120.1 101.4 L121.7 102.2 L122.6 104.1 L122.5 106.8 Z', '#4CAF50'),
        P('weapon', 'M121 148 L94 38 L101 26 L107 40 L129 146 Z', '#FFF6D6'),
        L('weapon', 'M100 40 L124 144', '#F0D48A', 2),
        P('weapon', 'M107 151 L141 140 L143 147 L109 158 Z', '#F6C64F'),
        C('weapon', 126, 150, 7, '#8F5CF0', 3),
    ],
};

/** Player characters (canvas "4 nhân vật"): 2 open, 2 unlocked with a rewarded ad (CLAUDE.md rule 6). Look only. The player picks one on the start screen and keeps it for the next rounds (user 2026-12-24, instead of a random draw). */
type HeroId = 'tan' | 'riu' | 'bach' | 'vodich';
const HERO_IDS: HeroId[] = ['tan', 'riu', 'bach', 'vodich'];
const FREE_HEROES: HeroId[] = ['tan', 'riu'];
const HEROES: Record<HeroId, { spec: HeroSpec; nameKey: string }> = {
    tan: { spec: HERO_TAN_BINH, nameKey: 'hTan' },
    riu: { spec: HERO_LUC_SI_RIU, nameKey: 'hRiu' },
    bach: { spec: HERO_BACH_PHU, nameKey: 'hBach' },
    vodich: { spec: HERO_VO_DICH, nameKey: 'hVoDich' },
};
/** Which way each weapon points (SVG, y down): the slanted swords lean back a little. */
const WEAPON_DIR: Record<HeroId, [number, number]> = { tan: [-0.2, -0.98], riu: [0, -1], bach: [0, -1], vodich: [-0.2, -0.98] };
/** Kiếm Dài: same fighter with a longer weapon. Everything well above the hand moves out along the weapon, the grip stays as it is. */
function longWeapon(spec: HeroSpec, dir: [number, number]): HeroSpec {
    const cut = spec.pivot[1] - 40, dx = dir[0] * T.swordExtra, dy = dir[1] * T.swordExtra;
    const path = (d: string) => d.replace(/(-?[0-9.]+) (-?[0-9.]+)/g, (m, x, y) =>
        parseFloat(y) < cut ? `${(parseFloat(x) + dx).toFixed(1)} ${(parseFloat(y) + dy).toFixed(1)}` : m);
    return {
        pivot: spec.pivot,
        shapes: spec.shapes.map((sh): Shape => {
            if (sh.p !== 'weapon') return sh;
            if (sh.t === 'p' || sh.t === 'l') return { ...sh, d: path(sh.d) };
            if (sh.y >= cut) return sh;
            if (sh.t === 'r' && sh.y + sh.h > cut) return { ...sh, y: sh.y + dy, h: sh.h - dy };   // shaft: stretched
            return { ...sh, x: sh.x + dx, y: sh.y + dy };
        }),
    };
}
const KEY_HEROES = 'heroes';
const KEY_HERO_SEL = 'heroSel';   // the picked character (user 2026-12-24)

/** Draws an SVG path (M, L, Q, Z only) mapped through (x, y) -> ((x - ox)·s, (oy - y)·s). */
function tracePath(g: Graphics, d: string, s: number, ox: number, oy: number): void {
    const tk = d.match(/[MLQZ]|-?[0-9]*\.?[0-9]+/g) || [];
    let i = 0, cmd = 'M';
    const num = () => parseFloat(tk[i++]);
    const X = (v: number) => (v - ox) * s, Y = (v: number) => (oy - v) * s;
    while (i < tk.length) {
        const t = tk[i];
        if (t === 'M' || t === 'L' || t === 'Q' || t === 'Z') { cmd = t; i++; if (t === 'Z') { g.close(); continue; } }
        if (cmd === 'M') { const x = num(), y = num(); g.moveTo(X(x), Y(y)); cmd = 'L'; }
        else if (cmd === 'L') { const x = num(), y = num(); g.lineTo(X(x), Y(y)); }
        else if (cmd === 'Q') { const cx = num(), cy = num(), x = num(), y = num(); g.quadraticCurveTo(X(cx), Y(cy), X(x), Y(y)); }
        else i++;
    }
}
/** One part of a fighter. dark = every colour replaced (knocked-out look). */
function drawPart(g: Graphics, spec: HeroSpec, part: Part, s: number, ox: number, oy: number, dark: boolean): void {
    g.clear();
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    const ink = col(dark ? DEAD : INK);
    for (const sh of spec.shapes) {
        if (sh.p !== part) continue;
        if (sh.t === 'l') {
            g.lineWidth = sh.lw * s; g.strokeColor = dark ? ink : col(sh.s);
            tracePath(g, sh.d, s, ox, oy); g.stroke();
            continue;
        }
        g.fillColor = dark ? ink : col(sh.f);
        g.strokeColor = ink;
        if (sh.t === 'r') {
            const x = (sh.x - ox) * s, y = (oy - sh.y - sh.h) * s;
            if (sh.r > 0) g.roundRect(x, y, sh.w * s, sh.h * s, sh.r * s); else g.rect(x, y, sh.w * s, sh.h * s);
            g.fill();
            g.lineWidth = 3 * s;
            if (sh.r > 0) g.roundRect(x, y, sh.w * s, sh.h * s, sh.r * s); else g.rect(x, y, sh.w * s, sh.h * s);
            g.stroke();
        } else if (sh.t === 'c') {
            g.circle((sh.x - ox) * s, (oy - sh.y) * s, sh.r * s); g.fill();
            g.lineWidth = sh.lw * s;
            g.circle((sh.x - ox) * s, (oy - sh.y) * s, sh.r * s); g.stroke();
        } else {
            tracePath(g, sh.d, s, ox, oy); g.fill();
            g.lineWidth = 3 * s;
            tracePath(g, sh.d, s, ox, oy); g.stroke();
        }
    }
}

/** Items as on the canvas "Vật phẩm": potion bottle, blue Vùng Khiên coin, red Kiếm Dài coin (2026-12-29, not on the canvas). Centre = (0, 0). */
function drawItem(g: Graphics, kind: ItemKind, S: number): void {
    const ink = col(INK);
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    // soft shadow on the sand
    g.fillColor = new Color(27, 32, 48, 60); g.ellipse(0, -15 * S, 13 * S, 4 * S); g.fill();
    if (kind === 'potion' || kind === 'gift') {
        const k = S * (kind === 'gift' ? 0.85 : 1.25);
        g.fillColor = col('#D9EEF5'); g.circle(0, -4 * k, 10.5 * k); g.fill();
        g.fillColor = col(RED);
        g.moveTo(-9.5 * k, -4 * k);
        for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; g.lineTo(Math.cos(a) * 9.5 * k, -4 * k + Math.sin(a) * 9.5 * k); }
        g.close(); g.fill();
        g.lineWidth = 2.5 * k; g.strokeColor = ink; g.circle(0, -4 * k, 10.5 * k); g.stroke();
        g.fillColor = col('#D9EEF5'); g.rect(-3 * k, 6 * k, 6 * k, 6 * k); g.fill(); g.rect(-3 * k, 6 * k, 6 * k, 6 * k); g.stroke();
        g.fillColor = col('#A0643C'); g.roundRect(-4 * k, 11 * k, 8 * k, 5 * k, 1.5 * k); g.fill(); g.roundRect(-4 * k, 11 * k, 8 * k, 5 * k, 1.5 * k); g.stroke();
        g.lineWidth = 1.5 * k; g.strokeColor = col('#FFFFFF'); g.moveTo(-5 * k, 0); g.quadraticCurveTo(-4 * k, 3 * k, -2 * k, 4 * k); g.stroke();
        return;
    }
    const r = 15 * S;
    g.fillColor = col(kind === 'sword' ? '#C0392B' : '#3D6FB3'); g.circle(0, 0, r); g.fill();
    g.lineWidth = 3 * S; g.strokeColor = ink; g.circle(0, 0, r); g.stroke();
    if (kind === 'sword') {
        // long sword on the diagonal, the tip sticks out of the coin; q(along, across) from the coin centre
        const q = (a: number, b: number): [number, number] => [(a - b) * 0.7071 * S, (a + b) * 0.7071 * S];
        const shape = (pts: [number, number][], c: string) => {
            for (const fill of [true, false]) {
                pts.forEach(([a, b], i) => { const [x, y] = q(a, b); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
                g.close();
                if (fill) { g.fillColor = col(c); g.fill(); } else { g.lineWidth = 1.8 * S; g.strokeColor = ink; g.stroke(); }
            }
        };
        shape([[-14, -1.5], [-6, -1.5], [-6, 1.5], [-14, 1.5]], '#7A4A2B');
        shape([[-5, -2.6], [17, -2.6], [22, 0], [17, 2.6], [-5, 2.6]], '#EEF3F8');
        shape([[-7, -6], [-4, -6], [-4, 6], [-7, 6]], GOLD);
        return;
    }
    g.fillColor = col('#FFFFFF');
    {
        const k = S * 0.9;
        g.moveTo(0, 9 * k); g.lineTo(7 * k, 6.5 * k); g.lineTo(6 * k, 0); g.quadraticCurveTo(4 * k, -6 * k, 0, -8 * k);
        g.quadraticCurveTo(-4 * k, -6 * k, -6 * k, 0); g.lineTo(-7 * k, 6.5 * k); g.close(); g.fill();
    }
}

/** A fighter on screen: root (position = feet) > flip (scale x = facing) > legs / body / weapon. */
interface Fighter {
    root: Node; flip: Node; op: UIOpacity;
    back: Node; legL: Node; legR: Node; body: Node; weapon: Node;
    gs: Record<Part, Graphics>;
    spec: HeroSpec; s: number;
    x: number; y: number; face: number; walkT: number; moving: boolean;
}
function makeFighter(parent: Node, spec: HeroSpec, s: number): Fighter {
    const size = 260 * s;
    const root = makeNode('fighter', parent, size, size);
    const flip = makeNode('flip', root, size, size);
    const op = flip.addComponent(UIOpacity);
    const mk = (name: Part) => makeNode(name, flip, size, size);
    const back = mk('back'), legL = mk('legL'), legR = mk('legR'), body = mk('body'), weapon = mk('weapon');
    const [px, py] = spec.pivot;
    weapon.setPosition((px - 100) * s, (222 - py) * s);
    const gs = {
        back: back.addComponent(Graphics), legL: legL.addComponent(Graphics), legR: legR.addComponent(Graphics),
        body: body.addComponent(Graphics), weapon: weapon.addComponent(Graphics),
    } as Record<Part, Graphics>;
    const f: Fighter = { root, flip, op, back, legL, legR, body, weapon, gs, spec, s, x: 0, y: 0, face: 1, walkT: 0, moving: false };
    drawFighter(f, false);
    return f;
}
function drawFighter(f: Fighter, dark: boolean): void {
    const { spec, s } = f;
    drawPart(f.gs.back, spec, 'back', s, 100, 222, dark);
    drawPart(f.gs.legL, spec, 'legL', s, 100, 222, dark);
    drawPart(f.gs.legR, spec, 'legR', s, 100, 222, dark);
    drawPart(f.gs.body, spec, 'body', s, 100, 222, dark);
    drawPart(f.gs.weapon, spec, 'weapon', s, spec.pivot[0], spec.pivot[1], dark);
}
/** Walk cycle (legs step, body bobs) or idle bob. */
function animateFighter(f: Fighter, dt: number, S: number): void {
    f.walkT += dt * (f.moving ? 13 : 3.5);
    if (f.moving) {
        const a = Math.sin(f.walkT) * 2.6 * S;
        f.legL.setPosition(0, Math.max(0, a));
        f.legR.setPosition(0, Math.max(0, -a));
        f.body.setPosition(0, Math.abs(Math.sin(f.walkT)) * 1.6 * S);
    } else {
        f.legL.setPosition(0, 0); f.legR.setPosition(0, 0);
        f.body.setPosition(0, (Math.sin(f.walkT) * 0.5 + 0.5) * 1.4 * S);
    }
    f.back.setPosition(0, f.body.position.y);
    const [px, py] = f.spec.pivot;
    f.weapon.setPosition((px - 100) * f.s, (222 - py) * f.s + f.body.position.y);
    f.flip.setScale(f.face, 1, 1);
}
/** Weapon swing around the hand (clockwise = forward when facing right). */
function swing(f: Fighter, deg: number, down: number, back: number): void {
    Tween.stopAllByTarget(f.weapon);
    f.weapon.angle = 0;
    tween(f.weapon).to(down, { angle: -deg }).delay(0.04).to(back, { angle: 0 }).start();
}

interface Enemy extends Fighter {
    kind: EnemyKind; hp: number; atkT: number; flashT: number; kx: number;
    behind: boolean; oy: number;   // goes for the player's back; own vertical offset so they don't line up
    bar: Graphics | null; barW: number;   // HP bar only for level 2–3 (user 2026-12-20)
    // archer: walks along the edge (ang -> goal), stops, shows "!", shoots at the spot locked when "!" appeared
    aState: 'walk' | 'pause' | 'aim' | 'after'; aT: number; ang: number; goal: number; rad: number; tx: number; ty: number; bang: UIOpacity | null;
}
interface Arrow { x: number; y: number; vx: number; vy: number; left: number; node: Node; from: Enemy; fromX: number; stuck: boolean }

// ---------------------------------------------------------------- game

/** Drives DauTruong.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game17DauTruongTicker')
export class Game17DauTruongTicker extends Component {
    owner: DauTruong | null = null;
    update(dt: number): void { this.owner?.tick(Math.min(dt, 1 / 30)); }
}

type Phase = 'loading' | 'start' | 'tutorial' | 'playing' | 'crash' | 'result';

export class DauTruong implements GameModule {
    private readonly U: number;
    private readonly S: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game17DauTruongTicker;
    private readonly audio: AudioSource;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private sfxOn: boolean;
    private readonly music: AudioSource;
    private musicOn: boolean; private musicPlaying = false;
    private readonly cfg = {
        god: devNum('daGod', 0, 0, 1) > 0,
        score: devNum('daScore', 0, 0, 999),
        sword: devNum('daSword', 0, 0, 1) > 0,
    };

    // layout
    private top = 0; private bottom = 0;
    private acY = 0;              // arena centre (root space)
    private groundY = 0;          // top of the stone ground under the arena

    // nodes
    private arena!: Node;
    private actors!: Node;
    private fxLayer!: Node;
    private hud!: Node;
    private hudOp!: UIOpacity;
    private hpG!: Graphics;
    private hpLabel!: Label;
    private scoreLabel!: Label;
    private bestLabel!: Label;
    private hint!: Node;
    private hintOp!: UIOpacity;
    private overlay: Node | null = null;

    // round
    private waitN: Node | null = null; private waitL: Label | null = null; private waitT = 0;      // "Tap to play"
    private phase: Phase = 'loading';
    private paused = false;
    private player!: Fighter;
    private enemies: Enemy[] = [];
    private dying: Enemy[] = [];      // knocked out, fading into smoke
    private arrows: Arrow[] = [];
    private hp = T.hpMax;
    private invT = 0;
    private slashCd = 0;
    private spawnT = T.firstSpawn;
    private playT = 0;
    private points = 0;
    private kills = 0;
    private slashes = 0;
    private crashT = 0;
    private lastHitName = '';
    private hinted = false;
    private opening = true;       // the first spawn brings T.openingEnemies at once
    private l1Count = 0;          // level-1 enemies sent out this round
    private queue: EnemyKind[] = [];   // level 2 / 3 waiting for the next spawn ticks
    private bonus5 = 0; private bonus10 = 0;   // score steps already rewarded with extra enemies (LATE)
    private lastOutcome: RoundOutcome | null = null;
    private heroId: HeroId = 'tan';
    private shown = { score: -1, hp: -1, chip: '', rage: -1 };
    private rage = 0;
    private rageG!: Graphics;
    private rageLabel!: Label;
    private rageFullLabel!: Label;
    private combo = 0; private lastKillT = -99;
    private hitTimes: number[] = [];
    private booT = 0;
    private crowdG!: Graphics;
    private crowdT = 0; private crowdMode: 'cheer' | 'boo' = 'cheer';
    private crowdDots: { a: number; r: number; ph: number; c: number }[] = [];
    private hpShown = T.hpMax;     // bar slides to the real value
    private items: Item[] = [];
    private itemT = 0;
    private shieldT = 0;
    private potionT = T.potionFirst;
    private swordT = 0;               // Kiếm Dài: seconds left
    private swordWait = T.swordFirst;  // until the next one drops
    private itemLayer!: Node;
    private shieldNode!: Node;
    private shieldOp!: UIOpacity;
    private chipLabel!: Label;
    private pickups = 0;

    // input
    private touches = new Map<number, { t: number; x: number; y: number; lx: number; ly: number; moved: boolean }>();
    private dragId: number | null = null;
    private pendX = 0; private pendY = 0;
    private keys = { l: false, r: false, u: false, d: false };

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.W = ctx.width; this.H = ctx.height;
        this.U = this.W / 390;
        const avail = this.H - ctx.safeInsets.top - ctx.safeInsets.bottom;
        this.S = this.U * clamp(avail / (844 * this.U), 0.78, 1);
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.musicOn = ctx.audio.music;
        const mn = new Node('musicAudio');
        ctx.root.addChild(mn);
        this.music = mn.addComponent(AudioSource);
        this.music.loop = true; this.music.playOnAwake = false; this.music.volume = MUSIC_VOL;
        this.ticker = ctx.root.addComponent(Game17DauTruongTicker);
        this.ticker.owner = this;
        this.buildScene();
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        this.loadMusic();
        Promise.all([this.loadFonts(), this.loadSounds()]).then(() => { if (this.phase === 'loading') this.toStart(); });
    }
    pause(): void { this.paused = true; this.releaseDrag(); this.updateMusic(); }
    resume(): void { this.paused = false; this.releaseDrag(); this.updateMusic(); }
    /** "Change character" on the result screen: goes through requestRestart (so Core counts ads the same), but restart() then opens the start screen. */
    private wantPick = false;
    private changePick(): void { this.wantPick = true; this.ctx.requestRestart(); }
    restart(): void {
        this.paused = false;
        if (this.wantPick) { this.wantPick = false; this.toStart(); return; }
        this.newRound();
        this.beginPlaying();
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
        this.music.stop();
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
    /** Background music (own loop, art-src/game-17/music.py). Loaded on the side so it never delays the start screen. */
    private loadMusic(): void {
        this.ctx.bundle?.load('sounds/music', AudioClip, (err: Error | null, c: AudioClip) => {
            if (err || !c || !this.music.isValid || !this.ticker.owner) return;
            this.music.clip = c;
            this.updateMusic();
        });
    }
    /** Plays on the start / how-to screens and during a round; holds while paused, stops when the round is lost. */
    private updateMusic(): void {
        const wanted = this.musicOn && (this.phase === 'start' || this.phase === 'tutorial' || this.phase === 'playing');
        const want = wanted && !this.paused && !!this.music.clip;
        if (want === this.musicPlaying) return;
        this.musicPlaying = want;
        if (want) this.music.play();
        else if (wanted) this.music.pause();
        else this.music.stop();
    }
    private play(name: SoundName, vol = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn && !this.paused) this.audio.playOneShot(c, vol);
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
        const { W, H, S } = this;
        const root = this.ctx.root;
        const ins = this.ctx.safeInsets;
        this.top = H / 2 - ins.top;
        this.bottom = -H / 2 + ins.bottom;
        this.acY = this.top - 400 * S;
        this.groundY = this.top - 630 * S;

        this.drawBackground(makeNode('bg', root, W, H).addComponent(Graphics));
        this.arena = makeNode('arena', root, W, H);
        this.arena.setPosition(0, this.acY);
        this.drawArena(makeNode('floor', this.arena, W, H).addComponent(Graphics));
        // crowd reaction layer (user 2026-12-27): dots jumping on the stands, drawn only while the crowd reacts
        this.crowdG = makeNode('crowdFx', this.arena, W, H).addComponent(Graphics);
        for (let i = 0; i < 90; i++) this.crowdDots.push({ a: Math.random() * Math.PI * 2, r: rnd(T.wallR + 6, T.crowdR - 5), ph: Math.random() * Math.PI * 2, c: i % CROWD.length });
        this.itemLayer = makeNode('items', this.arena, W, H);
        this.actors = makeNode('actors', this.arena, W, H);
        this.fxLayer = makeNode('fx', this.arena, W, H);
        this.setHero('tan');
        this.buildHint();
        this.buildTouch();
        this.buildHud();
    }

    /** Player character (a new round may draw another one). */
    private setHero(id: HeroId): void {
        const S = this.S;
        if (this.player) { Tween.stopAllByTarget(this.player.root); Tween.stopAllByTarget(this.player.weapon); this.player.root.destroy(); }
        this.heroId = id;
        this.player = makeFighter(this.actors, HEROES[id].spec, T.playerScale * S);
        // Vùng Khiên (user 2026-12-19): a glowing half-disc behind the back, not a worn shield; behind the legs, flips with the player
        this.shieldNode = makeNode('shield', this.player.flip, 80 * S, 80 * S);
        this.shieldNode.setSiblingIndex(0);
        this.shieldOp = this.shieldNode.addComponent(UIOpacity); this.shieldOp.opacity = 0;
        {
            const sg = this.shieldNode.addComponent(Graphics), rx = 30 * S, ry = 40 * S, cy = 36 * S;
            const half = () => { sg.moveTo(-6 * S, cy + ry); for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + i * Math.PI / 16; sg.lineTo(-6 * S + Math.cos(a) * rx, cy + Math.sin(a) * ry); } sg.close(); };
            sg.fillColor = new Color(90, 150, 255, 80); half(); sg.fill();
            sg.lineWidth = 2 * S; sg.strokeColor = col('#7FB0FF'); half(); sg.stroke();
        }
    }
    private isHeroOpen(k: HeroId): boolean {
        return FREE_HEROES.indexOf(k) >= 0 || this.ctx.storage.get<string[]>(KEY_HEROES, []).indexOf(k) >= 0;
    }
    private buildHint(): void {
        const { W, S } = this;
        const root = this.ctx.root;

        // drag hint in the empty lower part (canvas "Vùng kéo tay"), shown until the first drag of a round
        const hy = (this.groundY + this.bottom) / 2, hh = Math.min(150 * S, this.groundY - this.bottom - 30 * S), hw = W - 132 * this.U;
        this.hint = makeNode('hint', root, hw, hh);
        this.hint.setPosition(0, hy);
        this.hintOp = this.hint.addComponent(UIOpacity); this.hintOp.opacity = 0;
        const hg = this.hint.addComponent(Graphics);
        hg.lineWidth = 2 * S; hg.strokeColor = col('#8A7462');
        this.dashedRoundRect(hg, -hw / 2, -hh / 2, hw, hh, 22 * S, 9 * S);
        const h1 = makeText(this.hint, this.ctx.t('drag1'), Math.round(14 * S), '#EFE6D2', 0, 'display');
        h1.node.setPosition(0, 10 * S);
        const h2 = makeText(this.hint, this.ctx.t('drag2'), Math.round(12 * S), COLUMN, 0, 'medium');
        h2.node.setPosition(0, -14 * S);
    }

    /** Sky, stone facade with 2 rows of arches, banners, stone ground with columns and torches (canvas "Màn chơi"). */
    private drawBackground(g: Graphics): void {
        const { W, H, S, U } = this;
        const top = this.top;
        const yy = (cy: number) => top - cy * S;          // canvas y -> root y
        const xx = (cx: number) => (cx - 195) * U;         // canvas x -> root x
        g.fillColor = col(SKY); g.rect(-W / 2, -H / 2, W, H); g.fill();
        // facade
        g.fillColor = col(STONE); g.rect(-W / 2, yy(234), W, 170 * S); g.fill();
        g.fillColor = col(INK); g.rect(-W / 2, yy(67), W, 3 * S); g.fill();
        g.fillColor = col(STONE_DARK); g.rect(-W / 2, yy(77), W, 8 * S); g.fill();
        g.fillColor = col(INK); g.rect(-W / 2, yy(79), W, 2 * S); g.fill();
        g.fillColor = col(STONE_DARK); g.rect(-W / 2, yy(135), W, 6 * S); g.fill();
        g.fillColor = col(INK); g.rect(-W / 2, yy(129), W, 2 * S); g.rect(-W / 2, yy(137), W, 2 * S); g.fill();
        const arch = (cx: number, t: number) => {
            const x = xx(cx), w = 28 * S, h = 38 * S, yt = yy(t), r = w / 2;
            const path = () => {
                g.moveTo(x - r, yt - h); g.lineTo(x - r, yt - r);
                g.arc(x, yt - r, r, Math.PI, 0, false);
                g.lineTo(x + r, yt - h); g.close();
            };
            g.fillColor = col(ARCH); path(); g.fill();
            g.lineWidth = 2 * S; g.strokeColor = col(INK); path(); g.stroke();
        };
        for (let i = 0; i < 9; i++) { const cx = 6 + (378 / 9) * (i + 0.5); arch(cx, 87); arch(cx, 147); }
        // banners
        for (const bx of [52, 314]) {
            const x = xx(bx), w = 24 * S, y0 = yy(64), y1 = yy(128);
            g.fillColor = col(BANNER);
            g.moveTo(x, y0); g.lineTo(x + w, y0); g.lineTo(x + w, y1); g.lineTo(x + w / 2, y1 + 0.18 * 64 * S); g.lineTo(x, y1); g.close(); g.fill();
            g.fillColor = col(BRONZE); g.rect(x, yy(78), w, 4 * S); g.fill();
        }
        // stone ground, columns, torches
        g.fillColor = col(GROUND); g.rect(-W / 2, -H / 2, W, this.groundY + H / 2); g.fill();
        g.fillColor = col(INK); g.rect(-W / 2, this.groundY - 3 * S, W, 3 * S); g.fill();
        g.fillColor = col(GROUND_DARK); g.rect(-W / 2, yy(660), W, 6 * S); g.fill();
        for (const side of [-1, 1]) {
            const cx = side * (W / 2 - 27 * U), cw = 30 * S;
            g.fillColor = col(COLUMN); g.rect(cx - cw / 2, -H / 2, cw, yy(640) + H / 2); g.fill();
            g.lineWidth = 2 * S; g.strokeColor = col(COLUMN_LINE);
            for (let k = -1; k <= 1; k++) { g.moveTo(cx + k * 8 * S, -H / 2); g.lineTo(cx + k * 8 * S, yy(644)); }
            g.stroke();
            g.lineWidth = 3 * S; g.strokeColor = col(INK); g.rect(cx - cw / 2, -H / 2 - 4, cw, yy(640) + H / 2 + 4); g.stroke();
            g.fillColor = col(COLUMN); g.roundRect(cx - 23 * S, yy(646), 46 * S, 14 * S, 3 * S); g.fill();
            g.roundRect(cx - 23 * S, yy(646), 46 * S, 14 * S, 3 * S); g.stroke();
            const fx = side * (W / 2 - 27 * U), fy = yy(617);
            g.fillColor = col(FLAME); g.ellipse(fx, fy, 7 * S, 11 * S); g.fill();
            g.lineWidth = 2 * S; g.ellipse(fx, fy, 7 * S, 11 * S); g.stroke();
        }
    }

    /** Crowd ring, arena wall, sand floor, 4 open gates (user 2026-12-19: always open). Arena node space. */
    private drawArena(g: Graphics): void {
        const S = this.S;
        const ring = (r: number, fill: string) => {
            g.fillColor = col(fill); g.circle(0, 0, r); g.fill();
            g.lineWidth = 3 * S; g.strokeColor = col(INK); g.circle(0, 0, r); g.stroke();
        };
        // crowd: 120 wedges of 3° cycling 6 colours
        const rc = T.crowdR * S;
        for (let i = 0; i < 120; i++) {
            const a0 = i * Math.PI / 60, a1 = a0 + Math.PI / 60;
            g.fillColor = col(CROWD[i % CROWD.length]);
            g.moveTo(0, 0); g.lineTo(Math.cos(a0) * rc, Math.sin(a0) * rc); g.lineTo(Math.cos(a1) * rc, Math.sin(a1) * rc); g.close(); g.fill();
        }
        g.lineWidth = 3 * S; g.strokeColor = col(INK); g.circle(0, 0, rc); g.stroke();
        ring(T.wallR * S, WALL);
        ring(T.floorR * S, SAND);
        g.lineWidth = 2 * S; g.strokeColor = col(SAND_LINE);
        for (let i = 0; i < 40; i++) {
            const a0 = i * Math.PI / 20, a1 = a0 + Math.PI / 40, r = 115 * S;
            g.moveTo(Math.cos(a0) * r, Math.sin(a0) * r); g.arc(0, 0, r, a0, a1, true);
        }
        g.stroke();
        const gr = T.gateR * S;
        for (const [gx, gy, w, h] of [[0, gr, 70, 30], [0, -gr, 70, 30], [-gr, 0, 30, 70], [gr, 0, 30, 70]]) {
            g.fillColor = col(GATE); g.roundRect(gx - w * S / 2, gy - h * S / 2, w * S, h * S, 6 * S); g.fill();
            g.lineWidth = 3 * S; g.strokeColor = col(INK); g.roundRect(gx - w * S / 2, gy - h * S / 2, w * S, h * S, 6 * S); g.stroke();
        }
    }

    private dashedRoundRect(g: Graphics, x: number, y: number, w: number, h: number, r: number, dash: number): void {
        // straight sides dashed, corners solid (good enough for a hint frame)
        const seg = (x0: number, y0: number, x1: number, y1: number) => {
            const L = Math.hypot(x1 - x0, y1 - y0);
            for (let t = 0; t < L; t += dash * 2) {
                const t2 = Math.min(L, t + dash);
                g.moveTo(x0 + (x1 - x0) * t / L, y0 + (y1 - y0) * t / L); g.lineTo(x0 + (x1 - x0) * t2 / L, y0 + (y1 - y0) * t2 / L);
            }
        };
        seg(x + r, y, x + w - r, y); seg(x + r, y + h, x + w - r, y + h);
        seg(x, y + r, x, y + h - r); seg(x + w, y + r, x + w, y + h - r);
        g.moveTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5, true);
        g.moveTo(x + w - r, y); g.arc(x + w - r, y + r, r, Math.PI * 1.5, Math.PI * 2, true);
        g.moveTo(x + w, y + h - r); g.arc(x + w - r, y + h - r, r, 0, Math.PI / 2, true);
        g.moveTo(x + r, y + h); g.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI, true);
        g.stroke();
    }

    /** Drag anywhere = walk (1:1 with the finger), quick tap = slash; a second finger can tap while the first drags. */
    private buildTouch(): void {
        const { W, H, U } = this;
        const touch = makeNode('touch', this.ctx.root, W, H);
        const ut = touch.getComponent(UITransform)!;
        const local = (e: EventTouch): Vec3 => {
            const p = e.getUILocation();
            return ut.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
        };
        touch.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (this.phase !== 'playing' || this.paused) return;
            const first = !!this.waitN;
            if (first) this.endWait();
            const p = local(e);
            // t = 0: the starting tap does not strike, the same finger can go on dragging
            this.touches.set(e.getID(), { t: first ? 0 : Date.now(), x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false });
            if (this.dragId === null) this.dragId = e.getID();
        });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            const rec = this.touches.get(e.getID());
            if (!rec || this.phase !== 'playing' || this.paused) return;
            const p = local(e);
            if (Math.hypot(p.x - rec.x, p.y - rec.y) > T.tapMove * U) rec.moved = true;
            const dx = p.x - rec.lx, dy = p.y - rec.ly;
            rec.lx = p.x; rec.ly = p.y;
            if (e.getID() !== this.dragId) return;
            this.pendX += dx * T.dragGain; this.pendY += dy * T.dragGain;
            const L = Math.hypot(this.pendX, this.pendY), cap = T.dragLag * this.S;
            if (L > cap) { this.pendX *= cap / L; this.pendY *= cap / L; }
            if (Math.abs(dx) > 0.6 * U) this.player.face = dx > 0 ? 1 : -1;   // user: turn with the horizontal drag
            if (rec.moved && !this.hinted) { this.hinted = true; tween(this.hintOp).to(0.3, { opacity: 0 }).start(); }
        });
        const up = (e: EventTouch) => {
            const id = e.getID();
            const rec = this.touches.get(id);
            this.touches.delete(id);
            if (id === this.dragId) this.releaseDrag();
            if (rec && !rec.moved && (Date.now() - rec.t) / 1000 < T.tapTime) this.slash();
        };
        touch.on(Node.EventType.TOUCH_END, up);
        touch.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => {
            this.touches.delete(e.getID());
            if (e.getID() === this.dragId) this.releaseDrag();
        });
    }
    private releaseDrag(): void {
        this.dragId = null;
        this.pendX = 0; this.pendY = 0;
        this.keys = { l: false, r: false, u: false, d: false };
    }
    private onKeyDown(e: EventKeyboard): void {
        if (this.waitN) { if (!this.paused && e.keyCode !== KeyCode.ESCAPE && e.keyCode !== KeyCode.MOBILE_BACK) this.endWait(); return; }
        if (e.keyCode === KeyCode.SPACE) { this.slash(); return; }
        this.setKey(e.keyCode, true);
    }
    private onKeyUp(e: EventKeyboard): void { this.setKey(e.keyCode, false); }
    private setKey(c: KeyCode, on: boolean): void {
        if (c === KeyCode.KEY_A || c === KeyCode.ARROW_LEFT) this.keys.l = on;
        else if (c === KeyCode.KEY_D || c === KeyCode.ARROW_RIGHT) this.keys.r = on;
        else if (c === KeyCode.KEY_W || c === KeyCode.ARROW_UP) this.keys.u = on;
        else if (c === KeyCode.KEY_S || c === KeyCode.ARROW_DOWN) this.keys.d = on;
    }

    /** HUD (canvas "Màn chơi"): pause corner left empty, "MÁU" + 5 cells after it, score + best on the right. */
    private buildHud(): void {
        const { W, H, U } = this;
        this.hud = makeNode('hud', this.ctx.root, W, H);
        this.hudOp = this.hud.addComponent(UIOpacity); this.hudOp.opacity = 0;
        const x0 = -W / 2 + this.ctx.reservedTopLeft.width + 8 * U;
        this.hpLabel = makeText(this.hud, this.ctx.t('hp'), Math.round(12 * U), '#FF8A80', 0, 'display');
        this.hpLabel.horizontalAlign = HorizontalTextAlignment.LEFT;
        this.hpLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.hpLabel.node.setPosition(x0, this.top - 24 * U);
        this.hpG = makeNode('hp', this.hud, W, 40 * U).addComponent(Graphics);
        this.scoreLabel = outlined(makeText(this.hud, '0', Math.round(34 * U), CREAM, 0, 'display'), 3 * U, 0);
        this.scoreLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.scoreLabel.node.setPosition(W / 2 - 16 * U, this.top - 32 * U);
        this.chipLabel = outlined(makeText(this.hud, '', Math.round(12 * U), '#9CC4FF', 0, 'semi'), 2 * U, 0);
        this.chipLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.chipLabel.node.setPosition(x0, this.top - 106 * U);
        // thanh nộ (user 2026-12-27) under the HP bar
        this.rageLabel = makeText(this.hud, this.ctx.t('rage'), Math.round(10 * U), '#FFB86B', 0, 'display');
        this.rageLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.rageLabel.node.setPosition(x0, this.top - 72 * U);
        this.rageG = makeNode('rage', this.hud, W, 20 * U).addComponent(Graphics);
        this.rageFullLabel = makeText(this.hud, this.ctx.t('rageFull'), Math.round(10 * U), GOLD, 0, 'display');
        this.rageFullLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.rageFullLabel.node.setPosition(x0, this.top - 89 * U);
        this.rageFullLabel.node.addComponent(UIOpacity).opacity = 0;
        this.bestLabel = makeText(this.hud, '', Math.round(12 * U), MUTED, 0, 'semi');
        this.bestLabel.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
        this.bestLabel.node.setPosition(W / 2 - 16 * U, this.top - 62 * U);
        this.refreshHudTexts();
    }
    private refreshHudTexts(): void {
        if (!this.hpLabel) return;
        this.hpLabel.string = this.ctx.t('hp');
        this.rageLabel.string = this.ctx.t('rage'); this.rageFullLabel.string = this.ctx.t('rageFull');
        this.bestLabel.string = this.ctx.t('bestSmall', { n: this.bestScore() });
        this.shown.hp = -1;
    }
    private updateHud(): void {
        const U = this.U;
        if (this.shown.score !== this.points) {
            this.shown.score = this.points;
            this.scoreLabel.string = String(this.points);
            if (this.points > this.bestScore()) this.bestLabel.string = this.ctx.t('bestSmall', { n: this.points });
        }
        // one continuous bar (user 2026-12-19): green when full, yellow at half, red when low; slides to the new value
        const target = this.hp;
        if (Math.abs(this.hpShown - target) > 0.05) this.hpShown += (target - this.hpShown) * 0.25; else this.hpShown = target;
        const hk = Math.round(this.hpShown * 4);
        if (this.shown.hp !== hk) {
            this.shown.hp = hk;
            const g = this.hpG;
            g.clear();
            const x0 = -this.W / 2 + this.ctx.reservedTopLeft.width + 8 * U, w = 190 * U, h = 20 * U, y = this.top - 58 * U;
            g.fillColor = col(INK); g.roundRect(x0, y, w, h, 6 * U); g.fill();
            g.fillColor = col(HP_OFF); g.roundRect(x0 + 3 * U, y + 3 * U, w - 6 * U, h - 6 * U, 3 * U); g.fill();
            const f = clamp(this.hpShown / T.hpMax, 0, 1);
            if (f > 0) {
                g.fillColor = hpColor(f);
                g.roundRect(x0 + 3 * U, y + 3 * U, Math.max(6 * U, (w - 6 * U) * f), h - 6 * U, 3 * U); g.fill();
                g.fillColor = new Color(255, 255, 255, 70); g.rect(x0 + 6 * U, y + h - 8 * U, Math.max(0, (w - 12 * U) * f), 2.5 * U); g.fill();
            }
        }
        const chips: string[] = [];
        if (this.swordT > 0) chips.push(this.ctx.t('chipSword', { n: Math.ceil(this.swordT) }));
        if (this.shieldT > 0) chips.push(this.ctx.t('chipShield', { n: Math.ceil(this.shieldT) }));
        const chip = chips.join(' · ');
        if (chip !== this.shown.chip) { this.shown.chip = chip; this.chipLabel.string = chip; }
        const rk = Math.round(this.rage);
        if (rk !== this.shown.rage) {
            this.shown.rage = rk;
            const g = this.rageG;
            g.clear();
            const x0 = -this.W / 2 + this.ctx.reservedTopLeft.width + 32 * U, w = 166 * U, h = 11 * U, y = this.top - 72 * U - h / 2;
            g.fillColor = col(INK); g.roundRect(x0, y, w, h, 4 * U); g.fill();
            g.fillColor = col(HP_OFF); g.roundRect(x0 + 2 * U, y + 2 * U, w - 4 * U, h - 4 * U, 3 * U); g.fill();
            const f = clamp(this.rage / T.rageMax, 0, 1);
            if (f > 0) { g.fillColor = col(f >= 1 ? GOLD : '#FF9F1C'); g.roundRect(x0 + 2 * U, y + 2 * U, Math.max(4 * U, (w - 4 * U) * f), h - 4 * U, 3 * U); g.fill(); }
        }
        const rf = this.rageFullLabel.node.getComponent(UIOpacity)!;
        rf.opacity = this.rage >= T.rageMax ? 150 + Math.round(105 * Math.abs(Math.sin(this.playT * 5))) : 0;
    }

    // ---------------------------------------------------------------- round flow

    private newRound(): void {
        for (const e of this.enemies.concat(this.dying)) {
            Tween.stopAllByTarget(e.op); Tween.stopAllByTarget(e.flip); Tween.stopAllByTarget(e.weapon);
            if (e.root.isValid) e.root.destroy();
        }
        this.enemies = []; this.dying = [];
        this.fxLayer.children.forEach((n) => { Tween.stopAllByTarget(n); const op = n.getComponent(UIOpacity); if (op) Tween.stopAllByTarget(op); });
        this.fxLayer.destroyAllChildren();
        // the character picked on the start screen, kept between rounds (user 2026-12-24)
        let pick = this.ctx.storage.get<string>(KEY_HERO_SEL, 'tan') as HeroId;
        if (HERO_IDS.indexOf(pick) < 0 || !this.isHeroOpen(pick)) pick = 'tan';
        if (pick !== this.heroId) this.setHero(pick);
        const p = this.player;
        Tween.stopAllByTarget(p.root); Tween.stopAllByTarget(p.weapon);
        p.x = 0; p.y = -30 * this.S; p.face = 1;
        p.root.setPosition(p.x, p.y); p.root.angle = 0;
        p.op.opacity = 255;
        p.weapon.angle = 0;
        p.spec = HEROES[this.heroId].spec;
        drawFighter(p, false);
        this.hp = T.hpMax;
        this.invT = 0; this.slashCd = 0;
        this.spawnT = T.firstSpawn;
        this.playT = 0;
        this.points = this.cfg.score;
        this.kills = 0; this.slashes = 0;
        this.lastHitName = '';
        this.hinted = false;
        this.opening = true;
        this.l1Count = 0; this.queue = [];
        this.bonus5 = Math.floor(this.points / LATE.l2Every); this.bonus10 = Math.floor(this.points / LATE.l3Every);
        for (const a of this.arrows) { Tween.stopAllByTarget(a.node); if (a.node.isValid) a.node.destroy(); }
        this.arrows = [];
        this.releaseDrag();
        this.shown = { score: -1, hp: -1, chip: '', rage: -1 };
        this.rage = 0; this.combo = 0; this.lastKillT = -99; this.hitTimes = []; this.booT = 0; this.crowdT = 0;
        if (this.crowdG) this.crowdG.clear();
        this.hpShown = T.hpMax;
        for (const it of this.items) { Tween.stopAllByTarget(it.op); it.node.destroy(); }
        this.items = [];
        this.itemT = 3; this.shieldT = 0; this.potionT = T.potionFirst; this.pickups = 0;
        this.swordT = 0; this.swordWait = this.cfg.sword ? 1 : T.swordFirst;
        this.shieldOp.opacity = 0;
        this.updateHud();
    }
    private toStart(): void {
        this.newRound();
        this.phase = 'start'; this.updateMusic();
        this.showStart();
    }
    // ---------------------------------------------------------------- "Tap to play" (user 2026-12-27)

    /** The round is on screen but nothing moves until the first touch, after Play, How to play and Play again. */
    private showWait(): void {
        if (this.waitN?.isValid) this.waitN.destroy();
        const { U, W } = this, w = Math.min(W - 40 * U, 330 * U), h = 96 * U;
        const n = makeNode('wait', this.ctx.root, w, h);
        n.setPosition(0, -this.H * 0.24);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(27, 32, 48, 230); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(GOLD); g.roundRect(-w / 2, -h / 2, w, h, 20 * U); g.stroke();
        this.waitL = makeText(n, this.ctx.t('waitTap'), Math.round(27 * U), GOLD, 0, 'display');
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
        this.hintOp.opacity = 255;
        this.banner(this.ctx.t('fight'), GOLD);
        this.play('fight', 0.8);
    }

    private beginPlaying(): void {
        this.overlay?.destroy(); this.overlay = null;
        this.hudOp.opacity = 255;
        this.phase = 'playing'; this.updateMusic();
        this.showWait();
    }

    // ---------------------------------------------------------------- loop

    tick(dt: number): void {
        if (this.paused || this.phase === 'loading') return;
        const S = this.S;
        if (this.phase === 'crash') {
            this.crashT -= dt;
            for (const e of this.enemies) { e.moving = false; animateFighter(e, dt, S); }
            if (this.crashT <= 0) this.endRound();
            return;
        }
        if (this.phase !== 'playing') {
            animateFighter(this.player, dt, S);
            return;
        }
        if (this.waitN) { this.pulseWait(dt); animateFighter(this.player, dt, S); return; }
        this.playT += dt;
        this.invT = Math.max(0, this.invT - dt);
        this.slashCd = Math.max(0, this.slashCd - dt);
        this.stepPlayer(dt);
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
            this.spawnT = rnd(T.spawnMin, T.spawnMax);
            if (this.opening) {
                // user 2026-12-19: the round starts with 3 enemies, each from a different gate
                this.opening = false;
                const gates = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
                for (let i = 0; i < T.openingEnemies; i++) this.spawnEnemy(gates[i % 4]);
            } else if (this.enemies.length < T.maxEnemies) {
                // archers (user 2026-12-20): from 40 points, now and then instead of a level-1 enemy
                const archers = this.enemies.filter((e) => e.kind === 'cung').length;
                if (!this.queue.length && this.points >= ARCHER.from && archers < ARCHER.max && Math.random() < ARCHER.chance) this.spawnEnemy(-1, 'cung');
                else this.spawnEnemy(-1, this.queue.shift());
            }
        }
        this.lateSpawns();
        this.stepEnemies(dt);
        this.stepArrows(dt);
        this.stepItems(dt);
        this.checkHold();
        this.stepCrowd(dt);
        this.booT = Math.max(0, this.booT - dt);
        this.sortDepth();
        this.updateHud();
    }

    private stepPlayer(dt: number): void {
        const p = this.player, S = this.S;
        let mx = 0, my = 0;
        const kx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), ky = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
        const vmax = T.playerSpeed * S * dt;
        if (kx || ky) {
            const L = Math.hypot(kx, ky);
            mx = kx / L * vmax; my = ky / L * vmax;
            if (kx) p.face = kx > 0 ? 1 : -1;
        } else {
            const L = Math.hypot(this.pendX, this.pendY);
            if (L > 0.01) {
                const step = Math.min(L, vmax);
                mx = this.pendX / L * step; my = this.pendY / L * step;
                this.pendX -= mx; this.pendY -= my;
            }
        }
        p.moving = Math.hypot(mx, my) > 0.05 * S;
        p.x += mx; p.y += my;
        this.keepInside(p, 12 * S);
        p.root.setPosition(p.x, p.y);
        animateFighter(p, dt, S);
        // hit blink
        p.op.opacity = this.invT > 0 && Math.floor(this.invT * 14) % 2 === 0 ? 90 : 255;
    }
    /** Feet stay on the sand. */
    private keepInside(f: { x: number; y: number }, margin: number): void {
        const R = T.floorR * this.S - margin, d = Math.hypot(f.x, f.y);
        if (d > R) { f.x *= R / d; f.y *= R / d; }
    }

    // ---------------------------------------------------------------- slash

    private slash(): void {
        if (this.phase !== 'playing' || this.paused || this.slashCd > 0) return;
        this.slashCd = T.slashCd;
        this.slashes++;
        const p = this.player, S = this.S;
        swing(p, 150, 0.06, 0.16);
        this.slashArc(p);
        const long = this.swordT > 0, reach = long ? T.swordReach : T.slashReach, tall = long ? T.swordTall : T.slashTall;
        // only the closest T.slashMaxHits (Kiếm Dài: T.swordMaxHits) enemies in the zone are hit (user: not the whole crowd)
        const inZone = this.enemies.filter((e) => {
            const fx = (e.x - p.x) * p.face, dy = Math.abs(e.y - p.y);
            return fx >= -T.slashBack * S && fx <= reach * S && dy <= tall * S;
        }).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        const targets = inZone.slice(0, long ? T.swordMaxHits : T.slashMaxHits);
        for (const e of targets) this.hitEnemy(e);
        const hit = targets.length > 0;
        if (hit) { this.shake(3 * S); this.play('hit'); } else this.play('swing', 0.8);
    }
    /** White crescent in front of the player, gone in 0.16 s; bigger and golden with Kiếm Dài. */
    private slashArc(p: Fighter): void {
        const S = this.S;
        const n = makeNode('slash', this.fxLayer, 120 * S, 120 * S);
        n.setPosition(p.x + p.face * 18 * S, p.y + 26 * S);
        n.setScale(p.face, 1, 1);
        const g = n.addComponent(Graphics);
        const long = this.swordT > 0, r = (long ? 44 * T.swordReach / T.slashReach : 44) * S;
        const path = () => {
            g.moveTo(0, r);
            g.quadraticCurveTo(r * 1.35, r * 0.2, r * 0.55, -r * 0.95);
            g.quadraticCurveTo(r * 0.95, r * 0.05, 0, r);
            g.close();
        };
        g.fillColor = long ? new Color(255, 232, 150, 235) : new Color(255, 255, 255, 235); path(); g.fill();
        g.lineWidth = 2 * S; g.strokeColor = col(INK); path(); g.stroke();
        const op = n.addComponent(UIOpacity);
        tween(op).delay(0.05).to(0.11, { opacity: 0 }).call(() => n.destroy()).start();
    }
    private hitEnemy(e: Enemy): void {
        const S = this.S;
        e.hp--;
        e.flashT = 0.12;
        e.kx = (e.x >= this.player.x ? 1 : -1) * 16 * S;   // knock-back, applied over a few frames
        this.star(e.x - e.face * 4 * S, e.y + 34 * S);
        this.drawBar(e);
        this.addRage(T.rageHit);
        if (e.hp <= 0) this.knockOut(e);
        else if (ENEMIES[e.kind].lv >= 2) this.cheer(this.ctx.t(Math.random() < 0.5 ? 'hit1' : 'hit2'), e, 15, GOLD);   // canvas "Chữ cổ vũ"
    }
    /** User: turns black, then dissolves into smoke (like the tank game). */
    private knockOut(e: Enemy): void {
        const S = this.S, spec = ENEMIES[e.kind];
        this.enemies.splice(this.enemies.indexOf(e), 1);
        this.points += e.kind === 'cung' ? ARCHER.points : spec.lv;
        this.kills++;
        this.countCombo();
        this.play('smoke', 0.8);
        this.floatText(this.ctx.t('plus', { n: e.kind === 'cung' ? ARCHER.points : spec.lv }), e.x, e.y + 64 * S, GOLD, Math.round(22 * S));
        if (spec.lv === 2) this.cheer(this.ctx.t(Math.random() < 0.5 ? 'kill2a' : 'kill2b'), e, 19, '#FFB86B');
        else if (spec.lv === 3) this.cheer(this.ctx.t(Math.random() < 0.5 ? 'kill3a' : 'kill3b'), e, 24, '#FF6B6B');
        if (e.bar) e.bar.node.destroy();
        if (e.bang) e.bang.node.destroy();
        Tween.stopAllByTarget(e.weapon);
        drawFighter(e, true);
        const root = e.root;
        this.dying.push(e);
        tween(e.op).delay(0.18).to(0.45, { opacity: 0 }).call(() => {
            const i = this.dying.indexOf(e);
            if (i >= 0) this.dying.splice(i, 1);
            root.destroy();
        }).start();
        tween(e.flip).delay(0.18).to(0.45, { scale: new Vec3(e.face * 1.08, 0.82, 1) }).start();
        for (let i = 0; i < 6; i++) {
            const n = makeNode('smoke', this.fxLayer, 30 * S, 30 * S);
            n.setPosition(e.x + rnd(-14, 14) * S, e.y + rnd(8, 52) * S);
            const g = n.addComponent(Graphics);
            g.fillColor = col(i % 2 ? '#5A6070' : '#7A8090'); g.circle(0, 0, rnd(7, 11) * S); g.fill();
            const op = n.addComponent(UIOpacity); op.opacity = 0;
            n.setScale(0.4, 0.4, 1);
            const d = 0.12 + i * 0.04;
            tween(op).delay(d).to(0.08, { opacity: 210 }).to(0.5, { opacity: 0 }).call(() => n.destroy()).start();
            tween(n).delay(d).to(0.58, { scale: new Vec3(1.5, 1.5, 1), position: new Vec3(n.position.x + rnd(-8, 8) * S, n.position.y + rnd(14, 26) * S, 0) }).start();
        }
    }

    // ---------------------------------------------------------------- enemies

    /** Kinds that may come out at the current score (level 1 only in step 1). */
    private pickKind(): EnemyKind {
        const ok = ENEMY_IDS.filter((k) => this.points >= ENEMIES[k].from);
        return ok[Math.floor(Math.random() * ok.length)];
    }
    /** One enemy walks out of a random gate (user: 4 gates always open, the player can't know which). */
    private spawnEnemy(gateNo = -1, forced?: EnemyKind): void {
        const S = this.S, kind = forced || this.pickKind(), spec = ENEMIES[kind];
        if (spec.lv === 1 && kind !== 'cung') {
            this.l1Count++;
            if (this.l1Count % 10 === 0) for (let i = 0; i < 2; i++) this.queue.push(LEVEL2[Math.floor(Math.random() * LEVEL2.length)]);
            if (this.l1Count % 20 === 0) this.queue.push(LEVEL3[Math.floor(Math.random() * LEVEL3.length)]);
        }
        const f = makeFighter(this.actors, HERO_ENEMY[kind], T.enemyScale * S) as Enemy;
        const gate = gateNo >= 0 ? gateNo : Math.floor(Math.random() * 4);
        const a = gate * Math.PI / 2, r = (T.floorR - 2) * S;
        f.x = Math.cos(a) * r; f.y = Math.sin(a) * r;
        f.face = f.x > this.player.x ? -1 : 1;
        f.kind = kind; f.hp = spec.hits; f.atkT = rnd(T.atkMin, T.atkMax); f.flashT = 0; f.kx = 0;
        f.behind = Math.random() < T.backShare; f.oy = rnd(-16, 16) * S;
        f.barW = (10 + spec.hits * 8) * S;
        f.bar = null;
        if (spec.lv >= 2) {   // user 2026-12-20: no HP bar on level-1 enemies
            const bn = makeNode('bar', f.root, f.barW + 4 * S, 10 * S);
            bn.setPosition(0, (222 - spec.top + 10) * f.s);
            f.bar = bn.addComponent(Graphics);
            this.drawBar(f);
        }
        f.bang = null; f.aState = 'walk'; f.aT = 0; f.tx = 0; f.ty = 0;
        f.ang = a; f.rad = r; f.goal = a + (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.2);
        if (kind === 'cung') {
            // "!" over the head, shown while aiming
            const bn = makeNode('bang', f.root, 26 * S, 26 * S);
            bn.setPosition(0, (222 - spec.top + 18) * f.s + 8 * S);
            const bg = bn.addComponent(Graphics);
            bg.fillColor = col(GOLD); bg.circle(0, 0, 10 * S); bg.fill();
            bg.lineWidth = 2.5 * S; bg.strokeColor = col(INK); bg.circle(0, 0, 10 * S); bg.stroke();
            bg.fillColor = col(INK); bg.roundRect(-1.8 * S, -1 * S, 3.6 * S, 8 * S, 1.5 * S); bg.fill(); bg.circle(0, -4.5 * S, 2 * S); bg.fill();
            f.bang = bn.addComponent(UIOpacity); f.bang.opacity = 0;
        }
        f.root.setPosition(f.x, f.y);
        f.op.opacity = 0;
        tween(f.op).to(0.3, { opacity: 255 }).start();
        animateFighter(f, 0, S);
        this.enemies.push(f);
    }
    /** HP bar over the head, one cell per hit left (canvas). */
    private drawBar(e: Enemy): void {
        if (!e.bar) return;
        const g = e.bar, S = this.S, n = ENEMIES[e.kind].hits, w = e.barW, h = 7 * S;
        g.clear();
        const cw = (w - 2 * S * (n - 1)) / n;
        for (let i = 0; i < n; i++) {
            const x = -w / 2 + i * (cw + 2 * S);
            g.fillColor = col(i < e.hp ? RED : HP_OFF); g.roundRect(x, -h / 2, cw, h, 2 * S); g.fill();
            g.lineWidth = 1.5 * S; g.strokeColor = col(INK); g.roundRect(x, -h / 2, cw, h, 2 * S); g.stroke();
        }
    }

    private stepEnemies(dt: number): void {
        const S = this.S, p = this.player;
        for (const e of this.enemies) {
            const spec = ENEMIES[e.kind];
            if (e.kind === 'cung') { this.stepArcher(e, dt); continue; }
            // face the player (small dead zone so it doesn't flicker when right above / below)
            const dxp = p.x - e.x;
            if (Math.abs(dxp) > 4 * S) e.face = dxp > 0 ? 1 : -1;
            // walk to a spot beside the player, close enough to hit: "back" enemies go round to the side the player
            // is NOT facing (user 2026-12-19: not only in front), the others stay on their own side
            const side = e.behind ? -p.face : (e.x >= p.x ? 1 : -1);
            let tx = p.x + side * spec.reach * 0.7 * S, ty = p.y + e.oy;
            // going round: pass above / below the player instead of walking through
            if (e.behind && (e.x - p.x) * side < 0 && Math.abs(e.y - p.y) < 30 * S) ty = p.y + (e.oy >= 0 ? 1 : -1) * 40 * S;
            if (e.behind && (e.x - p.x) * side < 0) tx = p.x + side * 8 * S;
            const vx = tx - e.x, vy = ty - e.y, d = Math.hypot(vx, vy);
            const v = spec.speed * S * dt;
            e.moving = d > 3 * S;
            if (e.moving) { const k = Math.min(1, v / d); e.x += vx * k; e.y += vy * k; }
            if (e.kx !== 0) { const step = e.kx * Math.min(1, dt * 14); e.x += step; e.kx -= step; if (Math.abs(e.kx) < 0.3) e.kx = 0; }
            // attack every random 2–4 s, no warning (user); only swings when the player is roughly in reach
            e.atkT -= dt;
            if (e.atkT <= 0) {
                const fx = (p.x - e.x) * e.face, dy = Math.abs(p.y - e.y);
                if (fx > -T.slashBack * S && fx < spec.reach * 1.5 * S && dy < T.slashTall * 1.6 * S) {
                    e.atkT = rnd(T.atkMin, T.atkMax);
                    swing(e, 110, 0.07, 0.18);
                    if (fx >= -T.slashBack * S && fx <= spec.reach * S && dy <= T.slashTall * S) this.hurtPlayer(e);
                } else e.atkT = 0.3;
            }
            e.flashT = Math.max(0, e.flashT - dt);
        }
        // keep enemies apart from each other and out of the player
        const minD = 22 * S;
        for (let i = 0; i < this.enemies.length; i++) {
            const a = this.enemies[i];
            for (let j = i + 1; j < this.enemies.length; j++) {
                const b = this.enemies[j];
                const dx = b.x - a.x, dy = (b.y - a.y) * 1.6, d = Math.hypot(dx, dy);
                if (d < minD && d > 0.001) {
                    const push = (minD - d) / 2 / d;
                    a.x -= dx * push; a.y -= dy * push / 1.6; b.x += dx * push; b.y += dy * push / 1.6;
                }
            }
            if (a.kind === 'cung') continue;   // archers keep their spot on the edge
            const dx = a.x - p.x, dy = (a.y - p.y) * 1.6, d = Math.hypot(dx, dy);
            if (d < 16 * S) {
                const k = d > 0.001 ? (16 * S - d) / d : 0;
                if (k) { a.x += dx * k; a.y += dy * k / 1.6; } else a.x += (a.x >= p.x ? 1 : -1) * 16 * S;
            }
        }
        for (const e of this.enemies) {
            this.keepInside(e, 10 * S);
            e.root.setPosition(e.x, e.y);
            animateFighter(e, dt, S);
            e.op.opacity = e.flashT > 0 ? 140 : 255;
        }
    }

    // ---------------------------------------------------------------- items

    /** Item interval by score (GAME-DESIGN bảng độ khó, [Đề xuất]). */
    private itemEvery(): number { return this.points < 25 ? 15 : this.points < 50 ? 14 : this.points < 100 ? 13 : 12; }
    private stepItems(dt: number): void {
        const S = this.S, p = this.player;
        this.shieldT = Math.max(0, this.shieldT - dt);
        this.shieldOp.opacity = this.shieldT <= 0 ? 0 : this.shieldT < 2 && Math.floor(this.shieldT * 8) % 2 === 0 ? 70 : 255;
        const has = (k: ItemKind) => this.items.some((it) => it.kind === k);
        // Vùng Khiên: from 5 points (user), one every 15 → 12 s
        if (this.points >= T.itemFrom && !has('shield') && this.shieldT <= 0) {
            this.itemT -= dt;
            if (this.itemT <= 0) { this.itemT = this.itemEvery(); this.spawnItem('shield'); }
        }
        // Kiếm Dài (user 2026-12-29): from 10 points, own timer, held while one is on the sand or in use
        if (this.swordT > 0) {
            this.swordT = Math.max(0, this.swordT - dt);
            if (this.swordT <= 0) this.setLongSword(false);
        } else if ((this.points >= T.swordFrom || this.cfg.sword) && !has('sword')) {
            this.swordWait -= dt;
            if (this.swordWait <= 0) { this.swordWait = this.cfg.sword ? 2 : T.swordGap; this.spawnItem('sword'); }
        }
        // Bình Máu: only while HP < 50 (user), on its own timer so it always comes
        if (this.hp < T.potionBelow && !has('potion')) {
            this.potionT -= dt;
            if (this.potionT <= 0) { this.potionT = T.potionGap; this.spawnItem('potion'); }
        } else if (this.hp >= T.potionBelow) this.potionT = Math.min(this.potionT, T.potionFirst);
        for (const it of this.items.slice()) {
            it.t -= dt;
            if (Math.hypot(it.x - p.x, (it.y - p.y) * 1.3) < T.pickR * S) { this.pickItem(it); continue; }
            if (it.t <= 0) { this.removeItem(it); continue; }
            it.op.opacity = it.t < T.itemBlink && Math.floor(it.t * 8) % 2 === 0 ? 60 : 255;
            it.node.setPosition(it.x, it.y + Math.sin(it.t * 5) * 2 * S);
        }
    }
    /** Redraws only the weapon, so a swing or a step in progress is not disturbed. */
    private setLongSword(on: boolean): void {
        const p = this.player, base = HEROES[this.heroId].spec;
        p.spec = on ? longWeapon(base, WEAPON_DIR[this.heroId]) : base;
        drawPart(p.gs.weapon, p.spec, 'weapon', p.s, p.spec.pivot[0], p.spec.pivot[1], false);
    }
    private spawnItem(kind: ItemKind): void {
        const S = this.S, p = this.player;
        let x = 0, y = 0;
        for (let tries = 0; tries < 20; tries++) {
            const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * T.floorR * 0.72 * S;
            x = Math.cos(a) * r; y = Math.sin(a) * r;
            const nearPlayer = Math.hypot(x - p.x, y - p.y) < 50 * S;
            const nearEnemy = this.enemies.some((e) => Math.hypot(x - e.x, y - e.y) < 45 * S);
            const nearItem = this.items.some((it) => Math.hypot(x - it.x, y - it.y) < 50 * S);
            if (!nearPlayer && !nearEnemy && !nearItem) break;
        }
        const node = makeNode('item', this.itemLayer, 50 * S, 50 * S);
        node.setPosition(x, y);
        drawItem(node.addComponent(Graphics), kind, S);
        const op = node.addComponent(UIOpacity);
        node.setScale(0.3, 0.3, 1);
        tween(node).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        this.items.push({ kind, x, y, t: T.itemLife, node, op });
    }
    private pickItem(it: Item): void {
        const S = this.S, p = this.player;
        this.pickups++;
        if (it.kind === 'potion' || it.kind === 'gift') {
            const before = this.hp;
            this.hp = Math.min(T.hpMax, this.hp + (it.kind === 'gift' ? T.potionSmall : T.potionHeal));
            this.floatText(this.ctx.t('plusHp', { n: this.hp - before }), p.x, p.y + 70 * S, HP_FULL, Math.round(18 * S));
        } else if (it.kind === 'sword') {
            this.swordT = T.swordTime;
            this.setLongSword(true);
            this.floatText(this.ctx.t('gotSword'), p.x, p.y + 70 * S, GOLD, Math.round(16 * S));
        } else {
            this.shieldT = T.shieldTime;
            this.floatText(this.ctx.t('gotShield'), p.x, p.y + 70 * S, '#9CC4FF', Math.round(16 * S));
        }
        this.play('pickup');
        this.removeItem(it);
    }
    private removeItem(it: Item): void {
        this.items.splice(this.items.indexOf(it), 1);
        Tween.stopAllByTarget(it.node);
        it.node.destroy();
    }

    // ---------------------------------------------------------------- rage, combo, crowd (user 2026-12-27)

    private addRage(n: number): void {
        if (this.rage >= T.rageMax) return;
        this.rage = Math.min(T.rageMax, this.rage + n);
        if (this.rage >= T.rageMax) {
            this.play('rage');
            const p = this.player;
            this.floatText(this.ctx.t('rage') + '!', p.x, p.y + 80 * this.S, GOLD, Math.round(16 * this.S));
        }
    }
    /** Rage full + a finger held still for T.holdTime = spin slash. */
    private checkHold(): void {
        if (this.rage < T.rageMax) return;
        const now = Date.now();
        for (const rec of this.touches.values()) {
            if (!rec.moved && rec.t > 0 && (now - rec.t) / 1000 >= T.holdTime) { rec.moved = true; this.spin(); return; }
        }
    }
    /** Spin slash: a full circle around the player, knocks out up to T.spinMax enemies in reach (closest first). */
    private spin(): void {
        const S = this.S, p = this.player;
        this.rage = 0;
        this.invT = Math.max(this.invT, 0.4);
        this.slashes++;
        Tween.stopAllByTarget(p.weapon);
        p.weapon.angle = 0;
        tween(p.weapon).to(0.28, { angle: -360 }).call(() => { p.weapon.angle = 0; }).start();
        // white ring
        const n = makeNode('spin', this.fxLayer, 200 * S, 200 * S);
        n.setPosition(p.x, p.y + 26 * S);
        const g = n.addComponent(Graphics);
        g.lineWidth = 10 * S; g.strokeColor = new Color(255, 255, 255, 230); g.circle(0, 0, T.spinR * 0.8 * S); g.stroke();
        g.lineWidth = 2 * S; g.strokeColor = col(INK); g.circle(0, 0, T.spinR * 0.8 * S + 5 * S); g.stroke();
        n.setScale(0.3, 0.3, 1);
        const op = n.addComponent(UIOpacity);
        tween(n).to(0.2, { scale: new Vec3(1.15, 1.15, 1) }).start();
        tween(op).delay(0.15).to(0.2, { opacity: 0 }).call(() => n.destroy()).start();
        const near = this.enemies.filter((e) => Math.hypot(e.x - p.x, (e.y - p.y) * 1.3) <= T.spinR * S)
            .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, T.spinMax);
        for (const e of near) { this.star(e.x, e.y + 34 * S); this.knockOut(e); }
        this.floatText(this.ctx.t('spin'), p.x, p.y + 84 * S, GOLD, Math.round(20 * S));
        this.play('spin');
        if (near.length) this.play('hit');
        this.shake(7 * S);
    }
    private countCombo(): void {
        this.combo = this.playT - this.lastKillT <= T.comboGap ? this.combo + 1 : 1;
        this.lastKillT = this.playT;
        const p = this.player;
        if (this.combo >= 3) this.floatText(this.ctx.t('combo', { n: this.combo }), p.x, p.y + 96 * this.S, '#FFB86B', Math.round(15 * this.S));
        if (this.combo > 0 && this.combo % T.cheerEvery === 0) this.crowdReact('cheer');
    }
    /** The stands come alive (dots jump) with a roar or boos; a roar may come with a small potion thrown onto the sand. */
    private crowdReact(mode: 'cheer' | 'boo'): void {
        this.crowdMode = mode;
        this.crowdT = 1.6;
        this.play(mode === 'cheer' ? 'cheer' : 'boo', 0.8);
        this.banner(this.ctx.t(mode === 'cheer' ? 'crowdCheer' : 'crowdBoo'), mode === 'cheer' ? GOLD : '#B7B0D6', 0.55);
        if (mode === 'cheer' && Math.random() < T.giftChance && !this.items.some((it) => it.kind === 'gift')) this.throwGift();
    }
    private stepCrowd(dt: number): void {
        if (this.crowdT <= 0) return;
        this.crowdT -= dt;
        const g = this.crowdG, S = this.S;
        g.clear();
        if (this.crowdT <= 0) return;
        const t = this.playT;
        for (const d of this.crowdDots) {
            const jump = Math.abs(Math.sin(t * 12 + d.ph)) * 4 * S;
            const x = Math.cos(d.a) * d.r * S, y = Math.sin(d.a) * d.r * S + jump;
            g.fillColor = this.crowdMode === 'cheer' ? col(CROWD[d.c]) : col('#5A5468');
            g.circle(x, y, 3.2 * S); g.fill();
        }
    }
    /** Small potion thrown from the stands, lands on the sand near the player, picked up like the others. */
    private throwGift(): void {
        const S = this.S, p = this.player;
        const a0 = Math.random() * Math.PI * 2, from = new Vec3(Math.cos(a0) * T.crowdR * 0.95 * S, Math.sin(a0) * T.crowdR * 0.95 * S, 0);
        let x = p.x + rnd(-60, 60) * S, y = p.y + rnd(-50, 50) * S;
        const r = Math.hypot(x, y), R = T.floorR * 0.75 * S;
        if (r > R) { x *= R / r; y *= R / r; }
        const node = makeNode('gift', this.itemLayer, 40 * S, 40 * S);
        node.setPosition(from);
        drawItem(node.addComponent(Graphics), 'gift', S);
        const op = node.addComponent(UIOpacity);
        const mid = new Vec3((from.x + x) / 2, (from.y + y) / 2 + 70 * S, 0);
        tween(node).to(0.3, { position: mid }, { easing: 'quadOut' }).to(0.3, { position: new Vec3(x, y, 0) }, { easing: 'quadIn' })
            .call(() => { if (this.phase === 'playing') this.items.push({ kind: 'gift', x, y, t: T.itemLife, node, op }); else node.destroy(); }).start();
    }

    /** From 90 points: each new multiple of 5 brings a level-2 enemy, each multiple of 10 a Gã Khổng Lồ (user 2026-12-20). */
    private lateSpawns(): void {
        while (this.bonus5 < Math.floor(this.points / LATE.l2Every)) {
            this.bonus5++;
            if (this.bonus5 * LATE.l2Every >= LATE.from && this.enemies.length < T.maxEnemies) this.spawnEnemy(-1, LEVEL2[Math.floor(Math.random() * LEVEL2.length)]);
        }
        while (this.bonus10 < Math.floor(this.points / LATE.l3Every)) {
            this.bonus10++;
            if (this.bonus10 * LATE.l3Every >= LATE.from && this.enemies.length < T.maxEnemies) this.spawnEnemy(-1, LEVEL3[Math.floor(Math.random() * LEVEL3.length)]);
        }
    }

    /** Archer (user 2026-12-20): walk along the edge -> stop -> "!" (target locked) -> shoot -> move on. */
    private stepArcher(e: Enemy, dt: number): void {
        const S = this.S, p = this.player;
        const R = T.floorR * ARCHER.edge * S;
        const dxp = p.x - e.x;
        if (Math.abs(dxp) > 4 * S) e.face = dxp > 0 ? 1 : -1;
        e.moving = false;
        if (e.aState === 'walk') {
            // first step in from the gate to the edge ring, then along the ring
            e.rad += Math.sign(R - e.rad) * Math.min(Math.abs(R - e.rad), 90 * S * dt);
            const w = ENEMIES.cung.speed * S * dt / Math.max(R, 1), d = e.goal - e.ang;
            e.ang += Math.sign(d) * Math.min(Math.abs(d), w);
            e.moving = true;
            if (Math.abs(e.goal - e.ang) < 0.001 && Math.abs(R - e.rad) < 1) { e.aState = 'pause'; e.aT = ARCHER.pause; }
        } else if (e.aState === 'pause') {
            e.aT -= dt;
            if (e.aT <= 0) {
                // lock the target now: the arrow flies to this spot, it does not follow the player (user)
                e.aState = 'aim'; e.aT = ARCHER.aim;
                e.tx = p.x; e.ty = p.y + 28 * S;
                if (e.bang) { e.bang.opacity = 255; e.bang.node.setScale(0.4, 0.4, 1); tween(e.bang.node).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start(); }
            }
        } else if (e.aState === 'aim') {
            e.aT -= dt;
            if (e.aT <= 0) {
                if (e.bang) e.bang.opacity = 0;
                this.shoot(e);
                e.aState = 'after'; e.aT = ARCHER.after;
            }
        } else {
            e.aT -= dt;
            if (e.aT <= 0) {
                e.aState = 'walk';
                e.goal = e.ang + (Math.random() < 0.5 ? -1 : 1) * rnd(1.0, 2.2);   // another spot on the edge
            }
        }
        e.x = Math.cos(e.ang) * e.rad; e.y = Math.sin(e.ang) * e.rad;
        e.flashT = Math.max(0, e.flashT - dt);
    }
    private shoot(e: Enemy): void {
        const S = this.S;
        const sx = e.x + e.face * 22 * S, sy = e.y + 28 * S;
        const dx = e.tx - sx, dy = e.ty - sy, L = Math.max(1, Math.hypot(dx, dy));
        const v = ARCHER.arrowSpeed * S;
        const node = makeNode('arrow', this.fxLayer, 40 * S, 10 * S);
        node.setPosition(sx, sy);
        node.angle = Math.atan2(dy, dx) * 180 / Math.PI;
        const g = node.addComponent(Graphics);
        g.lineCap = Graphics.LineCap.ROUND;
        g.lineWidth = 4 * S; g.strokeColor = col(INK); g.moveTo(-16 * S, 0); g.lineTo(10 * S, 0); g.stroke();
        g.lineWidth = 2 * S; g.strokeColor = col('#A0643C'); g.moveTo(-15 * S, 0); g.lineTo(9 * S, 0); g.stroke();
        g.fillColor = col('#E8EEF5'); g.moveTo(9 * S, -4 * S); g.lineTo(17 * S, 0); g.lineTo(9 * S, 4 * S); g.close(); g.fill();
        g.lineWidth = 1.5 * S; g.strokeColor = col(INK); g.moveTo(9 * S, -4 * S); g.lineTo(17 * S, 0); g.lineTo(9 * S, 4 * S); g.close(); g.stroke();
        g.fillColor = col(RED); g.moveTo(-16 * S, 0); g.lineTo(-20 * S, -4 * S); g.lineTo(-12 * S, 0); g.lineTo(-20 * S, 4 * S); g.close(); g.fill();
        this.arrows.push({ x: sx, y: sy, vx: dx / L * v, vy: dy / L * v, left: L + 6 * S, node, from: e, fromX: e.x, stuck: false });
        Tween.stopAllByTarget(e.weapon);
        e.weapon.angle = 0;
        tween(e.weapon).to(0.05, { angle: 8 }).to(0.12, { angle: 0 }).start();
        this.play('swing', 0.5);
    }
    /** Arrows fly straight to the locked spot; touching the player on the way = hit; then they stick in the sand. */
    private stepArrows(dt: number): void {
        const S = this.S, p = this.player;
        for (const a of this.arrows.slice()) {
            if (a.stuck) continue;
            const step = Math.min(a.left, Math.hypot(a.vx, a.vy) * dt), k = step / Math.max(1e-6, Math.hypot(a.vx, a.vy));
            a.x += a.vx * k; a.y += a.vy * k; a.left -= step;
            a.node.setPosition(a.x, a.y);
            const tipX = a.x + a.vx / Math.hypot(a.vx, a.vy) * 15 * S, tipY = a.y + a.vy / Math.hypot(a.vx, a.vy) * 15 * S;
            if (this.phase === 'playing' && Math.abs(tipX - p.x) < 12 * S && tipY > p.y + 4 * S && tipY < p.y + 62 * S) {
                this.hurtPlayer(a.from, a.fromX);
                this.removeArrow(a);
                continue;
            }
            if (a.left <= 0) {
                a.stuck = true;
                const op = a.node.addComponent(UIOpacity);
                tween(op).delay(0.5).to(0.4, { opacity: 0 }).call(() => this.removeArrow(a)).start();
            }
        }
    }
    private removeArrow(a: Arrow): void {
        const i = this.arrows.indexOf(a);
        if (i >= 0) this.arrows.splice(i, 1);
        if (a.node.isValid) a.node.destroy();
    }

    private hurtPlayer(e: Enemy, fromX = e.x): void {
        if (this.invT > 0 || this.cfg.god) return;
        const spec = ENEMIES[e.kind], p = this.player;
        // Vùng Khiên: blocks hits from behind (enemy / arrow coming from the side opposite to where the player faces)
        if (this.shieldT > 0 && (fromX - p.x) * p.face < 0) {
            this.floatText(this.ctx.t('blocked'), p.x - p.face * 22 * this.S, p.y + 62 * this.S, '#9CC4FF', Math.round(16 * this.S));
            this.play('block');
            return;
        }
        this.hp = Math.max(0, this.hp - spec.dmg);
        this.invT = T.inv;
        this.combo = 0;
        this.hitTimes.push(this.playT);
        this.hitTimes = this.hitTimes.filter((t) => this.playT - t <= T.booWindow);
        if (this.hitTimes.length >= T.booHits && this.booT <= 0) { this.booT = T.booCd; this.hitTimes = []; this.crowdReact('boo'); }
        this.floatText(this.ctx.t('minusHp', { n: spec.dmg }), p.x, p.y + 66 * this.S, '#FF6B6B', Math.round(13 * this.S));   // user: smaller (was 18)
        this.lastHitName = this.ctx.t(spec.nameKey);
        this.play('hurt');
        this.shake(6 * this.S);
        this.flashScreen();
        if (this.hp <= 0) {
            if (this.ctx.info.devMode) { this.hp = 1; return; }   // dev mode: never lose
            this.crash();
        }
    }
    private crash(): void {
        this.phase = 'crash'; this.updateMusic();
        this.crashT = 1.1;
        this.play('lose');
        this.releaseDrag();
        this.updateHud();
        const p = this.player;
        p.op.opacity = 255;
        tween(p.root).to(0.35, { angle: -80 * p.face }, { easing: 'quadIn' }).start();
    }
    private endRound(): void {
        this.phase = 'result'; this.updateMusic();
        const outcome = this.ctx.roundEnded({
            score: this.points,
            durationMs: Math.round(this.playT * 1000),
            actions: this.slashes,
            extra: { kills: this.kills, pickups: this.pickups },
        });
        this.showResult(outcome);
    }

    /** Fighters lower on screen are drawn in front. */
    private sortDepth(): void {
        const list = this.actors.children.slice().sort((a, b) => b.position.y - a.position.y);
        list.forEach((n, i) => { if (n.getSiblingIndex() !== i) n.setSiblingIndex(i); });
    }

    // ---------------------------------------------------------------- effects

    private star(x: number, y: number): void {
        const S = this.S;
        const n = makeNode('star', this.fxLayer, 40 * S, 40 * S);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        const pts: number[] = [];
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 6 : 15) * S;
            pts.push(Math.cos(a) * r, Math.sin(a) * r);
        }
        const path = () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.close(); };
        g.fillColor = col('#FFFFFF'); path(); g.fill();
        g.lineWidth = 2 * S; g.strokeColor = col(INK); path(); g.stroke();
        n.setScale(0.5, 0.5, 1);
        const op = n.addComponent(UIOpacity);
        tween(n).to(0.08, { scale: new Vec3(1.15, 1.15, 1) }).start();
        tween(op).delay(0.12).to(0.12, { opacity: 0 }).call(() => n.destroy()).start();
    }
    /** Cheer text over an enemy (user 2026-12-19): pops, bounces, fades; bigger for higher levels. */
    private cheer(s: string, e: Enemy, size: number, c: string): void {
        const S = this.S;
        const l = outlined(makeText(this.fxLayer, ` ${s} `, Math.round(size * S), c, 0, 'display'), Math.max(2, size * 0.12 * S), 0);
        l.node.setPosition(clamp(e.x, -120 * S, 120 * S), e.y + (222 - ENEMIES[e.kind].top + 40) * e.s);
        l.node.setScale(0.4, 0.4, 1);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).to(0.14, { scale: new Vec3(1.15, 1.15, 1) }, { easing: 'backOut' }).to(0.08, { scale: new Vec3(1, 1, 1) }).by(0.6, { position: new Vec3(0, 18 * S, 0) }).start();
        tween(op).delay(0.5).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
    }
    private floatText(s: string, x: number, y: number, c: string, size: number): void {
        const l = outlined(makeText(this.fxLayer, ` ${s} `, size, c, 0, 'display'), Math.max(2, size * 0.1), 0);
        l.node.setPosition(x, y);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.7, { position: new Vec3(0, 30 * this.S, 0) }).start();
        tween(op).delay(0.35).to(0.35, { opacity: 0 }).call(() => l.node.destroy()).start();
    }
    private banner(s: string, c: string, k = 1): void {
        const S = this.S;
        const l = outlined(makeText(this.fxLayer, ` ${s} `, Math.round(44 * S * k), c, 0, 'display'), 4 * S * k, 4 * S * k);
        l.node.setPosition(0, 0);
        l.node.setScale(0.4, 0.4, 1);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(0.75).to(0.25, { opacity: 0 }).call(() => l.node.destroy()).start();
    }
    private shake(px: number): void {
        const n = this.arena, y = this.acY;
        Tween.stopAllByTarget(n);
        n.setPosition(0, y);
        tween(n).to(0.04, { position: new Vec3(px, y + px * 0.4, 0) }).to(0.04, { position: new Vec3(-px * 0.7, y - px * 0.3, 0) })
            .to(0.04, { position: new Vec3(0, y, 0) }).start();
    }
    /** Short red flash over the whole screen when the player is hit. */
    private flashScreen(): void {
        const { W, H } = this;
        const n = makeNode('flash', this.ctx.root, W, H);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(229, 72, 77, 90); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const op = n.addComponent(UIOpacity);
        tween(op).to(0.25, { opacity: 0 }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- screens

    private bestScore(): number { return Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0); }
    private fitScale(): number {
        const avail = this.H - this.ctx.safeInsets.top - this.ctx.safeInsets.bottom;
        return Math.min(1, avail / (800 * this.U));
    }

    /** Start screen: big Tân Binh, title, best, Play, How to play (character row = step 3). The arena stays visible behind. */
    private showStart(): void {
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        this.hintOp.opacity = 0;
        const ov = makeNode('start', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(26, 18, 40, 205); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const sc = this.fitScale();
        const y = (t: number) => this.top - t * U * sc;
        // gladiator on a little sand disc
        g.fillColor = col(SAND); g.ellipse(0, y(250), 90 * U * sc, 18 * U * sc); g.fill();
        g.lineWidth = 3 * U; g.strokeColor = col(INK); g.ellipse(0, y(250), 90 * U * sc, 18 * U * sc); g.stroke();
        const hero = makeFighter(ov, HEROES[this.heroId].spec, 0.85 * U * sc);
        hero.root.setPosition(0, y(254));
        const title = outlined(makeText(ov, this.ctx.t('title'), Math.round(50 * U * sc), GOLD, 0, 'display'), 4 * U, 5 * U);
        title.node.setPosition(0, y(318));
        // best
        const bw = 200 * U, bh = 52 * U, by = y(400);
        this.panel(g, 0, by, bw, bh, 14 * U, CREAM, 3 * U, 5 * U);
        const bl = makeText(ov, this.ctx.t('best'), Math.round(13 * U), INK, 0, 'semi');
        const bv = makeText(ov, String(this.bestScore()), Math.round(26 * U), INK, 0, 'display');
        const layBest = () => {
            if (!bl.isValid || !bv.isValid) return;
            const aw = bl.node.getComponent(UITransform)!.width, vw = bv.node.getComponent(UITransform)!.width;
            const tot = aw + 12 * U + vw;
            bl.node.setPosition(-tot / 2 + aw / 2, by); bv.node.setPosition(tot / 2 - vw / 2, by);
        };
        bl.node.on(Node.EventType.SIZE_CHANGED, layBest); bv.node.on(Node.EventType.SIZE_CHANGED, layBest); layBest();
        this.buildHeroRow(ov, y(500));
        this.button(ov, this.ctx.t('play'), 270 * U, 64 * U, GOLD, () => this.onPlay(), 24, 'play', 'display').setPosition(0, y(630));
        this.button(ov, this.ctx.t('howTo'), 180 * U, 46 * U, CREAM, () => this.showTutorial(), 15, 'help', 'semi').setPosition(0, y(706));
        this.overlay = ov;
    }

    /** 4 characters (canvas): ring = this round's character, locked = faded + lock + "Xem QC" (rewarded ad). */
    private buildHeroRow(parent: Node, y: number): void {
        const U = this.U;
        makeText(parent, this.ctx.t('heroesTitle'), Math.round(11 * U), MUTED, 0, 'semi').node.setPosition(0, y + 48 * U);
        const r = 30 * U, gap = 86 * U;
        HERO_IDS.forEach((k, i) => {
            const locked = !this.isHeroOpen(k);
            const n = makeNode('hero', parent, 2 * r + 10 * U, 2 * r + 10 * U);
            n.setPosition((i - 1.5) * gap, y);
            const g = n.addComponent(Graphics);
            g.fillColor = col(CARD); g.circle(0, 0, r); g.fill();
            g.lineWidth = 4 * U; g.strokeColor = col(k === this.heroId ? GOLD : CARD2); g.circle(0, 0, r); g.stroke();
            const f = makeFighter(n, HEROES[k].spec, 0.25 * U);
            f.root.setPosition(0, -25 * U);
            if (locked) {
                f.op.opacity = 90;
                const lk = makeNode('lock', n, 22 * U, 24 * U);
                lk.setPosition(r * 0.72, r * 0.72);
                const lg = lk.addComponent(Graphics);
                lg.lineWidth = 3 * U; lg.strokeColor = col(INK); lg.lineCap = Graphics.LineCap.ROUND;
                lg.arc(0, 2 * U, 5.5 * U, 0, Math.PI, true); lg.stroke();
                lg.fillColor = col(GOLD); lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.fill();
                lg.lineWidth = 2.5 * U; lg.roundRect(-8.5 * U, -9 * U, 17 * U, 12 * U, 3 * U); lg.stroke();
                lg.fillColor = col(INK); lg.circle(0, -3 * U, 2 * U); lg.fill();
                const pw = 72 * U, ph = 20 * U;
                const pill = makeNode('ad', n, pw, ph);
                pill.setPosition(0, -r - 16 * U);
                const pg = pill.addComponent(Graphics);
                pg.fillColor = col(INK); pg.roundRect(-pw / 2 - 2 * U, -ph / 2 - 2 * U, pw + 4 * U, ph + 4 * U, ph / 2 + 2 * U); pg.fill();
                pg.fillColor = col(GOLD); pg.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); pg.fill();
                const l = makeText(pill, this.ctx.t('watchAd'), Math.round(11 * U), INK, 0, 'display');
                addBtnIcon(l, 'ad', Math.round(12 * U), col(INK));
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.unlockHero(k); });
            } else {
                const l = makeText(n, this.ctx.t(HEROES[k].nameKey), Math.round(11 * U), k === this.heroId ? GOLD : MUTED, 80 * U, 'semi');
                l.node.setPosition(0, -r - 18 * U);
                // tap an open character = pick it (user 2026-12-24)
                n.on(Node.EventType.TOUCH_START, () => n.setScale(0.92, 0.92, 1));
                n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
                n.on(Node.EventType.TOUCH_END, () => { n.setScale(1, 1, 1); this.play('button'); this.pickHero(k); });
            }
        });
    }

    /** Open character tapped on the start screen: it becomes the player's character, saved for later rounds. */
    private pickHero(k: HeroId): void {
        if (this.phase !== 'start' || k === this.heroId) return;
        this.ctx.storage.set(KEY_HERO_SEL, k);
        this.setHero(k);
        const p = this.player;
        p.x = 0; p.y = -30 * this.S; p.root.setPosition(p.x, p.y);
        this.showStart();
    }

    /** Locked character tapped: rewarded ad through Core; watched to the end = open for good and used this round. */
    private unlockHero(k: HeroId): void {
        if (this.phase !== 'start') return;
        this.ctx.requestRewardedAd((result) => {
            if (result !== 'rewarded') return;          // Core already told the player why
            const list = this.ctx.storage.get<string[]>(KEY_HEROES, []);
            if (list.indexOf(k) < 0) { list.push(k); this.ctx.storage.set(KEY_HEROES, list); }
            this.ctx.storage.set(KEY_HERO_SEL, k);
            if (this.phase !== 'start') return;
            this.setHero(k);
            const p = this.player;
            p.x = 0; p.y = -30 * this.S; p.root.setPosition(p.x, p.y);
            this.play('pickup');
            this.showStart();
        });
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUT, false)) { this.showTutorial(); return; }
        this.beginPlaying();
    }

    /** How to play: 4 lines; tap to start. */
    private showTutorial(): void {
        this.phase = 'tutorial'; this.updateMusic();
        this.overlay?.destroy();
        const { U, W, H } = this;
        this.hudOp.opacity = 0;
        const ov = makeNode('tutorial', this.ctx.root, W, H);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(26, 18, 40, 225); g.rect(-W / 2, -H / 2, W, H); g.fill();
        const sc = this.fitScale();
        const y = (t: number) => this.top - t * U * sc;
        outlined(makeText(ov, this.ctx.t('howTo'), Math.round(32 * U), CREAM, 0, 'display'), 3 * U, 4 * U).node.setPosition(0, y(110));
        const cw = W - 44 * U, ch = 290 * U, cy = y(320);
        this.panel(g, 0, cy, cw, ch, 18 * U, CARD, 3 * U, 6 * U);
        ['how1', 'how2', 'how3', 'how4'].forEach((key, i) => {
            const ly = cy + ch / 2 - 42 * U - i * 68 * U;
            g.fillColor = col(i === 2 ? RED : GOLD); g.circle(-cw / 2 + 24 * U, ly, 6 * U); g.fill();
            const l = makeText(ov, this.ctx.t(key), Math.round(15 * U), CREAM, cw - 64 * U, 'medium');
            l.horizontalAlign = HorizontalTextAlignment.LEFT;
            l.node.setPosition(16 * U, ly);
        });
        outlined(makeText(ov, this.ctx.t('tapToStart'), Math.round(16 * U), GOLD, 0, 'display'), 2 * U, 0).node.setPosition(0, cy - ch / 2 - 34 * U);
        ov.on(Node.EventType.TOUCH_END, () => {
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
        this.hintOp.opacity = 0;
        const ov = makeNode('result', this.ctx.root, W, H);
        ov.on(Node.EventType.TOUCH_START, () => undefined);
        const g = ov.addComponent(Graphics);
        g.fillColor = new Color(26, 18, 40, 225); g.rect(-W / 2, -H / 2, W, H); g.fill();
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
        if (this.lastHitName) makeText(ov, this.ctx.t('byEnemy', { name: this.lastHitName }), Math.round(14 * U), MUTED, pw - 40 * U, 'semi').node.setPosition(0, yy);
        yy -= 62 * U;
        outlined(makeText(ov, ` ${o.score} `, Math.round(84 * U), GOLD, 0, 'display'), 4 * U, 0).node.setPosition(0, yy);
        yy -= 66 * U;
        if (o.newBest && !o.trial) {
            const bw = 140 * U, bh = 28 * U;
            this.panel(g, 0, yy, bw, bh, bh / 2, GOLD, 3 * U, 0);
            const nb = makeText(ov, this.ctx.t('newBest'), Math.round(15 * U), INK, 0, 'display');
            nb.node.setPosition(0, yy); nb.node.angle = 3;
            yy -= 40 * U;
        }
        const rw = pw - 44 * U;
        const row = (k: string, v: string, vc: string, kind: FontKind = 'semi') => {
            const a = makeText(ov, k, Math.round(15 * U), CREAM, rw, kind); a.horizontalAlign = HorizontalTextAlignment.LEFT; a.node.setPosition(0, yy);
            const b = makeText(ov, v, Math.round(15 * U), vc, rw, 'display'); b.horizontalAlign = HorizontalTextAlignment.RIGHT; b.node.setPosition(0, yy);
            yy -= 28 * U;
        };
        row(this.ctx.t('rowKills', { n: this.kills }), '', GOLD);
        row(this.ctx.t('rowTime', { n: Math.floor(this.playT) }), '', GOLD);
        g.fillColor = col(CARD2); g.rect(-rw / 2, yy + 12 * U, rw, 2 * U); g.fill();
        yy -= 4 * U;
        if (o.trial) {
            makeText(ov, this.ctx.t('trialNote'), Math.round(14 * U), MUTED, rw, 'medium').node.setPosition(0, yy - 14 * U);
            yy -= 60 * U;
        } else {
            row(this.ctx.t('bestLine'), String(o.best), CREAM, 'display');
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
            ? this.button(ov, this.ctx.t('trialAgain'), bw, 60 * U, GOLD, () => this.ctx.requestTrialAgain(), 16, 'ad', 'display')
            : this.button(ov, this.ctx.t('again'), bw, 60 * U, GOLD, () => this.ctx.requestRestart(), 24, 'retry', 'display');
        first.setPosition(0, by);
        if (o.trial) this.button(ov, this.ctx.t('toMap'), bw, 50 * U, CREAM, () => this.ctx.requestExit(), 17, 'map', 'semi').setPosition(0, by - 78 * U);
        else {          // two half-width buttons: change character / back to map
            const hw = (bw - 10 * U) / 2;
            this.button(ov, this.ctx.t('changePick'), hw, 50 * U, CREAM, () => this.changePick(), 15, 'swap', 'semi').setPosition(-(hw / 2 + 5 * U), by - 78 * U);
            this.button(ov, this.ctx.t('toMap'), hw, 50 * U, CREAM, () => this.ctx.requestExit(), 15, 'map', 'semi').setPosition(hw / 2 + 5 * U, by - 78 * U);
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

registerGame(NS, (ctx) => new DauTruong(ctx));
