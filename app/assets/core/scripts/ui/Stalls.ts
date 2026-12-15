import { Node, Graphics } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col } from './UiKit';

/**
 * TRIAL (XómGem street home, 2026-11-21): the six stall styles from the design canvas
 * ("6 kiểu gian hàng"), drawn with Graphics. Each stall is 124 x 136 mockup px; the shapes are
 * ported from the canvas SVGs (viewBox 0 0 124 136, y down).
 *
 * A locked stall keeps its shape but is drawn in grey and stands still.
 * Open stalls move a little (user 2026-12-15, "map chính không sinh động"): a few small parts are drawn on their own
 * child node and animated by tickStalls(dt) (called from MapScreen.update), each stall with its own random phase:
 *   bat  – the 3 goods on the counter hop one after another
 *   ngoi – the 2 red lanterns swing on their strings
 *   xe   – the umbrella rocks gently
 *   kiot – the light-board bulbs blink (red <-> yellow)
 *   leu  – the flag flutters
 *   ong  – the balcony plants sway
 * Which game gets which style: cycles by map order for now (stallKindFor). If the street design
 * is chosen, this can become a `stall` field in GameCatalog.ts.
 */
export type StallKind = 'bat' | 'ngoi' | 'xe' | 'kiot' | 'leu' | 'ong';

const CYCLE: StallKind[] = ['xe', 'bat', 'ngoi', 'kiot', 'leu', 'ong'];

export function stallKindFor(order: number): StallKind {
    return CYCLE[(Math.max(1, order) - 1) % CYCLE.length];
}

export const STALL_W = 124 * MOCK;

/** One moving part: `fn(t)` gets the stall's clock (s, with its random phase). Dropped when the node is destroyed. */
interface StallAnim { node: Node; t: number; fn: (t: number) => void; }
const anims: StallAnim[] = [];

/** Advance every open stall's small animations. Call once per frame (MapScreen.update). */
export function tickStalls(dt: number): void {
    for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        if (!a.node.isValid) { anims.splice(i, 1); continue; }
        a.t += dt;
        a.fn(a.t);
    }
}
export const STALL_H = 136 * MOCK;

/** Top of the name plate, mockup px from the top of the stall. */
export function stallPlateTop(kind: StallKind): number {
    return kind === 'xe' ? 66 : kind === 'leu' ? 88 : 86;
}

/** Where the "Try it" pill of a locked stall sits, mockup px from the top. */
export function stallPillTop(kind: StallKind): number {
    return ({ bat: 44, ngoi: 66, xe: 20, kiot: 40, leu: 64, ong: 22 } as Record<StallKind, number>)[kind];
}

function rgb(hex: string): [number, number, number] {
    const h = hex.replace('#', '');
    return [parseInt(h.substring(0, 2), 16), parseInt(h.substring(2, 4), 16), parseInt(h.substring(4, 6), 16)];
}

function toHex(r: number, g: number, b: number): string {
    const s = (v: number) => {
        const x = Math.max(0, Math.min(255, Math.round(v))).toString(16);
        return x.length < 2 ? '0' + x : x;
    };
    return '#' + s(r) + s(g) + s(b);
}

/** Blend `hex` towards white (to = 255) or black (to = 0) by `t`. */
function mix(hex: string, t: number, to: number): string {
    const [r, g, b] = rgb(hex);
    return toHex(r + (to - r) * t, g + (to - g) * t, b + (to - b) * t);
}

/** Light grey of the same brightness (locked stalls). */
function grey(hex: string): string {
    const [r, g, b] = rgb(hex);
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    const v = 150 + l * 0.38;
    return toHex(v, v - 3, v - 8);
}

/** Draws the stall artwork (no text) centred on a new node under `parent`. */
export function drawStall(parent: Node, kind: StallKind, color: string, locked: boolean): Node {
    const n = uiNode('stallArt', parent, STALL_W, STALL_H);
    const main = n.addComponent(Graphics);
    let g = main;
    const k = MOCK;
    // drawing origin in canvas px (stall centre = 62, 68); `part()` moves it to a pivot point
    let ox = 62, oy = 68;
    const X = (x: number) => (x - ox) * k;
    const Y = (y: number) => (oy - y) * k;
    const animate = !locked;
    const phase = Math.random() * 10;
    /** Open stalls: the next shapes go on a child node pivoting at (px, py) and moved by `fn` each frame. */
    const part = (name: string, px: number, py: number, fn: (node: Node, t: number, gr: Graphics) => void): Node => {
        const c = uiNode(name, n);
        c.setPosition((px - 62) * k, (68 - py) * k);
        g = c.addComponent(Graphics);
        g.lineJoin = Graphics.LineJoin.ROUND;
        g.lineCap = Graphics.LineCap.ROUND;
        ox = px; oy = py;
        const gr = g;
        anims.push({ node: c, t: phase, fn: (t) => fn(c, t, gr) });
        return c;
    };
    /** Back to the stall's own Graphics. */
    const back = () => { g = main; ox = 62; oy = 68; };
    const C = (hex: string) => (locked ? grey(hex) : hex);
    const ink = col(CoreColors.ink);
    const white = '#FFFFFF';
    const tint = mix(color, 0.6, 255);
    const shade = mix(color, 0.3, 0);
    g.lineJoin = Graphics.LineJoin.ROUND;
    g.lineCap = Graphics.LineCap.ROUND;

    const fs = (fill: string | null, stroke: number) => {
        if (fill) { g.fillColor = col(C(fill)); g.fill(); }
        if (stroke > 0) { g.lineWidth = stroke * k; g.strokeColor = ink; g.stroke(); }
    };
    const rect = (x: number, y: number, w: number, h: number, r = 0) => {
        if (r > 0) g.roundRect(X(x), Y(y + h), w * k, h * k, r * k);
        else g.rect(X(x), Y(y + h), w * k, h * k);
    };
    const poly = (pts: number[]) => {
        g.moveTo(X(pts[0]), Y(pts[1]));
        for (let i = 2; i < pts.length; i += 2) g.lineTo(X(pts[i]), Y(pts[i + 1]));
        g.close();
    };
    const circ = (x: number, y: number, r: number) => g.circle(X(x), Y(y), r * k);
    const ell = (x: number, y: number, rx: number, ry: number) => g.ellipse(X(x), Y(y), rx * k, ry * k);
    const line = (x1: number, y1: number, x2: number, y2: number, w: number, hex: string = CoreColors.ink) => {
        g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2));
        g.lineWidth = w * k; g.strokeColor = col(hex === CoreColors.ink ? hex : C(hex)); g.stroke();
    };
    /** Half ellipse below (down = true, scallops) or above (dome) the line y = cy. */
    const half = (cx: number, cy: number, rx: number, ry: number, down: boolean) => {
        const s = down ? 1 : -1;
        const K = 0.5523;
        g.moveTo(X(cx - rx), Y(cy));
        g.bezierCurveTo(X(cx - rx), Y(cy + s * K * ry), X(cx - K * rx), Y(cy + s * ry), X(cx), Y(cy + s * ry));
        g.bezierCurveTo(X(cx + K * rx), Y(cy + s * ry), X(cx + rx), Y(cy + s * K * ry), X(cx + rx), Y(cy));
        g.close();
    };

    switch (kind) {
        case 'bat': {        // A · market stall with a striped awning
            rect(14, 30, 7, 72); fs('#8D5524', 3);
            rect(103, 30, 7, 72); fs('#8D5524', 3);
            rect(21, 38, 82, 52); fs(tint, 3);
            // goods on the counter: hop one after another
            const goods: [number, () => void][] = [
                [38, () => { circ(38, 60, 7); fs(CoreColors.yellow, 2.5); }],
                [62, () => { rect(54, 51, 16, 18, 3); fs(color, 2.5); }],
                [86, () => { circ(86, 60, 7); fs(CoreColors.red, 2.5); }],
            ];
            goods.forEach(([x, draw], i) => {
                if (animate) part('good', x, 67, (node, t) => {
                    const s = Math.sin(t * 2.2 - i * 0.8);
                    node.setPosition(node.position.x, (1 * k) + (s > 0.75 ? (s - 0.75) / 0.25 * 5 * k : 0));
                });
                draw();
                back();
            });
            const sw = 116 / 6;
            for (let i = 0; i < 6; i++) { rect(4 + i * sw, 8, sw, 26); fs(i % 2 ? white : color, 0); }
            rect(4, 8, 116, 26, 3); fs(null, 3);
            for (let i = 0; i < 6; i++) { half(4 + i * sw + sw / 2, 34, sw / 2, sw / 2, true); fs(i % 2 ? white : color, 2.5); }
            break;
        }
        case 'ngoi': {       // B · tiled-roof shop with lanterns
            rect(14, 40, 96, 62); fs('#FFF6E5', 3);
            rect(40, 54, 44, 40); fs('#5C3A1E', 3);
            poly([2, 46, 22, 14, 102, 14, 122, 46]); fs(color, 3);
            line(17, 22, 107, 22, 2.5, shade); line(12, 30, 112, 30, 2.5, shade); line(7, 38, 117, 38, 2.5, shade);
            rect(16, 7, 92, 9, 4.5); fs(shade, 3);
            circ(13, 9, 5); fs(shade, 2.5);
            circ(111, 9, 5); fs(shade, 2.5);
            [24, 100].forEach((x, j) => {
                if (animate) part('lantern', x, 46, (node, t) => { node.angle = 7 * Math.sin(t * 1.8 + j * 0.9); });
                line(x, 46, x, 52, 2);
                ell(x, 60, 6, 8); fs(CoreColors.red, 2.5);
                line(x, 68, x, 71, 2, CoreColors.yellow);      // tassel
                back();
            });
            break;
        }
        case 'xe': {         // C · street cart with an umbrella
            rect(60, 40, 4, 26); fs(CoreColors.ink, 0);
            if (animate) part('umbrella', 62, 44, (node, t) => { node.angle = 3.5 * Math.sin(t * 1.4); });
            half(62, 44, 56, 38, false); fs(color, 0);
            poly([62, 6, 32, 44, 48, 44]); fs(white, 0);
            poly([62, 6, 76, 44, 92, 44]); fs(white, 0);
            half(62, 44, 56, 38, false); fs(null, 3);
            circ(62, 6, 4); fs(CoreColors.yellow, 2.5);
            back();
            rect(8, 60, 108, 56, 8); fs(tint, 3);
            line(116, 72, 122, 62, 3);
            for (const x of [30, 94]) {
                circ(x, 122, 11); fs('#495057', 3);
                circ(x, 122, 3.5); fs(white, 0);
            }
            break;
        }
        case 'kiot': {       // D · kiosk with a light board and a half-open shutter
            rect(8, 24, 108, 84, 6); fs(color, 3);
            rect(16, 4, 92, 24, 8); fs(CoreColors.ink, 0);
            const bulbs = (swap: boolean) => {
                for (let i = 0; i < 6; i++) { circ(27 + i * 14, 16, 3.5); fs((i % 2 === 0) === swap ? CoreColors.red : CoreColors.yellow, 0); }
            };
            if (animate) {
                let on: boolean | null = null;
                part('bulbs', 62, 68, (_node, t, gr) => {
                    const now = Math.floor(t / 0.5) % 2 === 1;
                    if (now === on) return;
                    on = now;
                    gr.clear();
                    const keep = g; g = gr; bulbs(now); g = keep;
                });
                back();
            } else bulbs(false);
            rect(18, 36, 88, 28); fs('#DEE2E6', 2.5);
            for (const y of [42, 48, 54, 60]) line(18, y, 106, y, 2, '#868E96');
            rect(18, 64, 88, 26); fs('#343A40', 2.5);
            break;
        }
        case 'leu': {        // E · fair tent with a flag
            line(62, 1, 62, 13, 2.5);
            if (animate) part('flag', 62, 5, (node, t) => {
                node.setScale(0.8 + 0.2 * (0.5 + 0.5 * Math.sin(t * 4.5)), 1 + 0.08 * Math.sin(t * 4.5 + 1.2), 1);
            });
            poly([62, 1, 78, 5, 62, 9]); fs(CoreColors.yellow, 2);
            back();
            rect(16, 48, 92, 54); fs(tint, 3);
            g.moveTo(X(44), Y(102)); g.lineTo(X(44), Y(76));
            g.quadraticCurveTo(X(62), Y(58), X(80), Y(76));
            g.lineTo(X(80), Y(102)); g.close(); fs('#5C3A1E', 3);
            poly([62, 12, 10, 50, 36, 50]); fs(color, 0);
            poly([62, 12, 36, 50, 62, 50]); fs(white, 0);
            poly([62, 12, 62, 50, 88, 50]); fs(color, 0);
            poly([62, 12, 88, 50, 114, 50]); fs(white, 0);
            poly([62, 12, 114, 50, 10, 50]); fs(null, 3);
            for (let i = 0; i < 8; i++) { half(16.5 + i * 13, 50, 6.5, 6.5, true); fs(i % 2 ? white : color, 2.2); }
            break;
        }
        case 'ong': {        // F · narrow tube house with a balcony
            rect(22, 10, 80, 94); fs(color, 3);
            rect(18, 2, 88, 12, 3); fs(shade, 3);
            rect(36, 20, 52, 22, 3); fs('#BDE0FE', 2.5);
            line(62, 20, 62, 42, 2.5);
            for (let x = 38; x <= 86; x += 8) line(x, 46, x, 58, 2);
            rect(30, 56, 64, 4); fs('#FFF6E5', 2);
            rect(28, 43, 68, 4); fs('#FFF6E5', 2);
            ([[36, 40, 5], [50, 39, 6], [88, 40, 5]] as const).forEach(([x, y, r], j) => {
                if (animate) part('plant', x, y + r, (node, t) => {
                    node.angle = 6 * Math.sin(t * 1.6 + j * 1.1);
                    node.setScale(1, 1 + 0.06 * Math.sin(t * 2.4 + j), 1);
                });
                circ(x, y, r); fs(CoreColors.green, 2);
                back();
            });
            rect(16, 64, 92, 14, 3); fs(tint, 3);
            rect(30, 78, 64, 24); fs('#343A40', 2.5);
            break;
        }
    }
    return n;
}
