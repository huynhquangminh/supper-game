// XómGem – AdMob bridge (ads step 2, 2026-12-05).
// Core's AdsService (TypeScript) talks to this class through Cocos JsbBridgeWrapper events:
//   JS -> native : "admob.init" (JSON config, no prompt), "admob.gatherConsent" (first time, online), "admob.askAtt"
//                  (after the explanation screen), "admob.start" (consent gathered earlier), "admob.showInterstitial", "admob.showRewarded" (arg: "trial" | "noAds"),
//                  "admob.showPrivacyOptions" (EU/UK privacy form, 2026-12-06)
//   native -> JS : "admob.ready", "admob.opened", "admob.interstitialDone" ("shown" | "failed"),
//                  "admob.rewardedDone" ("rewarded" | "skipped" | "failed"), "admob.log" (text),
//                  "admob.privacy" ("required" | "notRequired" | "unknown"), "admob.privacyDone" ("" | error text),
//                  "admob.consent" ("offline" | "asking" | "needAtt" | "done")  (2026-12-12)
#import <UIKit/UIKit.h>

@interface AdMobBridge : NSObject
/** Call once from AppDelegate (before the game scripts run) so the JS events have a listener. */
+ (void)registerWithRootViewController:(UIViewController *)root;
@end
