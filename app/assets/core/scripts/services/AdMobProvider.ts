import { native } from 'cc';
import type { AdProvider, RewardResult, RewardPlacement } from './AdsService';
import { ADMOB_UNITS } from '../config/AdConfig';

/** If the ad has not opened within this time, give up (the game opens / the player is told "no ad"). */
const OPEN_TIMEOUT_MS = 8000;

/**
 * Real ads on the iPhone build: talks to AdMobBridge.m (app/native/engine/ios/admob/) through Cocos jsbBridgeWrapper events.
 *   JS -> native : admob.init (JSON ad units), admob.showInterstitial, admob.showRewarded ("trial" | "noAds")
 *   native -> JS : admob.ready, admob.opened, admob.interstitialDone ("shown" | "failed"),
 *                  admob.rewardedDone ("rewarded" | "skipped" | "failed"), admob.log,
 *                  admob.privacy ("required" | "notRequired" | "unknown"), admob.privacyDone ("" | error)
 *   JS -> native (2026-12-06): admob.showPrivacyOptions (EU/UK consent choices, Settings row)
 * Consent (UMP) + App Tracking Transparency prompts run natively on admob.init.
 */
export class AdMobProvider implements AdProvider {
    readonly name = 'admob';
    private started = false;
    private pendingInterstitial: ((shown: boolean) => void) | null = null;
    private pendingRewarded: ((r: RewardResult) => void) | null = null;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private privacyRequired = false;
    private pendingPrivacy: ((ok: boolean) => void) | null = null;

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
        b.dispatchEventToNative('admob.init', JSON.stringify(ADMOB_UNITS));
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
