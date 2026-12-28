/**
 * game-21 Nối số – the rules, without `cc` (can be run with Node).
 *
 * A floor is a grid with a few given numbers and, from 4×4 on, obstacles. The machine first draws a line through every free cell and
 * takes the numbers from it, so every floor has a solution; any line that fits the numbers is accepted.
 */
export interface Floor {
    size: number; w: number; h: number;
    blocks: number[];
    /** cell -> number the line must have there */
    val: Record<number, number>;
    /** cell -> what is written on it ("7" or "9−2") */
    txt: Record<number, string>;
    /** the machine's own line */
    answer: number[];
}
export interface SizeRule { w: number; h: number; given: number[]; time: number; blocks: [number, number]; repeat: [number, number] }
/** Sizes in playing order (columns × rows). `time` = seconds for ONE floor of this size: every floor has its own clock, nothing is carried over (user 2026-12-27). `given` = numbers shown on the 1st, 2nd... floor of
 * this size (the last value goes on), `repeat` = floors of this size (user 2026-12-27: 3×4 three floors with 2, 2, 3 numbers; 4×4 four with 3, 3, 3, 4; 4×5 four). */
export const SIZES: SizeRule[] = [
    { w: 2, h: 2, given: [1], time: 8, blocks: [0, 0], repeat: [1, 1] },
    { w: 3, h: 2, given: [1], time: 10, blocks: [0, 0], repeat: [1, 1] },
    { w: 3, h: 3, given: [2], time: 16, blocks: [0, 0], repeat: [2, 3] },
    { w: 3, h: 4, given: [2, 2, 3], time: 23, blocks: [0, 0], repeat: [3, 3] },
    { w: 4, h: 4, given: [3, 3, 3, 4], time: 33, blocks: [1, 1], repeat: [4, 4] },
    { w: 4, h: 5, given: [4], time: 48, blocks: [1, 2], repeat: [4, 4] },
    { w: 5, h: 5, given: [5], time: 58, blocks: [1, 2], repeat: [Infinity, Infinity] },
];
/** Each further floor of a size has 2 s less (user 2026-12-27); the last size goes on for ever, so it stops at LEAST. */
const LESS = 2, LEAST = 36;
/** Times the line may be taken back in a WHOLE round (user 2026-12-27). */
export const UNDOS = 1;
/** Seconds for floor number `nth` (0 = first) of a size. */
export function floorTime(size: number, nth: number): number {
    const t = SIZES[size].time - LESS * nth;
    return size === SIZES.length - 1 ? Math.max(LEAST, t) : t;
}
/** Sums instead of numbers from this size on (user 2026-12-27: from 4×5). */
export const SUM_FROM = 5;

type Rnd = () => number;
const int = (rnd: Rnd, n: number) => Math.floor(rnd() * n);
export function near(a: number, b: number, w: number): boolean {
    return Math.abs(a % w - b % w) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;
}
function shuffle<T>(list: T[], rnd: Rnd): T[] {
    for (let i = list.length - 1; i > 0; i--) { const j = int(rnd, i + 1), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
}

/** A line through every free cell, or null when none was found quickly (some obstacle positions allow none). */
export function makePath(w: number, h: number, blocks: number[], rnd: Rnd = Math.random): number[] | null {
    const n = w * h, open: number[] = [];
    for (let i = 0; i < n; i++) if (blocks.indexOf(i) < 0) open.push(i);
    for (let tries = 0; tries < 40; tries++) {
        const path = [open[int(rnd, open.length)]], used = new Set<number>(blocks);
        used.add(path[0]);
        let steps = 0;
        const free = (c: number) => [c - 1, c + 1, c - w, c + w].filter((d) => d >= 0 && d < n && near(c, d, w) && !used.has(d));
        const go = (): boolean => {
            if (path.length === open.length) return true;
            if (++steps > 1500) return false;
            const next = free(path[path.length - 1]).map((d) => ({ d, k: free(d).length + rnd() * 1.5 })).sort((a, b) => a.k - b.k);
            for (const { d } of next) {
                path.push(d); used.add(d);
                if (go()) return true;
                path.pop(); used.delete(d);
            }
            return false;
        };
        if (go()) return path;
    }
    return null;
}

/** A small sum whose result is n: "4+3", "2×6", "9−2". */
export function sum(n: number, rnd: Rnd = Math.random): string {
    const kind = int(rnd, 3);
    if (kind === 0 && n > 2) { const a = 1 + int(rnd, n - 1); return `${a}+${n - a}`; }
    if (kind === 1) for (const d of [3, 2, 4]) if (n % d === 0 && n > d) return `${d}×${n / d}`;
    const b = 1 + int(rnd, 6);
    return `${n + b}−${b}`;
}

export function makeFloor(size: number, nth = 0, rnd: Rnd = Math.random): Floor {
    const s = SIZES[size], given = s.given[Math.min(nth, s.given.length - 1)], cells: number[] = [];
    for (let i = 0; i < s.w * s.h; i++) cells.push(i);
    for (;;) {
        const blocks = shuffle(cells.slice(), rnd).slice(0, s.blocks[0] + int(rnd, s.blocks[1] - s.blocks[0] + 1));
        const answer = makePath(s.w, s.h, blocks, rnd);
        if (!answer) continue;
        const val: Record<number, number> = {}, txt: Record<number, string> = {};
        // never number 1 nor the last one: where the line starts and ends is for the player to find (user 2026-12-27)
        shuffle(answer.map((_, i) => i).slice(1, -1), rnd).slice(0, given).forEach((i, k) => {
            val[answer[i]] = i + 1;
            txt[answer[i]] = size >= SUM_FROM && k % 2 === 0 ? sum(i + 1, rnd) : String(i + 1);
        });
        return { size, w: s.w, h: s.h, blocks, val, txt, answer };
    }
}
export function repeats(size: number, rnd: Rnd = Math.random): number {
    const [a, b] = SIZES[size].repeat;
    return a === b ? a : a + int(rnd, b - a + 1);
}

/** Why the line may not enter cell `c` as number `n`: null = fine, otherwise the cell to point at. */
export function blockedBy(f: Floor, c: number, n: number): { kind: 'wall' | 'other' | 'taken'; cell: number } | null {
    if (f.blocks.indexOf(c) >= 0) return { kind: 'wall', cell: c };
    if (f.val[c] !== undefined) return f.val[c] === n ? null : { kind: 'other', cell: c };
    for (const k in f.val) if (f.val[k] === n) return { kind: 'taken', cell: +k };
    return null;
}

/** The line cannot go on: every neighbour of its end is taken, blocked or has another number. */
export function isStuck(f: Floor, path: number[]): boolean {
    if (!path.length) return false;
    const c = path[path.length - 1], n = f.w * f.h;
    return ![c - 1, c + 1, c - f.w, c + f.w].some((d) => d >= 0 && d < n && near(c, d, f.w) && path.indexOf(d) < 0 && !blockedBy(f, d, path.length + 1));
}

/** Score of a floor (user 2026-12-27: by time and by how many numbers it has): 1 per number, up to double when drawn at once. */
export function points(n: number, sec: number): number {
    return n + Math.round(n * Math.max(0, 1 - sec / (3 + 1.2 * n)));
}
/** 2 = very fast, 1 = fast, 0 = done. */
export function praise(n: number, sec: number): 0 | 1 | 2 {
    return sec <= 1 + 0.35 * n ? 2 : sec <= 1.5 + 0.6 * n ? 1 : 0;
}
