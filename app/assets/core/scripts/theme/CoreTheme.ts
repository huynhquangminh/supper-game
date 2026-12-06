import { Color } from 'cc';

/**
 * Core visual tokens, taken from the approved design canvas (2026-11-15).
 * Only Core uses these – each game has its own look.
 */
export const CoreColors = {
    ink: '#1E1B2E',        // outlines, text, "raised" bottom edge
    cream: '#FFF3D6',      // app background
    paper: '#FFFBF0',      // modal background
    white: '#FFFFFF',
    muted: '#5E5870',      // secondary text
    line: '#D9CFB8',       // dashed separators
    disabled: '#E9E2D2',
    yellow: '#FFC93C',     // primary button
    blue: '#4DABF7',
    green: '#51CF66',
    red: '#FF6B6B',
    orange: '#FFA94D',
    purple: '#B197FC',
    pink: '#FF8CC6',       // player avatar
    badge: '#D6336C',      // unread badge
    dim: '#1E1B2E94',      // overlay behind modals (ink at ~58%)
} as const;

export const CoreMetrics = {
    border: 3,             // outline width
    raise: 5,              // thickness of the "raised" bottom edge of buttons/cards
    radiusButton: 16,
    radiusCard: 18,
    radiusModal: 26,
    buttonHeight: 54,
    minTouch: 44,
} as const;

export const CoreFonts = {
    display: 'Baloo 2',    // titles, buttons (supports Vietnamese)
    body: 'Nunito',        // body text (supports Vietnamese)
} as const;

const cache = new Map<string, Color>();
/** Hex string -> cc.Color (cached). Accepts #RRGGBB or #RRGGBBAA. */
export function themeColor(hex: string): Color {
    let c = cache.get(hex);
    if (!c) {
        c = new Color().fromHEX(hex);
        cache.set(hex, c);
    }
    return c.clone();
}
