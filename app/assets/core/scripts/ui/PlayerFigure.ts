import { Node, Graphics } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col } from './UiKit';

/**
 * The player's little person on the XómGem street (approved designs, canvas
 * "XómGem — Nhân vật người chơi", https://claude.ai/artifact/Ryui4spwW7xhAu62kwPyeK):
 * style A "Bé Tròn" and style C "Phố Teen", each male / female (user, 2026-11-22).
 * Coordinates below are the canvas SVG's (viewBox 80×110, y down, feet ~y 98); Pen converts them.
 * Legs and arms are child nodes so they can swing while walking (step()).
 */
export type FigureStyle = 'A' | 'C';
export type FigureGender = 'm' | 'f';

const K = 0.85 * MOCK;          // svg unit -> node unit (same height as the old avatar)
const INK = CoreColors.ink;
const SKIN = '#FFD8A8';

/** Draws with canvas-SVG coordinates relative to a pivot (ox, oy). */
class Pen {
    constructor(readonly g: Graphics, private ox = 40, private oy = 60) {
        g.lineJoin = Graphics.LineJoin.ROUND;
        g.lineCap = Graphics.LineCap.ROUND;
    }
    x(v: number): number { return (v - this.ox) * K; }
    y(v: number): number { return (this.oy - v) * K; }
    M(x: number, y: number): this { this.g.moveTo(this.x(x), this.y(y)); return this; }
    L(x: number, y: number): this { this.g.lineTo(this.x(x), this.y(y)); return this; }
    Q(cx: number, cy: number, x: number, y: number): this { this.g.quadraticCurveTo(this.x(cx), this.y(cy), this.x(x), this.y(y)); return this; }
    Z(): this { this.g.close(); return this; }
    circle(cx: number, cy: number, r: number): this { this.g.circle(this.x(cx), this.y(cy), r * K); return this; }
    ellipse(cx: number, cy: number, rx: number, ry: number): this { this.g.ellipse(this.x(cx), this.y(cy), rx * K, ry * K); return this; }
    rrect(x: number, y: number, w: number, h: number, r: number): this { this.g.roundRect(this.x(x), this.y(y + h), w * K, h * K, r * K); return this; }
    fill(hex: string, alpha = 1): this { this.g.fillColor = col(hex, alpha); this.g.fill(); return this; }
    stroke(width = 3, hex = INK): this { this.g.lineWidth = width * K; this.g.strokeColor = col(hex); this.g.stroke(); return this; }
    paint(hex: string, width = 3): this { return this.fill(hex).stroke(width); }
}

function part(parent: Node, name: string, px: number, py: number): Pen {
    const n = uiNode(name, parent);
    n.setPosition((px - 40) * K, (60 - py) * K);
    return new Pen(n.addComponent(Graphics), px, py);
}

function face(p: Pen, cx: number, cy: number): void {
    p.circle(cx - 6, cy, 2.1).circle(cx + 6, cy, 2.1).fill(INK);
    p.circle(cx - 10, cy + 5, 2.6).circle(cx + 10, cy + 5, 2.6).fill(CoreColors.pink, 0.55);
    p.M(cx - 3, cy + 6).Q(cx, cy + 9, cx + 3, cy + 6).stroke(2);
}

export class PlayerFigure {
    readonly root: Node;
    private legs: Node[] = [];
    private arms: Node[] = [];
    private torso: Node;
    private phase = false;
    private restTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(parent: Node, readonly style: FigureStyle, readonly gender: FigureGender) {
        this.root = uiNode('figure', parent);
        const m = gender === 'm';
        const A = style === 'A';
        const shirt = A ? (m ? CoreColors.blue : CoreColors.pink) : (m ? CoreColors.yellow : CoreColors.green);

        // shadow
        part(this.root, 'shadow', 40, 60).ellipse(40, 101, 18, 4.5).fill(INK, 0.2);
        // legs (pivot at the hip)
        for (const hx of [34, 46]) {
            const p = part(this.root, 'leg', hx, 84);
            p.rrect(hx - 4, 82, 8, 15, 3).fill(A ? INK : '#3B4A8C');
            if (!A) p.rrect(hx - 6, 94, 12, 6, 3).paint(CoreColors.white, 2);
            this.legs.push(p.g.node);
        }
        this.torso = uiNode('torso', this.root);
        const back = new Pen(uiNode('back', this.torso).addComponent(Graphics));
        if (!A && m) back.rrect(20, 56, 40, 26, 8).paint(CoreColors.green);          // backpack
        // arms (pivot at the shoulder)
        for (const [sx, ax] of [[24, 19], [56, 52]]) {
            const p = part(this.torso, 'arm', sx, 62);
            p.rrect(ax, 62, 9, 18, 4.5).paint(shirt);
            p.circle(ax + 4.5, 81, 3.5).paint(SKIN, 2);
            this.arms.push(p.g.node);
        }
        const f = new Pen(uiNode('front', this.torso).addComponent(Graphics));
        if (A) {
            f.rrect(23, 58, 34, 28, 11).paint(shirt);
            if (!m) f.M(54, 30).Q(68, 34, 64, 52).Q(60, 46, 54, 44).Z().paint('#5C3A1E');   // ponytail
            f.circle(40, 40, 19).paint(SKIN);
            if (m) {
                f.M(21, 40).Q(20, 18, 40, 19).Q(60, 18, 59, 40).Q(55, 30, 50, 31).L(47, 25).L(43, 31).L(38, 25).L(34, 31).Q(26, 30, 21, 40).Z().paint('#5C3A1E');
            } else {
                f.M(21, 42).Q(19, 18, 40, 19).Q(61, 18, 59, 42).Q(56, 30, 44, 28).Q(36, 34, 21, 42).Z().paint('#5C3A1E');
                f.M(53, 22).L(60, 17).L(60, 27).Z().M(53, 22).L(46, 17).L(47, 27).Z().paint(CoreColors.red, 2);   // bow
            }
            face(f, 40, 44);
        } else {
            f.rrect(23, 57, 34, 30, 10).paint(shirt);
            f.M(30, 76).L(50, 76).L(48, 84).L(32, 84).Z().stroke(2);                         // hoodie pocket
            if (m) {
                f.M(37, 58).L(36, 68).M(43, 58).L(44, 68).stroke(2);                         // hoodie strings
                f.M(25, 60).L(27, 84).M(55, 60).L(53, 84).stroke(3, '#2F9E44');              // backpack straps
            } else {
                f.M(27, 59).L(54, 84).stroke(3, CoreColors.red);                              // crossbody strap
                f.rrect(48, 79, 12, 9, 3).paint(CoreColors.red, 2);                          // bag
                f.circle(25, 22, 7.5).circle(55, 22, 7.5).paint('#3A2A20');                  // hair buns
            }
            f.circle(40, 40, 18).paint(SKIN);
            if (m) {
                f.M(22, 37).Q(22, 20, 40, 20).Q(58, 20, 58, 37).L(58, 38).L(22, 38).Z().paint(CoreColors.red);   // cap
                f.M(50, 34).L(66, 36).Q(66, 40, 58, 40).L(50, 39).Z().paint(CoreColors.red);                    // brim
                f.circle(40, 22, 2).fill(INK);
            } else {
                f.M(22, 44).Q(20, 20, 40, 21).Q(60, 20, 58, 44).Q(54, 32, 46, 30).Q(36, 37, 22, 44).Z().paint('#3A2A20');
            }
            face(f, 40, 45);
        }
        this.pose(0, 0, 8, 8, 0);
    }

    /** Angles in canvas-SVG degrees (clockwise); Cocos angles are counter-clockwise. */
    private pose(legL: number, legR: number, armL: number, armR: number, bob: number): void {
        this.legs[0].angle = -legL; this.legs[1].angle = -legR;
        this.arms[0].angle = -armL; this.arms[1].angle = armR;
        this.torso.setPosition(0, bob * K);
    }

    /** One step: legs / arms swing to the other side; back to standing when no step follows. */
    step(): void {
        if (!this.root.isValid) return;
        this.phase = !this.phase;
        if (this.phase) this.pose(-20, 16, 22, 4, 2);
        else this.pose(16, -20, 4, 22, 2);
        if (this.restTimer) clearTimeout(this.restTimer);
        this.restTimer = setTimeout(() => { if (this.root.isValid) this.pose(0, 0, 8, 8, 0); }, 320);
    }
}
