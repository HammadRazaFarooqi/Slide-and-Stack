import React from "react";
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  type TextStyle,
} from "react-native";
export const ink = "#21172F",
  mint = "#A4FFE4",
  cream = "#FFF5E7";
export function Label({
  children,
  size = 16,
  color = cream,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: TextStyle;
}) {
  return (
    <Text style={[{ fontSize: size, color, fontWeight: "700" }, style]}>
      {children}
    </Text>
  );
}
export function Button({
  label,
  onPress,
  primary = false,
  disabled = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        !compact && { alignSelf: "center", width: "76%", maxWidth: 340 },
        primary && { backgroundColor: mint, borderBottomColor: "#459688" },
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Label size={17} color={primary ? ink : cream}>
        {label}
      </Label>
    </Pressable>
  );
}
export function Header({ kicker, title }: { kicker: string; title: string }) {
  return (
    <View style={{ gap: 5, marginBottom: 16 }}>
      <Label color={mint} size={12} style={{ letterSpacing: 2 }}>
        {kicker.toUpperCase()}
      </Label>
      <Label size={38} style={{ letterSpacing: -1.8 }}>
        {title}
      </Label>
    </View>
  );
}
const s = StyleSheet.create({
  button: {
    minHeight: 47,
    paddingVertical: 10,
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#40304E",
    borderRadius: 12,
    borderBottomWidth: 3,
    borderBottomColor: "#191020",
  },
});
