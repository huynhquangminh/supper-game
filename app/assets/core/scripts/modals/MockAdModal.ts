import { Node, Graphics, view } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, col, panel, label, button, modalLayer, modalCard, iconGraphics } from '../ui/UiKit';
import { drawExit, drawGift, drawPlay } from '../ui/Icons';
import { i18n } from '../services/I18nService';
import type { AdProvider, RewardResult, RewardPlacement } from '../services/AdsService';

const M = MOCK;
/** Interstitial: the close button appears after this many seconds (like real ads). */
const INTERSTITIAL_LOCK_S = 3;
/** Rewarded: watch this many seconds to earn the reward. */
const REWARDED_S = 5;

/**
 * Simulated ads for the browser Preview and for iPhone builds until the AdMob bridge exists (ads step 2).
 * A dimmed full-screen layer (blocks taps) with a "TEST AD" card and a countdown.
 */
export class MockAdProvider implements AdProvider {
    readonly name = 'mock';

    constructor(private readonly host: () => Node | null, private readonly shouldFail: () => boolean) {}

    showInterstitial(done: (shown: boolean) => void): void {
        const parent = this.host();
        if (!parent || this.shouldFail()) { done(false); return; }
        const { layer, face, cardH } = this.drawCard(parent, '#4DABF7');
        const cw = 354 * M;
        let left = INTERSTITIAL_LOCK_S;
        const info = label(face, i18n.t('ad.closeIn', { s: left }), { size: 16 * M, bold: false, color: CoreColors.muted });
        info.node.setPosition(0, -cardH / 2 + 24 * M + 27 * M);
        const tick = () => {
            if (!layer.isValid) return;
            left--;
            if (left > 0) { info.string = i18n.t('ad.closeIn', { s: left }); setTimeout(tick, 1000); return; }
            info.node.destroy();
            button(face, i18n.t('ad.close'), cw - 40 * M, CoreColors.white, () => { layer.destroy(); done(true); }, drawExit)
                .setPosition(0, -cardH / 2 + 24 * M + 27 * M);
        };
        setTimeout(tick, 1000);
    }

    showRewarded(_placement: RewardPlacement, done: (r: RewardResult) => void): void {
        const parent = this.host();
        if (!parent || this.shouldFail()) { done('failed'); return; }
        const { layer, face, cardH } = this.drawCard(parent, '#51CF66');
        const cw = 354 * M;
        const by = -cardH / 2 + 24 * M + 27 * M;
        let left = REWARDED_S;
        const info = label(face, i18n.t('ad.rewardIn', { s: left }), { size: 16 * M, bold: false, color: CoreColors.muted });
        info.node.setPosition(0, by + 50 * M);
        const skip = button(face, i18n.t('ad.skip'), cw - 40 * M, CoreColors.white, () => { layer.destroy(); done('skipped'); }, drawExit);
        skip.setPosition(0, by);
        const tick = () => {
            if (!layer.isValid) return;
            left--;
            if (left > 0) { info.string = i18n.t('ad.rewardIn', { s: left }); setTimeout(tick, 1000); return; }
            info.string = i18n.t('ad.rewardReady');
            skip.destroy();
            button(face, i18n.t('ad.claim'), cw - 40 * M, CoreColors.green, () => { layer.destroy(); done('rewarded'); }, drawGift)
                .setPosition(0, by);
        };
        setTimeout(tick, 1000);
    }

    /** Dim layer + card: "TEST AD" chip, a coloured "ad picture" with a play icon, explanation text. */
    private drawCard(parent: Node, adColor: string): { layer: Node; face: Node; cardH: number } {
        const layer = modalLayer(parent, 'mockAd');
        const size = view.getVisibleSize();
        const cw = 354 * M;
        const ch = Math.min(560 * M, size.height - 120 * M);
        const face = modalCard(layer, cw, ch);
        const chip = panel(face, 'tag', { w: 150 * M, h: 30 * M, fill: CoreColors.yellow, radius: 15 * M, raise: 0, border: Math.round(2.5 * M) });
        chip.root.setPosition(0, ch / 2 - 22 * M - 15 * M);
        label(chip.face, i18n.t('ad.testTitle'), { size: 14 * M });
        const picH = Math.max(120 * M, ch - 300 * M);
        const pic = panel(face, 'pic', { w: cw - 40 * M, h: picH, fill: adColor, radius: 18 * M, raise: 0 });
        pic.root.setPosition(0, ch / 2 - 70 * M - picH / 2);
        const play = uiNode('play', pic.face).addComponent(Graphics);
        play.fillColor = col(CoreColors.white, 0.9);
        play.circle(0, 0, 34 * M); play.fill();
        drawPlay(iconGraphics(pic.face));
        label(face, i18n.t('ad.testBody'), { size: 15 * M, bold: false, width: cw - 40 * M, wrap: true })
            .node.setPosition(0, ch / 2 - 70 * M - picH - 40 * M);
        return { layer, face, cardH: ch };
    }
}
