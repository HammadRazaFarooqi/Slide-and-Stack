import {
  fits,
  fresh,
  place,
  slide,
  status,
  canSlide,
  type Run,
} from "../src/game.ts";
// Print reachable states and their replay history for a disposable screenshot checkout.
type Move =
  { piece: number; x: number; y: number } | { row: number; direction: -1 | 1 };
const shots: Record<
  string,
  { seed: number; run: Run; history: Move[]; move?: Move }
> = {};
for (let seed = 1; seed <= 180 && Object.keys(shots).length < 5; seed++) {
  let r = fresh(seed, "showcase-" + seed),
    history: Move[] = [];
  function capture(key: string, move?: Move) {
    shots[key] ??= { seed, run: r, history: [...history], move };
  }
  for (let turn = 0; turn < 350; turn++) {
    const state = status(r);
    if (state === "over") {
      capture("best");
      break;
    }
    if (r.charge === 3 && r.board.some((_, i) => i < 8 && canSlide(r, i, 1)))
      capture("slide");
    if (state === "slide") {
      let rescued = false;
      for (let row = 0; row < 8 && !rescued; row++)
        for (const direction of [-1, 1] as const) {
          const n = slide(r, row, direction);
          if (n !== r && status(n) === "play") {
            r = n;
            history.push({ row, direction });
            rescued = true;
            break;
          }
        }
      continue;
    }
    const moves: { next: Run; move: Move; rank: number }[] = [];
    for (const p of r.tray)
      for (let i = 0; i < 64; i++) {
        const x = i % 8,
          y = i >> 3;
        if (!fits(r.board, p.shape, x, y)) continue;
        const n = place(r, p.id, x, y);
        if (n.lines - r.lines >= 2) capture("cross", { piece: p.id, x, y });
        if (n.streak > 1) capture("combo", { piece: p.id, x, y });
        const neighbors = [
          x === 0 || r.board[i - 1],
          x === 7 || r.board[i + 1],
          y === 0 || r.board[i - 8],
          y === 7 || r.board[i + 8],
        ].filter(Boolean).length;
        moves.push({
          next: n,
          move: { piece: p.id, x, y },
          rank:
            50 * (n.lines - r.lines) +
            neighbors +
            Math.sin((i + seed + turn) * 1337) * 0.8,
        });
      }
    moves.sort((a, b) => b.rank - a.rank);
    if (status(moves[0].next) === "over") capture("best", moves[0].move);
    r = moves[0].next;
    history.push(moves[0].move);
    if (turn === 12) capture("offline");
    if (Object.keys(shots).length === 5) break;
  }
}
if (Object.keys(shots).length !== 5) throw Error("Missing showcase moment");
console.log(JSON.stringify(shots, null, 2));
