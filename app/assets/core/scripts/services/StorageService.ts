import { sys } from 'cc';

/**
 * Core storage service: the ONLY place that touches sys.localStorage.
 * - Every key is prefixed ("mmg.") so app data never collides with anything else.
 * - Values are stored as JSON, so objects/arrays/numbers round-trip.
 * - Games never use this directly: GameHost will hand each game a scoped store
 *   (see `scope()`), e.g. keys "mmg.game.game-01.*".
 */
const PREFIX = 'mmg.';
const SCHEMA_KEY = 'schema';

/** Bump when the saved data shape changes, and add a migration step in `migrate()`. */
export const STORAGE_SCHEMA_VERSION = 1;

/** Well-known Core keys (add here instead of writing raw strings around the code). */
export const CoreKeys = {
    language: 'settings.language',
    music: 'settings.music',
    sfx: 'settings.sfx',
    /** Developer mode switch (only read when DEV_TOOLS_ENABLED). */
    devMode: 'settings.devMode',
} as const;

export interface KeyValueStore {
    get<T>(key: string, fallback: T): T;
    set<T>(key: string, value: T): boolean;
    has(key: string): boolean;
    remove(key: string): void;
}

class ScopedStore implements KeyValueStore {
    constructor(private readonly owner: StorageService, private readonly ns: string) {}
    get<T>(key: string, fallback: T): T { return this.owner.get(this.ns + key, fallback); }
    set<T>(key: string, value: T): boolean { return this.owner.set(this.ns + key, value); }
    has(key: string): boolean { return this.owner.has(this.ns + key); }
    remove(key: string): void { this.owner.remove(this.ns + key); }
}

export class StorageService implements KeyValueStore {
    /** Read a value; returns `fallback` when missing or unreadable. */
    get<T>(key: string, fallback: T): T {
        const raw = sys.localStorage.getItem(PREFIX + key);
        if (raw === null || raw === undefined || raw === '') return fallback;
        try {
            return JSON.parse(raw) as T;
        } catch (e) {
            console.warn(`[Storage] Unreadable value for "${key}", using fallback.`, e);
            return fallback;
        }
    }

    /** Write a value; returns false if the device refused (e.g. storage full). */
    set<T>(key: string, value: T): boolean {
        try {
            sys.localStorage.setItem(PREFIX + key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error(`[Storage] Could not save "${key}".`, e);
            return false;
        }
    }

    has(key: string): boolean {
        const raw = sys.localStorage.getItem(PREFIX + key);
        return raw !== null && raw !== undefined;
    }

    remove(key: string): void {
        sys.localStorage.removeItem(PREFIX + key);
    }

    /** A store whose keys all live under `<namespace>.` (used for each game). */
    scope(namespace: string): KeyValueStore {
        return new ScopedStore(this, namespace.endsWith('.') ? namespace : namespace + '.');
    }

    /** Remove every key that starts with `prefix` (e.g. "progress." or "game."). */
    removePrefix(prefix: string): void {
        const keys: string[] = [];
        for (let i = 0; i < sys.localStorage.length; i++) {
            const k = sys.localStorage.key(i);
            if (k && k.startsWith(PREFIX + prefix)) keys.push(k);
        }
        keys.forEach((k) => sys.localStorage.removeItem(k));
    }

    /** Remove every app key (prefix `mmg.`, kept from the old name MixMapG; used by "Delete account"). Other apps' keys are untouched. */
    clearAll(): void {
        const keys: string[] = [];
        for (let i = 0; i < sys.localStorage.length; i++) {
            const k = sys.localStorage.key(i);
            if (k && k.startsWith(PREFIX)) keys.push(k);
        }
        keys.forEach((k) => sys.localStorage.removeItem(k));
    }

    /** Call once at startup, before anything else reads data. */
    migrate(): void {
        const current = this.get<number>(SCHEMA_KEY, 0);
        if (current === STORAGE_SCHEMA_VERSION) return;
        // Future migrations go here, e.g. if (current < 2) { ...convert old data... }
        this.set(SCHEMA_KEY, STORAGE_SCHEMA_VERSION);
    }
}

/** Shared instance used by all Core services. */
export const storage = new StorageService();
