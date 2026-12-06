import { _decorator, Component, Label, Node } from 'cc';
import { storage } from '../services/StorageService';
import { i18n } from '../services/I18nService';
import { GAME_CATALOG, validateCatalog } from '../catalog/GameCatalog';
const { ccclass, property } = _decorator;

/**
 * DEV ONLY – checks step 1 (storage, i18n, catalog) and prints the result on screen.
 * Tap anywhere on the node to switch language. Delete this scene when Core is real.
 */
@ccclass('CoreSelfTest')
export class CoreSelfTest extends Component {
    @property(Label)
    output: Label | null = null;

    start(): void {
        storage.migrate();
        i18n.init();
        this.node.on(Node.EventType.TOUCH_END, this.toggleLanguage, this);
        this.render();
    }

    onDestroy(): void {
        this.node.off(Node.EventType.TOUCH_END, this.toggleLanguage, this);
    }

    private toggleLanguage(): void {
        i18n.setLanguage(i18n.lang === 'vi' ? 'en' : 'vi');
        this.render();
    }

    private render(): void {
        const lines: string[] = [];

        // 1. Storage round-trip + open counter (survives reload)
        const opens = storage.get<number>('dev.opens', 0) + 1;
        storage.set('dev.opens', opens);
        const sample = { a: 1, list: [1, 2, 3] };
        storage.set('dev.sample', sample);
        const back = storage.get<typeof sample | null>('dev.sample', null);
        const storageOk = back !== null && back.a === 1 && back.list.length === 3;
        lines.push(`Storage: ${storageOk ? 'OK' : 'FAIL'}  (opened ${opens}x)`);

        // 2. i18n
        lines.push(`Language: ${i18n.lang}  (tap to switch)`);
        lines.push(`  ${i18n.t('app.tagline')}`);
        lines.push(`  ${i18n.t('unlock.needScore', { points: 12, game: i18n.t('game.name', { n: 2 }) })}`);
        lines.push(`  ${i18n.t('confirm.abandon.body')}`);

        // 3. Catalog
        const problems = validateCatalog();
        lines.push(`Catalog: ${GAME_CATALOG.length} games, ${problems.length === 0 ? 'OK' : 'FAIL'}`);
        problems.forEach((p) => lines.push(`  ! ${p}`));
        GAME_CATALOG.forEach((g) => {
            const rule = g.unlock.kind === 'always' ? 'always'
                : g.unlock.kind === 'score' ? `${g.unlock.minScore}pts in ${g.unlock.fromGameId}`
                : `${g.unlock.minScore}pts or top ${g.unlock.topPercent}% in ${g.unlock.fromGameId}`;
            lines.push(`  ${g.order}. ${g.name[i18n.lang]} (${g.orientation}) – ${rule}`);
        });

        const text = lines.join('\n');
        console.log('[CoreSelfTest]\n' + text);
        if (this.output) this.output.string = text;
    }
}
