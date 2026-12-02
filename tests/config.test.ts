import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url);
test("Android config and ad requests use sample IDs exclusively", () => {
  const config = req("../app.config.js"),
    ads = fs.readFileSync("src/ads.tsx", "utf8");
  assert.equal(config.version, req("../package.json").version);
  assert.equal(
    config.plugins.find(
      (p: string[]) => p[0] === "react-native-google-mobile-ads",
    )[1].androidAppId,
    "ca-app-pub-3940256099942544~3347511713",
  );
  assert.deepEqual(
    [...ads.matchAll(/TestIds\.(\w+)/g)].map((m) => m[1]).sort(),
    ["BANNER", "REWARDED"],
  );
  assert.doesNotMatch(ads, /ca-app-pub-|InterstitialAd|AppOpenAd/);
  assert.match(ads, /storeClient/);
});
