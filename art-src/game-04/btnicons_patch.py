"""Adds icons to action buttons (result screens etc.) in games 01-04. Each game gets its OWN copy of the helper
(games must not share code). Run from app/assets/games."""
import re

HELPER = r'''
// ---------------------------------------------------------------- button icons (own copy in this game)
// Every action button has an icon (CLAUDE.md / design). Simple stroke icons drawn with Graphics in the label colour.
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
/** Puts an icon to the left of a centred label; the label moves right so icon + text stay centred. */
function addBtnIcon(label: Label, kind: BtnIcon, size: number, c: Color): void {
    label.updateRenderData(true);
    const tw = label.node.getComponent(UITransform)!.width || label.string.length * label.fontSize * 0.55;
    const gap = size * 0.45;
    const p = label.node.position;
    label.node.setPosition(p.x + (size + gap) / 2, p.y);
    const n = new Node('icon');
    n.layer = label.node.layer;
    n.addComponent(UITransform);
    label.node.parent!.addChild(n);
    drawBtnIcon(n.addComponent(Graphics), kind, p.x + (size + gap) / 2 - tw / 2 - gap - size / 2, p.y, size, c);
}
'''


def insert_helper(s):
    if 'function drawBtnIcon' in s:
        return s
    a = "const { ccclass } = _decorator;\n"
    assert a in s
    return s.replace(a, a + HELPER, 1)


def rep(s, a, b):
    assert a in s, a[:80]
    return s.replace(a, b, 1)


# ---- game-01 Bird Jump
p = 'game-01/scripts/BirdJump.ts'
s = insert_helper(open(p, encoding='utf-8').read())
s = rep(s, "private button(parent: Node, s: string, w: number, h: number, fill: Color, textCol: Color, onTap: () => void): Node {",
        "private button(parent: Node, s: string, w: number, h: number, fill: Color, textCol: Color, onTap: () => void, icon?: BtnIcon): Node {")
s = rep(s, "        makeText(n, s, Math.round(h * 0.34), textCol);\n",
        "        const lbl = makeText(n, s, Math.round(h * 0.34), textCol);\n        if (icon) addBtnIcon(lbl, icon, Math.round(h * 0.38), textCol);\n")
s = rep(s, "c[FRAME], c[DIGIT], () => this.ctx.requestTrialAgain())", "c[FRAME], c[DIGIT], () => this.ctx.requestTrialAgain(), 'ad')")
s = rep(s, "c[FRAME], c[DIGIT], () => this.ctx.requestRestart())", "c[FRAME], c[DIGIT], () => this.ctx.requestRestart(), 'retry')")
s = rep(s, "c[DIGIT], c[CIRCLE], () => this.ctx.requestExit())", "c[DIGIT], c[CIRCLE], () => this.ctx.requestExit(), 'map')")
open(p, 'w', encoding='utf-8').write(s)

# ---- game-02 ColorFind
p = 'game-02/scripts/ColorFind.ts'
s = insert_helper(open(p, encoding='utf-8').read())
s = rep(s, "private button(parent: Node, label: string, w: number, h: number, fill: string, textHex: string, onTap: () => void): Node {",
        "private button(parent: Node, label: string, w: number, h: number, fill: string, textHex: string, onTap: () => void, icon?: BtnIcon): Node {")
s = rep(s, "        makeText(face, label, h * 0.36, textHex, { serif: true });\n",
        "        const lbl = makeText(face, label, h * 0.36, textHex, { serif: true });\n        if (icon) addBtnIcon(lbl, icon, Math.round(h * 0.38), col(textHex));\n")
s = rep(s, "P.shu, P.washi, () => this.onPlay())", "P.shu, P.washi, () => this.onPlay(), 'play')")
s = rep(s, "P.shu, P.washi, () => this.ctx.requestTrialAgain())", "P.shu, P.washi, () => this.ctx.requestTrialAgain(), 'ad')")
s = rep(s, "P.shu, P.washi, () => this.ctx.requestRestart())", "P.shu, P.washi, () => this.ctx.requestRestart(), 'retry')")
s = rep(s, "P.washi, P.ink, () => this.ctx.requestExit())", "P.washi, P.ink, () => this.ctx.requestExit(), 'map')")
open(p, 'w', encoding='utf-8').write(s)

# ---- game-03 Ball Jump
p = 'game-03/scripts/BallJump.ts'
s = insert_helper(open(p, encoding='utf-8').read())
s = rep(s, "private button(parent: Node, s: string, w: number, h: number, primary: boolean, onTap: () => void): Node {",
        "private button(parent: Node, s: string, w: number, h: number, primary: boolean, onTap: () => void, icon?: BtnIcon): Node {")
s = rep(s, "        makeText(n, s, Math.round((primary ? 19 : 18) * U), primary ? C.white : C.text, w - 20 * U);\n",
        "        const tc = primary ? C.white : C.text;\n"
        "        const lbl = makeText(n, s, Math.round((primary ? 19 : 18) * U), tc, icon ? 0 : w - 20 * U);\n"
        "        if (icon) addBtnIcon(lbl, icon, Math.round(20 * U), tc);\n")
s = rep(s, "bw, bh, true, () => this.ctx.requestTrialAgain())", "bw, bh, true, () => this.ctx.requestTrialAgain(), 'ad')")
s = rep(s, "bw, bh, true, () => this.ctx.requestRestart())", "bw, bh, true, () => this.ctx.requestRestart(), 'retry')")
s = rep(s, "bw, bh, false, () => this.ctx.requestExit())", "bw, bh, false, () => this.ctx.requestExit(), 'map')")
open(p, 'w', encoding='utf-8').write(s)

# ---- game-04 Tí Rơi Tháp
p = 'game-04/scripts/TowerDrop.ts'
s = insert_helper(open(p, encoding='utf-8').read())
s = rep(s, "private button(parent: Node, s: string, w: number, h: number, fill: Color, onTap: () => void, size: number): Node {",
        "private button(parent: Node, s: string, w: number, h: number, fill: Color, onTap: () => void, size: number, icon?: BtnIcon): Node {")
s = rep(s, "        makeText(n, s, Math.round(size * U), INK, w - 20 * U);\n",
        "        const lbl = makeText(n, s, Math.round(size * U), INK, icon ? 0 : w - 20 * U);\n"
        "        if (icon) addBtnIcon(lbl, icon, Math.round(size * 1.05 * U), INK);\n")
s = rep(s, "C.orange, () => this.onPlay(), 22)", "C.orange, () => this.onPlay(), 22, 'play')")
s = rep(s, "C.cream, () => this.showTutorial(), 16)", "C.cream, () => this.showTutorial(), 16, 'help')")
s = rep(s, "        }, 16).setPosition(0, pBot + 36 * U);", "        }, 16, 'play').setPosition(0, pBot + 36 * U);")
s = rep(s, "() => this.ctx.requestTrialAgain(), 18)", "() => this.ctx.requestTrialAgain(), 18, 'ad')")
s = rep(s, "() => this.ctx.requestRestart(), 20)", "() => this.ctx.requestRestart(), 20, 'retry')")
s = rep(s, "() => this.ctx.requestExit(), 16)", "() => this.ctx.requestExit(), 16, 'map')")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
