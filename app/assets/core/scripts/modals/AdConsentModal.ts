import { Node } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, panel, label, button, modalLayer, modalCard, iconGraphics } from '../ui/UiKit';
import { drawShield, drawArrowRight } from '../ui/Icons';
import { i18n } from '../services/I18nService';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;

/**
 * Explanation shown right before the iPhone tracking prompt (ATT), user 2026-12-12.
 * Shown once: first launch after the name screen M1, or later if the player was offline then (AdsService.ensureConsent).
 * Apple rules: one button only ("Continue" opens the system prompt), no reward promised, must not look like the system alert.
 */
export function showAdConsentModal(parent: Node, onContinue: () => void): Node {
    const layer = modalLayer(parent, 'ATT');
    const h = 384 * M;
    const face = modalCard(layer, CARD_W, h);
    const box = panel(face, 'icon', { w: 64 * M, h: 64 * M, fill: CoreColors.green, radius: 20 * M, raise: 0 });
    box.root.setPosition(0, at(h, 54));
    const g = iconGraphics(box.face, 2.8 * M);
    g.node.setScale(1.3, 1.3, 1);
    drawShield(g);
    label(face, i18n.t('att.title'), { size: 22 * M, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 120));
    label(face, i18n.t('att.body'), { size: 15 * M, bold: false, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 216));
    let used = false;
    button(face, i18n.t('att.continue'), INNER_W, CoreColors.yellow, () => {
        if (used) return;
        used = true;
        layer.destroy();
        onContinue();
    }, drawArrowRight).setPosition(0, at(h, 330));
    return layer;
}
