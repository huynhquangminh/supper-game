/** App-wide constants. Bump APP_VERSION / APP_BUILD for every store release. */
export const APP_VERSION = '1.0.0';
export const APP_BUILD = 1;

/**
 * Landing page (user 2026-12-26): static site hosted on Cloudflare Workers, repo huynhquangminh/xom-game.
 * The same URLs go into App Store Connect (Privacy Policy URL, Support URL, Marketing URL).
 * The pages accept ?lang=vi|en to open in the app's language.
 */
export const WEBSITE_URL = 'https://xom-game.minhhuynh.workers.dev/';
export const PRIVACY_POLICY_URL = WEBSITE_URL + 'privacy/';
export const SUPPORT_URL = WEBSITE_URL + 'support/';

/**
 * ⚠️ RELEASE CHECK (user, 2026-11-24): set to FALSE before building the version for real players
 * (App Store release / public TestFlight). See RELEASE-CHECKLIST.md at the project root.
 * true  = Settings shows the "Developer mode" switch; when the switch is on every game is open
 *         (games still end as usual, 2026-12-15), to test on a real device.
 * false = switch hidden and developer mode forced off (even if it was saved as on).
 */
export const DEV_TOOLS_ENABLED: boolean = true;
