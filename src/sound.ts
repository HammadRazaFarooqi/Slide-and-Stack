import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import type { defaults } from "./save";
const sounds = {
  place: require("../assets/place.wav"),
  invalid: require("../assets/invalid.wav"),
  slide: require("../assets/slide.wav"),
  clear: require("../assets/clear.wav"),
  combo: require("../assets/combo.wav"),
  over: require("../assets/over.wav"),
};
export function useSound(settings: typeof defaults, active: boolean) {
  const music = useAudioPlayer(require("../assets/music.wav")),
    fx = useAudioPlayer(null);
  useEffect(() => {
    prepareMusic(music);
    if (settings.music && active) music.play();
    else music.pause();
  }, [music, settings.music, active]);
  useEffect(() => {
    if (!active || !settings.sound) {
      fx.pause();
    }
  }, [fx, active, settings.sound]);
  return (name: keyof typeof sounds) => {
    if (!active) return;
    if (settings.haptics) void Haptics.selectionAsync().catch(() => {});
    if (settings.sound) {
      fx.pause();
      fx.replace(sounds[name]);
      fx.play();
    }
  };
}
function prepareMusic(player: ReturnType<typeof useAudioPlayer>) {
  player.loop = true;
  player.volume = 0.18;
}
