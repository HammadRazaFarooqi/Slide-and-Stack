import { fresh, type Run } from "./game.ts";
export function lesson(step: number): Run {
  const r = fresh(1, "lesson");
  r.tray = [{ id: 1, shape: step === 0 ? 0 : 5, color: 2 }];
  if (step === 0) {
    for (let n = 0; n < 8; n++) {
      if (n !== 3) {
        r.board[3 * 8 + n] = 4;
        r.board[n * 8 + 3] = 3;
      }
    }
  } else {
    r.board = Array.from({ length: 64 }, (_, i) =>
      ((i % 8) + (i >> 3)) % 2 ? 4 : 0,
    );
    r.board[7] = 0;
    r.board[8] = 0;
    r.board[9] = 0;
    r.charge = 3;
  }
  return r;
}
