import { Node, Graphics, sys } from 'cc';
import { CoreColors } from '../theme/CoreTheme';
import { MOCK, uiNode, panel, label, button, modalLayer, modalCard, closeButton, toggleSwitch, pressable, toast, iconGraphics, col } from '../ui/UiKit';
import { drawMusic, drawVolume, drawShield, drawTrash, drawGift, drawUser, drawVideo, drawGear, drawClock } from '../ui/Icons';
import { i18n, Lang } from '../services/I18nService';
import { settings } from '../services/SettingsService';
import { player } from '../services/PlayerService';
import { APP_VERSION, APP_BUILD, DEV_TOOLS_ENABLED, PRIVACY_POLICY_URL } from '../config/AppConfig';
import { showDeleteAccountModal } from './AccountModals';
import { ads, NO_ADS_ENABLED } from '../services/AdsService';

const M = MOCK;
const CARD_W = 354 * M;
const INNER_W = 314 * M;
const at = (h: number, m: number) => h / 2 - m * M;
/** Height taken by the "20 minutes without ads" card (card + gap); 0 while the card is hidden. */
const NO_ADS_H = NO_ADS_ENABLED ? 140 : 0;
const NO_ADS_SHIFT = 140 - NO_ADS_H;

/**
 * M3 – Settings.
 * Works now: language, music + sound effects (one row), profile (opens M11).
 * No server (user 2026-12-05): no "save progress" (account linking) row; "Delete data" wipes this device.
 * Ad-free card: watch 1 rewarded ad -> 20 minutes without interstitials (AdsService); shows the minutes left.
 * Hidden for now (NO_ADS_ENABLED = false, user 2026-12-15): the rows below move up by NO_ADS_H.
 * Privacy policy row (2026-12-26): opens the landing page's /privacy/ in the browser, in the app's language.
 * "Ad privacy options" row (2026-12-06): only for players Google marks as EEA/UK (UMP privacyOptionsRequirementStatus = required);
 * reopens Google's consent form. Preview: ?ads=privacy shows the row.
 * Test builds only (DEV_TOOLS_ENABLED): "Developer mode" switch row at the bottom (every game open; games still lose, 2026-12-15).
 */
export function showSettingsModal(parent: Node, screenBottomY: number, openProfile: () => void, onAccountDeleted: () => void, onDevModeChanged?: () => void): Node {
    const layer = modalLayer(parent, 'M3');
    const devRow = DEV_TOOLS_ENABLED ? 56 : 0;
    const privRow = ads.privacyOptionsRequired() ? 56 : 0;   // EU/UK only
    const h = (560 - NO_ADS_SHIFT + devRow + privRow) * M;
    const face = modalCard(layer, CARD_W, h);
    closeButton(face, CARD_W, h, () => layer.destroy());

    label(face, i18n.t('settings.title'), { size: 26 * M, align: 'left', width: INNER_W - 60 * M }).node.setPosition(-30 * M, at(h, 40));

    // language
    label(face, i18n.t('settings.language'), { size: 15 * M, bold: false, color: CoreColors.muted, align: 'left', width: INNER_W }).node.setPosition(0, at(h, 80));
    const bw = (INNER_W - 10 * M) / 2;
    const langs: [Lang, string][] = [['vi', 'Tiếng Việt'], ['en', 'English']];
    langs.forEach(([lang, text], i) => {
        const p = panel(face, lang, { w: bw, h: 44 * M, fill: i18n.lang === lang ? CoreColors.yellow : CoreColors.white, radius: 14 * M, raise: Math.round(3 * M) });
        p.root.setPosition((i === 0 ? -1 : 1) * (bw / 2 + 5 * M), at(h, 114));
        label(p.face, text, { size: 16 * M });
        pressable(p.root, () => {
            if (i18n.lang === lang) return;
            layer.destroy();
            i18n.setLanguage(lang);              // map redraws itself
            showSettingsModal(parent, screenBottomY, openProfile, onAccountDeleted);
        }, p.face, 3 * M);
    });

    // sound: music + effects on ONE row (icon + switch each; no text, not enough width)
    const sounds: [string, (g: Graphics) => void, boolean, (on: boolean) => void][] = [
        [CoreColors.purple, drawMusic, settings.music, (on) => settings.setMusic(on)],
        [CoreColors.blue, drawVolume, settings.sfx, (on) => settings.setSfx(on)],
    ];
    sounds.forEach(([fill, draw, on, fn], i) => {
        const c = panel(face, 'sound', { w: bw, h: 56 * M, fill: CoreColors.white, radius: 16 * M, raise: Math.round(3 * M) });
        c.root.setPosition((i === 0 ? -1 : 1) * (bw / 2 + 5 * M), at(h, 176));
        const ic = panel(c.face, 'ico', { w: 40 * M, h: 40 * M, fill, radius: 12 * M, raise: 0, border: Math.round(2.5 * M) });
        ic.root.setPosition(-bw / 2 + 10 * M + 20 * M, 0);
        draw(iconGraphics(ic.face));
        toggleSwitch(c.face, on, fn).setPosition(bw / 2 - 10 * M - 29 * M, 0);
    });

    // ad-free card (hidden while NO_ADS_ENABLED = false)
    if (NO_ADS_ENABLED) {
        const card = panel(face, 'noAds', { w: INNER_W, h: 124 * M, fill: CoreColors.cream, radius: 18 * M, raise: Math.round(4 * M) });
        card.root.setPosition(0, at(h, 280));
        const gift = panel(card.face, 'ico', { w: 40 * M, h: 40 * M, fill: CoreColors.yellow, radius: 12 * M, raise: 0, border: Math.round(2.5 * M) });
        gift.root.setPosition(-INNER_W / 2 + 13 * M + 20 * M, 32 * M);
        drawGift(iconGraphics(gift.face));
        const textW = INNER_W - 13 * M - 40 * M - 12 * M - 13 * M;
        const textX = -INNER_W / 2 + 13 * M + 40 * M + 12 * M + textW / 2;
        label(card.face, i18n.t('settings.noAdsTitle'), { size: 15 * M, align: 'left', width: textW }).node.setPosition(textX, 42 * M);
        const sub = label(card.face, '', { size: 14 * M, bold: false, color: CoreColors.muted, align: 'left', width: textW });
        sub.node.setPosition(textX, 21 * M);
        // While the 20 minutes run (user 2026-12-05): the button is greyed out and does nothing; it comes back when time is up.
        let btn: Node | null = null;
        let btnActive: boolean | null = null;
        const refresh = () => {
            if (!sub.isValid) return false;
            const ms = ads.noAdsLeftMs();
            const active = ms > 0;
            sub.string = active ? i18n.t('settings.noAdsLeft', { m: Math.ceil(ms / 60000) }) : i18n.t('settings.noAdsSub');
            if (active === btnActive) return true;
            btnActive = active;
            btn?.destroy();
            btn = active
                ? button(card.face, i18n.t('settings.noAdsRunning'), INNER_W - 26 * M, CoreColors.disabled, () => undefined, drawClock)
                : button(card.face, i18n.t('settings.watchAd'), INNER_W - 26 * M, CoreColors.yellow, () => {
                    ads.showRewarded('noAds', (r) => {
                        if (r === 'rewarded') {
                            ads.grantNoAds();
                            toast(parent, i18n.t('toast.noAdsOn'), screenBottomY);
                        } else toast(parent, i18n.t(r === 'skipped' ? 'toast.adSkipped' : 'toast.noAd'), screenBottomY);
                        refresh();
                    });
                }, drawVideo);
            btn.setPosition(0, -26 * M);
            return true;
        };
        refresh();
        const timer = setInterval(() => { if (!refresh()) clearInterval(timer); }, 10000);   // minutes left + button back after 20 min
    }

    // list rows
    const row = (m: number, iconFill: string, draw: (g: Graphics) => void, text: string, textColor: string, sub: string | null, onTap: () => void) => {
        const r = uiNode('row', face, INNER_W, 52 * M);
        r.setPosition(0, at(h, m - NO_ADS_SHIFT));
        const ic = panel(r, 'ico', { w: 40 * M, h: 40 * M, fill: iconFill, radius: 12 * M, raise: 0, border: Math.round(2.5 * M) });
        ic.root.setPosition(-INNER_W / 2 + 20 * M, 0);
        draw(iconGraphics(ic.face));
        const tw = INNER_W - 52 * M - 30 * M;
        const tx = -INNER_W / 2 + 52 * M + tw / 2;
        label(r, text, { size: 16 * M, color: textColor, align: 'left', width: tw }).node.setPosition(tx, sub ? 10 * M : 0);
        if (sub) label(r, sub, { size: 13 * M, bold: false, color: CoreColors.muted, align: 'left', width: tw }).node.setPosition(tx, -12 * M);
        const chev = iconGraphics(r, 3 * M);
        chev.node.setPosition(INNER_W / 2 - 12 * M, 0);
        chev.moveTo(-4 * M, 8 * M); chev.lineTo(4 * M, 0); chev.lineTo(-4 * M, -8 * M); chev.stroke();
        const sep = uiNode('sep', r).addComponent(Graphics);
        sep.strokeColor = col(CoreColors.line); sep.lineWidth = 2 * M;
        for (let x = -INNER_W / 2; x < INNER_W / 2; x += 10 * M) { sep.moveTo(x, -28 * M); sep.lineTo(x + 5 * M, -28 * M); }
        sep.stroke();
        pressable(r, onTap);
    };
    row(376, CoreColors.pink, drawUser, i18n.t('settings.profile'), CoreColors.ink,
        i18n.t('settings.profileSub', { name: player.displayName() }), () => { layer.destroy(); openProfile(); });
    row(432, CoreColors.white, drawShield, i18n.t('settings.privacy'), CoreColors.ink, null, () => sys.openURL(`${PRIVACY_POLICY_URL}?lang=${i18n.lang}`));
    if (privRow) {
        row(488, CoreColors.blue, drawShield, i18n.t('settings.adPrivacy'), CoreColors.ink, i18n.t('settings.adPrivacySub'), () => {
            ads.showPrivacyOptions((ok) => { if (!ok) toast(parent, i18n.t('toast.privacyFail'), screenBottomY); });
        });
    }
    row(488 + privRow, CoreColors.red, drawTrash, i18n.t('settings.deleteAccount'), '#C92A2A', null, () => { layer.destroy(); showDeleteAccountModal(parent, screenBottomY, onAccountDeleted); });

    if (DEV_TOOLS_ENABLED) {
        // developer mode: icon + text + switch (no chevron); removed for release by DEV_TOOLS_ENABLED = false
        const r = uiNode('devRow', face, INNER_W, 52 * M);
        r.setPosition(0, at(h, 544 - NO_ADS_SHIFT + privRow));
        const ic = panel(r, 'ico', { w: 40 * M, h: 40 * M, fill: CoreColors.yellow, radius: 12 * M, raise: 0, border: Math.round(2.5 * M) });
        ic.root.setPosition(-INNER_W / 2 + 20 * M, 0);
        drawGear(iconGraphics(ic.face));
        const tw = INNER_W - 52 * M - 66 * M;
        const tx = -INNER_W / 2 + 52 * M + tw / 2;
        label(r, i18n.t('settings.devMode'), { size: 16 * M, align: 'left', width: tw }).node.setPosition(tx, 10 * M);
        label(r, i18n.t('settings.devModeSub'), { size: 13 * M, bold: false, color: CoreColors.muted, align: 'left', width: tw }).node.setPosition(tx, -12 * M);
        toggleSwitch(r, settings.devMode, (on) => { settings.setDevMode(on); onDevModeChanged?.(); }).setPosition(INNER_W / 2 - 29 * M, 0);
    }

    // small line inside the card, under the last row (user 2026-12-27: it used to fall below the card once the ad-free card was hidden)
    label(face, i18n.t('settings.version', { v: `${APP_VERSION} (${APP_BUILD})` }), { size: 11 * M, bold: false, color: CoreColors.muted }).node.setPosition(0, at(h, 536 - NO_ADS_SHIFT + devRow + privRow));
    return layer;
}
