import {
    _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, UIOpacity, TTFFont, tween, Vec3,
    EventTouch, HorizontalTextAlignment, VerticalTextAlignment, input, Input, EventKeyboard, KeyCode,
    AudioClip, AudioSource, Tween,
} from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome, AudioState } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-10 – Bắn Thiên Hà / Galaxy Shooter (temporary name). See GAME-DESIGN.md next to this folder;
 * design canvas https://claude.ai/artifact/TTFmQHxQd3kQb238hgPgbv (approved by the user 2026-11-24).
 *
 * Drag anywhere to fly the ship (relative drag, the finger never covers it). The ship fires by itself, 4 shots/s,
 * only when a target is straight ahead. Ammo is limited: 100 at the start, store max 300; out of ammo = dodge only.
 * Health bar of 2 notches: an enemy bullet, an enemy or a meteor hitting the ship = -50 %. 0 % = round over.
 * Items fall from the top by themselves: ammo +100, shield 5 s, heal +50 % (max 100 %).
 * Continuous play: a new tier ("bậc") every 40 s with a yellow "LÊN TRÌNH!" for 0.7 s; the background changes every
 * 2 tiers. From tier 5 meteors bounce off each other; from tier 6 a small meteor hitting a large one splits it in two.
 * Enemies (1 hit = 50 damage): Trinh Sát 50 (no shots), Xạ Thủ 50 (1 bullet), Song Xạ 100 (2 bullets in a V),
 * harder tiers: Cánh Kép / Móng Vuốt / Pháo Hạm 100 (2 bullets, one from each side). Meteors: small 1 hit,
 * large 4 hits (splits into 2 small), iron 10 hits.
 * Every round a random ship among 4 (Én Bạc, Cánh Diều, Ong Vàng, Cá Đuối): looks + bullet colour only.
 * Changes 2026-11-24 (user, after the first Preview): ship 10 % smaller (81 U), flies from near the bottom edge up to
 * 65 % of the screen; the 2-notch health bar sits right under the ship's tail (ammo moved to the top right);
 * 7 backgrounds (+ Mưa Sao Băng with animated shooting stars, Dải Ngân Hà, Hành Tinh Đỏ), a random one each round and a
 * new random one every 2 tiers; shield items only from tier 3; each tier adds one more ship on screen and more large meteors.
 *
 * Fonts (design "Font, màu, bố cục" artboard): own copies in fonts/ (SIL OFL, Latin + Vietnamese subset)
 *   Tektur Black 900     – title BẮN / THIÊN HÀ (68/54), HẾT VÁN! (40), LÊN TRÌNH! (62), result score (96), HUD score (40)
 *   Tektur ExtraBold 800 – buttons (22), ship name (28), card titles (17), banners (15), "+n" popups
 *   Tektur Bold 700      – "BẬC n" label (13), small tags
 *   Exo 2 SemiBold 600   – normal text (14–16)   · Exo 2 Bold 700 – small labels (11–13)
 *   Exo 2 Medium 500     – explanations in How to play (13.5)
 * Core's pause button sits over the top-left corner (the HUD keeps that corner empty).
 * Sizes are in design units U: the design is 390 U wide, U = ctx.width / 390.
 * Dev (browser Preview only): ?gsTier=N (start tier), ?gsAmmo=N (starting ammo), ?gsGod=1 (no damage),
 * ?gsBg=1..7 (first background: 1 nebula, 2 ice belt, 3 spiral, 4 black hole, 5 meteor shower, 6 milky way, 7 red planet).
 * Desktop: arrow keys / WASD also move the ship.
 */
const NS = 'game-10';

// ---------------------------------------------------------------- colours (design)
const HEX: Record<string, Color> = {};
function col(hex: string, a = 1): Color {
    const key = hex + '/' + a;
    let c = HEX[key];
    if (!c) { c = new Color().fromHEX(hex); c.a = Math.round(255 * Math.max(0, Math.min(1, a))); HEX[key] = c; }
    return c;
}
const INK = '#0B0820';
const C = {
    ink: col(INK), white: col('#FFFFFF'), text: col('#F4F1FF'), soft: col('#E9E5FF'), muted: col('#B9B2E6'), sub: col('#D6D0F5'),
    yellow: col('#FFD447'), cyan: col('#3EE6F0'), pink: col('#FF5FA8'), red: col('#FF4D5E'), green: col('#4BE38A'),
    orange: col('#FF8A3D'), violet: col('#7B5CFF'), card: col('#1B1244'), panel: col('#160F3A'),
};
function withAlpha(c: Color, a: number): Color { return new Color(c.r, c.g, c.b, Math.round(255 * Math.max(0, Math.min(1, a)))); }

// ---------------------------------------------------------------- vector art (exact copies of the design SVGs, 100×100 units)
interface Prim {
    k: 'p' | 'l' | 'e' | 'c' | 'r';
    d?: string; x?: number; y?: number; w?: number; h?: number; r?: number; rx?: number; ry?: number;
    f?: string; fa?: number;
    /** stroke colour: undefined = ink, null = no stroke */
    s?: string | null; sw?: number;
}
const P = (d: string, f: string, s?: string | null, sw?: number): Prim => ({ k: 'p', d, f, s, sw });
const Ln = (d: string, s: string, sw = 3): Prim => ({ k: 'l', d, s, sw });
const E = (x: number, y: number, rx: number, ry: number, f: string, s?: string | null): Prim => ({ k: 'e', x, y, rx, ry, f, s });
const Ci = (x: number, y: number, r: number, f: string, s?: string | null): Prim => ({ k: 'c', x, y, r, f, s });
const R = (x: number, y: number, w: number, h: number, r: number, f: string, s?: string | null): Prim => ({ k: 'r', x, y, w, h, r, f, s });

function flame(x: number, y: number, w: number, h: number): Prim[] {
    return [P(`M${x - w} ${y} L${x} ${y + h} L${x + w} ${y} Z`, '#FFD447'),
        P(`M${x - w / 2.5} ${y} L${x} ${y + h * 0.55} L${x + w / 2.5} ${y} Z`, '#FFFFFF', null)];
}
type ShipKind = 'swift' | 'kite' | 'hornet' | 'manta';
const SHIP_KINDS: ShipKind[] = ['swift', 'kite', 'hornet', 'manta'];
interface ShipDef { body: Prim[]; flames: Prim[]; flameTop: number; bullet: string; name: string; }
const SHIPS: Record<ShipKind, ShipDef> = {
    swift: {
        flames: flame(50, 82, 7, 15), flameTop: 82, bullet: '#3EE6F0', name: 'shipSwift',
        body: [P('M50 30 L94 70 L82 78 L50 62 L18 78 L6 70 Z', '#3EE6F0'), Ln('M30 58 L14 70 M70 58 L86 70', '#1C8FA0'),
            P('M50 4 C59 16 61 34 61 56 L58 84 L42 84 L39 56 C39 34 41 16 50 4 Z', '#DDE6F5'),
            E(50, 36, 6, 11, '#7B5CFF'), E(48, 32, 2, 4, '#FFFFFF', null)],
    },
    kite: {
        flames: [...flame(40, 76, 5, 12), ...flame(60, 76, 5, 12)], flameTop: 76, bullet: '#FF8A3D', name: 'shipKite',
        body: [P('M50 6 L96 80 L50 68 L4 80 Z', '#FF8A3D'), Ln('M24 66 L50 30 L76 66', '#C2561C'),
            P('M50 12 L59 68 L50 82 L41 68 Z', '#FFF1DC'), E(50, 44, 5, 10, '#3EE6F0'), E(48.5, 40, 1.6, 3.5, '#FFFFFF', null)],
    },
    hornet: {
        flames: [...flame(22, 80, 6, 13), ...flame(78, 80, 6, 13)], flameTop: 80, bullet: '#FFD447', name: 'shipHornet',
        body: [R(20, 44, 60, 16, 6, '#FFD447'), R(13, 26, 18, 56, 9, '#FFD447'), R(69, 26, 18, 56, 9, '#FFD447'),
            R(13, 46, 18, 6, 0, INK, null), R(13, 58, 18, 6, 0, INK, null), R(69, 46, 18, 6, 0, INK, null), R(69, 58, 18, 6, 0, INK, null),
            P('M50 10 C61 20 63 40 60 70 L40 70 C37 40 39 20 50 10 Z', '#2B2350'), E(50, 34, 6, 10, '#3EE6F0'), E(48, 30, 2, 3.6, '#FFFFFF', null)],
    },
    manta: {
        flames: flame(50, 86, 6, 12), flameTop: 86, bullet: '#FF5FA8', name: 'shipManta',
        body: [P('M50 12 C63 12 72 30 97 54 C82 66 66 60 59 74 L50 90 L41 74 C34 60 18 66 3 54 C28 30 37 12 50 12 Z', '#FF5FA8'),
            Ln('M22 52 C32 46 38 48 42 56 M78 52 C68 46 62 48 58 56', '#B8306F'),
            Ci(28, 56, 3, '#FFF1DC', null), Ci(72, 56, 3, '#FFF1DC', null), E(50, 38, 7, 12, '#3EE6F0'), E(48, 33, 2.2, 4, '#FFFFFF', null)],
    },
};
type EnemyKind = 'scout' | 'gunner' | 'twin' | 'wing' | 'claw' | 'frigate';
type RockKind = 'S' | 'L' | 'I';
const ART: Record<EnemyKind | 'rockS' | 'rockL' | 'rockI', Prim[]> = {
    scout: [R(10, 40, 14, 10, 4, '#2E9E5E'), R(76, 40, 14, 10, 4, '#2E9E5E'), Ci(50, 46, 26, '#4BE38A'),
        Ln('M30 34 C38 26 62 26 70 34', '#2E9E5E'), Ci(50, 52, 11, '#FFFFFF'), Ci(50, 56, 5, INK, null)],
    gunner: [R(45, 72, 10, 18, 3, '#7A1E2B'), P('M50 84 L84 26 L64 34 L50 10 L36 34 L16 26 Z', '#FF4D5E'),
        Ln('M50 22 L50 70', '#B3283A'), E(50, 44, 8, 10, '#FFD447')],
    twin: [Ln('M24 66 L18 88', INK, 11), Ln('M24 66 L18 88', '#5B1C7A', 5), Ln('M76 66 L82 88', INK, 11), Ln('M76 66 L82 88', '#5B1C7A', 5),
        P('M50 80 L94 38 L74 16 L50 30 L26 16 L6 38 Z', '#C04DFF'), Ln('M20 38 L50 56 L80 38', '#7E25B0'),
        Ci(38, 40, 6, '#FFD447'), Ci(62, 40, 6, '#FFD447')],
    wing: [R(4, 42, 92, 14, 6, '#FF9F1C'), R(1, 36, 14, 38, 6, '#8A4B00'), R(85, 36, 14, 38, 6, '#8A4B00'),
        P('M50 92 L62 60 L60 20 L50 8 L40 20 L38 60 Z', '#FFB84D'), Ln('M50 22 L50 80', '#C26A00'), Ci(50, 40, 7, '#FFD447')],
    claw: [P('M34 46 C18 54 10 70 12 92 L26 82 C26 70 32 62 42 56 Z', '#1A8F84'), P('M66 46 C82 54 90 70 88 92 L74 82 C74 70 68 62 58 56 Z', '#1A8F84'),
        Ci(50, 40, 26, '#2EC4B6'), Ln('M30 30 C40 20 60 20 70 30', '#1A8F84'), E(50, 46, 12, 8, '#FFD447'), Ci(50, 47, 3.5, INK, null)],
    frigate: [R(4, 42, 20, 14, 3, '#4A5568'), R(9, 54, 10, 26, 3, '#2D3748'), R(76, 42, 20, 14, 3, '#4A5568'), R(81, 54, 10, 26, 3, '#2D3748'),
        P('M50 94 L72 74 L76 24 L60 6 L40 6 L24 24 L28 74 Z', '#9AA6BC'), R(39, 28, 22, 34, 5, '#5A6578'),
        Ln('M42 38 L58 38 M42 46 L58 46 M42 54 L58 54', '#9AA6BC', 2.5), Ci(50, 17, 4.5, '#FF4D5E'), Ci(50, 76, 4.5, '#FF4D5E')],
    rockS: [P('M34 12 L72 18 L90 50 L70 86 L30 84 L10 52 Z', '#9C7A62'), E(56, 44, 9, 8, '#5C4536'), E(34, 64, 5, 4, '#5C4536', null)],
    rockL: [P('M30 8 L70 10 L94 36 L90 70 L64 94 L28 90 L6 62 L10 26 Z', '#8A6A55'), Ln('M20 30 L40 22', '#B08A6E', 4),
        E(62, 38, 11, 9, '#5C4536'), E(36, 64, 8, 7, '#5C4536'), E(70, 70, 5, 4, '#5C4536', null)],
    rockI: [P('M28 4 L72 6 L96 30 L96 70 L72 96 L28 94 L4 72 L6 28 Z', '#5E6B7D'),
        Ln('M18 34 L36 46 L30 66 M58 18 L54 40 L76 52 L70 78 M40 80 L52 66', '#FF8A3D', 4),
        Ln('M18 34 L36 46 L30 66 M58 18 L54 40 L76 52 L70 78 M40 80 L52 66', '#FFD447', 1.5),
        Ci(22, 22, 3, '#A9B4C6', null), Ci(80, 24, 3, '#A9B4C6', null), Ci(82, 82, 3, '#A9B4C6', null), Ci(20, 80, 3, '#A9B4C6', null)],
};
type ItemKind = 'ammo' | 'shield' | 'heal';
const ITEM_ART: Record<ItemKind, { art: Prim[]; color: string; label: string }> = {
    ammo: {
        color: '#FFD447', label: '+100', art: [R(20, 32, 60, 44, 8, '#FFD447'), Ln('M20 48 L80 48', INK, 5),
            P('M38 16 C44 20 44 24 44 32 L32 32 C32 24 32 20 38 16 Z', '#FF8A3D'), P('M62 16 C68 20 68 24 68 32 L56 32 C56 24 56 20 62 16 Z', '#FF8A3D')],
    },
    shield: { color: '#4BE38A', label: '5s', art: [{ k: 'p', d: 'M50 18 L76 28 L76 48 C76 64 64 74 50 78 C36 74 24 64 24 48 L24 28 Z', f: '#4BE38A', fa: 0.35, s: '#4BE38A', sw: 6 }] },
    heal: {
        color: '#FF5FA8', label: '+50%', art: [P('M50 76 C20 56 16 40 24 30 C32 20 44 24 50 34 C56 24 68 20 76 30 C84 40 80 56 50 76 Z', '#FF5FA8'),
            Ln('M50 40 L50 60 M40 50 L60 50', '#FFFFFF', 6)],
    },
};

/** Draws design SVG primitives (100×100 box, y down) centred on (ox, oy) at `size` U wide. */
function drawPrims(g: Graphics, prims: Prim[], size: number, ox = 0, oy = 0, alpha = 1): void {
    const s = size / 100;
    const X = (x: number) => ox + (x - 50) * s;
    const Y = (y: number) => oy + (50 - y) * s;
    g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    for (const p of prims) {
        const hasStroke = p.s !== null;
        g.lineWidth = (p.sw ?? 3) * s;
        g.strokeColor = col(p.s ?? INK, alpha);
        if (p.f) g.fillColor = col(p.f, (p.fa ?? 1) * alpha);
        if (p.k === 'p' || p.k === 'l') {
            const tk = p.d!.match(/[MLCZ]|-?\d*\.?\d+/g)!;
            let cmd = 'M';
            for (let i = 0; i < tk.length;) {
                const t = tk[i];
                if (t === 'M' || t === 'L' || t === 'C' || t === 'Z') { cmd = t; i++; if (t === 'Z') g.close(); continue; }
                if (cmd === 'C') {
                    g.bezierCurveTo(X(+tk[i]), Y(+tk[i + 1]), X(+tk[i + 2]), Y(+tk[i + 3]), X(+tk[i + 4]), Y(+tk[i + 5])); i += 6;
                } else {
                    if (cmd === 'M') { g.moveTo(X(+tk[i]), Y(+tk[i + 1])); cmd = 'L'; } else g.lineTo(X(+tk[i]), Y(+tk[i + 1]));
                    i += 2;
                }
            }
        } else if (p.k === 'e') g.ellipse(X(p.x!), Y(p.y!), p.rx! * s, p.ry! * s);
        else if (p.k === 'c') g.circle(X(p.x!), Y(p.y!), p.r! * s);
        else {
            const x = X(p.x!), y = Y(p.y! + p.h!), w = p.w! * s, h = p.h! * s;
            if (p.r) g.roundRect(x, y, w, h, p.r * s); else g.rect(x, y, w, h);
        }
        if (p.k !== 'l' && p.f) g.fill();
        if (hasStroke) g.stroke();
    }
}

/**
 * Ship hit shape: circles covering nose, body and both wings (100×100 ship box, y down), shared by the 4 ships
 * (same footprint). Any meteor / enemy touching any part of the ship hurts it, from every direction
 * (user 2026-11-24: small meteors touching a wing did not count when only the cockpit was tested).
 */
const SHIP_HIT: [number, number, number][] = [[50, 24, 9], [50, 46, 12], [50, 70, 12], [30, 64, 10], [70, 64, 10], [15, 70, 7], [85, 70, 7]];

// ---------------------------------------------------------------- rules & difficulty (design "Độ khó & điểm", user 2026-11-24)
const T = {
    tierSec: 40,           // s per tier
    dmg: 50,               // damage of one player bullet
    hitDmg: 50,            // % health lost per hit
    ammoStart: 100, ammoMax: 300, ammoItem: 100,
    fireEvery: 0.25,       // s between shots (4 / s), only with a target ahead
    enemyFireEvery: [1.5, 2.5] as [number, number],   // s between two shots of one enemy plane, random each time (user 2026-11-24)
    bulletSpeed: 900,      // U/s
    eBulletR: 7,           // U
    eBulletSpeed: 260,     // U/s at tier 1
    invulT: 1.5,           // s blinking after a hit
    shipSize: 81,          // U (design 90, user 2026-11-24: 10 % smaller)
    shipTop: 0.65,         // the ship may fly up to 65 % of the screen height (from the bottom)
    shieldT: 5,
    healAmount: 50,
    itemAmmoEvery: 25, itemAmmoLowEvery: 12, ammoLow: 30, itemShieldEvery: 45, itemHealEvery: 50,
    itemSpeed: 110,        // U/s
    dragGain: 1.2,         // ship moves 1.2 × the finger travel
    keySpeed: 380,         // U/s
    levelTextT: 0.7,
    dyingT: 1.3,
    showerEvery: 22, showerWarn: 1.5, showerLen: 4, showerGap: 0.28,
    bonusNoDamage: 5,
    bgFade: 1.5,
};
interface EnemyDef { size: number; hp: number; pts: number; speed: number; fire: number; }
const ENEMY: Record<EnemyKind, EnemyDef> = {
    scout: { size: 58, hp: 50, pts: 1, speed: 150, fire: 0 },
    gunner: { size: 66, hp: 50, pts: 2, speed: 75, fire: 2.5 },
    twin: { size: 90, hp: 100, pts: 3, speed: 70, fire: 3 },
    wing: { size: 84, hp: 100, pts: 4, speed: 100, fire: 2 },
    claw: { size: 78, hp: 100, pts: 4, speed: 150, fire: 1.6 },
    frigate: { size: 92, hp: 100, pts: 5, speed: 110, fire: 0 },
};
/** Meteors: size U, hp, points, seconds to fall one screen height at tier 1 (small fast, iron slow). */
const ROCK: Record<RockKind, { size: number; hp: number; pts: number; fall: number; art: Prim[] }> = {
    S: { size: 40, hp: 50, pts: 1, fall: 2.6, art: ART.rockS },
    L: { size: 78, hp: 200, pts: 2, fall: 4.2, art: ART.rockL },
    I: { size: 104, hp: 500, pts: 6, fall: 6, art: ART.rockI },
};
function enemyWeights(tier: number): [EnemyKind, number][] {
    if (tier <= 1) return [['scout', 1]];
    if (tier === 2) return [['scout', 0.6], ['gunner', 0.4]];
    if (tier === 3) return [['scout', 0.45], ['gunner', 0.55]];
    if (tier === 4) return [['scout', 0.3], ['gunner', 0.35], ['twin', 0.35]];
    if (tier === 5) return [['scout', 0.25], ['gunner', 0.25], ['twin', 0.25], ['wing', 0.25]];
    if (tier === 6) return [['scout', 0.2], ['gunner', 0.2], ['twin', 0.2], ['wing', 0.2], ['claw', 0.2]];
    return [['scout', 0.15], ['gunner', 0.15], ['twin', 0.2], ['wing', 0.17], ['claw', 0.17], ['frigate', 0.16]];
}
/** More large meteors every tier (user 2026-11-24). */
function rockWeights(tier: number): [RockKind, number][] {
    if (tier <= 1) return [['S', 1]];
    if (tier <= 3) { const l = 0.35 + 0.05 * (tier - 2); return [['S', 1 - l], ['L', l]]; }
    const l = Math.min(0.58, 0.38 + 0.04 * (tier - 4));
    return [['S', 1 - l - 0.12], ['L', l], ['I', 0.12]];
}
function pick<K>(w: [K, number][], r: number): K {
    let sum = 0; for (const [, v] of w) sum += v;
    let x = r * sum;
    for (const [k, v] of w) { x -= v; if (x <= 0) return k; }
    return w[w.length - 1][0];
}
/** Movement speed multiplier: +6 % per tier up to tier 7, then +3 % per tier, capped at tier 13 (minute 8). */
function speedMul(tier: number): number {
    const t = Math.min(tier, 13);
    return 1 + 0.06 * (Math.min(t, 7) - 1) + (t > 7 ? 0.03 * (t - 7) : 0);
}
function bulletMul(tier: number): number {
    const t = Math.min(tier, 13);
    return (t >= 7 ? 1.2 : t >= 6 ? 1.1 : 1) * (t > 7 ? 1 + 0.03 * (t - 7) : 1);
}

// ---------------------------------------------------------------- backgrounds (design "4 bối cảnh")
interface Blob { x: number; y: number; rx: number; ry: number; c: string; a: number; }
const BGS: { base: string; blobs: Blob[]; star: string; shooting?: boolean }[] = [
    {
        base: '#160F3A', star: '#FFFFFF', blobs: [{ x: 0.25, y: 0.30, rx: 0.49, ry: 0.28, c: '#FF5FA8', a: 0.55 },
            { x: 0.80, y: 0.65, rx: 0.42, ry: 0.31, c: '#7B5CFF', a: 0.6 }, { x: 0.60, y: 0.15, rx: 0.28, ry: 0.17, c: '#3EE6F0', a: 0.25 }],
    },
    {
        base: '#081A33', star: '#DFF8FF', blobs: [{ x: 0.5, y: 0.45, rx: 0.56, ry: 0.24, c: '#3EE6F0', a: 0.35 },
            { x: 0.15, y: 0.85, rx: 0.35, ry: 0.28, c: '#4D8CFF', a: 0.4 }],
    },
    {
        base: '#1C0D24', star: '#FFF4DE', blobs: [{ x: 0.62, y: 0.28, rx: 0.38, ry: 0.15, c: '#FFB446', a: 0.55 },
            { x: 0.62, y: 0.28, rx: 0.14, ry: 0.08, c: '#FFF0C8', a: 0.95 }, { x: 0.2, y: 0.8, rx: 0.49, ry: 0.35, c: '#FF5F5A', a: 0.35 }],
    },
    {
        base: '#04070F', star: '#E8FFF2', blobs: [{ x: 0.4, y: 0.7, rx: 0.56, ry: 0.15, c: '#4BE38A', a: 0.35 },
            { x: 0.7, y: 0.82, rx: 0.42, ry: 0.13, c: '#3EE6F0', a: 0.3 }],
    },
    {   // Mưa Sao Băng: deep blue night, shooting stars streak across (animated)
        base: '#0A1030', star: '#FFFFFF', shooting: true, blobs: [{ x: 0.3, y: 0.22, rx: 0.6, ry: 0.3, c: '#2E5BFF', a: 0.35 },
            { x: 0.85, y: 0.8, rx: 0.45, ry: 0.3, c: '#7B5CFF', a: 0.25 }],
    },
    {   // Dải Ngân Hà: a diagonal band of milky light full of tiny stars
        base: '#070B1E', star: '#FFF6E8', blobs: [{ x: 0.75, y: 0.2, rx: 0.4, ry: 0.25, c: '#FF5FA8', a: 0.15 }],
    },
    {   // Hành Tinh Đỏ: a huge red planet rising from the bottom right, dusty orange haze
        base: '#1A0A12', star: '#FFE9DE', blobs: [{ x: 0.6, y: 0.95, rx: 0.9, ry: 0.3, c: '#FF6B3D', a: 0.35 },
            { x: 0.2, y: 0.2, rx: 0.45, ry: 0.25, c: '#B83A5E', a: 0.25 }],
    },
];

const STRINGS = {
    vi: {
        gameNo: 'GAME 10', title1: 'BẮN', title2: 'THIÊN HÀ', subtitle: 'Lái phi thuyền · hạ địch · né thiên thạch',
        thisShip: 'Phi thuyền ván này', best: 'Kỷ lục', play: 'CHƠI', howTo: 'CÁCH CHƠI', gotIt: 'HIỂU RỒI',
        shipSwift: 'ÉN BẠC', shipKite: 'CÁNH DIỀU', shipHornet: 'ONG VÀNG', shipManta: 'CÁ ĐUỐI',
        tut1T: 'Kéo để lái', tut1: 'Kéo ngón tay ở bất kỳ đâu. Phi thuyền tự bắn khi có mục tiêu ngay phía trước.',
        tut2T: 'Bắn hạ để ghi điểm', tut2: 'Máy bay địch và thiên thạch. Thiên thạch sắt phải trúng 10 viên mới vỡ.',
        tut3T: 'Máu 2 nấc', tut3: 'Trúng đạn hoặc đâm vào địch mất 50% máu. Hết máu là thua.',
        tut4T: 'Đạn có hạn', tut4: 'Vào ván có 100 viên, kho tối đa 300. Hết đạn thì chỉ né được; nhặt hộp đạn +100.',
        tier: 'BẬC {n}', levelUp: 'LÊN TRÌNH!', noDamage: 'Không mất máu +{n}',
        noAmmo: 'HẾT ĐẠN — NÉ THÔI!', shower: 'MƯA THIÊN THẠCH!', shield: 'KHIÊN {n}s',
        over: 'HẾT VÁN!', newBest: 'KỶ LỤC MỚI!', yourBest: 'Kỷ lục', statTier: 'bậc', statEnemies: 'máy bay địch', statRocks: 'thiên thạch',
        shipUsed: 'Phi thuyền ván này:', rank: 'Hạng tạm thời (3 ngày)', again: 'CHƠI LẠI', toMap: 'VỀ BẢN ĐỒ',
        trialAgain: 'XEM QC CHƠI THỬ THÊM', trialNote: 'Ván chơi thử – không tính hạng', unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        gameNo: 'GAME 10', title1: 'GALAXY', title2: 'SHOOTER', subtitle: 'Fly · blast enemies · dodge meteors',
        thisShip: 'Your ship this round', best: 'Best', play: 'PLAY', howTo: 'HOW TO PLAY', gotIt: 'GOT IT',
        shipSwift: 'SILVER SWIFT', shipKite: 'KITE', shipHornet: 'HORNET', shipManta: 'MANTA',
        tut1T: 'Drag to fly', tut1: 'Drag anywhere on the screen. The ship fires by itself when a target is straight ahead.',
        tut2T: 'Shoot to score', tut2: 'Enemy ships and meteors. An iron meteor takes 10 hits to break.',
        tut3T: '2-notch health', tut3: 'A bullet or a crash costs 50% health. No health left = game over.',
        tut4T: 'Limited ammo', tut4: 'You start with 100 shots, max 300. Out of ammo = dodge only; grab ammo crates (+100).',
        tier: 'TIER {n}', levelUp: 'LEVEL UP!', noDamage: 'No damage +{n}',
        noAmmo: 'OUT OF AMMO — DODGE!', shower: 'METEOR SHOWER!', shield: 'SHIELD {n}s',
        over: 'GAME OVER!', newBest: 'NEW BEST!', yourBest: 'Best', statTier: 'tier', statEnemies: 'enemy ships', statRocks: 'meteors',
        shipUsed: 'Ship this round:', rank: 'Temporary rank (3 days)', again: 'PLAY AGAIN', toMap: 'BACK TO MAP',
        trialAgain: 'WATCH AD, TRY AGAIN', trialNote: 'Trial round – not ranked', unlocked: '{game} unlocked!',
    },
};
const KEY_TUTORIAL = 'tutorialSeen';
const KEY_LAST_SHIP = 'lastShip';
const KEY_LAST_BG = 'lastBg';
const SOUNDS = ['shoot', 'hit', 'boom', 'rock_hit', 'rock_break', 'iron_hit', 'bump', 'hurt', 'die', 'pickup', 'shield', 'heal',
    'empty', 'levelup', 'warn', 'start', 'button'] as const;
type SoundName = typeof SOUNDS[number];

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

/** Drives GalaxyShooter.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game10GalaxyShooterTicker')
export class Game10GalaxyShooterTicker extends Component {
    owner: GalaxyShooter | null = null;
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
type FontKind = 'tk' | 'tx' | 'tb' | 'eb' | 'es' | 'em';   // Tektur Black / ExtraBold / Bold, Exo 2 Bold / SemiBold / Medium
const FONT_FILES: Record<FontKind, string> = {
    tk: 'fonts/Tektur-Black', tx: 'fonts/Tektur-ExtraBold', tb: 'fonts/Tektur-Bold',
    eb: 'fonts/Exo2-Bold', es: 'fonts/Exo2-SemiBold', em: 'fonts/Exo2-Medium',
};
const FONTS: Record<FontKind, TTFFont | null> = { tk: null, tx: null, tb: null, eb: null, es: null, em: null };
const FONT_USERS: { l: Label; k: FontKind }[] = [];
function applyFont(l: Label, k: FontKind): void {
    const f = FONTS[k];
    if (f) { l.useSystemFont = false; l.font = f; l.isBold = false; }
    else {
        l.useSystemFont = true; l.fontFamily = 'Arial'; l.isBold = k !== 'em';   // fallback while loading only
        FONT_USERS.push({ l, k });
    }
}
function makeText(parent: Node, s: string, size: number, c: Color, k: FontKind = 'es', width = 0,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER): Label {
    const n = makeNode('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    applyFont(l, k);
    l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
    l.color = c;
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
/** Title text with dark outline + dark drop shadow (design: text-shadow 0 5px 0 ink). */
function bigText(parent: Node, s: string, size: number, c: Color, x: number, y: number, outline: number, drop: number, k: FontKind = 'tk'): Label {
    if (drop > 0) {
        const sh = makeText(parent, s, size, C.ink, k);
        sh.enableOutline = true; sh.outlineColor = C.ink; sh.outlineWidth = outline;
        sh.node.setPosition(x, y - drop);
    }
    const l = makeText(parent, s, size, c, k);
    l.enableOutline = true; l.outlineColor = C.ink; l.outlineWidth = outline;
    l.node.setPosition(x, y);
    return l;
}
/** Stops every tween on a node tree (before destroying it). */
function killTweens(n: Node): void {
    Tween.stopAllByTarget(n);
    const op = n.getComponent(UIOpacity);
    if (op) Tween.stopAllByTarget(op);
    for (const c of n.children) killTweens(c);
}
const BURST: Record<EnemyKind, string> = {
    scout: '#4BE38A', gunner: '#FF4D5E', twin: '#C04DFF', wing: '#FF9F1C', claw: '#2EC4B6', frigate: '#9AA6BC',
};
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
/** Soft glow = concentric ellipses (approximates the design's radial gradients). */
function glow(g: Graphics, x: number, y: number, rx: number, ry: number, c: string, a: number, steps = 18): void {
    for (let i = 0; i < steps; i++) {
        const k = 1 - i / steps;
        g.fillColor = col(c, Math.round(a / steps * 1.3 * 1000) / 1000);
        g.ellipse(x, y, rx * k, ry * k); g.fill();
    }
}

// ---------------------------------------------------------------- entities
interface Enemy {
    kind: EnemyKind; node: Node; hpG: Graphics | null; x: number; y: number; vx: number; vy: number; r: number;
    hp: number; maxHp: number; fireT: number; t: number; state: number; baseX: number; hoverY: number; shots: number;
}
interface Rock { kind: RockKind; node: Node; hpG: Graphics | null; x: number; y: number; vx: number; vy: number; r: number; hp: number; maxHp: number; spin: number; minFall: number; bumpT: number; }
interface Shot { x: number; y: number; }
interface EShot { x: number; y: number; vx: number; vy: number; }
interface Item { kind: ItemKind; node: Node; x: number; y: number; t: number; taken: boolean; }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; c: Color; len: number; ring: number; }
interface Star { x: number; y: number; r: number; a: number; layer: number; }

type Phase = 'loading' | 'menu' | 'playing' | 'dying' | 'result';

export class GalaxyShooter implements GameModule {
    private readonly U: number;
    private readonly W: number;
    private readonly H: number;
    private readonly ticker: Game10GalaxyShooterTicker;
    private readonly audio: AudioSource;
    private sfxOn: boolean;
    private snd: Partial<Record<SoundName, AudioClip>> = {};
    private readonly startTier: number;
    private readonly startAmmo: number;
    private readonly god: boolean;

    private top = 0; private bottom = 0; private hudY = 0;

    // nodes
    private bgNodes: { n: Node; op: UIOpacity }[] = [];
    private starG!: Graphics;
    private world!: Node;
    private rockLayer!: Node;
    private enemyLayer!: Node;
    private itemLayer!: Node;
    private shotG!: Graphics;
    private eShotG!: Graphics;
    private shipNode!: Node;
    private shipOp!: UIOpacity;
    private shipBody!: Graphics;
    private flameNode!: Node;
    private shieldG!: Graphics;
    private sparkG!: Graphics;
    private popLayer!: Node;
    private hud!: Node;
    private scoreLabel!: Label;
    private tierLabel!: Label;
    private hpG!: Graphics;
    private lastHp = -1;
    private ammoNode!: Node;
    private ammoG!: Graphics;
    private ammoLabel!: Label;
    private ammoMax!: Label;
    private edgeG!: Graphics;
    private banner: Node | null = null;
    private overlay: Node | null = null;

    // state
    private phase: Phase = 'loading';
    private paused = false;
    private time = 0;
    private bgIndex = -1;
    private stars: Star[] = [];
    private shooting: { x: number; y: number; vx: number; vy: number; life: number; max: number; len: number }[] = [];
    private shootT = 0;
    private bgBlock = 0;
    private ship: ShipKind = 'swift';
    private px = 0; private py = 0;
    private prevX = 0; private prevY = 0;     // ship position at the start of the frame (swept collision)
    private hp = 100;
    private ammo = 100;
    private score = 0;
    private tier = 1;
    private playT = 0;
    private phaseT = 0;
    private fireT = 0;
    private invulT = 0;
    private shieldT = 0;
    private flashT = 0;
    private enemyT = 0; private rockT = 0;
    private itemAmmoT = 0; private itemShieldT = 0; private itemHealT = 0;
    private showerT = 0; private showerState = 0; private showerLeft = 0; private showerGapT = 0;
    private noAmmoShown = false;
    private damagedThisTier = false;
    private enemies: Enemy[] = [];
    private rocks: Rock[] = [];
    private shots: Shot[] = [];
    private eShots: EShot[] = [];
    private items: Item[] = [];
    private sparks: Spark[] = [];
    private stats = { kills: 0, rocks: 0, shots: 0, hits: 0, items: 0 };
    private actions = 0;
    private lastOutcome: RoundOutcome | null = null;
    private dragging = false;
    private keys = { l: false, r: false, u: false, d: false };

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        this.U = ctx.width / 390;
        this.W = ctx.width;
        this.H = ctx.height;
        this.startTier = Math.round(devNum('gsTier', 1, 1, 20));
        this.startAmmo = Math.round(devNum('gsAmmo', T.ammoStart, 0, T.ammoMax));
        this.god = devParam('gsGod') === '1' || ctx.info.devMode;
        this.ticker = ctx.root.addComponent(Game10GalaxyShooterTicker);
        this.sfxOn = ctx.audio.sfx;
        this.audio = ctx.root.addComponent(AudioSource);
        this.ticker.owner = this;
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        this.pickShip();
        this.buildScene();
        this.setBackground(this.randomBg(true), true);
    }

    // ---------------------------------------------------------------- GameModule

    start(): void {
        Promise.all([this.loadSounds(), this.loadFonts()]).then(() => {
            for (const { l, k } of FONT_USERS.splice(0)) if (l.isValid) applyFont(l, k);
            if (this.phase === 'loading') this.showMenu();
        });
    }
    pause(): void { this.paused = true; this.dragging = false; }
    resume(): void { this.paused = false; }
    /** "Play again" (pause menu or result screen): a new round with a new random ship. */
    restart(): void { this.paused = false; this.pickShip(); this.setBackground(this.randomBg(true), true); this.startRound(); }
    onAudioChanged(a: AudioState): void {
        this.sfxOn = a.sfx;
        if (!a.sfx) this.audio.stop();
    }
    onLanguageChanged(): void {
        if (this.phase === 'menu') { if (this.overlay?.name === 'howto') this.showHowTo(); else this.showMenu(); }
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
        this.updateHud(true);
    }
    destroy(): void {
        this.ticker.owner = null;
        this.audio.stop();
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        FONT_USERS.length = 0;
    }

    // ---------------------------------------------------------------- setup

    private loadSounds(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        return Promise.all(SOUNDS.map((n) => new Promise<void>((res) => {
            b.load(`sounds/${n}`, AudioClip, (err: Error | null, c: AudioClip) => { if (!err && c) this.snd[n] = c; res(); });
        }))).then(() => undefined);
    }
    private play(name: SoundName, volume = 1): void {
        const c = this.snd[name];
        if (c && this.sfxOn) this.audio.playOneShot(c, Math.max(0, Math.min(1, volume)));
    }
    private loadFonts(): Promise<void> {
        const b = this.ctx.bundle;
        if (!b) return Promise.resolve();
        const kinds = Object.keys(FONT_FILES) as FontKind[];
        return Promise.all(kinds.map((k) => new Promise<void>((res) => {
            b.load(FONT_FILES[k], TTFFont, (err: Error | null, f: TTFFont) => { if (!err && f) FONTS[k] = f; res(); });
        }))).then(() => undefined);
    }

    /** Random ship for the next round, different from the last one. */
    private pickShip(): void {
        const last = this.ctx.storage.get<string>(KEY_LAST_SHIP, '');
        const pool = SHIP_KINDS.filter((k) => k !== last);
        this.ship = pool[Math.floor(Math.random() * pool.length)];
        this.ctx.storage.set(KEY_LAST_SHIP, this.ship);
    }

    private buildScene(): void {
        const { U, W, H } = this;
        const inset = this.ctx.safeInsets;
        this.top = H / 2 - inset.top;
        this.bottom = -H / 2 + inset.bottom;
        this.hudY = this.top - 68 * U;
        const root = this.ctx.root;

        // backgrounds (4, cross-faded) + scrolling star field
        BGS.forEach((b, i) => {
            const n = makeNode('bg' + i, root, W, H);
            const op = n.addComponent(UIOpacity);
            op.opacity = 0;
            this.drawBackground(n, i);
            this.bgNodes.push({ n, op });
        });
        this.starG = makeNode('stars', root, W, H).addComponent(Graphics);
        for (let i = 0; i < 110; i++) {
            const layer = i % 3;
            this.stars.push({
                x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H,
                r: (layer === 2 ? 1.6 : layer === 1 ? 1.1 : 0.8) * U * (Math.random() < 0.1 ? 1.8 : 1),
                a: 0.35 + Math.random() * 0.65, layer,
            });
        }

        this.world = makeNode('world', root, W, H);
        this.itemLayer = makeNode('items', this.world, W, H);
        this.rockLayer = makeNode('rocks', this.world, W, H);
        this.enemyLayer = makeNode('enemies', this.world, W, H);
        this.eShotG = makeNode('eshots', this.world, W, H).addComponent(Graphics);
        this.shotG = makeNode('shots', this.world, W, H).addComponent(Graphics);
        // player ship
        this.shipNode = makeNode('ship', this.world, T.shipSize * U, T.shipSize * U);
        this.shipOp = this.shipNode.addComponent(UIOpacity);
        this.shieldG = makeNode('shield', this.shipNode).addComponent(Graphics);
        const hpNode = makeNode('hp', this.shipNode); hpNode.setPosition(0, -50 * U);
        this.hpG = hpNode.addComponent(Graphics);
        this.flameNode = makeNode('flame', this.shipNode);
        this.shipBody = makeNode('body', this.shipNode).addComponent(Graphics);
        this.shipNode.active = false;
        this.sparkG = makeNode('sparks', this.world, W, H).addComponent(Graphics);
        this.popLayer = makeNode('pops', this.world, W, H);

        // HUD (design): score + tier centre top, 2-notch health bar top right, ammo bottom left
        this.hud = makeNode('hud', root, W, H);
        this.scoreLabel = makeText(this.hud, '0', Math.round(40 * U), C.white, 'tk');
        this.scoreLabel.enableOutline = true; this.scoreLabel.outlineColor = C.ink; this.scoreLabel.outlineWidth = Math.max(1, Math.round(2 * U));
        this.scoreLabel.node.setPosition(0, this.hudY + 6 * U);
        this.tierLabel = makeText(this.hud, '', Math.round(13 * U), C.yellow, 'tb');
        this.tierLabel.node.setPosition(0, this.hudY - 26 * U);
        this.ammoNode = makeNode('ammo', this.hud);
        this.ammoNode.setPosition(W / 2 - 14 * U - 120 * U, this.hudY + 4 * U);
        this.ammoG = this.ammoNode.addComponent(Graphics);
        this.ammoLabel = makeText(this.ammoNode, '', Math.round(22 * U), C.white, 'tk', 0, HorizontalTextAlignment.LEFT);
        this.ammoLabel.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.ammoLabel.node.setPosition(38 * U, 0);
        this.ammoMax = makeText(this.ammoNode, `/ ${T.ammoMax}`, Math.round(12 * U), C.muted, 'es', 0, HorizontalTextAlignment.LEFT);
        this.ammoMax.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        this.ammoLabel.node.on(Node.EventType.SIZE_CHANGED, () => this.drawAmmoPill());
        this.hud.active = false;

        this.edgeG = makeNode('edge', root, W, H).addComponent(Graphics);

        // drag anywhere: the ship follows the finger's travel
        const touch = makeNode('touch', root, W, H);
        touch.setSiblingIndex(this.hud.getSiblingIndex());
        touch.on(Node.EventType.TOUCH_START, () => { this.dragging = true; if (this.phase === 'playing') this.actions++; });
        touch.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            if (!this.dragging || this.paused || this.phase !== 'playing') return;
            const d = e.getUIDelta();
            this.moveShip(d.x * T.dragGain, d.y * T.dragGain);
        });
        const end = () => { this.dragging = false; };
        touch.on(Node.EventType.TOUCH_END, end);
        touch.on(Node.EventType.TOUCH_CANCEL, end);
    }

    private drawBackground(n: Node, i: number): void {
        const { U, W, H } = this;
        const b = BGS[i];
        const g = n.addComponent(Graphics);
        g.fillColor = col(b.base); g.rect(-W / 2, -H / 2, W, H); g.fill();
        // design positions are fractions of a 390×844 screen measured from the top-left
        const X = (f: number) => -W / 2 + f * W, Y = (f: number) => H / 2 - f * H;
        for (const bl of b.blobs) glow(g, X(bl.x), Y(bl.y), bl.rx * W, bl.ry * H, bl.c, bl.a);
        if (i === 0) {          // orange ringed planet on the right
            const r = 0.08 * W, cx = W / 2 - 0.08 * W - r, cy = Y(0.52) - r;
            g.fillColor = col('#FF8A3D'); g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.circle(cx, cy, r); g.fill(); g.stroke();
            g.fillColor = col('#000000', 0.25); g.circle(cx + r * 0.2, cy - r * 0.2, r * 0.8); g.fill();
            const ring = makeNode('ring', n); ring.setPosition(cx, cy); ring.angle = 14;
            const rg = ring.addComponent(Graphics);
            rg.strokeColor = C.yellow; rg.lineWidth = 3 * U; rg.ellipse(0, 0, r * 1.75, r * 0.2); rg.stroke();
        } else if (i === 1) {   // ice moon + belt of ice rocks
            const r = 0.11 * W, cx = X(0.06) + r, cy = Y(0.1) - r;
            g.fillColor = col('#A9E8FF'); g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.circle(cx, cy, r); g.fill(); g.stroke();
            g.fillColor = col('#1E4466', 0.45); g.circle(cx + r * 0.22, cy - r * 0.22, r * 0.78); g.fill();
            let seed = 5;
            const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
            for (let k = 0; k < 20; k++) {
                const w = (14 + rnd() * 14) * U, h = (12 + rnd() * 12) * U;
                g.fillColor = col('#1E4466', 0.85);
                g.roundRect(X(rnd()) - w / 2, Y(0.38 + rnd() * 0.1), w, h, h * 0.4); g.fill();
            }
        } else if (i === 2) {   // spiral galaxy rings
            const ring = makeNode('spiral', n); ring.setPosition(X(0.62), Y(0.28)); ring.angle = 18;
            const rg = ring.addComponent(Graphics);
            rg.lineWidth = 2 * U;
            rg.strokeColor = col('#FFC878', 0.45); rg.ellipse(0, 0, 0.42 * W, 0.1 * H); rg.stroke();
            rg.strokeColor = col('#FFDCA0', 0.6); rg.ellipse(0, 0, 0.32 * W, 0.06 * H); rg.stroke();
        } else if (i === 3) {   // black hole + aurora
            const c = 0.34 * W, cx = X(0.55) + c / 2, cy = Y(0.14) - c / 2;
            const disk = makeNode('disk', n); disk.setPosition(cx, cy - c * 0.05); disk.angle = 12;
            const dg = disk.addComponent(Graphics);
            dg.strokeColor = col('#FFB547', 0.35); dg.lineWidth = 12 * U; dg.ellipse(0, 0, c * 0.95, c * 0.25); dg.stroke();
            dg.strokeColor = col('#FFB547'); dg.lineWidth = 5 * U; dg.ellipse(0, 0, c * 0.95, c * 0.25); dg.stroke();
            glow(g, cx, cy, c * 0.75, c * 0.75, '#FFD447', 0.45);
            g.fillColor = col('#000000'); g.circle(cx, cy, c / 2); g.fill();
            g.strokeColor = C.yellow; g.lineWidth = 4 * U; g.circle(cx, cy, c / 2); g.stroke();
            g.strokeColor = col('#4BE38A', 0.5); g.lineWidth = 6 * U;
            g.moveTo(-W * 0.6, Y(0.66)); g.bezierCurveTo(-W * 0.2, Y(0.6), W * 0.2, Y(0.62), W * 0.6, Y(0.57)); g.stroke();
        } else if (i === 4) {   // shooting stars are drawn every frame (tickShooting); a faint horizon glow at the bottom
            glow(g, 0, -H / 2, W * 0.9, H * 0.12, '#3EE6F0', 0.2);
        } else if (i === 5) {   // milky way band (rotated), dense dust of tiny stars inside it
            const band = makeNode('band', n); band.angle = -32;
            const bg = band.addComponent(Graphics);
            glow(bg, 0, 0, W * 1.1, H * 0.16, '#C9B8FF', 0.35);
            glow(bg, W * 0.1, 0, W * 0.8, H * 0.07, '#FFE6C7', 0.35);
            let seed = 7;
            const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
            for (let k = 0; k < 260; k++) {
                const x = (rnd() - 0.5) * W * 2, y = (rnd() + rnd() + rnd() - 1.5) * H * 0.09;
                bg.fillColor = col('#FFFFFF', 0.25 + rnd() * 0.6); bg.circle(x, y, (0.5 + rnd() * 1.1) * U); bg.fill();
            }
        } else if (i === 6) {   // big red planet, bottom right (dark enough to keep bullets readable)
            const r = 0.85 * W, cx = W * 0.32, cy = -H / 2 - r + 0.42 * W;
            glow(g, cx, cy, r * 1.25, r * 1.25, '#FF6B3D', 0.35);
            g.fillColor = col('#7E2A20'); g.circle(cx, cy, r); g.fill();
            g.fillColor = col('#9A3A26'); g.ellipse(cx - r * 0.1, cy + r * 0.78, r * 0.7, r * 0.08); g.fill();
            g.fillColor = col('#6A2219'); g.ellipse(cx + r * 0.25, cy + r * 0.62, r * 0.45, r * 0.05); g.fill();
            g.fillColor = col('#5A1C15'); g.ellipse(cx - r * 0.45, cy + r * 0.86, r * 0.09, r * 0.035); g.fill();
            g.strokeColor = col('#FF9A6B', 0.8); g.lineWidth = 4 * U; g.circle(cx, cy, r); g.stroke();
            g.fillColor = col('#E8D2C0'); g.strokeColor = C.ink; g.lineWidth = 3 * U;   // small moon
            g.circle(-W * 0.3, H * 0.3, 0.07 * W); g.fill(); g.stroke();
            g.fillColor = col('#B8A090'); g.circle(-W * 0.3 + 0.02 * W, H * 0.3 + 0.015 * W, 0.018 * W); g.fill();
        }
    }

    // ---------------------------------------------------------------- input

    private onKeyDown(e: EventKeyboard): void { this.setKey(e.keyCode, true); }
    private onKeyUp(e: EventKeyboard): void { this.setKey(e.keyCode, false); }
    private setKey(k: KeyCode, down: boolean): void {
        if (k === KeyCode.ARROW_LEFT || k === KeyCode.KEY_A) this.keys.l = down;
        else if (k === KeyCode.ARROW_RIGHT || k === KeyCode.KEY_D) this.keys.r = down;
        else if (k === KeyCode.ARROW_UP || k === KeyCode.KEY_W) this.keys.u = down;
        else if (k === KeyCode.ARROW_DOWN || k === KeyCode.KEY_S) this.keys.d = down;
        else return;
        if (down && this.phase === 'playing') this.actions++;
    }
    private moveShip(dx: number, dy: number): void {
        const { U, W } = this;
        this.px = Math.max(-W / 2 + 24 * U, Math.min(W / 2 - 24 * U, this.px + dx));
        const minY = this.bottom + 62 * U, maxY = this.bottom + (this.top - this.bottom) * T.shipTop;
        this.py = Math.max(minY, Math.min(maxY, this.py + dy));
    }

    // ---------------------------------------------------------------- overlays

    private clearOverlay(): void { if (this.overlay) { killTweens(this.overlay); this.overlay.destroy(); } this.overlay = null; }
    private newOverlay(name: string, dim = 0): { n: Node; g: Graphics } {
        this.clearOverlay();
        const { W, H } = this;
        const n = makeNode(name, this.ctx.root, W, H);
        n.on(Node.EventType.TOUCH_START, () => undefined);
        const g = n.addComponent(Graphics);
        if (dim > 0) { g.fillColor = withAlpha(C.ink, dim); g.rect(-W / 2, -H / 2, W, H); g.fill(); }
        this.overlay = n;
        return { n, g };
    }

    /** Start screen (design "1. Màn bắt đầu"). */
    private showMenu(): void {
        this.phase = 'menu';
        this.hud.active = false;
        this.shipNode.active = false;
        this.edgeG.clear();
        const { U } = this;
        const { n, g } = this.newOverlay('menu');
        const top = this.top;
        // short screens (Preview, small phones): tighter title, the ship block shrinks to fit above the buttons
        const compact = this.H / U < 800;
        makeText(n, this.ctx.t('gameNo'), Math.round(13 * U), C.muted, 'tb').node.setPosition(0, top - (compact ? 78 : 92) * U);
        bigText(n, this.ctx.t('title1'), Math.round(68 * U), C.yellow, 0, top - (compact ? 132 : 152) * U, Math.round(2 * U), 5 * U);
        bigText(n, this.ctx.t('title2'), Math.round(54 * U), C.white, 0, top - (compact ? 190 : 214) * U, Math.round(2 * U), 5 * U);
        const subY = compact ? 232 : 262;
        makeText(n, this.ctx.t('subtitle'), Math.round(16 * U), C.sub, 'es', this.W - 40 * U).node.setPosition(0, top - subY * U);
        const yTop = top - (subY + 20) * U, yBot = this.bottom + 190 * U;
        const k = Math.max(0.6, Math.min(1, (yTop - yBot) / (400 * U)));
        const Yb = (o: number) => yTop - o * k * U;
        // ship on a glowing pad
        const sy = Yb(125);
        glow(g, 0, sy, 100 * U * k, 100 * U * k, '#3EE6F0', 0.35);
        g.fillColor = col('#3EE6F0', 0.15); g.strokeColor = col('#3EE6F0', 0.8); g.lineWidth = 3 * U;
        g.ellipse(0, Yb(210), 90 * U * k, 17 * U * k); g.fill(); g.stroke();
        const shipNode = makeNode('menuShip', n, 160 * U * k, 160 * U * k);
        shipNode.setPosition(0, sy);
        const sg = shipNode.addComponent(Graphics);
        const def = SHIPS[this.ship];
        drawPrims(sg, def.flames, 160 * U * k); drawPrims(sg, def.body, 160 * U * k);
        tween(shipNode).repeatForever(tween(shipNode).by(1.2, { position: new Vec3(0, 8 * U, 0) }, { easing: 'sineInOut' })
            .by(1.2, { position: new Vec3(0, -8 * U, 0) }, { easing: 'sineInOut' })).start();
        makeText(n, this.ctx.t('thisShip'), Math.round(14 * U), C.muted, 'es').node.setPosition(0, Yb(282));
        bigText(n, this.ctx.t(def.name), Math.round(28 * U), col(def.bullet), 0, Yb(312), Math.round(1.5 * U), 3 * U, 'tx');
        // 4 dots: which of the 4 ships
        const di = SHIP_KINDS.indexOf(this.ship);
        for (let i = 0; i < 4; i++) {
            g.fillColor = i === di ? col(def.bullet) : col('#FFFFFF', 0.3);
            g.circle((i - 1.5) * 18 * U, Yb(340), 5 * U); g.fill();
        }
        // best chip
        const best = Math.max(this.ctx.info.bestScore, this.lastOutcome ? this.lastOutcome.best : 0);
        this.chip(n, Yb(376), this.ctx.t('best'), String(best));
        // buttons
        const b1 = this.bottom + 150 * U;
        this.button(n, this.ctx.t('play'), 0, b1, 280 * U, 58 * U, 'primary', () => this.onPlay(), 'play');
        this.button(n, this.ctx.t('howTo'), 0, b1 - 74 * U, 280 * U, 58 * U, 'ghost', () => this.showHowTo(), 'help');
    }

    /** Rounded chip "label value" (value in Tektur, yellow). */
    private chip(parent: Node, y: number, label: string, value: string): void {
        const U = this.U;
        const row = makeNode('chip', parent);
        row.setPosition(0, y);
        const g = row.addComponent(Graphics);
        const a = makeText(row, label, Math.round(14 * U), C.text, 'eb');
        const b = makeText(row, value, Math.round(17 * U), C.yellow, 'tx');
        const lay = () => {
            if (!a.isValid || !b.isValid) return;
            const wa = a.node.getComponent(UITransform)!.width, wb = b.node.getComponent(UITransform)!.width;
            const gap = 8 * U, w = wa + gap + wb + 30 * U, h = 34 * U;
            a.node.setPosition(-w / 2 + 15 * U + wa / 2, 0);
            b.node.setPosition(w / 2 - 15 * U - wb / 2, 0);
            g.clear();
            g.fillColor = withAlpha(C.ink, 0.6); g.strokeColor = col('#FFFFFF', 0.25); g.lineWidth = 2 * U;
            g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke();
        };
        a.node.on(Node.EventType.SIZE_CHANGED, lay); b.node.on(Node.EventType.SIZE_CHANGED, lay); lay();
    }

    private onPlay(): void {
        if (!this.ctx.storage.get<boolean>(KEY_TUTORIAL, false)) { this.showHowTo(); return; }
        this.startRound();
    }

    /** How to play (design "2. Cách chơi"): four cards + GOT IT. */
    private showHowTo(): void {
        this.phase = 'menu';
        const { U, W } = this;
        const { n, g } = this.newOverlay('howto', 0.45);
        bigText(n, this.ctx.t('howTo'), Math.round(36 * U), C.white, 0, this.top - 110 * U, Math.round(1.5 * U), 4 * U);
        // 4 cards fill the space between the title and GOT IT (shorter cards on short screens)
        const gap = 10 * U, yTop = this.top - 150 * U, yBot = this.bottom + 112 * U;
        const cw = W - 40 * U, ch = Math.min(114 * U, (yTop - yBot - 3 * gap) / 4), art = Math.min(92 * U, ch - 16 * U);
        const bodySize = ch < 108 * U ? 12.5 : 13.5;
        let cy = yTop - ch / 2;
        const arts: ((g: Graphics, x: number, y: number) => void)[] = [
            (gg, x, y) => {
                drawPrims(gg, [...SHIPS.swift.flames, ...SHIPS.swift.body], 46 * U, x, y + 6 * U);
                gg.fillColor = C.cyan; gg.roundRect(x - 3 * U, y + 30 * U, 6 * U, 12 * U, 3 * U); gg.fill();
                gg.strokeColor = C.white; gg.lineWidth = 3 * U;
                gg.moveTo(x - 34 * U, y - 34 * U); gg.lineTo(x - 18 * U, y - 34 * U); gg.moveTo(x + 34 * U, y - 34 * U); gg.lineTo(x + 18 * U, y - 34 * U); gg.stroke();
                gg.fillColor = col('#FFFFFF', 0.35); gg.circle(x, y - 34 * U, 8 * U); gg.fill(); gg.stroke();
            },
            (gg, x, y) => {
                drawPrims(gg, ART.scout, 38 * U, x - 22 * U, y + 20 * U); drawPrims(gg, ART.gunner, 40 * U, x + 22 * U, y + 20 * U);
                drawPrims(gg, ART.twin, 40 * U, x - 22 * U, y - 22 * U); drawPrims(gg, ART.rockI, 38 * U, x + 22 * U, y - 22 * U);
            },
            (gg, x, y) => {
                this.drawEBullet(gg, x - 22 * U, y + 26 * U); this.drawEBullet(gg, x + 22 * U, y + 26 * U);
                drawPrims(gg, SHIPS.manta.body, 44 * U, x, y - 6 * U);
                this.drawHpBar(gg, x, y - 38 * U, 60 * U, 50);
            },
            (gg, x, y) => { this.drawItem(gg, 'ammo', x - 18 * U, y + 14 * U, 40 * U); this.drawItem(gg, 'heal', x + 18 * U, y - 16 * U, 40 * U); },
        ];
        for (let i = 0; i < 4; i++) {
            const x0 = -cw / 2;
            g.fillColor = C.ink; g.roundRect(x0, cy - ch / 2 - 5 * U, cw, ch, 16 * U); g.fill();
            g.fillColor = withAlpha(C.panel, 0.92); g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.roundRect(x0, cy - ch / 2, cw, ch, 16 * U); g.fill(); g.stroke();
            g.fillColor = C.ink; g.roundRect(x0 + 11 * U, cy - art / 2, art, art, 12 * U); g.fill();
            const artNode = makeNode('art', n); artNode.setPosition(x0 + 11 * U + art / 2, cy);
            artNode.setScale(art / (92 * U), art / (92 * U), 1);
            arts[i](artNode.addComponent(Graphics), 0, 0);
            const tx = x0 + 11 * U + art + 12 * U, tw = cw - (tx - x0) - 12 * U;
            const title = makeText(n, this.ctx.t(`tut${i + 1}T`), Math.round(17 * U), C.yellow, 'tx', tw, HorizontalTextAlignment.LEFT);
            title.node.setPosition(tx + tw / 2, cy + ch / 2 - 24 * U);
            const body = makeText(n, this.ctx.t(`tut${i + 1}`), Math.round(bodySize * U), C.soft, 'em', tw, HorizontalTextAlignment.LEFT);
            body.verticalAlign = VerticalTextAlignment.TOP;
            body.node.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
            body.node.setPosition(tx + tw / 2, cy + ch / 2 - 37 * U);
            cy -= ch + gap;
        }
        this.button(n, this.ctx.t('gotIt'), 0, this.bottom + 72 * U, 280 * U, 58 * U, 'primary', () => {
            this.ctx.storage.set(KEY_TUTORIAL, true);
            this.startRound();
        }, 'play');
    }

    // ---------------------------------------------------------------- round

    private startRound(): void {
        this.clearOverlay();
        this.clearWorld();
        const { U } = this;
        this.score = 0; this.hp = 100; this.ammo = this.startAmmo;
        this.tier = this.startTier; this.playT = (this.startTier - 1) * T.tierSec;
        this.fireT = 0; this.invulT = 0; this.shieldT = 0; this.flashT = 0;
        this.enemyT = 1.6; this.rockT = 2.2;
        this.itemAmmoT = 0; this.itemShieldT = 0; this.itemHealT = 0;
        this.showerT = 0; this.showerState = 0; this.showerLeft = 0; this.showerGapT = 0;
        this.noAmmoShown = false; this.damagedThisTier = false;
        this.stats = { kills: 0, rocks: 0, shots: 0, hits: 0, items: 0 };
        this.actions = 0;
        this.keys = { l: false, r: false, u: false, d: false };
        this.px = 0; this.py = this.bottom + 130 * U; this.prevX = this.px; this.prevY = this.py;
        this.buildShip();
        this.bgBlock = Math.floor((this.tier - 1) / 2);
        this.shipNode.active = true;
        this.hud.active = true;
        this.updateHud(true);
        this.phase = 'playing';
        this.ctx.roundStarted();
        this.play('start');
    }

    private clearWorld(): void {
        for (const e of this.enemies) { Tween.stopAllByTarget(e.node); e.node.destroy(); }
        for (const r of this.rocks) this.removeRock(r);
        for (const it of this.items) it.node.destroy();
        this.enemies = []; this.rocks = []; this.items = []; this.shots = []; this.eShots = []; this.sparks = [];
        this.banner = null;
        killTweens(this.popLayer);
        this.popLayer.destroyAllChildren();
        this.shotG.clear(); this.eShotG.clear(); this.sparkG.clear(); this.edgeG.clear();
    }

    private buildShip(): void {
        const U = this.U, s = T.shipSize * U, def = SHIPS[this.ship];
        this.shipBody.clear();
        drawPrims(this.shipBody, def.body, s);
        // flames in their own node (scaled for the flicker around the flame's top edge)
        const fy = (50 - def.flameTop) * s / 100;
        this.flameNode.setPosition(0, fy);
        const fg = this.flameNode.getComponent(Graphics) ?? this.flameNode.addComponent(Graphics);
        fg.clear();
        drawPrims(fg, def.flames, s, 0, -fy);
        this.shipOp.opacity = 255;
        this.shieldG.clear();
    }

    /** Random background, never the one showing now (nor the last round's first one, so each round looks fresh). */
    private randomBg(newRound: boolean): number {
        const forced = Math.round(devNum('gsBg', 0, 0, BGS.length));     // dev: ?gsBg=1..7 always starts on that background
        if (newRound && forced > 0) return forced - 1;
        const last = this.ctx.storage.get<number>(KEY_LAST_BG, -1);
        const pool = BGS.map((_, i) => i).filter((i) => (newRound ? i !== last : i !== this.bgIndex));
        const i = pool[Math.floor(Math.random() * pool.length)];
        if (newRound) this.ctx.storage.set(KEY_LAST_BG, i);
        return i;
    }
    private setBackground(i: number, instant = false): void {
        if (i === this.bgIndex && !instant) return;
        this.bgIndex = i;
        this.shooting = [];
        this.bgNodes.forEach((b, k) => {
            Tween.stopAllByTarget(b.op);
            const target = k === i ? 255 : 0;
            if (instant) b.op.opacity = target;
            else tween(b.op).to(T.bgFade, { opacity: target }).start();
        });
    }

    tick(dt: number): void {
        if (this.paused) return;
        this.time += dt;
        this.tickStars(dt);
        switch (this.phase) {
            case 'playing': this.playTick(dt); break;
            case 'dying':
                this.phaseT += dt;
                this.worldTick(dt, false);
                if (this.phaseT >= T.dyingT) this.endRound();
                break;
            default: break;
        }
    }

    private tickStars(dt: number): void {
        const { U, W, H } = this;
        const speed = this.phase === 'playing' || this.phase === 'dying' ? speedMul(this.tier) : 0.5;
        const g = this.starG;
        g.clear();
        const sc = BGS[Math.max(0, this.bgIndex)].star;
        for (const s of this.stars) {
            s.y -= (14 + s.layer * 34) * U * speed * dt;
            if (s.y < -H / 2 - 4) { s.y = H / 2 + 4; s.x = (Math.random() - 0.5) * W; }
            g.fillColor = col(sc, s.a);
            if (s.layer === 2) { g.rect(s.x - s.r / 2, s.y - s.r * 1.5, s.r, s.r * 3); g.fill(); }
            else { g.circle(s.x, s.y, s.r); g.fill(); }
        }
        // "Mưa Sao Băng" background: shooting stars streak diagonally
        if (this.bgIndex >= 0 && BGS[this.bgIndex].shooting) {
            this.shootT -= dt;
            if (this.shootT <= 0) {
                this.shootT = 0.35 + Math.random() * 0.9;
                const v = (700 + Math.random() * 500) * U, a = (200 + Math.random() * 25) * Math.PI / 180;
                this.shooting.push({ x: (Math.random() * 1.2 - 0.1) * W - W / 2 + W * 0.3, y: H / 2 - Math.random() * H * 0.5,
                    vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.6 + Math.random() * 0.5, len: (60 + Math.random() * 80) * U });
            }
        }
        g.lineCap = Graphics.LineCap.ROUND;
        this.shooting = this.shooting.filter((m) => (m.life += dt) < m.max);
        for (const m of this.shooting) {
            m.x += m.vx * dt; m.y += m.vy * dt;
            const k = Math.sin(Math.PI * m.life / m.max), L = Math.hypot(m.vx, m.vy);
            const ux = m.vx / L, uy = m.vy / L;
            for (let j = 0; j < 4; j++) {
                g.strokeColor = col(j === 0 ? '#FFFFFF' : '#9FE8FF', Math.round(k * (1 - j * 0.24) * 20) / 20);
                g.lineWidth = (2.6 - j * 0.5) * U;
                g.moveTo(m.x - ux * m.len * j / 4, m.y - uy * m.len * j / 4);
                g.lineTo(m.x - ux * m.len * (j + 1) / 4, m.y - uy * m.len * (j + 1) / 4); g.stroke();
            }
            g.fillColor = col('#FFFFFF', Math.round(k * 20) / 20); g.circle(m.x, m.y, 2.2 * U); g.fill();
        }
    }

    private playTick(dt: number): void {
        const { U } = this;
        this.playT += dt;
        this.prevX = this.px; this.prevY = this.py;
        // tier
        const tier = this.startTier + Math.floor((this.playT - (this.startTier - 1) * T.tierSec) / T.tierSec);
        if (tier > this.tier) this.levelUp(tier);
        // keyboard movement
        const kx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), ky = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
        if (kx || ky) this.moveShip(kx * T.keySpeed * U * dt, ky * T.keySpeed * U * dt);
        // timers
        this.invulT = Math.max(0, this.invulT - dt);
        if (this.shieldT > 0) { this.shieldT = Math.max(0, this.shieldT - dt); }
        this.flashT = Math.max(0, this.flashT - dt);
        this.fire(dt);
        this.spawn(dt);
        this.worldTick(dt, true);
        this.updateShip();
        this.updateHud(false);
    }

    private levelUp(tier: number): void {
        const U = this.U;
        this.tier = tier;
        if (!this.damagedThisTier) {
            this.addScore(T.bonusNoDamage, 0, this.top - 390 * U, this.ctx.t('noDamage', { n: T.bonusNoDamage }));
        }
        this.damagedThisTier = false;
        const block = Math.floor((tier - 1) / 2);
        if (block !== this.bgBlock) { this.bgBlock = block; this.setBackground(this.randomBg(false)); }
        this.play('levelup');
        // "LÊN TRÌNH!" in yellow: pops in, fades out within 0.7 s; the game keeps running
        const n = makeNode('levelUp', this.popLayer);
        n.setPosition(0, this.top - 280 * U);
        const op = n.addComponent(UIOpacity);
        bigText(n, this.ctx.t('levelUp'), Math.round(62 * U), C.yellow, 0, 0, Math.round(2.5 * U), 5 * U);
        bigText(n, this.ctx.t('tier', { n: tier }), Math.round(18 * U), C.white, 0, -46 * U, Math.round(1.5 * U), 3 * U, 'tx');
        n.setScale(1.3, 1.3, 1);
        tween(n).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        tween(op).delay(T.levelTextT - 0.25).to(0.25, { opacity: 0 }).call(() => n.destroy()).start();
    }

    // ---------------------------------------------------------------- shooting

    private fire(dt: number): void {
        const U = this.U;
        this.fireT = Math.max(0, this.fireT - dt);
        if (this.fireT > 0 || this.phase !== 'playing') return;
        if (!this.targetAhead()) return;
        if (this.ammo <= 0) {
            if (!this.noAmmoShown) { this.noAmmoShown = true; this.showBanner(this.ctx.t('noAmmo'), C.red, 2.5); this.play('empty'); }
            return;
        }
        this.ammo--;
        this.stats.shots++;
        this.fireT = T.fireEvery;
        this.shots.push({ x: this.px, y: this.py + 40 * U });
        this.play('shoot', 0.35);
    }
    private targetAhead(): boolean {
        const U = this.U, lim = this.top - 10 * U;
        for (const e of this.enemies) if (e.y > this.py && e.y < lim + e.r && Math.abs(e.x - this.px) < e.r + 10 * U) return true;
        for (const r of this.rocks) if (r.y > this.py && r.y < lim + r.r && Math.abs(r.x - this.px) < r.r + 10 * U) return true;
        return false;
    }

    // ---------------------------------------------------------------- spawning

    private rnd(a: number, b: number): number { return a + Math.random() * (b - a); }
    private spawn(dt: number): void {
        const { U, W } = this;
        const tier = this.tier;
        // enemies
        this.enemyT -= dt;
        const maxEnemies = Math.min(12, 3 + Math.min(tier, 13) - 1);   // +1 ship on screen per tier
        if (this.enemyT <= 0) {
            this.enemyT = Math.max(0.6, 1.6 - 0.12 * (Math.min(tier, 13) - 1)) * this.rnd(0.8, 1.2);
            if (this.enemies.length < maxEnemies) {
                const kind = pick(enemyWeights(tier), Math.random());
                if (kind === 'gunner' && tier >= 3 && Math.random() < 0.35 && this.enemies.length + 3 <= maxEnemies + 1) {
                    for (const dx of [-100, 0, 100]) this.addEnemy('gunner', dx * U);
                } else this.addEnemy(kind, this.rnd(-W / 2 + 50 * U, W / 2 - 50 * U));
            }
        }
        // meteors
        this.rockT -= dt;
        if (this.rockT <= 0) {
            this.rockT = Math.max(0.75, 2.0 - 0.13 * (Math.min(tier, 13) - 1)) * this.rnd(0.8, 1.2);
            let kind = pick(rockWeights(tier), Math.random());
            if (kind === 'I' && this.rocks.some((r) => r.kind === 'I')) kind = 'L';
            this.addRock(kind, this.rnd(-W / 2 + 30 * U, W / 2 - 30 * U), this.top + ROCK[kind].size * U);
        }
        // meteor shower from tier 6 (warning, then 4 s of meteors)
        if (tier >= 6) {
            this.showerT += dt;
            if (this.showerState === 0 && this.showerT >= T.showerEvery) {
                this.showerState = 1; this.showerT = 0;
                this.showBanner(this.ctx.t('shower'), C.red, T.showerWarn + 0.5); this.play('warn');
            } else if (this.showerState === 1 && this.showerT >= T.showerWarn) {
                this.showerState = 2; this.showerT = 0; this.showerLeft = T.showerLen;
            } else if (this.showerState === 2) {
                this.showerLeft -= dt; this.showerGapT -= dt;
                if (this.showerGapT <= 0) {
                    this.showerGapT = T.showerGap;
                    const k: RockKind = Math.random() < 0.75 ? 'S' : 'L';
                    this.addRock(k, this.rnd(-W / 2 + 20 * U, W / 2 - 20 * U), this.top + ROCK[k].size * U);
                }
                if (this.showerLeft <= 0) { this.showerState = 0; this.showerT = 0; }
            }
        }
        // items fall by themselves (so they can be picked up even with no ammo)
        this.itemAmmoT += dt;
        if (this.tier >= 3) this.itemShieldT += dt;     // shield only from tier 3 (user 2026-11-24)
        if (this.hp < 100) this.itemHealT += dt;
        if (this.itemAmmoT >= (this.ammo < T.ammoLow ? T.itemAmmoLowEvery : T.itemAmmoEvery) && this.ammo < T.ammoMax) {
            this.itemAmmoT = 0; this.addItem('ammo');
        }
        if (this.itemShieldT >= T.itemShieldEvery) { this.itemShieldT = 0; this.addItem('shield'); }
        if (this.itemHealT >= T.itemHealEvery) { this.itemHealT = 0; this.addItem('heal'); }
    }

    private addEnemy(kind: EnemyKind, x: number): void {
        const { U, W } = this;
        const d = ENEMY[kind], size = d.size * U, m = speedMul(this.tier);
        const node = makeNode(kind, this.enemyLayer, size, size);
        drawPrims(node.addComponent(Graphics), ART[kind], size);
        let hpG: Graphics | null = null;
        if (d.hp > T.dmg) { const hn = makeNode('hp', node); hn.setPosition(0, size * 0.5 + 6 * U); hpG = hn.addComponent(Graphics); }
        const e: Enemy = {
            kind, node, hpG, x, y: this.top + size * 0.6, vx: 0, vy: -d.speed * U * m, r: size * 0.42,
            hp: d.hp, maxHp: d.hp, fireT: this.rnd(0.6, 1.4), t: Math.random() * 6, state: 0, baseX: x,
            hoverY: this.top - (this.top - this.bottom) * 0.3, shots: 0,
        };
        if (kind === 'claw') {          // glides in from one side across the upper half
            const fromLeft = Math.random() < 0.5;
            e.x = fromLeft ? -W / 2 - size / 2 : W / 2 + size / 2;
            e.y = this.top - this.rnd(0.15, 0.4) * (this.top - this.bottom);
            e.vx = (fromLeft ? 1 : -1) * d.speed * U * m; e.vy = -18 * U * m;
        }
        if (kind === 'gunner') e.baseX = Math.max(-W / 2 + 70 * U, Math.min(W / 2 - 70 * U, x));
        node.setPosition(e.x, e.y);
        this.drawEnemyHp(e);
        this.enemies.push(e);
    }

    private addRock(kind: RockKind, x: number, y: number, vx?: number, vy?: number): void {
        const { U, H } = this;
        const d = ROCK[kind], size = d.size * U, m = speedMul(this.tier);
        const node = makeNode('rock' + kind, this.rockLayer, size, size);
        drawPrims(node.addComponent(Graphics), d.art, size);
        let hpG: Graphics | null = null;
        if (kind === 'I') { const hn = makeNode('hp', this.rockLayer); hpG = hn.addComponent(Graphics); }
        const fall = H / d.fall * m;
        const r: Rock = {
            kind, node, hpG, x, y, vx: vx ?? this.rnd(-0.15, 0.15) * fall, vy: vy ?? -fall * this.rnd(0.9, 1.1),
            r: size * 0.45, hp: d.hp, maxHp: d.hp, spin: this.rnd(-60, 60), minFall: fall * 0.45, bumpT: 0,
        };
        node.setPosition(x, y);
        node.angle = Math.random() * 360;
        this.rocks.push(r);
        this.drawRockHp(r);
    }

    private addItem(kind: ItemKind): void {
        const { U, W } = this;
        const node = makeNode('item', this.itemLayer, 50 * U, 50 * U);
        this.drawItem(node.addComponent(Graphics), kind, 0, 0, 50 * U);
        const l = makeText(node, ITEM_ART[kind].label, Math.round(11 * U), col(ITEM_ART[kind].color), 'tx');
        l.node.setPosition(0, -32 * U);
        const x = this.rnd(-W / 2 + 40 * U, W / 2 - 40 * U);
        const it: Item = { kind, node, x, y: this.top + 30 * U, t: Math.random() * 6, taken: false };
        node.setPosition(it.x, it.y);
        this.items.push(it);
    }

    // ---------------------------------------------------------------- simulation

    private worldTick(dt: number, alive: boolean): void {
        const { U, W, H } = this;
        const tier = this.tier, bm = bulletMul(tier);
        // player shots
        for (const s of this.shots) s.y += T.bulletSpeed * U * dt;
        this.shots = this.shots.filter((s) => s.y < H / 2 + 20 * U);
        // enemies
        for (const e of this.enemies) {
            e.t += dt;
            const d = ENEMY[e.kind];
            if (e.kind === 'scout') e.x = e.baseX + Math.sin(e.t * 2.4) * 16 * U;
            else if (e.kind === 'gunner') e.x = e.baseX + Math.sin(e.t * 1.6) * 60 * U;
            else if (e.kind === 'frigate') {
                if (e.state === 0 && e.y <= e.hoverY) { e.state = 1; e.vy = 0; e.fireT = 0.5; e.t = 0; }
                else if (e.state === 1 && e.t >= 2) { e.state = 2; e.vy = -160 * U * speedMul(tier); }
            }
            e.x += e.vx * dt; e.y += e.vy * dt;
            e.node.setPosition(e.x, e.y);
            // shooting (only on screen and above the ship)
            const canFire = alive && e.y < this.top - 30 * U && e.y > this.py + 60 * U;
            if (e.kind === 'frigate') {
                if (e.state === 1 && canFire) {
                    e.fireT -= dt;
                    if (e.fireT <= 0 && e.shots < 2) { e.shots++; e.fireT = 0.8; this.enemyFire(e, bm); }
                }
            } else if (d.fire > 0 && canFire) {
                e.fireT -= dt;
                if (e.fireT <= 0) {
                    e.fireT = this.rnd(T.enemyFireEvery[0], T.enemyFireEvery[1]);   // user 2026-11-24: 1.5–2.5 s, random
                    this.enemyFire(e, bm);
                }
            }
        }
        this.enemies = this.enemies.filter((e) => {
            const out = e.y < -H / 2 - 80 * U || e.x < -W / 2 - 120 * U || e.x > W / 2 + 120 * U;
            if (out) e.node.destroy();
            return !out;
        });
        // meteors
        for (const r of this.rocks) {
            r.x += r.vx * dt; r.y += r.vy * dt;
            r.bumpT = Math.max(0, r.bumpT - dt);
            r.node.setPosition(r.x, r.y);
            r.node.angle += r.spin * dt;
            if (r.hpG) r.hpG.node.setPosition(r.x, r.y + r.r + 14 * U);
        }
        if (tier >= 5) this.rockCollisions();
        this.rocks = this.rocks.filter((r) => {
            const out = r.y < -H / 2 - r.r * 2 || r.x < -W / 2 - r.r * 3 || r.x > W / 2 + r.r * 3;
            if (out) this.removeRock(r);
            return !out;
        });
        // enemy shots
        for (const s of this.eShots) { s.x += s.vx * dt; s.y += s.vy * dt; }
        this.eShots = this.eShots.filter((s) => s.y > -H / 2 - 20 * U && s.y < H / 2 + 20 * U && Math.abs(s.x) < W / 2 + 20 * U);
        // items
        for (const it of this.items) {
            it.t += dt;
            it.y -= T.itemSpeed * U * dt;
            it.node.setPosition(it.x + Math.sin(it.t * 2) * 12 * U, it.y);
        }
        this.items = this.items.filter((it) => { const out = it.y < -H / 2 - 40 * U; if (out) it.node.destroy(); return !out; });

        this.hitsByPlayerShots();
        if (alive) this.hitsOnPlayer();
        this.tickSparks(dt);
        this.drawShots();
    }

    private enemyFire(e: Enemy, bm: number): void {
        const U = this.U, v = T.eBulletSpeed * U * bm;
        const size = ENEMY[e.kind].size * U, gy = e.y - size * 0.4;
        if (e.kind === 'gunner') this.eShots.push({ x: e.x, y: gy, vx: 0, vy: -v });
        else if (e.kind === 'twin') {
            const a = 16 * Math.PI / 180;
            this.eShots.push({ x: e.x - size * 0.3, y: gy, vx: -Math.sin(a) * v, vy: -Math.cos(a) * v });
            this.eShots.push({ x: e.x + size * 0.3, y: gy, vx: Math.sin(a) * v, vy: -Math.cos(a) * v });
        } else {        // wing, claw, frigate: one bullet from each side gun
            const o = size * 0.42;
            this.eShots.push({ x: e.x - o, y: gy, vx: 0, vy: -v });
            this.eShots.push({ x: e.x + o, y: gy, vx: 0, vy: -v });
        }
    }

    /** Tier 5+: meteors bounce off each other; tier 6+: a small one hitting a large one splits it in two. */
    private rockCollisions(): void {
        const list = this.rocks;
        const split: Rock[] = [];
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const a = list[i], b = list[j];
                if (a.hp <= 0 || b.hp <= 0) continue;
                const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy), min = a.r + b.r;
                if (dist >= min || dist < 0.001) continue;
                const nx = dx / dist, ny = dy / dist;
                const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                // push apart
                const push = (min - dist) / 2;
                a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
                if (rv >= 0) continue;     // already separating
                const small = a.kind === 'S' ? a : b.kind === 'S' ? b : null;
                const large = a.kind === 'L' ? a : b.kind === 'L' ? b : null;
                if (this.tier >= 6 && small && large && small !== large) {
                    // small deflects (reflect its velocity on the contact normal), large splits
                    const sx = small === a ? -nx : nx, sy = small === a ? -ny : ny;
                    const dot = small.vx * sx + small.vy * sy;
                    if (dot < 0) { small.vx -= 2 * dot * sx; small.vy -= 2 * dot * sy; }
                    small.vy = Math.min(small.vy, -small.minFall);
                    split.push(large);
                    continue;
                }
                // mass ~ area; iron is (almost) immovable
                const ma = a.kind === 'I' ? 1e6 : a.r * a.r, mb = b.kind === 'I' ? 1e6 : b.r * b.r;
                const jImp = -(1 + 0.8) * rv / (1 / ma + 1 / mb);
                a.vx -= jImp / ma * nx; a.vy -= jImp / ma * ny;
                b.vx += jImp / mb * nx; b.vy += jImp / mb * ny;
                for (const r of [a, b]) r.vy = Math.min(r.vy, -r.minFall);   // keep falling
                if (a.bumpT <= 0 && b.bumpT <= 0) { this.play('bump', 0.6); a.bumpT = b.bumpT = 0.3; }
                this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, 6, '#FFD447', 0.6);
            }
        }
        for (const L of split) if (L.hp > 0) { this.splitLarge(L); this.play('rock_break', 0.8); }
    }

    private splitLarge(L: Rock): void {
        const U = this.U;
        L.hp = 0;
        this.burst(L.x, L.y, 14, '#C9A27E');
        this.addRock('S', L.x - 16 * U, L.y, L.vx - 70 * U, L.vy * 1.15);
        this.addRock('S', L.x + 16 * U, L.y, L.vx + 70 * U, L.vy * 1.15);
        this.removeRock(L);
        this.rocks = this.rocks.filter((r) => r !== L);
    }
    private removeRock(r: Rock): void { Tween.stopAllByTarget(r.node); r.node.destroy(); r.hpG?.node.destroy(); }

    private hitsByPlayerShots(): void {
        const U = this.U;
        const keep: Shot[] = [];
        for (const s of this.shots) {
            let used = false;
            for (const e of this.enemies) {
                if (e.hp <= 0 || Math.abs(s.x - e.x) > e.r || Math.abs(s.y - e.y) > e.r + 8 * U) continue;
                used = true;
                e.hp -= T.dmg;
                this.burst(s.x, s.y + 6 * U, 4, '#FFFFFF', 0.5);
                if (e.hp <= 0) this.killEnemy(e, true);
                else { this.play('hit', 0.7); this.drawEnemyHp(e); this.pulse(e.node); }
                break;
            }
            if (!used) for (const r of this.rocks) {
                if (r.hp <= 0 || Math.hypot(s.x - r.x, s.y - r.y) > r.r + 4 * U) continue;
                used = true;
                r.hp -= T.dmg;
                this.burst(s.x, s.y + 6 * U, 4, r.kind === 'I' ? '#FF8A3D' : '#C9A27E', 0.5);
                if (r.hp <= 0) this.breakRock(r, true);
                else { this.play(r.kind === 'I' ? 'iron_hit' : 'rock_hit', 0.7); this.drawRockHp(r); this.pulse(r.node); }
                break;
            }
            if (!used) keep.push(s);
        }
        this.shots = keep;
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        this.rocks = this.rocks.filter((r) => r.hp > 0);
    }

    private killEnemy(e: Enemy, scored: boolean): void {
        e.hp = 0;
        const d = ENEMY[e.kind];
        this.burst(e.x, e.y, 16, BURST[e.kind]);
        this.play('boom', 0.9);
        if (scored) { this.stats.kills++; this.addScore(d.pts, e.x, e.y); }
        Tween.stopAllByTarget(e.node);
        e.node.destroy();
    }
    private breakRock(r: Rock, scored: boolean, split = true): void {
        r.hp = 0;
        const d = ROCK[r.kind];
        this.burst(r.x, r.y, r.kind === 'S' ? 10 : 18, r.kind === 'I' ? '#FF8A3D' : '#C9A27E');
        this.play('rock_break', r.kind === 'S' ? 0.6 : 1);
        if (scored) { this.stats.rocks++; this.addScore(d.pts, r.x, r.y); }
        if (r.kind === 'L' && split) {
            const U = this.U;
            this.addRock('S', r.x - 14 * U, r.y, r.vx - 60 * U, r.vy * 1.1);
            this.addRock('S', r.x + 14 * U, r.y, r.vx + 60 * U, r.vy * 1.1);
        }
        this.removeRock(r);
    }

    /** Does a circle (x, y, r) touch the ship placed at (sx, sy)? */
    private touchesShip(sx: number, sy: number, x: number, y: number, r: number): boolean {
        const k = T.shipSize * this.U / 100;
        for (const [cx, cy, cr] of SHIP_HIT) {
            const dx = x - (sx + (cx - 50) * k), dy = y - (sy + (50 - cy) * k), rr = cr * k + r;
            if (dx * dx + dy * dy < rr * rr) return true;
        }
        return false;
    }
    /** Ship positions to test this frame: from where it was to where it is now, every 8 U (a fast drag cannot skip a meteor). */
    private shipPath(): { x: number; y: number }[] {
        const dx = this.px - this.prevX, dy = this.py - this.prevY;
        const n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(dx, dy) / (8 * this.U))));
        const out: { x: number; y: number }[] = [];
        for (let i = 1; i <= n; i++) out.push({ x: this.prevX + dx * i / n, y: this.prevY + dy * i / n });
        return out;
    }

    private hitsOnPlayer(): void {
        const U = this.U, px = this.px, py = this.py;
        const shielded = this.shieldT > 0;
        const path = this.shipPath();
        const touches = (x: number, y: number, r: number) => path.some((p) => this.touchesShip(p.x, p.y, x, y, r));
        // items
        for (const it of this.items) {
            if (it.taken || Math.hypot(it.node.position.x - px, it.y - py) > 40 * U) continue;
            this.takeItem(it);
        }
        this.items = this.items.filter((it) => !it.taken);
        // enemy bullets: any part of the ship (bullet radius a bit forgiving)
        const shieldR = 58 * U;
        this.eShots = this.eShots.filter((s) => {
            if (shielded && Math.hypot(s.x - px, s.y - py) < shieldR) { this.burst(s.x, s.y, 5, '#4BE38A', 0.5); return false; }
            if (touches(s.x, s.y, T.eBulletR * U * 0.8)) { this.damage(); return false; }
            return true;
        });
        if (shielded) return;
        // bodies: enemy ships and meteors of every size, from above, from the side or from below
        for (const e of this.enemies) {
            if (e.hp > 0 && touches(e.x, e.y, e.r * 0.85)) {
                if (this.damage()) this.killEnemy(e, false);
            }
        }
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        for (const r of this.rocks) {
            if (r.hp > 0 && touches(r.x, r.y, r.r * 0.9)) {
                // a large meteor that hits the ship shatters completely (no small pieces spawned on top of the ship)
                if (this.damage() && r.kind !== 'I') this.breakRock(r, false, false);
            }
        }
        this.rocks = this.rocks.filter((r) => r.hp > 0);
    }

    /** -50 % health. Returns false while blinking (no damage). */
    private damage(): boolean {
        if (this.invulT > 0 || this.shieldT > 0 || this.phase !== 'playing') return false;
        if (this.god) { this.invulT = T.invulT; return true; }
        this.hp = Math.max(0, this.hp - T.hitDmg);
        this.stats.hits++;
        this.damagedThisTier = true;
        this.invulT = T.invulT;
        this.flashT = 0.35;
        this.burst(this.px, this.py, 10, '#FF4D5E');
        if (this.hp <= 0) this.die();
        else this.play('hurt');
        return true;
    }

    private die(): void {
        this.phase = 'dying';
        this.phaseT = 0;
        this.play('die');
        this.burst(this.px, this.py, 28, SHIPS[this.ship].bullet, 1.6);
        this.burst(this.px, this.py, 18, '#FFD447', 1.2);
        this.shipNode.active = false;
        if (this.banner) { killTweens(this.banner); this.banner.destroy(); this.banner = null; }
        this.updateHud(true);
    }

    private takeItem(it: Item): void {
        const U = this.U;
        it.taken = true;
        this.stats.items++;
        if (it.kind === 'ammo') {
            this.ammo = Math.min(T.ammoMax, this.ammo + T.ammoItem);
            this.noAmmoShown = false;
            if (this.banner?.name === 'banner-noAmmo') { killTweens(this.banner); this.banner.destroy(); this.banner = null; }
            this.play('pickup');
        } else if (it.kind === 'shield') { this.shieldT = T.shieldT; this.play('shield'); }
        else { this.hp = Math.min(100, this.hp + T.healAmount); this.play('heal'); }
        this.popText(ITEM_ART[it.kind].label, it.x, it.y + 20 * U, col(ITEM_ART[it.kind].color));
        it.node.destroy();
    }

    // ---------------------------------------------------------------- drawing

    private updateShip(): void {
        const U = this.U;
        this.shipNode.setPosition(this.px, this.py);
        this.flameNode.setScale(1, 0.85 + 0.25 * Math.abs(Math.sin(this.time * 31)), 1);
        this.shipOp.opacity = this.invulT > 0 && this.shieldT <= 0 ? (Math.floor(this.time * 14) % 2 ? 90 : 255) : 255;
        const g = this.shieldG;
        g.clear();
        if (this.shieldT > 0) {
            const blink = this.shieldT < 1.2 && Math.floor(this.time * 10) % 2 === 0;
            const a = blink ? 0.35 : 1;
            glow(g, 0, 0, 66 * U, 66 * U, '#4BE38A', 0.3 * a, 5);
            g.fillColor = col('#4BE38A', 0.14 * a); g.strokeColor = col('#4BE38A', a); g.lineWidth = 4 * U;
            g.circle(0, 0, 58 * U); g.fill(); g.stroke();
            // timer bar under the health bar
            g.fillColor = col('#FFFFFF', 0.2); g.roundRect(-30 * U, -66 * U, 60 * U, 5 * U, 2.5 * U); g.fill();
            g.fillColor = C.green; g.roundRect(-30 * U, -66 * U, 60 * U * (this.shieldT / T.shieldT), 5 * U, 2.5 * U); g.fill();
        }
    }

    private drawShots(): void {
        const U = this.U, g = this.shotG, c = SHIPS[this.ship].bullet;
        g.clear();
        for (const s of this.shots) {
            g.fillColor = col(c, 0.35); g.roundRect(s.x - 6 * U, s.y - 12 * U, 12 * U, 24 * U, 6 * U); g.fill();
            g.fillColor = col(c); g.roundRect(s.x - 3 * U, s.y - 9 * U, 6 * U, 18 * U, 3 * U); g.fill();
        }
        const eg = this.eShotG;
        eg.clear();
        for (const s of this.eShots) this.drawEBullet(eg, s.x, s.y);
    }
    /** Enemy bullet: red round with white rim and glow (never confused with the player's long shots). */
    private drawEBullet(g: Graphics, x: number, y: number): void {
        const U = this.U, r = T.eBulletR * U;
        g.fillColor = col('#FF4D5E', 0.3); g.circle(x, y, r * 2); g.fill();
        g.fillColor = col('#FF4D5E'); g.strokeColor = C.white; g.lineWidth = 2.5 * U;
        g.circle(x, y, r); g.fill(); g.stroke();
    }
    private drawItem(g: Graphics, kind: ItemKind, x: number, y: number, s: number): void {
        const it = ITEM_ART[kind], r = s / 2;
        glow(g, x, y, r * 1.35, r * 1.35, it.color, 0.45, 5);
        g.fillColor = col(it.color, 0.2); g.strokeColor = col(it.color); g.lineWidth = s * 0.06;
        g.circle(x, y, r); g.fill(); g.stroke();
        drawPrims(g, it.art, s * 0.9, x, y);
    }
    private drawHpBar(g: Graphics, x: number, y: number, w: number, pct: number): void {
        const U = this.U, h = 16 * U * (w / (112 * U));
        g.fillColor = withAlpha(C.ink, 0.75); g.strokeColor = C.white; g.lineWidth = 2.5 * U * (w / (112 * U));
        g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.stroke();
        const pad = 3 * U * (w / (112 * U)), sw = (w - pad * 3) / 2;
        for (let i = 0; i < 2; i++) {
            const on = pct >= (i + 1) * 50;
            g.fillColor = on ? (pct > 50 ? C.green : C.red) : col('#FFFFFF', 0.12);
            g.roundRect(x - w / 2 + pad + i * (sw + pad), y - h / 2 + pad, sw, h - pad * 2, Math.max(1, (h - pad * 2) / 3)); g.fill();
        }
    }
    private drawEnemyHp(e: Enemy): void {
        if (!e.hpG) return;
        const U = this.U, g = e.hpG, segs = e.maxHp / T.dmg, on = Math.max(0, Math.ceil(e.hp / T.dmg)), w = 44 * U, h = 7 * U;
        g.clear();
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2, w, h, 3 * U); g.fill();
        const pad = 1.5 * U, sw = (w - pad * (segs + 1)) / segs;
        for (let i = 0; i < segs; i++) {
            g.fillColor = i < on ? C.red : col('#FFFFFF', 0.2);
            g.roundRect(-w / 2 + pad + i * (sw + pad), -h / 2 + pad, sw, h - pad * 2, 1.5 * U); g.fill();
        }
    }
    /** Iron meteor: 10-notch counter under it (not rotating with the meteor). */
    private drawRockHp(r: Rock): void {
        if (!r.hpG) return;
        const U = this.U, g = r.hpG, segs = r.maxHp / T.dmg, on = Math.max(0, Math.ceil(r.hp / T.dmg)), w = 88 * U, h = 7 * U;
        g.clear();
        if (on >= segs) return;
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2, w, h, 3 * U); g.fill();
        const pad = 1.5 * U, sw = (w - pad * (segs + 1)) / segs;
        for (let i = 0; i < segs; i++) {
            g.fillColor = i < on ? C.orange : col('#FFFFFF', 0.2);
            g.rect(-w / 2 + pad + i * (sw + pad), -h / 2 + pad, sw, h - pad * 2); g.fill();
        }
    }
    private pulse(n: Node): void {
        Tween.stopAllByTarget(n);
        n.setScale(1.12, 1.12, 1);
        tween(n).to(0.1, { scale: new Vec3(1, 1, 1) }).start();
    }

    private burst(x: number, y: number, count: number, c: string, scale = 1): void {
        const U = this.U, cc = col(c), cw = C.white;
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 220) * U * scale;
            this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.35 + Math.random() * 0.3, c: i % 3 === 0 ? cw : cc, len: (6 + Math.random() * 8) * U * scale, ring: 0 });
        }
        if (count >= 10) this.sparks.push({ x, y, vx: 0, vy: 0, life: 0, max: 0.4, c: cc, len: 0, ring: 30 * U * scale });
        if (this.sparks.length > 400) this.sparks.splice(0, this.sparks.length - 400);
    }
    private tickSparks(dt: number): void {
        const g = this.sparkG, U = this.U;
        g.clear();
        g.lineCap = Graphics.LineCap.ROUND;
        this.sparks = this.sparks.filter((s) => (s.life += dt) < s.max);
        for (const s of this.sparks) {
            const k = 1 - s.life / s.max;
            if (s.ring > 0) {
                g.strokeColor = withAlpha(s.c, 0.7 * k); g.lineWidth = 3 * U;
                g.circle(s.x, s.y, s.ring * (0.3 + (1 - k) * 1.2)); g.stroke();
                continue;
            }
            s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.92; s.vy *= 0.92;
            const L = Math.hypot(s.vx, s.vy) || 1;
            g.strokeColor = withAlpha(s.c, k); g.lineWidth = 4 * U * k + 1;
            g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx / L * s.len * k, s.y - s.vy / L * s.len * k); g.stroke();
        }
    }

    private addScore(pts: number, x: number, y: number, text?: string): void {
        this.score += pts;
        this.popText(text ?? `+${pts}`, x, y, C.yellow);
    }
    private popText(s: string, x: number, y: number, c: Color): void {
        const U = this.U;
        if (this.popLayer.children.length > 14) { const old = this.popLayer.children[0]; if (old !== this.banner) { killTweens(old); old.destroy(); } }
        const l = makeText(this.popLayer, s, Math.round(20 * U), c, 'tx');
        l.enableOutline = true; l.outlineColor = C.ink; l.outlineWidth = Math.max(1, Math.round(2 * U));
        l.node.setPosition(Math.max(-this.W / 2 + 40 * U, Math.min(this.W / 2 - 40 * U, x)), y + 20 * U);
        const op = l.node.addComponent(UIOpacity);
        tween(l.node).by(0.7, { position: new Vec3(0, 40 * U, 0) }).start();
        tween(op).delay(0.4).to(0.3, { opacity: 0 }).call(() => l.node.destroy()).start();
    }

    /** Red banner with a warning triangle (design: "HẾT ĐẠN — NÉ THÔI!", "MƯA THIÊN THẠCH!"). */
    private showBanner(s: string, c: Color, seconds: number): void {
        const U = this.U;
        if (this.banner) { killTweens(this.banner); this.banner.destroy(); }
        const n = makeNode(s === this.ctx.t('noAmmo') ? 'banner-noAmmo' : 'banner', this.popLayer);
        n.setPosition(0, this.top - 136 * U);
        const g = n.addComponent(Graphics);
        const l = makeText(n, s, Math.round(15 * U), C.white, 'tx');
        const draw = () => {
            if (!l.isValid) return;
            const tw = l.node.getComponent(UITransform)!.width, w = tw + 60 * U, h = 34 * U;
            l.node.setPosition(13 * U, 0);
            g.clear();
            g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2 - 4 * U, w, h, 12 * U); g.fill();
            g.fillColor = c; g.strokeColor = C.ink; g.lineWidth = 3 * U;
            g.roundRect(-w / 2, -h / 2, w, h, 12 * U); g.fill(); g.stroke();
            const tx = 13 * U - tw / 2 - 16 * U;
            g.fillColor = C.yellow; g.lineWidth = 2 * U;
            g.moveTo(tx, 9 * U); g.lineTo(tx + 10 * U, -8 * U); g.lineTo(tx - 10 * U, -8 * U); g.close(); g.fill(); g.stroke();
            g.strokeColor = C.ink; g.lineWidth = 2.6 * U; g.moveTo(tx, 3 * U); g.lineTo(tx, -2 * U); g.stroke();
            g.fillColor = C.ink; g.circle(tx, -5 * U, 1.3 * U); g.fill();
        };
        l.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
        const op = n.addComponent(UIOpacity);
        tween(op).delay(seconds).to(0.3, { opacity: 0 }).call(() => { if (this.banner === n) this.banner = null; n.destroy(); }).start();
        this.banner = n;
    }

    private drawAmmoPill(): void {
        const U = this.U, g = this.ammoG;
        const c = this.ammo >= T.ammoLow ? C.white : this.ammo > 0 ? C.orange : C.red;
        const tw = this.ammoLabel.node.getComponent(UITransform)!.width;
        this.ammoMax.node.setPosition(38 * U + tw + 6 * U, -2 * U);
        const mw = this.ammoMax.node.getComponent(UITransform)!.width;
        const w = 38 * U + tw + 6 * U + mw + 12 * U, h = 36 * U;
        this.ammoNode.setPosition(this.W / 2 - 14 * U - w, this.hudY + 4 * U);
        g.clear();
        g.fillColor = withAlpha(C.ink, 0.7); g.strokeColor = c; g.lineWidth = 2 * U;
        g.roundRect(0, -h / 2, w, h, 12 * U); g.fill(); g.stroke();
        // bullet icon (design)
        drawPrims(g, [P('M50 4 C79 22 86 40 86 56 L86 92 L14 92 L14 56 C14 40 21 22 50 4 Z', '#FFD447', INK, 9), Ln('M14 70 L86 70', INK, 9)], 22 * U, 22 * U, 0);
    }

    private updateHud(force: boolean): void {
        if (!this.hud.active) return;
        const U = this.U;
        const sc = String(this.score);
        if (this.scoreLabel.string !== sc) this.scoreLabel.string = sc;
        const tl = this.ctx.t('tier', { n: this.tier });
        if (this.tierLabel.string !== tl) this.tierLabel.string = tl;
        if (force || this.lastHp !== this.hp) {        // small 2-notch bar right under the ship's tail
            this.lastHp = this.hp;
            this.hpG.clear();
            this.drawHpBar(this.hpG, 0, 0, 46 * U, this.hp);
        }
        const al = String(this.ammo);
        const ac = this.ammo >= T.ammoLow ? C.white : this.ammo > 0 ? C.orange : C.red;
        if (force || this.ammoLabel.string !== al || !this.ammoLabel.color.equals(ac)) {
            this.ammoLabel.string = al;
            this.ammoLabel.color = ac;
            this.drawAmmoPill();
        }
        // red screen edge: flash on a hit, pulsing while at 50 % health
        const { W, H } = this;
        this.edgeG.clear();
        const low = this.hp > 0 && this.hp <= 50 && this.phase === 'playing';
        if (this.flashT > 0 || low) {
            const a = this.flashT > 0 ? 0.8 : 0.35 + 0.25 * Math.sin(this.time * 6);
            this.edgeG.strokeColor = withAlpha(C.red, a); this.edgeG.lineWidth = 6 * U;
            this.edgeG.rect(-W / 2 + 3 * U, -H / 2 + 3 * U, W - 6 * U, H - 6 * U); this.edgeG.stroke();
        }
    }

    // ---------------------------------------------------------------- end

    private endRound(): void {
        this.phase = 'result';
        this.edgeG.clear();
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round((this.playT - (this.startTier - 1) * T.tierSec) * 1000),
            actions: this.actions,
            extra: {
                tier: this.tier, kills: this.stats.kills, rocks: this.stats.rocks, shots: this.stats.shots,
                hits: this.stats.hits, items: this.stats.items, ship: SHIP_KINDS.indexOf(this.ship),
            },
        });
        this.showResult(outcome);
    }

    /** Result (design "7. Kết quả", common layout): GAME OVER, score, new best, stats, best, unlock progress, rank, buttons. */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.hud.active = false;
        this.edgeG.clear();
        const { U, W } = this;
        const { n, g } = this.newOverlay('result', 0.6);
        n.setScale(0.94, 0.94, 1);
        tween(n).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        const newBest = o.newBest && !o.trial;
        const notes: string[] = [];
        if (!o.trial) {
            if (o.unlockedNames.length) o.unlockedNames.forEach((name) => notes.push(this.ctx.t('unlocked', { game: name })));
            else if (o.progressText) notes.push(o.progressText);
        } else notes.push(this.ctx.t('trialNote'));
        const showRank = !o.trial && o.rank !== null;
        const cw = W - 44 * U;
        const ch = (newBest ? 376 : 330) * U + notes.length * 28 * U + (showRank ? 28 * U : 0);
        const cTop = this.top - 70 * U;
        g.fillColor = C.ink; g.roundRect(-cw / 2, cTop - ch - 8 * U, cw, ch, 24 * U); g.fill();
        g.fillColor = C.card; g.strokeColor = C.ink; g.lineWidth = 3 * U;
        g.roundRect(-cw / 2, cTop - ch, cw, ch, 24 * U); g.fill(); g.stroke();
        let y = cTop - 46 * U;
        bigText(n, this.ctx.t('over'), Math.round(40 * U), C.white, 0, y, Math.round(2 * U), 4 * U);
        y -= 84 * U;
        bigText(n, String(o.score), Math.round(96 * U), C.yellow, 0, y, Math.round(3 * U), 6 * U);
        y -= 70 * U;
        if (newBest) {
            const bd = makeNode('badge', n);
            bd.setPosition(0, y);
            const bg = bd.addComponent(Graphics);
            const bl = makeText(bd, this.ctx.t('newBest'), Math.round(16 * U), C.white, 'tx');
            const draw = () => {
                if (!bl.isValid) return;
                const w = bl.node.getComponent(UITransform)!.width + 32 * U, h = 32 * U;
                bg.clear(); bg.fillColor = C.pink; bg.strokeColor = C.ink; bg.lineWidth = 3 * U;
                bg.roundRect(-w / 2, -h / 2, w, h, h / 2); bg.fill(); bg.stroke();
            };
            bl.node.on(Node.EventType.SIZE_CHANGED, draw); draw();
            y -= 46 * U;
        }
        // stats: tier, enemy ships, meteors
        const stats: [number, string][] = [[this.tier, 'statTier'], [this.stats.kills, 'statEnemies'], [this.stats.rocks, 'statRocks']];
        const bw = 92 * U, bh = 58 * U;
        stats.forEach(([v, k], i) => {
            const x = (i - 1) * (bw + 8 * U);
            g.fillColor = col('#FFFFFF', 0.07); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 14 * U); g.fill();
            makeText(n, String(v), Math.round(22 * U), C.white, 'tx').node.setPosition(x, y + 9 * U);
            makeText(n, this.ctx.t(k), Math.round(12 * U), C.muted, 'es').node.setPosition(x, y - 15 * U);
        });
        y -= 62 * U;
        const rowX = cw / 2 - 20 * U;
        const row = (a: string, b: string) => {
            const la = makeText(n, a, Math.round(15 * U), C.sub, 'es', 0, HorizontalTextAlignment.LEFT);
            la.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5); la.node.setPosition(-rowX, y);
            const lb = makeText(n, b, Math.round(15 * U), C.white, 'tx', 0, HorizontalTextAlignment.RIGHT);
            lb.node.getComponent(UITransform)!.setAnchorPoint(1, 0.5); lb.node.setPosition(rowX, y);
            y -= 28 * U;
        };
        row(this.ctx.t('yourBest'), String(o.best));
        for (const s of notes) {
            makeText(n, s, Math.round(14 * U), C.white, 'es', cw - 40 * U).node.setPosition(0, y);
            y -= 28 * U;
        }
        if (showRank) row(this.ctx.t('rank'), `#${o.rank}`);
        // ship used this round
        y -= 4 * U;
        const def = SHIPS[this.ship];
        const sl = makeText(n, `${this.ctx.t('shipUsed')} `, Math.round(14 * U), C.muted, 'es', 0, HorizontalTextAlignment.LEFT);
        const sn = makeText(n, this.ctx.t(def.name), Math.round(14 * U), col(def.bullet), 'eb', 0, HorizontalTextAlignment.LEFT);
        sl.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5); sn.node.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        const ic = makeNode('shipIcon', n); ic.setPosition(-rowX + 14 * U, y);
        drawPrims(ic.addComponent(Graphics), def.body, 28 * U);
        const placeShip = () => {
            if (!sl.isValid || !sn.isValid) return;
            sl.node.setPosition(-rowX + 34 * U, y);
            sn.node.setPosition(-rowX + 34 * U + sl.node.getComponent(UITransform)!.width, y);
        };
        sl.node.on(Node.EventType.SIZE_CHANGED, placeShip); placeShip();
        // buttons
        const b1 = this.bottom + 150 * U;
        if (o.trial) this.button(n, this.ctx.t('trialAgain'), 0, b1, 310 * U, 58 * U, 'primary', () => this.ctx.requestTrialAgain(), 'ad', 19);
        else this.button(n, this.ctx.t('again'), 0, b1, 280 * U, 58 * U, 'primary', () => this.ctx.requestRestart(), 'retry');
        this.button(n, this.ctx.t('toMap'), 0, b1 - 74 * U, 280 * U, 58 * U, 'white', () => this.ctx.requestExit(), 'map');
    }

    /** Design button: 16 U radius, 3 U dark outline, 6 U dark bottom edge. primary = yellow, white, ghost = see-through. */
    private button(parent: Node, s: string, x: number, y: number, w: number, h: number, style: 'primary' | 'white' | 'ghost',
        onTap: () => void, icon: BtnIcon, fontSize = 22): Node {
        const U = this.U;
        const n = makeNode('btn', parent, w, h + 6 * U);
        n.setPosition(x, y);
        const g = n.addComponent(Graphics);
        g.fillColor = C.ink; g.roundRect(-w / 2, -h / 2 - 6 * U, w, h, 16 * U); g.fill();
        const face = makeNode('face', n, w, h);
        const fg = face.addComponent(Graphics);
        fg.fillColor = style === 'primary' ? C.yellow : style === 'white' ? C.white : col('#2A2160');
        fg.strokeColor = C.ink; fg.lineWidth = 3 * U;
        fg.roundRect(-w / 2, -h / 2, w, h, 16 * U); fg.fill(); fg.stroke();
        const tc = style === 'ghost' ? C.white : C.ink;
        const lbl = makeText(face, s, Math.round(fontSize * U), tc, 'tx');
        addBtnIcon(lbl, icon, Math.round(22 * U), tc);
        n.on(Node.EventType.TOUCH_START, () => face.setPosition(0, -5 * U));
        n.on(Node.EventType.TOUCH_CANCEL, () => face.setPosition(0, 0));
        n.on(Node.EventType.TOUCH_END, () => { face.setPosition(0, 0); this.play('button'); onTap(); });
        return n;
    }
}

registerGame(NS, (ctx) => new GalaxyShooter(ctx));
