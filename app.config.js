const { version } = require("./package.json");
module.exports = {
  name: "Slide & Stack",
  slug: "slide-and-stack",
  version,
  orientation: "portrait",
  userInterfaceStyle: "dark",
  backgroundColor: "#21172F",
  icon: "./assets/icon.png",
  android: {
    package: "com.agilebytesolutions.slideandstack",
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive.png",
      backgroundColor: "#21172F",
    },
  },
  platforms: ["android"],
  plugins: [
    "expo-asset",
    [
      "expo-audio",
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#21172F",
        image: "./assets/mark.png",
        imageWidth: 180,
      },
    ],
    [
      "react-native-google-mobile-ads",
      {
        iosAppId: "ca-app-pub-3940256099942544~1458002511",
        androidAppId: "ca-app-pub-3940256099942544~3347511713",
      },
    ],
  ],
};
