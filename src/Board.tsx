import { cellSize, snap } from "./layout";
import React, { useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Pressable,
  View,
  Text,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeIn,
  SlideInLeft,
  SlideInRight,
} from "react-native-reanimated";
import { shapes, canSlide, type Run, type Piece } from "./game";
import { tiles } from "./art";
import { Label, mint, Button } from "./ui";
type Props = {
  run: Run;
  tap: boolean;
  reduced: boolean;
  onPlace: (id: number, x: number, y: number) => void;
  onSlide: (row: number, d: -1 | 1) => void;
  hint?: string;
  highlight?: number;
  effect?: { key: number; row?: number; dir?: number; cells: number[] };
};
function Sprite({ p, unit }: { p: Piece; unit: number }) {
  const cells = shapes[p.shape];
  return (
    <View
      pointerEvents="none"
      style={{
        width: (1 + Math.max(...cells.map((c) => c.x))) * unit,
        height: (1 + Math.max(...cells.map((c) => c.y))) * unit,
      }}
    >
      {cells.map(({ x, y }) => (
        <Image
          key={x + 8 * y}
          source={tiles[p.color]}
          style={{
            position: "absolute",
            left: x * unit,
            top: y * unit,
            width: unit,
            height: unit,
          }}
        />
      ))}
    </View>
  );
}
export function Board({
  run,
  tap,
  reduced,
  onPlace,
  onSlide,
  hint,
  highlight,
  effect,
}: Props) {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(420);
  const unit = cellSize(width, height),
    boardSize = unit * 8,
    small = Math.min(19, Math.floor(unit * 0.58));
  const [selected, select] = useState<number | null>(null),
    [moving, move] = useState<Piece | null>(null),
    [preview, setPreview] = useState(-1),
    [sliding, setSliding] = useState(false);
  const live = useRef({ run, onPlace, tap, unit, small, reduced });
  React.useLayoutEffect(() => {
    live.current = { run, onPlace, tap, unit, small, reduced };
  }, [run, onPlace, tap, unit, small, reduced]);
  const root = useRef<React.ComponentRef<typeof View>>(null),
    boardRef = useRef<React.ComponentRef<typeof View>>(null),
    origin = useRef({ x: 0, y: 0 }),
    parent = useRef({ x: 0, y: 0 });
  const tx = useSharedValue(0),
    ty = useSharedValue(0),
    alpha = useSharedValue(0);
  const floatStyle = useAnimatedStyle(() => ({
    opacity: alpha.value,
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
  }));
  const anchor = useRef({ x: 0, y: 0 }),
    candidate = useRef(-1);
  function measure() {
    root.current?.measureInWindow((x, y) => {
      parent.current = { x, y };
    });
    boardRef.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  }
  function update(p: Piece, x: number, y: number) {
    const u = live.current.unit,
      left = x - anchor.current.x * u,
      top = y - anchor.current.y * u - u * 0.85;
    tx.set(left - parent.current.x);
    ty.set(top - parent.current.y);
    const i = snap(
      live.current.run.board,
      p,
      left - origin.current.x,
      top - origin.current.y,
      u,
    );
    if (i !== candidate.current) {
      candidate.current = i;
      setPreview(i);
    }
  }
  const actions = useRef({ measure, update });
  React.useLayoutEffect(() => {
    actions.current = { measure, update };
  });
  const returnTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const mounted = useRef(true);
  React.useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(returnTimer.current);
    };
  }, []);
  function handlers(p: Piece, slotWidth: number) {
    let pickup = { x: 0, y: 0 };
    let dragged = false;
    const h = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        clearTimeout(returnTimer.current);
        move(null);
        alpha.set(0);
        actions.current.measure();
        dragged = false;
        setSliding(false);
        candidate.current = -1;
        const { locationX, locationY, pageX, pageY } = e.nativeEvent;
        pickup = { x: pageX, y: pageY };
        const cells = shapes[p.shape],
          w = 1 + Math.max(...cells.map((c) => c.x)),
          h = 1 + Math.max(...cells.map((c) => c.y)),
          s = live.current.small;
        anchor.current = {
          x: Math.min(
            w,
            Math.max(0, (locationX - (slotWidth - w * s) / 2) / s),
          ),
          y: Math.min(h, Math.max(0, (locationY - (72 - h * s) / 2) / s)),
        };
      },
      onPanResponderMove: (e, g) => {
        if (!dragged && Math.abs(g.dx) + Math.abs(g.dy) < 6) return;
        if (!dragged) {
          dragged = true;
          move(p);
          select(p.id);
          alpha.set(1);
        }
        actions.current.update(p, e.nativeEvent.pageX, e.nativeEvent.pageY);
      },
      onPanResponderRelease: (e) => {
        if (!mounted.current) return;
        if (dragged) {
          actions.current.update(p, e.nativeEvent.pageX, e.nativeEvent.pageY);
          const i = candidate.current;
          live.current.onPlace(p.id, i < 0 ? -9 : i % 8, i >> 3);
          if (i < 0 && !live.current.reduced) {
            const u = live.current.unit;
            tx.set(
              withTiming(pickup.x - parent.current.x - anchor.current.x * u, {
                duration: 110,
              }),
            );
            ty.set(
              withTiming(pickup.y - parent.current.y - anchor.current.y * u, {
                duration: 110,
              }),
            );
            alpha.set(withTiming(0, { duration: 110 }));
            select(null);
            setPreview(-1);
            returnTimer.current = setTimeout(() => move(null), 110);
            return;
          }
          select(null);
        } else if (live.current.tap) select((v) => (v === p.id ? null : p.id));
        move(null);
        setPreview(-1);
        alpha.set(0);
      },
      onPanResponderTerminate: () => {
        move(null);
        select(null);
        setPreview(-1);
        alpha.set(0);
      },
    });
    return h.panHandlers;
  }
  const selectedPiece = run.tray.find((p) => p.id === selected);
  const slotWidth = Math.min(108, (width - 48) / 3);
  return (
    <View
      ref={root}
      collapsable={false}
      onLayout={(e) => {
        setHeight(e.nativeEvent.layout.height);
        measure();
      }}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
      }}
    >
      <Label size={13} color={mint}>
        {hint ||
          (sliding
            ? "Choose a row arrow"
            : selectedPiece
              ? "Tap a cell for the top-left corner"
              : "Drag a piece onto the board")}
      </Label>
      <View
        style={{
          padding: 4,
          borderRadius: 8,
          backgroundColor: "#160F20",
          borderColor: "#564261",
          borderWidth: 1,
        }}
      >
        <View
          ref={boardRef}
          collapsable={false}
          onLayout={measure}
          style={{ width: boardSize, height: boardSize }}
        >
          {Array.from({ length: 8 }, (_, y) => (
            <Animated.View
              key={effect?.row === y ? "row" + effect.key : y}
              entering={
                !reduced && effect?.row === y
                  ? (effect.dir === 1 ? SlideInLeft : SlideInRight)
                      .withInitialValues({
                        originX: effect.dir === 1 ? -unit : unit,
                      })
                      .duration(120)
                  : undefined
              }
              style={{ flexDirection: "row" }}
            >
              {run.board.slice(8 * y, 8 * y + 8).map((color, x) => {
                const i = y * 8 + x,
                  ghost =
                    preview >= 0 &&
                    moving &&
                    shapes[moving.shape].some(
                      (c) =>
                        (preview % 8) + c.x === x && (preview >> 3) + c.y === y,
                    );
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={`Row ${y + 1}, column ${x + 1}, ${color ? "occupied" : "empty"}`}
                    onPress={() => {
                      if (selectedPiece && tap && !sliding) {
                        onPlace(selectedPiece.id, x, y);
                        select(null);
                      }
                    }}
                    style={{ width: unit, height: unit, padding: 1 }}
                  >
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: ghost ? "#70B6A6" : "#322441",
                        borderRadius: 4,
                        borderTopWidth: 2,
                        borderTopColor: "#291D36",
                        borderWidth: highlight === i ? 2 : 0,
                        borderColor: mint,
                      }}
                    />
                    {color > 0 && (
                      <Animated.Image
                        entering={reduced ? undefined : FadeIn.duration(100)}
                        source={tiles[color]}
                        style={{
                          position: "absolute",
                          width: unit,
                          height: unit,
                        }}
                      />
                    )}
                    {!reduced && effect?.cells.includes(i) && (
                      <Shine key={effect.key} />
                    )}
                  </Pressable>
                );
              })}
            </Animated.View>
          ))}
          {sliding &&
            [-1, 1].map((dir) =>
              Array.from(
                { length: 8 },
                (_, row) =>
                  canSlide(run, row, dir as -1 | 1) && (
                    <Pressable
                      key={dir + "," + row}
                      accessibilityRole="button"
                      accessibilityLabel={`Slide row ${row + 1} ${dir === 1 ? "right" : "left"}`}
                      onPress={() => {
                        setSliding(false);
                        onSlide(row, dir as -1 | 1);
                      }}
                      style={{
                        position: "absolute",
                        top: row * unit,
                        width: Math.min(40, unit),
                        height: unit,
                        justifyContent: "center",
                        alignItems: "center",
                        backgroundColor: mint,
                        borderRadius: 6,
                        ...(dir === 1 ? { right: -15 } : { left: -15 }),
                      }}
                    >
                      <Text style={{ fontWeight: "900", fontSize: 20 }}>
                        {dir === 1 ? "→" : "←"}
                      </Text>
                    </Pressable>
                  ),
              ),
            )}
        </View>
        <View style={{ position: "absolute", left: -6, top: "28%", gap: 3 }}>
          {[3, 2, 1].map((n) => (
            <View
              key={n}
              style={{
                height: unit * 0.65,
                width: 4,
                backgroundColor: run.charge >= n ? mint : "#63516D",
              }}
            />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {Array.from({ length: 3 }, (_, i) => {
          const p = run.tray[i];
          return (
            <Slot
              makeHandlers={p ? () => handlers(p, slotWidth) : undefined}
              key={p?.id ?? "empty" + i}
              accessible={!!p}
              accessibilityRole="button"
              accessibilityLabel={p ? "Select piece " + (i + 1) : undefined}
              onAccessibilityTap={() => p && select(p.id)}
              style={{
                width: slotWidth,
                height: 72,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: p?.id === selected ? "#4A4057" : "#2C203A",
                borderRadius: 10,
                borderBottomWidth: 2,
                borderColor: p?.id === selected ? mint : "#43304F",
              }}
            >
              {p && moving?.id !== p.id && <Sprite p={p} unit={small} />}
            </Slot>
          );
        })}
      </View>
      <Button
        disabled={run.charge !== 3}
        label={
          sliding
            ? "Cancel slide"
            : run.charge === 3
              ? "⇄  Slide Ready"
              : `⇄  Slide  ${run.charge}/3`
        }
        onPress={() => {
          select(null);
          setSliding(!sliding);
        }}
      />
      {moving && (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", left: 0, top: 0, elevation: 5 },
            floatStyle,
          ]}
        >
          <Sprite p={moving} unit={unit} />
        </Animated.View>
      )}
    </View>
  );
}
function Shine() {
  const a = useSharedValue(1);
  React.useEffect(() => {
    a.set(withTiming(0, { duration: 165 }));
  }, [a]);
  const style = useAnimatedStyle(() => ({ opacity: a.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          inset: 2,
          backgroundColor: "#C0FFE8",
          borderRadius: 5,
        },
        style,
      ]}
    />
  );
}

function Slot({
  makeHandlers,
  ...props
}: React.ComponentProps<typeof View> & {
  makeHandlers?: () => ReturnType<typeof PanResponder.create>["panHandlers"];
}) {
  const [handlers] = useState(() => makeHandlers?.());
  return <View {...props} {...handlers} />;
}
