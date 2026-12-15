import { EventTarget, sys } from 'cc';

/**
 * Online / offline (user 2026-12-15: unlocking a new game needs the network).
 * - Phone build: the system's reachability (sys.getNetworkType: NONE = no Wi-Fi / no mobile data).
 *   Wi-Fi without internet still counts as online; the server check comes with the backend.
 * - Browser: navigator.onLine as well.
 * - DEV (Preview): ?offline = offline the whole session, ?offline=30 = offline for the first 30 s (to test
 *   "back online -> the held unlocks open").
 * poll() runs every 2 s (started by MapScreen); EVENT_ONLINE is emitted when the device comes back online.
 */
export class NetworkService {
    static readonly EVENT_ONLINE = 'net-online';
    readonly events = new EventTarget();
    private devOfflineUntil = 0;        // ms timestamp; Infinity = whole session
    private last: boolean | null = null;
    private timer: ReturnType<typeof setInterval> | null = null;

    /** DEV: called by MapScreen.applyDevUrl for ?offline / ?offline=N. */
    devOffline(seconds: number): void {
        this.devOfflineUntil = seconds > 0 ? Date.now() + seconds * 1000 : Infinity;
    }

    isOnline(): boolean {
        if (Date.now() < this.devOfflineUntil) return false;
        try {
            if (sys.getNetworkType() === sys.NetworkType.NONE) return false;
        } catch { /* not available: assume online */ }
        if (sys.isBrowser && typeof navigator !== 'undefined' && navigator.onLine === false) return false;
        return true;
    }

    /** Start watching (idempotent). */
    start(): void {
        if (this.timer) return;
        this.last = this.isOnline();
        this.timer = setInterval(() => this.poll(), 2000);
    }

    private poll(): void {
        const now = this.isOnline();
        if (now && this.last === false) this.events.emit(NetworkService.EVENT_ONLINE);
        this.last = now;
    }
}

export const network = new NetworkService();
