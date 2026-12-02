import React from "react";
import { act, create } from "react-test-renderer";
import { AppState, PanResponder, View } from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import App from "../App";
import { Button } from "../src/ui";
import { Board } from "../src/Board";
import { fresh, place } from "../src/game";
import { encode, empty, keys } from "../src/save";
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-audio", () => {
  const player = { pause: jest.fn(), play: jest.fn(), replace: jest.fn() };
  return { useAudioPlayer: () => player };
});
jest.mock("expo-haptics", () => ({ selectionAsync: async () => {} }));
jest.mock("expo-asset", () => ({ Asset: { loadAsync: async () => [] } }));
jest.mock("react-native-reanimated", () => {
  const rn = require("react-native");
  const animation = {
    duration: () => undefined,
    withInitialValues: () => animation,
  };
  return {
    __esModule: true,
    default: { View: rn.View, Image: rn.Image },
    useSharedValue: (v) => ({ value: v, set() {} }),
    useAnimatedStyle: () => ({}),
    withTiming: (v) => v,
    FadeIn: animation,
    SlideInLeft: animation,
    SlideInRight: animation,
  };
});
jest.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: require("react-native").View,
}));
jest.mock("expo-constants", () => ({
  executionEnvironment: "storeClient",
  expoConfig: { version: "1.0.0" },
}));
jest.setTimeout(60000);
global.IS_REACT_ACT_ENVIRONMENT = true;
let app;
async function mount() {
  await act(async () => {
    app = create(<App />);
  });
}
async function click(label) {
  const btn = app.root
    .findAllByType(Button)
    .find((b) => b.props.label === label);
  expect(btn).toBeDefined();
  await act(async () => btn.props.onPress());
}
const board = () => app.root.findByType(Board);
async function tile(y, x) {
  const spot = app.root
    .findAll((n) => typeof n.props.onPress === "function")
    .find((v) =>
      v.props.accessibilityLabel?.startsWith(`Row ${y + 1}, column ${x + 1},`),
    );
  expect(spot).toBeDefined();
  await act(async () => spot.props.onPress());
}
async function select() {
  const slot = app.root
    .findAllByType(View)
    .find((v) => v.props.accessibilityLabel === "Select piece 1");
  await act(async () => slot.props.onAccessibilityTap());
}
beforeEach(async () => {
  await Storage.clear();
});
afterEach(async () => {
  if (app) await act(async () => app.unmount());
  app = null;
});
test("Expo Go menu, authored placements, charged slide, play, pause, settings and resume", async () => {
  await mount();
  await click("New Game");
  await select();
  await tile(3, 3);
  await click("⇄  Slide Ready");
  const arrow = app.root
    .findAll((n) => typeof n.props.onPress === "function")
    .find((v) => v.props.accessibilityLabel === "Slide row 1 right");
  await act(async () => arrow.props.onPress());
  await select();
  await tile(0, 0);
  await click("Done");
  expect(board().props.run.score).toBe(0);
  expect(board().props.run.board.every((n) => !n)).toBe(true);
  await select();
  await tile(0, 0);
  const played = board().props.run;
  expect(played.score).toBeGreaterThan(0);
  await click("Pause");
  await click("Settings");
  const toggle = app.root
    .findAll((n) => typeof n.props.onPress === "function")
    .find((v) => v.props.accessibilityRole === "switch");
  await act(async () => toggle.props.onPress());
  await click("Back");
  await click("Resume");
  expect(board().props.run).toEqual(played);
  await act(async () => app.unmount());
  await mount();
  await click("Continue");
  expect(board().props.run).toEqual(played);
  await click("Pause");
  await click("New Game");
  await click("Keep playing");
  expect(board().props.run).toEqual(played);
});
test("last move opens results, offline Retry starts fresh with best intact", async () => {
  const run = fresh(45, "old");
  run.board = Array.from({ length: 64 }, (_, i) => ((i % 8) + (i >> 3)) % 2);
  run.tray = [
    { id: 1, shape: 0, color: 1 },
    { id: 2, shape: 5, color: 2 },
  ];
  const vals = encode({ ...empty(), run, tutorial: true });
  await Storage.multiSet(keys.map((k, i) => [k, vals[i]]));
  await mount();
  await click("Continue");
  await select();
  await tile(0, 0);
  expect(
    app.root
      .findAllByType(Button)
      .some((v) => v.props.label.includes("Watch ad")),
  ).toBe(false);
  await click("Retry");
  expect(board().props.run.score).toBe(0);
  expect(board().props.run.baseline).toBe(1);
});

test("backgrounding discards an uncommitted selection and saves the authoritative board", async () => {
  const gestures = jest.spyOn(PanResponder, "create");
  const listeners = [];
  const initialSubscription = AppState.addEventListener.getMockImplementation();
  const spy = jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((event, fn) => {
      if (event === "change") listeners.push(fn);
      return { remove: jest.fn() };
    });
  try {
    const run = fresh(9, "lifecycle");
    const vals = encode({ ...empty(), run, tutorial: true });
    await Storage.multiSet(keys.map((k, i) => [k, vals[i]]));
    await mount();
    await click("Continue");
    await select();
    const gesture = gestures.mock.calls[0][0];
    const touch = {
      nativeEvent: { locationX: 0, locationY: 0, pageX: 0, pageY: 20 },
    };
    await act(async () => {
      gesture.onPanResponderGrant(touch);
      gesture.onPanResponderMove(touch, { dx: 0, dy: -80 });
    });
    const cb = listeners.at(-1);
    await act(async () => cb("background"));
    await act(async () => cb("active"));
    await act(async () => gesture.onPanResponderRelease(touch));
    await tile(0, 0);
    expect(board().props.run).toEqual(run);
    expect(JSON.parse(await Storage.getItem(keys[1])).run).toEqual(run);
  } finally {
    gestures.mockRestore();
    spy.mockImplementation(initialSubscription);
  }
});
test("drag maps the floating shape to the same committed cells as tap", async () => {
  const gestures = jest.spyOn(PanResponder, "create");
  try {
    const r = fresh(87, "drag");
    const vals = encode({ ...empty(), run: r, tutorial: true });
    await Storage.multiSet(keys.map((k, i) => [k, vals[i]]));
    await mount();
    await click("Continue");
    const g = gestures.mock.calls[0][0];
    const cell = app.root.find(
      (n) =>
        n.props.accessibilityLabel === "Row 1, column 1, empty" &&
        typeof n.props.onPress === "function",
    );
    const unit = cell.props.style.width;
    const down = {
        nativeEvent: { locationX: 0, locationY: 0, pageX: 65, pageY: 300 },
      },
      up = { nativeEvent: { pageX: unit, pageY: unit * 1.85 } };
    await act(async () => g.onPanResponderGrant(down));
    await act(async () => g.onPanResponderMove(up, { dx: 10, dy: -60 }));
    await act(async () => g.onPanResponderRelease(up));
    expect(board().props.run).toEqual(place(r, r.tray[0].id, 1, 1));
  } finally {
    gestures.mockRestore();
  }
});
