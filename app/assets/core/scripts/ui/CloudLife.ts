import { Node, Graphics, UIOpacity } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col, label } from './UiKit';

/**
 * Life inside the cloud bank above the last visible stall (user 2026-12-15: the plain "Còn nhiều game phía trên"
 * area looked dull). Everything is drawn in mapLayer units inside the cloud holder, starting at `bottom`
 * (the cloud edge) and going up ~420 MOCK:
 *   - 3 misty stall silhouettes with a "?" (games still hidden), bobbing gently
 *   - soft fog puffs drifting sideways in front of / behind them (wrap around)
 *   - yellow sparkles twinkling at random spots
 *   - the "more games" chip bobbing, with 3 chevrons above it pulsing upwards
 * Animated from MapScreen.update() via tick(dt) (no looping tweens, so nothing runs on a destroyed node).
 */
/** Height (MOCK) above the cloud edge that the street can scroll to, so the whole cloud scene is visible (2026-12-15). */
export const CLOUD_LIFE_H = 430;

const FOG = '#E7EBF2', FOG_EDGE = '#C9D0DB', FOG_DARK = '#A9B2C0';

interface Bob { node: Node; x: number; y: number; amp: number; speed: number; phase: number }
interface Drift { node: Node; x: number; y: number; speed: number }
interface Spark { node: Node; op: UIOpacity; t: number; period: number; delay: number }

export class CloudLife {
    private time = 0;
    private bobs: Bob[] = [];
    private drifts: Drift[] = [];
    private sparks: Spark[] = [];
    private chevrons: UIOpacity[] = [];
    private chip: Bob | null = null;

    constructor(private readonly holder: Node, private readonly w: number, private readonly bottom: number, chipNode: Node) {
        const M = MOCK;
        const back = uiNode('fogBack', holder);
        back.setSiblingIndex(1);   // above the white cloud graphics, below the chip
        // fog puffs behind the silhouettes
        for (const [fx, fy, s, sp] of [[-0.35, 300, 1.1, 7], [0.3, 380, 1.3, -5], [0.05, 210, 0.9, 6]] as const) {
            this.drifts.push(this.puff(back, fx * this.w, bottom + fy * M, s, sp));
        }
        // mystery stalls (left / right of the hidden street, and one far away in the middle)
        for (const [fx, fy, s, a] of [[-0.3, 175, 1, 255], [0.3, 245, 0.92, 255], [0.02, 340, 0.7, 170]] as const) {
            const n = uiNode('mystery', back, 110 * M, 110 * M);
            this.drawStall(n.addComponent(Graphics), s);
            const q = label(n, '?', { size: Math.round(30 * M * s), color: FOG_DARK });
            q.node.setPosition(0, -6 * M * s);
            n.addComponent(UIOpacity).opacity = a;
            const x = fx * this.w, y = bottom + fy * M;
            n.setPosition(x, y);
            this.bobs.push({ node: n, x, y, amp: 4 * M, speed: 1.6 + Math.random() * 0.6, phase: Math.random() * 6 });
        }
        // fog puffs in front
        for (const [fx, fy, s, sp] of [[-0.1, 150, 1.0, -8], [0.42, 200, 0.8, 9], [-0.45, 260, 0.85, -6]] as const) {
            this.drifts.push(this.puff(back, fx * this.w, bottom + fy * M, s, sp));
        }
        // sparkles
        for (let i = 0; i < 7; i++) {
            const n = uiNode('spark', back, 20 * M, 20 * M);
            const g = n.addComponent(Graphics);
            this.drawSpark(g, (6 + Math.random() * 5) * M);
            const op = n.addComponent(UIOpacity); op.opacity = 0;
            this.sparks.push({ node: n, op, t: 0, period: 1.4 + Math.random() * 1.2, delay: Math.random() * 2.5 });
            this.placeSpark(n);
        }
        // chip bob + chevrons above it
        const cy = chipNode.position.y;
        this.chip = { node: chipNode, x: chipNode.position.x, y: cy, amp: 3 * M, speed: 2.4, phase: 0 };
        for (let i = 0; i < 3; i++) {
            const n = uiNode('chev', holder, 30 * M, 14 * M);
            n.setPosition(0, cy + (30 + i * 13) * M);
            const g = n.addComponent(Graphics);
            g.lineWidth = 3.5 * M; g.strokeColor = col(CoreColors.ink);
            g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            g.moveTo(-9 * M, -4 * M); g.lineTo(0, 4 * M); g.lineTo(9 * M, -4 * M); g.stroke();
            const op = n.addComponent(UIOpacity); op.opacity = 60;
            this.chevrons.push(op);
        }
    }

    tick(dt: number): void {
        if (!this.holder.isValid) return;
        this.time += dt;
        const t = this.time, M = MOCK;
        for (const b of this.bobs) {
            if (b.node.isValid) b.node.setPosition(b.x, b.y + Math.sin(t * b.speed + b.phase) * b.amp);
        }
        const c = this.chip;
        if (c && c.node.isValid) c.node.setPosition(c.x, c.y + Math.sin(t * c.speed) * c.amp);
        const half = this.w / 2 + 90 * M;
        for (const d of this.drifts) {
            if (!d.node.isValid) continue;
            d.x += d.speed * M * dt;
            if (d.x > half) d.x = -half; else if (d.x < -half) d.x = half;
            d.node.setPosition(d.x, d.y);
        }
        for (const s of this.sparks) {
            if (!s.node.isValid) continue;
            if (s.delay > 0) { s.delay -= dt; continue; }
            s.t += dt;
            const k = s.t / s.period;
            if (k >= 1) { s.t = 0; s.delay = 0.3 + Math.random() * 1.5; s.op.opacity = 0; this.placeSpark(s.node); continue; }
            const v = Math.sin(Math.PI * k);
            s.op.opacity = Math.round(255 * v);
            s.node.setScale(0.4 + 0.6 * v, 0.4 + 0.6 * v, 1);
            s.node.angle = k * 90;
        }
        // chevrons light up one after another, bottom to top (loop 1.2 s)
        this.chevrons.forEach((op, i) => {
            if (!op.isValid) return;
            const p = ((t / 1.2) - i * 0.22) % 1;
            const v = p < 0 ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, p * 1.6)));
            op.opacity = Math.round(50 + 205 * v);
        });
    }

    private puff(parent: Node, x: number, y: number, s: number, speed: number): Drift {
        const M = MOCK;
        const n = uiNode('fogPuff', parent, 160 * M * s, 70 * M * s);
        const g = n.addComponent(Graphics);
        const parts: [number, number, number][] = [[-38, 0, 26], [-8, 10, 32], [26, 2, 27], [50, -6, 18], [-60, -8, 16]];
        g.fillColor = col(FOG_EDGE);
        parts.forEach(([px, py, r]) => g.circle(px * M * s, py * M * s - 2 * M, (r + 2) * M * s));
        g.fill();
        g.fillColor = col(FOG);
        parts.forEach(([px, py, r]) => g.circle(px * M * s, py * M * s, r * M * s));
        g.fill();
        n.addComponent(UIOpacity).opacity = 235;
        n.setPosition(x, y);
        return { node: n, x, y, speed };
    }

    /** Small market tent silhouette in fog colours (roof, flag, body, counter). */
    private drawStall(g: Graphics, s: number): void {
        const M = MOCK * s, lw = 2.5 * MOCK;
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.ROUND;
        g.lineWidth = lw; g.strokeColor = col(FOG_EDGE);
        // body
        g.fillColor = col(FOG); g.roundRect(-38 * M, -40 * M, 76 * M, 52 * M, 6 * M); g.fill(); g.stroke();
        // roof
        g.fillColor = col('#DCE1E9');
        g.moveTo(-48 * M, 12 * M); g.lineTo(0, 44 * M); g.lineTo(48 * M, 12 * M); g.close(); g.fill(); g.stroke();
        // scalloped valance
        g.fillColor = col('#DCE1E9');
        for (let i = 0; i < 6; i++) g.circle(-40 * M + i * 16 * M, 10 * M, 8 * M);
        g.fill();
        // flag on top
        g.moveTo(0, 44 * M); g.lineTo(0, 60 * M); g.stroke();
        g.fillColor = col(FOG_EDGE);
        g.moveTo(0, 60 * M); g.lineTo(14 * M, 55 * M); g.lineTo(0, 50 * M); g.close(); g.fill();
        // counter
        g.fillColor = col('#DCE1E9'); g.roundRect(-42 * M, -44 * M, 84 * M, 10 * M, 4 * M); g.fill(); g.stroke();
    }

    private drawSpark(g: Graphics, r: number): void {
        g.fillColor = col(CoreColors.yellow);
        g.moveTo(0, r); g.lineTo(r * 0.28, r * 0.28); g.lineTo(r, 0); g.lineTo(r * 0.28, -r * 0.28);
        g.lineTo(0, -r); g.lineTo(-r * 0.28, -r * 0.28); g.lineTo(-r, 0); g.lineTo(-r * 0.28, r * 0.28); g.close(); g.fill();
        g.fillColor = col(CoreColors.white); g.circle(0, 0, r * 0.22); g.fill();
    }

    private placeSpark(n: Node): void {
        const M = MOCK;
        const x = (Math.random() - 0.5) * (this.w - 60 * M);
        const y = this.bottom + (110 + Math.random() * 300) * M;
        n.setPosition(x, y);
    }
}
