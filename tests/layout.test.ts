import assert from "node:assert/strict";
import test from "node:test";
import { cellSize, snap } from "../src/layout.ts";
for (const [width, height] of [
  [320, 430],
  [360, 550],
  [412, 780],
])
  test(`board and snap mapping at ${width} × ${height}`, () => {
    const u = cellSize(width, height),
      p = { id: 1, shape: 0, color: 1 },
      b = Array(64).fill(0);
    assert.ok(8 * u + 58 <= width);
    assert.ok(8 * u + 160 <= height);
    for (let i = 0; i < 64; i++)
      assert.equal(
        snap(b, p, ((i % 8) + 0.38) * u, ((i >> 3) - 0.33) * u, u),
        i,
      );
    assert.equal(snap(b, p, -0.6 * u, 0, u), -1);
    assert.equal(snap(b, p, 7.6 * u, 0, u), -1);
    b[63] = 2;
    assert.equal(snap(b, p, 7 * u, 7 * u, u), -1);
  });
