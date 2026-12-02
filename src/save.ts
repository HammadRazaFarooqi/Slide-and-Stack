import { catalogue, type Run } from "./game.ts";
export const defaults = {
  sound: true,
  music: false,
  haptics: true,
  reduced: false,
  tap: true,
};
export type Profile = {
  run: Run | null;
  best: number;
  tutorial: boolean;
  settings: typeof defaults;
};
export const empty = (): Profile => ({
  run: null,
  best: 0,
  tutorial: false,
  settings: { ...defaults },
});
const nat = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
function valid(r: Run) {
  return (
    r &&
    typeof r.id === "string" &&
    r.id.length > 0 &&
    [r.seed, r.serial, r.lines, r.score, r.streak, r.charge, r.baseline].every(
      nat,
    ) &&
    r.charge <= 3 &&
    r.seed <= 4294967295 &&
    typeof r.rewarded === "boolean" &&
    Array.isArray(r.board) &&
    r.board.length === 64 &&
    r.board.every((n) => nat(n) && n <= 5) &&
    Array.isArray(r.tray) &&
    r.tray.length > 0 &&
    r.tray.length <= 3 &&
    new Set(r.tray.map((p) => p?.id)).size === r.tray.length &&
    r.tray.every(
      (p) =>
        p &&
        nat(p.id) &&
        p.id > 0 &&
        p.id <= r.serial &&
        nat(p.shape) &&
        p.shape < catalogue.length &&
        nat(p.color) &&
        p.color >= 1 &&
        p.color <= 5,
    )
  );
}
export const keys = ["ss.profile.v1", "ss.run.v1"] as const;
export function encode(p: Profile) {
  return [
    JSON.stringify({
      version: 1,
      best: p.best,
      tutorial: p.tutorial,
      settings: p.settings,
    }),
    JSON.stringify({ version: 1, run: p.run }),
  ];
}
export function decode(profile: string | null, game: string | null) {
  const p = empty();
  try {
    const v = JSON.parse(profile || "null");
    if (v?.version === 1) {
      p.best = nat(v.best) ? v.best : 0;
      p.tutorial = v.tutorial === true;
      for (const key of Object.keys(defaults) as (keyof typeof defaults)[])
        if (typeof v.settings?.[key] === "boolean")
          p.settings[key] = v.settings[key];
    }
  } catch {}
  try {
    const v = JSON.parse(game || "null");
    if (v?.version === 1 && valid(v.run)) {
      p.run = v.run;
      p.best = Math.max(p.best, v.run.score, v.run.baseline);
    }
  } catch {}
  return p;
}
export function writer(write: (data: string[]) => Promise<void>) {
  let tail = Promise.resolve();
  return (p: Profile) => {
    const data = encode(p);
    tail = tail.catch(() => {}).then(() => write(data));
    return tail;
  };
}
