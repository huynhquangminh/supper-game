import { _decorator, Component, Label } from 'cc';
import { i18n, I18nService, I18nParams, CORE_NS } from '../services/I18nService';
const { ccclass, property, requireComponent, menu } = _decorator;

/**
 * Put this next to a Label: type the translation key in the Inspector
 * and the text follows the current language automatically.
 * For dynamic values call `setParams({ points: 12 })` from code.
 */
@ccclass('LocalizedLabel')
@requireComponent(Label)
@menu('XomGem/LocalizedLabel')
export class LocalizedLabel extends Component {
    @property({ tooltip: 'Translation key, e.g. pause.title' })
    key = '';

    @property({ tooltip: 'Namespace: "core" for the app shell, or the game id (e.g. game-01)' })
    ns = CORE_NS;

    private _params: I18nParams | undefined;

    setKey(key: string, params?: I18nParams): void {
        this.key = key;
        this._params = params;
        this.refresh();
    }

    setParams(params: I18nParams | undefined): void {
        this._params = params;
        this.refresh();
    }

    onEnable(): void {
        i18n.events.on(I18nService.EVENT_CHANGED, this.refresh, this);
        this.refresh();
    }

    onDisable(): void {
        i18n.events.off(I18nService.EVENT_CHANGED, this.refresh, this);
    }

    refresh(): void {
        const label = this.getComponent(Label);
        if (!label || !this.key) return;
        if (!i18n.ready) i18n.init();
        label.string = i18n.t(this.key, this._params, this.ns);
    }
}
