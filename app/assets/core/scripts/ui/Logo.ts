import { Node, Graphics, Label, LabelOutline } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { uiNode, col, applyFont } from './UiKit';

/** Relative glyph widths (bold sans) used to lay out the coloured wordmark. */
const GLYPH_W: Record<string, number> = { M: 0.84, i: 0.3, x: 0.56, a: 0.56, p: 0.6, G: 0.72, X: 0.64, 'ó': 0.6, o: 0.6, m: 0.9, e: 0.56 };
// (XómGem: 'X', 'ó', 'G', 'e' + a big shared 'M'; MixMapG letters kept for old names)
const WORD_COLORS = ['#FF5A4E', '#FFC93C', '#3DD68C', '#4AA8FF', '#9B6BFF', '#FF8A3D', '#FF6FB1'];

/**
 * One-line wordmark (splash): each letter its own colour with a thick ink outline (splash style).
 * Centred on (0,0). `align: 'left'` puts the left edge at x = 0 instead.
 */
export function drawWordmark(parent: Node, text: string, fontSize: number, align: 'center' | 'left' = 'center'): Node {
    const n = uiNode('wordmark', parent);
    const widths = [...text].map((ch) => (GLYPH_W[ch] ?? 0.62) * fontSize);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = align === 'left' ? 0 : -total / 2;
    [...text].forEach((ch, i) => {
        const ln = uiNode('ch', n, widths[i] + 10, fontSize * 1.3);
        ln.setPosition(x + widths[i] / 2, 0);
        const l = ln.addComponent(Label);
        applyFont(l, true);
        l.fontSize = fontSize;
        l.lineHeight = Math.round(fontSize * 1.2);
        l.string = ch;
        l.color = col(WORD_COLORS[i % WORD_COLORS.length]);
        const o = ln.addComponent(LabelOutline);
        o.color = col(CoreColors.ink);
        o.width = Math.max(2, Math.round(fontSize * 0.09));
        x += widths[i];
    });
    return n;
}

/**
 * App logo (XómGem, chosen 2026-11-24): village gate – red roof, blue posts, green plaque on a yellow tile.
 * Replaces the MixMapG "Bản đồ gấp" logo (removed with the map home).
 * Drawn from the canvas SVG (viewBox 38 x 38, y down). `size` = tile width; centred on the tile.
 */
export function drawGateLogo(parent: Node, size: number, name = 'logo'): Node {
    const n = uiNode(name, parent, size, size * 1.05);
    const g = n.addComponent(Graphics);
    const k = size / 38;
    const X = (x: number) => (x - 19) * k;
    const Y = (y: number) => (19.5 - y) * k;
    const ink = col(CoreColors.ink);
    const rrect = (x: number, y: number, w: number, h: number, r: number) =>
        g.roundRect(X(x), Y(y + h), w * k, h * k, r * k);
    const fillStroke = (fill: string, stroke: number) => {
        g.fillColor = col(fill); g.fill();
        if (stroke > 0) { g.lineWidth = stroke * k; g.strokeColor = ink; g.stroke(); }
    };
    g.lineJoin = Graphics.LineJoin.ROUND;
    rrect(1.5, 3.5, 35, 35, 9); fillStroke(CoreColors.ink, 0);
    rrect(1.5, 1.5, 35, 35, 9); fillStroke(CoreColors.yellow, 3);
    g.moveTo(X(5), Y(16)); g.lineTo(X(19), Y(7)); g.lineTo(X(33), Y(16)); g.close();
    fillStroke(CoreColors.red, 2.5);
    rrect(10, 16, 4, 16, 0.5); fillStroke(CoreColors.blue, 2);
    rrect(24, 16, 4, 16, 0.5); fillStroke(CoreColors.blue, 2);
    rrect(12.5, 18, 13, 6, 1.5); fillStroke(CoreColors.green, 2);
    return n;
}

/** The app logo (village gate). */
export function drawAppLogo(parent: Node, size: number, name = 'logo'): Node {
    return drawGateLogo(parent, size, name);
}

/**
 * Header wordmark (2026-11-21): stacked. Both words end with the same letter,
 * so it is drawn once, big, on the right and shared by the two lines:
 *     Xó ┐
 *        M
 *     Ge ┘
 * `text` = the app name ("XómGem" / "XomGem"); split before the second capital letter.
 * Falls back to the one-line wordmark if the name does not have that shape. Left edge at x = 0.
 */
export function drawStackedWordmark(parent: Node, text: string, fontSize: number): Node {
    const chars = [...text];
    let cut = -1;
    for (let i = 1; i < chars.length; i++) {
        if (chars[i] !== chars[i].toLowerCase()) { cut = i; break; }
    }
    const w1 = cut > 0 ? chars.slice(0, cut) : [];
    const w2 = cut > 0 ? chars.slice(cut) : [];
    const last1 = w1[w1.length - 1], last2 = w2[w2.length - 1];
    if (w1.length < 2 || w2.length < 2 || last1.toLowerCase() !== last2.toLowerCase()) {
        return drawWordmark(parent, text, fontSize, 'left');
    }
    const n = uiNode('wordmark', parent);
    const gw = (ch: string, size: number) => (GLYPH_W[ch] ?? 0.62) * size;
    let colorIdx = 0;
    const put = (ch: string, x: number, y: number, size: number) => {
        const w = gw(ch, size);
        const ln = uiNode('ch', n, w + 10, size * 1.3);
        ln.setPosition(x + w / 2, y);
        const l = ln.addComponent(Label);
        applyFont(l, true);
        l.fontSize = size;
        l.lineHeight = Math.round(size * 1.2);
        l.string = ch;
        l.color = col(WORD_COLORS[colorIdx++ % WORD_COLORS.length]);
        const o = ln.addComponent(LabelOutline);
        o.color = col(CoreColors.ink);
        o.width = Math.max(2, Math.round(size * 0.09));
        return w;
    };
    const top = w1.slice(0, -1), bottom = w2.slice(0, -1);
    const half = fontSize * 0.5;
    let x = 0;
    top.forEach((ch) => { x += put(ch, x, half, fontSize); });
    const topW = x;
    x = 0;
    bottom.forEach((ch) => { x += put(ch, x, -half, fontSize); });
    const colW = Math.max(topW, x);
    const big = fontSize * 2.05;
    put(last1.toUpperCase(), colW + fontSize * 0.06, -fontSize * 0.04, big);
    return n;
}
