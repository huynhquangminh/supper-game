import { Node } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, panel, label, button, modalLayer, modalCard, closeButton, textInput, pressable, col, iconGraphics, putGameBadge } from '../ui/UiKit';
import { drawEdit, drawCheck, drawCross } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import { player, PlayerService, Gender } from '../services/PlayerService';
import { checkName, normalizeName, NameError } from '../services/NameFilter';
import { progress } from '../services/ProgressService';
import { GAME_CATALOG } from '../catalog/GameCatalog';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const ERR_COLOR = '#C92A2A';

function nameErrorText(e: NameError): string {
    return e === 'length' ? i18n.t('name.errLength') : e === 'chars' ? i18n.t('name.errChars') : e === 'bad' ? i18n.t('name.errBad') : '';
}

/** y (card face coords) for a distance `m` mockup px below the top edge of a card of height `h`. */
const at = (h: number, m: number) => h / 2 - m * M;

/**
 * M1 – first launch: player name + optional gender. Cannot be closed until saved.
 * Calls onDone after saving.
 */
export function showNameModal(parent: Node, onDone: () => void): Node {
    const layer = modalLayer(parent, 'M1');
    const h = 460 * M;
    const face = modalCard(layer, CARD_W, h);
    const tag = PlayerService.newTag();
    let name = '';
    let gender: Gender | null = null;

    label(face, i18n.t('m1.title'), { size: 26 * M }).node.setPosition(0, at(h, 40));
    label(face, i18n.t('m1.sub'), { size: 15 * M, bold: false, color: CoreColors.muted }).node.setPosition(0, at(h, 72));
    label(face, i18n.t('m1.nameLabel'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 104));
    textInput(face, INNER_W, '', i18n.t('m1.namePlaceholder'), 16, (t) => { name = t; }, `#${tag}`).node.parent!.setPosition(0, at(h, 145));
    const hint = label(face, i18n.t('m1.nameHint'), { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W });
    hint.node.setPosition(0, at(h, 188));

    label(face, i18n.t('m1.genderLabel'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 218));
    const grid = uiNode('genders', face, INNER_W, 102 * M);
    grid.setPosition(0, at(h, 286));
    const options: [Gender, string][] = [['male', 'gender.male'], ['female', 'gender.female'], ['other', 'gender.other'], ['none', 'gender.none']];
    const drawGrid = () => {
        grid.removeAllChildren();
        const cw = (INNER_W - 10 * M) / 2, ch = 44 * M;
        options.forEach(([g, key], i) => {
            const selected = gender === g;
            const p = panel(grid, g, { w: cw, h: ch, fill: selected ? CoreColors.blue : CoreColors.white, radius: 14 * M, raise: Math.round(3 * M) });
            p.root.setPosition((i % 2 === 0 ? -1 : 1) * (cw / 2 + 5 * M), (i < 2 ? 1 : -1) * (ch / 2 + 6 * M));
            label(p.face, i18n.t(key), { size: 16 * M, width: cw - 12 * M });
            pressable(p.root, () => { gender = selected ? null : g; drawGrid(); }, p.face, 3 * M);
        });
    };
    drawGrid();
    label(face, i18n.t('m1.genderNote'), { size: 14 * M, bold: false, color: CoreColors.muted, width: INNER_W }).node.setPosition(0, at(h, 356));

    button(face, i18n.t('common.save'), INNER_W, CoreColors.yellow, () => {
        const err = checkName(name);
        if (err) {
            hint.string = nameErrorText(err);
            hint.color = col(ERR_COLOR);
            return;
        }
        player.create(normalizeName(name), gender, tag);
        // TODO(E): ask for push-notification permission here (native only).
        layer.destroy();
        onDone();
    }, drawCheck).setPosition(0, at(h, 410));
    return layer;
}

/** M10 – rename (keeps the 4-digit tag). Offline for now; synced with the server later (group E). */
export function showRenameModal(parent: Node, onDone: () => void): Node {
    const layer = modalLayer(parent, 'M10');
    const h = 250 * M;
    const face = modalCard(layer, CARD_W, h);
    const p = player.profile;
    let name = p?.name ?? '';
    label(face, i18n.t('rename.title'), { size: 26 * M }).node.setPosition(0, at(h, 40));
    label(face, i18n.t('rename.label'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 74));
    textInput(face, INNER_W, name, i18n.t('m1.namePlaceholder'), 16, (t) => { name = t; }, `#${p?.tag ?? ''}`).node.parent!.setPosition(0, at(h, 114));
    const hint = label(face, i18n.t('rename.hint'), { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W });
    hint.node.setPosition(0, at(h, 156));
    const bw = (INNER_W - 12 * M) / 2;
    button(face, i18n.t('common.cancel'), bw, CoreColors.white, () => layer.destroy(), drawCross).setPosition(-bw / 2 - 6 * M, at(h, 202));
    button(face, i18n.t('common.save'), bw, CoreColors.yellow, () => {
        const err = checkName(name);
        if (err) { hint.string = nameErrorText(err); hint.color = col(ERR_COLOR); return; }
        player.rename(normalizeName(name));
        layer.destroy();
        onDone();
    }, drawCheck).setPosition(bw / 2 + 6 * M, at(h, 202));
    return layer;
}

/** M11 – profile: avatar, name#tag, rename, best score per unlocked game. */
export function showProfileModal(parent: Node, onChanged: () => void): Node {
    const layer = modalLayer(parent, 'M11');
    const opened = GAME_CATALOG.filter((g) => progress.isUnlocked(g));
    const h = (250 + opened.length * 44 + 20) * M;
    const face = modalCard(layer, CARD_W, h);
    closeButton(face, CARD_W, h, () => layer.destroy());

    const av = panel(face, 'avatar', { w: 96 * M, h: 96 * M, circle: true, fill: CoreColors.pink, raise: Math.round(5 * M), border: Math.round(4 * M) });
    av.root.setPosition(0, at(h, 74));
    label(av.face, player.initial(), { size: 46 * M });

    const p = player.profile;
    const nameRow = uiNode('name', face, INNER_W, 40 * M);
    nameRow.setPosition(0, at(h, 148));
    const nameText = `${p?.name ?? ''}#${p?.tag ?? ''}`;
    label(nameRow, nameText, { size: 24 * M, width: INNER_W - 60 * M }).node.setPosition(-24 * M, 0);
    const edit = panel(nameRow, 'edit', { w: 40 * M, h: 40 * M, fill: CoreColors.white, radius: 12 * M, raise: Math.round(3 * M) });
    edit.root.setPosition(INNER_W / 2 - 20 * M, 0);
    drawEdit(iconGraphics(edit.face, 2.4 * M));
    pressable(edit.root, () => { layer.destroy(); showRenameModal(parent, () => { onChanged(); showProfileModal(parent, onChanged); }); }, edit.face, 3 * M);

    const chipP = panel(face, 'count', { w: 160 * M, h: 30 * M, fill: CoreColors.green, radius: 15 * M, raise: 0, border: Math.round(2.5 * M) });
    chipP.root.setPosition(0, at(h, 186));
    label(chipP.face, i18n.t('profile.openCount', { n: opened.length }), { size: 13 * M });

    label(face, i18n.t('profile.best'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 222));
    opened.forEach((g, i) => {
        const y = at(h, 252 + i * 44);
        const sq = panel(face, g.id, { w: 36 * M, h: 36 * M, fill: g.color, radius: 10 * M, raise: 0, border: Math.round(2.5 * M) });
        sq.root.setPosition(-INNER_W / 2 + 18 * M, y);
        putGameBadge(sq.face, g, 36 * M, 18 * M);   // game icon (order number if none)
        label(face, g.name[i18n.lang], { size: 16 * M, bold: false, align: 'left', width: 180 * M }).node.setPosition(-INNER_W / 2 + 48 * M + 90 * M, y);
        const best = progress.getBest(g.id);
        label(face, best > 0 ? String(best) : i18n.t('profile.notPlayed'), { size: 18 * M, align: 'right', width: 120 * M }).node.setPosition(INNER_W / 2 - 60 * M, y);
    });
    return layer;
}
