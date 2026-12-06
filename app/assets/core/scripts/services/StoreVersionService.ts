import { sys } from 'cc';

/**
 * App update check without a server (user 2026-12-05): ask Apple's public lookup API which version is on the
 * App Store, and compare it with APP_VERSION.
 *   - store version newer, same first number (1.2 -> 1.3)  = optional update ("Update" / "Later", once per version)
 *   - store version with a higher first number (1.x -> 2.0) = forced update (the old version cannot be used any more)
 * Only on the iPhone build (the lookup needs the real App Store bundle id; Android later). Never blocks the app:
 * no answer within the timeout (offline, not published yet) = no update screen.
 */
export const APP_STORE_BUNDLE_ID = 'com.minhhuynh.xomgem';
const LOOKUP = 'https://itunes.apple.com/lookup';

export interface StoreInfo { version: string; url: string }

export function checkStoreVersion(timeoutMs = 4000): Promise<StoreInfo | null> {
    if (!(sys.isNative && sys.os === sys.OS.IOS)) return Promise.resolve(null);
    return new Promise((resolve) => {
        let done = false;
        const finish = (v: StoreInfo | null) => { if (!done) { done = true; resolve(v); } };
        setTimeout(() => finish(null), timeoutMs);
        try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', `${LOOKUP}?bundleId=${APP_STORE_BUNDLE_ID}&country=vn&t=${Date.now()}`);
            xhr.timeout = timeoutMs;
            xhr.onload = () => {
                try {
                    const r = JSON.parse(xhr.responseText);
                    const app = r && r.results && r.results[0];
                    finish(app && app.version ? { version: String(app.version), url: String(app.trackViewUrl || '') } : null);
                } catch { finish(null); }
            };
            xhr.onerror = () => finish(null);
            xhr.ontimeout = () => finish(null);
            xhr.send();
        } catch { finish(null); }
    });
}

/** "1.10.0" > "1.9.2"? (numeric parts) */
export function isNewer(a: string, b: string): boolean {
    const pa = a.split('.').map((x) => parseInt(x, 10) || 0), pb = b.split('.').map((x) => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (d !== 0) return d > 0;
    }
    return false;
}

/** Forced when the first number of the store version is higher than ours. */
export function isForced(store: string, current: string): boolean {
    return (parseInt(store.split('.')[0], 10) || 0) > (parseInt(current.split('.')[0], 10) || 0);
}
