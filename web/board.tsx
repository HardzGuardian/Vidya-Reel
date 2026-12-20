import { Chess, type Square } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import Strategy from "./strategy.worker?worker&inline";
import type { RoundProps } from "./games";

const puzzles = [
  "6k1/5ppp/8/8/8/8/8/R5K1",
  "7k/8/5KQ1/8/8/8/8/8",
  "1k6/ppp5/8/8/8/8/8/1K5Q",
];
const pieces = { p: "♟", r: "♜", b: "♝", n: "♞", q: "♛", k: "♚" };
const names = {
  p: "pawn",
  r: "rook",
  b: "bishop",
  n: "knight",
  q: "queen",
  k: "king",
};
export function Board({ round: r, change, finish }: RoundProps) {
  const puzzle = r.game === "mate",
    local = r.level === "local";
  const board = useMemo(() => {
    const b = puzzle
      ? new Chess(puzzles[r.index % puzzles.length] + " w - - 0 1")
      : new Chess();
    for (const move of r.moves) b.move(move);
    return b;
  }, [r.moves, puzzle, r.index]);
  const [selected, pick] = useState<Square>(),
    [promoting, setPromotion] = useState<Square>(),
    [flip, rotate] = useState(false),
    [tip, tell] = useState(""),
    [failed, fail] = useState(false);
  const thinking =
    !puzzle && !local && board.turn() === "b" && !board.isGameOver();
  const legal = selected
    ? board.moves({ square: selected, verbose: true })
    : [];
  function play(san: string) {
    const m = board.move(san);
    const moves = [...r.moves, san];
    pick(undefined);
    setPromotion(undefined);
    tell("");
    const tries = r.tries + 1;
    if (puzzle && !board.isCheckmate()) {
      board.undo();
      tell("That leaves an escape. Look for a move that ends the game.");
      change({ ...r, tries });
      return;
    }
    const next = { ...r, moves, tries };
    if (board.isGameOver())
      finish(
        next,
        puzzle
          ? "solved"
          : board.isDraw()
            ? "draw"
            : m.color === "w"
              ? "white"
              : "black",
      );
    else change(next);
  }
  useEffect(() => {
    if (!thinking || failed) return;
    const worker = new Strategy();
    worker.onmessage = (e) => play(e.data);
    worker.onerror = () => fail(true);
    const timer = setTimeout(
      () => worker.postMessage({ fen: board.fen(), level: r.level }),
      300,
    );
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [board, thinking, failed]);
  function choose(square: Square, promotion?: string) {
    if ((thinking && !failed) || r.outcome) return;
    const candidates = legal.filter((m) => m.to === square);
    if (candidates.length > 1 && !promotion) {
      setPromotion(square);
      return;
    }
    const move = candidates.find((m) => m.promotion === promotion);
    if (move) play(move.san);
    else {
      pick(
        board.get(square)?.color === board.turn() && square !== selected
          ? square
          : undefined,
      );
      setPromotion(undefined);
      tell("");
    }
  }
  function hint() {
    const moves = board.moves({ verbose: true });
    const move =
      moves.find((m) => m.san.endsWith("#")) ||
      moves.find((m) => m.captured) ||
      moves[0];
    pick(move.from);
    tell(
      puzzle
        ? "Look at the " + names[move.piece] + " on " + move.from + "."
        : "One legal move is " + move.from + " to " + move.to + ".",
    );
    change({ ...r, hints: r.hints + 1 });
  }
  const squares = board.board().flat();
  const last = board.history({ verbose: true }).at(-1);
  const side = board.turn() === "w" ? "White" : "Black";
  return (
    <div className="stack">
      <div className="between">
        <h3>
          {r.outcome
            ? r.outcome === "draw"
              ? "Draw"
              : "Checkmate"
            : puzzle
              ? "White to move · Mate in one"
              : thinking && !failed
                ? "Thinking…"
                : side + " to move" + (board.isCheck() ? " · Check" : "")}
        </h3>
        <small>
          {puzzle
            ? "Puzzle " + (1 + (r.index % 3))
            : local
              ? "Two players"
              : r.level}
        </small>
      </div>
      <div className="vrBoard">
        {squares.map((_, i) => {
          const k = flip ? 63 - i : i,
            p = squares[k],
            sq = ("abcdefgh"[k % 8] + (8 - Math.floor(k / 8))) as Square;
          return (
            <button
              key={sq}
              aria-label={
                sq +
                (p
                  ? " " +
                    (p.color === "w" ? "white" : "black") +
                    " " +
                    names[p.type]
                  : "")
              }
              data-square={sq}
              className={[
                (i + Math.floor(i / 8)) % 2 ? "forest" : "",
                selected === sq ? "picked" : "",
                last && (sq === last.from || sq === last.to) ? "moved" : "",
                legal.some((m) => m.to === sq) ? "legal" : "",
                p?.color === "w" ? "ivory" : "",
              ].join(" ")}
              onClick={() => choose(sq)}
            >
              {i % 8 === 0 && <i>{sq[1]}</i>}
              {p && <span>{pieces[p.type]}</span>}
              {i >= 56 && <em>{sq[0]}</em>}
            </button>
          );
        })}
      </div>
      {promoting && (
        <div className="row wrap">
          Promote to{" "}
          {(["q", "r", "b", "n"] as const).map((x) => (
            <button
              key={x}
              className="btn"
              onClick={() => choose(promoting, x)}
            >
              {names[x]}
            </button>
          ))}
        </div>
      )}
      {failed && (
        <p role="alert">Computer unavailable. You can play both sides.</p>
      )}
      {!r.outcome && (
        <>
          <p aria-live="polite">
            {tip || "Select a piece, then a highlighted square."}
          </p>
          <div className="row wrap">
            <button
              className="btn"
              disabled={thinking && !failed}
              onClick={hint}
            >
              Hint
            </button>
            <button className="btn" onClick={() => rotate(!flip)}>
              Flip board
            </button>
            {!puzzle && (
              <button
                className="btn"
                disabled={!r.moves.length}
                onClick={() => {
                  change({
                    ...r,
                    moves: r.moves.slice(
                      0,
                      local || thinking || failed ? -1 : -2,
                    ),
                  });
                  pick(undefined);
                  setPromotion(undefined);
                  tell("");
                }}
              >
                Undo
              </button>
            )}
          </div>
        </>
      )}
      {r.moves.length > 0 && (
        <small className="moves">
          {r.moves
            .map((m, i) => (i % 2 ? "" : i / 2 + 1 + ". ") + m)
            .join("  ")}
        </small>
      )}
    </div>
  );
}
