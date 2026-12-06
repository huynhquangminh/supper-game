import { GAME_CATALOG, GameEntry } from '../catalog/GameCatalog';
import { progress } from '../services/ProgressService';

/**
 * SAMPLE DATA for S3 (leaderboards; M2 notifications are real since 2026-12-05) until the Supabase backend exists (group E).
 * Everything here is made up, except the player's own best scores. Delete this file when the
 * real services arrive – screens only depend on the shapes below.
 */

// ------------------------------------------------------------------ leaderboards

export interface RankRow { rank: number; name: string; tag: string; score: number; me?: boolean }

export interface Board {
    game: GameEntry;
    total: number;            // players who unlocked the game (denominator of top 10%)
    top10Rank: number;        // last rank inside the top 10%
    rows: RankRow[];          // ranks 1..5 then a few around the top-10% line
    gapAfter: number;         // index in rows after which "• • •" is drawn
    myRank: number | null;    // null = not played this cycle
    myScore: number;
    scoreAtTop10: number;
}

const NAMES = ['Lan', 'Tuấn', 'Hoa', 'Khoa', 'Bảo', 'Vy', 'Nam', 'Phúc', 'An', 'Linh', 'Huy', 'Mai'];
const TOTALS = [1204, 860, 1010, 640, 420, 300, 180, 90];

/** Score of rank r in a board whose #1 has `top` points (smooth made-up curve). */
function scoreAt(r: number, total: number, top: number): number {
    return Math.max(1, Math.round(top * Math.pow(1 - (r - 1) / total, 2)));
}

function fakeName(i: number, salt: number): [string, string] {
    return [NAMES[(i + salt) % NAMES.length], String((i * 7919 + salt * 104729) % 10000).padStart(4, '0')];
}

export function sampleBoard(game: GameEntry, myName: string, myTag: string): Board {
    const idx = GAME_CATALOG.indexOf(game);
    const total = TOTALS[idx % TOTALS.length];
    const top = 612 - idx * 23;
    const top10Rank = Math.ceil(total * 0.1);
    const myScore = progress.getBest(game.id);
    const myRank = myScore > 0 ? Math.min(total, Math.max(1, Math.round(1 + total * (1 - Math.sqrt(Math.min(1, myScore / top)))))) : null;
    const pick = [1, 2, 3, 4, 5, top10Rank - 1, top10Rank, top10Rank + 1, top10Rank + 2];
    const rows: RankRow[] = pick.map((r) => {
        if (myRank === r) return { rank: r, name: myName, tag: myTag, score: myScore, me: true };
        const [n, t] = fakeName(r, idx);
        return { rank: r, name: n, tag: t, score: scoreAt(r, total, top) };
    });
    return { game, total, top10Rank, rows, gapAfter: 4, myRank, myScore, scoreAtTop10: scoreAt(top10Rank, total, top) };
}

/** Time left in the current 3-day cycle (cycles restart at 00:00 Vietnam time). */
export function cycleRemainingMs(now = Date.now()): number {
    const period = 3 * 24 * 3600 * 1000;
    const ref = Date.UTC(2026, 9, 31, 17, 0, 0);   // 2026-11-01 00:00 UTC+7
    return period - (((now - ref) % period) + period) % period;
}
