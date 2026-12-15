import { Node, sys } from 'cc';
import { storage } from './StorageService';
import { MockAdProvider } from '../modals/MockAdModal';
import { AdMobProvider } from './AdMobProvider';

/**
 * Ads (Core only – games never touch an ad SDK; they ask through GameHost).
 *
 * Rules (user 2026-12-15, replaces the "one ad every time you enter a game" rule of 2026-12-05):
 * - Interstitial: counted on finished rounds (any game, trial rounds not counted). After a random 3–5 rounds
 *   (ROUNDS_PER_AD_MIN..MAX, new random number after each ad) ONE ad is shown when the player leaves the result
 *   screen ("Play again" / "Back to map"). Never in the middle of a round, never when entering a game from the street.
 *   No ad could be loaded -> the game goes on right away and the ad stays due (tried again after the next round).
 * - "20 minutes without ads" (Settings card): hidden for now (NO_ADS_ENABLED = false, user 2026-12-15); code kept.
 * - Rewarded: try a locked game once (max TRIALS_PER_DAY per game per day, reset 00:00 Vietnam time, counted on the device),
 *   in-game characters, and (when NO_ADS_ENABLED) the Settings card "20 minutes without ads".
 *
 * - Consent (user 2026-12-12): the first time, right after the name screen M1 (before the first game), Google's EU/UK
 *   form (only there) and then OUR explanation screen + the iPhone tracking prompt (ATT). Only asked when the device is
 *   online; offline -> remembered as pending and asked again at the next chance (app start, back from a game, app back
 *   in front). Before that, no ad is requested (an entry ad simply does not show).
 * The actual ad network sits behind AdProvider: AdMobProvider on the iPhone build (native bridge, step 2, 2026-12-05),
 * MockAdProvider ("TEST AD" card) in the browser Preview.
 */
export type RewardResult = 'rewarded' | 'skipped' | 'failed';
/** Which rewarded ad unit: try a locked game / Settings "20 minutes without ads". */
export type RewardPlacement = 'trial' | 'noAds';
/** Consent flow outcome: finished (whatever the player chose) / could not run now (offline), ask again later. */
export type ConsentResult = 'done' | 'offline';

export interface AdProvider {
    readonly name: string;
    /** Set up the ad SDK bridge (no prompt). Called once when the app starts. */
    init?(): void;
    /** First-time consent flow; `onNeedAtt(ask)` shows the explanation screen, which calls `ask()` to open the tracking prompt. */
    gatherConsent?(onNeedAtt: (ask: () => void) => void, done: (r: ConsentResult) => void): void;
    /** Consent gathered in an earlier session: start ads without any prompt. */
    startQuiet?(): void;
    /** Show a full-screen ad; `done(shown)` is called once when it is closed (or could not be shown). */
    showInterstitial(done: (shown: boolean) => void): void;
    /** Show a rewarded ad; `done` is called once: watched to the end / closed early / not available. */
    showRewarded(placement: RewardPlacement, done: (r: RewardResult) => void): void;
    /** EU/UK (UMP): true when the player must be able to reopen the consent choices from Settings. */
    privacyOptionsRequired?(): boolean;
    /** Open Google's privacy options form; `done(ok)` when it is closed (false = could not be shown). */
    showPrivacyOptions?(done: (ok: boolean) => void): void;
}

/** DEV (Preview): 'normal' | 'fail' (no ad available) | 'off' (ads never shown). Set by ?ads=… in MapScreen. */
export type AdsDevMode = 'normal' | 'fail' | 'off';

export const NO_ADS_MINUTES = 20;
/** Settings card "20 minutes without ads": hidden for now (user 2026-12-15). true = card back + the ad-free time counts again. */
export const NO_ADS_ENABLED = false;
/** Interstitial after a random number of finished rounds in this range (inclusive, user 2026-12-15). */
export const ROUNDS_PER_AD_MIN = 3;
export const ROUNDS_PER_AD_MAX = 5;
export const TRIALS_PER_DAY = 5;

const K_NO_ADS_UNTIL = 'ads.noAdsUntil';
const K_TRIALS = 'ads.trials';
/** Finished rounds since the last interstitial + how many are needed for the next one (random 3–5). */
const K_ROUNDS = 'ads.rounds';
interface RoundLog { count: number; target: number; }
const randomTarget = () => ROUNDS_PER_AD_MIN + Math.floor(Math.random() * (ROUNDS_PER_AD_MAX - ROUNDS_PER_AD_MIN + 1));
/** true once the consent flow (EU form + tracking prompt) has run on this device (2026-12-12). */
const K_CONSENT_DONE = 'ads.consentDone';

interface TrialLog { day: string; counts: Record<string, number>; }

/** Day key in Vietnam time (UTC+7, no daylight saving) – the trial counter resets at 00:00 VN. No Intl (native has no ICU). */
function vnDay(now = Date.now()): string {
    const d = new Date(now + 7 * 3600 * 1000);
    return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
}

export class AdsService {
    private host: Node | null = null;
    private provider: AdProvider;
    private showing = false;
    devMode: AdsDevMode = 'normal';
    /** DEV ?ads=privacy: show the "Ad privacy options" Settings row in the Preview. */
    devPrivacy = false;
    /** DEV ?ads=consent: the Preview shows the tracking explanation screen once (nothing is saved). */
    devConsent = false;
    private consentRunning = false;

    constructor() {
        this.provider = sys.isNative && sys.os === sys.OS.IOS && AdMobProvider.available()
            ? new AdMobProvider()
            : new MockAdProvider(() => this.host, () => this.devMode === 'fail');
    }

    /** Call once at app start (MapScreen.start). Consent already gathered earlier: start AdMob quietly (preload ads). */
    init(): void {
        this.provider.init?.();
        if (this.consentDone()) this.provider.startQuiet?.();
    }

    consentDone(): boolean { return storage.get<boolean>(K_CONSENT_DONE, false); }

    /**
     * Ask for ad consent if it is still pending (first launch after M1, or pending because the player was offline).
     * `explain(ask)` must show the explanation screen and call `ask()` from its button. `done()` is always called once
     * (right away when nothing is pending, offline, or in the Preview).
     */
    ensureConsent(explain: (ask: () => void) => void, done: () => void): void {
        if (this.devConsent && !this.consentRunning) {           // Preview: look at the explanation screen once
            this.devConsent = false;
            explain(() => done());
            return;
        }
        if (!this.provider.gatherConsent || this.consentDone() || this.consentRunning) { done(); return; }
        if (sys.getNetworkType() === sys.NetworkType.NONE) {     // offline: stays pending, ask again later
            console.log('[Ads] consent pending (offline)');
            done();
            return;
        }
        this.consentRunning = true;
        this.provider.gatherConsent(explain, (r) => {
            this.consentRunning = false;
            if (r === 'done') storage.set(K_CONSENT_DONE, true);
            console.log(`[Ads] consent: ${r}`);
            done();
        });
    }

    /** Node the simulated ads are drawn on (MapScreen's Top layer, above the running game). */
    setHost(node: Node): void { this.host = node; }

    get isShowing(): boolean { return this.showing; }

    // ------------------------------------------------------------ interstitial after every 3–5 rounds

    private roundLog(): RoundLog {
        const log = storage.get<RoundLog | null>(K_ROUNDS, null);
        return log && log.target > 0 ? log : { count: 0, target: randomTarget() };
    }

    /** Call when a (non-trial) round ends. */
    countRound(): void {
        const log = this.roundLog();
        log.count++;
        storage.set(K_ROUNDS, log);
        console.log(`[Ads] rounds since last ad: ${log.count}/${log.target}`);
    }

    /** True when enough rounds were played for the next interstitial. */
    interstitialDue(): boolean {
        const log = this.roundLog();
        return log.count >= log.target;
    }

    /**
     * Call when the player leaves a result screen (Play again / Back to map). Shows an ad if one is due, then `done()`.
     * Ad shown -> counter back to 0 with a new random target; not available -> stays due.
     */
    afterRound(done: () => void): void {
        if (!this.interstitialDue() || this.noAdsActive() || this.devMode === 'off' || this.showing) { done(); return; }
        this.showing = true;
        let called = false;
        this.provider.showInterstitial((shown) => {
            if (called) return;
            called = true;
            this.showing = false;
            if (shown) storage.set(K_ROUNDS, { count: 0, target: randomTarget() });
            console.log(`[Ads] interstitial ${shown ? 'shown' : 'not available'} (${this.provider.name})`);
            done();
        });
    }

    // ------------------------------------------------------------ rewarded

    showRewarded(placement: RewardPlacement, done: (r: RewardResult) => void): void {
        if (this.showing) return;
        if (this.devMode === 'off') { done('rewarded'); return; }
        this.showing = true;
        let called = false;
        this.provider.showRewarded(placement, (r) => {
            if (called) return;
            called = true;
            this.showing = false;
            console.log(`[Ads] rewarded: ${r} (${this.provider.name})`);
            done(r);
        });
    }

    // ------------------------------------------------------------ privacy options (EU / UK, 2026-12-06)

    /** Settings shows the "Ad privacy options" row only when Google says it is required (players in the EEA / UK). */
    privacyOptionsRequired(): boolean { return this.devPrivacy || !!this.provider.privacyOptionsRequired?.(); }

    /** Open the consent choices again; `done(ok)` – false = no form (Preview / error). */
    showPrivacyOptions(done: (ok: boolean) => void): void {
        if (!this.provider.showPrivacyOptions) { done(false); return; }
        this.provider.showPrivacyOptions(done);
    }

    // ------------------------------------------------------------ 20 minutes without ads

    noAdsActive(): boolean { return NO_ADS_ENABLED && this.noAdsLeftMs() > 0; }

    noAdsLeftMs(): number { return Math.max(0, storage.get<number>(K_NO_ADS_UNTIL, 0) - Date.now()); }

    /** After a rewarded ad in Settings: 20 minutes from now. */
    grantNoAds(): void { storage.set(K_NO_ADS_UNTIL, Date.now() + NO_ADS_MINUTES * 60 * 1000); }

    // ------------------------------------------------------------ trial rounds of locked games

    private trialLog(): TrialLog {
        const log = storage.get<TrialLog>(K_TRIALS, { day: '', counts: {} });
        return log.day === vnDay() ? log : { day: vnDay(), counts: {} };
    }

    trialsLeft(gameId: string): number { return Math.max(0, TRIALS_PER_DAY - (this.trialLog().counts[gameId] ?? 0)); }

    /** Count one trial round (call after the rewarded ad was watched). */
    useTrial(gameId: string): void {
        const log = this.trialLog();
        log.counts[gameId] = (log.counts[gameId] ?? 0) + 1;
        storage.set(K_TRIALS, log);
    }

    /** DEV ?ads=reset: forget trial counts, ad-free time and the round counter. */
    devReset(): void {
        storage.remove(K_ROUNDS);
        storage.remove('ads.entries');      // old counter (new-player free entries, removed 2026-12-05)
        storage.remove(K_NO_ADS_UNTIL);
        storage.remove(K_TRIALS);
    }
}

export const ads = new AdsService();
