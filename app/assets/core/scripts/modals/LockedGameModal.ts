import { Node } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, panel, label, button, modalLayer, modalCard, closeButton, progressBar, coverArt } from '../ui/UiKit';
import { i18n } from '../services/I18nService';
import { drawVideo } from '../ui/Icons';
import { progress } from '../services/ProgressService';
import { GameEntry, getGame } from '../catalog/GameCatalog';
import { ads, TRIALS_PER_DAY } from '../services/AdsService';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;

/**
 * M4 – a locked game (one of the 2 visible after the furthest open game).
 * Shows the unlock rule + the player's progress and the "watch an ad to try 1 round" button.
 * `onTrial` is given only for the 2 visible locked games (not the ones under clouds); MapScreen runs the
 * rewarded ad and opens the trial round. Max TRIALS_PER_DAY tries per game per day (counted by AdsService).
 */
export function showLockedGameModal(parent: Node, game: GameEntry, onTrial?: () => void): Node {
    const layer = modalLayer(parent, 'M4');
    const rule = game.unlock;
    const from = rule.kind !== 'always' ? getGame(rule.fromGameId) : undefined;
    const fromName = from ? from.name[i18n.lang] : '';
    const fromOpen = from ? progress.isUnlocked(from) : true;
    const hasTop = rule.kind === 'scoreOrTopPercent';
    const condH = !fromOpen ? 60 : hasTop ? 124 : 80;
    const h = (22 + 130 + 66 + 26 + condH + 20 + 54 + 34) * M;
    const face = modalCard(layer, CARD_W, h);
    closeButton(face, CARD_W, h, () => layer.destroy());

    const coverW = INNER_W - 54 * M;
    coverArt(face, coverW, 130 * M, game.color, i18n.t('locked.coverTag', { game: game.name[i18n.lang] }), game.cover).setPosition(-INNER_W / 2 + coverW / 2, at(h, 22 + 65));

    let y = 22 + 130 + 30;
    label(face, game.name[i18n.lang], { size: 26 * M, align: 'left', width: 200 * M }).node.setPosition(-INNER_W / 2 + 100 * M, at(h, y));
    const lockChip = panel(face, 'lock', { w: 110 * M, h: 30 * M, fill: CoreColors.cream, radius: 15 * M, raise: 0, border: Math.round(2.5 * M) });
    lockChip.root.setPosition(INNER_W / 2 - 55 * M, at(h, y));
    label(lockChip.face, i18n.t('locked.title'), { size: 13 * M });
    y += 36;

    if (!fromOpen) {
        label(face, i18n.t('locked.openPrevFirst', { game: fromName }), { size: 15 * M, bold: false, width: INNER_W, wrap: true }).node.setPosition(0, at(h, y + 30));
        y += condH + 26;
    } else if (rule.kind !== 'always') {
        label(face, i18n.t(hasTop ? 'locked.ruleBoth' : 'locked.ruleScore', { game: fromName }), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, y));
        y += 26;
        const card = panel(face, 'cond', { w: INNER_W, h: condH * M, fill: CoreColors.white, radius: 18 * M, raise: Math.round(3 * M) });
        card.root.setPosition(0, at(h, y + condH / 2));
        const top = condH * M / 2;
        const best = from ? progress.getBest(from.id) : 0;
        label(card.face, i18n.t('locked.reachScore', { score: rule.minScore }), { size: 15 * M, align: 'left', width: 180 * M }).node.setPosition(-INNER_W / 2 + 14 * M + 90 * M, top - 22 * M);
        label(card.face, `${best} / ${rule.minScore}`, { size: 16 * M, align: 'right', width: 110 * M }).node.setPosition(INNER_W / 2 - 14 * M - 55 * M, top - 22 * M);
        progressBar(card.face, INNER_W - 28 * M, best / rule.minScore).setPosition(0, top - 52 * M);
        if (hasTop) {
            label(card.face, i18n.t('locked.topPct', { pct: rule.topPercent }), { size: 15 * M, align: 'left', width: 180 * M }).node.setPosition(-INNER_W / 2 + 14 * M + 90 * M, top - 96 * M);
            label(card.face, i18n.t('locked.needServer'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'right', width: 110 * M }).node.setPosition(INNER_W / 2 - 14 * M - 55 * M, top - 96 * M);
        }
        y += condH + 20;
    }

    // trial button: rewarded ad -> 1 trial round (not scored, no unlocks)
    const left = ads.trialsLeft(game.id);
    if (!onTrial) {
        button(face, i18n.t('locked.trialFar'), INNER_W, CoreColors.disabled, () => undefined, drawVideo).setPosition(0, at(h, y + 27));
    } else if (left <= 0) {
        button(face, i18n.t('locked.noTrialsLeft'), INNER_W, CoreColors.disabled, () => undefined, drawVideo).setPosition(0, at(h, y + 27));
    } else {
        button(face, i18n.t('locked.watchAd'), INNER_W, CoreColors.yellow, () => { layer.destroy(); onTrial(); }, drawVideo).setPosition(0, at(h, y + 27));
    }
    const note = onTrial ? i18n.t('locked.trialLeft', { left, max: TRIALS_PER_DAY }) : i18n.t('locked.trialRule');
    label(face, note, { size: 13 * M, bold: false, color: CoreColors.muted, width: INNER_W }).node.setPosition(0, at(h, y + 70));
    return layer;
}
