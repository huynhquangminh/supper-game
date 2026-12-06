import { sys, view } from 'cc';

/**
 * Space taken by the notch / status bar (top) and home indicator (bottom), in design units.
 * Always 0 in the browser preview; real values on iPhone/Android builds.
 */
export interface Insets { top: number; bottom: number; left: number; right: number }

export function safeInsets(): Insets {
    const vs = view.getVisibleSize();
    const r = sys.getSafeAreaRect();
    if (!r || r.width <= 0 || r.height <= 0) return { top: 0, bottom: 0, left: 0, right: 0 };
    return {
        top: Math.max(0, vs.height - (r.y + r.height)),
        bottom: Math.max(0, r.y),
        left: Math.max(0, r.x),
        right: Math.max(0, vs.width - (r.x + r.width)),
    };
}
