import { resources, TTFFont } from 'cc';

/**
 * Core fonts (SIL Open Font License, files in assets/resources/fonts):
 * - display: Baloo 2 ExtraBold – titles, buttons, numbers
 * - body:    Nunito Bold      – body text
 * Static instances subset to Latin + Vietnamese. Labels fall back to Arial until loaded.
 */
export class FontService {
    display: TTFFont | null = null;
    body: TTFFont | null = null;
    private loading: Promise<void> | null = null;

    load(): Promise<void> {
        if (!this.loading) {
            const one = (path: string) => new Promise<TTFFont | null>((resolve) => {
                resources.load(path, TTFFont, (err: Error | null, f: TTFFont) => {
                    if (err) { console.warn(`[Fonts] ${path} not loaded, using system font`, err); resolve(null); return; }
                    resolve(f);
                });
            });
            this.loading = Promise.all([one('fonts/Baloo2-ExtraBold'), one('fonts/Nunito-Bold')])
                .then(([d, b]) => { this.display = d; this.body = b; });
        }
        return this.loading;
    }
}

export const fonts = new FontService();
