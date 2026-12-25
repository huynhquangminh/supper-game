import { Graphics, Color } from 'cc';

/**
 * game-18 Đẩy Thùng – all drawings, same shapes as the design canvas https://claude.ai/artifact/NNLGTRqiEHPJte3KQx5LRv
 * (component "Màn chơi"). Units: 1 = one floor tile, y DOWN like the canvas; Pen converts to a node's pixels (y up).
 * Everything is drawn once into its own node, then only moved / faded.
 */
export const INK = '#0F1118';
const cache = new Map<string, Color>();
export function col(hex: string, a = 255): Color {
    const key = a === 255 ? hex : hex + a;
    let c = cache.get(key);
    if (!c) { c = new Color().fromHEX(hex); c.a = a; cache.set(key, c); }
    return c;
}

type Pts = number[];
/** Small path helper over Graphics: shapes are point lists in tile units around the pen's origin. */
export class Pen {
    line = 0.045;
    constructor(readonly g: Graphics, readonly s: number, private readonly ox = 0, private readonly oy = 0, private readonly fx = 1) {
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
    }
    private trace(p: Pts, close: boolean): void {
        const { g, s, ox, oy, fx } = this;
        for (let i = 0; i < p.length; i += 2) {
            const x = (p[i] * fx + ox) * s, y = -(p[i + 1] + oy) * s;
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
        }
        if (close) g.close();
    }
    fill(p: Pts, c: string, a = 255): this { this.g.fillColor = col(c, a); this.trace(p, true); this.g.fill(); return this; }
    stroke(p: Pts, c = INK, w = this.line, close = true, a = 255): this {
        this.g.strokeColor = col(c, a); this.g.lineWidth = w * this.s;
        this.g.lineJoin = p.length > 24 ? Graphics.LineJoin.BEVEL : Graphics.LineJoin.ROUND;    // smooth curves need no round joins: far fewer triangles
        this.trace(p, close); this.g.stroke(); return this;
    }
    /** Filled + outlined. */
    solid(p: Pts, c: string): this { return this.fill(p, c).stroke(p); }
    box(c: string, x: number, y: number, w: number, h: number, r: number): this { return this.solid(rr(x, y, w, h, r), c); }
    dot(c: string, x: number, y: number, r: number): this { return this.solid(el(x, y, r, r), c); }
    seg(c: string, w: number, ...p: number[]): this { return this.stroke(p, c, w, false); }
}
/** Rounded rectangle. */
export function rr(x: number, y: number, w: number, h: number, r: number): Pts {
    if (r <= 0) return [x, y, x + w, y, x + w, y + h, x, y + h];
    r = Math.min(r, w / 2, h / 2);
    const o: Pts = [], c = [x + w - r, y + r, x + w - r, y + h - r, x + r, y + h - r, x + r, y + r];
    for (let k = 0; k < 4; k++) for (let i = 0; i <= 4; i++) {
        const a = -Math.PI / 2 + (k + i / 4) * Math.PI / 2;
        o.push(c[k * 2] + Math.cos(a) * r, c[k * 2 + 1] + Math.sin(a) * r);
    }
    return o;
}
/** Ellipse or ellipse arc (radians, clockwise on screen because y is down). */
export function el(x: number, y: number, rx: number, ry: number, rot = 0, a0 = 0, a1 = Math.PI * 2): Pts {
    const full = a1 - a0 >= Math.PI * 2 - 0.001, n = full ? 22 : 14, o: Pts = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < (full ? n : n + 1); i++) {
        const a = a0 + (a1 - a0) * i / n, u = Math.cos(a) * rx, v = Math.sin(a) * ry;
        o.push(x + u * c - v * s, y + u * s + v * c);
    }
    return o;
}
/** Quadratic curve appended to a point list. */
function qu(p: Pts, cx: number, cy: number, x: number, y: number): Pts {
    const x0 = p[p.length - 2], y0 = p[p.length - 1];
    for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; p.push(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); }
    return p;
}
export function star(x: number, y: number, r: number): Pts {
    const o: Pts = [];
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.5 : r; o.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    return o;
}

// ---------------------------------------------------------------- things on the floor (node centre = tile centre)

function boxShadow(p: Pen, low: string): void { p.fill(rr(-0.43, -0.34, 0.86, 0.86, 0.1), '#080A10', 100); p.fill(rr(-0.43, -0.4, 0.86, 0.86, 0.1), low); }
export function drawCrate(p: Pen): void {
    boxShadow(p, '#7D4D22');
    p.fill(rr(-0.43, -0.48, 0.86, 0.81, 0.1), '#CF9147');
    for (let i = 1; i < 4; i++) p.stroke([-0.4, -0.48 + 0.202 * i, 0.4, -0.48 + 0.202 * i], '#A86D30', 0.035, false);
    p.stroke([-0.33, 0.2, 0.33, -0.36], '#E8B066', 0.13, false);
    p.stroke(rr(-0.38, -0.43, 0.76, 0.71, 0.05), '#E8B066', 0.09);
    p.stroke(rr(-0.43, -0.48, 0.86, 0.91, 0.1), '#1B1410', 0.055);
}
/** Red TNT crate (user 2026-12-24): pushed and counted like a wooden one. The "TNT" text is a Label added by the game. */
export function drawTnt(p: Pen): void {
    boxShadow(p, '#7D1519');
    p.fill(rr(-0.43, -0.48, 0.86, 0.81, 0.1), '#D9322F');
    for (let i = 0; i < 4; i++) p.fill(rr(-0.387 + i * 0.215, -0.46, 0.052, 0.77, 0), '#F2605A');
    for (let i = 1; i < 4; i++) p.fill(rr(-0.45 + i * 0.215, -0.46, 0.04, 0.77, 0), '#9C1F20');
    p.fill(rr(-0.42, -0.278, 0.84, 0.405, 0), '#1B1410');
    p.fill(rr(-0.42, -0.245, 0.84, 0.34, 0), '#FFF0D2');
    p.stroke(rr(-0.43, -0.48, 0.86, 0.91, 0.1), '#1B1410', 0.055);
}
// ---------------------------------------------------------------- backgrounds (user 2026-12-24: two more, matching the characters)

export type ThemeId = 'mine' | 'power' | 'depot';
export interface Theme {
    rock: string; rock2: string;                 // wall behind everything
    rimInk: string; rim: string;                 // edge of the floor
    floor: [string, string, string];
    gate: string; gateLine: string;
    dark: [number, number, number];              // colour of the darkness
    lamp: [number, number, number];              // tint around the helmet lamp
}
export const THEMES: Record<ThemeId, Theme> = {
    /** Hầm Mỏ: grey rock. */
    mine: { rock: '#1D212E', rock2: '#262B3A', rimInk: '#10131C', rim: '#7C869F', floor: ['#5B5A63', '#625F66', '#56565F'], gate: '#8D7A55', gateLine: '#10131C', dark: [5, 7, 13], lamp: [255, 180, 80] },
    /** Trạm Điện: steel plates, hazard stripes, electric boxes. */
    power: { rock: '#132730', rock2: '#1C3843', rimInk: '#0A161B', rim: '#56A3B8', floor: ['#46606C', '#4D6874', '#405863'], gate: '#E0AE2A', gateLine: '#15181C', dark: [2, 9, 13], lamp: [190, 235, 255] },
    /** Nhà Kho Cháy: brick walls, charred planks, embers. */
    depot: { rock: '#26130F', rock2: '#432219', rimInk: '#150A08', rim: '#B2704F', floor: ['#5C463A', '#644D40', '#543F34'], gate: '#7A6A60', gateLine: '#1C100C', dark: [13, 5, 3], lamp: [255, 150, 70] },
};
/** The character decides where the round takes place. */
export const HERO_THEME: Record<'miner' | 'electric' | 'fire' | 'bomb', ThemeId> = { miner: 'mine', electric: 'power', fire: 'depot', bomb: 'depot' };

/** One tile of the wall pattern (repeats every tile), top-left corner at (x, y). */
export function wallTile(id: ThemeId, x: number, y: number): Pts[] {
    if (id === 'power') return [rr(x + 0.04, y + 0.04, 0.92, 0.6, 0), rr(x + 0.04, y + 0.7, 0.42, 0.24, 0), rr(x + 0.52, y + 0.7, 0.44, 0.24, 0)];
    if (id === 'depot') return [rr(x + 0.03, y + 0.03, 0.94, 0.44, 0), rr(x + 0.53, y + 0.53, 0.94, 0.44, 0)];
    return [rr(x + 0.05, y + 0.05, 0.9, 0.9, 0.15)];
}
/** Small marks on one floor tile (corner = (x, y)); h = a number that differs per tile. */
export function floorMarks(p: Pen, id: ThemeId, x: number, y: number, h: number): void {
    const T = THEMES[id];
    if (id === 'mine') { if (h < 3) p.fill(el(x + 0.25 + h * 0.2, y + 0.65 - h * 0.12, 0.07, 0.045), T.rimInk, 56); return; }
    if (id === 'power') {
        for (const [a, b] of [[0.11, 0.11], [0.89, 0.89]]) p.fill(rr(x + a - 0.03, y + b - 0.03, 0.06, 0.06, 0.02), T.rimInk, 90);
        if (h === 0) for (let i = 0; i < 4; i++) p.fill(rr(x + 0.24, y + 0.27 + i * 0.13, 0.52, 0.06, 0.03), T.rimInk, 95);      // air grate
        return;
    }
    p.fill(rr(x, y + 0.31, 1, 0.03, 0), T.rimInk, 80); p.fill(rr(x, y + 0.65, 1, 0.03, 0), T.rimInk, 80);      // planks
    p.fill(rr(x + (h % 2 ? 0.3 : 0.7), y + 0.33, 0.03, 0.33, 0), T.rimInk, 80);
    if (h === 1) p.fill(el(x + 0.5, y + 0.5, 0.36, 0.24, 0.4), T.rimInk, 70);                                   // burnt patch
    if (h === 2 || h === 1) for (const [a, b, r] of [[0.32, 0.46, 0.035], [0.62, 0.6, 0.025]]) p.fill(el(x + a, y + b, r, r), '#FF8A3C');   // embers
}
/** Door sill. */
export function doorSill(p: Pen, id: ThemeId, x: number, y: number): void {
    const T = THEMES[id];
    if (id === 'power') {       // black and yellow hazard stripes
        for (let i = 0; i < 3; i++) p.fill([x + i * 0.34 + 0.12, y + 0.2, x + i * 0.34 + 0.29, y + 0.2, x + i * 0.34 + 0.17, y + 0.8, x + i * 0.34, y + 0.8], T.gateLine);
        return;
    }
    p.fill(rr(x, y + 0.3, 1, 0.06, 0), T.gateLine); p.fill(rr(x, y + 0.64, 1, 0.06, 0), T.gateLine);
    if (id === 'depot') p.fill(rr(x, y + 0.47, 1, 0.06, 0), T.gateLine);
}
/** Something hanging on the wall above a room; (x, y) = its middle. */
export function wallThing(p: Pen, id: ThemeId, kind: number, x: number, y: number): void {
    p.line = 0.05;
    if (id === 'mine') {
        if (kind) {             // lantern
            p.stroke([x, y - 0.36, x, y - 0.2], INK, 0.05, false); p.box('#FFD06A', x - 0.12, y - 0.16, 0.24, 0.32, 0.07);
            p.box('#5A4632', x - 0.16, y - 0.22, 0.32, 0.09, 0.03).box('#5A4632', x - 0.16, y + 0.14, 0.32, 0.08, 0.03);
        } else {                // timber prop
            p.box('#7B5433', x - 0.42, y - 0.3, 0.84, 0.2, 0.04).box('#8F6440', x - 0.34, y - 0.12, 0.17, 0.44, 0.03).box('#8F6440', x + 0.17, y - 0.12, 0.17, 0.44, 0.03);
        }
    } else if (id === 'power') {
        if (kind) {             // danger sign
            p.solid([x, y - 0.32, x + 0.34, y + 0.27, x - 0.34, y + 0.27], '#FFCB2E'); bolt(p, x, y + 0.07, 0.17, INK);
        } else {                // switch box with lamps
            p.box('#8FA9B4', x - 0.32, y - 0.32, 0.64, 0.64, 0.06); p.fill(rr(x - 0.22, y - 0.2, 0.44, 0.16, 0.03), '#1B2C33');
            p.fill(el(x - 0.12, y - 0.12, 0.045, 0.045), '#5CFF9A'); p.fill(el(x + 0.02, y - 0.12, 0.045, 0.045), '#5CFF9A'); p.fill(el(x + 0.14, y - 0.12, 0.045, 0.045), '#FF6A5A');
            for (let i = 0; i < 3; i++) p.seg('#3A4E57', 0.04, x - 0.18 + i * 0.18, y + 0.06, x - 0.18 + i * 0.18, y + 0.2);
        }
    } else if (kind) {          // fire hose box
        p.box('#C8372B', x - 0.33, y - 0.32, 0.66, 0.64, 0.07); p.stroke(el(x, y, 0.19, 0.19), '#F4E3C8', 0.075); p.stroke(el(x, y, 0.08, 0.08), '#F4E3C8', 0.05);
    } else {                    // window with a glow outside
        p.box('#5A2A16', x - 0.38, y - 0.3, 0.76, 0.6, 0.04); p.fill(rr(x - 0.3, y - 0.22, 0.6, 0.44, 0), '#FF8A3C');
        p.fill([x - 0.3, y + 0.22, x - 0.18, y - 0.02, x - 0.06, y + 0.12, x + 0.06, y - 0.1, x + 0.18, y + 0.1, x + 0.3, y - 0.04, x + 0.3, y + 0.22], '#FFD261');
        p.seg('#3A1A0E', 0.06, x, y - 0.24, x, y + 0.24).seg('#3A1A0E', 0.06, x - 0.32, y, x + 0.32, y);
    }
    p.line = 0.045;
}
function bolt(p: Pen, x: number, y: number, k: number, c: string): void {
    const b: Pts = [];
    for (const [u, v] of [[0.35, -1], [-0.7, 0.2], [-0.05, 0.2], [-0.35, 1], [0.7, -0.2], [0.05, -0.2]]) b.push(x + u * k, y + v * k);
    p.fill(b, c);
}
/** Block that never moves: rock / concrete with a bolt sign / pale bricks. Same outline everywhere, so it always reads as "fixed". */
export function drawStone(p: Pen, id: ThemeId = 'mine'): void {
    const [side, top, line] = id === 'power' ? ['#3F555F', '#A9BCC4', '#7D939C'] : id === 'depot' ? ['#5B4A41', '#C2B09B', '#8E7C6B'] : ['#4B5268', '#98A2BA', '#737D96'];
    p.fill(rr(-0.46, -0.36, 0.92, 0.86, 0.16), '#080A10', 115);
    p.fill(rr(-0.46, -0.46, 0.92, 0.92, 0.16), side); p.stroke(rr(-0.46, -0.46, 0.92, 0.92, 0.16), INK, 0.055);
    p.fill(rr(-0.43, -0.44, 0.86, 0.68, 0.14), top);
    if (id === 'depot') {
        for (const y of [-0.22, 0.01]) p.stroke([-0.42, y, 0.42, y], line, 0.045, false);
        for (const [x, y] of [[-0.02, -0.42], [-0.22, -0.2], [0.2, -0.2], [-0.02, 0.03]]) p.stroke([x, y, x, y + 0.19], line, 0.045, false);
        return;
    }
    p.stroke(rr(-0.32, -0.34, 0.64, 0.47, 0.09), line, 0.045);
    if (id === 'power') bolt(p, 0, -0.105, 0.17, '#E8A91C');
    else p.stroke([0.12, -0.42, 0.04, -0.23, 0.16, -0.1], '#5D667E', 0.045, false);
}
export function drawBombShadow(p: Pen): void { p.fill(el(0, 0.34, 0.34, 0.13), '#080A10', 115); }
/** Bomb body, origin = middle of the ball. */
export function drawBombBody(p: Pen, hot: boolean): void {
    const r = 0.34;
    p.fill(el(0, 0, r, r), hot ? '#9A2A22' : '#262C3D'); p.stroke(el(0, 0, r, r), '#0A0C12', 0.055);
    p.fill(el(-r * 0.4, -r * 0.42, r * 0.24, r * 0.14, -0.7), hot ? '#E8897C' : '#6D7893');
    p.fill(rr(-0.08, -r - 0.07, 0.16, 0.11, 0.01), '#8791A8'); p.stroke(rr(-0.08, -r - 0.07, 0.16, 0.11, 0.01), '#0A0C12', 0.055);
}
/** Rope; q = share of the fuse left (1..0). Returns the burning end (tile units, y down). */
export function drawFuse(p: Pen, q: number): [number, number] {
    const L = 0.08 + 0.3 * q, y0 = -0.41, fx = L, fy = -0.42 - Math.sin(q * 2.4) * 0.12;
    p.stroke(qu([0, y0], L * 0.4, -0.62, fx, fy), '#0A0C12', 0.09, false);
    p.stroke(qu([0, y0], L * 0.4, -0.62, fx, fy), '#E9D6A8', 0.06, false);
    return [fx, fy];
}
export function drawSpark(p: Pen): void { p.fill(star(0, 0, 0.17), '#FF7A2E'); p.fill(star(0, 0, 0.09), '#FFE9A0'); }
export function drawFire(p: Pen, big: boolean): void {
    if (big) p.fill(star(0, 0, 0.8), '#D9322F');
    p.fill(star(0, 0, 0.6), '#FF6A2B'); p.fill(star(0, 0, 0.38), '#FFD261'); p.fill(el(0, 0, 0.14, 0.14), '#FFF6D0');
}
/** Bars of a closed gate. */
export function drawBars(p: Pen): void {
    for (const [c, w] of [[INK, 0.17], ['#AAB3C9', 0.09]] as [string, number][]) for (let i = 0; i < 4; i++) p.stroke([-0.36 + i * 0.24, -0.46, -0.36 + i * 0.24, 0.46], c, w, false);
}

/** Golden key (rooms after 10): standing on a soft disc. */
export function drawKeyShadow(p: Pen): void { p.fill(el(0, 0.32, 0.26, 0.09), '#080A10', 100); p.fill(el(0, 0, 0.44, 0.44), '#FFD75E', 38); }
export function drawKey(p: Pen): void {
    const teeth: Pts = [-0.045, -0.04, 0.045, -0.04, 0.045, 0.1, 0.17, 0.1, 0.17, 0.18, 0.045, 0.18, 0.045, 0.23, 0.14, 0.23, 0.14, 0.31, -0.045, 0.31];
    p.stroke(el(0, -0.17, 0.13, 0.13), INK, 0.19); p.stroke(teeth, INK, 0.1);
    p.fill(teeth, '#FFC233'); p.stroke(el(0, -0.17, 0.13, 0.13), '#FFC233', 0.095);
    p.stroke(el(-0.01, -0.18, 0.13, 0.13, 0, Math.PI * 0.95, Math.PI * 1.5), '#FFF0B8', 0.035, false);
}
/** Padlock hanging on a locked door. */
export function drawLock(p: Pen): void {
    p.stroke(el(0, -0.08, 0.13, 0.15, 0, Math.PI, Math.PI * 2), INK, 0.15, false); p.stroke(el(0, -0.08, 0.13, 0.15, 0, Math.PI, Math.PI * 2), '#D5DCE8', 0.065, false);
    p.line = 0.05; p.box('#FFC233', -0.23, -0.08, 0.46, 0.36, 0.07);
    p.fill(el(0, 0.06, 0.05, 0.05), INK); p.fill(rr(-0.022, 0.07, 0.044, 0.12, 0.01), INK);
}
/** Crying face (stuck). Radius about 0.5. */
export function drawCry(p: Pen): void {
    p.line = 0.05;
    p.solid(el(0, 0, 0.46, 0.46), '#FFD04A');
    for (const k of [-1, 1]) {
        p.stroke(el(k * 0.18, -0.02, 0.09, 0.06, 0, Math.PI * 0.05, Math.PI * 0.95), INK, 0.05, false);       // shut eyes
        p.seg(INK, 0.045, k * 0.1, -0.2, k * 0.27, -0.14);                                                    // sad brows
        p.fill(rr(k * 0.18 - 0.055, 0.05, 0.11, 0.3, 0.05), '#5CB8FF'); p.fill(el(k * 0.2, 0.36, 0.085, 0.08), '#5CB8FF');
    }
    p.solid(el(0, 0.27, 0.13, 0.1, 0, Math.PI, Math.PI * 2), '#7A2A22');
}

// ---------------------------------------------------------------- characters

export type HeroId = 'miner' | 'electric' | 'fire' | 'bomb';
export type View = 'front' | 'side' | 'back';
/** One layer = one node, so each part can move (user: nhân vật chia layer). */
export type Layer = 'shadow' | 'leg0' | 'leg1' | 'torso' | 'arms' | 'push' | 'head';
export const LAYERS: Layer[] = ['shadow', 'leg0', 'leg1', 'torso', 'arms', 'push', 'head'];

interface Pal { skin: string; shirt: string; suit: string; leg: string; boot: string; glove: string; hat: string; hat2: string }
const PAL: Record<HeroId, Pal> = {
    miner: { skin: '#F0B98A', shirt: '#C9503A', suit: '#3F6FB0', leg: '#335A92', boot: '#4A3324', glove: '#E0A24A', hat: '#FFC233', hat2: '#D9920F' },
    electric: { skin: '#D99A68', shirt: '#FF8A2A', suit: '#FF8A2A', leg: '#2F3D63', boot: '#23283A', glove: '#FFD84A', hat: '#F3F6FB', hat2: '#B9C4D8' },
    fire: { skin: '#F3C29A', shirt: '#343C5C', suit: '#343C5C', leg: '#2A3049', boot: '#16181F', glove: '#8A93A8', hat: '#D9322F', hat2: '#96191C' },
    bomb: { skin: '#E8B48A', shirt: '#6F8A4F', suit: '#6F8A4F', leg: '#58703D', boot: '#2C3324', glove: '#3E4A2F', hat: '#6F8A4F', hat2: '#4C6135' },
};
const SOOT: Pal = { skin: '#55504C', shirt: '#3A3A40', suit: '#3A3A40', leg: '#2E2E34', boot: '#1D1D22', glove: '#46464D', hat: '#6A6048', hat2: '#4A4434' };
const HY = -0.2;   // head centre

/** What the hero wears on the back. */
function pack(p: Pen, who: HeroId, side: boolean, so: boolean): void {
    const X = side ? -0.27 : 0;
    if (who === 'miner') {
        const hx = X - 0.17, hy = 0.17;
        p.seg(INK, 0.1, X + 0.2, -0.1, hx, hy).seg(so ? '#4A4038' : '#9A6636', 0.055, X + 0.2, -0.1, hx, hy);
        const h = qu(qu([hx - 0.09, hy - 0.2], hx - 0.09, hy + 0.09, hx + 0.17, hy + 0.14), hx - 0.02, hy - 0.01, hx - 0.09, hy - 0.2);
        p.solid(h, so ? '#5A5A60' : '#B4BED2');
    } else if (who === 'electric') {
        const c = el(X, 0.08, side ? 0.07 : 0.13, 0.13);
        p.stroke(c, INK, 0.12).stroke(c, so ? '#4A4A50' : '#37C1E8', 0.065);
    } else if (who === 'fire') {
        for (const q of side ? [0] : [-0.085, 0.085]) p.box(so ? '#56565C' : '#FFC233', X + q - 0.075, -0.06, 0.15, 0.3, 0.07).box(so ? '#444444' : '#8A93A8', X + q - 0.035, -0.11, 0.07, 0.06, 0.02);
    } else {
        p.seg(INK, 0.05, X - 0.1, -0.02, X - 0.14, -0.3);
        p.box(so ? '#45454B' : '#4C6135', X - (side ? 0.09 : 0.15), -0.04, side ? 0.18 : 0.3, 0.27, 0.05).dot(so ? '#555555' : '#FF5A4A', X - 0.14, -0.3, 0.03);
    }
}
function torso(p: Pen, who: HeroId, view: View, c: Pal, so: boolean): void {
    const side = view === 'side', back = view === 'back';
    if (!back) pack(p, who, side, so);
    const bw = (side ? 0.36 : 0.46) * (who === 'bomb' ? 1.12 : 1), body = rr(-bw / 2, -0.06, bw, 0.33, 0.1), l = -bw / 2 + 0.005, w = bw - 0.01;
    p.fill(body, c.shirt);
    const r = (f: string, x: number, y: number, ww: number, h: number) => p.fill(rr(x, y, ww, h, 0), f);
    if (!so) {
        if (who === 'miner') {
            p.fill(rr(l, 0.1, w, 0.165, 0.09), c.suit); r(c.suit, l, 0.1, w, 0.08);
            if (!back) r(c.suit, -0.12, 0.02, 0.24, 0.1);
            r(c.suit, -0.15, -0.05, 0.055, 0.16); r(c.suit, 0.095, -0.05, 0.055, 0.16);
            if (!back) for (const k of [-0.1225, 0.1225]) p.fill(el(k, 0.06, 0.022, 0.022), '#FFD75E');
        } else if (who === 'electric') {
            r('#FFF3B8', -0.13, -0.05, 0.055, 0.24); r('#FFF3B8', 0.075, -0.05, 0.055, 0.24); r('#FFF3B8', l, 0.07, w, 0.05);
            p.fill(rr(l, 0.18, w, 0.085, 0.04), '#5A3B22'); r('#FFD84A', -0.035, 0.185, 0.07, 0.065);
        } else if (who === 'fire') {
            r('#D8F04A', l, 0.06, w, 0.055); r('#D8F04A', l + 0.01, 0.175, w - 0.02, 0.05);
            if (!back) r('#1C2136', -0.015, -0.05, 0.03, 0.31);
        } else {
            p.fill(rr(-0.13, 0.03, 0.26, 0.17, 0.04), '#88A566'); r('#4C6135', -0.13, 0.105, 0.26, 0.025);
        }
    }
    p.stroke(body);
    if (back) pack(p, who, false, so);
}
function arms(p: Pen, who: HeroId, view: View, c: Pal, push: boolean): void {
    const big = who === 'bomb' ? 1.12 : 1;
    const arm = (x0: number, y0: number, x1: number, y1: number) => { p.seg(INK, 0.17, x0, y0, x1, y1).seg(c.shirt, 0.1, x0, y0, x1, y1).dot(c.glove, x1, y1, 0.07); };
    if (view === 'side') arm(0, 0.05, push ? 0.38 : 0.13, push ? 0.05 : 0.17);
    else for (const k of [-1, 1]) {
        if (view === 'back') arm(k * 0.23 * big, 0.04, k * 0.24 * big, push ? -0.24 : 0.15);
        else arm(k * 0.23 * big, 0.04, k * (push ? 0.2 : 0.27) * big, push ? 0.24 : 0.17);
    }
}
function head(p: Pen, who: HeroId, view: View, c: Pal, so: boolean): void {
    const side = view === 'side', back = view === 'back', hy = HY;
    if (who === 'bomb') p.box(c.hat2, -0.2, -0.09, 0.4, 0.1, 0.05);
    const eye = (x: number) => p.fill(el(x, hy + 0.045, so ? 0.04 : 0.027, so ? 0.04 : 0.036), so ? '#FFFFFF' : INK);
    if (who === 'bomb') {
        p.solid(el(0, hy - 0.02, 0.28, 0.28), c.hat);
        if (back) p.seg(c.hat2, 0.05, -0.16, hy, 0.16, hy);
        else {
            const v = rr(side ? -0.01 : -0.2, hy - 0.1, side ? 0.27 : 0.4, 0.24, 0.08);
            p.fill(v, so ? '#47433F' : '#D8C0A2');
            if (side) eye(0.12); else { eye(-0.085); eye(0.085); }
            p.fill(v, so ? '#28282C' : '#96E1FF', so ? 90 : 60).stroke(v);
            if (!so) p.stroke([side ? 0.04 : -0.14, hy + 0.06, side ? 0.1 : -0.07, hy - 0.05], '#FFFFFF', 0.03, false, 215);
        }
    } else {
        p.dot(c.skin, 0, hy, 0.225);
        if (!back) {
            if (side) eye(0.12); else { eye(-0.085); eye(0.085); }
            if (!so && who === 'miner') {
                p.fill(el(side ? 0.12 : -0.055, hy + 0.13, 0.07, 0.04, -0.25), '#6B3F22');
                if (!side) p.fill(el(0.055, hy + 0.13, 0.07, 0.04, 0.25), '#6B3F22');
            }
            if (!so && who === 'electric') {
                p.seg(INK, 0.05, side ? -0.2 : -0.21, hy + 0.035, 0.21, hy + 0.035);
                for (const x of side ? [0.12] : [-0.09, 0.09]) { p.dot('#9FE8FF', x, hy + 0.04, 0.07); eye(x); }
                p.seg(INK, 0.03, side ? 0.1 : -0.04, hy + 0.15, side ? 0.16 : 0.04, hy + 0.15);
            }
            if (!so && who === 'fire') p.seg(INK, 0.03, side ? 0.09 : -0.05, hy + 0.14, side ? 0.13 : 0, hy + 0.155, side ? 0.17 : 0.05, hy + 0.14);
        }
        const dome = (r: number, y: number) => p.solid(back ? el(0, y + 0.02, r, r) : el(0, y, r, r, 0, Math.PI, Math.PI * 2), c.hat);
        if (who === 'miner') {
            dome(0.25, hy - 0.02);
            p.fill(rr(-0.035, hy - 0.25, 0.07, back ? 0.42 : 0.2, 0.03), c.hat2);
            if (!back) p.box(c.hat, side ? -0.24 : -0.28, hy - 0.06, side ? 0.55 : 0.56, 0.07, 0.035);
        } else if (who === 'electric') {
            dome(0.25, hy - 0.03);
            if (!back) p.box(so ? c.hat : '#2F7FE0', side ? -0.24 : -0.26, hy - 0.08, side ? 0.55 : 0.52, 0.06, 0.03);
            if (!side) {
                const y = back ? hy : hy - 0.19, b: Pts = [];
                for (const [u, v] of [[0.03, -0.085], [-0.06, 0.02], [-0.005, 0.02], [-0.03, 0.09], [0.06, -0.02], [0.005, -0.02]]) b.push(u * 0.9, y + v * 0.9);
                p.fill(b, so ? c.hat2 : '#FFB400').stroke(b, INK, 0.02);
            }
        } else {
            if (back) p.solid(el(0, hy + 0.03, 0.31, 0.27), c.hat);
            dome(0.24, hy - 0.03);
            p.fill(rr(-0.03, hy - 0.27, 0.06, back ? 0.4 : 0.22, 0.03), c.hat2);
            if (!back) {
                p.box(c.hat, side ? -0.36 : -0.31, hy - 0.07, side ? 0.66 : 0.62, 0.075, 0.037);
                if (!side) p.solid([-0.075, hy - 0.22, 0.075, hy - 0.22, 0.06, hy - 0.09, 0, hy - 0.05, -0.06, hy - 0.09], so ? c.hat2 : '#FFD04A');
            }
        }
    }
    if (so) for (let i = 0; i < 3; i++) p.fill(el((i - 1) * 0.17, hy - 0.34 - (i % 2) * 0.09, 0.08, 0.08), '#BEBEC8', 150);
    else p.dot('#FFFBE0', side ? 0.2 : who === 'electric' || who === 'fire' ? 0.17 : 0, back ? hy - 0.24 : hy - (who === 'bomb' ? 0.2 : 0.14), 0.06);
}
/** Draw one layer of a hero; node centre = tile centre. Side view looks right. */
export function drawHeroLayer(g: Graphics, s: number, who: HeroId, view: View, layer: Layer, soot = false): void {
    const p = new Pen(g, s), c = soot ? SOOT : PAL[who];
    if (layer === 'shadow') p.fill(el(0, 0.4, 0.28 * (who === 'bomb' ? 1.12 : 1), 0.09), '#080A10', 115);
    else if (layer === 'leg0' || layer === 'leg1') {
        const x = (layer === 'leg0' ? -1 : 1) * (view === 'side' ? 0.07 : 0.115);
        p.box(c.leg, x - 0.075, 0.2, 0.15, 0.14, 0.03).box(c.boot, x - 0.085, 0.31, view === 'side' ? 0.21 : 0.17, 0.1, 0.04);
    } else if (layer === 'torso') torso(p, who, view, c, soot);
    else if (layer === 'head') head(p, who, view, c, soot);
    else arms(p, who, view, c, layer === 'push');
}
