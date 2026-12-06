import { EventTarget, sys } from 'cc';
import { storage, CoreKeys } from './StorageService';
import { CORE_STRINGS_VI } from '../i18n/strings/core.vi';
import { CORE_STRINGS_EN } from '../i18n/strings/core.en';

/**
 * Translation service (VI/EN).
 * - Strings live in tables grouped by namespace: "core" for the app shell,
 *   and one namespace per game (e.g. "game-01"), registered by that game when it loads.
 * - Placeholders: "Còn {points} điểm" + { points: 12 } -> "Còn 12 điểm".
 * - Default language follows the device (Vietnamese device -> vi, anything else -> en);
 *   a choice made in Settings is saved and wins from then on.
 */
export type Lang = 'vi' | 'en';
export const SUPPORTED_LANGS: readonly Lang[] = ['vi', 'en'];
export type StringTable = Record<string, string>;
export type LangTables = Record<Lang, StringTable>;
export type I18nParams = Record<string, string | number>;

export const CORE_NS = 'core';

function isLang(v: unknown): v is Lang {
    return v === 'vi' || v === 'en';
}

export class I18nService {
    /** Fired with the new Lang whenever the language changes. */
    static readonly EVENT_CHANGED = 'language-changed';
    readonly events = new EventTarget();

    private _lang: Lang = 'vi';
    private _tables = new Map<string, LangTables>();
    private _ready = false;

    get lang(): Lang { return this._lang; }
    get ready(): boolean { return this._ready; }

    /** Call once at startup (after storage.migrate()). Safe to call twice. */
    init(): void {
        if (this._ready) return;
        this.register(CORE_NS, { vi: CORE_STRINGS_VI, en: CORE_STRINGS_EN });
        const saved = storage.get<unknown>(CoreKeys.language, null);
        this._lang = isLang(saved) ? saved : I18nService.detectDeviceLang();
        this._ready = true;
    }

    static detectDeviceLang(): Lang {
        const code = (sys.languageCode || '').toLowerCase();
        return code.startsWith('vi') ? 'vi' : 'en';
    }

    /** Add (or replace) a namespace's tables. Games call this through GameHost. */
    register(ns: string, tables: LangTables): void {
        this._tables.set(ns, tables);
    }

    unregister(ns: string): void {
        if (ns !== CORE_NS) this._tables.delete(ns);
    }

    setLanguage(lang: Lang): void {
        if (lang === this._lang) return;
        this._lang = lang;
        storage.set(CoreKeys.language, lang);
        this.events.emit(I18nService.EVENT_CHANGED, lang);
    }

    /**
     * Translate `key` in namespace `ns`.
     * Missing in the current language -> falls back to the other language, then to the key itself
     * (so a missing string is visible on screen instead of an empty label).
     */
    t(key: string, params?: I18nParams, ns: string = CORE_NS): string {
        const tables = this._tables.get(ns);
        let text: string | undefined = tables?.[this._lang]?.[key];
        if (text === undefined) {
            const other: Lang = this._lang === 'vi' ? 'en' : 'vi';
            text = tables?.[other]?.[key];
            console.warn(`[I18n] Missing "${ns}:${key}" for ${this._lang}`);
        }
        if (text === undefined) return key;
        if (!params) return text;
        return text.replace(/\{(\w+)\}/g, (m, name: string) =>
            Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m);
    }
}

/** Shared instance used across Core. */
export const i18n = new I18nService();
