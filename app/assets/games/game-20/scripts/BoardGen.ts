/**
 * game-20 Dò Mìn – boards. No 'cc' import: can be run and tested with plain Node.
 *
 * Every board is solvable by reasoning alone (user 2026-12-26): a random board is played by `Solver`, which only uses what a
 * person would (single numbers, two numbers compared, viruses left); a board where it gets stuck is thrown away.
 * The first area is opened by the game itself, so there is no blind first tap and boards can be made ahead of time.
 *
 * iPhone runs JavaScript without JIT: call BoardBuilder.step() a little every frame (one call = one short pass).
 */
export const VIRUS = 9, HOLE = -1;
export interface BoardSpec {
    w: number; h: number;
    /** Per cell: HOLE = no key here, VIRUS, or the number of viruses around it (0-8). */
    v: Int8Array;
    viruses: number;
    /** Keys in the board (holes not counted). */
    keys: number;
    /** The cell the game opens at the start (a 0). */
    start: number;
    /** Safe keys with a number, closed at the start, in random order: special keys may hide here. */
    spots: number[];
}

/** '#' = key, '.' = no key. Shapes get wider and stranger from machine to machine (user: not only bigger). */
const SHAPES: Record<string, string[]> = {
    s1: ['######', '######', '######', '######', '######', '######', '######', '######'],
    hole7: ['#######', '#######', '#######', '###.###', '###.###', '###.###', '#######', '#######', '#######'],
    notch7: ['..#####', '..#####', '#######', '#######', '#######', '#######', '#######', '#####..', '#####..'],
    ell8: ['####....', '####....', '####....', '####....', '########', '########', '########', '########', '########', '########'],
    corner8: ['..####..', '.######.', '########', '########', '########', '########', '########', '########', '.######.', '..####..'],
    twin8: ['########', '########', '########', '########', '########', '..####..', '..####..', '########', '########', '########', '########', '########'],
    holes8: ['########', '########', '########', '###..###', '###..###', '########', '########', '########', '###..###', '###..###', '########', '########'],
    ring9: ['#########', '#########', '#########', '#########', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########', '#########'],
    u9: ['###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########'],
    full9: ['#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########'],
    zig9: ['######...', '######...', '######...', '#########', '#########', '#########', '#########', '#########', '#########', '...######', '...######', '...######', '...######'],
    gate9: ['#########', '#########', '#########', '#########', '#########', '...###...', '...###...', '#########', '#########', '#########', '#########', '#########'],
    stair9: ['#######..', '#######..', '#########', '#########', '#########', '####.####', '####.####', '####.####', '#########', '#########', '#########', '..#######', '..#######'],
};
/** Machine 1, 2, ... : shapes to pick from and the share of virus keys. The last line repeats, a little denser each time. */
export const MACHINES: { shapes: string[]; share: number }[] = [
    { shapes: ['s1'], share: 0.125 },
    { shapes: ['hole7', 'notch7'], share: 0.14 },
    { shapes: ['ell8', 'corner8'], share: 0.155 },
    { shapes: ['twin8', 'holes8'], share: 0.165 },
    { shapes: ['ring9', 'u9'], share: 0.175 },
    { shapes: ['full9', 'gate9'], share: 0.18 },
    { shapes: ['zig9', 'stair9'], share: 0.185 },
    { shapes: ['ring9', 'u9', 'full9', 'gate9', 'zig9', 'stair9'], share: 0.19 },
];
const SHARE_MAX = 0.205;
export function shareOf(machine: number): number {
    const last = MACHINES.length;
    return machine <= last ? MACHINES[machine - 1].share : Math.min(SHARE_MAX, MACHINES[last - 1].share + 0.005 * (machine - last));
}

/** The up to 8 cells around each cell, holes left out. */
export function neighbours(w: number, h: number, solid: (i: number) => boolean): number[][] {
    const out: number[][] = [];
    for (let i = 0; i < w * h; i++) {
        const l: number[] = [], x = i % w, y = (i - x) / w;
        if (solid(i)) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
            const p = x + a, q = y + b;
            if ((a || b) && p >= 0 && q >= 0 && p < w && q < h && solid(q * w + p)) l.push(q * w + p);
        }
        out.push(l);
    }
    return out;
}

const SHUT = 0, OPEN = 1, FLAG = 2;
/** Plays a board the way a careful person does. step() = one pass; done: 1 = solved, -1 = would need a guess. */
export class Solver {
    readonly st: Uint8Array;
    done: 0 | 1 | -1 = 0;
    /** Passes that needed two numbers compared (how hard the board is). */
    hard = 0;
    private shut: number; private flags = 0;
    constructor(private readonly b: { v: Int8Array; viruses: number; keys: number }, private readonly nb: number[][], start: number) {
        this.st = new Uint8Array(b.v.length);
        this.shut = b.keys;
        this.open(start);
    }
    get opened(): number { return this.b.keys - this.shut - this.flags; }
    private open(i: number): void {
        const q = [i], { st, nb } = this, v = this.b.v;
        while (q.length) {
            const k = q.pop()!;
            if (st[k] !== SHUT) continue;
            st[k] = OPEN; this.shut--;
            if (v[k] === 0) for (const j of nb[k]) if (st[j] === SHUT) q.push(j);
        }
    }
    private flag(i: number): void { if (this.st[i] === SHUT) { this.st[i] = FLAG; this.shut--; this.flags++; } }
    step(): void {
        if (this.done) return;
        const { st, nb } = this, v = this.b.v;
        let moved = false;
        const rest: { at: number; left: number; un: number[] }[] = [];
        for (let i = 0; i < v.length; i++) {
            if (st[i] !== OPEN || v[i] <= 0) continue;
            let left = v[i]; const un: number[] = [];
            for (const j of nb[i]) { if (st[j] === FLAG) left--; else if (st[j] === SHUT) un.push(j); }
            if (!un.length) continue;
            if (left === 0) { for (const j of un) this.open(j); moved = true; }
            else if (left === un.length) { for (const j of un) this.flag(j); moved = true; }
            else rest.push({ at: i, left, un });
        }
        if (this.flags === this.b.viruses) { this.done = 1; return; }          // everything else is safe
        if (moved) return;
        // compare two numbers that share keys: all of A's keys are also B's keys
        for (const a of rest) for (const b of rest) {
            if (a === b || a.un.length >= b.un.length) continue;
            if (a.un.some((j) => b.un.indexOf(j) < 0)) continue;
            const more = b.un.filter((j) => a.un.indexOf(j) < 0), k = b.left - a.left;
            if (k === 0) { for (const j of more) this.open(j); this.hard++; return; }
            if (k === more.length) { for (const j of more) this.flag(j); this.hard++; return; }
        }
        this.done = this.shut === this.b.viruses - this.flags ? 1 : -1;
    }
}

/** Makes one board; call step() until `spec` is there. */
export class BoardBuilder {
    spec: BoardSpec | null = null;
    tries = 0;
    private w = 0; private h = 0; private v!: Int8Array; private nb: number[][] = []; private cells: number[] = [];
    private solver: Solver | null = null; private start = 0;
    private want: number;
    constructor(readonly machine: number, private readonly rnd: () => number = Math.random, avoid = '') {
        const m = MACHINES[Math.min(machine, MACHINES.length) - 1];
        const pool = m.shapes.filter((s) => s !== avoid);
        this.shape = pool[Math.floor(rnd() * pool.length)] || m.shapes[0];
        let rows = SHAPES[this.shape];
        if (rnd() < 0.5) rows = rows.map((r) => r.split('').reverse().join(''));
        this.w = rows[0].length; this.h = rows.length;
        const mask = rows.join('');
        this.nb = neighbours(this.w, this.h, (i) => mask[i] === '#');
        for (let i = 0; i < mask.length; i++) if (mask[i] === '#') this.cells.push(i);
        this.want = Math.round(this.cells.length * shareOf(machine));
    }
    readonly shape: string;
    step(): void {
        if (this.spec) return;
        if (!this.solver) { this.deal(); return; }
        const s = this.solver;
        s.step();
        if (!s.done) return;
        this.solver = null;
        if (s.done === 1) this.finish();
    }
    private deal(): void {
        this.tries++;
        const { cells, nb, rnd } = this;
        this.start = cells[Math.floor(rnd() * cells.length)];
        if (nb[this.start].length < 8) return;                     // start away from the edge: a bigger first area
        const ids = cells.filter((i) => i !== this.start && nb[this.start].indexOf(i) < 0);
        const v = this.v = new Int8Array(this.w * this.h).fill(HOLE);
        for (const i of cells) v[i] = 0;
        for (let k = 0; k < this.want; k++) {
            const j = k + Math.floor(rnd() * (ids.length - k)), t = ids[k]; ids[k] = ids[j]; ids[j] = t;
            v[ids[k]] = VIRUS;
        }
        for (const i of cells) if (v[i] !== VIRUS) for (const j of nb[i]) if (v[j] === VIRUS) v[i]++;
        const s = new Solver({ v, viruses: this.want, keys: cells.length }, nb, this.start);
        if (s.opened > cells.length * (this.machine === 1 ? 0.5 : 0.4)) return;       // half the board for free: dull
        this.solver = s;
    }
    private finish(): void {
        const { v, cells, rnd } = this;
        const first = new Solver({ v, viruses: this.want, keys: cells.length }, this.nb, this.start);
        const spots = cells.filter((i) => v[i] > 0 && v[i] !== VIRUS && first.st[i] === SHUT);
        for (let k = spots.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)), t = spots[k]; spots[k] = spots[j]; spots[j] = t; }
        this.spec = { w: this.w, h: this.h, v, viruses: this.want, keys: cells.length, start: this.start, spots };
    }
}
