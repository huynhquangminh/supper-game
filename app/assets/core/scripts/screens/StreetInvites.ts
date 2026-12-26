import { Node, Graphics, UIOpacity, tween, Vec3 } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col, label, estimateTextWidth } from '../ui/UiKit';
import { storage } from '../services/StorageService';

/**
 * TRIAL (XómGem street home): "Mời vào" speech bubbles over open stalls, like a stall keeper calling customers.
 * Rules approved by the user 2026-11-22:
 * - Only three kinds of invitation, in this priority:
 *     new      – opened recently (24 h) and never played  → "Mới mở nè, vào thử!"
 *     unplayed – open but no score yet                     → "Mời vào chơi!"
 *     idle     – played before, but not for 3 days          → "Lâu quá chưa ghé!"
 *   Stalls played recently are never invited.
 * - One bubble on screen at a time: ~2.5 s, then 4–7 s quiet before the next one.
 * - Only stalls fully on screen; at most 3 times per stall per app session.
 * - Nothing while splash / walking / celebration / modal or toast / dragging; 3 s after entering the
 *   street or coming back from a game; 8 s after the player taps a stall.
 * - Sound: only 'idle' ("Lâu quá chưa ghé!") has one, a short keeper's call (user 2026-12-26).
 * - New player (only one stall open): first after ~4 s, then every ~12 s.
 */
export type InviteKind = 'new' | 'unplayed' | 'idle';

export interface InviteCandidate {
    id: string;
    kind: InviteKind;
    /** Bubble anchor in the invite layer (mapLayer coordinates). */
    x: number; y: number;
    /** Stall is on the left of the road (the tail points down-left). */
    left: boolean;
    /** The player is standing at this stall. */
    nearPlayer: boolean;
}

const SHOW_S = 2.5;
const GAP_MIN_S = 4;
const GAP_MAX_S = 7;
const NEWBIE_GAP_S = 12;
const MAX_PER_STALL = 3;
const NEW_FOR_MS = 24 * 3600 * 1000;
const IDLE_AFTER_MS = 3 * 24 * 3600 * 1000;
const PRIORITY: Record<InviteKind, number> = { new: 0, unplayed: 1, idle: 2 };

const KEY_LAST = 'street.lastPlayed';
const KEY_OPENED = 'street.openedAt';

/** When each game was last opened / first seen open (device only, for the invitations). */
export const visitLog = {
    markPlayed(id: string): void {
        const m = storage.get<Record<string, number>>(KEY_LAST, {});
        m[id] = Date.now();
        storage.set(KEY_LAST, m);
    },
    lastPlayed(id: string): number | null {
        const v = storage.get<Record<string, number>>(KEY_LAST, {})[id];
        return typeof v === 'number' ? v : null;
    },
    /** First time this game was seen open (recorded on first call). */
    openedAt(id: string): number {
        const m = storage.get<Record<string, number>>(KEY_OPENED, {});
        if (typeof m[id] !== 'number') { m[id] = Date.now(); storage.set(KEY_OPENED, m); }
        return m[id];
    },
    /** DEV (?oldVisits): pretend every game was last played `days` ago. */
    devAgeAll(days: number): void {
        const m = storage.get<Record<string, number>>(KEY_LAST, {});
        Object.keys(m).forEach((k) => { m[k] = Date.now() - days * 24 * 3600 * 1000; });
        storage.set(KEY_LAST, m);
    },
};

/** Which invitation an OPEN stall gets right now, or null (played recently). */
export function inviteKindFor(id: string, best: number, alwaysOpen: boolean): InviteKind | null {
    if (best <= 0) {
        if (!alwaysOpen && Date.now() - visitLog.openedAt(id) < NEW_FOR_MS) return 'new';
        return 'unplayed';
    }
    const last = visitLog.lastPlayed(id);
    if (last === null) { visitLog.markPlayed(id); return null; }     // scores from before this feature: start counting now
    return Date.now() - last > IDLE_AFTER_MS ? 'idle' : null;
}

export interface InviteHost {
    layer(): Node | null;
    canShow(): boolean;
    candidates(): InviteCandidate[];
    openCount(): number;
    text(kind: InviteKind): string;
    /** Little bounce of the stall while it is calling. */
    nudge(id: string): void;
    /** Called when a bubble pops up (sound). */
    onShow(kind: InviteKind): void;
}

export class StreetInvites {
    private time = 0;
    private nextAt = 0;
    private quietUntil = 0;
    private bubble: Node | null = null;
    private readonly shown = new Map<string, number>();

    constructor(private readonly host: InviteHost) {}

    /** Call every frame. */
    tick(dt: number): void {
        this.time += dt;
        if (this.bubble && !this.bubble.isValid) this.bubble = null;
        if (this.bubble) return;
        if (this.time < this.nextAt || this.time < this.quietUntil) return;
        if (!this.host.canShow()) return;
        const pick = this.pick();
        if (!pick) { this.nextAt = this.time + 1.5; return; }
        this.show(pick);
        this.shown.set(pick.id, (this.shown.get(pick.id) ?? 0) + 1);
        const newbie = this.host.openCount() <= 1;
        const gap = newbie ? NEWBIE_GAP_S : GAP_MIN_S + Math.random() * (GAP_MAX_S - GAP_MIN_S);
        this.nextAt = this.time + SHOW_S + gap;
    }

    /** No bubble for `seconds` (removes the one showing). */
    pause(seconds: number): void {
        this.quietUntil = Math.max(this.quietUntil, this.time + seconds);
        if (this.bubble && this.bubble.isValid) this.bubble.destroy();
        this.bubble = null;
    }

    private pick(): InviteCandidate | null {
        const list = this.host.candidates().filter((c) => (this.shown.get(c.id) ?? 0) < MAX_PER_STALL);
        if (!list.length) return null;
        list.sort((a, b) =>
            PRIORITY[a.kind] - PRIORITY[b.kind]
            || Number(a.nearPlayer) - Number(b.nearPlayer)
            || (this.shown.get(a.id) ?? 0) - (this.shown.get(b.id) ?? 0)
            || Math.random() - 0.5);
        return list[0];
    }

    private show(c: InviteCandidate): void {
        const layer = this.host.layer();
        if (!layer || !layer.isValid) return;
        const text = this.host.text(c.kind);
        const size = 13 * MOCK;
        const w = estimateTextWidth(text, size) + 28 * MOCK;
        const h = 32 * MOCK;
        const n = uiNode('invite', layer, w, h + 14 * MOCK);
        n.setPosition(c.x, c.y);
        const g = n.addComponent(Graphics);
        const ink = col(CoreColors.ink);
        const lw = Math.round(2.5 * MOCK);
        g.lineJoin = Graphics.LineJoin.ROUND;
        // tail (drawn first: the body covers its base)
        const tx = (c.left ? -1 : 1) * Math.min(w / 2 - 20 * MOCK, 30 * MOCK);
        const tip = tx + (c.left ? -7 : 7) * MOCK;
        g.moveTo(tx - 8 * MOCK, -h / 2 + 2 * MOCK); g.lineTo(tip, -h / 2 - 13 * MOCK); g.lineTo(tx + 8 * MOCK, -h / 2 + 2 * MOCK); g.close();
        g.fillColor = col(CoreColors.white); g.fill();
        g.lineWidth = lw; g.strokeColor = ink; g.stroke();
        // raised bubble
        g.fillColor = ink;
        g.roundRect(-w / 2, -h / 2 - 3 * MOCK, w, h, h / 2); g.fill();
        g.fillColor = col(CoreColors.white);
        g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke();
        // open the bubble edge where the tail joins
        g.fillColor = col(CoreColors.white);
        g.rect(tx - 6.5 * MOCK, -h / 2 - 1.8 * MOCK, 13 * MOCK, 4.5 * MOCK); g.fill();
        label(n, text, { size });

        const op = n.addComponent(UIOpacity);
        n.setScale(new Vec3(0.01, 0.01, 1));
        tween(n).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
            .to(0.08, { angle: -4 }).to(0.16, { angle: 4 }).to(0.08, { angle: 0 })
            .start();
        tween(op).delay(SHOW_S - 0.35).to(0.35, { opacity: 0 })
            .call(() => { if (n.isValid) n.destroy(); })
            .start();
        this.host.nudge(c.id);
        this.host.onShow(c.kind);
        this.bubble = n;
    }
}
