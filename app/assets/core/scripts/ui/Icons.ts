import { Graphics } from 'cc';
import { MOCK } from './UiKit';

/**
 * Simple line icons drawn with Graphics (24-unit box like the mockup, y axis points UP).
 * Each function expects strokeColor/lineWidth already set.
 */
const K = MOCK; // 24 mockup px * MOCK ≈ 44 design units

export function drawBell(g: Graphics): void {
    g.moveTo(-6 * K, -5 * K);
    g.lineTo(-6 * K, 2 * K);
    g.bezierCurveTo(-6 * K, 10 * K, 6 * K, 10 * K, 6 * K, 2 * K);
    g.lineTo(6 * K, -5 * K);
    g.moveTo(-9 * K, -5 * K);
    g.lineTo(9 * K, -5 * K);
    g.stroke();
    g.circle(0, -8.5 * K, 1.6 * K);
    g.stroke();
}

export function drawTrophy(g: Graphics): void {
    g.moveTo(-6 * K, 9 * K);
    g.lineTo(6 * K, 9 * K);
    g.lineTo(6 * K, 3 * K);
    g.bezierCurveTo(6 * K, -3 * K, -6 * K, -3 * K, -6 * K, 3 * K);
    g.close();
    g.stroke();
    // handles
    g.moveTo(-6 * K, 6 * K); g.bezierCurveTo(-11 * K, 6 * K, -11 * K, 1 * K, -6 * K, 1 * K);
    g.moveTo(6 * K, 6 * K); g.bezierCurveTo(11 * K, 6 * K, 11 * K, 1 * K, 6 * K, 1 * K);
    // stem + base
    g.moveTo(0, -2 * K); g.lineTo(0, -6 * K);
    g.moveTo(-5 * K, -9 * K); g.lineTo(5 * K, -9 * K);
    g.moveTo(-3 * K, -6 * K); g.lineTo(3 * K, -6 * K);
    g.stroke();
}

export function drawGear(g: Graphics): void {
    for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        g.moveTo(Math.cos(a) * 6.5 * K, Math.sin(a) * 6.5 * K);
        g.lineTo(Math.cos(a) * 9.5 * K, Math.sin(a) * 9.5 * K);
    }
    g.stroke();
    g.circle(0, 0, 6.5 * K); g.stroke();
    g.circle(0, 0, 2.8 * K); g.stroke();
}

export function drawLock(g: Graphics, scale = 1): void {
    const k = K * scale;
    g.roundRect(-8 * k, -9 * k, 16 * k, 11 * k, 2 * k);
    g.stroke();
    g.moveTo(-5 * k, 2 * k);
    g.lineTo(-5 * k, 5 * k);
    g.bezierCurveTo(-5 * k, 11 * k, 5 * k, 11 * k, 5 * k, 5 * k);
    g.lineTo(5 * k, 2 * k);
    g.stroke();
}

export function drawMusic(g: Graphics): void {
    g.moveTo(-3 * K, -6 * K); g.lineTo(-3 * K, 7 * K); g.lineTo(9 * K, 9 * K); g.lineTo(9 * K, -4 * K);
    g.stroke();
    g.circle(-6 * K, -6 * K, 3 * K); g.stroke();
    g.circle(6 * K, -4 * K, 3 * K); g.stroke();
}

export function drawVolume(g: Graphics): void {
    g.moveTo(-1 * K, 7 * K); g.lineTo(-6 * K, 3 * K); g.lineTo(-10 * K, 3 * K); g.lineTo(-10 * K, -3 * K);
    g.lineTo(-6 * K, -3 * K); g.lineTo(-1 * K, -7 * K); g.close();
    g.stroke();
    g.moveTo(3.5 * K, 3.5 * K); g.bezierCurveTo(6 * K, 1.5 * K, 6 * K, -1.5 * K, 3.5 * K, -3.5 * K);
    g.moveTo(7 * K, 7 * K); g.bezierCurveTo(11.5 * K, 3 * K, 11.5 * K, -3 * K, 7 * K, -7 * K);
    g.stroke();
}

export function drawPause(g: Graphics): void {
    g.roundRect(-6 * K, -7 * K, 4 * K, 14 * K, 1 * K);
    g.roundRect(2 * K, -7 * K, 4 * K, 14 * K, 1 * K);
    g.stroke();
}

export function drawAlert(g: Graphics): void {
    g.moveTo(0, 9 * K); g.lineTo(10 * K, -8 * K); g.lineTo(-10 * K, -8 * K); g.close();
    g.stroke();
    g.moveTo(0, 3 * K); g.lineTo(0, -1 * K);
    g.stroke();
    g.circle(0, -4.5 * K, 0.6 * K);
    g.stroke();
}

export function drawEdit(g: Graphics): void {
    g.moveTo(-7 * K, -7 * K); g.lineTo(-6 * K, -2.5 * K); g.lineTo(4 * K, 7.5 * K); g.lineTo(7.5 * K, 4 * K);
    g.lineTo(-2.5 * K, -6 * K); g.close();
    g.stroke();
    g.moveTo(1.5 * K, 5 * K); g.lineTo(5 * K, 1.5 * K);
    g.stroke();
}

export function drawPhone(g: Graphics, scale = 1): void {
    const k = K * scale;
    g.roundRect(-5 * k, -10 * k, 10 * k, 20 * k, 2 * k);
    g.stroke();
    g.moveTo(-1 * k, -7.5 * k); g.lineTo(1 * k, -7.5 * k);
    g.stroke();
}

export function drawLink(g: Graphics): void {
    // two chain links
    g.roundRect(-9 * K, -2.5 * K, 10 * K, 6 * K, 3 * K);
    g.roundRect(-1 * K, -3.5 * K, 10 * K, 6 * K, 3 * K);
    g.stroke();
}

export function drawShield(g: Graphics): void {
    g.moveTo(0, 9 * K);
    g.lineTo(7.5 * K, 6 * K);
    g.lineTo(7.5 * K, 0);
    g.bezierCurveTo(7.5 * K, -5 * K, 3 * K, -8 * K, 0, -9.5 * K);
    g.bezierCurveTo(-3 * K, -8 * K, -7.5 * K, -5 * K, -7.5 * K, 0);
    g.lineTo(-7.5 * K, 6 * K);
    g.close();
    g.stroke();
    g.moveTo(-3 * K, 0); g.lineTo(-0.5 * K, -2.5 * K); g.lineTo(3.5 * K, 2.5 * K);
    g.stroke();
}

export function drawTrash(g: Graphics): void {
    g.moveTo(-8 * K, 5 * K); g.lineTo(8 * K, 5 * K);
    g.moveTo(-3 * K, 5 * K); g.lineTo(-3 * K, 7.5 * K); g.lineTo(3 * K, 7.5 * K); g.lineTo(3 * K, 5 * K);
    g.stroke();
    g.moveTo(-6 * K, 5 * K); g.lineTo(-5 * K, -8 * K); g.lineTo(5 * K, -8 * K); g.lineTo(6 * K, 5 * K);
    g.stroke();
    g.moveTo(-2 * K, 1.5 * K); g.lineTo(-2 * K, -4.5 * K);
    g.moveTo(2 * K, 1.5 * K); g.lineTo(2 * K, -4.5 * K);
    g.stroke();
}

export function drawGift(g: Graphics): void {
    g.roundRect(-8 * K, -8 * K, 16 * K, 10 * K, 1.5 * K);
    g.roundRect(-9 * K, 2 * K, 18 * K, 4 * K, 1 * K);
    g.stroke();
    g.moveTo(0, 6 * K); g.lineTo(0, -8 * K);
    g.stroke();
    g.moveTo(0, 6 * K); g.bezierCurveTo(-3 * K, 11 * K, -8 * K, 9 * K, -5 * K, 6 * K);
    g.moveTo(0, 6 * K); g.bezierCurveTo(3 * K, 11 * K, 8 * K, 9 * K, 5 * K, 6 * K);
    g.stroke();
}

export function drawUser(g: Graphics): void {
    g.circle(0, 4 * K, 4 * K); g.stroke();
    g.moveTo(-8 * K, -9 * K); g.bezierCurveTo(-8 * K, -1 * K, 8 * K, -1 * K, 8 * K, -9 * K); g.stroke();
}

export function drawBack(g: Graphics): void {
    g.moveTo(3 * K, 6 * K); g.lineTo(-3 * K, 0); g.lineTo(3 * K, -6 * K); g.stroke();
}

export function drawClock(g: Graphics): void {
    g.circle(0, 0, 9 * K); g.stroke();
    g.moveTo(0, 5 * K); g.lineTo(0, 0); g.lineTo(3 * K, -2 * K); g.stroke();
}

/** Wi-Fi arcs with a slash (offline, M13). */
export function drawWifiOff(g: Graphics): void {
    for (const [r, a] of [[10, 0.75], [6.5, 0.72], [3, 0.7]] as const) {
        const a0 = Math.PI / 2 - a, a1 = Math.PI / 2 + a;
        for (let i = 0; i <= 10; i++) {
            const t = a0 + (a1 - a0) * i / 10, x = Math.cos(t) * r * K, y = (Math.sin(t) * r - 6) * K;
            if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
    }
    g.circle(0, -6 * K, 1.2 * K); g.stroke();
    g.moveTo(-8 * K, 7 * K); g.lineTo(8 * K, -9 * K); g.stroke();
}

export function drawSync(g: Graphics): void {
    g.moveTo(8 * K, 1 * K); g.bezierCurveTo(8 * K, 8 * K, -3 * K, 11 * K, -7 * K, 4 * K);
    g.moveTo(-8 * K, -1 * K); g.bezierCurveTo(-8 * K, -8 * K, 3 * K, -11 * K, 7 * K, -4 * K);
    g.stroke();
    g.moveTo(7 * K, -9 * K); g.lineTo(7 * K, -4 * K); g.lineTo(2 * K, -4 * K);
    g.moveTo(-7 * K, 9 * K); g.lineTo(-7 * K, 4 * K); g.lineTo(-2 * K, 4 * K);
    g.stroke();
}

export function drawStar(g: Graphics): void {
    const pts: number[] = [];
    for (let i = 0; i < 10; i++) {
        const r = (i % 2 === 0 ? 9 : 4) * K;
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.close(); g.stroke();
}

export function drawSparkle(g: Graphics): void {
    g.moveTo(0, 9 * K); g.lineTo(2 * K, 2 * K); g.lineTo(9 * K, 0); g.lineTo(2 * K, -2 * K);
    g.lineTo(0, -9 * K); g.lineTo(-2 * K, -2 * K); g.lineTo(-9 * K, 0); g.lineTo(-2 * K, 2 * K);
    g.close(); g.stroke();
}

// ---- action-button icons (24-unit box, y up) ----

export function drawPlay(g: Graphics): void {
    g.moveTo(-5 * K, 7.5 * K); g.lineTo(8 * K, 0); g.lineTo(-5 * K, -7.5 * K); g.close();
    g.fillColor = g.strokeColor; g.fill(); g.stroke();
}

export function drawRefresh(g: Graphics): void {
    // open circle with an arrow head at the top right
    g.moveTo(7.5 * K, 3 * K);
    g.bezierCurveTo(5 * K, 10 * K, -6 * K, 10.5 * K, -8 * K, 2 * K);
    g.bezierCurveTo(-10 * K, -7 * K, 1 * K, -11 * K, 6.5 * K, -5 * K);
    g.stroke();
    g.moveTo(8.5 * K, 9 * K); g.lineTo(7.5 * K, 3 * K); g.lineTo(1.5 * K, 4 * K);
    g.stroke();
}

export function drawMap(g: Graphics): void {
    g.moveTo(-9 * K, 7 * K); g.lineTo(-3 * K, 9 * K); g.lineTo(3 * K, 7 * K); g.lineTo(9 * K, 9 * K);
    g.lineTo(9 * K, -7 * K); g.lineTo(3 * K, -9 * K); g.lineTo(-3 * K, -7 * K); g.lineTo(-9 * K, -9 * K); g.close();
    g.stroke();
    g.moveTo(-3 * K, 9 * K); g.lineTo(-3 * K, -7 * K);
    g.moveTo(3 * K, 7 * K); g.lineTo(3 * K, -9 * K);
    g.stroke();
}

export function drawCheck(g: Graphics): void {
    g.moveTo(-8 * K, 0); g.lineTo(-2.5 * K, -5.5 * K); g.lineTo(8.5 * K, 6 * K);
    g.stroke();
}

export function drawCross(g: Graphics): void {
    g.moveTo(-6.5 * K, 6.5 * K); g.lineTo(6.5 * K, -6.5 * K);
    g.moveTo(-6.5 * K, -6.5 * K); g.lineTo(6.5 * K, 6.5 * K);
    g.stroke();
}

export function drawVideo(g: Graphics): void {
    g.roundRect(-10 * K, -6 * K, 13 * K, 12 * K, 2 * K);
    g.stroke();
    g.moveTo(3 * K, 2 * K); g.lineTo(9.5 * K, 5.5 * K); g.lineTo(9.5 * K, -5.5 * K); g.lineTo(3 * K, -2 * K);
    g.stroke();
}

/** Leave / quit: door with an arrow going out. */
export function drawExit(g: Graphics): void {
    g.moveTo(1 * K, 9 * K); g.lineTo(-8 * K, 9 * K); g.lineTo(-8 * K, -9 * K); g.lineTo(1 * K, -9 * K);
    g.stroke();
    g.moveTo(-2 * K, 0); g.lineTo(9 * K, 0);
    g.moveTo(5 * K, 4 * K); g.lineTo(9 * K, 0); g.lineTo(5 * K, -4 * K);
    g.stroke();
}

export function drawDownload(g: Graphics): void {
    g.moveTo(0, 9 * K); g.lineTo(0, -4 * K);
    g.moveTo(-5 * K, 1 * K); g.lineTo(0, -4 * K); g.lineTo(5 * K, 1 * K);
    g.moveTo(-8 * K, -9 * K); g.lineTo(8 * K, -9 * K);
    g.stroke();
}

export function drawArrowRight(g: Graphics): void {
    g.moveTo(-8 * K, 0); g.lineTo(8 * K, 0);
    g.moveTo(3 * K, 5 * K); g.lineTo(8 * K, 0); g.lineTo(3 * K, -5 * K);
    g.stroke();
}
