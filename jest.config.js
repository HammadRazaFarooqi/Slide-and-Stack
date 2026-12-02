module.exports = {
  preset: "jest-expo/android",
  testMatch: ["**/tests/*.ui.test.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-.*|@react-native-async-storage/.*|@unimodules/.*|unimodules|@sentry/react-native|native-base|expo-modules-core))",
  ],
};
