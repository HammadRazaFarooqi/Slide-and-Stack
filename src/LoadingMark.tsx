import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Image } from "react-native";
import { mark } from "./art";
export function LoadingMark() {
  const [offset] = useState(() => new Animated.Value(-6));
  useEffect(() => {
    let active = true;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(offset, {
          toValue: 5,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(offset, {
          toValue: -6,
          duration: 420,
          useNativeDriver: true,
        }),
      ]),
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (active && !reduced) pulse.start();
      })
      .catch(() => {});
    return () => {
      active = false;
      pulse.stop();
    };
  }, [offset]);
  return (
    <Animated.View style={{ transform: [{ translateX: offset }] }}>
      <Image
        source={mark}
        resizeMode="contain"
        style={{ width: 180, height: 60 }}
      />
    </Animated.View>
  );
}
