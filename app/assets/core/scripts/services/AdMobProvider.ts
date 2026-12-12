import { native } from 'cc';
import type { AdProvider, RewardResult, RewardPlacement, ConsentResult } from './AdsService';
import { ADMOB_UNITS } from '../config/AdConfig';

/** If the ad has not opened within this time, give up (the game opens / the player is told "no ad"). */
const OPEN_TIMEOUT_MS = 8000;
/** Consent flow: no answer from the native side within this time (before any form / prompt shows) = try again later. */
const CONSENT_TIMEOUT_MS = 15000;

/**
 * Real ads on the iPhone build: talks to AdMobBridge.m (app/native/engine/ios/admob/) through Cocos jsbBridgeWrapper events.
 *   JS -> native : admob.init (JSON ad units), admob.showInterstitial, admob.showRewarded ("trial" | "noAds")
 *   native -> JS : admob.ready, admob.opened, admob.interstitialDone ("shown" | "failed"),
 *                  admob.rewardedDone ("rewarded" | "skipped" | "failed"), admob.log,
 *                  admob.privacy ("required" | "notRequired" | "unknown"), admob.privacyDone ("" | error)
 *   JS -> native (2026-12-06): admob.showPrivacyOptions (EU/UK consent choices, Settings row)
 * Consent (2026-12-12): admob.init only sends the config. The first time (after the name screen, online) AdsService calls
 * gatherConsent(): admob.gatherConsent -> native answers admob.consent "offline" (ask again later) | "asking" (a form or
 * prompt is on screen) | "needAtt" (show the explanation, then admob.askAtt) | "done". Later sessions: startQuiet() = admob.start.
 */
export class AdMobProvider implements AdProvider {
    readonly name = 'admob';
    private started = false;
    private pendingInterstitial: ((shown: boolean) => void) | null = null;
    private pendingRewarded: ((r: RewardResult) => void) | null = null;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private privacyRequired = false;
    private pendingPrivacy: ((ok: boolean) => void) | null = null;
    private consentNeedAtt: ((ask: () => void) => void) | null = null;
    private consentDone: ((r: ConsentResult) => void) | null = null;
    private consentTimer: ReturnType<typeof setTimeout> | null = null;

    /** True when the native bridge exists (iOS / Android / macOS native builds). */
    static available(): boolean {
        try { return !!native && !!native.jsbBridgeWrapper; } catch { return false; }
    }

    init(): void {
        if (this.started) return;
        this.started = true;
        const b = native.jsbBridgeWrapper;
        b.addNativeEventListener('admob.ready', () => console.log('[AdMob] ready'));
        b.addNativeEventListener('admob.log', (arg: string) => console.log(`[AdMob] ${arg}`));
        b.addNativeEventListener('admob.opened', () => this.clearTimer());
        b.addNativeEventListener('admob.privacy', (arg: string) => { this.privacyRequired = arg === 'required'; });
        b.addNativeEventListener('admob.privacyDone', (arg: string) => {
            const cb = this.pendingPrivacy;
            this.pendingPrivacy = null;
            cb?.(!arg);
        });
        b.addNativeEventListener('admob.interstitialDone', (arg: string) => {
            this.clearTimer();
            const cb = this.pendingInterstitial;
            this.pendingInterstitial = null;
            cb?.(arg === 'shown');
        });
        b.addNativeEventListener('admob.rewardedDone', (arg: string) => {
            this.clearTimer();
            const cb = this.pendingRewarded;
            this.pendingRewarded = null;
            cb?.(arg === 'rewarded' || arg === 'skipped' ? arg : 'failed');
        });
        b.addNativeEventListener('admob.consent', (arg: string) => this.onConsent(arg));
        b.dispatchEventToNative('admob.init', JSON.stringify(ADMOB_UNITS));
    }

    /** First-time consent flow (UMP form in the EU/UK, then the tracking prompt after our explanation screen). */
    gatherConsent(onNeedAtt: (ask: () => void) => void, done: (r: ConsentResult) => void): void {
        this.init();
        this.consentNeedAtt = onNeedAtt;
        this.consentDone = done;
        // no answer at all (no network stack / stuck request): give up for this time, ask again later
        this.consentTimer = setTimeout(() => { this.consentTimer = null; this.endConsent('offline'); }, CONSENT_TIMEOUT_MS);
        native.jsbBridgeWrapper.dispatchEventToNative('admob.gatherConsent', '');
    }

    /** Consent was gathered in an earlier session: start ads quietly (no form, no prompt). */
    startQuiet(): void {
        this.init();
        native.jsbBridgeWrapper.dispatchEventToNative('admob.start', '');
    }

    private onConsent(arg: string): void {
        if (this.consentTimer !== null) { clearTimeout(this.consentTimer); this.consentTimer = null; }
        if (arg === 'needAtt') {
            const show = this.consentNeedAtt;
            this.consentNeedAtt = null;
            // no callback = this attempt already timed out: never open the prompt without our explanation (next time)
            if (show) show(() => native.jsbBridgeWrapper.dispatchEventToNative('admob.askAtt', ''));
        } else if (arg === 'done' || arg === 'offline') {
            this.endConsent(arg);
        }   // "asking": a form / prompt is on screen, wait for the player
    }

    private endConsent(r: ConsentResult): void {
        const cb = this.consentDone;
        this.consentDone = null;
        this.consentNeedAtt = null;
        cb?.(r);
    }

    showInterstitial(done: (shown: boolean) => void): void {
        this.init();
        this.pendingInterstitial = done;
        this.armTimer(() => {
            const cb = this.pendingInterstitial;
            this.pendingInterstitial = null;
            cb?.(false);
        });
        native.jsbBridgeWrapper.dispatchEventToNative('admob.showInterstitial', '');
    }

    showRewarded(placement: RewardPlacement, done: (r: RewardResult) => void): void {
        this.init();
        this.pendingRewarded = done;
        this.armTimer(() => {
            const cb = this.pendingRewarded;
            this.pendingRewarded = null;
            cb?.('failed');
        });
        native.jsbBridgeWrapper.dispatchEventToNative('admob.showRewarded', placement);
    }

    privacyOptionsRequired(): boolean { return this.privacyRequired; }

    showPrivacyOptions(done: (ok: boolean) => void): void {
        this.init();
        this.pendingPrivacy = done;
        native.jsbBridgeWrapper.dispatchEventToNative('admob.showPrivacyOptions', '');
    }

    private armTimer(onTimeout: () => void): void {
        this.clearTimer();
        this.timer = setTimeout(() => { this.timer = null; console.warn('[AdMob] ad did not open in time'); onTimeout(); }, OPEN_TIMEOUT_MS);
    }

    private clearTimer(): void {
        if (this.timer !== null) { clearTimeout(this.timer); this.timer = null; }
    }
}
