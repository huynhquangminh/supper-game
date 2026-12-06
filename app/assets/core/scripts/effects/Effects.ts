import { Node, Graphics, UIOpacity, tween, Vec3 } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col } from '../ui/UiKit';

const CONFETTI = [CoreColors.red, CoreColors.blue, CoreColors.green, CoreColors.yellow, CoreColors.purple, CoreColors.pink];

/** O3: burst of confetti around (x, y) in `parent` coordinates. Cleans itself up. */
export function confettiBurst(parent: Node, x: number, y: number, count = 28): void {
    for (let i = 0; i < count; i++) {
        const n = uiNode('confetti', parent, 10 * MOCK, 16 * MOCK);
        const g = n.addComponent(Graphics);
        g.fillColor = col(CONFETTI[i % CONFETTI.length]);
        g.lineWidth = 2 * MOCK; g.strokeColor = col(CoreColors.ink);
        g.rect(-5 * MOCK, -8 * MOCK, 10 * MOCK, 16 * MOCK); g.fill(); g.stroke();
        n.setPosition(x, y);
        n.angle = Math.random() * 360;
        const a = Math.random() * Math.PI * 2;
        const dist = (70 + Math.random() * 110) * MOCK;
        const up = new Vec3(x + Math.cos(a) * dist, y + Math.sin(a) * dist + 40 * MOCK, 0);
        const down = new Vec3(up.x + (Math.random() - 0.5) * 40 * MOCK, up.y - (120 + Math.random() * 80) * MOCK, 0);
        const op = n.addComponent(UIOpacity);
        tween(n).to(0.45, { position: up, angle: n.angle + 200 }, { easing: 'quadOut' })
            .to(0.9, { position: down, angle: n.angle + 500 }, { easing: 'quadIn' })
            .call(() => n.destroy()).start();
        tween(op).delay(0.85).to(0.5, { opacity: 0 }).start();
    }
}

/** O3: the padlock shakes, then pops off and fades. */
export function breakLock(lock: Node, done: () => void): void {
    tween(lock)
        .to(0.06, { angle: -14 }).to(0.06, { angle: 14 }).to(0.06, { angle: -14 }).to(0.06, { angle: 14 })
        .to(0.06, { angle: 0 })
        .to(0.18, { scale: new Vec3(1.5, 1.5, 1) }, { easing: 'quadOut' })
        .call(done)
        .start();
    const op = lock.getComponent(UIOpacity) ?? lock.addComponent(UIOpacity);
    tween(op).delay(0.3).to(0.18, { opacity: 0 }).start();
}

/** Scale "pop" (0 -> 1 with overshoot). */
export function popIn(n: Node, delay = 0): void {
    n.setScale(new Vec3(0.01, 0.01, 1));
    tween(n).delay(delay).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
}

/** Move `n` along a cubic Bézier (start, c1, c2, end) with a little hop. */
export function runAlong(n: Node, p0: Vec3, c1: Vec3, c2: Vec3, p1: Vec3, duration: number, done: () => void): void {
    const state = { t: 0 };
    const at = (t: number) => {
        const u = 1 - t;
        const x = u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x;
        const y = u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y;
        const hop = Math.abs(Math.sin(t * Math.PI * 4)) * 14 * MOCK;
        n.setPosition(x, y + hop);
    };
    at(0);
    tween(state).to(duration, { t: 1 }, { easing: 'sineInOut', onUpdate: () => at(state.t) }).call(done).start();
}

/** O3: white puffs that swell and fade along a horizontal line (clouds drifting away). */
export function cloudPuffs(parent: Node, width: number, y: number, count = 9): void {
    for (let i = 0; i < count; i++) {
        const r = (28 + Math.random() * 22) * MOCK;
        const n = uiNode('puff', parent, r * 2, r * 2);
        const g = n.addComponent(Graphics);
        g.fillColor = col(CoreColors.white);
        g.lineWidth = 3 * MOCK; g.strokeColor = col(CoreColors.ink);
        g.circle(0, 0, r); g.fill(); g.stroke();
        const x = -width / 2 + (i + 0.5) * (width / count) + (Math.random() - 0.5) * 30 * MOCK;
        n.setPosition(x, y);
        const op = n.addComponent(UIOpacity);
        const drift = new Vec3(x + (Math.random() - 0.5) * 60 * MOCK, y + (40 + Math.random() * 60) * MOCK, 0);
        tween(n).delay(0.2 + Math.random() * 0.2)
            .to(0.9, { position: drift, scale: new Vec3(1.6, 1.6, 1) }, { easing: 'quadOut' })
            .call(() => n.destroy()).start();
        tween(op).delay(0.35).to(0.75, { opacity: 0 }).start();
    }
}
