import { Node, sys } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, panel, label, button, modalLayer, modalCard, iconGraphics, toast } from '../ui/UiKit';
import { drawDownload, drawCross } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import { APP_VERSION } from '../config/AppConfig';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;

/**
 * M12 – app update (store updates only, no hot update).
 * forced   = app older than the minimum version: cannot be closed.
 * optional = a newer version exists: "Update" / "Later".
 * The version comes from the App Store lookup (StoreVersionService, user 2026-12-05); "Update" opens the store page.
 */
export function showUpdateModal(parent: Node, screenBottomY: number, forced: boolean, latest: string, onClose?: () => void, storeUrl = ''): Node {
    const layer = modalLayer(parent, 'M12');
    const h = (forced ? 330 : 398) * M;
    const face = modalCard(layer, CARD_W, h);
    const box = panel(face, 'icon', { w: 64 * M, h: 64 * M, fill: CoreColors.blue, radius: 20 * M, raise: 0 });
    box.root.setPosition(0, at(h, 54));
    const g = iconGraphics(box.face, 2.8 * M);
    g.node.setScale(1.3, 1.3, 1);
    drawDownload(g);
    label(face, i18n.t(forced ? 'm12.forcedTitle' : 'm12.optionalTitle'), { size: 26 * M, width: INNER_W }).node.setPosition(0, at(h, 116));
    label(face, i18n.t(forced ? 'm12.forcedBody' : 'm12.optionalBody'), { size: 15 * M, bold: false, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 156));
    const verText = `${APP_VERSION} → ${latest}`;
    const chip = panel(face, 'ver', { w: verText.length * 14 * M * 0.6 + 30 * M, h: 32 * M, fill: CoreColors.cream, radius: 16 * M, raise: 0, border: Math.round(2.5 * M) });
    chip.root.setPosition(0, at(h, 200));
    label(chip.face, verText, { size: 14 * M });
    button(face, i18n.t('m12.update'), INNER_W, CoreColors.blue, () => { if (storeUrl) sys.openURL(storeUrl); else toast(parent, i18n.t('m12.openStore'), screenBottomY); }, drawDownload)
        .setPosition(0, at(h, 262));
    if (!forced) {
        button(face, i18n.t('m12.later'), INNER_W, CoreColors.white, () => { layer.destroy(); onClose?.(); }, drawCross)
            .setPosition(0, at(h, 330));
    }
    return layer;
}
