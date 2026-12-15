import { Node } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, panel, label, button, modalLayer, modalCard, iconGraphics, closeButton } from '../ui/UiKit';
import { drawWifiOff, drawCheck } from '../ui/Icons';
import { i18n } from '../services/I18nService';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;

/**
 * M13 – offline notice (user 2026-12-15). Shown at most once per app session, the first time the street is idle
 * while the device is offline: unlocked games can still be played; new games only unlock with the network
 * (a score reached offline is kept and the game opens as soon as the device is back online).
 */
export function showOfflineModal(parent: Node, onClose: () => void): Node {
    const layer = modalLayer(parent, 'M13');
    const h = 360 * M;
    const face = modalCard(layer, CARD_W, h);
    let closed = false;
    const close = () => { if (closed) return; closed = true; layer.destroy(); onClose(); };
    closeButton(face, CARD_W, h, close);
    const box = panel(face, 'icon', { w: 64 * M, h: 64 * M, fill: CoreColors.orange, radius: 20 * M, raise: 0 });
    box.root.setPosition(0, at(h, 54));
    const g = iconGraphics(box.face, 2.8 * M);
    g.node.setScale(1.3, 1.3, 1);
    drawWifiOff(g);
    label(face, i18n.t('m13.title'), { size: 26 * M, width: INNER_W }).node.setPosition(0, at(h, 116));
    label(face, i18n.t('m13.body1'), { size: 15 * M, bold: false, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 160));
    label(face, i18n.t('m13.body2'), { size: 15 * M, bold: false, width: INNER_W, wrap: true, color: CoreColors.muted }).node.setPosition(0, at(h, 218));
    button(face, i18n.t('m13.ok'), INNER_W, CoreColors.yellow, close, drawCheck).setPosition(0, at(h, 300));
    return layer;
}
