/**
 * game-19 Xạ Thủ – rules without any 'cc' import, so they can be run and tested in Node.
 *
 * Units = the design canvas (390 wide), y DOWN: floor 0 is y = 0, higher floors have smaller y.
 * A "flight" i goes from landing i to landing i + 1. Landings alternate left / right (user), except at a fork
 * ("ngã ba", user): the player stands in the middle with one enemy on each side.
 */
export const W = 390;
export const BODY = 34, HEAD = 14, NECK = 12;            // body width, head radius, head centre above the body
/** Size of everybody on the stairs: 15 % smaller than on the canvas (user 2026-12-26: too easy to hit). */
export const SIZE = 0.85, SIZE_SMALL = 0.72 * SIZE, SIZE_BOSS = 1;
/** A boss shrinks once, after the first hit: 20 % smaller (user 2026-12-26). */
export const BOSS_SHRINK = 0.8;
export const MIN = -20 * Math.PI / 180, MAX = 65 * Math.PI / 180;   // sweep of the aiming ray
/** Seconds of "drift": the ray is moving up, so the shot leaves a little higher than the ray points (user 2026-12-26). */
export const DRIFT = 0.055;

export type Genre = 'gun' | 'bow' | 'nin';
export type WeaponId = 'pistol' | 'revolver' | 'ak' | 'sniper' | 'shotgun' | 'bow' | 'crossbow' | 'spear' | 'star' | 'kunai' | 'star6';
export type BossId = 'trum' | 'dacnhiem' | 'caoboi' | 'tuongquan' | 'sontac' | 'quanlon' | 'samurai' | 'matquy' | 'truonglao';
export type KindId = 'thuong' | 'lun' | 'musat' | BossId;

export const GENRES: Genre[] = ['gun', 'bow', 'nin'];
export const ARMS: Record<Genre, WeaponId[]> = { gun: ['pistol', 'revolver', 'ak', 'sniper', 'shotgun'], bow: ['bow', 'crossbow', 'spear'], nin: ['star', 'kunai', 'star6'] };
export const BOSSES: Record<Genre, BossId[]> = { gun: ['trum', 'dacnhiem', 'caoboi'], bow: ['tuongquan', 'sontac', 'quanlon'], nin: ['samurai', 'matquy', 'truonglao'] };
export const BOSS_COLOR: Record<BossId, string> = {
    trum: '#6A4FD0', dacnhiem: '#3F6EA8', caoboi: '#E8B26A', tuongquan: '#C8372D', sontac: '#7D9A3E', quanlon: '#2F63CF',
    samurai: '#C22F3F', matquy: '#4653B8', truonglao: '#5D5680',
};
/** 12 body colours for the enemies (user: a set of 12, picked at random). */
export const BODIES = ['#FF4D5E', '#FF9130', '#FFD23F', '#C6E83A', '#3DDC84', '#23D5C3', '#3EC6FF', '#5B8CFF', '#A07CFF', '#FF7AC6', '#C98A5B', '#A9B8D0'];
export const BOSS_BONUS = 5, HEAD_MAX = 5;

/** 'chase' = a floor the boss has run up to after being hit. */
export type Plan = '' | 'boss' | 'chase' | 'duo';
/** Hits the n-th boss takes (0 = first). One hit = one floor further up, wherever it lands. */
export const bossHits = (nth: number): number => Math.min(5, 3 + nth);
export interface Flight { a: number; n: number; sw: number; sh: number; sh2: number; rise: number; duo: boolean }
export interface Foe {
    x: number; y: number; d: 1 | -1; kind: KindId; k: number; bh: number; hp: number; max: number;
    guard: boolean; boss: boolean; color: string; weapon: WeaponId;
}
export interface Hit { k: 'head' | 'body' | 'wall' | 'miss'; x: number; y: number }

/** The hand never drops below the knees, however short the body is. */
export const gunY = (bh: number): number => Math.max(18, bh - 13);

export class Stairs {
    readonly Y: number[] = [0];
    /** Distance of the standing spot from the landing's own side. */
    readonly U: number[] = [62];
    readonly fl: Flight[] = [];
    readonly plans: Plan[] = [];
    private sinceBoss = 0; private sinceDuo = 0; private bossNo = 0; private bossAt: number; private duoAt: number;
    private readonly boss0: number;

    constructor(readonly rnd: () => number, readonly genre: Genre) {
        this.bossAt = this.int(5, 8); this.duoAt = this.int(4, 8);
        this.boss0 = this.int(0, 2);
        for (let i = 0; i < 6; i++) this.addFlight();
    }
    int(a: number, b: number): number { return a + Math.floor(this.rnd() * (b - a + 1)); }
    pick<T>(list: T[]): T { return list[Math.floor(this.rnd() * list.length)]; }

    side(i: number): 1 | -1 { return i % 2 ? -1 : 1; }
    X(i: number): number { return this.side(i) > 0 ? this.U[i] : W - this.U[i]; }

    /** After 5–8 ordinary enemies a boss, after 4–8 a fork (user); a fork counts as 2 enemies towards the boss, chase floors do not count. */
    plan(i: number): Plan {
        while (this.plans.length <= i) {
            let p: Plan = '', chase = 0;
            const due = this.sinceDuo >= this.duoAt;
            if (due && this.sinceBoss + 2 > this.bossAt) this.bossAt = this.sinceBoss + 2 <= 8 ? this.sinceBoss + 2 : this.sinceBoss;
            if (this.sinceBoss >= this.bossAt) { p = 'boss'; this.sinceBoss = 0; this.bossAt = this.int(5, 8); chase = bossHits(this.bossNo++) - 1; }
            else if (due) { p = 'duo'; this.sinceBoss += 2; this.sinceDuo = 0; this.duoAt = this.int(4, 8); }
            else { this.sinceBoss++; this.sinceDuo++; }
            this.plans.push(p);
            while (chase-- > 0) this.plans.push('chase');
        }
        return this.plans[i];
    }
    addFlight(): void {
        const i = this.fl.length, duo = (k: number) => this.plan(k) === 'duo';
        if (duo(i)) {
            const sh = 15 + this.rnd() * 7, sh2 = 15 + this.rnd() * 7;
            this.fl.push({ a: 48, n: 4, sw: 27, sh, sh2, rise: sh * 4, duo: true });
            this.Y.push(this.Y[i] - sh * 4); this.U.push(44);
            return;
        }
        const mid = duo(i + 1);                 // the next landing is the middle of a fork
        const far = mid ? W / 2 : duo(i + 2) ? 50 : 50 + this.rnd() * 46;
        const n = mid ? 3 : this.int(4, 6), rise = mid ? 66 : n * (22 + this.rnd() * 9);
        const a = this.U[i] + 50, b = W - far - 23;
        this.fl.push({ a, n, sw: (b - a) / (n - 1), sh: rise / n, sh2: 0, rise, duo: false });
        this.Y.push(this.Y[i] - rise); this.U.push(far);
    }
    /** Height of flight i's surface at x. */
    top(i: number, x: number): number {
        const f = this.fl[i], s = this.side(i), v = x - W / 2, u = f.duo ? Math.abs(v) : s > 0 ? x : W - x;
        const k = u < f.a ? 0 : Math.min(f.n, Math.floor((u - f.a) / f.sw) + 1);
        return this.Y[i] - k * (f.duo && v * s < 0 ? f.sh2 : f.sh);
    }
    /** Flat pieces of flight i, left to right: [x0, x1, y]. */
    treads(i: number): [number, number, number][] {
        const f = this.fl[i], s = this.side(i), Y = this.Y[i], out: [number, number, number][] = [];
        const add = (u0: number, u1: number, y: number) => { const p = f.duo ? W / 2 + u0 : s > 0 ? u0 : W - u0, q = f.duo ? W / 2 + u1 : s > 0 ? u1 : W - u1; out.push([Math.min(p, q), Math.max(p, q), y]); };
        if (f.duo) {
            add(-f.a, f.a, Y);
            for (const d of [1, -1]) for (let k = 0; k < f.n; k++) {
                const v0 = f.a + k * f.sw, v1 = k === f.n - 1 ? W / 2 + 20 : v0 + f.sw;
                add(d * v0, d * v1, Y - (k + 1) * (d === s ? f.sh : f.sh2));
            }
        } else {
            add(-20, f.a, Y);
            for (let k = 0; k < f.n; k++) add(f.a + k * f.sw, k === f.n - 1 ? W + 20 : f.a + (k + 1) * f.sw, Y - (k + 1) * f.sh);
        }
        return out.sort((p, q) => p[0] - q[0]);
    }
    /** Way the player looks when arriving on floor n (at a fork: first the side ahead, then turns back). */
    face(n: number): 1 | -1 { return (this.fl[n].duo ? -this.side(n) : this.side(n)) as 1 | -1; }

    /** Enemies of floor n, in the order they are fought. `bosses` = bosses beaten so far. */
    foes(n: number, bosses: number): Foe[] {
        const s = this.side(n), f = this.fl[n], i = n + 1, isBoss = this.plan(n) === 'boss';
        const make = (x: number, y: number, d: 1 | -1, not = ''): Foe => {
            const z = this.rnd();
            const kind: KindId = isBoss ? BOSSES[this.genre][(this.boss0 + bosses) % 3] : n < 2 || z < 0.58 ? 'thuong' : z < 0.8 ? 'lun' : f.duo || n < 4 ? 'thuong' : 'musat';
            const hp = isBoss ? bossHits(bosses) : 1;
            // random height (user: so that aiming never gets boring)
            const bh = Math.round(isBoss ? 32 + this.rnd() * 16 : kind === 'lun' ? 26 + this.rnd() * 20 : 24 + this.rnd() * 42);
            let color = isBoss ? BOSS_COLOR[kind as BossId] : this.pick(BODIES);
            while (color === not) color = this.pick(BODIES);
            return { x, y, d, kind, k: isBoss ? SIZE_BOSS : kind === 'lun' ? SIZE_SMALL : SIZE, bh, hp, max: hp, guard: kind === 'musat', boss: isBoss, color, weapon: this.pick(ARMS[this.genre]) };
        };
        const main = make(this.X(i), this.Y[i], -s as 1 | -1);
        return f.duo ? [make(W - this.X(i), this.Y[n] - f.sh2 * f.n, s, main.color), main] : [main];
    }
    /** Points the player hops through from landing n to n + 1. */
    path(n: number): [number, number][] {
        const f = this.fl[n], s = this.side(n), X = (u: number) => f.duo ? W / 2 + s * u : s > 0 ? u : W - u;
        const end = f.duo ? W / 2 - this.U[n + 1] : W - this.U[n + 1], out: [number, number][] = [[this.X(n), this.Y[n]]];
        for (let k = 0; k < f.n; k++) out.push([X(Math.min(f.a + (k + 0.5) * f.sw, end)), this.Y[n] - (k + 1) * f.sh]);
        out.push([this.X(n + 1), this.Y[n + 1]]);
        return out;
    }

    /** Flight of a shot from the player's hand (px, py) at angle a (up = positive). */
    cast(n: number, px: number, py: number, d: 1 | -1, a: number, e: Foe): Hit {
        const hy = (e.bh + NECK) * e.k, r = HEAD * e.k, cos = Math.cos(a), sin = Math.sin(a);
        for (let q = 20; q < 760; q += 1.5) {
            const x = px + d * cos * q, y = py - sin * q;
            if (Math.hypot(x - e.x, y - (e.y - hy)) < r + 1.5) return { k: 'head', x, y };
            if (Math.abs(x - e.x) < BODY / 2 * e.k + 1 && y < e.y && y > e.y - e.bh * e.k) {
                // the shot is heading for the head but grazes a corner of the body first: still a head shot
                const hx = d * (e.x - px), up = py - (e.y - hy), off = Math.abs(hx * sin - up * cos);
                return off < r * 0.75 ? { k: 'head', x: e.x - d * r * 0.7, y: py - Math.tan(a) * (hx - r * 0.7) } : { k: 'body', x, y };
            }
            if (x < -20 || x > W + 20) return { k: 'miss', x, y };
            if (x > 0 && x < W && y > this.top(n, x)) return { k: 'wall', x, y };
        }
        return { k: 'miss', x: px + d * cos * 760, y: py - sin * 760 };
    }
}

/** Speed of the ray (radians / second): 48°/s, +5 % for every 10 points, at most +20 % (user 2026-12-26): 57.6°/s from 40 points on. */
export const speed = (score: number): number => 48 * (1 + 0.05 * Math.min(4, Math.floor(score / 10))) * Math.PI / 180;

/** Points of a hit; `streak` = head shots in a row, this one included (0 = body). */
export const points = (streak: number): number => streak ? Math.min(HEAD_MAX, 1 + streak) : 1;
