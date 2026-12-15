import { storage } from './StorageService';
import { GAME_CATALOG, GameEntry, getGame, PLAYABLE_COUNT } from '../catalog/GameCatalog';
import { settings } from './SettingsService';
import { notifications } from './NotificationService';

/**
 * Local (offline) progress: best score per game + which games are unlocked.
 * - Score-based unlocks are decided here, right after a round (works offline).
 * - Top-% unlocks come from the server later (`markUnlockedByServer`).
 * - Once unlocked, a game stays unlocked (leaderboard resets never re-lock).
 * The server stays the source of truth; this is the device's copy.
 */
const KEY_BEST = 'progress.best';
const KEY_UNLOCKED = 'progress.unlocked';
const KEY_CELEBRATED = 'progress.celebrated';

export type MapNodeState = 'open' | 'locked' | 'cloud';

/** How many locked games after the highest open one are shown (and trial-playable). */
export const VISIBLE_LOCKED_COUNT = 3;

export class ProgressService {
    getBest(gameId: string): number {
        return storage.get<Record<string, number>>(KEY_BEST, {})[gameId] ?? 0;
    }

    hasAnyScore(): boolean {
        return Object.keys(storage.get<Record<string, number>>(KEY_BEST, {})).length > 0;
    }

    /**
     * Open for play? Developer mode (Settings, test builds only) opens every real game without
     * saving it: switching developer mode off brings back the player's real unlocks.
     */
    isUnlocked(game: GameEntry): boolean {
        if (settings.devMode && !game.comingSoon) return true;
        return this.isUnlockedReal(game);
    }

    /** Unlocked by the player's own scores / the server (ignores developer mode). */
    isUnlockedReal(game: GameEntry): boolean {
        if (game.unlock.kind === 'always') return true;
        return storage.get<string[]>(KEY_UNLOCKED, []).includes(game.id);
    }

    /**
     * Save a finished (non-trial) round. Returns whether it is a new best and
     * which games got unlocked by score because of it.
     * `canUnlock` = false when offline (user 2026-12-15): the best score is still saved, but a game whose score
     * rule is now met is only HELD (`held`) — it opens with unlockHeld() as soon as the device is back online.
     */
    recordScore(gameId: string, score: number, canUnlock = true): { newBest: boolean; unlocked: GameEntry[]; held: GameEntry[] } {
        const best = storage.get<Record<string, number>>(KEY_BEST, {});
        const newBest = score > (best[gameId] ?? 0);
        if (newBest) {
            best[gameId] = score;
            storage.set(KEY_BEST, best);
        }
        if (!canUnlock) return { newBest, unlocked: [], held: this.scoreUnlocksDue() };
        return { newBest, unlocked: this.applyScoreUnlocks(), held: [] };
    }

    /** Back online (or app opened online): open every game whose score rule was met while offline. */
    unlockHeld(): GameEntry[] {
        return this.applyScoreUnlocks();
    }

    /** Games whose score rule is met but that are not unlocked yet (reached offline, waiting for the network). */
    heldUnlocks(): GameEntry[] {
        return this.scoreUnlocksDue();
    }

    /** Server said the player reached the top % (or confirmed an unlock). */
    markUnlockedByServer(gameId: string): void {
        const g = getGame(gameId);
        if (g && !g.comingSoon) this.addUnlocked([g]);
    }

    /** Unlocked games whose map celebration (O3) has not been played yet, in map order. */
    pendingCelebrations(): GameEntry[] {
        const done = storage.get<string[]>(KEY_CELEBRATED, []);
        return GAME_CATALOG.filter((g) => g.unlock.kind !== 'always' && this.isUnlockedReal(g) && !done.includes(g.id));
    }

    markCelebrated(gameId: string): void {
        const done = storage.get<string[]>(KEY_CELEBRATED, []);
        if (!done.includes(gameId)) { done.push(gameId); storage.set(KEY_CELEBRATED, done); }
    }

    markAllCelebrated(): void {
        this.pendingCelebrations().forEach((g) => this.markCelebrated(g.id));
    }

    /** Wipe scores, unlocks and celebrations (+ each game's own saved data). Player name and settings stay. */
    resetAll(): void {
        storage.removePrefix('progress.');
        storage.removePrefix('game.');
    }

    /**
     * DEV: start as if games 1..n were already unlocked (each previous game gets exactly the score its
     * next game needs). Celebrations are marked as seen, so only NEW unlocks animate.
     */
    devUnlockUpTo(n: number): void {
        this.resetAll();
        for (let i = 0; i < Math.min(n, PLAYABLE_COUNT) - 1; i++) {
            const next = GAME_CATALOG[i + 1];
            const need = next.unlock.kind === 'always' ? 0 : next.unlock.minScore;
            this.recordScore(GAME_CATALOG[i].id, need);
        }
        this.markAllCelebrated();
        notifications.clear();      // dev shortcut: these unlocks are not news
    }

    /** Index (0-based) of the furthest unlocked game on the map. */
    highestOpenIndex(): number {
        let idx = 0;
        GAME_CATALOG.forEach((g, i) => { if (this.isUnlocked(g)) idx = Math.max(idx, i); });
        return idx;
    }

    stateOf(game: GameEntry): MapNodeState {
        if (this.isUnlocked(game)) return 'open';
        const i = GAME_CATALOG.indexOf(game);
        return i - this.highestOpenIndex() <= VISIBLE_LOCKED_COUNT ? 'locked' : 'cloud';
    }

    /** Walk the map in order and unlock every game whose score rule is now met. */
    private applyScoreUnlocks(): GameEntry[] {
        const newly = this.scoreUnlocksDue();
        this.addUnlocked(newly);
        return newly;
    }

    /** Games whose score rule is met now (in map order, chained: a due game can make the next one due). Changes nothing. */
    private scoreUnlocksDue(): GameEntry[] {
        const newly: GameEntry[] = [];
        for (const g of GAME_CATALOG) {
            if (this.isUnlockedReal(g) || g.unlock.kind === 'always' || g.comingSoon) continue;
            const from = getGame(g.unlock.fromGameId);
            if (!from || !(this.isUnlockedReal(from) || newly.includes(from))) continue;
            if (this.getBest(from.id) >= g.unlock.minScore) newly.push(g);
        }
        return newly;
    }

    private addUnlocked(games: GameEntry[]): void {
        if (games.length === 0) return;
        const list = storage.get<string[]>(KEY_UNLOCKED, []);
        games.forEach((g) => {
            if (list.includes(g.id)) return;
            list.push(g.id);
            notifications.add('unlocked', g.id);      // bell notification for every new unlock (user 2026-12-05)
        });
        storage.set(KEY_UNLOCKED, list);
    }
}

export const progress = new ProgressService();
