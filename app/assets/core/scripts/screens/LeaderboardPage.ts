import { Node, Graphics, BlockInputEvents, EventTouch, UITransform, view, Sprite, SpriteFrame, Mask } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, BORDER, uiNode, panel, label, iconButton, pressable, iconGraphics, col } from '../ui/UiKit';
import { drawBack, drawTrophy, drawClock } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import { player } from '../services/PlayerService';
import { safeInsets } from '../services/SafeArea';
import { GAME_CATALOG, GameEntry, LEADERBOARD_ENABLED } from '../catalog/GameCatalog';
import { progress } from '../services/ProgressService';
import { gameIcons } from '../services/GameIconService';
import { sampleBoard, cycleRemainingMs, Board, RankRow } from '../dev/FakeData';

/** 12345 -> "12.345" (no Intl / toLocaleString: native V8 has no locale data). */
function groupThousands(n: number): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const M = MOCK;
const PAD = 16 * M;

function countdownText(): string {
    const ms = cycleRemainingMs();
    const d = Math.floor(ms / 86400000);
    const hh = String(Math.floor((ms % 86400000) / 3600000)).padStart(2, '0');
    const mm = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
    return i18n.t('time.dhm', { d, hh, mm });
}

/**
 * S3 – leaderboards page (full screen, over the map). SAMPLE DATA until the backend exists:
 * other players are made up; "your rank" is estimated from your real best score.
 * List of all games (none dimmed) -> tap a game -> its board.
 * Phase 1 (LEADERBOARD_ENABLED = false, user 2026-11-24): only the list with the player's own best scores, no boards.
 */
export class LeaderboardPage {
    private readonly root: Node;
    private readonly w: number;
    private readonly h: number;
    private readonly top: number;       // safe-area top inset

    constructor(parent: Node, private readonly onClose: () => void) {
        const size = view.getVisibleSize();
        this.w = size.width; this.h = size.height;
        this.top = safeInsets().top;
        this.root = uiNode('S3', parent, this.w, this.h);
        this.root.addComponent(BlockInputEvents);
        this.showList();
    }

    private clear(): Node {
        this.root.removeAllChildren();
        const bg = uiNode('bg', this.root, this.w, this.h).addComponent(Graphics);
        bg.fillColor = col(CoreColors.cream);
        bg.rect(-this.w / 2 - 5, -this.h / 2 - 5, this.w + 10, this.h + 10); bg.fill();
        return this.root;
    }

    /** Top bar with a back button; returns the y of its bottom edge. */
    private topBar(title: string, onBack: () => void): number {
        const barH = 76 * M + this.top;
        const bar = uiNode('topbar', this.root, this.w, barH);
        bar.setPosition(0, this.h / 2 - barH / 2);
        const g = bar.addComponent(Graphics);
        g.fillColor = col(CoreColors.cream); g.rect(-this.w / 2, -barH / 2, this.w, barH + 5); g.fill();
        g.fillColor = col(CoreColors.ink); g.rect(-this.w / 2, -barH / 2 - BORDER / 2, this.w, BORDER); g.fill();
        const rowY = -barH / 2 + 38 * M;
        iconButton(bar, 'back', drawBack, onBack).setPosition(-this.w / 2 + PAD + 24 * M, rowY + 3 * M);
        label(bar, title, { size: 26 * M, align: 'left', width: this.w - 140 * M }).node.setPosition(-this.w / 2 + PAD + 60 * M + (this.w - 140 * M) / 2, rowY);
        return this.h / 2 - barH;
    }

    /** Vertical drag-to-scroll container between `topY` and the bottom of the screen. */
    private scroller(topY: number, contentH: number, bottomReserve = 0): Node {
        const viewH = topY - (-this.h / 2 + bottomReserve);
        const holder = uiNode('scroll', this.root, this.w, viewH);
        holder.setPosition(0, topY - viewH / 2);
        // clip the list to its own area so cards never scroll over the top bar (bug 2026-11-24)
        const mask = holder.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_STENCIL;
        const mg = holder.getComponent(Graphics);   // created by the Mask
        if (mg) { mg.clear(); mg.rect(-this.w / 2, -viewH / 2, this.w, viewH); mg.fill(); }
        // and keep the top bar drawn above the list in any case
        const bar = this.root.getChildByName('topbar');
        if (bar) bar.setSiblingIndex(this.root.children.length - 1);
        const content = uiNode('content', holder, this.w, contentH);
        content.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
        content.setPosition(0, viewH / 2);
        const max = Math.max(0, contentH - viewH);
        let y = 0;
        if (max > 0) {
            holder.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
                y = Math.max(0, Math.min(max, y + e.getUIDelta().y));
                content.setPosition(0, viewH / 2 + y);
            });
        }
        return content;
    }

    private chip(parent: Node, text: string, fill: string, draw: ((g: Graphics) => void) | null, x: number, y: number): number {
        const w = (text.length * 15 * M * 0.55) + (draw ? 46 : 28) * M;
        const c = panel(parent, 'chip', { w, h: 32 * M, fill, radius: 16 * M, raise: 0, border: Math.round(2.5 * M) });
        c.root.setPosition(x + w / 2, y);
        if (draw) {
            const g = iconGraphics(c.face, 2.2 * M);
            g.node.setPosition(-w / 2 + 18 * M, 0); g.node.setScale(0.7, 0.7, 1);
            draw(g);
        }
        label(c.face, text, { size: 14 * M, width: w - 20 * M }).node.setPosition(draw ? 10 * M : 0, 0);
        return w;
    }

    // ------------------------------------------------------------------ list of games

    private showList(): void {
        this.clear();
        const barBottom = this.topBar(i18n.t('rank.title'), () => this.close());
        const cardH = 80 * M, gap = 14 * M;
        const contentH = 20 * M + 56 * M + GAME_CATALOG.filter((g) => !g.comingSoon).length * (cardH + gap) + 20 * M;
        const content = this.scroller(barBottom, contentH);
        const cw = this.w - PAD * 2;

        const banner = panel(content, 'reset', { w: cw, h: 48 * M, fill: CoreColors.yellow, radius: 16 * M, raise: Math.round(4 * M) });
        banner.root.setPosition(0, -20 * M - 24 * M);
        if (LEADERBOARD_ENABLED) {
            // countdown banner
            const ig = iconGraphics(banner.face); ig.node.setPosition(-cw / 2 + 26 * M, 0); drawClock(ig);
            label(banner.face, i18n.t('rank.resetIn'), { size: 15 * M, align: 'left', width: cw - 180 * M }).node.setPosition(-cw / 2 + 48 * M + (cw - 180 * M) / 2, 0);
            label(banner.face, countdownText(), { size: 20 * M, align: 'right', width: 130 * M }).node.setPosition(cw / 2 - 14 * M - 65 * M, 0);
        } else {
            // no server (user 2026-12-05): "Your records" page, the banner sums up the player's progress (no promise of rankings)
            const real = GAME_CATALOG.filter((g) => !g.comingSoon);
            const open = real.filter((g) => progress.isUnlocked(g)).length;
            const ig = iconGraphics(banner.face); ig.node.setPosition(-cw / 2 + 26 * M, 0); drawTrophy(ig);
            label(banner.face, i18n.t('rank.summary', { open, total: real.length }), { size: 15 * M, align: 'left', width: cw - 70 * M }).node.setPosition(-cw / 2 + 48 * M + (cw - 70 * M) / 2, 0);
        }

        const name = player.profile?.name ?? '';
        const tag = player.profile?.tag ?? '';
        GAME_CATALOG.filter((g) => !g.comingSoon).forEach((g, i) => {
            const b = sampleBoard(g, name, tag);
            const y = -20 * M - 56 * M - i * (cardH + gap) - cardH / 2 - 8 * M;
            const card = panel(content, g.id, { w: cw, h: cardH, fill: CoreColors.white, radius: 18 * M, raise: Math.round(5 * M) });
            card.root.setPosition(0, y);
            const sq = panel(card.face, 'num', { w: 52 * M, h: 52 * M, fill: g.color, radius: 14 * M, raise: 0 });
            sq.root.setPosition(-cw / 2 + 14 * M + 26 * M, 0);
            this.putGameBadge(sq.face, g, 52 * M);
            const tx = -cw / 2 + 14 * M + 52 * M + 12 * M;
            const tw = cw - 14 * M - 52 * M - 12 * M - 150 * M;
            label(card.face, g.name[i18n.lang], { size: 20 * M, align: 'left', width: tw }).node.setPosition(tx + tw / 2, 12 * M);
            if (!LEADERBOARD_ENABLED) {
                // phase 1: own best score only (real, from this device), card is not tappable
                const best = progress.getBest(g.id);
                const sub = !progress.isUnlocked(g) ? i18n.t('rank.lockedGame') : best > 0 ? i18n.t('rank.myBest') : i18n.t('rank.notPlayed');
                label(card.face, sub, { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: tw + 60 * M }).node.setPosition(tx + (tw + 60 * M) / 2, -14 * M);
                label(card.face, best > 0 ? i18n.t('rank.pts', { n: best }) : '—', { size: 18 * M, align: 'right', width: 120 * M }).node.setPosition(cw / 2 - 16 * M - 60 * M, 0);
                return;
            }
            const sub = b.myRank ? i18n.t('rank.yourRank', { rank: b.myRank, total: groupThousands(b.total) }) : i18n.t('rank.notPlayed');
            label(card.face, sub, { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: tw + 60 * M }).node.setPosition(tx + (tw + 60 * M) / 2, -14 * M);
            label(card.face, b.myScore > 0 ? i18n.t('rank.pts', { n: b.myScore }) : '—', { size: 16 * M, align: 'right', width: 100 * M }).node.setPosition(cw / 2 - 40 * M - 50 * M, 0);
            const chev = iconGraphics(card.face, 3 * M);
            chev.node.setPosition(cw / 2 - 20 * M, 0);
            chev.moveTo(-4 * M, 8 * M); chev.lineTo(4 * M, 0); chev.lineTo(-4 * M, -8 * M); chev.stroke();
            pressable(card.root, () => this.showBoard(g), card.face);
        });
    }

    /** Game icon inside the colored square; order number when the game has no icon (or until it is loaded). */
    private putGameBadge(face: Node, game: GameEntry, d: number): void {
        const cached = game.icon ? gameIcons.cached(game.icon) : null;
        if (cached) { this.putIcon(face, cached, d); return; }
        const num = label(face, String(game.order), { size: 26 * M });
        if (game.icon) gameIcons.load(game.icon).then((f) => {
            if (f && num.node.isValid && face.isValid) { num.node.destroy(); this.putIcon(face, f, d); }
        });
    }

    private putIcon(face: Node, frame: SpriteFrame, d: number): void {
        const size = d * 0.92;
        const n = uiNode('icon', face, size, size);
        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.spriteFrame = frame;
        n.getComponent(UITransform)!.setContentSize(size, size);
    }

    // ------------------------------------------------------------------ one game's board

    private showBoard(game: GameEntry): void {
        this.clear();
        const name = player.profile?.name ?? '';
        const tag = player.profile?.tag ?? '';
        const b = sampleBoard(game, name, tag);
        const barBottom = this.topBar(game.name[i18n.lang], () => this.showList());
        const cw = this.w - PAD * 2;
        const rowH = 54 * M;
        const pinH = 96 * M;
        const listH = (b.rows.length + 2) * rowH + 8 * M;      // + "• • •" + top-10% line
        const contentH = 20 * M + 40 * M + 14 * M + listH + 30 * M;
        const content = this.scroller(barBottom, contentH, pinH + 30 * M);

        // chips: players · reset countdown · sample data
        let x = -cw / 2;
        x += this.chip(content, i18n.t('rank.players', { n: groupThousands(b.total) }), CoreColors.green, drawTrophy, x, -20 * M - 16 * M) + 8 * M;
        x += this.chip(content, countdownText(), CoreColors.yellow, drawClock, x, -20 * M - 16 * M) + 8 * M;
        this.chip(content, i18n.t('common.sampleData'), CoreColors.white, null, x, -20 * M - 16 * M);

        const card = panel(content, 'board', { w: cw, h: listH, fill: CoreColors.white, radius: 18 * M, raise: Math.round(5 * M) });
        card.root.setPosition(0, -20 * M - 40 * M - 14 * M - listH / 2);
        let y = listH / 2 - 4 * M - rowH / 2;
        const medals: Record<number, string> = { 1: CoreColors.yellow, 2: CoreColors.disabled, 3: CoreColors.orange };
        b.rows.forEach((r, i) => {
            if (r.rank === b.top10Rank + 1) {
                this.top10Line(card.face, cw, y, b.top10Rank);
                y -= rowH;
            }
            this.row(card.face, cw, y, r, medals[r.rank]);
            y -= rowH;
            if (i === b.gapAfter) {
                label(card.face, '• • •', { size: 16 * M, color: CoreColors.muted }).node.setPosition(0, y);
                y -= rowH;
            }
        });

        // pinned "your rank" card
        const pin = panel(this.root, 'me', { w: this.w - 24 * M, h: pinH, fill: CoreColors.yellow, radius: 18 * M, raise: Math.round(5 * M) });
        pin.root.setPosition(0, -this.h / 2 + safeInsets().bottom + 18 * M + pinH / 2 + 5 * M);
        const pw = this.w - 24 * M;
        const meRow: RankRow = { rank: b.myRank ?? 0, name, tag, score: b.myScore, me: true };
        label(pin.face, b.myRank ? `#${b.myRank}` : '—', { size: 22 * M, align: 'left', width: 80 * M }).node.setPosition(-pw / 2 + 14 * M + 40 * M, 18 * M);
        this.avatar(pin.face, -pw / 2 + 14 * M + 80 * M + 17 * M, 18 * M, name, CoreColors.pink);
        label(pin.face, `${i18n.t('rank.you')} · ${meRow.name}#${meRow.tag}`, { size: 15 * M, align: 'left', width: pw - 230 * M }).node.setPosition(-pw / 2 + 14 * M + 120 * M + (pw - 230 * M) / 2, 18 * M);
        label(pin.face, String(b.myScore), { size: 20 * M, align: 'right', width: 80 * M }).node.setPosition(pw / 2 - 14 * M - 40 * M, 18 * M);
        const hint = !b.myRank ? i18n.t('rank.notPlayed')
            : b.myRank <= b.top10Rank ? i18n.t('rank.inTop')
            : i18n.t('rank.toTop', { n: b.myRank - b.top10Rank, score: game.unlock.kind === 'always' ? b.scoreAtTop10 : b.scoreAtTop10 });
        label(pin.face, hint, { size: 13 * M, bold: false, align: 'left', width: pw - 28 * M }).node.setPosition(0, -20 * M);
    }

    private avatar(parent: Node, x: number, y: number, name: string, fill: string): void {
        const a = panel(parent, 'av', { w: 34 * M, h: 34 * M, circle: true, fill, raise: 0, border: Math.round(2.5 * M) });
        a.root.setPosition(x, y);
        label(a.face, ([...name.trim()][0] ?? '?').toUpperCase(), { size: 16 * M });
    }

    private row(parent: Node, cw: number, y: number, r: RankRow, medal?: string): void {
        if (r.me) {
            const hl = uiNode('me', parent).addComponent(Graphics);
            hl.fillColor = col(CoreColors.cream);
            hl.rect(-cw / 2 + 4 * M, y - 27 * M, cw - 8 * M, 54 * M); hl.fill();
        }
        const left = -cw / 2 + 12 * M;
        if (medal) {
            const m = panel(parent, 'medal', { w: 40 * M, h: 34 * M, fill: medal, radius: 10 * M, raise: 0, border: Math.round(2.5 * M) });
            m.root.setPosition(left + 20 * M, y);
            label(m.face, String(r.rank), { size: 18 * M });
        } else {
            label(parent, String(r.rank), { size: 18 * M, width: 52 * M }).node.setPosition(left + 20 * M, y);
        }
        this.avatar(parent, left + 40 * M + 12 * M + 17 * M, y, r.name, r.me ? CoreColors.pink : CoreColors.white);
        const nw = cw - 12 * M - 40 * M - 12 * M - 34 * M - 12 * M - 90 * M;
        label(parent, `${r.name}#${r.tag}`, { size: 15 * M, align: 'left', width: nw }).node.setPosition(left + 40 * M + 12 * M + 34 * M + 12 * M + nw / 2, y);
        label(parent, String(r.score), { size: 18 * M, align: 'right', width: 80 * M }).node.setPosition(cw / 2 - 12 * M - 40 * M, y);
        const sep = uiNode('sep', parent).addComponent(Graphics);
        sep.strokeColor = col(CoreColors.line); sep.lineWidth = 2 * M;
        for (let x = -cw / 2 + 8 * M; x < cw / 2 - 8 * M; x += 10 * M) { sep.moveTo(x, y - 27 * M); sep.lineTo(x + 5 * M, y - 27 * M); }
        sep.stroke();
    }

    private top10Line(parent: Node, cw: number, y: number, rank: number): void {
        const g = uiNode('top10', parent).addComponent(Graphics);
        g.strokeColor = col(CoreColors.badge); g.lineWidth = 3 * M;
        for (let x = -cw / 2 + 10 * M; x < cw / 2 - 10 * M; x += 14 * M) { g.moveTo(x, y); g.lineTo(x + 8 * M, y); }
        g.stroke();
        const text = i18n.t('rank.top10Line', { rank });
        const w = text.length * 13 * M * 0.55 + 30 * M;
        const c = panel(parent, 'tag', { w, h: 28 * M, fill: CoreColors.white, radius: 14 * M, raise: 0, border: Math.round(2.5 * M) });
        c.root.setPosition(0, y);
        label(c.face, text, { size: 13 * M, color: '#A61E4D', width: w - 16 * M });
    }

    close(): void {
        this.root.destroy();
        this.onClose();
    }
}
