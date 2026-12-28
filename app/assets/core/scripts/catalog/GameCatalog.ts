import type { Lang } from '../services/I18nService';

/**
 * Game catalog: everything Core must know about a game WITHOUT loading its bundle
 * (map node, colors, unlock rule...). Adding a game = adding one entry here + its bundle.
 *
 * Unlock rules — 3 business phases (user, 2026-11-22), switch with UNLOCK_PHASE below:
 * - 'dev'    (phase 1, development): every game unlocks at DEV_UNLOCK_SCORE (10) points in the previous game.
 * - 'launch' (phase 2, App Store release): per-game score written in each entry's `unlock` (score only, no top %).
 * - 'top'    (phase 3, stable player base ~200 players): per-game score OR top X% of the 3-day leaderboard.
 *   The exact top rule is decided later by the user.
 * Game 1 is always open in every phase. Entries keep their planned rule; `GAME_CATALOG` exposes the effective one.
 */
export type UnlockPhase = 'dev' | 'launch' | 'top';
/** 'launch' since 2026-12-05 (user: test the real per-game scores; the top-% rule is on hold). */
export const UNLOCK_PHASE: UnlockPhase = 'launch';
export const DEV_UNLOCK_SCORE = 10;
/**
 * Leaderboards (S3 per-game boards) exist only after phase 1 (user, 2026-11-24). In phase 'dev' the S3 page
 * only lists each game with the player's own best score, and the games cannot be opened.
 */
/** Off until the backend exists (user 2026-12-05: phase 'launch' for the unlock scores, but no leaderboard yet). */
export const LEADERBOARD_ENABLED: boolean = false;

export type Orientation = 'portrait' | 'landscape';

export type UnlockRule =
    | { kind: 'always' }
    | { kind: 'score'; fromGameId: string; minScore: number }
    | { kind: 'scoreOrTopPercent'; fromGameId: string; minScore: number; topPercent: number };

export interface GameEntry {
    /** Stable id, also the bundle folder name and i18n namespace (e.g. "game-01"). */
    id: string;
    /** Position on the map, 1 = first game. */
    order: number;
    /** Asset Bundle name (folder assets/games/<bundle>). */
    bundle: string;
    /** Display name per language (official names announced later). */
    name: Record<Lang, string>;
    /** Main color of the game's region on the map / loading screen (hex). */
    color: string;
    orientation: Orientation;
    unlock: UnlockRule;
    /** Icon in Core's resources bundle (e.g. 'catalog/game-01/icon' = assets/resources/catalog/game-01/icon.png). Shown on the map node; no icon = order number. */
    icon?: string;
    /** TRUE while the entry is only sample data for building Core (no real bundle yet). */
    placeholder?: boolean;
    /** "Coming soon" stall added automatically after the last real game: never unlocks, cannot be played. */
    comingSoon?: boolean;
    /** Cover (3:2 PNG, e.g. 'catalog/game-01/cover'), shown on the loading screen S5 and locked-game modal M4. No cover = striped placeholder. */
    cover?: string;
}

// Sample data so the map can show every state (open / locked / under clouds).
// Until a real game exists, every entry plays the demo bundle (game-00-demo); scores are still saved per id.
// Replace each entry when the real game is built.
/**
 * Street order and unlock scores chosen by the user 2026-12-26 (to be checked by play-testing).
 * `order` = position on the street; the id / bundle / folder keep the number the game was built with, so
 * position and id differ (e.g. position 2 = game-13). `minScore` is the score needed in the PREVIOUS game.
 */
const ENTRIES: GameEntry[] = [
    { id: 'game-01', order: 1, bundle: 'game-01',      name: { vi: 'Chim Đập Tường', en: 'Wall Bird' } /* user 2026-12-15, was Bird Jump */, color: '#F0A955', orientation: 'portrait',  unlock: { kind: 'always' }, icon: 'catalog/game-01/icon', cover: 'catalog/game-01/cover' },
    { id: 'game-13', order: 2, bundle: 'game-13',     name: { vi: 'Đu Dây', en: 'Roof Swing' } /* VI user 2026-11-28, EN user 2026-12-15 */, color: '#D9922E', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-01', minScore: 25 }, icon: 'catalog/game-13/icon', cover: 'catalog/game-13/cover' },
    { id: 'game-15', order: 3, bundle: 'game-15',     name: { vi: 'Rượt Đuổi', en: 'Hot Pursuit' } /* VI user 2026-12-01, EN user 2026-12-15 */, color: '#FF9F1C', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-13', minScore: 12 }, icon: 'catalog/game-15/icon', cover: 'catalog/game-15/cover' },
    { id: 'game-02', order: 4, bundle: 'game-02',      name: { vi: 'Soi Màu', en: 'Color Spot' } /* user 2026-12-15, was ColorFind */, color: '#C8372D', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-15', minScore: 130 } /* user 2026-12-27, was 70 */, icon: 'catalog/game-02/icon', cover: 'catalog/game-02/cover' },
    { id: 'game-19', order: 5, bundle: 'game-19',     name: { vi: 'Xạ Thủ', en: 'Sharpshooter' } /* user 2026-12-26 */, color: '#8A3FA0' /* [Đề xuất] */, orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-02', minScore: 45 } /* user 2026-12-27, was 30 */, icon: 'catalog/game-19/icon', cover: 'catalog/game-19/cover' },
    { id: 'game-07', order: 6, bundle: 'game-07',      name: { vi: 'Ghép Tranh', en: 'Tile Slide' } /* user 2026-12-15, was Trượt Tranh */, color: '#F7743B', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-19', minScore: 55 } /* user 2026-12-27, was 50 */, icon: 'catalog/game-07/icon', cover: 'catalog/game-07/cover' },
    { id: 'game-10', order: 7, bundle: 'game-10',     name: { vi: 'Phi Thuyền', en: 'Star Blaster' } /* user 2026-12-15, was Bắn Thiên Hà / Galaxy Shooter */, color: '#7B5CFF', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-07', minScore: 60 }, icon: 'catalog/game-10/icon', cover: 'catalog/game-10/cover' },
    { id: 'game-05', order: 8, bundle: 'game-05',      name: { vi: 'Xe Đôi', en: 'Dual Drive' } /* VI user 2026-12-04 (was "2Car"), EN user 2026-12-15 */, color: '#2BC4E8', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-10', minScore: 220 } /* user 2026-12-27, was 150 */, icon: 'catalog/game-05/icon', cover: 'catalog/game-05/cover' },
    { id: 'game-04', order: 9, bundle: 'game-04',      name: { vi: 'Tí Rơi Tháp', en: 'Tower Drop' }, color: '#2BA39A', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-05', minScore: 65 } /* user 2026-12-27, was 60 */, icon: 'catalog/game-04/icon', cover: 'catalog/game-04/cover' },
    { id: 'game-03', order: 10, bundle: 'game-03',      name: { vi: 'Bóng Đổi Màu', en: 'Color Bounce' } /* user 2026-12-15, was Ball Jump */, color: '#3D7BFF', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-04', minScore: 70 }, icon: 'catalog/game-03/icon', cover: 'catalog/game-03/cover' },
    { id: 'game-20', order: 11, bundle: 'game-20',     name: { vi: 'Dò Mìn', en: 'Bomb Sweep' } /* user 2026-12-26 */, color: '#4FC47A' /* [Đề xuất] */, orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-03', minScore: 40 }, icon: 'catalog/game-20/icon', cover: 'catalog/game-20/cover' },
    { id: 'game-08', order: 12, bundle: 'game-08',      name: { vi: 'Lăn Bi', en: 'Tilt Maze' } /* kept 2026-12-15 */, color: '#FF7A59', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-20', minScore: 45 }, icon: 'catalog/game-08/icon', cover: 'catalog/game-08/cover' },
    { id: 'game-17', order: 13, bundle: 'game-17',     name: { vi: 'Đấu Trường', en: 'Arena Brawl' } /* tentative names (Claude 2026-12-19) */, color: '#9A6A3A', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-08', minScore: 60 }, icon: 'catalog/game-17/icon', cover: 'catalog/game-17/cover' },
    { id: 'game-21', order: 14, bundle: 'game-21',     name: { vi: 'Nối số', en: 'Number Path' } /* VI user 2026-12-27, EN [Đề xuất] */, color: '#F2C230' /* [Đề xuất] */, orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-17', minScore: 45 }, icon: 'catalog/game-21/icon', cover: 'catalog/game-21/cover' },
    { id: 'game-11', order: 15, bundle: 'game-11',     name: { vi: 'Lái Xee', en: 'Back Roads' } /* VI user 2026-11-26, EN user 2026-12-15 */, color: '#C4553A', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-21', minScore: 60 } /* user 2026-12-27: reached on the 3×4 floors */, icon: 'catalog/game-11/icon', cover: 'catalog/game-11/cover' },
    { id: 'game-16', order: 16, bundle: 'game-16',     name: { vi: 'Tăng Mê Cung', en: 'Maze Tanks' } /* tentative names (Claude 2026-12-17) */, color: '#6E8B3D', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-11', minScore: 100 }, icon: 'catalog/game-16/icon', cover: 'catalog/game-16/cover' },
    { id: 'game-09', order: 17, bundle: 'game-09',      name: { vi: 'Né Gai', en: 'Spike Dodge' } /* user 2026-12-15: final */, color: '#E3262B', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-16', minScore: 50 }, icon: 'catalog/game-09/icon', cover: 'catalog/game-09/cover' },
    { id: 'game-18', order: 18, bundle: 'game-18',     name: { vi: 'Đẩy Thùng', en: 'Crate Push' } /* VI user 2026-12-24, EN [Đề xuất] */, color: '#4A5A8C' /* [Đề xuất] */, orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-09', minScore: 40 }, icon: 'catalog/game-18/icon', cover: 'catalog/game-18/cover' },
    { id: 'game-06', order: 19, bundle: 'game-06',      name: { vi: 'Bóng Màu', en: 'Ball Color' } /* user 2026-12-15 */, color: '#FF4D8D', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-18', minScore: 50 }, icon: 'catalog/game-06/icon', cover: 'catalog/game-06/cover' /* art polished 2026-12-04 (user: keep the provisional layout) */ },
    { id: 'game-14', order: 20, bundle: 'game-14',     name: { vi: 'Môtô', en: 'Moto Hill' } /* VI user 2026-11-29, EN user 2026-12-15 */, color: '#3FA34D', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-06', minScore: 40 }, icon: 'catalog/game-14/icon', cover: 'catalog/game-14/cover' },
];

/**
 * Games taken off the street but kept in the project (code, bundle, art, the player's saved scores). Not used by Core.
 * To bring one back: move its entry into ENTRIES and fix `order`, `fromGameId` and `minScore` of its neighbours.
 * - game-12 Làm Toán: replaced by game-21 Nối số at position 14 (user 2026-12-27). It asked for 90 points to open the next game.
 */
export const RETIRED_GAMES: GameEntry[] = [
    { id: 'game-12', order: 14, bundle: 'game-12',     name: { vi: 'Làm Toán', en: 'Quick Math' } /* name chosen by the user 2026-11-28 */, color: '#2F5BD3', orientation: 'portrait',  unlock: { kind: 'score', fromGameId: 'game-17', minScore: 45 }, icon: 'catalog/game-12/icon', cover: 'catalog/game-12/cover' },
];

/** Applies UNLOCK_PHASE to a planned rule. */
function effectiveUnlock(rule: UnlockRule, phase: UnlockPhase): UnlockRule {
    if (rule.kind === 'always') return rule;
    if (phase === 'dev') return { kind: 'score', fromGameId: rule.fromGameId, minScore: DEV_UNLOCK_SCORE };
    if (phase === 'launch') return { kind: 'score', fromGameId: rule.fromGameId, minScore: rule.minScore };
    return rule;
}

/**
 * "Coming soon" stalls after the last real game (user, 2026-11-24): the map / street always shows
 * 1–2 locked games ahead and clouds that recede, even when the player has reached the last real game.
 * They never unlock. A new real game simply takes the place of the first one.
 * Hidden for now (user, 2026-12-26: the app stops at game 20): 0 = the clouds and the "more games above"
 * chip sit right after the last real game. Set back to 4 to show these stalls again.
 */
export const COMING_SOON_COUNT = 0;
const SOON_COLORS = ['#B197FC', '#FFA94D', '#38D9A9', '#748FFC'];

function comingSoonEntries(real: readonly GameEntry[]): GameEntry[] {
    const out: GameEntry[] = [];
    let prev = real[real.length - 1];
    for (let k = 0; k < COMING_SOON_COUNT; k++) {
        const order = real.length + k + 1;
        const e: GameEntry = {
            id: `soon-${String(order).padStart(2, '0')}`, order, bundle: '',
            name: { vi: `Game ${order}`, en: `Game ${order}` },
            color: SOON_COLORS[k % SOON_COLORS.length], orientation: 'portrait',
            unlock: { kind: 'score', fromGameId: prev.id, minScore: DEV_UNLOCK_SCORE },
            comingSoon: true,
        };
        out.push(e);
        prev = e;
    }
    return out;
}

const REAL_GAMES: GameEntry[] = [...ENTRIES]
    .sort((a, b) => a.order - b.order)
    .map((g) => ({ ...g, unlock: effectiveUnlock(g.unlock, UNLOCK_PHASE) }));

/** All games, sorted by map order, with the unlock rule of the current phase, then the "coming soon" stalls. */
export const GAME_CATALOG: readonly GameEntry[] = [...REAL_GAMES, ...comingSoonEntries(REAL_GAMES)];

/** Number of real (playable) games. */
export const PLAYABLE_COUNT = REAL_GAMES.length;

export function getGame(id: string): GameEntry | undefined {
    return GAME_CATALOG.find((g) => g.id === id);
}

/** Checks the catalog for mistakes; returns a list of problems (empty = OK). */
export function validateCatalog(list: readonly GameEntry[] = GAME_CATALOG): string[] {
    const problems: string[] = [];
    const ids = new Set<string>();
    list.forEach((g, i) => {
        if (ids.has(g.id)) problems.push(`Duplicate id "${g.id}"`);
        ids.add(g.id);
        if (g.order !== i + 1) problems.push(`"${g.id}": order should be ${i + 1}, got ${g.order}`);
        if (!/^#[0-9A-Fa-f]{6}$/.test(g.color)) problems.push(`"${g.id}": color must be #RRGGBB`);
        if (i === 0 && g.unlock.kind !== 'always') problems.push(`First game must be "always" open`);
        if (g.unlock.kind !== 'always') {
            const from = g.unlock.fromGameId;
            const prev = list[i - 1];
            if (!prev || prev.id !== from) problems.push(`"${g.id}": unlock must depend on the previous game ("${prev?.id}"), got "${from}"`);
        }
    });
    return problems;
}
