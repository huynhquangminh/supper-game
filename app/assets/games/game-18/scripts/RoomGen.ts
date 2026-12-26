/**
 * game-18 Đẩy Thùng – room (puzzle) generator. Pure logic, no 'cc' import, so it can be tested with Node.
 *
 * A room is a W×H grid. Fixed stone blocks, crates and bombs block the way from the entry (bottom row, column `gin`)
 * to the door (top row, column `gout`). Crates and bombs are pushed one tile at a time (never pulled).
 * Every room handed out has been solved (user: "map phải tính có lối thoát"): it is always blocked at first and
 * always has a way out; `sol` is the solution with the fewest pushes the solver found.
 *
 * How: 1) reverse generation – start from an open room and pull boxes back to where they block the way;
 *      2) keep shuffling single pieces while the puzzle gets harder and the solver still solves it.
 *
 * iOS runs JS without a JIT (slow), so the work is cut into small slices: `step(n)` handles about n solver states.
 * The game calls it every frame for the rooms ahead; `finish()` is the blocking fallback.
 *
 * Cells are numbers: y * W + x, row 0 = the door side.
 */
/** keyAt = pushes made before the key was in hand (0 = the key was free from the start, or there is none). */
export interface Solution { pushes: number; steps: number; path: number[]; keyAt: number }
export interface RoomSpec {
    k: number; W: number; H: number;
    gin: number; gout: number;
    stones: number[]; crates: number[]; bombs: number[];
    /** Cell of the key that opens the door, -1 = the door is open. Nothing can be pushed onto it. */
    key: number;
    sol: Solution;
    /** Seconds before the bombs go off (starts when the player walks in). */
    fuse: number;
}

export type Rng = () => number;

/** Level = the rooms get wider (user 2026-12-24). Size and seconds per level; +4 s each level (user 2026-12-24: harder rooms must not get less time); then rooms 1-4 -4 s, the others -3 s (user 2026-12-26). */
const LEVELS: { from: number; W: number; H: number; sec: number }[] = [
    { from: 0, W: 5, H: 7, sec: 18 },
    { from: 2, W: 6, H: 7, sec: 22 },
    { from: 4, W: 6, H: 8, sec: 27 },
    { from: 6, W: 7, H: 8, sec: 31 },
    { from: 9, W: 7, H: 9, sec: 35 },
    { from: 10, W: 7, H: 9, sec: 39 },     // + key
];
function level(k: number): { W: number; H: number; sec: number } {
    let l = LEVELS[0];
    for (const q of LEVELS) if (k >= q.from) l = q;
    return l;
}
/** k = room number, 0 = first. */
export function roomSize(k: number): [number, number] { const l = level(k); return [l.W, l.H]; }
/** After room 10 the door is locked: push the crates to reach the key (user 2026-12-24). */
export const KEY_FROM = 10;
export function roomFuse(k: number): number { return level(k).sec; }
export const MAX_W = 7, MAX_H = 9;

const DX = [0, -1, 1, 0], DY = [-1, 0, 0, 1];   // 3 - d = opposite of d
const tables = new Map<number, Int8Array>();
/** Neighbour table: nb[cell * 4 + dir], -1 = outside. */
function neighbours(W: number, H: number): Int8Array {
    const key = W * 100 + H;
    let t = tables.get(key);
    if (!t) {
        t = new Int8Array(W * H * 4);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let d = 0; d < 4; d++) {
            const a = x + DX[d], b = y + DY[d];
            t[(y * W + x) * 4 + d] = a < 0 || b < 0 || a >= W || b >= H ? -1 : b * W + a;
        }
        tables.set(key, t);
    }
    return t;
}

const MAX_CELLS = MAX_W * MAX_H;
/** Random hash value per cell (Zobrist): the hash of a set of boxes = XOR of its cells. */
const ZA = new Int32Array(MAX_CELLS), ZB = new Int32Array(MAX_CELLS);
{
    let s = 0x1234567;
    const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; };
    for (let i = 0; i < MAX_CELLS; i++) { ZA[i] = next(); ZB[i] = next(); }
}

export interface Puzzle { W: number; H: number; start: number; goal: number; stones: number[]; boxes: number[]; key: number }

/** Breadth-first search over pushes; can be run a few states at a time. */
export class Solver {
    result: Solution | null = null;
    over = false;
    /** Over without a result because every position was tried: there is no way out any more. */
    exhausted = false;
    private readonly nb: Int8Array;
    private readonly N: number;
    // one entry per queued state
    private readonly man: number[]; private readonly boxes: Uint8Array[]; private readonly prev: number[] = [-1];
    private readonly via: number[] = [-1]; private readonly pushes: number[] = [0];
    private readonly got: number[];           // 1 = the key is in hand when the state begins, 2 = picked up in it
    private readonly ha: number[]; private readonly hb: number[];
    private readonly seen = new Set<number>();
    private readonly dist: Int8Array; private readonly blk: Uint8Array; private readonly q: Int8Array;
    private head = 0; private visited = 0;

    constructor(private readonly p: Puzzle, private readonly limit: number) {
        this.nb = neighbours(p.W, p.H); this.N = p.W * p.H;
        this.dist = new Int8Array(this.N); this.blk = new Uint8Array(this.N); this.q = new Int8Array(this.N);
        this.man = [p.start]; this.boxes = [Uint8Array.from(p.boxes)];
        let a = 0, b = 0;
        for (const c of p.boxes) { a ^= ZA[c]; b ^= ZB[c]; }
        this.ha = [a]; this.hb = [b];
        this.got = [p.key < 0 ? 1 : 0];
    }

    /** Walk distances from the man of state i; returns the lowest reachable cell (= name of the region). */
    private flood(i: number, from = this.man[i]): number {
        const { dist, blk, q, nb } = this, b = this.boxes[i], st = this.p.stones;
        blk.fill(0); dist.fill(-1);
        for (let k = 0; k < st.length; k++) blk[st[k]] = 1;
        for (let k = 0; k < b.length; k++) blk[b[k]] = 1;
        dist[from] = 0; q[0] = from;
        let n = 1, low = from;
        for (let j = 0; j < n; j++) {
            const c = q[j], dc = dist[c] + 1;
            if (c < low) low = c;
            for (let d = 0; d < 4; d++) { const m = nb[c * 4 + d]; if (m >= 0 && dist[m] < 0 && !blk[m]) { dist[m] = dc; q[n++] = m; } }
        }
        return low;
    }
    /** Shortest walk to `to`, both ends included; `dist` must hold the flood from the walk's start. */
    private walk(to: number): number[] {
        const out = [to];
        let c = to;
        while (this.dist[c] > 0) {
            for (let d = 0; d < 4; d++) { const m = this.nb[c * 4 + d]; if (m >= 0 && this.dist[m] === this.dist[c] - 1) { c = m; break; } }
            out.push(c);
        }
        return out.reverse();
    }

    /** The walk done in state i to reach `to`, by way of the key if it was picked up there. */
    private leg(i: number, to: number): number[] {
        this.flood(i);
        if (this.got[i] !== 2) return this.walk(to);
        const a = this.walk(this.p.key);
        this.flood(i, this.p.key);
        return a.concat(this.walk(to).slice(1));
    }

    /** Handle up to n new states; returns how many it really handled. */
    run(n: number): number {
        const { nb, dist, blk } = this;
        let did = 0;
        while (!this.over && did < n) {
            if (this.head >= this.man.length || this.visited >= this.limit) { this.over = true; this.exhausted = this.head >= this.man.length; break; }
            const i = this.head++;
            const low = this.flood(i);
            did++;
            const lock = this.p.key;
            if (!this.got[i] && dist[lock] >= 0) this.got[i] = 2;      // taking the key never hurts
            const got = this.got[i];
            const key = (this.ha[i] ^ ZB[low] ^ (got ? 0x2A5F1C3 : 0)) * 1048576 + ((this.hb[i] ^ ZA[low]) & 1048575);
            if (this.seen.has(key)) continue;
            this.seen.add(key); this.visited++;
            if (got && dist[this.p.goal] >= 0) { this.finish(i); break; }
            const b = this.boxes[i];
            for (let j = 0; j < b.length; j++) {
                const o = b[j];
                for (let d = 0; d < 4; d++) {
                    const behind = nb[o * 4 + 3 - d], to = nb[o * 4 + d];
                    if (behind < 0 || to < 0 || dist[behind] < 0 || blk[to] || (!got && to === lock)) continue;
                    const nbx = b.slice(); nbx[j] = to;
                    this.man.push(o); this.boxes.push(nbx); this.prev.push(i); this.via.push(behind);
                    this.pushes.push(this.pushes[i] + 1); this.got.push(got ? 1 : 0);
                    this.ha.push(this.ha[i] ^ ZA[o] ^ ZA[to]); this.hb.push(this.hb[i] ^ ZB[o] ^ ZB[to]);
                }
            }
        }
        return did;
    }
    private finish(i: number): void {
        let path = this.leg(i, this.p.goal), keyAt = this.got[i] === 2 ? this.pushes[i] : 0;
        for (let k = i; this.prev[k] >= 0; k = this.prev[k]) {
            const q = this.prev[k];
            if (this.got[q] === 2) keyAt = this.pushes[q];
            path = this.leg(q, this.via[k]).concat(path);
        }
        this.result = { pushes: this.pushes[i], steps: path.length - 1, path, keyAt };
        this.over = true;
    }
}

interface Draft { gout: number; stones: number[]; crates: number[]; bombs: number[]; key: number; sol: Solution | null }

/** Builds one room in small slices. */
export class RoomBuilder {
    done: RoomSpec | null = null;
    private readonly W: number; private readonly H: number; private readonly N: number;
    private readonly nb: Int8Array;
    private readonly minPushes: number; private readonly nBombs: number; private readonly gin: number;
    private best: Draft | null = null; private bestV = -1;
    private seeds = 0; private shuffles = 0;
    private solver: Solver | null = null; private draft: Draft | null = null;

    constructor(readonly k: number, private readonly rnd: Rng = Math.random) {
        const [W, H] = roomSize(k);
        this.W = W; this.H = H; this.N = W * H;
        this.nb = neighbours(W, H);
        this.gin = this.ri(1, W - 2);
        this.nBombs = k < 1 ? 1 : k < 3 ? this.ri(1, 2) : this.ri(1, 3);   // user 2026-12-24: 1–3 bombs
        this.minPushes = Math.min(2 + k, 8);
    }
    private ri(a: number, b: number): number { return a + Math.floor(this.rnd() * (b - a + 1)); }

    /** About `n` solver states of work. True when the room is ready. */
    step(n: number): boolean {
        while (n > 0 && !this.done) {
            if (this.solver) {
                n -= this.solver.run(n);
                if (!this.solver.over) break;
                this.judge(this.draft!, this.solver.result);
                this.solver = null; this.draft = null;
                continue;
            }
            n -= 4;
            if (this.best && this.bestV >= this.minPushes + (this.k >= KEY_FROM ? 8 : 4)) { this.close(); break; }
            if (this.seeds < 12 || !this.best) { const d = this.seed(); if (d) { this.seeds++; this.check(d); } }
            else if (this.shuffles < 420) { this.shuffles++; const d = this.shuffle(this.best!); if (d) this.check(d); }
            else this.close();
        }
        return !!this.done;
    }
    /** Needed right now: take the best room so far (or work until there is one). */
    finish(): RoomSpec {
        while (!this.done && !this.best) this.step(200);
        if (!this.done) this.close();
        return this.done!;
    }
    private close(): void {
        const b = this.best!, sol = b.sol!;
        this.done = { k: this.k, W: this.W, H: this.H, gin: this.gin, gout: b.gout, stones: b.stones, crates: b.crates, bombs: b.bombs, key: b.key, sol, fuse: roomFuse(this.k) };
    }

    private check(d: Draft): void {
        this.draft = d;
        this.solver = new Solver({ W: this.W, H: this.H, start: this.gin + (this.H - 1) * this.W, goal: d.gout, stones: d.stones, boxes: d.crates.concat(d.bombs), key: d.key }, d.key < 0 ? 300 : 500);
    }
    /** Harder = better up to just above the target, much harder is not wanted; a bomb standing in the way counts a lot. */
    private judge(d: Draft, found: Solution | null): void {
        const sol = found || d.sol;
        if (!sol || sol.pushes < 1) return;
        const top = this.minPushes + 1;
        const v = (sol.pushes > top ? 2 * top - sol.pushes : sol.pushes) + (d.bombs.some((c) => sol.path.indexOf(c) >= 0) ? 3 : 0)
            + (d.key < 0 ? 0 : Math.min(4, sol.keyAt * 2));       // the key itself must be blocked too
        if (v >= this.bestV) { this.bestV = v; this.best = { gout: d.gout, stones: d.stones, crates: d.crates, bombs: d.bombs, key: d.key, sol }; }
    }

    /** Move 1–2 random pieces somewhere else. */
    private shuffle(b: Draft): Draft | null {
        const d: Draft = { gout: b.gout, stones: b.stones.slice(), crates: b.crates.slice(), bombs: b.bombs.slice(), key: b.key, sol: null };
        let moved = false;
        for (let m = this.ri(1, 2); m > 0; m--) {
            const list = [d.stones, d.crates, d.crates, d.bombs][this.ri(0, 3)];
            const c = this.ri(this.W, this.N - this.W - 1);     // never on the first / last row: entry and door stay clear
            if (d.stones.indexOf(c) >= 0 || d.crates.indexOf(c) >= 0 || d.bombs.indexOf(c) >= 0 || c === d.key) continue;
            if (d.key >= 0 && this.rnd() < 0.2) { d.key = c; moved = true; continue; }
            list[this.ri(0, list.length - 1)] = c; moved = true;
        }
        return moved ? d : null;
    }

    /** Reverse generation: the man stands at the door of an open room and pulls boxes until the way is blocked. */
    private seed(): Draft | null {
        const { W, H, N, nb } = this, big = N - 35;
        const gout = this.ri(0, W - 1), start = this.gin + (H - 1) * W, goal = gout;
        const blk = new Uint8Array(N), stones: number[] = [], box: number[] = [];
        const nStones = this.ri(3, 5) + Math.round(big / 6), nBox = this.nBombs + this.ri(4, 6) + Math.round(big / 6);   // user: more crates + stones in wider rooms
        const row = this.ri(2, H - 3);
        const put = (l: number[], c: number) => { if (!blk[c] && c !== start && c !== goal) { blk[c] = 1; l.push(c); } };
        const inRow = () => row * W + this.ri(0, W - 1), any = () => this.ri(W, N - W - 1);
        for (let i = 0; i < 60 && stones.length < nStones; i++) put(stones, this.rnd() < 0.5 ? inRow() : any());
        for (let i = 0; i < 80 && box.length < nBox; i++) put(box, this.rnd() < 0.4 ? inRow() : any());
        if (this.k >= KEY_FROM) {       // key rooms: the solver alone decides (most random layouts are solvable)
            let key = -1;
            for (let i = 0; i < 40 && key < 0; i++) { const c = any(); if (!blk[c]) key = c; }
            return key < 0 ? null : { gout, stones, bombs: box.slice(0, this.nBombs), crates: box.slice(this.nBombs), key, sol: null };
        }
        const from = new Int8Array(N);
        const reach = (s: number) => {
            from.fill(-2); from[s] = -1;
            const q = [s];
            for (let i = 0; i < q.length; i++) for (let d = 0; d < 4; d++) { const m = nb[q[i] * 4 + d]; if (m >= 0 && !blk[m] && from[m] === -2) { from[m] = q[i]; q.push(m); } }
        };
        const trail = (c: number) => { const o: number[] = []; for (; c >= 0; c = from[c]) o.push(c); return o; };
        const walks: number[][] = [];
        let p = goal;
        for (let i = 0; i < this.minPushes + 8; i++) {
            reach(p);
            const opt: number[] = [];
            for (let j = 0; j < box.length; j++) for (let d = 0; d < 4; d++) {
                const o = nb[box[j] * 4 + d], v = o < 0 ? -1 : nb[o * 4 + d];
                if (v >= 0 && from[o] !== -2 && !blk[v]) opt.push(j * 10000 + o * 100 + v);
            }
            if (!opt.length) return null;
            const pick = opt[this.ri(0, opt.length - 1)], j = Math.floor(pick / 10000), o = Math.floor(pick / 100) % 100, v = pick % 100;
            walks.unshift(trail(o));
            blk[box[j]] = 0; box[j] = o; blk[o] = 1; p = v;
            if (walks.length < this.minPushes || blk[start]) continue;
            reach(p);
            if (from[start] === -2 || from[goal] !== -2) continue;
            const path = trail(start).concat(...walks);
            return { gout, stones, bombs: box.slice(0, this.nBombs), crates: box.slice(this.nBombs), key: -1, sol: { pushes: walks.length, steps: path.length - 1, path, keyAt: 0 } };
        }
        return null;
    }
}
