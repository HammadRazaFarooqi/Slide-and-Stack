import React from "react";
import { act, create } from "react-test-renderer";
import { TurboModuleRegistry } from "react-native";
import { useAds } from "../src/ads";
jest.mock("expo-constants", () => ({ executionEnvironment: "standalone" }));
const mockEvents = {},
  mockAd = {
    show: jest.fn(async () => {}),
    load: jest.fn(),
    addAdEventListener: (name, cb) => {
      mockEvents[name] = cb;
      return () => delete mockEvents[name];
    },
  };
jest.mock("react-native-google-mobile-ads", () => ({
  __esModule: true,
  default: () => ({ initialize: async () => {} }),
  TestIds: { BANNER: "banner", REWARDED: "reward" },
  BannerAd: () => null,
  BannerAdSize: { BANNER: "size" },
  RewardedAd: { createForAdRequest: () => mockAd },
  RewardedAdEventType: { LOADED: "ready", EARNED_REWARD: "earned" },
  AdEventType: { CLOSED: "closed", ERROR: "error" },
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
test("test ad service handles no fill, dismiss, double tap and duplicate earned events", async () => {
  const get = TurboModuleRegistry.get;
  const spy = jest
    .spyOn(TurboModuleRegistry, "get")
    .mockImplementation((name) =>
      name === "RNGoogleMobileAdsModule" ? {} : get(name),
    );
  let api, app;
  function Harness() {
    api = useAds();
    return null;
  }
  try {
    await act(async () => {
      app = create(<Harness />);
    });
    expect(api.ready).toBe(false);
    const grant = jest.fn();
    await act(async () => mockEvents.error());
    api.show(grant);
    expect(mockAd.show).toHaveBeenCalledTimes(0);
    await act(async () => mockEvents.ready());
    await act(async () => {
      api.show(grant);
      api.show(grant);
    });
    expect(mockAd.show).toHaveBeenCalledTimes(1);
    await act(async () => mockEvents.closed());
    expect(grant).toHaveBeenCalledTimes(0);
    await act(async () => mockEvents.ready());
    await act(async () => api.show(grant));
    await act(async () => {
      mockEvents.earned();
      mockEvents.earned();
      mockEvents.closed();
    });
    expect(grant).toHaveBeenCalledTimes(1);
  } finally {
    if (app) await act(async () => app.unmount());
    spy.mockRestore();
  }
});
