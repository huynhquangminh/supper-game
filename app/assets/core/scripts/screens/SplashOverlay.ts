import { Node, Graphics, Label, UIOpacity, tween, Vec3, view } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, BORDER, uiNode, col, label, roundRect } from '../ui/UiKit';
import { drawAppLogo, drawWordmark } from '../ui/Logo';
import { i18n } from '../services/I18nService';
import { storage } from '../services/StorageService';
import { coreSfx } from '../services/CoreSfxService';

const KEY_OPENS = 'app.opens';
/** Splash length (user, 2026-11-22): ~3 s so the loading bar visibly runs, with sound. */
const SPLASH_MIN_MS = 3000;

/**
 * S1 – animated splash (drawn over the map, which is built underneath while it shows).
 * - At least SPLASH_MIN_MS (3 s, user 2026-11-22); from the 2nd open: tap to skip.
 * - Each letter of the app name pops in with a rising "bụp"; "ta-da" when the bar is full, then the cloud whoosh.
 * - No "Tap to start" step (removed 2026-11-24); in a browser, sound stays blocked until the first tap.
 * - Ends when BOTH the minimum time passed and `markReady()` was called.
 * - Exit: logo zooms + fades, then two cloud halves slide apart to reveal the street.
 */
export class SplashOverlay {
    private readonly root: Node;
    private readonly content: Node;
    private readonly bg: Node;
    private readonly barFill: Graphics;
    private readonly w: number;
    private readonly h: number;
    private readonly minMs: number;
    private started = Date.now();
    private begun = false;
    private titlePending = false;
    private tapHint: Label | null = null;
    private ready = false;
    private skipped = false;
    private finished = false;
    private progress = 0;

    constructor(parent: Node, private readonly onDone: () => void) {
        const size = view.getVisibleSize();
        this.w = size.width; this.h = size.height;
        const opens = storage.get<number>(KEY_OPENS, 0) + 1;
        storage.set(KEY_OPENS, opens);
        this.minMs = SPLASH_MIN_MS;

        this.root = uiNode('Splash', parent, this.w, this.h);
        this.bg = uiNode('bg', this.root, this.w, this.h);
        const g = this.bg.addComponent(Graphics);
        g.fillColor = col(CoreColors.cream);
        g.rect(-this.w / 2 - 5, -this.h / 2 - 5, this.w + 10, this.h + 10); g.fill();
        this.bg.on(Node.EventType.TOUCH_END, () => {
            if (!this.begun) { this.begin(); return; }                  // first tap in a browser = start (unlocks sound)
            if (opens > 1) { this.skipped = true; this.tryFinish(); }
        });

        this.content = uiNode('content', this.root, this.w, this.h);
        const logo = drawAppLogo(this.content, 150 * MOCK);
        logo.setPosition(0, 150 * MOCK);
        logo.setScale(new Vec3(0.01, 0.01, 1));
        tween(logo).to(0.45, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

        // loading bar
        const bar = uiNode('bar', this.content, 230 * MOCK, 22 * MOCK);
        bar.setPosition(0, -110 * MOCK);
        const track = bar.addComponent(Graphics);
        track.fillColor = col(CoreColors.white); track.lineWidth = BORDER; track.strokeColor = col(CoreColors.ink);
        roundRect(track, 0, 0, 230 * MOCK, 22 * MOCK, 11 * MOCK); track.fill(); track.stroke();
        this.barFill = uiNode('fill', bar).addComponent(Graphics);
        this.setProgress(0.1);
        if (opens > 1) label(this.content, i18n.t('splash.tapToSkip'), { size: 14 * MOCK, bold: false, color: CoreColors.muted }).node.setPosition(0, -this.h / 2 + 160 * MOCK);

        // no "Tap to start" step any more (user, 2026-11-24): the splash always starts right away.
        // In a browser that has not been tapped yet, sounds stay silent until the first tap (browser rule).
        this.begin();
    }

    /** Starts the timed part: bar creeping, minimum time, title (if fonts are ready). */
    private begin(): void {
        if (this.begun) return;
        this.begun = true;
        this.started = Date.now();
        this.tapHint?.node.destroy();
        this.tapHint = null;
        // fake-but-honest progress: creeps towards 90% until ready, the last 10% when the minimum time is over
        const creep = { v: 0.1 };
        tween(creep).to(this.minMs / 1000 - 0.3, { v: 0.9 }, { easing: 'sineOut', onUpdate: () => this.setProgress(creep.v) }).start();
        setTimeout(() => this.tryFinish(), this.minMs + 20);
        if (this.titlePending) this.drawTitle();
    }

    /** Call after fonts are loaded: letters bounce in one by one (each with a rising "bụp"). */
    showTitle(): void {
        if (this.begun) this.drawTitle();
        else this.titlePending = true;
    }

    private drawTitle(): void {
        this.titlePending = false;
        const word = drawWordmark(this.content, i18n.t('app.name'), 56 * MOCK);
        word.setPosition(0, 10 * MOCK);
        word.children.forEach((ch, i) => {
            ch.setScale(new Vec3(0.01, 0.01, 1));
            tween(ch).delay(0.15 + i * 0.11)
                .call(() => coreSfx.pop(i))
                .to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        });
        const tag = label(this.content, i18n.t('app.tagline'), { size: 20 * MOCK, bold: false });
        tag.node.setPosition(0, -50 * MOCK);
        const op = tag.node.addComponent(UIOpacity);
        op.opacity = 0;
        tween(op).delay(0.3 + word.children.length * 0.11).to(0.3, { opacity: 255 }).start();
    }

    /** Everything the map needs is loaded. */
    markReady(): void {
        this.ready = true;
        this.tryFinish();
    }

    private setProgress(v: number): void {
        this.progress = Math.max(this.progress, v);
        const w = 230 * MOCK, h = 22 * MOCK;
        const g = this.barFill;
        // the creeping tween can still tick after the splash was skipped / destroyed (bug 2026-12-04: Preview error
        // "Cannot read properties of null (reading 'r')" in Graphics.fill)
        if (!g || !g.isValid || !g.node || !g.node.isValid) return;
        g.clear();
        g.fillColor = col(CoreColors.yellow);
        g.roundRect(-w / 2 + 3 * MOCK, -h / 2 + 3 * MOCK, Math.max(h - 6 * MOCK, (w - 6 * MOCK) * this.progress), h - 6 * MOCK, (h - 6 * MOCK) / 2);
        g.fill();
    }

    private tryFinish(): void {
        if (this.finished || !this.ready || !this.begun) return;
        if (!this.skipped && Date.now() - this.started < this.minMs) return;
        this.finished = true;
        // 0) bar runs to 100 % + "ta-da"; 1) logo + title zoom and fade
        const fill = { v: this.progress };
        const op = this.content.addComponent(UIOpacity);
        tween(fill).to(0.3, { v: 1 }, { onUpdate: () => this.setProgress(fill.v) })
            .call(() => coreSfx.play('nameDone', 0.9))
            .delay(0.35)
            .call(() => {
                tween(this.content).to(0.3, { scale: new Vec3(1.25, 1.25, 1) }, { easing: 'quadIn' }).start();
                tween(op).to(0.3, { opacity: 0 }).call(() => this.openClouds()).start();
            })
            .start();
    }

    /** 2) cream background is replaced by two cloud halves that slide apart. */
    private openClouds(): void {
        const left = this.cloudHalf(-1), right = this.cloudHalf(1);
        this.bg.destroy();
        this.content.destroy();
        const dx = this.w * 0.75;
        coreSfx.play('cloudOpen');
        tween(left).to(0.55, { position: new Vec3(-dx, 0, 0) }, { easing: 'quadIn' }).start();
        tween(right).to(0.55, { position: new Vec3(dx, 0, 0) }, { easing: 'quadIn' })
            .call(() => { this.root.destroy(); this.onDone(); }).start();
    }

    /** Half-screen cloud with a bumpy inner edge (side = -1 left, +1 right). */
    private cloudHalf(side: number): Node {
        const n = uiNode(side < 0 ? 'cloudL' : 'cloudR', this.root, this.w, this.h);
        const g = n.addComponent(Graphics);
        const r = 46 * MOCK, step = 74 * MOCK;
        const bumps: [number, number][] = [];
        for (let y = -this.h / 2 - r; y <= this.h / 2 + r; y += step) bumps.push([side * ((bumps.length % 2) ? 14 : -6) * MOCK, y]);
        g.fillColor = col(CoreColors.ink);
        bumps.forEach(([x, y]) => g.circle(x, y, r + BORDER * 0.6));
        g.fill();
        g.fillColor = col(CoreColors.white);
        bumps.forEach(([x, y]) => g.circle(x, y, r - BORDER * 0.4));
        const x0 = side < 0 ? -this.w / 2 - 20 : 0;
        g.rect(x0, -this.h / 2 - 20, this.w / 2 + 20, this.h + 40);
        g.fill();
        // keep the bumps only on the inner (centre) side: cover the outer half of each bump
        return n;
    }
}
