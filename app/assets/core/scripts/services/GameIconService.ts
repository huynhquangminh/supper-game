import { resources, ImageAsset, SpriteFrame } from 'cc';

/**
 * Game icons and covers for Core screens (map node, loading screen S5, locked-game modal M4...).
 * They must be usable BEFORE a game's bundle is loaded, so they live in Core's `resources` bundle:
 *   assets/resources/catalog/<game-id>/icon.png   -> GameEntry.icon  = 'catalog/<game-id>/icon'  (transparent square, sits on the game-colour circle)
 *   assets/resources/catalog/<game-id>/cover.png  -> GameEntry.cover = 'catalog/<game-id>/cover' (3:2, centre-cropped where needed)
 */
export class GameIconService {
    private cache = new Map<string, SpriteFrame | null>();
    private pending = new Map<string, Promise<SpriteFrame | null>>();

    /** Already loaded icon (or undefined if not loaded yet). */
    cached(path: string): SpriteFrame | null | undefined { return this.cache.get(path); }

    load(path: string): Promise<SpriteFrame | null> {
        if (this.cache.has(path)) return Promise.resolve(this.cache.get(path) ?? null);
        let p = this.pending.get(path);
        if (!p) {
            p = new Promise<SpriteFrame | null>((resolve) => {
                resources.load(path, ImageAsset, (err: Error | null, img: ImageAsset) => {
                    const f = err ? null : SpriteFrame.createWithImage(img);
                    if (err) console.warn(`[GameIcon] ${path} not loaded`, err);
                    this.cache.set(path, f);
                    this.pending.delete(path);
                    resolve(f);
                });
            });
            this.pending.set(path, p);
        }
        return p;
    }
}

export const gameIcons = new GameIconService();
