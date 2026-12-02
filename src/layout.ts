import { fits, type Piece } from "./game.ts";
export function cellSize(width: number, height: number) {
  return Math.max(12, Math.floor(Math.min(width - 58, height - 174, 432) / 8));
}
export function snap(
  board: number[],
  piece: Piece,
  left: number,
  top: number,
  unit: number,
) {
  const x = Math.round(left / unit),
    y = Math.round(top / unit);
  return fits(board, piece.shape, x, y) ? y * 8 + x : -1;
}
