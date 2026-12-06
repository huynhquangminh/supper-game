import { EventTarget } from 'cc';
import { storage } from './StorageService';

/**
 * Local player identity (M1 / M10 / M11). Works offline.
 * The 4-digit tag is made on the device for now; the server will confirm or reassign it
 * when the anonymous Supabase account is created (group E).
 */
export type Gender = 'male' | 'female' | 'other' | 'none';

export interface PlayerProfile {
    name: string;
    tag: string;            // "4821"
    gender: Gender | null;  // null = not answered
    createdAt: number;
}

const KEY = 'player.profile';
const FIGURE_KEY = 'player.figure';

export class PlayerService {
    static readonly EVENT_CHANGED = 'player-changed';
    readonly events = new EventTarget();

    get profile(): PlayerProfile | null { return storage.get<PlayerProfile | null>(KEY, null); }

    hasProfile(): boolean { return this.profile !== null; }

    static newTag(): string {
        return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    }

    create(name: string, gender: Gender | null, tag: string): void {
        storage.set<PlayerProfile>(KEY, { name, tag, gender, createdAt: Date.now() });
        this.events.emit(PlayerService.EVENT_CHANGED);
    }

    rename(name: string): void {
        const p = this.profile;
        if (!p) return;
        storage.set<PlayerProfile>(KEY, { ...p, name });
        this.events.emit(PlayerService.EVENT_CHANGED);
    }

    /** "Minh#4821" (or "" before M1). */
    displayName(): string {
        const p = this.profile;
        return p ? `${p.name}#${p.tag}` : '';
    }

    /** Up to `max` characters of the name (street avatar name tag). */
    shortName(max = 3): string {
        const p = this.profile;
        return p ? [...p.name.trim()].slice(0, max).join('') || '?' : '?';
    }

    /**
     * Street figure (user, 2026-11-22): style A or C, picked at random ONCE and kept on the device;
     * female figure only when gender = 'female' (male / other / none / not answered → male).
     */
    figure(): { style: 'A' | 'C'; gender: 'm' | 'f' } {
        let style = storage.get<string | null>(FIGURE_KEY, null);
        if (style !== 'A' && style !== 'C') {
            style = Math.random() < 0.5 ? 'A' : 'C';
            storage.set(FIGURE_KEY, style);
        }
        return { style: style as 'A' | 'C', gender: this.profile?.gender === 'female' ? 'f' : 'm' };
    }

    /** First letter for the avatar. */
    initial(): string {
        const p = this.profile;
        return p ? [...p.name.trim()][0]?.toUpperCase() ?? '?' : '?';
    }
}

export const player = new PlayerService();
