import { _decorator, Component, Node, Graphics, Label, UITransform, Layers, Color, HorizontalTextAlignment, tween, Vec3 } from 'cc';
import { registerGame, GameContext, GameModule, RoundOutcome } from '../../../core/scripts/gamehost/GameHost';
const { ccclass } = _decorator;

/**
 * game-00-demo – "Chạm nhanh" (Quick Tap): a 20-second tapping game used to test GameHost.
 * It is also the reference for writing real games:
 *  - imports ONLY core/scripts/gamehost/GameHost
 *  - draws its own look (dark navy + cyan), not Core's style
 *  - leaves ctx.reservedTopLeft empty for Core's pause button
 *  - owns its start and result screens (result follows the common layout)
 */
const NS = 'game-00-demo';
const ROUND_SECONDS = 20;
const COMBO_GAP = 0.6;          // seconds between taps to keep the combo

const C = {
    bg: '#14213D', panel: '#1F3160', cyan: '#2EC4B6', pink: '#FF5D8F', gold: '#FFD166', white: '#FFFFFF', soft: '#B8C4E0',
};

const STRINGS = {
    vi: {
        title: 'Chạm nhanh', subtitle: 'Game demo GameHost', best: 'Kỷ lục: {score}', play: 'Chơi',
        hint: 'Chạm vòng tròn thật nhanh trong {s} giây.\nChạm liên tục để nhân điểm!', tap: 'CHẠM!',
        combo: 'x{m} combo!', score: 'Điểm', newBest: 'Kỷ lục mới!', bestLine: 'Điểm cao nhất: {score}',
        rank: 'Hạng tạm thời: #{rank}', again: 'Chơi lại', toMap: 'Về bản đồ', trialAgain: 'Chơi thử thêm',
        trialNote: 'Ván chơi thử – không tính hạng', unlocked: 'Đã mở khóa {game}!',
    },
    en: {
        title: 'Quick Tap', subtitle: 'GameHost demo game', best: 'Best: {score}', play: 'Play',
        hint: 'Tap the circle as fast as you can for {s} seconds.\nKeep tapping to multiply your score!', tap: 'TAP!',
        combo: 'x{m} combo!', score: 'Score', newBest: 'New best!', bestLine: 'Your best: {score}',
        rank: 'Temporary rank: #{rank}', again: 'Play again', toMap: 'Back to map', trialAgain: 'Try again',
        trialNote: 'Trial round – not ranked', unlocked: '{game} unlocked!',
    },
};

/** Drives DemoGame.tick() every frame (a GameModule is a plain class, not a Component). */
@ccclass('Game00DemoTicker')
export class Game00DemoTicker extends Component {
    owner: DemoGame | null = null;
    update(dt: number): void { this.owner?.tick(dt); }
}

// ---------------------------------------------------------------- tiny local drawing helpers (own style)

function node(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    parent.addChild(n);
    return n;
}
function color(hex: string): Color { return new Color().fromHEX(hex); }
function text(parent: Node, s: string, size: number, hex = C.white, bold = true, width = 0): Label {
    const n = node('text', parent, width, size * 1.4);
    const l = n.addComponent(Label);
    l.useSystemFont = true; l.fontFamily = 'Arial';
    l.string = s; l.fontSize = size; l.lineHeight = Math.round(size * 1.3);
    l.isBold = bold; l.color = color(hex);
    l.horizontalAlign = HorizontalTextAlignment.CENTER;
    if (width) { l.overflow = Label.Overflow.RESIZE_HEIGHT; }
    return l;
}
function pill(parent: Node, s: string, w: number, h: number, fill: string, onTap: () => void, textHex = C.bg): Node {
    const n = node('pill', parent, w, h);
    const g = n.addComponent(Graphics);
    g.fillColor = color(fill);
    g.roundRect(-w / 2, -h / 2, w, h, h / 2);
    g.fill();
    text(n, s, h * 0.36, textHex);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(new Vec3(0.95, 0.95, 1)));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(new Vec3(1, 1, 1)));
    n.on(Node.EventType.TOUCH_END, () => { n.setScale(new Vec3(1, 1, 1)); onTap(); });
    return n;
}

// ---------------------------------------------------------------- the game

type Phase = 'start' | 'playing' | 'result';

export class DemoGame implements GameModule {
    private screen: Node | null = null;
    private phase: Phase = 'start';
    private paused = false;
    private timeLeft = ROUND_SECONDS;
    private playedMs = 0;
    private score = 0;
    private taps = 0;
    private streak = 0;
    private sinceLastTap = 99;
    private scoreLabel: Label | null = null;
    private timeLabel: Label | null = null;
    private comboLabel: Label | null = null;
    private circle: Node | null = null;
    private lastOutcome: RoundOutcome | null = null;
    private readonly ticker: Game00DemoTicker;

    constructor(private readonly ctx: GameContext) {
        ctx.registerStrings(STRINGS);
        const bg = node('bg', ctx.root, ctx.width, ctx.height);
        const g = bg.addComponent(Graphics);
        g.fillColor = color(C.bg);
        g.rect(-ctx.width / 2, -ctx.height / 2, ctx.width, ctx.height);
        g.fill();
        this.ticker = ctx.root.addComponent(Game00DemoTicker);
        this.ticker.owner = this;
    }

    private t(key: string, params?: Record<string, string | number>): string { return this.ctx.t(key, params); }

    private newScreen(): Node {
        this.screen?.destroy();
        this.screen = node('screen', this.ctx.root, this.ctx.width, this.ctx.height);
        return this.screen;
    }

    // ---------------------------------------------------------------- GameModule (called by Core)

    start(): void { this.showStart(); }

    pause(): void { this.paused = true; }

    resume(): void { this.paused = false; }

    restart(): void {
        this.paused = false;
        this.beginRound();
    }

    onLanguageChanged(): void {
        if (this.phase === 'start') this.showStart();
        else if (this.phase === 'result' && this.lastOutcome) this.showResult(this.lastOutcome);
    }

    destroy(): void {
        if (this.ticker) this.ticker.owner = null;
        this.screen = null;
    }

    // ---------------------------------------------------------------- screens

    private showStart(): void {
        this.phase = 'start';
        const s = this.newScreen();
        const h = this.ctx.height;
        text(s, this.t('title'), 64).node.setPosition(0, h * 0.22);
        text(s, this.t('subtitle'), 26, C.soft, false).node.setPosition(0, h * 0.22 - 70);
        text(s, this.t('best', { score: this.ctx.info.bestScore }), 34, C.gold).node.setPosition(0, h * 0.05);
        text(s, this.t('hint', { s: ROUND_SECONDS }), 24, C.soft, false, 560).node.setPosition(0, -h * 0.06);
        pill(s, this.t('play'), 320, 110, C.cyan, () => this.beginRound()).setPosition(0, -h * 0.2);
    }

    private beginRound(): void {
        this.phase = 'playing';
        this.timeLeft = ROUND_SECONDS;
        this.playedMs = 0;
        this.score = 0; this.taps = 0; this.streak = 0; this.sinceLastTap = 99;
        const s = this.newScreen();
        const { width: w, height: h } = this.ctx;
        // HUD stays out of the reserved top-left corner
        text(s, this.t('score'), 26, C.soft, false).node.setPosition(0, h / 2 - this.ctx.reservedTopLeft.height - 10);
        this.scoreLabel = text(s, '0', 96);
        this.scoreLabel.node.setPosition(0, h / 2 - this.ctx.reservedTopLeft.height - 90);
        this.timeLabel = text(s, `${ROUND_SECONDS}s`, 40, C.gold);
        this.timeLabel.node.setPosition(w / 2 - 80, h / 2 - 70);
        this.comboLabel = text(s, '', 34, C.pink);
        this.comboLabel.node.setPosition(0, h / 2 - this.ctx.reservedTopLeft.height - 170);

        const r = 190;
        const c = node('circle', s, r * 2, r * 2);
        c.setPosition(0, -h * 0.12);
        const g = c.addComponent(Graphics);
        g.fillColor = color(C.panel); g.circle(0, -10, r); g.fill();
        g.fillColor = color(C.cyan); g.circle(0, 0, r); g.fill();
        text(c, this.t('tap'), 64, C.bg);
        c.on(Node.EventType.TOUCH_START, () => this.onTap());
        this.circle = c;
        this.ctx.roundStarted();
    }

    private onTap(): void {
        if (this.phase !== 'playing' || this.paused) return;
        this.taps++;
        this.streak = this.sinceLastTap <= COMBO_GAP ? this.streak + 1 : 1;
        this.sinceLastTap = 0;
        const mult = Math.min(3, 1 + Math.floor(this.streak / 10));
        this.score += mult;
        if (this.scoreLabel) this.scoreLabel.string = String(this.score);
        if (this.comboLabel) this.comboLabel.string = mult > 1 ? this.t('combo', { m: mult }) : '';
        if (this.circle) {
            this.circle.setScale(new Vec3(0.93, 0.93, 1));
            tween(this.circle).to(0.08, { scale: new Vec3(1, 1, 1) }).start();
        }
    }

    /** Called every frame by the ticker. */
    tick(dt: number): void {
        if (this.phase !== 'playing' || this.paused) return;
        this.playedMs += dt * 1000;
        this.sinceLastTap += dt;
        this.timeLeft -= dt;
        if (this.timeLabel) this.timeLabel.string = `${Math.max(0, Math.ceil(this.timeLeft))}s`;
        if (this.timeLeft <= 0) this.endRound();
    }

    private endRound(): void {
        this.phase = 'result';
        const outcome = this.ctx.roundEnded({
            score: this.score,
            durationMs: Math.round(this.playedMs),
            actions: this.taps,
        });
        this.showResult(outcome);
    }

    /** Result screen – own style, common layout (score, best, unlock progress, rank, buttons). */
    private showResult(o: RoundOutcome): void {
        this.lastOutcome = o;
        this.phase = 'result';
        const s = this.newScreen();
        const h = this.ctx.height;
        let y = h * 0.28;
        text(s, this.t('score'), 28, C.soft, false).node.setPosition(0, y + 70);
        text(s, String(o.score), 140).node.setPosition(0, y - 20);
        y -= 120;
        if (o.trial) {
            text(s, this.t('trialNote'), 26, C.gold).node.setPosition(0, y);
        } else if (o.newBest) {
            pill(s, this.t('newBest'), 280, 60, C.pink, () => undefined, C.white).setPosition(0, y);
        }
        y -= 80;
        text(s, this.t('bestLine', { score: o.best }), 30).node.setPosition(0, y);
        if (!o.trial) {
            for (const name of o.unlockedNames) {
                y -= 60;
                text(s, this.t('unlocked', { game: name }), 30, C.gold).node.setPosition(0, y);
            }
            if (o.progressText && o.unlockedNames.length === 0) {
                y -= 60;
                text(s, o.progressText, 28, C.soft, false, 600).node.setPosition(0, y);
            }
            if (o.rank !== null) {
                y -= 60;
                text(s, this.t('rank', { rank: o.rank }), 28, C.soft, false).node.setPosition(0, y);
            }
        }
        const by = -h * 0.3;
        const left = o.trial
            ? pill(s, this.t('trialAgain'), 290, 100, C.gold, () => this.ctx.requestTrialAgain())
            : pill(s, this.t('again'), 290, 100, C.cyan, () => this.ctx.requestRestart());
        left.setPosition(-160, by);
        pill(s, this.t('toMap'), 290, 100, C.white, () => this.ctx.requestExit()).setPosition(160, by);
    }
}

registerGame(NS, (ctx) => new DemoGame(ctx));
