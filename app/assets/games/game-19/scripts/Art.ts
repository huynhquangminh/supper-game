import { Graphics, Color } from 'cc';
import { BODY, HEAD, NECK, Genre, KindId, WeaponId, Stairs, W, gunY } from './Rules';

/**
 * game-19 Xạ Thủ – all drawings, same shapes as the design canvas https://claude.ai/artifact/GgdAWsVoMsweK4bveJygLV
 * (component "Màn chơi"). Units = the canvas (390 wide), y DOWN; `Pen` flips y for Cocos.
 * Figures are drawn once into their own node and then only moved / turned (XaThu.ts).
 */
export const INK = '#14101F', GOLD = '#FFD23F', DARK = '#1B1030', RED = '#FF4D5E';
const ST = '#6D7390', DK = '#2B2942', SV = '#D5D9E6', WD = '#C8742E', WD2 = '#8F4A1C';

const cache = new Map<string, Color>();
export function col(hex: string, a = 255): Color {
    const key = a === 255 ? hex : hex + a;
    let c = cache.get(key);
    if (!c) { c = new Color().fromHEX(hex); c.a = a; cache.set(key, c); }
    return c;
}
export type RGB = [number, number, number];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rgb = (c: RGB, a = 1): Color => new Color(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]), Math.round(a * 255));

// ---------------------------------------------------------------- pen: SVG-like path strings with a transform, onto Graphics

interface Sub { p: number[]; closed: boolean }
const paths = new Map<string, Sub[]>();
/** M L H V C Q A(circle halves) Z, upper or lower case; curves become short lines. */
function parse(d: string): Sub[] {
    let out = paths.get(d);
    if (out) return out;
    out = [];
    const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
    let i = 0, x = 0, y = 0, cur: Sub | null = null, c = '';
    const num = () => parseFloat(tk[i++]);
    const to = (nx: number, ny: number) => { x = nx; y = ny; cur!.p.push(x, y); };
    while (i < tk.length) {
        if (/[a-zA-Z]/.test(tk[i])) c = tk[i++];
        const rel = c === c.toLowerCase(), C = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
        if (C === 'Z') { if (cur) { cur.closed = true; x = cur.p[0]; y = cur.p[1]; } cur = null; continue; }
        if (C === 'M') { x = num() + ox; y = num() + oy; cur = { p: [x, y], closed: false }; out.push(cur); c = rel ? 'l' : 'L'; continue; }
        if (!cur) { cur = { p: [x, y], closed: false }; out.push(cur); }
        if (C === 'L') { const a = num() + ox; to(a, num() + oy); }
        else if (C === 'H') to(num() + ox, y);
        else if (C === 'V') to(x, num() + oy);
        else if (C === 'C') {
            const x0 = x, y0 = y, x1 = num() + ox, y1 = num() + oy, x2 = num() + ox, y2 = num() + oy, x3 = num() + ox, y3 = num() + oy;
            for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t; to(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); }
        } else if (C === 'Q') {
            const x0 = x, y0 = y, x1 = num() + ox, y1 = num() + oy, x2 = num() + ox, y2 = num() + oy;
            for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; to(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2); }
        } else throw new Error('path ' + c);
    }
    paths.set(d, out);
    return out;
}
/** Rectangle / star / circle as path strings. */
export const bx = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}z`;
export function star(n: number, cx: number, cy: number, R: number, q: number, t = 0): string {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const a = t + i * Math.PI / n, z = i % 2 ? q : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * z).toFixed(2) + ' ' + (cy + Math.sin(a) * z).toFixed(2); }
    return d + 'Z';
}
export function hole(cx: number, cy: number, r: number): string { return arcPath(cx, cy, r, 0, Math.PI * 2, r > 9 ? 32 : r > 4 ? 20 : 14); }
function arcPath(cx: number, cy: number, r: number, a0: number, a1: number, n: number): string {
    let d = '';
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(2) + ' ' + (cy + Math.sin(a) * r).toFixed(2); }
    return d + 'Z';
}
/** The part of a circle (centre 0,0) between heights y0 and y1, cut at x >= left. */
function band(r: number, y0: number, y1: number, left = -99): string {
    const a0 = Math.asin(y0 / r), a1 = Math.asin(Math.min(1, y1 / r)), p: string[] = [];
    for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; p.push((Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2)); }
    if (left > -r) p.push(`${left} ${y1}`, `${left} ${y0}`);
    else for (let i = 8; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 8; p.push((-Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2)); }
    return 'M' + p.join('L') + 'Z';
}

export class Pen {
    private m = [1, 0, 0, 1, 0, 0];
    private readonly st: number[][] = [];
    constructor(readonly g: Graphics) { g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND; }
    save(): this { this.st.push(this.m.slice()); return this; }
    restore(): this { this.m = this.st.pop()!; return this; }
    move(x: number, y: number): this { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; return this; }
    scale(x: number, y: number): this { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; return this; }
    turn(a: number): this { const c = Math.cos(a), s = Math.sin(a), [A, B, C, D] = this.m; this.m[0] = A * c + C * s; this.m[1] = B * c + D * s; this.m[2] = C * c - A * s; this.m[3] = D * c - B * s; return this; }
    private trace(d: string, close: boolean): void {
        const { g, m } = this;
        for (const s of parse(d)) {
            for (let i = 0; i < s.p.length; i += 2) {
                const x = m[0] * s.p[i] + m[2] * s.p[i + 1] + m[4], y = -(m[1] * s.p[i] + m[3] * s.p[i + 1] + m[5]);
                if (i) g.lineTo(x, y); else g.moveTo(x, y);
            }
            if (close || s.closed) g.close();
        }
    }
    fill(c: string, d: string, a = 1): this { this.g.fillColor = col(c, Math.round(a * 255)); this.trace(d, true); this.g.fill(); return this; }
    line(c: string, d: string, w: number, a = 1): this {
        const m = this.m; this.g.strokeColor = col(c, Math.round(a * 255)); this.g.lineWidth = w * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
        this.trace(d, false); this.g.stroke(); return this;
    }
}

// ---------------------------------------------------------------- weapons: origin = the hand's pivot, muzzle towards +x

/** [colour, path, stroke width (none = filled)] */
type Part = [string, string, number?];
export interface Weapon {
    /** Distance pivot → muzzle. */
    tip: number; hand: [number, number][]; parts: Part[];
    gun?: boolean; quiet?: boolean; arrow?: boolean; spin?: boolean;
    /** Arrow / bolt / dart: gone from the hand once shot. '@' and '#' in a path = where the string is pulled to. */
    ammo?: Part[];
}
export const WPN: Record<WeaponId, Weapon> = {
    pistol: { tip: 44, hand: [[10, 6]], gun: true, quiet: true, parts: [[DK, 'M5 0H15L13 15H3Z'], [DK, 'M15 1.7H21V7H15Z', 2], [ST, bx(3, -8, 21, 8)], [SV, bx(5, -7, 17, 1.6)], [DK, bx(24, -8.5, 20, 8)], [ST, bx(28, -8.5, 1.4, 8)], [ST, bx(33, -8.5, 1.4, 8)], [ST, bx(38, -8.5, 1.4, 8)]] },
    revolver: { tip: 42, hand: [[8, 8]], gun: true, parts: [[WD, 'M4 0L13 1L11 9L7 16L-2 14L2 6Z'], [DK, 'M14 1.7H21V7H14Z', 2], [SV, 'M3 -8H22V2H5Z'], [SV, bx(22, -8, 20, 5)], [ST, bx(22, -3, 14, 2.6)], [ST, 'M4 -8L0 -13L5 -12L8 -8Z'], [ST, bx(38, -10.5, 2.6, 2.5)], [ST, bx(10, -9, 11, 10)], [DK, bx(12, -7, 7, 1.6)], [DK, bx(12, -4, 7, 1.6)], [DK, bx(12, -1, 7, 1.6)]] },
    ak: { tip: 55, hand: [[6, 6], [29, -1]], gun: true, parts: [[WD, 'M-21 -4L1 -6V1L-19 8Z'], [WD2, 'M-21 -4L-18 -4.3L-16 7L-19 8Z'], [WD2, 'M3 1H10L7 12H0Z'], [DK, 'M13 1H21C22 8 25 12 29 15L22 20C16 15 13 9 13 1Z'], [ST, bx(0, -8, 23, 9)], [DK, bx(3, -6, 15, 1.6)], [ST, bx(23, -9.5, 14, 3)], [WD, bx(23, -6.5, 14, 6)], [DK, bx(37, -5.5, 18, 2.8)], [DK, bx(47, -10.5, 2.4, 6)], [DK, bx(20, -10.5, 3, 3)]] },
    sniper: { tip: 68, hand: [[5, 6], [29, 0]], gun: true, parts: [[DK, 'M37 -2L33 12H35.5L40 -2Z'], [DK, 'M39 -2L44 12H46.5L42 -2Z'], ['#74854C', 'M-22 -5L2 -7H30V1H10L7 11H1L3 2L-10 3L-20 9Z'], ['#526036', 'M-22 -5L-18 -5.4L-16 7.4L-20 9Z'], [DK, bx(14, 1, 7, 6)], [ST, bx(30, -6, 32, 3)], [DK, bx(61, -7.5, 7, 6)], [DK, bx(9, -11, 3, 4)], [DK, bx(20, -11, 3, 4)], [ST, bx(5, -16, 22, 5.5)], [DK, bx(1, -17, 5, 7.5)], [DK, bx(26, -18, 6, 9.5)], ['#6FE3FF', bx(30.5, -17, 1.8, 7.5)]] },
    /** Pump shotgun (user 2026-12-27). */
    shotgun: { tip: 54, hand: [[4, 6], [29, 3]], gun: true, parts: [[WD, 'M-21 -5L1 -7V1L-10 3L-19 9Z'], [WD2, 'M-21 -5L-18 -5.4L-16 7.4L-19 9Z'], [WD2, 'M0 1H8L6 11H-1Z'], [DK, 'M9 1.4H16V6H9Z', 2], [ST, bx(-1, -8, 21, 9)], [SV, bx(5, -6, 9, 3)], [DK, bx(20, -8, 34, 5)], [ST, bx(20, -7.4, 34, 1.4)], [DK, bx(20, -2, 26, 3.4)], [WD, bx(22, -3, 15, 6.5)], [WD2, bx(25, -3, 1.6, 6.5)], [WD2, bx(29, -3, 1.6, 6.5)], [WD2, bx(33, -3, 1.6, 6.5)], [GOLD, hole(52, -9.4, 1.6)]] },
    bow: { tip: 44, hand: [[27, -2], [-4, -2]], arrow: true, parts: [[SV, 'M12 -29L@ -2L12 25', 1.2], [WD, 'M12 -29C27 -22 30 -10 27 -2C30 6 27 18 12 25', 4], [WD2, 'M28 -7V3', 5.5]], ammo: [[SV, 'M-4 -2H38', 2], [ST, 'M35 -6L46 -2L35 2Z'], [RED, 'M-8 -6H-1L4 -2L-1 2H-8L-4 -2Z']] },
    crossbow: { tip: 44, hand: [[4, 6], [22, 2]], arrow: true, parts: [[WD, 'M-18 -4L4 -5H34V1H9L6 11H0L2 2L-16 6Z'], [WD2, 'M-18 -4L-14 -4.2L-12 5.2L-16 6Z'], [SV, 'M30 -21L# -5L30 13', 1.2], [ST, 'M30 -21C39 -14 39 5 30 13', 4], [DK, bx(31, -7, 6, 8)]], ammo: [[SV, 'M10 -6H38', 2.2], [ST, 'M36 -10L46 -6L36 -2Z'], [GOLD, 'M6 -9H13L16 -6L13 -3H6L9 -6Z']] },
    /** Thrown spear with a red tassel (user 2026-12-27). */
    spear: { tip: 60, hand: [[9, -2]], arrow: true, parts: [], ammo: [[WD, 'M-32 -2H42', 3.6], [WD2, 'M-32 -2H-26', 3.6], [WD2, 'M4 -2H15', 4.6], [RED, 'M40 -4L30 -11L33 -4L27 -2L33 0L30 8L40 0Z'], [GOLD, bx(38, -5, 5, 6)], [SV, 'M42 -2L47 -8L62 -2L47 4Z'], ['#A9B8D0', 'M42 -2L62 -2L47 4Z']] },
    star: { tip: 34, hand: [[9, -1]], arrow: true, spin: true, parts: [], ammo: [['#5B6283', star(4, 20, -2, 14, 4.6)], [SV, 'M34 -2L23.3 -5.3L20 -4.6Z M20 -16L16.7 -5.3L17.4 -2Z M6 -2L16.7 1.3L20 0.6Z M20 12L23.3 1.3L22.6 -2Z'], [INK, hole(20, -2, 2.4)]] },
    star6: { tip: 34, hand: [[9, -1]], arrow: true, spin: true, parts: [], ammo: [['#5B6283', star(6, 20, -2, 14, 7)], [RED, hole(20, -2, 5.4)], [INK, hole(20, -2, 2.8)]] },
    kunai: { tip: 48, hand: [[13, -2]], arrow: true, parts: [], ammo: [['#5B6283', hole(1, -2, 5)], [INK, hole(1, -2, 2.4)], [RED, bx(6, -4, 14, 4)], [SV, bx(9, -4, 1.4, 4)], [SV, bx(13, -4, 1.4, 4)], [SV, bx(17, -4, 1.4, 4)], ['#5B6283', 'M20 -3L28 -9L49 -2L28 5L20 -1Z'], [SV, 'M20 -3L28 -9L49 -2L22 -2Z']] },
};
/** Barrel height above the pivot: the weapon is lowered by this so the shot leaves exactly along the ray. */
export const barrel = (w: WeaponId): number => w === 'crossbow' ? 6 : WPN[w].arrow ? 2 : 4;

function drawParts(p: Pen, list: Part[], loaded: boolean): void {
    const sub = (d: string) => d.replace('@', loaded ? '-4' : '12').replace('#', loaded ? '10' : '30');
    // white rim, so every weapon reads on every background
    for (const [, d, w] of list) p.line('#FFFFFF', sub(d), (w || 0) + (w && w < 1.5 ? 0 : 2.6));
    for (const [c, d, w] of list) if (w) p.line(c, sub(d), w); else p.fill(c, sub(d));
}
/** Drawn around the pivot, already lowered by `barrel`. */
export function drawWeapon(p: Pen, id: WeaponId, loaded: boolean, hands = true, lower = true): void {
    const w = WPN[id];
    p.save(); if (lower) p.move(0, barrel(id));
    drawParts(p, loaded && w.ammo ? w.parts.concat(w.ammo) : w.parts, loaded);
    if (hands) w.hand.forEach(([x, y], i) => {
        const h = hole(id === 'bow' && i === 1 && !loaded ? 10 : x, y, 5);
        p.fill('#FFFFFF', h).line(INK, h, 1.2, 0.55);
    });
    p.restore();
}
/** A shot in flight, pointing to +x, tip at the origin (spinning darts: centre at the origin). */
export function drawShot(p: Pen, id: WeaponId): void {
    const w = WPN[id];
    if (id === 'shotgun') { for (const [x, y] of [[0, 0], [-6, -6], [-7, 6], [-15, -2], [-14, 9], [-17, -10]]) p.fill('#FFFFFF', hole(x, y, 2.8)).fill(GOLD, hole(x - 0.8, y, 1.4)); return; }
    if (!w.arrow) { p.fill('#FFFFFF', 'M-10 -4H0Q5 0 0 4H-10Z').fill(GOLD, bx(-10, -4, 4, 8)); return; }
    p.save(); if (w.spin) p.move(-20, 2); else p.move(-w.tip + 4, barrel(id));
    drawParts(p, w.ammo!, true); p.restore();
}
/** Streak behind a shot. */
export function drawTrail(p: Pen, id: WeaponId): void {
    const T = id === 'sniper' ? 130 : WPN[id].arrow ? 60 : 50, c = id === 'sniper' ? '#6FE3FF' : WPN[id].arrow ? '#FFFFFF' : GOLD, k = WPN[id].arrow ? 0.4 : 0.8;
    for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6; p.fill(c, `M${-T * (1 - a)} ${-4 * a}L${-T * (1 - b)} ${-4 * b}V${4 * b}L${-T * (1 - a)} ${4 * a}Z`, k * b); }
}
export function drawFlash(p: Pen, quiet: boolean): void {
    if (quiet) { p.fill('#FFFFFF', hole(7, 0, 4) , 0.6).fill('#FFFFFF', hole(13, -4, 5), 0.6).fill('#FFFFFF', hole(14, 4, 3.5), 0.6); return; }
    for (const [c, z] of [[GOLD, 1], ['#FFFFFF', 0.55]] as [string, number][]) {
        let d = '';
        for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2, o = (i % 2 ? 6 : 16) * z * (i === 0 ? 1.7 : 1); d += `${i ? 'L' : 'M'}${8 + Math.cos(q) * o} ${Math.sin(q) * o}`; }
        p.fill(c, d + 'Z');
    }
}

// ---------------------------------------------------------------- figures: feet at the origin, facing right

export type SkinId = 'cap' | 'coi' | 'non' | 'san' | 'ninja' | 'band';
export const SKIN_COLOR: Record<SkinId, string> = { cap: '#FFD23F', coi: '#3EC6FF', non: '#23D5C3', san: '#3DDC84', ninja: '#9A78FF', band: '#FF4D5E' };

/** Player: square body, round white head (user), a hat to tell him from the enemies. */
export function drawPlayer(p: Pen, s: SkinId): void {
    p.fill(SKIN_COLOR[s], bx(-BODY / 2, -BODY, BODY, BODY)).fill(INK, bx(-BODY / 2, -BODY, 8, BODY), 0.2);
    p.fill('#FFFFFF', hole(0, -BODY - NECK, HEAD));
    p.save().move(0, -BODY - NECK);
    const f = (c: string, d: string) => p.fill(c, d);
    if (s === 'cap') { f('#2B1A52', 'M-14.6 -2C-14.6 -21.5 14.6 -21.5 14.6 -2Z'); f('#2B1A52', bx(0, -5, 25, 4.5)); f(GOLD, bx(-2, -18.5, 4, 3)); }
    if (s === 'band') { f('#D5152C', band(14.4, -8, -1.5)); f('#D5152C', 'M-13 -7L-27 -11L-24 -4L-13 -3Z M-13 -5L-25 3L-19 6Z'); }
    if (s === 'non') { f('#F0C987', 'M-25 -3L0 -25L25 -3Z'); p.line('#B98A45', 'M-16.5 -10.5H16.5M-8.5 -17.5H8.5', 1.4); }
    if (s === 'coi') {
        f('#64803A', 'M-15 -4C-15 -25 15 -25 15 -4Z'); f('#4C652A', bx(-15, -8.5, 30, 4));
        f('#7B9A4B', 'M-15 -5H15Q22 -3 25 1.5Q0 -4 -25 1.5Q-22 -3 -15 -5Z'); f('#4C652A', bx(-2.5, -21.5, 5, 2.5));
        // the flag of Vietnam (user)
        f('#FFFFFF', bx(-7.8, -19.8, 15.6, 11)); f('#DA251D', bx(-7, -19, 14, 9.4)); f('#FFDE00', star(5, 0, -14.1, 3.9, 1.6, -Math.PI / 2));
    }
    if (s === 'san') { f('#1F7A47', 'M-16 -5Q-13 -24 5 -19L28 -4Q5 -8 -16 -5Z'); f(RED, 'M-4 -9Q-22 -16 -24 -30Q-8 -26 0 -10Z'); f(GOLD, bx(-15, -9, 27, 3)); }
    if (s === 'ninja') {
        f('#2A2050', 'M-12 -9L-27 -14L-23 -7L-27 0L-12 -3Z'); f('#2A2050', hole(0, 0, 15)); f('#FFFFFF', band(14.4, -6, 5, -8));
        f('#D5D9E6', bx(-1, -12.5, 13, 5)); f(RED, bx(4, -11.5, 3, 3));
    }
    p.restore();
}

export interface Look { kind: KindId; genre: Genre; color: string; bh: number; boss: boolean }
/** Enemy at size 1 (the node carries the scale). The steel helmet is a drawing of its own: it can be shot off. */
export function drawFoe(p: Pen, o: Look): void {
    const { kind: k, genre, bh } = o, plain = !o.boss;
    if (plain) drawBack(p, genre, bh);
    p.fill(o.color, bx(-BODY / 2, -bh, BODY, bh));
    p.save().scale(1, bh / 34);
    const f = (c: string, d: string, a = 1) => p.fill(c, d, a);
    if (plain && genre === 'gun') { f(INK, 'M-17 -30V-24L10 0H17V-1Z', 0.55); for (let i = 0; i < 4; i++) f(GOLD, bx(-13 + i * 7, -25 + i * 6.2, 3, 4)); }
    if (plain && genre === 'bow') { f(INK, 'M17 -30V-25L-17 -6V-11Z', 0.35); f(WD2, bx(-17, -6, 34, 4)); }
    if (plain && genre === 'nin') { f('#FFFFFF', 'M-6 -34H-2L8 -22L15 -34H17V-31L9 -18Z', 0.75); f(INK, bx(-17, -13, 34, 5)); }
    if (k === 'samurai') { for (const y of [-31, -22, -13]) f('#2A2050', bx(-17, y, 34, 3.4)); f(GOLD, bx(-17, -6, 34, 4)); f('#2A2050', 'M-23 -34H-9V-20H-23Z'); f(GOLD, bx(-23, -22, 14, 2.4)); }
    if (k === 'trum') { f('#FFFFFF', 'M-3 -34H13L6 -14Z'); f(RED, 'M3.5 -34H7.5L8.5 -20L6 -15L3 -20Z'); f(GOLD, bx(-17, -7, 34, 4)); }
    if (k === 'dacnhiem') { f('#1D2738', bx(-17, -34, 34, 25)); for (const x of [-12, -2, 8]) { f('#44546E', bx(x, -20, 7, 9)); f('#6FE3FF', bx(x, -20, 7, 1.6)); } f('#D5D9E6', bx(-9, -30, 20, 5)); f(INK, bx(-17, -6, 34, 4)); }
    if (k === 'caoboi') { f('#8F4A1C', 'M-17 -34H-3L-7 0H-17Z M17 -34H11L9 0H17Z'); f(GOLD, star(5, 1, -20, 5.6, 2.4, -Math.PI / 2)); f('#3A2412', bx(-17, -7, 34, 5)); f(GOLD, bx(-1, -8, 7, 7)); }
    if (k === 'tuongquan') { for (const y of [-29, -21, -13]) for (let x = -15; x < 16; x += 7) f(GOLD, bx(x, y, 5, 5)); f('#5A1512', bx(-17, -6, 34, 4)); f(GOLD, 'M-24 -34H-10V-24L-17 -20L-24 -24Z'); }
    if (k === 'sontac') { f('#5A3A22', 'M-19 -35H-5L-9 0H-19Z M19 -35H13L11 0H19Z'); f('#C98A5B', 'M-19 -35L-15 -30L-11 -34L-7 -29L-4 -35Z M19 -35L15 -30L11 -35Z'); f(RED, bx(-17, -10, 34, 6)); f(RED, 'M4 -5H11L13 4H7Z'); }
    if (k === 'quanlon') { f(GOLD, bx(-8, -27, 19, 17)); f('#C8372D', bx(-6, -25, 15, 13)); f(GOLD, star(6, 1.5, -18.5, 5, 2.6)); f('#FFFFFF', 'M-6 -34H12L3 -28Z'); f('#1B2F66', bx(-17, -6, 34, 4)); }
    if (k === 'matquy') { f(GOLD, bx(-17, -13, 34, 9)); f(INK, 'M-14 -13L-10 -4L-7 -13Z M-3 -13L1 -4L4 -13Z M8 -13L12 -4L15 -13Z'); f('#FFFFFF', 'M-6 -34H-1L8 -20L15 -34H17V-30L9 -15Z'); }
    if (k === 'truonglao') { f('#FFFFFF', 'M-6 -34H-1L8 -20L15 -34H17V-30L9 -15Z'); f(RED, bx(-17, -11, 34, 6)); f(RED, 'M-12 -6H-5L-8 3H-14Z'); }
    p.restore();
    p.fill(INK, bx(-BODY / 2, -bh, 8, bh), 0.2);
    p.fill('#FFFFFF', hole(0, -bh - NECK, HEAD));
    p.save().move(0, -bh - NECK);
    if (k === 'thuong' || k === 'lun') {
        if (genre === 'gun') f(INK, 'M-14 -4H15V-1C14 4 9 4 7.5 0H5.5C4 4 -1 4 -2 -1.6H-14Z');
        if (genre === 'bow') { p.save().turn(-0.12); f(WD2, bx(-14, -8, 28, 4)); f(RED, 'M-9 -6C-20 -12 -20 -24 -13 -29C-8 -22 -6 -14 -6 -6Z'); p.restore(); }
        if (genre === 'nin') { f('#241F3D', band(14.4, 3, 14.4)); f('#241F3D', band(14.4, -10, -5)); f('#241F3D', 'M-12 -10L-25 -13L-22 -7L-13 -5Z M-13 -7L-24 0L-18 2Z'); }
    }
    if (k === 'samurai') { f('#2A2050', 'M-19 8L-16 -8C-15 -22 15 -22 16 -8L17 -4H-8L-10 9Z'); f(GOLD, 'M1 -12C-10 -16 -13 -28 -9 -34C-7 -24 -1 -20 4 -19C9 -20 15 -24 17 -34C21 -28 18 -16 7 -12Z'); f(RED, hole(4, -12, 3.4)); f('#2A2050', bx(-2, 5, 15, 5)); f(INK, bx(3, -1, 8, 2.6)); }
    if (k === 'trum') { f('#2A2050', 'M-13 -7L-11 -23C-5 -20 -3 -25 2 -21C6 -25 10 -22 12 -22L13 -7Z'); f(RED, bx(-13, -12, 26, 4)); f('#2A2050', 'M-22 -8C-10 -5 12 -5 24 -8L22 -4C10 -2 -12 -2 -21 -4Z'); f(INK, 'M-2 -1H15V3C14 6 9 6 8 2H6C5 6 -1 6 -2 3Z'); }
    if (k === 'dacnhiem') { f('#1D2738', 'M-17 7L-16 -5C-14 -21 14 -21 16 -6H2L-6 -4L-8 8Z'); f('#44546E', bx(-9, -16, 14, 3)); f(INK, bx(-6, -7, 23, 9.5)); f('#6FE3FF', bx(-4, -5.4, 19, 6)); f('#FFFFFF', bx(8, -5.4, 3, 6)); }
    if (k === 'caoboi') { f('#8F4A1C', 'M-12 -7C-13 -26 -4 -27 0 -22C4 -27 13 -26 12 -7Z'); f(RED, bx(-12, -11, 24, 4)); f('#8F4A1C', 'M-28 -14C-18 -3 18 -3 28 -14C24 -1 -24 -1 -28 -14Z'); f(RED, 'M-14 3H14C13 9 9 14 4 18L-3 14C-10 13 -13 8 -14 3Z'); f('#FFFFFF', bx(-6, 7, 2.4, 2.4) + bx(1, 9, 2.4, 2.4) + bx(7, 6, 2.4, 2.4)); f(INK, bx(5, -2, 3.4, 3.4)); }
    if (k === 'tuongquan') { f(RED, 'M0 -24C-8 -40 -24 -38 -25 -24C-18 -31 -8 -27 -2 -20Z'); f(GOLD, 'M-16 -2C-16 -20 -6 -22 0 -28C6 -22 16 -20 16 -5H-6L-9 9H-16Z'); f('#B8860B', bx(-16, -8, 32, 3.4)); f(RED, hole(6, -13, 3)); f(INK, 'M2 6H15C14 14 9 20 5 22C2 17 1 12 2 6Z M4 -1.6H12V1H4Z'); }
    if (k === 'sontac') { f(RED, 'M-15 -3C-15 -21 15 -21 15 -6L-15 -3Z M-13 -6L-27 -10L-23 -3L-26 4L-13 -1Z'); f('#FFFFFF', bx(-6, -13, 2.6, 2.6) + bx(2, -15, 2.6, 2.6) + bx(8, -11, 2.6, 2.6)); f(INK, 'M3 -4H12V2C10 5 5 5 3 2Z M-14 -1L14 -5V-3L-14 1Z'); f('#5A3A22', 'M-13 4L0 6L14 4C15 13 8 20 2 22C-6 20 -12 13 -13 4Z'); f('#FFFFFF', bx(4, 8, 7, 2.4)); }
    if (k === 'quanlon') { f(INK, 'M-14 -5C-15 -17 -8 -17 -8 -24H9C9 -16 15 -16 14 -5Z'); f(GOLD, bx(-14, -8, 28, 3)); f(INK, 'M-13 -13C-24 -19 -34 -16 -36 -11C-30 -7 -20 -8 -13 -9Z M13 -13C24 -19 34 -16 36 -11C30 -7 20 -8 13 -9Z'); f(GOLD, hole(1, -15, 3)); f(INK, 'M4 -1.6H12V1H4Z M1 6C5 3 12 3 15 7L9 7L8 25L6 25L5 7Z'); }
    if (k === 'matquy') { f(INK, 'M-14 6L-24 2L-17 -3L-25 -11L-15 -11L-16 -21L-6 -15L0 -20L5 -14L14 -8L-8 -6Z'); f(GOLD, 'M-7 -11C-12 -18 -11 -27 -7 -31C-6 -23 -3 -18 1 -14Z M6 -12C5 -20 9 -28 14 -30C13 -22 14 -16 13 -10Z'); f('#D5152C', 'M-13 1H15C15 9 9 15 1 15C-7 15 -12 9 -13 1Z'); f('#FFFFFF', 'M0 5H13V8L11 12L9 8H4L2 12L0 8Z'); f('#D5152C', 'M2 -5L13 -2V1H4Z'); }
    if (k === 'truonglao') { f('#C9C6D6', 'M-6 5C-2 8 10 8 14 4C14 16 9 27 4 31C-2 25 -6 14 -6 5Z'); f('#ECEAF4', 'M-2 7C2 9 9 9 12 6C11 15 8 22 4 26C1 21 -2 14 -2 7Z'); f('#7C6A4A', 'M-29 -5L0 -23L29 -5C12 -1 -12 -1 -29 -5Z'); f('#A8925F', 'M-29 -5L0 -23L4 -20.5L-12 -4Z'); f(INK, bx(3, -1, 4, 2.4) + bx(9, -1, 4, 2.4)); }
    p.restore();
}
export function drawHelmet(p: Pen): void {
    p.fill('#7D8798', 'M-16 1C-17 -21 17 -21 16 1Z').fill('#B9C1CE', 'M-11 -6C-9 -13 -5 -15 0 -15.5V-12.5C-4 -12 -7 -10 -8 -5Z').fill('#565F70', bx(-18, -1, 37, 4));
}
/** On the back: quiver / sword. */
function drawBack(p: Pen, g: Genre, bh: number): void {
    if (g === 'gun') return;
    p.save().move(-13, -bh + 6).turn(-0.42);
    drawParts(p, g === 'bow' ? [[RED, bx(-5, -17, 2.6, 8)], [GOLD, bx(-1, -19, 2.6, 8)], [RED, bx(3, -16, 2.6, 8)], [WD2, bx(-6, -9, 13, 24)]]
        : [[DK, bx(-2.4, -22, 5, 14)], [GOLD, bx(-5, -9, 10, 3)], [ST, bx(-2.2, -6, 4.6, 24)]], true);
    p.restore();
}
/** Whole figure with its weapon in one drawing (start screen, art). */
export function drawPosed(p: Pen, body: () => void, bh: number, weapon: WeaponId | null, a = 0.12): void {
    body();
    if (weapon) { p.save().move(8, -gunY(bh)).turn(-a); drawWeapon(p, weapon, true, true, false); p.restore(); }
}

// ---------------------------------------------------------------- backgrounds: one per genre, colours change after every boss (user)

const TH = {
    hoang: [[255, 138, 92], [59, 30, 84]], bien: [[52, 190, 205], [14, 48, 84]], rung: [[178, 208, 84], [20, 66, 56]],
    dem: [[84, 88, 196], [17, 17, 44]], dao: [[255, 160, 178], [82, 26, 66]], thu: [[244, 190, 88], [92, 40, 32]],
} as Record<string, [RGB, RGB]>;
/** [sky, nearest wall] */
export const THEMES: Record<Genre, [RGB, RGB][]> = { gun: [TH.hoang, TH.dem, TH.bien], bow: [TH.rung, TH.thu, TH.bien], nin: [TH.dao, TH.dem, TH.hoang] };

/** Colour of a flight `d` flights ahead of the player (negative = already behind). */
export function wallColor(d: number, sky: RGB, near: RGB): RGB {
    return d < 0 ? mix(near, [0, 0, 0], Math.min(0.35, -d * 0.3)) : mix(near, sky, 0.06 + (1 - Math.pow(0.64, d)) * 0.86);
}
/** Plain colour of flight i plus a lighter edge on every step. `low` = how far down it is filled. */
export function drawWall(g: Graphics, st: Stairs, i: number, c: RGB, low: number): void {
    const t = st.treads(i);
    g.clear(); g.fillColor = rgb(c);
    for (const [a, b, y] of t) g.rect(a - 0.4, -low, b - a + 0.8, low - y);
    g.fill();
    g.fillColor = rgb(mix(c, [255, 255, 255], 0.26));
    for (const [a, b, y] of t) g.rect(a, -y - 5, b - a, 5);
    g.fill();
}
/** Pattern of the genre on flight i, drawn once: lit windows / bricks / waves. */
export function drawPattern(g: Graphics, st: Stairs, i: number, genre: Genre, low: number): void {
    const t = st.treads(i), top = Math.min(...t.map((q) => q[2]));
    const at = (x: number) => { for (const [a, b, y] of t) if (x >= a && x <= b) return y; return top; };
    if (genre === 'gun') {
        const dark = new Color(12, 8, 28, 33), lit = new Color(255, 220, 120, 77);
        for (const on of [false, true]) {
            g.fillColor = on ? lit : dark; let any = false;
            for (let r = 0, y = top + 24; y + 20 < low; y += 40, r++) for (let c = 0; c < 11; c++) {
                const x = 8 + c * 36;
                if (((i * 7 + r * 13 + c * 29) % 11 < 2) !== on || y < Math.max(at(x), at(x + 15)) + 9) continue;
                g.rect(x, -y - 20, 15, 20); any = true;
            }
            if (any) g.fill();
        }
    } else if (genre === 'bow') {
        g.fillColor = new Color(12, 8, 28, 33);
        for (let r = 0, y = top + 24; y < low; y += 24, r++) {
            for (const [a, b, s] of t) { const x0 = Math.max(0, a), x1 = Math.min(W, b); if (y > s + 5 && x1 > x0) g.rect(x0, -y - 2, x1 - x0, 2); }
            for (let c = 0; c < 9; c++) { const x = c * 48 + (r % 2) * 24, y0 = Math.max(y + 2, at(x) + 5), y1 = Math.min(low, y + 24); if (x < W && y1 > y0) g.rect(x, -y1, 2, y1 - y0); }
        }
        g.fill();
    } else {
        // thin crescents, filled: stroked arcs made so many triangles that Graphics overflowed its buffer (Preview 2026-12-26)
        g.fillColor = new Color(255, 255, 255, 24);
        const N = 8, C: number[] = [], S: number[] = [];
        for (let k = 0; k <= N; k++) { C.push(Math.cos(Math.PI * k / N)); S.push(Math.sin(Math.PI * k / N)); }
        for (let r = 0, y = top + 36; y < low; y += 26, r++) {
            let any = false;
            for (let c = -1; c < 8; c++) for (const q of [25, 15]) {
                const x = c * 52 + (r % 2) * 26;
                if (y - q < at(x) + 6 || y < Math.max(at(x - q), at(x + q)) + 6) continue;
                for (let k = 0; k <= N; k++) { const X = x + C[k] * (q + 1), Y = -y + S[k] * (q + 1); if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }
                for (let k = N; k >= 0; k--) g.lineTo(x + C[k] * (q - 1), -y + S[k] * (q - 1));
                g.close(); any = true;
            }
            if (any) g.fill();
        }
    }
}
export function drawPetal(p: Pen, genre: Genre, i: number): void {
    if (genre === 'nin') p.fill('#FFD6E2', 'M-5 0Q0 -6 6 0Q0 5 -5 0Z', 0.85); else p.fill(i % 2 ? '#FFC454' : '#D6E878', 'M-5 0Q0 -4 6 0Q0 4 -5 0Z', 0.75);
}
