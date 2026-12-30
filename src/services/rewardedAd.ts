import { AdEventType, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

// PLACEHOLDER: paste your AdMob rewarded ad unit ID here when you have it.
// Until then, Google's test ad unit is used, so nothing is charged or blocked.
const REWARDED_AD_UNIT_ID: string | null = 'ca-app-pub-5686269557208989/8848962261';

const adUnitId = () => (__DEV__ || !REWARDED_AD_UNIT_ID ? TestIds.REWARDED : REWARDED_AD_UNIT_ID);

let ad: RewardedAd | null = null;
let loaded = false;

function load() {
  loaded = false;
  ad = RewardedAd.createForAdRequest(adUnitId());
  ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
    loaded = true;
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    loaded = false;
  });
  ad.load();
}

/** Starts loading the next ad early, so the player does not wait at the button. */
export function preloadRewardedAd() {
  if (!ad || !loaded) load();
}

/**
 * Shows the rewarded ad. Resolves true only if the player earned the reward
 * (watched it to the end). Resolves false if the ad closed early or failed.
 */
export function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!ad || !loaded) {
      load();
      resolve(false);
      return;
    }

    let earned = false;
    const current = ad;
    current.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
    });
    current.addAdEventListener(AdEventType.CLOSED, () => {
      resolve(earned);
      load();
    });
    current.show().catch(() => {
      resolve(false);
      load();
    });
    loaded = false;
  });
}