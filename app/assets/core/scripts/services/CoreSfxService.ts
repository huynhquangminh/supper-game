import { Node, AudioClip, AudioSource, resources } from 'cc';
import { settings } from './SettingsService';

/**
 * Core sound effects (splash, map, button clicks). Games play their own sounds (GAMEHOST.md).
 * Files live in assets/resources/audio/ (made by art-src/core/sfx.py).
 * Respects the "Sound effects" switch in Settings (M3).
 *
 * Browser preview: browsers keep audio silent until the first click/tap on the page,
 * so a sound at the very start (splash) may be silent there. On a phone it plays.
 */
export type CoreSound = 'pop1' | 'pop2' | 'pop3' | 'pop4' | 'pop5' | 'pop6' | 'pop7' | 'pop8' | 'cloudOpen' | 'stepA' | 'stepB' | 'click' | 'shopOpen' | 'typeA' | 'typeB' | 'typeC' | 'nameDone' | 'callA' | 'callB';

const FILES: Record<CoreSound, string> = {
    cloudOpen: 'audio/cloud_open',
    stepA: 'audio/step_a',
    stepB: 'audio/step_b',
    click: 'audio/click',      // every Core button (pressable, toggles) – 2026-11-22
    typeA: 'audio/type_a',       // S5 loading: one tick per letter of the game name – 2026-11-22
    typeB: 'audio/type_b',
    typeC: 'audio/type_c',
    nameDone: 'audio/name_done', // S5 / S1: loading bar reaches 100 %
    // S1 splash: one rising "bụp" per letter of the app name – 2026-11-22
    pop1: 'audio/pop_1', pop2: 'audio/pop_2', pop3: 'audio/pop_3', pop4: 'audio/pop_4',
    pop5: 'audio/pop_5', pop6: 'audio/pop_6', pop7: 'audio/pop_7', pop8: 'audio/pop_8',
    shopOpen: 'audio/shop_open', // XómGem: a stall unlocks, "Mở cửa rồi, xin mời vào!" – 2026-11-22
    callA: 'audio/call_a',       // street bubble "Lâu quá chưa ghé!": the keeper calls "yoo-hoo" – 2026-12-26
    callB: 'audio/call_b',
};

export class CoreSfxService {
    private source: AudioSource | null = null;
    private readonly clips = new Map<CoreSound, AudioClip>();

    /** Attach the player to a node that lives as long as the app (MapScreen's Canvas). */
    init(host: Node): void {
        if (this.source && this.source.isValid) return;
        this.source = host.getComponent(AudioSource) ?? host.addComponent(AudioSource);
    }

    /** Load every Core sound in the background (call once at start-up). */
    preload(): void {
        (Object.keys(FILES) as CoreSound[]).forEach((name) => this.load(name));
    }

    play(name: CoreSound, volume = 1): void {
        if (!settings.sfx || !this.source || !this.source.isValid) return;
        const clip = this.clips.get(name);
        if (clip) this.source.playOneShot(clip, volume);
        else this.load(name, () => this.play(name, volume));
    }

    private stepToggle = false;

    /** One footstep; alternates two pitches so walking does not sound mechanical. */
    footstep(volume = 0.7): void {
        this.stepToggle = !this.stepToggle;
        this.play(this.stepToggle ? 'stepA' : 'stepB', volume);
    }

    private callToggle = false;

    /** Stall keeper calling a customer who has not come for days; alternates two pitches. */
    keeperCall(volume = 0.7): void {
        this.callToggle = !this.callToggle;
        this.play(this.callToggle ? 'callA' : 'callB', volume);
    }

    /** Splash letter i (0-based): notes rise along a pentatonic scale, the last ones repeat the top note. */
    pop(i: number, volume = 0.8): void {
        this.play(`pop${Math.min(8, i + 1)}` as CoreSound, volume);
    }

    private lastType = -1;

    /** One typing tick; picks one of three pitches (never the same twice in a row). */
    typeTick(volume = 0.6): void {
        let k = Math.floor(Math.random() * 3);
        if (k === this.lastType) k = (k + 1) % 3;
        this.lastType = k;
        this.play((['typeA', 'typeB', 'typeC'] as CoreSound[])[k], volume);
    }

    private load(name: CoreSound, then?: () => void): void {
        if (this.clips.has(name)) { then?.(); return; }
        resources.load(FILES[name], AudioClip, (err: Error | null, clip: AudioClip) => {
            if (err || !clip) { console.warn(`[CoreSfx] cannot load ${FILES[name]}`, err); return; }
            this.clips.set(name, clip);
            then?.();
        });
    }
}

export const coreSfx = new CoreSfxService();
