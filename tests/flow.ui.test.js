import React from "react";
import { act, create } from "react-test-renderer";
import { Text } from "react-native";

import Storage from "@react-native-async-storage/async-storage";
import App from "../App";
import { Button } from "../src/ui";
import { Board } from "../src/Board";
import { fresh } from "../src/game";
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
  GestureDetector: ({ children }) => children,
  Gesture: {
    Pan: () => {
      const pan = {
        minDistance: () => pan,
        runOnJS: () => pan,
        shouldCancelWhenOutside: () => pan,
        onBegin: () => pan,
        onUpdate: () => pan,
        onEnd: () => pan,
      };
      return pan;
    },
  },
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
  const current = board().props.run;
  await act(async () => board().props.onPlace(current.tray[0].id, x, y));
}
async function select() {
  expect(board().props.tap).toBeUndefined();
}
beforeEach(async () => {
  await Storage.clear();
  const profile = encode({ ...empty() });
  await Storage.multiSet(keys.map((key, index) => [key, profile[index]]));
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
  const vals = encode({
    ...empty(),
    run,
    tutorial: true,
  });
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

test("game and settings expose drag-only placement", async () => {
  const run = fresh(87, "drag-only");
  const vals = encode({ ...empty(), run, tutorial: true });
  await Storage.multiSet(keys.map((k, i) => [k, vals[i]]));
  await mount();
  await click("Continue");
  expect(board().props.tap).toBeUndefined();
  await click("Pause");
  await click("Settings");
  expect(
    app.root.findAllByType(Text).map((node) => node.props.children),
  ).not.toContain("Tap to place");
});
test("How to Play opens rules and practice, then returns home", async () => {
  await mount();
  await click("How to Play");
  expect(
    app.root.findAllByType(Text).map((node) => node.props.children),
  ).toContain("Start practice lesson");
  await click("Start practice lesson");
  expect(
    app.root.findAllByType(Text).map((node) => node.props.children),
  ).toContain("PRACTICE · 1 / 3");
  await click("Skip lesson");
  expect(
    app.root
      .findAllByType(Button)
      .some((button) => button.props.label === "New Game"),
  ).toBe(true);
});
