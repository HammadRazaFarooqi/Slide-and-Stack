import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import { Board } from "./Board";
import { Button, Header, Label } from "./ui";
import { lesson } from "./demo";
import { place, slide } from "./game";
export function Tutorial({
  done,
  reduced,
  startAtRules = false,
}: {
  done: () => void;
  reduced: boolean;
  startAtRules?: boolean;
}) {
  const [step, set] = useState(startAtRules ? 3 : 0),
    [demo, change] = useState(() => lesson(0)),
    [message, say] = useState("");
  const hints = [
    "Drag the amber tile to the outlined crossing.",
    "Tap Slide Ready, then choose the arrow on the top row.",
    "Fit the square into the top-left corner.",
  ];
  function next(n: number) {
    set(n);
    say("");
  }
  if (step === 3)
    return (
      <ScrollView contentContainerStyle={{ padding: 22, gap: 16 }}>
        <Header kicker="How to play" title="Room to grow." />
        <Label>
          Fill any row or column on the 8×8 board. Finish all three pieces to
          draw another hand.
        </Label>
        <Label>
          Each tile scores 1. Each line scores 10, plus 10 for every extra line
          in one move. Consecutive clearing moves add 5 per preceding clear in
          the streak.
        </Label>
        <Label>
          Three lines charge one slide. Shift an occupied row toward an empty
          edge. A slide can also clear lines.
        </Label>
        <Label>
          The run ends when your pieces cannot fit and no charged slide can make
          a placement possible.
        </Label>
        <Button primary label="Done" onPress={done} />
        <Button
          label="Start practice lesson"
          onPress={() => {
            change(lesson(0));
            next(0);
          }}
        />
      </ScrollView>
    );
  return (
    <View style={{ flex: 1, paddingVertical: 8 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Header
          kicker={`Practice · ${step + 1} / 3`}
          title={["One move. Two clears.", "Slide a row.", "Make room."][step]}
        />
        <Label size={15}>{hints[step]}</Label>
      </View>
      <Board
        key={step}
        run={demo}
        reduced={reduced}
        highlight={step === 0 ? 27 : step === 2 ? 0 : undefined}
        hint={message || undefined}
        onPlace={(id, x, y) => {
          if (
            step === 0 &&
            x === 3 &&
            y === 3 &&
            place(demo, id, x, y).lines === 2
          ) {
            change(lesson(1));
            next(1);
          } else if (
            step === 2 &&
            x === 0 &&
            y === 0 &&
            place(demo, id, x, y) !== demo
          )
            next(3);
          else say("Try the outlined space.");
        }}
        onSlide={(r, d) => {
          if (step === 1 && r === 0 && d === 1) {
            change(slide(demo, r, d));
            next(2);
          } else say("Use the right arrow on the top row.");
        }}
      />
      <View
        style={{
          paddingHorizontal: 20,
          flexDirection: "row",
          justifyContent: "space-between",
        }}
      >
        <Button compact label="Skip lesson" onPress={done} />
        <Button compact label="Rules" onPress={() => next(3)} />
      </View>
    </View>
  );
}
