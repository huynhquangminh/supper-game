/**
 * game-12 – Làm Toán: question generator and exact evaluator (pure logic, no 'cc' import).
 * Rules (user 2026-11-28, see GAME-DESIGN.md):
 *  - order of operations: × ÷ before + − ; every result is a positive whole number, divisions are exact;
 *  - numbers mix 1 and 2 digits at random (user 2026-11-28: "cho cả 2 chữ số"), every number on a tile ≤ 99;
 *  - partial sums (left to right after × ÷) never go below 0, final result 1..99.
 * Native note (CLAUDE.md): no Intl / normalize / unicode regex here.
 */

export type Op = '+' | '−' | '×' | '÷';
export const OPS_ALL: Op[] = ['+', '−', '×', '÷'];

export interface Expr { nums: number[]; ops: Op[]; value: number }

function ri(a: number, b: number): number { return a + Math.floor(Math.random() * (b - a + 1)); }
function pick<T>(a: readonly T[]): T { return a[Math.floor(Math.random() * a.length)]; }
export function shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
}
function gcd(a: number, b: number): number { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }

/** Exact value of nums[0] ops[0] nums[1] ... with × ÷ first. Returns [numerator, denominator] (den > 0) or null (÷ 0). */
export function evalExact(nums: number[], ops: Op[]): [number, number] | null {
    if (nums.length !== ops.length + 1) return null;
    let sn = 0, sd = 1;            // running sum
    let tn = nums[0], td = 1;      // current × ÷ term
    let sign = 1;
    const flush = () => { sn = sn * td + sign * tn * sd; sd = sd * td; const g = gcd(sn, sd); sn /= g; sd /= g; };
    for (let i = 0; i < ops.length; i++) {
        const op = ops[i], x = nums[i + 1];
        if (op === '×') { tn *= x; }
        else if (op === '÷') { if (x === 0) return null; td *= x; }
        else { flush(); sign = op === '+' ? 1 : -1; tn = x; td = 1; }
        const g = gcd(tn, td); tn /= g; td /= g;
    }
    flush();
    if (sd < 0) { sn = -sn; sd = -sd; }
    return [sn, sd];
}
export function equalsInt(v: [number, number] | null, n: number): boolean { return !!v && v[0] === n * v[1]; }

export function exprText(e: { nums: number[]; ops: Op[] }, withValue?: number): string {
    let s = String(e.nums[0]);
    for (let i = 0; i < e.ops.length; i++) s += ` ${e.ops[i]} ${e.nums[i + 1]}`;
    if (withValue !== undefined) s += ` = ${withValue}`;
    return s;
}

/** A number for a + / − position: 1 digit 35 %, 2 digits 65 % (user: mix 1 and 2 digits). */
function addNum(): number { return Math.random() < 0.35 ? ri(1, 9) : ri(10, 60); }

/**
 * Random expression with `nOps` operators taken from `opset`, value 1..maxResult.
 * Hard tiers (opset with × or ÷ and nOps ≥ 2) always use at least one × or ÷.
 */
export function genExpr(nOps: number, opset: readonly Op[], maxResult = 99): Expr {
    const mulDiv = opset.filter((o) => o === '×' || o === '÷');
    for (let tries = 0; tries < 4000; tries++) {
        const ops: Op[] = [];
        for (let i = 0; i < nOps; i++) ops.push(pick(opset));
        if (mulDiv.length && nOps >= 2 && !ops.some((o) => o === '×' || o === '÷')) ops[ri(0, nOps - 1)] = pick(mulDiv);
        // no "a ÷ b ÷ c" chains (awkward to read)
        if (ops.some((o, i) => i > 0 && o === '÷' && ops[i - 1] === '÷')) continue;
        const nums: number[] = [];
        let term = 0, ok = true;
        for (let i = 0; i <= nOps && ok; i++) {
            const prev = i > 0 ? ops[i - 1] : null, next = i < nOps ? ops[i] : null;
            let v: number;
            if (prev === '÷') {
                const ds: number[] = [];
                // never divide by the factor just multiplied in ("12 × 11 ÷ 11" cancels out)
                for (let d = 2; d <= 12; d++) if (term % d === 0 && term / d >= 1 && d !== nums[i - 1]) ds.push(d);
                if (!ds.length) { ok = false; break; }
                v = pick(ds);
                term /= v;
            } else if (prev === '×') {
                v = term > 12 ? ri(2, 9) : (Math.random() < 0.3 ? ri(10, 15) : ri(2, 12));
                term *= v;
            } else {
                if (next === '÷') { v = ri(2, 9) * ri(2, 12); if (v > 99) { ok = false; break; } }
                else if (next === '×') v = Math.random() < 0.3 ? ri(10, 15) : ri(2, 12);
                else v = addNum();
                term = v;
            }
            if (v < 1 || v > 99 || term > 200) { ok = false; break; }
            nums.push(v);
        }
        if (!ok) continue;
        // terms (× ÷ groups) with their signs; partial sums never below 0
        let sum = 0, t = nums[0], sign = 1, neg = false;
        for (let i = 0; i < nOps; i++) {
            const op = ops[i], x = nums[i + 1];
            if (op === '×') t *= x; else if (op === '÷') t /= x;
            else { sum += sign * t; if (sum < 0) neg = true; sign = op === '+' ? 1 : -1; t = x; }
        }
        sum += sign * t;
        if (neg || sum < 1 || sum > maxResult || Math.round(sum) !== sum) continue;
        const exact = evalExact(nums, ops);
        if (!equalsInt(exact, sum)) continue;
        return { nums, ops, value: sum };
    }
    // fallback (never expected): a + b
    const a = ri(10, 40), b = ri(1, 40);
    return { nums: [a, b], ops: ['+'], value: a + b };
}

// ---------------------------------------------------------------- level 1 questions

export type Shape = 'hex' | 'tri' | 'sq' | 'circ';
export type Mode = 'A' | 'B1' | 'B2';

/** One position of the equation line. `given` = printed by the question; otherwise the player fills it. */
export interface Slot { kind: 'num' | 'op'; given: number | Op | null; isResult: boolean }
export interface Tile { kind: 'num' | 'op'; value: number | Op }
export interface Question {
    mode: Mode;
    slots: Slot[];          // left side (num op num ...) then the result slot (isResult)
    tiles: Tile[];          // in board-position order
    shape: Shape;
    solution: Expr;
}

/** Allowed (shape, tile count) per level-1 tier: easy 6 tiles, medium 6–9, hard 9–10 (design artboard 4). */
const SHAPES: { shape: Shape; cap: number }[][] = [
    [{ shape: 'hex', cap: 6 }, { shape: 'tri', cap: 6 }, { shape: 'sq', cap: 6 }, { shape: 'circ', cap: 6 }],
    [{ shape: 'hex', cap: 7 }, { shape: 'tri', cap: 6 }, { shape: 'sq', cap: 9 }, { shape: 'circ', cap: 8 }],
    [{ shape: 'hex', cap: 9 }, { shape: 'tri', cap: 10 }, { shape: 'sq', cap: 9 }, { shape: 'circ', cap: 10 }],
];

function nearNum(base: number): number {
    for (let k = 0; k < 20; k++) {
        const v = Math.random() < 0.6 ? base + pick([-10, -2, -1, 1, 2, 3, 10]) : addNum();
        if (v >= 1 && v <= 99) return v;
    }
    return ri(2, 9);
}

/**
 * Level-1 question. Mode A: result given, player builds the whole left side.
 * Mode B (user 2026-11-28): first number given + (B1) the result, or (B2) the first operator; player picks the rest,
 * operators included. `forceMode` / `forceShape` are dev overrides.
 */
export function genQuestion(tier: number, nOps: number, opset: readonly Op[], forceMode?: 'A' | 'B', forceShape?: Shape): Question {
    const e = genExpr(nOps, opset);
    const r = Math.random();
    let mode: Mode = r < 0.5 ? 'A' : (r < 0.75 ? 'B1' : 'B2');
    if (forceMode === 'A') mode = 'A';
    else if (forceMode === 'B') mode = Math.random() < 0.5 ? 'B1' : 'B2';
    const slots: Slot[] = [];
    for (let i = 0; i <= nOps; i++) {
        slots.push({ kind: 'num', given: (mode !== 'A' && i === 0) ? e.nums[0] : null, isResult: false });
        if (i < nOps) slots.push({ kind: 'op', given: (mode === 'B2' && i === 0) ? e.ops[0] : null, isResult: false });
    }
    slots.push({ kind: 'num', given: mode === 'B2' ? null : e.value, isResult: true });
    // tiles needed for the open slots (from the generated solution)
    const need: Tile[] = [];
    let ni = 0, oi = 0;
    for (const s of slots) {
        if (s.isResult) { if (s.given === null) need.push({ kind: 'num', value: e.value }); continue; }
        if (s.kind === 'num') { if (s.given === null) need.push({ kind: 'num', value: e.nums[ni] }); ni++; }
        else { if (s.given === null) need.push({ kind: 'op', value: e.ops[oi] }); oi++; }
    }
    const options = SHAPES[Math.min(tier, 2)].filter((o) => o.cap >= need.length && (!forceShape || o.shape === forceShape));
    const choice = options.length ? pick(options) : { shape: (forceShape ?? 'circ') as Shape, cap: need.length };
    const tiles = need.slice();
    const extra = choice.cap - need.length;
    const opDecoys = extra >= 3 ? 2 : (extra >= 2 ? 1 : 0);
    for (let k = 0; k < extra; k++) {
        if (k < opDecoys) tiles.push({ kind: 'op', value: pick(opset) });
        else {
            const base = pick(need.filter((t) => t.kind === 'num').map((t) => t.value as number).concat([e.value]));
            tiles.push({ kind: 'num', value: nearNum(base) });
        }
    }
    shuffle(tiles);
    return { mode, slots, tiles, shape: choice.shape, solution: e };
}

/** Tile centres for a shape, in units of the tile pitch (1 = distance between neighbouring tiles), y up. */
export function shapePoints(shape: Shape, n: number): [number, number][] {
    const out: [number, number][] = [];
    if (shape === 'hex') {
        const R = n >= 9 ? 1.6 : 1.25;
        for (let k = 0; k < 6; k++) { const a = Math.PI / 2 - k * Math.PI / 3; out.push([Math.cos(a) * R, Math.sin(a) * R]); }
        if (n === 7) out.push([0, 0]);
        if (n >= 9) { out.push([-0.9, 0], [0, 0], [0.9, 0]); }
        return out.slice(0, n);
    }
    if (shape === 'tri') {
        const rows = n <= 6 ? 3 : 4;
        for (let r = 0; r < rows; r++) for (let j = 0; j <= r; j++) out.push([(j - r / 2) * 1.12, ((rows - 1) / 2 - r) * 1.0]);
        return out.slice(0, n);
    }
    if (shape === 'sq') {
        const cols = 3, rows = Math.ceil(n / 3);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([(c - 1) * 1.12, ((rows - 1) / 2 - r) * 1.12]);
        return out.slice(0, n);
    }
    const R = Math.max(1.15, n * 1.08 / (2 * Math.PI));
    for (let k = 0; k < n; k++) { const a = Math.PI / 2 - k * 2 * Math.PI / n; out.push([Math.cos(a) * R, Math.sin(a) * R]); }
    return out;
}

// ---------------------------------------------------------------- level 2 (matching)

/** Level-2 tiers (user 2026-11-28: rows 2→5 per side, 2–3 operators; times = proposal −1 s, user 2026-11-28). */
export const L2_TIERS: { rows: number; ops: number; time: number; boards: number }[] = [
    { rows: 2, ops: 2, time: 11, boards: 3 },
    { rows: 3, ops: 2, time: 15, boards: 3 },
    { rows: 3, ops: 3, time: 19, boards: 4 },
    { rows: 4, ops: 2, time: 19, boards: 4 },
    { rows: 4, ops: 3, time: 25, boards: 4 },
    { rows: 5, ops: 2, time: 24, boards: 4 },
    { rows: 5, ops: 3, time: 31, boards: 0 },   // 0 = endless: −1 s every 3 boards, floor 24 s
];

export interface MatchBoard { exprs: Expr[]; answers: number[] }   // answers shuffled; exprs[i].value is its answer

export function genMatchBoard(rows: number, nOps: number): MatchBoard {
    const exprs: Expr[] = [];
    const used = new Set<number>(), texts = new Set<string>();
    let guard = 0;
    while (exprs.length < rows && guard++ < 500) {
        const e = genExpr(nOps, OPS_ALL);
        const t = exprText(e);
        if (used.has(e.value) || texts.has(t)) continue;
        used.add(e.value); texts.add(t); exprs.push(e);
    }
    shuffle(exprs);
    const answers = shuffle(exprs.map((e) => e.value));
    return { exprs, answers };
}
