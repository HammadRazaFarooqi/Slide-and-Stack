export const catalogue = [
  ["1"],
  ["11"],
  ["1", "1"],
  ["111"],
  ["1", "1", "1"],
  ["11", "11"],
  ["11", "10"],
  ["11", "01"],
  ["10", "11"],
  ["01", "11"],
  ["111", "010"],
  ["10", "11", "10"],
  ["010", "111"],
  ["01", "11", "01"],
  ["110", "011"],
  ["011", "110"],
  ["01", "11", "10"],
  ["10", "11", "01"],
  ["1111"],
  ["1", "1", "1", "1"],
  ["111", "111", "111"],
];
export const weights = [
  3, 5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1,
];
export const shapes = catalogue.map((rows) =>
  rows.flatMap((row, y) =>
    Array.from(row, (v, x) => ({ v, x, y })).filter((cell) => cell.v === "1"),
  ),
);
export type Piece = { id: number; shape: number; color: number };
export type Run = {
  id: string;
  board: number[];
  tray: Piece[];
  score: number;
  lines: number;
  streak: number;
  charge: number;
  seed: number;
  serial: number;
  rewarded: boolean;
  baseline: number;
};
export function fits(board: number[], shape: number, x: number, y: number) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    shapes[shape].every(
      (c) =>
        x + c.x >= 0 &&
        x + c.x < 8 &&
        y + c.y >= 0 &&
        y + c.y < 8 &&
        !board[(y + c.y) * 8 + x + c.x],
    )
  );
}
export function canFit(board: number[], shape: number) {
  return board.some((_, i) => fits(board, shape, i % 8, i >> 3));
}
function refill(run: Run, starter = false): Run {
  let seed = run.seed,
    serial = run.serial;
  function draw(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const pool = weights.flatMap((weight, index) =>
    Array<number>(starter && index > 9 ? 0 : weight).fill(index),
  );
  const tray = Array.from({ length: 3 }, () => ({
    shape: pool[draw(pool.length)],
    id: ++serial,
    color: 1 + draw(5),
  }));
  if (!tray.some((p) => canFit(run.board, p.shape))) {
    const legal = pool.filter((s) => canFit(run.board, s));
    if (legal.length) tray[0].shape = legal[draw(legal.length)];
  }
  return { ...run, seed, serial, tray };
}
export function fresh(seed: number, id: string, baseline = 0): Run {
  return refill(
    {
      board: Array(64).fill(0),
      id,
      baseline,
      score: 0,
      seed: seed >>> 0,
      serial: 0,
      lines: 0,
      streak: 0,
      charge: 0,
      rewarded: false,
      tray: [],
    },
    true,
  );
}
export function completed(board: number[]) {
  let lines = 0;
  const cells = new Set<number>();
  for (let n = 0; n < 8; n++) {
    for (const vertical of [false, true]) {
      const indices = Array.from({ length: 8 }, (_, i) =>
        vertical ? i * 8 + n : n * 8 + i,
      );
      if (indices.every((i) => board[i])) {
        lines++;
        indices.forEach((i) => cells.add(i));
      }
    }
  }
  return { lines, cells };
}
function resolve(run: Run, board: number[], points: number) {
  const { lines, cells } = completed(board);
  for (const i of cells) board[i] = 0;
  return {
    ...run,
    board,
    lines: run.lines + lines,
    score:
      run.score +
      points +
      lines * 10 +
      Math.max(0, lines - 1) * 10 +
      (lines ? 5 * run.streak : 0),
    streak: lines ? run.streak + 1 : 0,
    charge: Math.min(3, run.charge + lines),
  };
}
export function place(run: Run, id: number, x: number, y: number) {
  const p = run.tray.find((piece) => piece.id === id);
  if (!p || !fits(run.board, p.shape, x, y)) return run;
  const board = run.board.slice();
  for (const c of shapes[p.shape]) board[(y + c.y) * 8 + x + c.x] = p.color;
  const next = resolve(
    { ...run, tray: run.tray.filter((piece) => piece.id !== id) },
    board,
    shapes[p.shape].length,
  );
  return next.tray.length ? next : refill(next);
}
export function canSlide(run: Run, row: number, d: -1 | 1) {
  if (run.charge !== 3 || !Number.isInteger(row) || row < 0 || row > 7)
    return false;
  const cells = run.board.slice(row * 8, row * 8 + 8);
  return cells.some(Boolean) && !cells[d === 1 ? 7 : 0];
}
export function slide(run: Run, row: number, d: -1 | 1) {
  if (!canSlide(run, row, d)) return run;
  const board = run.board.slice();
  for (let x = 0; x < 8; x++) {
    const source = x - d;
    board[row * 8 + x] =
      source < 0 || source > 7 ? 0 : run.board[row * 8 + source];
  }
  return resolve({ ...run, charge: 0 }, board, 0);
}
const playable = (run: Run) => run.tray.some((p) => canFit(run.board, p.shape));
export function status(run: Run) {
  if (playable(run)) return "play";
  if (run.charge === 3) {
    for (let row = 0; row < 8; row++)
      for (const d of [-1, 1] as const) {
        if (canSlide(run, row, d) && playable(slide(run, row, d)))
          return "slide";
      }
  }
  return "over";
}
export function recover(run: Run, id: string) {
  return run.id === id &&
    !run.rewarded &&
    status(run) === "over" &&
    canFit(run.board, 0)
    ? refill({ ...run, rewarded: true })
    : run;
}
