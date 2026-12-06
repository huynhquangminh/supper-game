import { storage } from './StorageService';

/**
 * Real notifications kept on the device (user 2026-12-05: the sample notifications are gone; a notification is
 * added every time a new game is unlocked). Stored under "progress." so `?reset` / reset progress wipes them too.
 * Texts are not stored: the screen builds them from `kind` + `gameId` in the current language.
 * Later (backend): synced rounds, top %, new games… can be added as new kinds.
 */
export type NotifKind = 'unlocked' | 'top10' | 'synced' | 'resetSoon' | 'newGame' | 'newBest';

export interface Notif {
    id: number;
    kind: NotifKind;
    gameId: string;
    /** Date.now() when it was added */
    at: number;
    read: boolean;
}

const KEY = 'progress.notifications';
const MAX = 30;

export class NotificationService {
    /** Newest first. */
    list(): Notif[] {
        return storage.get<Notif[]>(KEY, []);
    }

    add(kind: NotifKind, gameId: string): void {
        const all = this.list();
        const id = all.reduce((m, n) => Math.max(m, n.id), 0) + 1;
        all.unshift({ id, kind, gameId, at: Date.now(), read: false });
        storage.set(KEY, all.slice(0, MAX));
    }

    unreadCount(): number {
        return this.list().filter((n) => !n.read).length;
    }

    markAllRead(): void {
        storage.set(KEY, this.list().map((n) => ({ ...n, read: true })));
    }

    clear(): void {
        storage.remove(KEY);
    }
}

export const notifications = new NotificationService();
