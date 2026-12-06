import { Node, Graphics } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, panel, label, button, modalLayer, modalCard, closeButton, textInput, iconGraphics, col, toast } from '../ui/UiKit';
import { drawShield, drawLink, drawTrash, drawCross, drawArrowRight, drawAlert } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import { player } from '../services/PlayerService';
import { storage } from '../services/StorageService';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;
const RED_TEXT = '#C92A2A';

function iconBox(face: Node, h: number, fill: string, draw: (g: Graphics) => void, m: number): void {
    const box = panel(face, 'icon', { w: 56 * M, h: 56 * M, fill, radius: 16 * M, raise: 0 });
    box.root.setPosition(-INNER_W / 2 + 28 * M, at(h, m));
    const g = iconGraphics(box.face, 2.8 * M);
    g.node.setScale(1.15, 1.15, 1);
    draw(g);
}

/**
 * M8 – Save progress: link the anonymous account to Apple / Google (keeps the same user id).
 * LAYOUT ONLY for now: the sign-in buttons need the native SDKs + Supabase (group E).
 * The real buttons must use Apple's / Google's official button artwork.
 */
export function showLinkAccountModal(parent: Node, screenBottomY: number): Node {
    const layer = modalLayer(parent, 'M8');
    const h = 382 * M;
    const face = modalCard(layer, CARD_W, h);
    closeButton(face, CARD_W, h, () => layer.destroy());
    iconBox(face, h, CoreColors.green, drawShield, 50);
    label(face, i18n.t('settings.saveProgress'), { size: 26 * M, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 106));
    label(face, i18n.t('m8.body'), { size: 15 * M, bold: false, align: 'left', width: INNER_W, wrap: true }).node.setPosition(0, at(h, 146));
    const soon = () => toast(parent, i18n.t('common.soon'), screenBottomY);
    button(face, i18n.t('m8.apple'), INNER_W, CoreColors.ink, soon, drawLink, CoreColors.white).setPosition(0, at(h, 214));
    button(face, i18n.t('m8.google'), INNER_W, CoreColors.white, soon, drawLink).setPosition(0, at(h, 282));
    label(face, i18n.t('m8.keep', { name: player.displayName() }), { size: 14 * M, bold: false, color: CoreColors.muted, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 344));
    return layer;
}

/**
 * M9 – Delete account, 2 steps (store rule: in-app account deletion is required).
 * Step 1 explains what is lost; step 2 asks to type a word.
 * For now only the DEVICE data is wiped (no server yet – group E deletes the Supabase account too).
 */
export function showDeleteAccountModal(parent: Node, screenBottomY: number, onDeleted: () => void): Node {
    const layer = modalLayer(parent, 'M9');
    const step1 = () => {
        layer.removeAllChildren();
        const h = 410 * M;
        const face = modalCard(layer, CARD_W, h);
        closeButton(face, CARD_W, h, () => layer.destroy());
        stepChip(face, h, 1);
        iconBox(face, h, CoreColors.red, drawTrash, 94);
        label(face, i18n.t('m9.title'), { size: 26 * M, color: RED_TEXT, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 148));
        label(face, i18n.t('m9.body'), { size: 15 * M, bold: false, align: 'left', width: INNER_W, wrap: true }).node.setPosition(0, at(h, 186));
        const items = [i18n.t('m9.item1', { name: player.displayName() }), i18n.t('m9.item2'), i18n.t('m9.item3')];
        items.forEach((t, i) => label(face, `•  ${t}`, { size: 15 * M, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 226 + i * 28)));
        label(face, i18n.t('m9.irreversible'), { size: 15 * M, color: RED_TEXT, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 316));
        const bw = (INNER_W - 12 * M) / 2;
        button(face, i18n.t('common.cancel'), bw, CoreColors.white, () => layer.destroy(), drawCross).setPosition(-bw / 2 - 6 * M, at(h, 368));
        button(face, i18n.t('m9.next'), bw, CoreColors.red, step2, drawArrowRight).setPosition(bw / 2 + 6 * M, at(h, 368));
    };
    const step2 = () => {
        layer.removeAllChildren();
        const h = 330 * M;
        const face = modalCard(layer, CARD_W, h);
        closeButton(face, CARD_W, h, () => layer.destroy());
        stepChip(face, h, 2);
        iconBox(face, h, CoreColors.yellow, drawAlert, 94);
        label(face, i18n.t('m9.title'), { size: 26 * M, color: RED_TEXT, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 148));
        const word = i18n.t('m9.word');
        const hint = label(face, i18n.t('m9.typeLabel', { word }), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W });
        hint.node.setPosition(0, at(h, 182));
        let typed = '';
        textInput(face, INNER_W, '', word, 12, (t) => { typed = t; }).node.parent!.setPosition(0, at(h, 222));
        const bw = (INNER_W - 12 * M) / 2;
        button(face, i18n.t('common.cancel'), bw, CoreColors.white, () => layer.destroy(), drawCross).setPosition(-bw / 2 - 6 * M, at(h, 290));
        button(face, i18n.t('m9.delete'), bw, CoreColors.red, () => {
            if (typed.trim().toUpperCase() !== word.toUpperCase()) {
                hint.string = i18n.t('m9.typeError', { word });
                hint.color = col(RED_TEXT);
                return;
            }
            // TODO(E): delete the Supabase account first (needs network), then wipe the device.
            storage.clearAll();
            storage.migrate();
            layer.destroy();
            toast(parent, i18n.t('m9.done'), screenBottomY);
            onDeleted();
        }, drawTrash).setPosition(bw / 2 + 6 * M, at(h, 290));
    };
    step1();
    return layer;
}

function stepChip(face: Node, h: number, n: number): void {
    const c = panel(face, 'step', { w: 96 * M, h: 30 * M, fill: CoreColors.cream, radius: 15 * M, raise: 0, border: Math.round(2.5 * M) });
    c.root.setPosition(-INNER_W / 2 + 48 * M, at(h, 38));
    label(c.face, i18n.t('m9.step', { n }), { size: 13 * M });
}

