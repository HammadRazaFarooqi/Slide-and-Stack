import { LoadingMark } from "./src/LoadingMark";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Asset } from "expo-asset";
import Constants from "expo-constants";
import { Board } from "./src/Board";
import { Button, Header, Label, ink, mint } from "./src/ui";
import { Tutorial } from "./src/Tutorial";
import { empty, writer, keys, decode, type Profile } from "./src/save";
import {
  canFit,
  completed,
  fresh,
  place,
  recover,
  shapes,
  slide,
  status,
} from "./src/game";
import { useAds } from "./src/ads";
import { mark, tiles } from "./src/art";
import { useSound } from "./src/sound";
type Screen =
  | "loading"
  | "home"
  | "game"
  | "pause"
  | "tutorial"
  | "settings"
  | "results"
  | "replace";
const save = writer(async (data) =>
  AsyncStorage.multiSet(keys.map((k, i) => [k, data[i]])),
);
const names = {
  sound: "Sound effects",
  music: "Music",
  haptics: "Haptics",
  reduced: "Reduced motion",
  tap: "Tap to place",
};
function Game() {
  const [profile, display] = useState(empty),
    ref = useRef(profile);
  const [screen, go] = useState<Screen>("loading"),
    [origin, from] = useState<Screen>("home"),
    [after, setAfter] = useState(false),
    [active, setActive] = useState(true),
    [epoch, bump] = useState(0),
    [notice, say] = useState(""),
    [storageError, setStorageError] = useState(false);
  const [effect, animate] = useState<{
    key: number;
    cells: number[];
    row?: number;
    dir?: number;
  }>();
  const seq = useRef(0),
    lock = useRef(0);
  const ads = useAds(),
    cue = useSound(profile.settings, active && screen !== "loading");
  const run = profile.run;
  const persist = useCallback((p: Profile) => {
    void save(p).then(
      () => setStorageError(false),
      () => setStorageError(true),
    );
  }, []);
  function commit(p: Profile) {
    ref.current = p;
    display(p);
    persist(p);
  }
  useEffect(() => {
    let alive = true;
    Promise.all([
      AsyncStorage.multiGet([...keys])
        .then((data) => decode(data[0][1], data[1][1]))
        .catch(() => {
          setStorageError(true);
          return empty();
        }),
      Asset.loadAsync([mark, ...tiles.slice(1)]).catch(() => {}),
    ]).then(([p]) => {
      if (alive) {
        ref.current = p;
        display(p);
        go("home");
      }
    });
    return () => {
      alive = false;
    };
  }, []);
  const initialized = screen !== "loading";
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      setActive(s === "active");
      if (s !== "active" && initialized) {
        bump((n) => n + 1);
        persist(ref.current);
      }
    });
    return () => sub.remove();
  }, [initialized, persist]);
  function start() {
    const seed = (Math.random() * 4294967296) >>> 0,
      r = fresh(seed, Date.now().toString(36) + "-" + seed, ref.current.best);
    commit({ ...ref.current, run: r });
    say("");
    animate(undefined);
    lock.current = 0;
    go("game");
  }
  function newGame() {
    if (run && status(run) !== "over") {
      from(screen);
      go("replace");
    } else begin();
  }
  function begin() {
    if (!profile.tutorial) {
      setAfter(true);
      from("home");
      go("tutorial");
    } else start();
  }
  function open(s: "tutorial" | "settings") {
    from(screen);
    setAfter(false);
    go(s);
  }
  function finish() {
    commit({ ...ref.current, tutorial: true });
    if (after) start();
    else go(origin);
  }
  function back() {
    if (screen === "game") {
      go("pause");
      return true;
    }
    if (screen === "pause") {
      go("game");
      return true;
    }
    if (screen === "tutorial") {
      finish();
      return true;
    }
    if (screen === "settings" || screen === "replace") {
      go(origin);
      return true;
    }
    if (screen === "results") {
      go("home");
      return true;
    }
    return false;
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  });
  function act(id: number, x: number, y: number, d?: -1 | 1) {
    const p = ref.current,
      r = p.run;
    if (!r || !active || Date.now() < lock.current || status(r) === "over")
      return;
    const next = d ? slide(r, y, d) : place(r, id, x, y);
    if (next === r) {
      say("That move doesn’t fit.");
      cue("invalid");
      return;
    }
    const before = r.board.slice();
    if (d) {
      for (let i = 0; i < 8; i++)
        before[8 * y + i] = i - d < 0 || i - d > 7 ? 0 : r.board[8 * y + i - d];
    } else {
      const piece = r.tray.find((v) => v.id === id)!;
      shapes[piece.shape].forEach((c) => {
        before[(c.y + y) * 8 + x + c.x] = piece.color;
      });
    }
    animate({
      key: ++seq.current,
      cells: [...completed(before).cells],
      row: d ? y : undefined,
      dir: d,
    });
    lock.current = Date.now() + (p.settings.reduced ? 65 : 145);
    commit({ ...p, run: next, best: Math.max(next.score, p.best) });
    const state = status(next),
      lines = next.lines - r.lines;
    say(
      state === "slide"
        ? "A row slide can make room."
        : lines
          ? `+${next.score - r.score}  ·  ${lines} line${lines === 1 ? "" : "s"} cleared${next.streak > 1 ? "  ·  Combo ×" + next.streak : ""}`
          : "",
    );
    cue(
      state === "over"
        ? "over"
        : lines
          ? next.streak > 1
            ? "combo"
            : "clear"
          : d
            ? "slide"
            : "place",
    );
    if (state === "over") go("results");
  }
  const page = (children: React.ReactNode) => (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        gap: 12,
        paddingHorizontal: 24,
        paddingVertical: 22,
      }}
    >
      {children}
    </ScrollView>
  );
  const best = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: "#4A3855",
        paddingVertical: 14,
        marginVertical: 8,
      }}
    >
      <Label color="#FFCD69" size={13}>
        PERSONAL BEST
      </Label>
      <Label size={24}>{profile.best.toLocaleString()}</Label>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
      <StatusBar barStyle="light-content" />
      {storageError && (
        <Label size={13}>
          Local storage unavailable. Keep this session open.
        </Label>
      )}
      {screen === "loading" &&
        page(
          <>
            <LoadingMark />
            <Label size={40}>Slide &amp; Stack</Label>
            <ActivityIndicator
              color={mint}
              accessibilityLabel="Restoring game"
            />
          </>,
        )}
      {screen === "home" && (
        <>
          {page(
            <>
              <View style={{ alignSelf: "flex-start", marginBottom: 4 }}>
                <Image
                  source={mark}
                  accessibilityLabel="Three aqua tiles sliding right"
                  resizeMode="contain"
                  style={{ width: 164, height: 51 }}
                />
              </View>
              <Label size={53} style={{ letterSpacing: -3, lineHeight: 57 }}>
                Slide &amp; Stack
              </Label>
              <Label color={mint} size={18}>
                Slide a Row. Make Room.
              </Label>
              {best}
              {run && status(run) === "over" && (
                <Button label="Last result" onPress={() => go("results")} />
              )}
              {run && status(run) !== "over" && (
                <Button primary label="Continue" onPress={() => go("game")} />
              )}
              <Button
                primary={!run || status(run) === "over"}
                label="New Game"
                onPress={newGame}
              />
              <Button label="How to Play" onPress={() => open("tutorial")} />
              <Button label="Settings" onPress={() => open("settings")} />
            </>,
          )}
          <View style={{ height: 66, paddingTop: 12, alignItems: "center" }}>
            {ads.banner}
          </View>
        </>
      )}
      {screen === "game" && run && (
        <>
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 6,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View>
              <Label size={11} color={mint}>
                SCORE
              </Label>
              <Label size={30}>{run.score}</Label>
            </View>
            <View>
              <Label size={11} color="#FFCD69">
                BEST
              </Label>
              <Label size={23}>{profile.best}</Label>
            </View>
            <Button label="Pause" onPress={() => go("pause")} />
          </View>
          <Board
            key={run.id + epoch}
            run={run}
            effect={effect}
            tap={profile.settings.tap}
            reduced={profile.settings.reduced}
            hint={
              status(run) === "slide" ? "A row slide can make room." : notice
            }
            onPlace={(id, x, y) => act(id, x, y)}
            onSlide={(row, d) => act(0, 0, row, d)}
          />
        </>
      )}
      {screen === "tutorial" && (
        <Tutorial reduced={profile.settings.reduced} done={finish} />
      )}
      {screen === "pause" &&
        page(
          <>
            <Header kicker="Slide & Stack" title="Paused" />
            <Button primary label="Resume" onPress={() => go("game")} />
            <Button label="How to Play" onPress={() => open("tutorial")} />
            <Button label="Settings" onPress={() => open("settings")} />
            <Button label="New Game" onPress={newGame} />
            <Button label="Home" onPress={() => go("home")} />
          </>,
        )}
      {screen === "replace" &&
        page(
          <>
            <Header kicker="New game" title="Start fresh?" />
            <Label>
              Your current board will be replaced. Your personal best stays
              saved.
            </Label>
            <Button primary label="Keep playing" onPress={() => go("game")} />
            <Button label="Replace run" onPress={begin} />
          </>,
        )}
      {screen === "settings" &&
        page(
          <>
            <Header kicker="Slide & Stack" title="Settings" />
            {(Object.keys(names) as (keyof typeof names)[]).map((k) => (
              <Pressable
                key={k}
                accessibilityRole="switch"
                accessibilityState={{ checked: profile.settings[k] }}
                onPress={() =>
                  commit({
                    ...ref.current,
                    settings: {
                      ...ref.current.settings,
                      [k]: !ref.current.settings[k],
                    },
                  })
                }
                style={{
                  flexDirection: "row",
                  padding: 15,
                  justifyContent: "space-between",
                  backgroundColor: "#322441",
                  borderRadius: 9,
                }}
              >
                <Label>{names[k]}</Label>
                <Label color={mint}>{profile.settings[k] ? "On" : "Off"}</Label>
              </Pressable>
            ))}
            <Label size={13} color={mint}>
              ABOUT
            </Label>
            <Label>Slide &amp; Stack · v{Constants.expoConfig?.version}</Label>
            <Label size={14}>Developed by Agile Byte Solutions</Label>
            <Button label="Back" onPress={back} />
          </>,
        )}
      {screen === "results" &&
        run &&
        page(
          <>
            <Header
              kicker={
                run.score > run.baseline ? "New personal best" : "Run complete"
              }
              title="Game Over"
            />
            <Label size={54}>{run.score.toLocaleString()}</Label>
            <Label>{run.lines} lines cleared</Label>
            {best}
            <Button primary label="Retry" onPress={start} />
            {ads.ready && !run.rewarded && canFit(run.board, 0) && (
              <Button
                label="Watch ad to refresh pieces"
                onPress={() => {
                  const id = run.id;
                  ads.show(() => {
                    const p = ref.current;
                    if (!p.run) return;
                    const next = recover(p.run, id);
                    if (next === p.run) return;
                    commit({ ...p, run: next });
                    say("Fresh pieces ready.");
                    go("game");
                  });
                }}
              />
            )}
            <Button label="Home" onPress={() => go("home")} />
          </>,
        )}
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Game />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
