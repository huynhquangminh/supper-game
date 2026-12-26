import { _decorator, Component, Node, Graphics, UITransform, Vec2, Vec3, view, tween, EventTouch, sys, profiler, game, Game } from 'cc';
import { showAdConsentModal } from '../modals/AdConsentModal';
import { storage } from '../services/StorageService';
import { i18n, I18nService } from '../services/I18nService';
import { progress, MapNodeState, VISIBLE_LOCKED_COUNT } from '../services/ProgressService';
import { player, PlayerService } from '../services/PlayerService';
import { fonts } from '../services/FontService';
import { safeInsets, Insets } from '../services/SafeArea';
import { GAME_CATALOG, GameEntry, getGame, PLAYABLE_COUNT } from '../catalog/GameCatalog';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, BORDER, uiNode, col, panel, label, chip, iconButton, pressable, toast, modalLayer, modalCard, button, estimateTextWidth, putGameBadge } from '../ui/UiKit';
import { drawBell, drawTrophy, drawGear, drawLock, drawPlay } from '../ui/Icons';
import { drawAppLogo, drawStackedWordmark } from '../ui/Logo';
import { coreSfx } from '../services/CoreSfxService';
import { CloudLife, CLOUD_LIFE_H } from '../ui/CloudLife';
import { network, NetworkService } from '../services/NetworkService';
import { showOfflineModal } from '../modals/OfflineModal';
import { StreetInvites, InviteCandidate, inviteKindFor, visitLog } from './StreetInvites';
import { drawStall, tickStalls, stallKindFor, stallPlateTop, stallPillTop, STALL_W, STALL_H } from '../ui/Stalls';
import { GameFrame } from './GameFrame';
import { PlayerFigure } from '../ui/PlayerFigure';
import { SplashOverlay } from './SplashOverlay';
import { showNameModal, showProfileModal } from '../modals/PlayerModals';
import { showSettingsModal } from '../modals/SettingsModal';
import { showLockedGameModal } from '../modals/LockedGameModal';
import { showNotificationsModal } from '../modals/NotificationsModal';
import { showUpdateModal } from '../modals/UpdateModal';
import { checkStoreVersion, isNewer, isForced, StoreInfo } from '../services/StoreVersionService';
import { APP_VERSION } from '../config/AppConfig';
import { LeaderboardPage } from './LeaderboardPage';
import { notifications } from '../services/NotificationService';
import { ads } from '../services/AdsService';
import { confettiBurst, breakLock, popIn, runAlong, cloudPuffs } from '../effects/Effects';
const { ccclass, property } = _decorator;

/**
 * S2 – the XómGem street (home screen) and the app's entry point. Lives on the Canvas of Map.scene.
 * (User 2026-11-24: the street won over the MixMapG winding map, which was removed; app name = XómGem.)
 *
 * Start-up: S1 splash (fonts load underneath) -> walk in from the gate -> M1 name on first launch -> O3 unlock celebrations.
 * Layers under the Canvas (bottom to top): MapHost (map + header) · GameHost (running game) · Top (modals, toasts, splash).
 *
 * Map layout is in mockup px (390 wide) converted with MOCK, measured UP from the bottom of the map area.
 * Stall positions are generated, so any number of games works; the street scrolls when it is taller than the screen.
 */
const HEADER_H = 76;                        // mockup px (+ safe-area top on notched phones)
const MIN_SCALE = 0.8;                      // shrink a bit on short screens, scroll beyond that

const STREET_LEFT_X = 66;                   // stall centres, mockup px (stall 124 wide, 4 px from the screen edge)
const STREET_RIGHT_X = 324;
const STREET_ROAD_W = 90;                   // road width (+ ink edges)
/**
 * Street plan, approved 2026-11-22 (canvas "XómGem — đường thẳng xen khúc cua"): FIXED for every player.
 * Mostly straight; the road bends gently away from these stalls (0-based game index -> strength x STREET_BEND_PX)
 * and straightens again. Parts under the clouds already have their shape; they are just not drawn yet.
 */
const STREET_BENDS: Record<number, number> = { 2: 0.9, 5: 1, 9: 0.8, 11: 1, 14: 0.9 };
const STREET_BEND_PX = 24;
const STREET_FIRST_B = 175;                 // first stall centre above the bottom (gate below it)
const STREET_STEP_B = 90;                   // each next stall, on the other side of the road
const STREET_GATE_B = 30;                   // where the player starts (under the village gate)

@ccclass('MapScreen')
export class MapScreen extends Component {
    @property({ tooltip: 'DEV: if there is no saved score yet, fill sample scores so games 1–3 are open' })
    devSeedDemo = true;

    @property({ tooltip: 'DEV: wipe all saved data on start (fresh install)' })
    devReset = false;

    private mapHost!: Node;
    private gameHost!: Node;
    private top!: Node;
    private root: Node | null = null;
    private mapLayer: Node | null = null;
    private frame: GameFrame | null = null;
    private screenW = 720;
    private screenH = 1280;
    private insets: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
    private mapScale = 1;
    private scrollY = 0;
    private maxScroll = 0;
    private dragMoved = 0;
    private ready = false;
    private busy = false;                    // splash / M1 / celebration running
    /** During an O3 celebration: this game is still drawn locked and the avatar stays one node back. */
    private celebrating: string | null = null;
    /** DEV: ?update=optional|forced shows M12 after the splash (until the backend sends real versions). */
    private devUpdate: 'optional' | 'forced' | null = null;
    /** DEV ?play=N: open game N right after the splash (0 = off). */
    private devPlay = 0;
    /** App Store version (asked during the splash, user 2026-12-05); null = no answer / not iPhone. */
    private storeInfo: StoreInfo | null = null;
    private nodeRoots = new Map<string, Node>();
    /** During an O3 celebration: draw the clouds where they were, then let them drift up to the new edge. */
    private cloudFromB: number | null = null;
    private avatar: Node | null = null;
    /** Street: the walking figure inside `avatar` (legs swing on each footstep). */
    private figure: PlayerFigure | null = null;
    /** Street: until the opening walk is done, the player stands at the village gate. */
    private introWalk = false;
    /** Street: "Mời vào" bubbles over open stalls (rules in StreetInvites.ts). */
    private invites!: StreetInvites;
    private inviteLayer: Node | null = null;
    private lastDragAt = 0;

    onLoad(): void {
        // Debug builds turn on Cocos' FPS/draw-call panel; never show it on a phone (web Preview keeps its own toggle).
        if (!sys.isBrowser) profiler.hideStats();
        storage.migrate();
        if (this.devReset) { storage.clearAll(); storage.migrate(); }
        i18n.init();
        const urlDev = this.applyDevUrl();
        this.introWalk = true;
        coreSfx.init(this.node);
        coreSfx.preload();
        this.invites = new StreetInvites({
            layer: () => this.inviteLayer,
            canShow: () => this.ready && !this.busy && !this.frame && !this.introWalk
                && this.top.children.length === 0 && Date.now() - this.lastDragAt > 800,
            candidates: () => this.inviteCandidates(),
            openCount: () => GAME_CATALOG.filter((g) => progress.isUnlocked(g)).length,
            text: (k) => i18n.t('invite.' + k),
            onShow: (k) => { if (k === 'idle') coreSfx.keeperCall(); },
            nudge: (id) => {
                const face = this.nodeRoots.get(id)?.getChildByName('face');
                if (face) tween(face).to(0.1, { scale: new Vec3(1.04, 1.04, 1) }).to(0.15, { scale: new Vec3(1, 1, 1) }).start();
            },
        });
        if (this.devSeedDemo && !urlDev && !progress.hasAnyScore()) {
            progress.recordScore('game-01', 86);
            progress.recordScore('game-02', 72);
            progress.recordScore('game-03', 154);
            progress.markAllCelebrated();
        }
        const size = view.getVisibleSize();
        this.mapHost = uiNode('MapHost', this.node, size.width, size.height);
        this.gameHost = uiNode('GameHost', this.node, size.width, size.height);
        this.top = uiNode('Top', this.node, size.width, size.height);
        ads.setHost(this.top);
        i18n.events.on(I18nService.EVENT_CHANGED, this.build, this);
        player.events.on(PlayerService.EVENT_CHANGED, this.build, this);
        view.on('canvas-resize', this.onResize, this);
        game.on(Game.EVENT_SHOW, this.onAppShown, this);
        // unlocking needs the network (user 2026-12-15): scores reached offline wait here, open when back online
        network.start();
        network.events.on(NetworkService.EVENT_ONLINE, this.onBackOnline, this);
        if (network.isOnline()) progress.unlockHeld();     // held from an earlier offline session
    }

    /**
     * DEV (browser preview only) – add to the Preview URL:
     *   ?reset          wipe scores/unlocks (name and settings stay)
     *   ?devGame=5      start with games 1..5 unlocked (celebrations already seen)
     *   ?newPlayer      forget the player name (M1 shows again)
     *   ?update=optional / ?update=forced   show the M12 update modal after the splash
     *   ?oldVisits     pretend every played game was last played 4 days ago (street "Lâu quá chưa ghé!")
     *   ?play=3        unlock games 1..3 and open game 3 right after the splash
     *   ?figure=A / ?figure=C / ?figure=random   street figure style (random = draw again)
     *   ?ads=fail / ?ads=off / ?ads=reset   ads: "no ad available" / never show ads / forget ad counters (trials, ad-free time)
     *   ?ads=privacy                        show the EU "Ad privacy options" row in Settings (Preview: tapping it shows a toast)
     *   ?offline / ?offline=30              pretend to be offline the whole session / the first 30 s (M13, held unlocks)
     * Core's parameters are removed from the address bar after use, so a reload does not repeat them.
     * Other parameters (a game's own DEV switches, e.g. Ball Jump ?ballStart=119) are KEPT for the game to read.
     */
    private applyDevUrl(): boolean {
        if (!sys.isBrowser || typeof window === 'undefined' || !window.location) return false;
        const q = new URLSearchParams(window.location.search);
        let used = false;
        if (q.has('reset')) { progress.resetAll(); used = true; }
        const g = q.get('devGame');
        if (g) { progress.devUnlockUpTo(Math.max(1, parseInt(g, 10) || 1)); used = true; }
        if (q.has('newPlayer')) { storage.remove('player.profile'); used = true; }
        const pl = parseInt(q.get('play') ?? '', 10);
        if (pl > 0 && pl <= PLAYABLE_COUNT) { progress.devUnlockUpTo(pl); this.devPlay = pl; used = true; }
        const fg = q.get('figure');
        if (fg === 'A' || fg === 'C') { storage.set('player.figure', fg); used = true; }
        else if (fg === 'random') { storage.remove('player.figure'); used = true; }
        const up = q.get('update');
        if (up === 'optional' || up === 'forced') { this.devUpdate = up; used = true; }
        if (q.has('oldVisits')) { visitLog.devAgeAll(4); used = true; }     // DEV: test the "Lâu quá chưa ghé!" invitation
        const ad = q.get('ads');
        if (ad === 'fail' || ad === 'off') { ads.devMode = ad; used = true; }
        else if (ad === 'reset') { ads.devReset(); used = true; }
        else if (ad === 'privacy') { ads.devPrivacy = true; used = true; }
        else if (ad === 'consent') { ads.devConsent = true; used = true; }
        if (q.has('offline')) { network.devOffline(parseInt(q.get('offline') ?? '', 10) || 0); used = true; }
        if (used) {
            console.log(`[MapScreen] DEV url params applied: ${window.location.search}`);
            const CORE_KEYS = ['reset', 'devGame', 'newPlayer', 'update', 'oldVisits', 'play', 'figure', 'ads', 'offline'];
            CORE_KEYS.forEach((k) => q.delete(k));
            const rest = q.toString();
            window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : ''));
        }
        return used;
    }

    start(): void {
        ads.init();                      // iPhone: AdMob bridge; consent gathered before -> start + preload (prompts: askAdConsent)
        checkStoreVersion().then((info) => { this.storeInfo = info; });
        const splash = new SplashOverlay(this.top, () => this.afterSplash());
        this.busy = true;
        fonts.load().then(() => {
            splash.showTitle();
            this.ready = true;
            this.build();                     // map is drawn under the splash
            splash.markReady();
        });
    }

    update(dt: number): void {
        if (this.invites) this.invites.tick(dt);
        this.stepScroll(dt);
        this.cloudLife?.tick(dt);
        tickStalls(dt);                   // small moving parts of open stalls (Stalls.ts, 2026-12-15)
    }
    private cloudLife: CloudLife | null = null;

    /**
     * Smooth street scrolling (user 2026-12-04: dragging felt jerky). Touch moves set a target; every frame the street
     * eases towards it (evens out irregular touch events), and after release it keeps gliding with the finger's speed,
     * slowing down (fling). Anything else that sets scrollY (walks, scrollToNode) cancels the glide.
     */
    private stepScroll(dt: number): void {
        if (!this.scrollAnim) return;
        if (Math.abs(this.scrollY - this.animY) > 0.01) { this.scrollAnim = false; this.flingV = 0; return; }
        if (!this.touching) {
            this.scrollTarget += this.flingV * dt;
            this.flingV *= Math.exp(-3.2 * dt);
            if (this.scrollTarget < 0 || this.scrollTarget > this.maxScroll) this.flingV = 0;
            if (Math.abs(this.flingV) > 20) this.lastDragAt = Date.now();
        }
        this.scrollTarget = Math.max(0, Math.min(this.maxScroll, this.scrollTarget));
        this.scrollY += (this.scrollTarget - this.scrollY) * (1 - Math.exp(-28 * dt));
        if (!this.touching && Math.abs(this.flingV) < 8 && Math.abs(this.scrollTarget - this.scrollY) < 0.5) {
            this.scrollY = this.scrollTarget; this.scrollAnim = false; this.flingV = 0;
        }
        this.animY = this.scrollY;
        this.applyScroll();
    }
    private scrollAnim = false;
    private touching = false;
    private scrollTarget = 0;
    private flingV = 0;
    private animY = 0;
    private lastMoveMs = 0;

    onDestroy(): void {
        i18n.events.off(I18nService.EVENT_CHANGED, this.build, this);
        player.events.off(PlayerService.EVENT_CHANGED, this.build, this);
        view.off('canvas-resize', this.onResize, this);
        game.off(Game.EVENT_SHOW, this.onAppShown, this);
        network.events.off(NetworkService.EVENT_ONLINE, this.onBackOnline, this);
    }

    /** Device back online: open the games held while offline; celebrate now if the street is idle (else later). */
    private onBackOnline(): void {
        const opened = progress.unlockHeld();
        if (opened.length === 0) return;
        if (!this.ready || this.busy || this.frame || this.introWalk || this.top.children.length > 0) return;
        this.build();
        this.playCelebrations();
    }

    /**
     * M13 (user 2026-12-15): once per app session, the first time the street is idle while offline, explain that
     * only unlocked games can be played and new games open with the network. `then` always follows.
     */
    private offlineNotice(then: () => void): void {
        if (this.offlineNoticeShown || network.isOnline()) { then(); return; }
        this.offlineNoticeShown = true;
        this.busy = true;
        showOfflineModal(this.top, () => { this.busy = false; then(); });
    }
    private offlineNoticeShown = false;

    /** App back in front: ad consent still pending (player was offline before) -> ask now if on the street and idle. */
    private onAppShown(): void {
        if (!this.ready || this.busy || this.frame || this.introWalk || this.top.children.length > 0) return;
        this.askAdConsent(() => this.offlineNotice(() => this.playCelebrations()));
    }

    /**
     * Ad consent (user 2026-12-12): after M1 on the first launch, before any game. EU/UK form (Google, only there),
     * then our explanation + the iPhone tracking prompt. Offline -> pending, asked again at app start / back from a game /
     * app back in front. Keeps the street busy while it runs; `then` always follows.
     */
    private askAdConsent(then: () => void): void {
        this.busy = true;
        ads.ensureConsent((ask) => showAdConsentModal(this.top, ask), () => { this.busy = false; then(); });
    }

    private onResize(): void {
        if (this.frame) return;
        this.unschedule(this.build);
        this.scheduleOnce(this.build, 0);
    }

    private get bottomY(): number { return -this.screenH / 2 + this.insets.bottom; }

    // ------------------------------------------------------------------ start-up sequence

    private afterSplash(): void {
        if (this.introWalk && this.avatar) {
            // the player walks in from the village gate to the highest open stall
            this.walkFromGate(() => this.afterIntro());
            return;
        }
        this.introWalk = false;
        this.afterIntro();
    }

    /** After the splash + avatar entrance: update check, M1 name (first launch), unlock celebrations. */
    private afterIntro(): void {
        const next = () => this.askAdConsent(afterConsent);
        const afterConsent = () => {
            this.busy = false;
            if (this.devPlay) {                       // DEV ?play=N
                const g = GAME_CATALOG[this.devPlay - 1];
                this.devPlay = 0;
                if (g) { this.openGame(g, false); return; }
            }
            this.invites.pause(GAME_CATALOG.filter((g) => progress.isUnlocked(g)).length <= 1 ? 4 : 3);
            this.offlineNotice(() => this.playCelebrations());
        };
        const afterUpdate = () => {
            if (!player.hasProfile()) showNameModal(this.top, next);
            else next();
        };
        const info = this.storeInfo;
        const DISMISSED = 'update.dismissed';
        if (this.devUpdate) {
            // forced: blocks the app (no way past it); optional: "Later" continues
            showUpdateModal(this.top, this.bottomY, this.devUpdate === 'forced', '1.2.0', afterUpdate);
            this.devUpdate = null;
        } else if (info && isNewer(info.version, APP_VERSION)) {
            // real check against the App Store (no answer before the splash ended = no screen this time)
            const forced = isForced(info.version, APP_VERSION);
            if (forced || storage.get<string>(DISMISSED, '') !== info.version) {
                showUpdateModal(this.top, this.bottomY, forced, info.version, () => { storage.set(DISMISSED, info.version); afterUpdate(); }, info.url);
            } else afterUpdate();
        } else {
            afterUpdate();
        }
    }

    // ------------------------------------------------------------------ layout helpers

    /** Mockup (x, b) -> mapLayer local coords (origin = bottom centre of the map area). */
    private Q(x: number, b: number): Vec2 { return new Vec2((x - 195) * MOCK, b * MOCK); }

    private visibleCount(): number {
        return Math.min(GAME_CATALOG.length, this.avatarIndex() + 1 + VISIBLE_LOCKED_COUNT);
    }

    private avatarIndex(): number {
        let idx = 0;
        GAME_CATALOG.forEach((g, i) => { if (progress.isUnlocked(g) && g.id !== this.celebrating) idx = Math.max(idx, i); });
        return idx;
    }

    private stateOf(g: GameEntry): MapNodeState {
        if (g.id === this.celebrating) return 'locked';
        const i = GAME_CATALOG.indexOf(g);
        if (progress.isUnlocked(g)) return 'open';
        return i < this.visibleCount() ? 'locked' : 'cloud';
    }

    /** Node / stall centre, mockup px: x across the 390-wide mockup, b up from the bottom of the map area. */
    private nx(i: number): number { return i % 2 === 0 ? STREET_LEFT_X : STREET_RIGHT_X; }
    private nb(i: number): number { return STREET_FIRST_B + i * STREET_STEP_B; }

    /** Street: sideways shift of the road centre level with stall i (away from the stall), 0 = straight. */
    private bendAt(i: number): number {
        const f = STREET_BENDS[i];
        return f ? (i % 2 === 0 ? 1 : -1) * f * STREET_BEND_PX : 0;
    }

    /** Street: road centre x (mockup px) at height b, eased between the stalls below and above. */
    private roadX(b: number): number {
        const u = (b - STREET_FIRST_B) / STREET_STEP_B;
        if (u <= 0) return 195 + this.bendAt(0);
        const i = Math.floor(u), t = u - i;
        const ease = (1 - Math.cos(Math.PI * t)) / 2;
        return 195 + this.bendAt(i) + (this.bendAt(i + 1) - this.bendAt(i)) * ease;
    }

    private cloudBottomB(): number { return this.nb(this.visibleCount() - 1) + 125; }

    // ------------------------------------------------------------------ build

    /** (Re)draw the whole map. Called on start, language/name change, resize, after a game. */
    build(): void {
        if (this.frame || !this.ready) return;
        const size = view.getVisibleSize();
        this.screenW = size.width; this.screenH = size.height;
        this.insets = safeInsets();
        this.root?.destroy();
        this.nodeRoots.clear();
        this.root = uiNode('MapRoot', this.mapHost, size.width, size.height);

        const headerH = HEADER_H * MOCK + this.insets.top;
        const available = this.screenH - headerH - this.insets.bottom;
        const contentH = (this.cloudBottomB() + 170) * MOCK;
        // scale: fit the street + the cloud edge (as before); scroll: up to the top of the cloud scene (CloudLife),
        // otherwise a long street hides the mystery stalls / fog above the edge (user 2026-12-15)
        const scrollH = (this.cloudBottomB() + CLOUD_LIFE_H) * MOCK;
        this.mapScale = Math.max(MIN_SCALE, Math.min(1, available / contentH));
        this.maxScroll = Math.max(0, scrollH * this.mapScale - available);
        this.scrollY = Math.min(this.scrollY, this.maxScroll);

        this.drawBackground();
        const layer = uiNode('MapLayer', this.root, this.screenW / this.mapScale, contentH + 4000 * MOCK);
        layer.getComponent(UITransform)!.setAnchorPoint(0.5, 0);
        layer.setScale(this.mapScale, this.mapScale, 1);
        this.mapLayer = layer;
        this.applyScroll();
        this.enableDrag(layer);

        this.drawStreet(contentH / MOCK);
        GAME_CATALOG.forEach((g, i) => this.drawStallNode(g, i));
        this.drawAvatar();
        this.inviteLayer = uiNode('invites', this.mapLayer!);
        this.drawClouds();
        this.drawHeader(headerH);
    }

    private applyScroll(): void {
        this.mapLayer?.setPosition(0, this.bottomY - this.scrollY);
    }

    /** Vertical drag to scroll (only when the map is taller than the screen). */
    private enableDrag(layer: Node): void {
        layer.on(Node.EventType.TOUCH_START, () => {
            // a touch that stops a gliding street is not a tap on a stall
            this.dragMoved = this.scrollAnim && !this.touching && Math.abs(this.flingV) > 150 ? 999 : 0;
            if (this.maxScroll <= 0) return;
            this.touching = true; this.flingV = 0;
            if (!this.scrollAnim) { this.scrollTarget = this.scrollY; this.animY = this.scrollY; this.scrollAnim = true; }
            this.lastMoveMs = Date.now();
        });
        if (this.maxScroll <= 0) return;
        layer.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            const now = Date.now();
            this.lastDragAt = now;
            const dy = e.getUIDelta().y;
            this.dragMoved += Math.abs(dy);
            if (!this.scrollAnim) { this.scrollTarget = this.scrollY; this.animY = this.scrollY; this.scrollAnim = true; }
            this.touching = true;
            this.scrollTarget = Math.max(0, Math.min(this.maxScroll, this.scrollTarget - dy));
            const sec = Math.max(0.008, (now - this.lastMoveMs) / 1000);
            const v = Math.max(-4000, Math.min(4000, -dy / sec));
            this.flingV = this.flingV * 0.5 + v * 0.5;
            this.lastMoveMs = now;
        });
        const release = () => {
            this.touching = false;
            if (Date.now() - this.lastMoveMs > 90) this.flingV = 0;   // finger stopped before lifting: no glide
        };
        layer.on(Node.EventType.TOUCH_END, release);
        layer.on(Node.EventType.TOUCH_CANCEL, release);
    }

    /** Scroll so game `i` sits around 40% of the visible map height. */
    private scrollToNode(i: number): void {
        if (this.maxScroll <= 0) return;
        const available = this.screenH - HEADER_H * MOCK - this.insets.top - this.insets.bottom;
        const want = this.nb(i) * MOCK * this.mapScale - available * 0.4;
        this.scrollY = Math.max(0, Math.min(this.maxScroll, want));
        this.applyScroll();
    }

    private drawBackground(): void {
        const g = uiNode('bg', this.root!).addComponent(Graphics);
        g.fillColor = col(CoreColors.cream);
        g.rect(-this.screenW / 2 - 5, -this.screenH / 2 - 5, this.screenW + 10, this.screenH + 10);
        g.fill();
    }

    private nodeCaption(game: GameEntry, state: MapNodeState): string {
        if (state === 'open') {
            const best = progress.getBest(game.id);
            return best > 0 ? i18n.t('map.best', { score: best }) : i18n.t('map.notPlayed');
        }
        if (game.comingSoon) return i18n.t('map.comingSoon');
        const rule = game.unlock;
        if (rule.kind === 'always') return '';
        const from = getGame(rule.fromGameId);
        const fromName = from ? from.name[i18n.lang] : rule.fromGameId;
        if (from && (!progress.isUnlocked(from) || from.id === this.celebrating)) return i18n.t('map.openPrevFirst', { game: fromName });
        if (rule.kind === 'score') return i18n.t('map.condScore', { score: rule.minScore, game: fromName });
        return i18n.t('map.condTop', { pct: rule.topPercent, score: rule.minScore, game: fromName });
    }

    /** Standing in the middle of the road, level with stall i. */
    private avatarPos(i: number): Vec3 {
        const b = this.nb(i) - 6;
        const s = this.Q(this.roadX(b), b);
        return new Vec3(s.x, s.y, 0);
    }

    /** A little person standing on the road, name tag (max 3 characters) above the head. */
    private drawAvatar(): void {
        const a = uiNode('avatar', this.mapLayer!, 56 * MOCK, 90 * MOCK);
        a.setPosition(this.introWalk ? this.gatePos() : this.avatarPos(this.avatarIndex()));
        const fig = player.figure();
        this.figure = new PlayerFigure(a, fig.style, fig.gender);
        // name tag
        chip(a, player.shortName(3), CoreColors.white, 12 * MOCK).setPosition(0, 50 * MOCK);
        pressable(a, () => { if (!this.busy && this.dragMoved < 12 * MOCK) showProfileModal(this.top, () => this.build()); });
        this.avatar = a;
    }

    private drawClouds(): void {
        const w = this.screenW / this.mapScale;
        const targetB = this.cloudBottomB();
        const fromB = this.cloudFromB !== null && this.cloudFromB < targetB ? this.cloudFromB : targetB;
        const holder = uiNode('cloudLayer', this.mapLayer!);
        const g = uiNode('clouds', holder).addComponent(Graphics);
        const bottom = fromB * MOCK;
        const top = bottom + 4000 * MOCK;
        const bumps: [number, number, number][] = [];
        for (let x = -w / 2 - 20 * MOCK; x <= w / 2 + 40 * MOCK; x += 62 * MOCK) {
            bumps.push([x, bottom + ((bumps.length % 2) ? 6 : -4) * MOCK, (34 + (bumps.length % 3) * 6) * MOCK]);
        }
        g.fillColor = col(CoreColors.ink);
        bumps.forEach(([x, y, r]) => g.circle(x, y, r + BORDER * 0.6));
        g.fill();
        g.fillColor = col(CoreColors.white);
        bumps.forEach(([x, y, r]) => g.circle(x, y, r - BORDER * 0.4));
        g.rect(-w / 2 - 50, bottom, w + 100, top - bottom);
        g.fill();
        const c = chip(holder, i18n.t('map.moreAbove'), CoreColors.cream);
        c.setPosition(0, bottom + 60 * MOCK);
        pressable(c, () => this.say('toast.comingSoon'));
        // mystery stalls, drifting fog, sparkles, bobbing chip + chevrons (user 2026-12-15: the area looked dull)
        this.cloudLife = new CloudLife(holder, w, bottom, c);
        if (fromB < targetB) {
            // O3: the cloud bank drifts up and puffs away, revealing the newly visible game(s)
            cloudPuffs(this.mapLayer!, w, bottom);
            tween(holder).delay(0.25)
                .to(1.0, { position: new Vec3(0, (targetB - fromB) * MOCK, 0) }, { easing: 'quadInOut' })
                .start();
        }
    }

    private drawHeader(h: number): void {
        const w = this.screenW;
        const bar = uiNode('header', this.root!, w, h);
        bar.setPosition(0, this.screenH / 2 - h / 2);
        const g = bar.addComponent(Graphics);
        g.fillColor = col(CoreColors.cream); g.rect(-w / 2, -h / 2, w, h + 5); g.fill();
        g.fillColor = col(CoreColors.ink); g.rect(-w / 2, -h / 2 - BORDER / 2, w, BORDER); g.fill();
        // content row sits below the notch
        const rowY = -h / 2 + (HEADER_H * MOCK) / 2;
        const left = -w / 2 + this.insets.left;
        drawAppLogo(bar, 46 * MOCK).setPosition(left + 16 * MOCK + 23 * MOCK, rowY + 1 * MOCK);
        drawStackedWordmark(bar, i18n.t('app.name'), 21 * MOCK).setPosition(left + 72 * MOCK, rowY + 1 * MOCK);
        const step = 60 * MOCK;
        const right = w / 2 - this.insets.right - 16 * MOCK - 24 * MOCK;
        // M2 notifications are real (unlocks, on the device); S3 leaderboards wait for the backend
        iconButton(bar, 'bell', drawBell, () => { if (!this.busy) showNotificationsModal(this.top, () => this.build()); }, notifications.unreadCount())
            .setPosition(right - step * 2, rowY + 3 * MOCK);
        iconButton(bar, 'trophy', drawTrophy, () => { if (!this.busy) new LeaderboardPage(this.top, () => undefined); })
            .setPosition(right - step, rowY + 3 * MOCK);
        iconButton(bar, 'gear', drawGear, () => {
            if (!this.busy) showSettingsModal(this.top, this.bottomY, () => showProfileModal(this.top, () => this.build()),
                () => this.onAccountDeleted(), () => this.build());
        }).setPosition(right, rowY + 3 * MOCK);
    }

    private say(key: string, params?: Record<string, string | number>): void {
        toast(this.top, i18n.t(key, params), this.bottomY);
    }

    /** M9 wiped the device: start over like a fresh install (name first). */
    private onAccountDeleted(): void {
        this.scrollY = 0;
        this.build();
        this.busy = true;
        showNameModal(this.top, () => { this.busy = false; this.build(); });
    }

    // ------------------------------------------------------------------ taps

    private onTapGame(game: GameEntry, state: MapNodeState): void {
        if (this.busy || this.dragMoved > 12 * MOCK) return;
        if (state === 'open') {
            this.invites.pause(8);
            this.walkToStall(GAME_CATALOG.indexOf(game), () => this.enterGame(game));
        } else if (game.comingSoon) this.say('toast.comingSoonGame');
        else showLockedGameModal(this.top, game, state === 'locked' ? () => this.startTrial(game) : undefined);
    }

    /** Enter a game from the street: no ad here any more (user 2026-12-15, interstitials come after 3–5 rounds: AdsService.afterRound). */
    private enterGame(game: GameEntry): void {
        if (this.frame || this.busy) return;
        this.openGame(game, false);
    }

    /** Locked game: rewarded ad watched to the end -> 1 trial round (no interstitial on top of it). */
    private startTrial(game: GameEntry): void {
        if (this.frame || this.busy) return;
        if (ads.trialsLeft(game.id) <= 0) { this.say('locked.noTrialsLeft'); return; }
        this.busy = true;
        ads.showRewarded('trial', (r) => {
            this.busy = false;
            if (r === 'rewarded') {
                ads.useTrial(game.id);
                this.openGame(game, true);
            } else this.say(r === 'skipped' ? 'toast.adSkipped' : 'toast.noAd');
        });
    }

    private openGame(game: GameEntry, trial: boolean): void {
        if (this.frame) return;
        visitLog.markPlayed(game.id);
        this.invites.pause(0);
        this.mapHost.active = false;
        this.frame = new GameFrame(this.gameHost, game, trial, () => {
            this.frame = null;
            this.mapHost.active = true;
            this.invites.pause(3);
            this.build();
            this.askAdConsent(() => this.offlineNotice(() => this.playCelebrations()));
        });
    }

    // ------------------------------------------------------------------ XómGem street

    private lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
        return new Vec3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 0);
    }

    /** Grass, the road with its centre dashes, lantern strings across the road and the village gate at the bottom. */
    private drawStreet(contentB: number): void {
        const w = this.screenW / this.mapScale;
        const bottom = -80 * MOCK;
        const top = (contentB + 300) * MOCK;
        const g = uiNode('street', this.mapLayer!).addComponent(Graphics);
        // grass with a light dot pattern
        g.fillColor = col('#BDE59A');
        g.rect(-w / 2 - 10, bottom, w + 20, top - bottom);
        g.fill();
        g.fillColor = col('#A6D681');
        for (let b = -66; b * MOCK < top; b += 22) {
            for (let x = -w / 2; x < w / 2 + 22 * MOCK; x += 22 * MOCK) g.circle(x + 11 * MOCK, b * MOCK, 2 * MOCK);
        }
        g.fill();
        // road: one polyline following the street plan – ink edge, sand surface, dashed centre line
        const pts: Vec2[] = [];
        for (let b = -80; b * MOCK <= top; b += 6) pts.push(this.Q(this.roadX(b), b));
        const polyline = () => { g.moveTo(pts[0].x, pts[0].y); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y); };
        g.lineJoin = Graphics.LineJoin.ROUND; g.lineCap = Graphics.LineCap.BUTT;
        g.lineWidth = (STREET_ROAD_W + 6) * MOCK; g.strokeColor = col(CoreColors.ink); polyline(); g.stroke();
        g.lineWidth = STREET_ROAD_W * MOCK; g.strokeColor = col('#F2D6A2'); polyline(); g.stroke();
        g.lineWidth = 6 * MOCK; g.strokeColor = col('#DDB063');
        const dash = 18 * MOCK;
        let run = 0, on = true;
        for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1], c = pts[k];
            const len = Vec2.distance(a, c);
            let d = 0;
            while (d < len) {
                const step = Math.min(dash - run, len - d);
                if (on) {
                    g.moveTo(a.x + (c.x - a.x) * (d / len), a.y + (c.y - a.y) * (d / len));
                    g.lineTo(a.x + (c.x - a.x) * ((d + step) / len), a.y + (c.y - a.y) * ((d + step) / len));
                }
                d += step; run += step;
                if (run >= dash - 0.001) { run = 0; on = !on; }
            }
        }
        g.stroke();
        // lantern strings over straight stretches only
        for (let i = 0; i < this.visibleCount(); i += 2) {
            if (this.bendAt(i) || this.bendAt(i + 1)) continue;
            const b = this.nb(i) + 45;
            this.drawLanterns(g, b, this.roadX(b));
        }
        this.drawGate();
    }

    private drawLanterns(g: Graphics, b: number, cx: number): void {
        const s = this.Q(cx - 61, b), c = this.Q(cx, b - 20), e = this.Q(cx + 61, b);
        g.lineWidth = 2 * MOCK; g.strokeColor = col(CoreColors.ink);
        g.moveTo(s.x, s.y); g.quadraticCurveTo(c.x, c.y, e.x, e.y); g.stroke();
        const lamps: [number, number, string][] = [[-41, 5, CoreColors.red], [-16, 9, CoreColors.yellow], [16, 9, CoreColors.red], [41, 5, CoreColors.yellow]];
        lamps.forEach(([dx, sag, color]) => {
            const x = cx + dx;
            const top = this.Q(x, b - sag), mid = this.Q(x, b - sag - 13);
            g.lineWidth = 2 * MOCK;
            g.moveTo(top.x, top.y); g.lineTo(top.x, top.y - 5 * MOCK); g.stroke();
            g.ellipse(mid.x, mid.y, 6 * MOCK, 8 * MOCK);
            g.fillColor = col(color); g.fill();
            g.lineWidth = 2 * MOCK; g.stroke();
        });
    }

    /**
     * Village gate (cổng xóm) across the road at the bottom of the street – same design as the app icon
     * (art-src/core/app_icon.py, chosen 2026-11-24): two-tier blue roof with upturned eaves, red eave
     * boards, red posts on yellow bases, yellow beam, green plaque, two red lanterns at the eave tips.
     * Coordinates are mockup px (x across, b up); icon px map as x = 195 + (X - 512) * 0.275, b = 74 + (476 - Y) * 0.275.
     */
    private drawGate(): void {
        const n = uiNode('gate', this.mapLayer!);
        const g = n.addComponent(Graphics);
        const ink = col(CoreColors.ink);
        const lift = 3 * MOCK;                       // "raised" thick bottom edge
        g.lineJoin = Graphics.LineJoin.ROUND;
        g.lineCap = Graphics.LineCap.ROUND;
        g.lineWidth = BORDER; g.strokeColor = ink;
        const poly = (p: number[][], fill: string, raise = true) => {
            const q = p.map(([x, b]) => this.Q(x, b));
            const path = (dy: number) => {
                g.moveTo(q[0].x, q[0].y - dy);
                for (let i = 1; i < q.length; i++) g.lineTo(q[i].x, q[i].y - dy);
                g.close();
            };
            if (raise) { path(lift); g.fillColor = ink; g.fill(); g.stroke(); }
            path(0); g.fillColor = col(fill); g.fill(); g.stroke();
        };
        const box = (x0: number, b0: number, x1: number, b1: number, fill: string, r = 2, raise = true) => {
            const p = this.Q(x0, b0);
            const w = (x1 - x0) * MOCK, h = (b1 - b0) * MOCK;
            if (raise) { g.roundRect(p.x, p.y - lift, w, h, r * MOCK); g.fillColor = ink; g.fill(); g.stroke(); }
            g.roundRect(p.x, p.y, w, h, r * MOCK); g.fillColor = col(fill); g.fill(); g.stroke();
        };
        const stripe = (x0: number, x1: number, b: number, color: string) => {
            const p0 = this.Q(x0, b), p1 = this.Q(x1, b);
            g.lineWidth = 2.6 * MOCK; g.strokeColor = col(color);
            g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke();
            g.lineWidth = BORDER; g.strokeColor = ink;
        };
        const roofDark = '#2F86D6';

        // posts on yellow bases
        box(127, -6, 145, 74, CoreColors.red);
        box(245, -6, 263, 74, CoreColors.red);
        box(123, -10, 149, 3, CoreColors.yellow);
        box(241, -10, 267, 3, CoreColors.yellow);
        // beam + plaque
        box(117, 55, 273, 66, CoreColors.yellow);
        box(150, 34, 240, 56, CoreColors.green, 4);
        // main roof
        poly([[108, 74], [95, 94], [113, 88], [145, 111], [245, 111], [277, 88], [295, 94], [282, 74]], CoreColors.blue);
        stripe(137, 253, 99, roofDark);
        stripe(126, 264, 86.5, roofDark);
        box(111, 70, 279, 78, CoreColors.red, 2);
        // upper roof + ridge
        poly([[151, 110], [142, 125], [157, 122], [175, 140], [215, 140], [233, 122], [248, 125], [239, 110]], CoreColors.blue);
        stripe(158, 232, 123.5, roofDark);
        box(171, 137, 219, 144, CoreColors.red, 2);
        // lanterns hanging from the eave tips
        for (const x of [111, 279]) {
            const s0 = this.Q(x, 71), s1 = this.Q(x, 64);
            g.lineWidth = 2 * MOCK;
            g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
            g.lineWidth = BORDER;
            box(x - 5, 61, x + 5, 66, CoreColors.yellow, 1, false);
            const c = this.Q(x, 53);
            g.ellipse(c.x, c.y, 9.5 * MOCK, 8.5 * MOCK);
            g.fillColor = col(CoreColors.red); g.fill(); g.stroke();
            const m0 = this.Q(x, 59), m1 = this.Q(x, 47);
            g.lineWidth = 1.6 * MOCK; g.strokeColor = col('#E04B4B');
            g.moveTo(m0.x, m0.y); g.lineTo(m1.x, m1.y); g.stroke();
            g.lineWidth = BORDER; g.strokeColor = ink;
            box(x - 4.5, 41, x + 4.5, 45.5, CoreColors.yellow, 1, false);
            const t0 = this.Q(x, 40), t1 = this.Q(x, 33);
            g.lineWidth = 2.4 * MOCK; g.strokeColor = col(CoreColors.yellow);
            g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.stroke();
            g.lineWidth = BORDER; g.strokeColor = ink;
        }
        const c = this.Q(195, 45);
        label(n, i18n.t('street.gate'), { size: 14 * MOCK }).node.setPosition(c.x, c.y);
    }

    /** One game stall: artwork + name plate (name, best score or unlock condition) + order badge. */
    private drawStallNode(game: GameEntry, i: number): void {
        const state = this.stateOf(game);
        if (state === 'cloud') return;
        const open = state === 'open';
        const kind = stallKindFor(game.order);
        const pos = this.Q(this.nx(i), this.nb(i));
        const root = uiNode(game.id, this.mapLayer!, STALL_W, STALL_H);
        root.setPosition(pos.x, pos.y);
        this.nodeRoots.set(game.id, root);
        const face = uiNode('face', root, STALL_W, STALL_H);
        drawStall(face, kind, game.color, !open);

        // name plate (same place on every stall of a kind, easy to read)
        const pw = 108 * MOCK, ph = (open ? 34 : 46) * MOCK;
        const plateY = (68 - stallPlateTop(kind)) * MOCK - ph / 2;
        const plate = panel(face, 'plate', { w: pw, h: ph, fill: open ? '#FFF6E5' : '#EFE9DE', radius: 9 * MOCK, raise: Math.round(3 * MOCK), border: Math.round(2.5 * MOCK) });
        plate.root.setPosition(0, plateY);
        const caption = open ? '' : this.nodeCaption(game, state);
        if (open) {
            label(plate.face, game.name[i18n.lang], { size: 15 * MOCK, width: pw - 10 * MOCK });
        } else {
            label(plate.face, game.name[i18n.lang], { size: 13 * MOCK, width: pw - 34 * MOCK }).node.setPosition(8 * MOCK, 11 * MOCK);
            label(plate.face, caption, { size: 9.5 * MOCK, bold: false, width: pw - 8 * MOCK, wrap: true, color: CoreColors.muted }).node.setPosition(0, -9 * MOCK);
            // padlock (named "lock": the O3 celebration breaks it)
            const lock = uiNode('lock', face, 24 * MOCK, 24 * MOCK);
            lock.setPosition(-pw / 2 + 16 * MOCK, plateY + 11 * MOCK);
            const lg = lock.addComponent(Graphics);
            lg.lineWidth = 2.4 * MOCK; lg.strokeColor = col(CoreColors.ink);
            lg.lineCap = Graphics.LineCap.ROUND; lg.lineJoin = Graphics.LineJoin.ROUND;
            drawLock(lg, 0.55);
            chip(face, i18n.t('map.trial'), CoreColors.yellow, 11 * MOCK).setPosition(0, (68 - stallPillTop(kind) - 11) * MOCK);
        }
        // best score on the outer top corner (none until the game has been played)
        const best = open ? progress.getBest(game.id) : 0;
        if (best > 0) {
            const left = i % 2 === 0;
            const txt = String(best);
            const bw = (34 + txt.length * 9) * MOCK, bh = 26 * MOCK;
            const sb = panel(face, 'score', { w: bw, h: bh, fill: CoreColors.yellow, radius: bh / 2, raise: Math.round(2.5 * MOCK), border: Math.round(2.5 * MOCK) });
            sb.root.setPosition((left ? -1 : 1) * (STALL_W / 2 - bw / 2 + 8 * MOCK), STALL_H / 2 - 4 * MOCK);
            sb.root.angle = left ? 6 : -6;
            const star = uiNode('star', sb.face).addComponent(Graphics);
            star.node.setPosition(-bw / 2 + 14 * MOCK, 0);
            for (let k = 0; k < 10; k++) {
                const r = (k % 2 ? 3.3 : 7.5) * MOCK, an = Math.PI / 2 + k * Math.PI / 5;
                if (k === 0) star.moveTo(Math.cos(an) * r, Math.sin(an) * r); else star.lineTo(Math.cos(an) * r, Math.sin(an) * r);
            }
            star.close();
            star.fillColor = col(CoreColors.white); star.fill();
            star.lineWidth = 2 * MOCK; star.strokeColor = col(CoreColors.ink); star.lineJoin = Graphics.LineJoin.ROUND; star.stroke();
            label(sb.face, txt, { size: 14 * MOCK }).node.setPosition(9 * MOCK, 0);
        }

        pressable(root, () => this.onTapGame(game, state), face, Math.round(3 * MOCK));
    }

    /**
     * Footsteps for a runAlong() walk of `duration` s. runAlong lands 4 times (path t = 1/4, 2/4, 3/4, 1);
     * with its sineInOut easing those happen at 1/3, 1/2, 2/3 and the end of the duration.
     */
    private footsteps(duration: number): void {
        [1 / 3, 1 / 2, 2 / 3, 1].forEach((f) => this.scheduleOnce(() => this.stepFx(), duration * f));
    }

    /** One footstep: sound + the street figure's legs swing. */
    private stepFx(): void {
        coreSfx.footstep();
        if (this.figure && this.figure.root.isValid) this.figure.step();
    }

    /** Street: open stalls fully on screen that may call customers now (see StreetInvites). */
    private inviteCandidates(): InviteCandidate[] {
        if (!this.mapLayer) return [];
        const out: InviteCandidate[] = [];
        const headerBottom = this.screenH / 2 - HEADER_H * MOCK - this.insets.top;
        const toScreenY = (y: number) => this.mapLayer!.position.y + y * this.mapScale;
        const avIdx = this.avatarIndex();
        GAME_CATALOG.forEach((g, i) => {
            if (this.stateOf(g) !== 'open') return;
            const root = this.nodeRoots.get(g.id);
            if (!root) return;
            const kind = inviteKindFor(g.id, progress.getBest(g.id), g.unlock.kind === 'always');
            if (!kind) return;
            const left = i % 2 === 0;
            const x = root.position.x + (left ? 1 : -1) * 22 * MOCK;
            const y = root.position.y + STALL_H / 2 + 28 * MOCK;
            if (toScreenY(root.position.y - STALL_H / 2) < this.bottomY || toScreenY(y + 22 * MOCK) > headerBottom) return;
            out.push({ id: g.id, kind, x, y, left, nearPlayer: i === avIdx });
        });
        return out;
    }

    /** Street: where the player stands before walking in (under the village gate). */
    private gatePos(): Vec3 {
        const b = STREET_GATE_B;
        const p = this.Q(this.roadX(b), b);
        return new Vec3(p.x, p.y, 0);
    }

    /**
     * Street, app start: the player walks from the gate up the road (following its bends) to the
     * highest open stall; the street scrolls along when it is taller than the screen.
     */
    private walkFromGate(done: () => void): void {
        const av = this.avatar!;
        const fromB = STREET_GATE_B;
        const toB = this.nb(this.avatarIndex()) - 6;
        const stalls = Math.max(0, toB - fromB) / STREET_STEP_B;
        const dur = Math.min(2.6, 0.7 + stalls * 0.35);
        const steps = Math.max(3, Math.round(dur * 4));
        const available = this.screenH - HEADER_H * MOCK - this.insets.top - this.insets.bottom;
        let landed = 0;
        const place = (t: number) => {
            const b = fromB + (toB - fromB) * t;
            const p = this.Q(this.roadX(b), b);
            const hop = Math.abs(Math.sin(t * Math.PI * steps)) * 10 * MOCK;
            const k = Math.floor(t * steps + 0.001);
            if (k > landed) { landed = k; this.stepFx(); }
            av.setPosition(p.x, p.y + hop, 0);
            if (this.maxScroll > 0) {
                this.scrollY = Math.max(0, Math.min(this.maxScroll, b * MOCK * this.mapScale - available * 0.4));
                this.applyScroll();
            }
        };
        this.scrollY = 0;
        this.applyScroll();
        place(0);
        const state = { t: 0 };
        tween(state).delay(0.15)
            .to(dur, { t: 1 }, { easing: 'sineInOut', onUpdate: () => place(state.t) })
            .call(() => { this.introWalk = false; place(1); done(); })
            .start();
    }

    /** Street: the player walks across the road to the stall, then the game opens. */
    private walkToStall(i: number, done: () => void): void {
        if (!this.avatar) { done(); return; }
        this.busy = true;
        const from = this.avatar.position.clone();
        const b = this.nb(i) - 6;
        const s = this.Q(this.roadX(b) + (i % 2 === 0 ? -32 : 32), b);
        const to = new Vec3(s.x, s.y, 0);
        const dist = Vec3.distance(from, to);
        const t = Math.min(0.9, 0.3 + dist / (1400 * MOCK));
        this.footsteps(t);
        runAlong(this.avatar, from, this.lerp3(from, to, 1 / 3), this.lerp3(from, to, 2 / 3), to, t, () => {
            const stall = GAME_CATALOG[i] ? this.nodeRoots.get(GAME_CATALOG[i].id) : undefined;
            if (stall) tween(stall).to(0.08, { scale: new Vec3(1.06, 1.06, 1) }).to(0.1, { scale: new Vec3(1, 1, 1) }).start();
            this.scheduleOnce(() => { this.busy = false; done(); }, 0.2);
        });
    }

    // ------------------------------------------------------------------ O3 unlock celebration

    /** Plays the unlock effect for each newly unlocked game, one after another (once per game). */
    private playCelebrations(): void {
        if (this.busy || this.frame) return;
        const game = progress.pendingCelebrations()[0];
        if (!game) return;
        const i = GAME_CATALOG.indexOf(game);
        this.busy = true;
        this.celebrating = game.id;
        this.build();
        this.scrollToNode(i);
        const lock = this.nodeRoots.get(game.id)?.getChildByName('face')?.getChildByName('lock');
        const step2 = () => {
            this.celebrating = null;
            progress.markCelebrated(game.id);
            const prev = Math.max(0, i - 1);
            this.build();
            this.scrollToNode(i);
            const nodeRoot = this.nodeRoots.get(game.id);
            if (nodeRoot) popIn(nodeRoot);
            const pos = this.Q(this.nx(i), this.nb(i));
            confettiBurst(this.mapLayer!, pos.x, pos.y);
            if (this.avatar && i > 0) {
                // walk up the road (following its bends) to the new stall
                const a = this.avatarPos(prev), b = this.avatarPos(i);
                const b1 = this.nb(prev) - 6 + STREET_STEP_B / 3, b2 = this.nb(prev) - 6 + STREET_STEP_B * 2 / 3;
                const q1 = this.Q(this.roadX(b1), b1), q2 = this.Q(this.roadX(b2), b2);
                this.footsteps(1.0);
                runAlong(this.avatar, a, new Vec3(q1.x, q1.y, 0), new Vec3(q2.x, q2.y, 0), b, 1.0,
                    () => this.shopOpenCall(i, () => this.showUnlockCard(game)));
            } else {
                this.showUnlockCard(game);
            }
        };
        const oldCloudB = this.cloudBottomB();
        const run = () => { this.cloudFromB = oldCloudB; step2(); this.cloudFromB = null; };
        this.scheduleOnce(() => { if (lock) breakLock(lock, run); else run(); }, 0.4);
    }

    /**
     * User 2026-11-22: when a stall unlocks, its keeper calls out
     * "Mở cửa rồi, xin mời vào!" in a big yellow speech bubble over the stall, with a shop-bell sound.
     * Then `done` (the unlock card) runs.
     */
    private shopOpenCall(i: number, done: () => void): void {
        coreSfx.play('shopOpen');
        const g = GAME_CATALOG[i];
        const root = g ? this.nodeRoots.get(g.id) : undefined;
        const layer = this.inviteLayer;
        if (!root || !layer || !layer.isValid) { this.scheduleOnce(done, 1.2); return; }
        const left = i % 2 === 0;
        const text = i18n.t('unlock.shopOpen');
        const size = 16 * MOCK;
        const w = estimateTextWidth(text, size) + 36 * MOCK;
        const h = 42 * MOCK;
        const n = uiNode('shopOpen', layer, w, h + 16 * MOCK);
        n.setPosition(root.position.x + (left ? 1 : -1) * 22 * MOCK, root.position.y + STALL_H / 2 + 36 * MOCK);
        const gr = n.addComponent(Graphics);
        const ink = col(CoreColors.ink);
        gr.lineJoin = Graphics.LineJoin.ROUND;
        gr.lineWidth = Math.round(3 * MOCK); gr.strokeColor = ink;
        const tx = (left ? -1 : 1) * Math.min(w / 2 - 24 * MOCK, 34 * MOCK);
        const tip = tx + (left ? -8 : 8) * MOCK;
        gr.moveTo(tx - 9 * MOCK, -h / 2 + 2 * MOCK); gr.lineTo(tip, -h / 2 - 15 * MOCK); gr.lineTo(tx + 9 * MOCK, -h / 2 + 2 * MOCK); gr.close();
        gr.fillColor = col(CoreColors.yellow); gr.fill(); gr.stroke();
        gr.fillColor = ink;
        gr.roundRect(-w / 2, -h / 2 - 4 * MOCK, w, h, h / 2); gr.fill();
        gr.fillColor = col(CoreColors.yellow);
        gr.roundRect(-w / 2, -h / 2, w, h, h / 2); gr.fill(); gr.stroke();
        gr.rect(tx - 7.5 * MOCK, -h / 2 - 2 * MOCK, 15 * MOCK, 5 * MOCK); gr.fill();
        label(n, text, { size });
        n.setScale(new Vec3(0.01, 0.01, 1));
        tween(n).to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .to(0.08, { angle: -5 }).to(0.16, { angle: 5 }).to(0.16, { angle: -3 }).to(0.08, { angle: 0 })
            .delay(1.3)
            .to(0.2, { scale: new Vec3(0.01, 0.01, 1) })
            .call(() => { if (n.isValid) n.destroy(); done(); })
            .start();
        const face = root.getChildByName('face');
        if (face) tween(face).to(0.1, { scale: new Vec3(1.06, 1.06, 1) }).to(0.15, { scale: new Vec3(1, 1, 1) }).start();
    }

    private showUnlockCard(game: GameEntry): void {
        const layer = modalLayer(this.top, 'O3card');
        const cw = 330 * MOCK, ch = 190 * MOCK;
        const face = modalCard(layer, cw, ch);
        face.parent!.setPosition(0, -this.screenH / 2 + this.insets.bottom + 40 * MOCK + ch / 2);
        // name chip with the game's icon on its left (user 2026-12-04)
        const tagW = 170 * MOCK, tagH = 34 * MOCK, icoD = 26 * MOCK;
        const tag = panel(face, 'tag', { w: tagW, h: tagH, fill: game.color, radius: tagH / 2, raise: 0, border: Math.round(2.5 * MOCK) });
        tag.root.setPosition(0, ch / 2 - 34 * MOCK);
        const ico = uiNode('ico', tag.face, icoD, icoD);
        ico.setPosition(-tagW / 2 + 8 * MOCK + icoD / 2, 0);
        putGameBadge(ico, game, icoD, 12 * MOCK);
        label(tag.face, game.name[i18n.lang], { size: 13 * MOCK, width: tagW - icoD - 24 * MOCK }).node.setPosition(icoD / 2 + 4 * MOCK, 0);
        label(face, i18n.t('unlock.done', { game: game.name[i18n.lang] }), { size: 26 * MOCK, width: cw - 30 * MOCK }).node.setPosition(0, ch / 2 - 80 * MOCK);
        let closed = false;
        const close = (play: boolean) => {
            if (closed) return;
            closed = true;
            layer.destroy();
            this.busy = false;
            this.invites.pause(3);
            if (play) this.enterGame(game);
            else this.playCelebrations();
        };
        button(face, i18n.t('unlock.playNow'), cw - 40 * MOCK, CoreColors.green, () => close(true), drawPlay).setPosition(0, -ch / 2 + 24 * MOCK + 27 * MOCK);
        layer.on(Node.EventType.TOUCH_END, () => close(false));    // tap outside = later
    }
}
