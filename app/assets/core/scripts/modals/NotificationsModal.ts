import { Node, Graphics } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, panel, label, button, modalLayer, modalCard, closeButton, iconGraphics, col } from '../ui/UiKit';
import { drawLock, drawTrophy, drawSync, drawClock, drawSparkle, drawStar, drawCheck } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import { notifications, NotifKind } from '../services/NotificationService';
import { getGame } from '../catalog/GameCatalog';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;

const STYLE: Record<NotifKind, [string, (g: Graphics) => void]> = {
    unlocked: [CoreColors.orange, (g) => drawLock(g, 0.9)],
    top10: [CoreColors.yellow, drawTrophy],
    synced: [CoreColors.blue, drawSync],
    resetSoon: [CoreColors.purple, drawClock],
    newGame: [CoreColors.pink, drawSparkle],
    newBest: [CoreColors.green, drawStar],
};

function timeAgo(at: number): string {
    const min = Math.max(0, Math.floor((Date.now() - at) / 60000));
    if (min < 1) return i18n.t('time.justNow');
    if (min < 60) return i18n.t('time.minutes', { n: min });
    if (min < 24 * 60) return i18n.t('time.hours', { n: Math.floor(min / 60) });
    const d = Math.floor(min / (24 * 60));
    return d === 1 ? i18n.t('time.yesterday') : i18n.t('time.days', { n: d });
}

/**
 * M2 – notifications kept on the device (user 2026-12-05: sample data removed; a notification for every newly
 * unlocked game). Latest 10. `onChanged` refreshes the bell badge.
 */
export function showNotificationsModal(parent: Node, onChanged: () => void): Node {
    const layer = modalLayer(parent, 'M2');
    const items = notifications.list().slice(0, 10).map((n) => {
        const g = getGame(n.gameId);
        return { kind: n.kind, key: `notif.${n.kind}`, params: { game: g ? g.name[i18n.lang] : n.gameId }, at: n.at, unread: !n.read };
    });
    const empty = items.length === 0;
    const rowH = 60;
    const listH = empty ? 70 : items.length * rowH;
    const h = (100 + listH + 20 + (empty ? 0 : 54) + 26) * M;
    const face = modalCard(layer, CARD_W, h);
    closeButton(face, CARD_W, h, () => layer.destroy());
    label(face, i18n.t('notif.title'), { size: 26 * M, align: 'left', width: INNER_W - 60 * M }).node.setPosition(-30 * M, at(h, 40));
    label(face, i18n.t('notif.sub'), { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 70));

    items.forEach((it, i) => {
        const cy = at(h, 100 + i * rowH + rowH / 2);
        const row = uiNode('notif', face, INNER_W, rowH * M);
        row.setPosition(0, cy);
        const [fill, draw] = STYLE[it.kind];
        const ic = panel(row, 'ico', { w: 40 * M, h: 40 * M, fill, radius: 12 * M, raise: 0, border: Math.round(2.5 * M) });
        ic.root.setPosition(-INNER_W / 2 + 20 * M, 0);
        draw(iconGraphics(ic.face, 2.4 * M));
        const textW = INNER_W - 52 * M - 26 * M;
        const tx = -INNER_W / 2 + 52 * M + textW / 2;
        label(row, i18n.t(it.key, it.params), { size: 15 * M, bold: it.unread, align: 'left', width: textW }).node.setPosition(tx, 10 * M);
        label(row, timeAgo(it.at), { size: 13 * M, bold: false, color: CoreColors.muted, align: 'left', width: textW }).node.setPosition(tx, -12 * M);
        if (it.unread) {
            const dot = uiNode('dot', row).addComponent(Graphics);
            dot.fillColor = col(CoreColors.badge); dot.lineWidth = 2 * M; dot.strokeColor = col(CoreColors.ink);
            dot.circle(INNER_W / 2 - 8 * M, 0, 6 * M); dot.fill(); dot.stroke();
        }
        if (i < items.length - 1) {
            const sep = uiNode('sep', row).addComponent(Graphics);
            sep.strokeColor = col(CoreColors.line); sep.lineWidth = 2 * M;
            for (let x = -INNER_W / 2; x < INNER_W / 2; x += 10 * M) { sep.moveTo(x, -rowH * M / 2); sep.lineTo(x + 5 * M, -rowH * M / 2); }
            sep.stroke();
        }
    });

    if (empty) {
        label(face, i18n.t('notif.empty'), { size: 15 * M, bold: false, color: CoreColors.muted, width: INNER_W, wrap: true }).node.setPosition(0, at(h, 100 + 35));
        return layer;
    }
    button(face, i18n.t('notif.readAll'), INNER_W, CoreColors.white, () => {
        notifications.markAllRead();
        layer.destroy();
        onChanged();
        showNotificationsModal(parent, onChanged);
    }, drawCheck).setPosition(0, at(h, 100 + listH + 20 + 27));
    return layer;
}
