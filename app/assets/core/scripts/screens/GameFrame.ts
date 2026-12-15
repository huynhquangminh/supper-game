import { Node, Graphics, Label, LabelOutline, UITransform, HorizontalTextAlignment, assetManager, AssetManager, game, Game, input, Input, EventKeyboard, KeyCode, tween, Tween, Vec3, view } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col, panel, label, button, iconButton, toast, modalLayer, modalCard, toggleSwitch, coverArt, BORDER, roundRect } from '../ui/UiKit';
import { safeInsets, Insets } from '../services/SafeArea';
import { drawPause, drawMusic, drawVolume, drawAlert, drawPhone, drawPlay, drawRefresh, drawMap, drawExit } from '../ui/Icons';
import { i18n, I18nService } from '../services/I18nService';
import { storage } from '../services/StorageService';
import { settings, SettingsService } from '../services/SettingsService';
import { progress } from '../services/ProgressService';
import { network } from '../services/NetworkService';
import { coreSfx } from '../services/CoreSfxService';
import { ads } from '../services/AdsService';

/** Minimum time of the loading screen S5, in seconds (user, 2026-11-22). */
const LOAD_MIN_S = 3;
import { GAME_CATALOG, GameEntry } from '../catalog/GameCatalog';
import { getGameFactory, GameContext, GameModule, RoundOutcome, RoundResult, AudioState, RewardedAdResult } from '../gamehost/GameHost';

/** 'result' = the game shows its result screen (round over): the pause button is hidden and Back does nothing. */
type FrameState = 'loading' | 'playing' | 'paused' | 'countdown' | 'result' | 'closed';

/** Size (mockup px) of the top-left corner reserved for Core's pause button. */
const RESERVED = 84;

/**
 * S6 – runs one game inside Core: loads its bundle, gives it a GameContext,
 * draws the pause button (top-left) and owns the pause flow (M5 pause panel,
 * M6 "quit this round?" confirm, O2 3-2-1 countdown, auto-pause on background / Back key).
 */
export class GameFrame {
    private readonly root: Node;
    private readonly gameLayer: Node;
    private readonly overlay: Node;
    private module: GameModule | null = null;
    private state: FrameState = 'loading';
    private inRound = false;
    private modal: Node | null = null;
    private pauseBtn: Node | null = null;
    private readonly w: number;
    private readonly h: number;
    private readonly insets: Insets;
    private loadBar: Graphics | null = null;
    private loadPct: Label | null = null;
    private loadValue = 0;
    private creepTween: Tween<{ v: number }> | null = null;
    private readonly loadStart = Date.now();

    constructor(parent: Node, private readonly entry: GameEntry, private readonly trial: boolean, private readonly onClosed: () => void) {
        const size = view.getVisibleSize();
        this.w = size.width; this.h = size.height;
        this.insets = safeInsets();
        this.root = uiNode('GameFrame', parent, this.w, this.h);
        this.gameLayer = uiNode('GameLayer', this.root, this.w, this.h);
        this.overlay = uiNode('CoreOverlay', this.root, this.w, this.h);
        this.drawLoading();
        game.on(Game.EVENT_HIDE, this.onAppHidden, this);
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        settings.events.on(SettingsService.EVENT_AUDIO_CHANGED, this.onAudioChanged, this);
        i18n.events.on(I18nService.EVENT_CHANGED, this.onLanguageChanged, this);
        this.load();
    }

    // ---------------------------------------------------------------- loading

    /** S5: game colour, cover, name, loading bar. Shown at least ~0.7 s so it never just flashes. */
    private drawLoading(): void {
        const n = uiNode('loading', this.overlay, this.w, this.h);
        const g = n.addComponent(Graphics);
        g.fillColor = col(CoreColors.cream);
        g.rect(-this.w / 2, -this.h / 2, this.w, this.h); g.fill();
        g.fillColor = col(this.entry.color, 0.35);
        g.rect(-this.w / 2, -this.h / 2, this.w, this.h); g.fill();
        g.fillColor = col(this.entry.color, 0.45);
        g.circle(-this.w / 2 + 40 * MOCK, this.h / 2 - 60 * MOCK, 160 * MOCK); g.fill();
        g.circle(this.w / 2 - 20 * MOCK, -this.h / 2 + 80 * MOCK, 190 * MOCK); g.fill();
        coverArt(n, 240 * MOCK, 240 * MOCK, this.entry.color, i18n.t('locked.coverTag', { game: this.entry.name[i18n.lang] }), this.entry.cover).setPosition(0, 120 * MOCK);
        this.typeName(n, this.entry.name[i18n.lang]);
        const bar = uiNode('bar', n, 240 * MOCK, 22 * MOCK);
        bar.setPosition(0, -100 * MOCK);
        const track = bar.addComponent(Graphics);
        track.fillColor = col(CoreColors.white); track.lineWidth = BORDER; track.strokeColor = col(CoreColors.ink);
        roundRect(track, 0, 0, 240 * MOCK, 22 * MOCK, 11 * MOCK); track.fill(); track.stroke();
        this.loadBar = uiNode('fill', bar).addComponent(Graphics);
        this.loadPct = label(n, i18n.t('loading.percent', { p: 0 }), { size: 16 * MOCK, bold: false });
        this.loadPct.node.setPosition(0, -140 * MOCK);
        // the bar creeps to 90 % over most of the minimum loading time, the last 10 % runs when the bundle is ready
        const creep = { v: 0 };
        this.creepTween = tween(creep).to(LOAD_MIN_S - 0.4, { v: 0.9 }, { easing: 'sineOut', onUpdate: () => this.setLoad(creep.v) }).start();
    }

    /**
     * S5: the game name types itself letter by letter, one tick sound per letter (user idea, 2026-11-22),
     * within ~1.2 s; the "ta-da" plays when the loading bar reaches 100 % (see load()).
     */
    private typeName(parent: Node, name: string): void {
        const l = label(parent, name, { size: 36 * MOCK });
        l.updateRenderData(true);                                   // measure the full name once…
        const ui = l.node.getComponent(UITransform)!;
        const fullW = ui.width;
        l.overflow = Label.Overflow.NONE;
        l.horizontalAlign = HorizontalTextAlignment.LEFT;           // …then grow it to the right from a fixed left edge
        ui.setAnchorPoint(0, 0.5);
        l.node.setPosition(-fullW / 2, -40 * MOCK);
        const chars = Array.from(name);                             // keeps Vietnamese letters whole
        const step = Math.min(0.1, 1.2 / Math.max(1, chars.length));   // name written within ~1.2 s
        l.string = '';
        let shown = 0;
        const tick = () => {
            if (!l.isValid || this.state === 'closed') return;
            shown++;
            l.string = chars.slice(0, shown).join('');
            if (chars[shown - 1].trim()) coreSfx.typeTick(1);       // no tick for spaces
            if (shown < chars.length) setTimeout(tick, step * 1000);
        };
        setTimeout(tick, 80);
    }

    private setLoad(v: number): void {
        if (!this.loadBar || !this.loadBar.isValid) return;
        this.loadValue = Math.max(this.loadValue, v);
        const w = 240 * MOCK - 6 * MOCK, h = 16 * MOCK;
        this.loadBar.clear();
        this.loadBar.fillColor = col(this.entry.color);
        this.loadBar.roundRect(-w / 2, -h / 2, Math.max(h, w * this.loadValue), h, h / 2);
        this.loadBar.fill();
        if (this.loadPct && this.loadPct.isValid) this.loadPct.string = i18n.t('loading.percent', { p: Math.round(this.loadValue * 100) });
    }

    /** O1: landscape games show "rotate your phone" for ~1 s. (Real rotation on iOS/Android: native step, later.) */
    private showRotateHint(then: () => void): void {
        const n = uiNode('rotate', this.overlay, this.w, this.h);
        const g = n.addComponent(Graphics);
        g.fillColor = col(CoreColors.ink);
        g.rect(-this.w / 2, -this.h / 2, this.w, this.h); g.fill();
        const phone = uiNode('phone', n);
        phone.setPosition(0, 90 * MOCK);
        const pg = phone.addComponent(Graphics);
        pg.lineWidth = 3 * MOCK; pg.strokeColor = col(CoreColors.yellow);
        pg.lineCap = Graphics.LineCap.ROUND; pg.lineJoin = Graphics.LineJoin.ROUND;
        drawPhone(pg, 4);
        tween(phone).delay(0.15).to(0.45, { angle: -90 }, { easing: 'quadInOut' }).start();
        label(n, i18n.t('loading.rotate'), { size: 28 * MOCK, color: CoreColors.white }).node.setPosition(0, -60 * MOCK);
        label(n, i18n.t('loading.rotateSub'), { size: 16 * MOCK, bold: false, color: CoreColors.white }).node.setPosition(0, -100 * MOCK);
        setTimeout(() => { n.destroy(); then(); }, 1100);
    }

    private load(): void {
        assetManager.loadBundle(this.entry.bundle, (err: Error | null, bundle: AssetManager.Bundle) => {
            if (this.state === 'closed') return;
            if (err) console.warn(`[GameFrame] Bundle "${this.entry.bundle}" not loaded, trying registered scripts.`, err);
            const factory = getGameFactory(this.entry.bundle);
            if (!factory) {
                console.error(`[GameFrame] No game registered for bundle "${this.entry.bundle}".`);
                toast(this.root, i18n.t('game.loadFailed'), -this.h / 2 + this.insets.bottom);
                setTimeout(() => this.close(), 1200);
                return;
            }
            // S5 lasts at least LOAD_MIN_S (user, 2026-11-22: ~3 s so the bar visibly runs); bar ends at 100 % with a "ta-da"
            const remain = Math.max(0.35, LOAD_MIN_S - (Date.now() - this.loadStart) / 1000);
            this.creepTween?.stop();
            const fin = { v: this.loadValue };
            tween(fin).to(remain, { v: 1 }, { easing: 'sineInOut', onUpdate: () => this.setLoad(fin.v) })
                .call(() => { if (this.state !== 'closed') coreSfx.play('nameDone', 0.9); })
                .start();
            const wait = remain * 1000 + 300;
            setTimeout(() => {
                if (this.state === 'closed') return;
                const begin = () => {
                    if (this.state === 'closed') return;
                    this.overlay.getChildByName('loading')?.destroy();
                    this.module = factory(this.makeContext(err ? null : bundle));
                    this.drawPauseButton();
                    this.state = 'playing';
                    this.module.start();
                };
                if (this.entry.orientation === 'landscape') this.showRotateHint(begin);
                else begin();
            }, wait);
        });
    }

    // ---------------------------------------------------------------- context given to the game

    private audioState(): AudioState { return { music: settings.music, sfx: settings.sfx }; }

    private makeContext(bundle: AssetManager.Bundle | null): GameContext {
        const ns = this.entry.bundle;
        const self = this;
        return {
            info: { gameId: this.entry.id, lang: i18n.lang, trial: this.trial, bestScore: progress.getBest(this.entry.id), devMode: false },   // developer mode only opens every game; games lose as normal (user 2026-12-15)
            root: this.gameLayer,
            width: this.w,
            height: this.h,
            reservedTopLeft: { width: RESERVED * MOCK + this.insets.left, height: RESERVED * MOCK + this.insets.top },
            safeInsets: { ...this.insets },
            bundle,
            storage: storage.scope(`game.${this.entry.id}`),
            get audio() { return self.audioState(); },
            registerStrings: (tables) => i18n.register(ns, tables),
            t: (key, params) => i18n.t(key, params, ns),
            roundStarted: () => { this.inRound = true; },
            roundEnded: (r) => this.onRoundEnded(r),
            requestRestart: () => this.leaveResult(() => this.doRestart()),
            requestExit: () => this.leaveResult(() => this.close()),
            requestTrialAgain: () => this.trialAgain(),
            requestRewardedAd: (onResult) => this.rewardedForGame(onResult),
        };
    }

    private onRoundEnded(r: RoundResult): RoundOutcome {
        this.inRound = false;
        // the game now shows its result screen (a modal): the pause button under it must not be tappable (user, 2026-11-22)
        if (this.state === 'playing') this.state = 'result';
        this.setPauseButton(false);
        const score = Math.max(0, Math.floor(r.score));
        console.log(`[GameFrame] round ended: ${this.entry.id} score=${score} time=${r.durationMs}ms actions=${r.actions ?? '-'}`);
        if (this.trial) {
            return { score, best: progress.getBest(this.entry.id), newBest: false, trial: true, unlockedNames: [], progressText: null, rank: null };
        }
        ads.countRound();      // interstitial after a random 3–5 finished rounds (user 2026-12-15)
        const res = progress.recordScore(this.entry.id, score, network.isOnline());   // offline: unlock held (2026-12-15)
        return {
            score,
            best: progress.getBest(this.entry.id),
            newBest: res.newBest,
            trial: false,
            unlockedNames: res.unlocked.map((g) => g.name[i18n.lang]),
            progressText: this.progressText(),
            rank: null,
        };
    }

    /** "Còn X điểm để mở Game N" for the next game that this game's score can unlock. */
    private progressText(): string | null {
        const next = GAME_CATALOG.find((g) => g.unlock.kind !== 'always' && g.unlock.fromGameId === this.entry.id);
        if (!next || next.unlock.kind === 'always' || next.comingSoon) return null;
        const name = next.name[i18n.lang];
        if (progress.isUnlocked(next)) return i18n.t('unlock.done', { game: name });
        const missing = next.unlock.minScore - progress.getBest(this.entry.id);
        if (missing <= 0) return i18n.t('unlock.needNetwork', { game: name });   // reached offline: held until online
        return i18n.t('unlock.needScore', { points: missing, game: name });
    }

    // ---------------------------------------------------------------- pause flow

    private drawPauseButton(): void {
        this.makePauseButton();
        if (this.trial) {
            const tag = panel(this.overlay, 'trialTag', { w: 110 * MOCK, h: 30 * MOCK, fill: CoreColors.yellow, radius: 15 * MOCK, raise: 0, border: Math.round(2.5 * MOCK) });
            label(tag.face, i18n.t('map.trial'), { size: 13 * MOCK });
            tag.root.setPosition(this.w / 2 - this.insets.right - 16 * MOCK - 55 * MOCK, this.h / 2 - this.insets.top - 30 * MOCK - 15 * MOCK);
        }
    }

    private makePauseButton(): void {
        const b = iconButton(this.overlay, 'pause', drawPause, () => this.pause());
        this.pauseBtn = b;
        const s = 52 * MOCK;
        b.setScale(new Vec3(52 / 48, 52 / 48, 1));
        b.setPosition(-this.w / 2 + this.insets.left + 20 * MOCK + s / 2, this.h / 2 - this.insets.top - 20 * MOCK - s / 2);
    }

    /**
     * Show / hide Core's pause button (hidden while the game's result screen is up).
     * Destroy + rebuild instead of node.active: a Graphics switched back on may stay empty (CLAUDE.md, bug 2026-11-24),
     * which made the pause button disappear after "Play again" (2026-11-26).
     */
    private setPauseButton(on: boolean): void {
        const alive = !!this.pauseBtn && this.pauseBtn.isValid;
        if (on && !alive) this.makePauseButton();
        else if (!on && alive) { this.pauseBtn!.destroy(); this.pauseBtn = null; }
    }

    pause(): void {
        if (this.state !== 'playing' || !this.module) return;
        this.state = 'paused';
        this.module.pause();
        this.showPausePanel();
    }

    private showPausePanel(): void {
        this.closeModal();
        const layer = modalLayer(this.overlay, 'pauseModal');
        this.modal = layer;
        const cw = 354 * MOCK, ch = 372 * MOCK;
        const face = modalCard(layer, cw, ch);
        let y = ch / 2 - 22 * MOCK;
        label(face, i18n.t('pause.title'), { size: 26 * MOCK }).node.setPosition(0, y - 16 * MOCK);
        y -= 32 * MOCK + 18 * MOCK;
        const bw = 314 * MOCK;
        const rows: [string, string, () => void, (g: Graphics) => void][] = [
            ['pause.resume', CoreColors.green, () => this.resumeWithCountdown(), drawPlay],
            ['pause.restart', CoreColors.yellow, () => this.askThen(() => this.doRestart()), drawRefresh],
            ['pause.toMap', CoreColors.white, () => this.askThen(() => this.close()), drawMap],
        ];
        for (const [key, color, fn, icon] of rows) {
            const b = button(face, i18n.t(key), bw, color, fn, icon);
            b.setPosition(0, y - 27 * MOCK);
            y -= 54 * MOCK + 14 * MOCK;
        }
        y -= 6 * MOCK;
        // sound switches (music / effects)
        const half = (bw - 12 * MOCK) / 2;
        const cards: [(g: Graphics) => void, boolean, (on: boolean) => void][] = [
            [drawMusic, settings.music, (on) => settings.setMusic(on)],
            [drawVolume, settings.sfx, (on) => settings.setSfx(on)],
        ];
        cards.forEach(([icon, on, fn], i) => {
            const c = panel(face, 'sound', { w: half, h: 54 * MOCK, fill: CoreColors.white, radius: 18 * MOCK, raise: Math.round(3 * MOCK) });
            c.root.setPosition(-bw / 2 + half / 2 + i * (half + 12 * MOCK), y - 27 * MOCK);
            const ic = uiNode('icon', c.face);
            ic.setPosition(-half / 2 + 26 * MOCK, 0);
            const g = ic.addComponent(Graphics);
            g.lineWidth = 2.6 * MOCK; g.strokeColor = col(CoreColors.ink);
            g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
            icon(g);
            toggleSwitch(c.face, on, fn).setPosition(half / 2 - 40 * MOCK, 0);
        });
    }

    /** M6: if a scored round is running, ask "Quit this round?" before `then`. */
    private askThen(then: () => void): void {
        if (!this.inRound) { then(); return; }
        this.closeModal();
        const layer = modalLayer(this.overlay, 'confirmModal');
        this.modal = layer;
        const cw = 354 * MOCK, ch = 300 * MOCK;
        const face = modalCard(layer, cw, ch);
        const iconBox = panel(face, 'icon', { w: 60 * MOCK, h: 60 * MOCK, fill: CoreColors.yellow, radius: 18 * MOCK, raise: 0 });
        iconBox.root.setPosition(0, ch / 2 - 22 * MOCK - 30 * MOCK);
        const ig = uiNode('alert', iconBox.face).addComponent(Graphics);
        ig.lineWidth = 2.8 * MOCK; ig.strokeColor = col(CoreColors.ink);
        ig.lineCap = Graphics.LineCap.ROUND; ig.lineJoin = Graphics.LineJoin.ROUND;
        drawAlert(ig);
        label(face, i18n.t('confirm.abandon.title'), { size: 26 * MOCK }).node.setPosition(0, ch / 2 - 128 * MOCK);
        label(face, i18n.t('confirm.abandon.body'), { size: 16 * MOCK, bold: false }).node.setPosition(0, ch / 2 - 166 * MOCK);
        const bw = (314 * MOCK - 12 * MOCK) / 2;
        const quit = button(face, i18n.t('confirm.abandon.yes'), bw, CoreColors.white, () => { this.inRound = false; then(); }, drawExit);
        quit.setPosition(-bw / 2 - 6 * MOCK, -ch / 2 + 24 * MOCK + 27 * MOCK);
        const stay = button(face, i18n.t('confirm.abandon.no'), bw, CoreColors.green, () => this.showPausePanel(), drawPlay);
        stay.setPosition(bw / 2 + 6 * MOCK, -ch / 2 + 24 * MOCK + 27 * MOCK);
    }

    /** O2: 3-2-1 then resume. */
    private resumeWithCountdown(): void {
        this.closeModal();
        this.state = 'countdown';
        const layer = uiNode('countdown', this.overlay, this.w, this.h);
        const dim = layer.addComponent(Graphics);
        dim.fillColor = col(CoreColors.ink, 0.35);
        dim.rect(-this.w / 2, -this.h / 2, this.w, this.h); dim.fill();
        const num = label(layer, '3', { size: 150 * MOCK, color: CoreColors.yellow });
        const outline = num.node.addComponent(LabelOutline);
        outline.color = col(CoreColors.ink); outline.width = Math.round(5 * MOCK);
        num.node.setPosition(0, 40 * MOCK);
        label(layer, i18n.t('countdown.ready'), { size: 26 * MOCK, color: CoreColors.white }).node.setPosition(0, -90 * MOCK);
        const beat = (n: number) => {
            if (this.state !== 'countdown') { layer.destroy(); return; }
            if (n === 0) {
                layer.destroy();
                this.state = 'playing';
                this.module?.resume();
                return;
            }
            num.string = String(n);
            num.node.setScale(new Vec3(1.5, 1.5, 1));
            tween(num.node).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
                .delay(0.45).call(() => beat(n - 1)).start();
        };
        beat(3);
    }

    /**
     * Trial result screen "Watch an ad to try once more": rewarded ad watched to the end -> new trial round.
     * Uses one of today's tries (max TRIALS_PER_DAY per game, AdsService).
     */
    private trialAgain(): void {
        if (!this.trial || this.state !== 'result' || ads.isShowing) return;
        const bottom = -this.h / 2 + this.insets.bottom;
        if (ads.trialsLeft(this.entry.id) <= 0) { toast(this.root, i18n.t('locked.noTrialsLeft'), bottom); return; }
        ads.showRewarded('trial', (r) => {
            if (this.state !== 'result') return;
            if (r === 'rewarded') {
                ads.useTrial(this.entry.id);
                this.doRestart();
            } else toast(this.root, i18n.t(r === 'skipped' ? 'toast.adSkipped' : 'toast.noAd'), bottom);
        });
    }

    /** GameContext.requestRewardedAd: rewarded ad for an in-game reward (same ad unit as trials, user 2026-12-05). */
    private rewardedForGame(onResult: (r: RewardedAdResult) => void): void {
        if (this.state === 'closed' || this.inRound || ads.isShowing) return;
        const bottom = -this.h / 2 + this.insets.bottom;
        ads.showRewarded('trial', (r) => {
            if (this.state === 'closed') return;
            if (r !== 'rewarded') toast(this.root, i18n.t(r === 'skipped' ? 'toast.adSkipped' : 'toast.noAd'), bottom);
            try { onResult(r); } catch (e) { console.error('[GameFrame] requestRewardedAd callback failed', e); }
        });
    }

    /**
     * Player leaves the result screen (Play again / Back to map): if 3–5 rounds were played since the last ad,
     * the interstitial shows first (AdsService.afterRound). Trial rounds and the pause panel never show one.
     */
    private leaveResult(then: () => void): void {
        if (this.state === 'closed' || ads.isShowing) return;
        if (this.trial || this.state !== 'result') { then(); return; }
        ads.afterRound(() => { if (this.state !== 'closed') then(); });
    }

    private doRestart(): void {
        this.closeModal();
        this.inRound = false;
        this.state = 'playing';
        this.setPauseButton(true);
        this.module?.restart();
    }

    private closeModal(): void {
        this.modal?.destroy();
        this.modal = null;
    }

    // ---------------------------------------------------------------- app lifecycle

    /** App went to background / phone call: pause and stay on the pause panel when back. */
    private onAppHidden(): void {
        if (this.state === 'countdown') {
            this.overlay.getChildByName('countdown')?.destroy();
            this.state = 'playing';
        }
        this.pause();
    }

    /** Android Back (and Esc for desktop testing): open the pause panel, or resume if it is open. */
    private onKey(e: EventKeyboard): void {
        if (e.keyCode !== KeyCode.MOBILE_BACK && e.keyCode !== KeyCode.ESCAPE) return;
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resumeWithCountdown();
    }

    private onAudioChanged(): void { this.module?.onAudioChanged?.(this.audioState()); }

    private onLanguageChanged(): void { this.module?.onLanguageChanged?.(i18n.lang); }

    // ---------------------------------------------------------------- exit

    close(): void {
        if (this.state === 'closed') return;
        this.state = 'closed';
        game.off(Game.EVENT_HIDE, this.onAppHidden, this);
        input.off(Input.EventType.KEY_DOWN, this.onKey, this);
        settings.events.off(SettingsService.EVENT_AUDIO_CHANGED, this.onAudioChanged, this);
        i18n.events.off(I18nService.EVENT_CHANGED, this.onLanguageChanged, this);
        try { this.module?.destroy(); } catch (e) { console.error('[GameFrame] game destroy() failed', e); }
        this.module = null;
        this.root.destroy();
        this.onClosed();
    }
}



