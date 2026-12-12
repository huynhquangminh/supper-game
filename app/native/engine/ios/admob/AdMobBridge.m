// XómGem – AdMob bridge (ads step 2, 2026-12-05). See AdMobBridge.h for the event list.
// Compiled with -fobjc-arc -fmodules (see CMakeLists.txt): @import links the SDKs and their system frameworks.
//
// Start-up (changed 2026-12-12, user: ask for tracking after the name screen, and only when online):
//   "admob.init"           config only (ad unit ids), no prompt.
//   "admob.gatherConsent"  first time: UMP consent info update (needs the network; offline -> "admob.consent" = "offline",
//                          JS asks again later) -> EU/UK form when required -> "needAtt" when the tracking prompt was never
//                          shown (JS shows its explanation screen, then sends "admob.askAtt") -> start ads -> "done".
//   "admob.start"          consent already gathered in an earlier session: quiet update (no form), start ads.
// Start = Google Mobile Ads SDK start -> preload 1 interstitial + 1 rewarded ad per placement.
// A show request when no ad is loaded answers "failed" at once (the game opens right away) and loads the next one.
@import GoogleMobileAds;
@import UserMessagingPlatform;
@import AppTrackingTransparency;
#import "AdMobBridge.h"
#import "platform/apple/JsbBridgeWrapper.h"

/** Pause / resume every Cocos sound while an ad is on screen (AdAudio.mm, C++). */
extern void XGAdAudioPause(void);
extern void XGAdAudioResume(void);

@interface AdMobBridge () <GADFullScreenContentDelegate>
@property (nonatomic, weak) UIViewController *root;
@property (nonatomic, copy) NSString *interstitialId;
@property (nonatomic, copy) NSDictionary<NSString *, NSString *> *rewardedIds;   // placement -> ad unit id
@property (nonatomic, strong) GADInterstitialAd *interstitial;
@property (nonatomic, strong) NSMutableDictionary<NSString *, GADRewardedAd *> *rewarded;
@property (nonatomic, strong) NSMutableSet<NSString *> *loading;                 // ad unit ids being loaded
@property (nonatomic, assign) BOOL started;
@property (nonatomic, assign) BOOL initRequested;
/** Consent flow finished in this session (or in an earlier one, "admob.start"): ads may be started / retried. */
@property (nonatomic, assign) BOOL consentGathered;
/** The ad on screen right now: "interstitial" or a rewarded placement, nil when none. */
@property (nonatomic, copy) NSString *showing;
@property (nonatomic, assign) BOOL earned;
/** Rewarded placement the player asked for while its ad was still loading (shown as soon as it loads, max REWARD_WAIT_S). */
@property (nonatomic, copy) NSString *waitingPlacement;
@end

/** How long a rewarded request waits for an ad that is still loading (JS gives up after 8 s). */
static const double REWARD_WAIT_S = 6.0;

@implementation AdMobBridge

static AdMobBridge *shared = nil;

+ (void)registerWithRootViewController:(UIViewController *)root {
    if (shared) return;
    shared = [[AdMobBridge alloc] init];
    shared.root = root;
    shared.rewarded = [NSMutableDictionary dictionary];
    shared.loading = [NSMutableSet set];
    JsbBridgeWrapper *w = [JsbBridgeWrapper sharedInstance];
    [w addScriptEventListener:@"admob.init" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared initWithJson:arg]; });
    }];
    [w addScriptEventListener:@"admob.gatherConsent" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared gatherConsent]; });
    }];
    [w addScriptEventListener:@"admob.askAtt" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared askAtt]; });
    }];
    [w addScriptEventListener:@"admob.start" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared startQuiet]; });
    }];
    [w addScriptEventListener:@"admob.showInterstitial" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared showInterstitial]; });
    }];
    [w addScriptEventListener:@"admob.showRewarded" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared showRewarded:arg]; });
    }];
    [w addScriptEventListener:@"admob.showPrivacyOptions" listener:^(NSString *arg) {
        dispatch_async(dispatch_get_main_queue(), ^{ [shared showPrivacyOptions]; });
    }];
}

#pragma mark - events to JS

- (void)send:(NSString *)event arg:(NSString *)arg {
    [[JsbBridgeWrapper sharedInstance] dispatchEventToScript:event arg:arg ?: @""];
}

- (void)log:(NSString *)text {
    NSLog(@"[AdMob] %@", text);
    [self send:@"admob.log" arg:text];
}

#pragma mark - start-up

- (void)initWithJson:(NSString *)json {
    if (self.initRequested) return;
    self.initRequested = YES;
    NSData *data = [json dataUsingEncoding:NSUTF8StringEncoding];
    NSDictionary *cfg = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
    if (![cfg isKindOfClass:[NSDictionary class]]) { [self log:@"bad init config"]; return; }
    self.interstitialId = cfg[@"interstitial"];
    self.rewardedIds = cfg[@"rewarded"];
}

/** True when the consent info update failed because there is no (usable) connection: ask again later. */
- (BOOL)isOfflineError:(NSError *)error {
    if (!error) return NO;
    if ([error.domain isEqualToString:UMPErrorDomain] && error.code == UMPRequestErrorCodeNetwork) return YES;
    return [error.domain isEqualToString:NSURLErrorDomain];
}

/** First-time consent flow (JS calls it after the name screen, only when the device says it is online). */
- (void)gatherConsent {
    UMPRequestParameters *params = [[UMPRequestParameters alloc] init];
    [UMPConsentInformation.sharedInstance requestConsentInfoUpdateWithParameters:params
        completionHandler:^(NSError *_Nullable updateError) {
            dispatch_async(dispatch_get_main_queue(), ^{
                if (updateError) {
                    [self log:[NSString stringWithFormat:@"consent update error: %@", updateError.localizedDescription]];
                    if ([self isOfflineError:updateError]) { [self send:@"admob.consent" arg:@"offline"]; return; }
                }
                [self send:@"admob.consent" arg:@"asking"];
                [UMPConsentForm loadAndPresentIfRequiredFromViewController:self.root
                    completionHandler:^(NSError *_Nullable formError) {
                        dispatch_async(dispatch_get_main_queue(), ^{
                            if (formError) [self log:[NSString stringWithFormat:@"consent form error: %@", formError.localizedDescription]];
                            [self sendPrivacyStatus];
                            if (ATTrackingManager.trackingAuthorizationStatus == ATTrackingManagerAuthorizationStatusNotDetermined)
                                [self send:@"admob.consent" arg:@"needAtt"];   // JS shows its explanation, then "admob.askAtt"
                            else
                                [self finishConsent];
                        });
                    }];
            });
        }];
}

/** After the explanation screen: the system tracking prompt, then start ads. */
- (void)askAtt {
    if (ATTrackingManager.trackingAuthorizationStatus == ATTrackingManagerAuthorizationStatusNotDetermined) {
        [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(ATTrackingManagerAuthorizationStatus status) {
            dispatch_async(dispatch_get_main_queue(), ^{ [self finishConsent]; });
        }];
    } else {
        [self finishConsent];
    }
}

- (void)finishConsent {
    self.consentGathered = YES;
    [self startAds];
    [self send:@"admob.consent" arg:@"done"];
}

/** Consent was gathered in an earlier session: refresh quietly (no form, no prompt) and start ads. */
- (void)startQuiet {
    self.consentGathered = YES;
    UMPRequestParameters *params = [[UMPRequestParameters alloc] init];
    [UMPConsentInformation.sharedInstance requestConsentInfoUpdateWithParameters:params
        completionHandler:^(NSError *_Nullable error) {
            dispatch_async(dispatch_get_main_queue(), ^{ [self sendPrivacyStatus]; [self startAds]; });
        }];
}

- (void)startAds {
    // Without consent (EU user said no / could not ask) the SDK must not request ads: shows then answer "failed".
    if (!UMPConsentInformation.sharedInstance.canRequestAds) { [self log:@"cannot request ads (consent)"]; return; }
    if (self.started) return;
    self.started = YES;
    [GADMobileAds.sharedInstance startWithCompletionHandler:^(GADInitializationStatus *_Nonnull status) {
        dispatch_async(dispatch_get_main_queue(), ^{
            [self log:@"started"];
            [self send:@"admob.ready" arg:@""];
            [self loadInterstitial];
            for (NSString *placement in self.rewardedIds) [self loadRewarded:placement];
        });
    }];
}

/** Ads not started yet although consent was gathered (offline at launch): try again quietly (no form) when an ad is requested.
 *  Before the consent flow has run, nothing is requested: shows answer "failed" and the game opens. */
- (void)retryStartIfNeeded {
    if (self.started || !self.consentGathered) return;
    UMPRequestParameters *params = [[UMPRequestParameters alloc] init];
    [UMPConsentInformation.sharedInstance requestConsentInfoUpdateWithParameters:params
        completionHandler:^(NSError *_Nullable error) { [self sendPrivacyStatus]; [self startAds]; }];
}

#pragma mark - privacy options (EU / UK: Settings row "Ad privacy options", 2026-12-06)

/** Tell JS whether the Settings row must be shown: "required" (EEA/UK user) | "notRequired" | "unknown". */
- (void)sendPrivacyStatus {
    UMPPrivacyOptionsRequirementStatus st = UMPConsentInformation.sharedInstance.privacyOptionsRequirementStatus;
    [self send:@"admob.privacy" arg:st == UMPPrivacyOptionsRequirementStatusRequired ? @"required"
                                  : st == UMPPrivacyOptionsRequirementStatusNotRequired ? @"notRequired" : @"unknown"];
}

/** Settings row tapped: show Google's privacy options form, then answer "admob.privacyDone" ("" or an error text). */
- (void)showPrivacyOptions {
    [UMPConsentForm presentPrivacyOptionsFormFromViewController:self.root
        completionHandler:^(NSError *_Nullable error) {
            dispatch_async(dispatch_get_main_queue(), ^{
                if (error) [self log:[NSString stringWithFormat:@"privacy options error: %@", error.localizedDescription]];
                [self send:@"admob.privacyDone" arg:error ? error.localizedDescription : @""];
                [self sendPrivacyStatus];
                [self startAds];   // consent may have just been given (no-op when already started / still not allowed)
            });
        }];
}

#pragma mark - loading

- (void)loadInterstitial {
    NSString *unit = self.interstitialId;
    if (!self.started || unit.length == 0 || self.interstitial || [self.loading containsObject:unit]) return;
    [self.loading addObject:unit];
    [GADInterstitialAd loadWithAdUnitID:unit request:[GADRequest request]
        completionHandler:^(GADInterstitialAd *ad, NSError *error) {
            [self.loading removeObject:unit];
            if (error) { [self log:[NSString stringWithFormat:@"interstitial load failed: %@", error.localizedDescription]]; return; }
            ad.fullScreenContentDelegate = self;
            self.interstitial = ad;
        }];
}

- (void)loadRewarded:(NSString *)placement {
    NSString *unit = self.rewardedIds[placement];
    if (!self.started || unit.length == 0 || self.rewarded[placement] || [self.loading containsObject:unit]) return;
    [self.loading addObject:unit];
    [GADRewardedAd loadWithAdUnitID:unit request:[GADRequest request]
        completionHandler:^(GADRewardedAd *ad, NSError *error) {
            [self.loading removeObject:unit];
            if (error) {
                [self log:[NSString stringWithFormat:@"rewarded %@ load failed: %@", placement, error.localizedDescription]];
                if ([self.waitingPlacement isEqualToString:placement]) {
                    self.waitingPlacement = nil;
                    [self send:@"admob.rewardedDone" arg:@"failed"];
                }
                return;
            }
            ad.fullScreenContentDelegate = self;
            self.rewarded[placement] = ad;
            if ([self.waitingPlacement isEqualToString:placement]) {   // the player is waiting for this one
                self.waitingPlacement = nil;
                [self showRewarded:placement];
            }
        }];
}

#pragma mark - showing

- (void)showInterstitial {
    [self retryStartIfNeeded];
    GADInterstitialAd *ad = self.interstitial;
    NSError *err = nil;
    if (self.showing || !ad || ![ad canPresentFromRootViewController:self.root error:&err]) {
        if (err) [self log:[NSString stringWithFormat:@"interstitial cannot present: %@", err.localizedDescription]];
        self.interstitial = nil;
        [self send:@"admob.interstitialDone" arg:@"failed"];
        [self loadInterstitial];
        return;
    }
    self.showing = @"interstitial";
    [ad presentFromRootViewController:self.root];
}

- (void)showRewarded:(NSString *)placement {
    [self retryStartIfNeeded];
    GADRewardedAd *ad = self.rewarded[placement];
    NSError *err = nil;
    if (!ad && !self.showing && !self.waitingPlacement && self.rewardedIds[placement].length > 0) {
        // not loaded yet (first tap after launch): load now and show it as soon as it arrives
        self.waitingPlacement = placement;
        [self loadRewarded:placement];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(REWARD_WAIT_S * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            if ([self.waitingPlacement isEqualToString:placement]) {
                self.waitingPlacement = nil;
                [self log:@"rewarded still loading, giving up"];
                [self send:@"admob.rewardedDone" arg:@"failed"];
            }
        });
        return;
    }
    if (self.showing || !ad || ![ad canPresentFromRootViewController:self.root error:&err]) {
        if (err) [self log:[NSString stringWithFormat:@"rewarded cannot present: %@", err.localizedDescription]];
        [self.rewarded removeObjectForKey:placement];
        [self send:@"admob.rewardedDone" arg:@"failed"];
        [self loadRewarded:placement];
        return;
    }
    self.showing = placement;
    self.earned = NO;
    [ad presentFromRootViewController:self.root userDidEarnRewardHandler:^{ self.earned = YES; }];
}

/** The ad on screen closed (or failed to open): tell JS, forget the used ad, load the next one. */
- (void)finish:(BOOL)presented {
    NSString *what = self.showing;
    self.showing = nil;
    if (!what) return;
    if ([what isEqualToString:@"interstitial"]) {
        self.interstitial = nil;
        [self send:@"admob.interstitialDone" arg:presented ? @"shown" : @"failed"];
        [self loadInterstitial];
    } else {
        [self.rewarded removeObjectForKey:what];
        [self send:@"admob.rewardedDone" arg:!presented ? @"failed" : (self.earned ? @"rewarded" : @"skipped")];
        [self loadRewarded:what];
    }
}

#pragma mark - GADFullScreenContentDelegate

- (void)adWillPresentFullScreenContent:(id<GADFullScreenPresentingAd>)ad {
    XGAdAudioPause();
    [self send:@"admob.opened" arg:self.showing];
}

- (void)ad:(id<GADFullScreenPresentingAd>)ad didFailToPresentFullScreenContentWithError:(NSError *)error {
    [self log:[NSString stringWithFormat:@"failed to present: %@", error.localizedDescription]];
    XGAdAudioResume();
    [self finish:NO];
}

- (void)adDidDismissFullScreenContent:(id<GADFullScreenPresentingAd>)ad {
    XGAdAudioResume();
    [self finish:YES];
}

@end
