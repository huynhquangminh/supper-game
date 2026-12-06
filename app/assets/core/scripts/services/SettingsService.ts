import { EventTarget } from 'cc';
import { storage, CoreKeys } from './StorageService';
import { DEV_TOOLS_ENABLED } from '../config/AppConfig';

/** Sound settings (Music / Sound effects), saved on the device. Language lives in I18nService. */
export class SettingsService {
    static readonly EVENT_AUDIO_CHANGED = 'audio-changed';
    readonly events = new EventTarget();

    get music(): boolean { return storage.get<boolean>(CoreKeys.music, true); }
    get sfx(): boolean { return storage.get<boolean>(CoreKeys.sfx, true); }

    /** Developer mode: the player cannot lose in any game. Always false when DEV_TOOLS_ENABLED is off (release). */
    get devMode(): boolean { return DEV_TOOLS_ENABLED && storage.get<boolean>(CoreKeys.devMode, false); }

    setDevMode(on: boolean): void {
        if (!DEV_TOOLS_ENABLED) return;
        storage.set(CoreKeys.devMode, on);
    }

    setMusic(on: boolean): void {
        storage.set(CoreKeys.music, on);
        this.events.emit(SettingsService.EVENT_AUDIO_CHANGED);
    }

    setSfx(on: boolean): void {
        storage.set(CoreKeys.sfx, on);
        this.events.emit(SettingsService.EVENT_AUDIO_CHANGED);
    }
}

export const settings = new SettingsService();
