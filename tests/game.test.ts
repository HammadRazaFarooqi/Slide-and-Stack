import test from "node:test";
import assert from "node:assert/strict";
import {
  canFit,
  canSlide,
  catalogue,
  fits,
  fresh,
  place,
  recover,
  shapes,
  slide,
  status,
  type Run,
} from "../src/game.ts";
import { decode, empty, encode, writer } from "../src/save.ts";
import { lesson } from "../src/demo.ts";
const game = () => fresh(123, "test");
const single = () => ({
  ...game(),
  tray: [
    { id: 1, shape: 0, color: 3 },
    { id: 2, shape: 0, color: 4 },
    { id: 3, shape: 0, color: 5 },
  ],
});
test("fresh profile includes sound and motion preferences without tap placement", () => {
  assert.equal("tap" in empty().settings, false);
});
test("empty board, approachable starting hand, deterministic refill and stale IDs", () => {
  let r = game();
  assert.deepEqual(r, fresh(123, "test"));
  assert.deepEqual(r.board, Array(64).fill(0));
  const original = r.tray;
  for (let j = 0; j < 3; j++) {
    const p = original[2 - j];
    const i = r.board.findIndex((_, i) =>
      fits(r.board, p.shape, i % 8, i >> 3),
    );
    const next = place(r, p.id, i % 8, i >> 3);
    assert.equal(next.tray.length, j === 2 ? 3 : 2 - j);
    assert.equal(place(next, p.id, i % 8, i >> 3), next);
    assert.deepEqual(
      next,
      place(JSON.parse(JSON.stringify(r)), p.id, i % 8, i >> 3),
    );
    r = next;
  }
  assert.equal(r.serial, 6);
  assert.equal(status(r), "play");
});
for (const [shape, rows] of catalogue.entries())
  test("orientation " + shape + " at each boundary", () => {
    const b = Array(64).fill(0);
    for (const x of [0, 8 - rows[0].length])
      for (const y of [0, 8 - rows.length]) assert.ok(fits(b, shape, x, y));
    for (const [x, y] of [
      [-1, 0],
      [0, -1],
      [9 - rows[0].length, 0],
      [0, 9 - rows.length],
    ])
      assert.equal(fits(b, shape, x, y), false);
    b[shapes[shape][0].x] = 1;
    assert.equal(fits(b, shape, 0, 0), false);
  });
test("crossing counts once per line, score and streak use same snapshot", () => {
  const r = lesson(0);
  r.charge = 2;
  r.streak = 2;
  const n = place(r, 1, 3, 3);
  assert.equal(n.lines, 2);
  assert.equal(n.score, 41);
  assert.equal(n.streak, 3);
  assert.equal(n.charge, 3);
  assert.ok(n.board.every((v) => !v));
  const p = n.tray[0];
  const quiet = place(n, p.id, 0, 0);
  assert.equal(quiet.streak, 0);
  assert.equal(quiet.charge, 3);
  assert.equal(place(n, p.id, -1, 0), n);
});
test("single and parallel clears, cap and overflow", () => {
  const r = single();
  r.board.fill(1, 0, 7);
  assert.equal(place(r, 1, 7, 0).score, 11);
  r.board.fill(2, 8, 15);
  r.tray[0].shape = 2;
  r.charge = 3;
  const n = place(r, 1, 7, 0);
  assert.equal(n.lines, 2);
  assert.equal(n.score, 32);
  assert.equal(n.charge, 3);
  assert.equal(game().charge, 0);
});
test("slides preserve gaps and colors both directions", () => {
  const r = single();
  r.charge = 3;
  r.board.splice(0, 8, 0, 2, 0, 3, 1, 0, 0, 0);
  for (const d of [-1, 1] as const) {
    const n = slide(r, 0, d);
    assert.deepEqual(
      n.board.slice(0, 8),
      d === 1 ? [0, 0, 2, 0, 3, 1, 0, 0] : [2, 0, 3, 1, 0, 0, 0, 0],
    );
    assert.equal(n.charge, 0);
    assert.equal(n.score, 0);
  }
  assert.equal(slide(r, 1, 1), r);
  r.board[7] = 1;
  assert.equal(slide(r, 0, 1), r);
  r.charge = 2;
  assert.equal(canSlide(r, 0, -1), false);
});
test("tutorial slide creates the square's only opportunity", () => {
  const r = lesson(1);
  assert.equal(status(r), "slide");
  assert.equal(canFit(r.board, 5), false);
  const n = slide(r, 0, 1);
  assert.ok(fits(n.board, 5, 0, 0));
  assert.equal(status(n), "play");
  assert.notDeepEqual(place(n, 1, 0, 0), n);
  assert.equal(r.charge, 3);
});
test("rescue simulation includes the line cleared by a slide", () => {
  const r = single();
  r.board = Array.from({ length: 64 }, (_, i) => (i % 8 === i >> 3 ? 0 : 2));
  r.board[1] = 0;
  r.board[7] = 0;
  r.board[2] = 4;
  r.tray = [{ id: 2, shape: 4, color: 1 }];
  r.charge = 3;
  // Sliding left fills column 1 from column 2, opening room for a vertical piece.
  for (let y = 1; y < 8; y++) r.board[y * 8 + 1] = 2;
  r.board[0] = 0;
  assert.equal(canFit(r.board, 4), false);
  assert.equal(status(r), "slide");
  const n = slide(r, 0, -1);
  assert.ok(n.lines >= 1);
  assert.ok(n.charge > 0);
  assert.ok(canFit(n.board, 4));
});
test("dead board, guaranteed reward fit, spent and stale callbacks", () => {
  const r = single();
  r.board = Array.from({ length: 64 }, (_, i) => ((i % 8) + (i >> 3)) % 2);
  r.tray = [{ id: 1, shape: 5, color: 1 }];
  assert.equal(status(r), "over");
  assert.equal(recover(r, "stale"), r);
  const n = recover(r, r.id);
  assert.ok(n.rewarded);
  assert.equal(n.tray.length, 3);
  assert.ok(n.tray.some((p) => canFit(n.board, p.shape)));
  assert.deepEqual(n.board, r.board);
  assert.equal(n.charge, r.charge);
  assert.equal(n.score, r.score);
  assert.equal(recover(n, n.id), n);
  r.board.fill(1);
  assert.equal(recover(r, r.id), r);
});
test("saves recover independent records and reject incompatible or malformed runs", () => {
  const p = { ...empty(), best: 90, run: game(), tutorial: true };
  const [meta, run] = encode(p);
  assert.deepEqual(decode(meta, run), p);
  for (const bad of [
    "{",
    "{}",
    '{"version":0}',
    JSON.stringify({ version: 1, run: { ...p.run, tray: [null] } }),
  ]) {
    assert.equal(decode(meta, bad).run, null);
    assert.equal(decode(meta, bad).best, 90);
  }
  assert.deepEqual(decode("invalid", run).run, p.run);
});
test("serialized writes preserve latest snapshot across slow and failed writes", async () => {
  const seen: number[] = [];
  const save = writer(async (data) => {
    const best = JSON.parse(data[0]).best;
    if (best === 1) throw Error("disk");
    await new Promise((r) => setTimeout(r, best === 2 ? 5 : 0));
    seen.push(best);
  });
  const writes = [1, 2, 3].map((best) => save({ ...empty(), best }));
  await Promise.allSettled(writes);
  assert.deepEqual(seen, [2, 3]);
});
test("seeded complete runs end fairly and Retry resets progression", () => {
  for (let seed = 1; seed <= 12; seed++) {
    let r: Run = fresh(seed, "run");
    for (let t = 0; t < 1000 && status(r) !== "over"; t++) {
      if (status(r) === "slide") {
        let found = false;
        for (let y = 0; y < 8 && !found; y++)
          for (const d of [-1, 1] as const) {
            const n = slide(r, y, d);
            if (n !== r && status(n) === "play") {
              r = n;
              found = true;
              break;
            }
          }
        assert.ok(found);
      } else {
        const p = r.tray.find((p) => canFit(r.board, p.shape))!;
        const i = r.board.findIndex((_, i) =>
          fits(r.board, p.shape, i % 8, i >> 3),
        );
        r = place(r, p.id, i % 8, i >> 3);
      }
    }
    assert.equal(status(r), "over");
    assert.ok(r.score > 0);
    assert.ok(r.tray.every((p) => !canFit(r.board, p.shape)));
    assert.equal(fresh(seed + 1, "retry").score, 0);
  }
});
