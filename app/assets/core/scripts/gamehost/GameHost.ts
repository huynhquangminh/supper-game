import type { Node, AssetManager } from 'cc';
import type { KeyValueStore } from '../services/StorageService';
import type { LangTables, I18nParams, Lang } from '../services/I18nService';

/**
 * GameHost – the ONLY contract shared between Core and a game (see GAMEHOST.md).
 *
 * Direction of calls:
 *   Core  -> game : GameModule   (start / pause / resume / restart / destroy + notifications)
 *   game  -> Core : GameContext  (round started / ended, restart, exit, storage, strings...)
 *
 * A game lives in its own Asset Bundle and registers itself once its scripts load:
 *   registerGame('game-01', (ctx) => new MyGame(ctx));
 * Games may import THIS file only – never other Core files or another game's files.
 */
export const GAMEHOST_VERSION = 1;

/** What Core tells the game when it is launched. */
export interface GameLaunchInfo {
    /** Catalog id of the map node being played (e.g. "game-01"). Scores are recorded under it. */
    readonly gameId: string;
    readonly lang: Lang;
    /** Trial round (watched a rewarded ad): not ranked, no unlocks. */
    readonly trial: boolean;
    /** Player's best score in this game (0 if never played). */
    readonly bestScore: number;
    /**
     * Developer mode (Settings switch, test builds only; user 2026-11-24): the player must NOT be able to lose,
     * so every level can be tested on a device. The game ignores its lose conditions (hits, wrong colours,
     * time up, lives...) and keeps the round going; the tester leaves through the pause menu.
     * Always false in release builds.
     */
    readonly devMode: boolean;
}

export interface AudioState {
    readonly music: boolean;
    readonly sfx: boolean;
}

/** Sent by the game when a round ends. Extra fields help the server spot impossible scores. */
export interface RoundResult {
    score: number;
    /** Real play time of the round in milliseconds (pauses excluded). */
    durationMs: number;
    /** Number of player actions (taps, swipes...) – optional, anti-cheat. */
    actions?: number;
    /** Any other numbers the game wants stored with the round. */
    extra?: Record<string, number>;
}

/** Result of GameContext.requestRewardedAd: watched to the end / closed early / no ad available. */
export type RewardedAdResult = 'rewarded' | 'skipped' | 'failed';

/** Returned immediately by Core so the game can draw its result screen (common layout). */
export interface RoundOutcome {
    score: number;
    best: number;
    newBest: boolean;
    trial: boolean;
    /** Display names of games unlocked by this round ("Đã mở khóa ..."). */
    unlockedNames: string[];
    /** Ready-to-show line about the next unlock, e.g. "Còn 12 điểm để mở Game 2" (null = nothing to say). */
    progressText: string | null;
    /** Temporary rank when online (null offline / not available yet). */
    rank: number | null;
}

/** Everything a game may use from Core. */
export interface GameContext {
    readonly info: GameLaunchInfo;
    /** Full-screen node (centre origin, y up) to build the game in. Destroyed by Core on exit. */
    readonly root: Node;
    /** Visible size of `root` in design units. */
    readonly width: number;
    readonly height: number;
    /** Size of the top-left corner the game must leave empty (Core's pause button, notch included). */
    readonly reservedTopLeft: { readonly width: number; readonly height: number };
    /** Space taken by the notch/status bar and home indicator (design units, 0 in the browser). Keep buttons inside. */
    readonly safeInsets: { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number };
    /** The game's own Asset Bundle (to load its prefabs, images, sounds). Null in fallback mode. */
    readonly bundle: AssetManager.Bundle | null;
    /** Key-value storage private to this game (progress, tutorial seen...). */
    readonly storage: KeyValueStore;
    /** Current sound settings; changes arrive through GameModule.onAudioChanged. */
    readonly audio: AudioState;

    /** Register the game's own VI/EN strings (namespace = bundle name). */
    registerStrings(tables: LangTables): void;
    /** Translate one of the game's own strings. */
    t(key: string, params?: I18nParams): string;

    /** A scored round has begun (pause menu will ask before abandoning it). */
    roundStarted(): void;
    /** The round is over: Core saves the score, checks unlocks and returns what to show. */
    roundEnded(result: RoundResult): RoundOutcome;
    /** Result screen "Play again" (no ad here: the only interstitial is when entering a game from the street, user 2026-12-05). */
    requestRestart(): void;
    /** Result screen "Back to map". */
    requestExit(): void;
    /** Trial result screen "Watch an ad to try once more". */
    requestTrialAgain(): void;
    /**
     * Ask Core to show a rewarded ad for an in-game reward (e.g. unlock a bird; user approved 2026-12-05).
     * Core shows the ad (and the "watch to the end" / "no ad" toasts) and calls `onResult` once.
     * Only give the reward on 'rewarded'. Do not call it during a running round. Ignored while another ad shows.
     */
    requestRewardedAd(onResult: (result: RewardedAdResult) => void): void;
}

/** Implemented by every game. Core calls these; the game must not call them itself. */
export interface GameModule {
    /** Show the game's start screen (title, best score, Play button). */
    start(): void;
    /** Freeze everything (timers, physics, animations, sounds). */
    pause(): void;
    /** Continue after pause (Core has already shown the 3-2-1 countdown). */
    resume(): void;
    /** Throw away the current round and immediately begin a new one (running, not paused). */
    restart(): void;
    /** Optional: sound settings changed. */
    onAudioChanged?(audio: AudioState): void;
    /** Optional: language changed (redraw texts). */
    onLanguageChanged?(lang: Lang): void;
    /** Release timers/listeners. `root` is destroyed by Core right after. */
    destroy(): void;
}

export type GameFactory = (ctx: GameContext) => GameModule;

const registry = new Map<string, GameFactory>();

/** Called by a game bundle at load time. `bundleName` = the bundle's folder name. */
export function registerGame(bundleName: string, factory: GameFactory): void {
    registry.set(bundleName, factory);
}

/** Core only. */
export function getGameFactory(bundleName: string): GameFactory | undefined {
    return registry.get(bundleName);
}
