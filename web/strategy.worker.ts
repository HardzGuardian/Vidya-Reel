import { Chess, type Move } from "chess.js";
const value = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 };
function score(m: Move) {
  if (m.san.endsWith("#")) return 1000;
  return (
    (m.captured ? value[m.captured] : 0) +
    (m.promotion ? value[m.promotion] - 1 : 0) +
    (m.san.endsWith("+") ? 0.24 : 0) +
    (/^[c-f][3-6]$/.test(m.to) ? 0.15 : 0)
  );
}
self.onmessage = ({ data: { fen, level } }) => {
  const board = new Chess(fen);
  const ranked = board.moves({ verbose: true }).map((move) => {
    let points =
      score(move) + Math.random() * (level === "beginner" ? 1.6 : 0.15);
    if (level !== "beginner") {
      board.move(move.san);
      points -= Math.max(0, ...board.moves({ verbose: true }).map(score));
      board.undo();
    }
    return { points, move: move.san };
  });
  self.postMessage(ranked.sort((a, b) => b.points - a.points)[0]?.move);
};
