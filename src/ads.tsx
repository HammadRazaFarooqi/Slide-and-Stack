import { useEffect, useRef, useState } from "react";
import { Platform, TurboModuleRegistry } from "react-native";
import Constants from "expo-constants";
type SDK = typeof import("react-native-google-mobile-ads");
function native(): SDK | null {
  if (
    Platform.OS !== "android" ||
    Constants.executionEnvironment === "storeClient" ||
    !TurboModuleRegistry.get("RNGoogleMobileAdsModule")
  )
    return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Native SDK is optional in Expo Go.
    return require("react-native-google-mobile-ads");
  } catch {
    return null;
  }
}
export function useAds() {
  const [sdk, setSDK] = useState<SDK | null>(null),
    [ready, setReady] = useState(false);
  const offer = useRef<null | ((earned: () => void) => void)>(null);
  useEffect(() => {
    let alive = true;
    const m = native();
    if (m)
      m.default()
        .initialize()
        .then(() => {
          if (alive) setSDK(m);
        })
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!sdk) return;
    const ad = sdk.RewardedAd.createForAdRequest(sdk.TestIds.REWARDED);
    let pending: (() => void) | null = null;
    const clear = () => {
      pending = null;
      offer.current = null;
      setReady(false);
    };
    const subscriptions = [
      ad.addAdEventListener(sdk.RewardedAdEventType.LOADED, () => {
        setReady(true);
        offer.current = (callback) => {
          offer.current = null;
          setReady(false);
          pending = callback;
          ad.show().catch(clear);
        };
      }),
      ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, () => {
        const cb = pending;
        pending = null;
        cb?.();
      }),
      ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
        clear();
        ad.load();
      }),
      ad.addAdEventListener(sdk.AdEventType.ERROR, clear),
    ];
    ad.load();
    return () => {
      offer.current = null;
      subscriptions.forEach((fn) => fn());
    };
  }, [sdk]);
  return {
    ready,
    show: (cb: () => void) => offer.current?.(cb),
    banner: sdk ? (
      <sdk.BannerAd
        unitId={sdk.TestIds.BANNER}
        size={sdk.BannerAdSize.BANNER}
      />
    ) : null,
  };
}
