/**
 * AdMob ad unit ids (ads step 2, 2026-12-05).
 * ADS_USE_TEST_IDS = true -> Google's public test units (ads show a "Test Ad" label, no money, safe to tap).
 * Put the real ids from the AdMob console in REAL_UNITS and switch to false ONLY for a store release
 * (tapping your own real ads can get the AdMob account banned). The AdMob APP id lives in
 * app/native/engine/ios/Info.plist (GADApplicationIdentifier) and must be changed there too.
 */
export const ADS_USE_TEST_IDS = true;

export interface AdUnits {
    interstitial: string;
    /** Rewarded unit per placement: try a locked game / 20 minutes without ads. */
    rewarded: { trial: string; noAds: string };
}

const TEST_UNITS: AdUnits = {
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: {
        trial: 'ca-app-pub-3940256099942544/1712485313',
        noAds: 'ca-app-pub-3940256099942544/1712485313',
    },
};

/** Real XómGem ad units from AdMob (set 2026-12-06). Used only when ADS_USE_TEST_IDS = false. */
const REAL_UNITS: AdUnits = {
    interstitial: 'ca-app-pub-7529693328536425/9333226116', // vao-game
    rewarded: {
        trial: 'ca-app-pub-7529693328536425/4644665357', // choi-thu (also character unlocks)
        noAds: 'ca-app-pub-7529693328536425/8421480024', // kh-qc-20p
    },
};

export const ADMOB_UNITS: AdUnits = ADS_USE_TEST_IDS ? TEST_UNITS : REAL_UNITS;
