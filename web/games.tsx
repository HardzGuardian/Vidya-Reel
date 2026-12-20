import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Layers,
  Shapes,
  Trophy,
} from "lucide-react";
import { api, type Context } from "./api";
import { Board } from "./board";
import "./games.css";

const titles = {
  mate: "Today’s chess puzzle",
  chess: "Chess",
  target: "Number Target",
  order: "Put It in Order",
  match: "Science Match",
};
type Game = keyof typeof titles;
type Outcome = "solved" | "draw" | "white" | "black";
type Round = {
  id: string;
  game: Game;
  index: number;
  level: string;
  tries: number;
  hints: number;
  moves: string[];
  done: number[];
  tiles: number[];
  outcome?: Outcome;
};
export type RoundProps = {
  round: Round;
  change: (r: Round) => void;
  finish: (r: Round, o: Outcome) => void;
};
type Stat = { game: Game; rounds: number; best: number | null };
const sequences = [
  [
    "Water cycle · Start with solar heating",
    "Water evaporates",
    "Vapour cools and condenses",
    "Rain falls",
    "Water collects in rivers",
  ],
  [
    "A flowering plant · Start with a seed",
    "Seed absorbs water",
    "Root emerges",
    "Shoot reaches the light",
    "Flowers open",
  ],
  [
    "Digestion · Follow a bite of food",
    "Mouth",
    "Oesophagus",
    "Stomach",
    "Small intestine",
    "Large intestine",
  ],
];
const pairs = [
  [
    ["Force", "Newton"],
    ["Power", "Watt"],
    ["Energy", "Joule"],
    ["Current", "Ampere"],
  ],
  [
    ["Leaves", "Capture sunlight"],
    ["Roots", "Absorb water"],
    ["Petals", "Attract pollinators"],
    ["Seeds", "Grow into plants"],
  ],
  [
    ["Melting", "Solid to liquid"],
    ["Freezing", "Liquid to solid"],
    ["Evaporation", "Liquid to gas"],
    ["Condensation", "Gas to liquid"],
  ],
];
const numbers = [
  [2, 4, 7, 9, 11, 15, 13],
  [5, 8, 10, 15, 16, 18, 28],
  [4, 7, 9, 12, 19, 22, 30],
];
function shuffle(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.every((v, i) => v === i)) a.push(a.shift()!);
  return a;
}
function Mini({ round: r, change, finish }: RoundProps) {
  const [chosen, select] = useState<number[]>([]),
    [note, tell] = useState("");
  const match = r.game === "match",
    order = r.game === "order",
    rows = pairs[r.index],
    seq = sequences[r.index],
    nums = numbers[r.index],
    goal = nums[6];
  const sum = chosen.reduce((s, i) => s + nums[i], 0);
  const next = match
    ? (chosen[0] ?? rows.findIndex((_, i) => !r.done.includes(i)))
    : r.done.length;
  function pick(i: number) {
    if (r.outcome) return;
    if (match && !chosen.length) {
      tell("Choose a term on the left first.");
      return;
    }
    if (!order && !match) {
      if (chosen.includes(i)) {
        select(chosen.filter((x) => x !== i));
        return;
      }
      if (chosen.length < 2) {
        select([...chosen, i]);
        tell("");
        return;
      }
    }
    const good = match || order ? i === next : sum + nums[i] === goal;
    const updated = { ...r, tries: r.tries + 1 };
    if (!good) {
      change(updated);
      tell(
        match
          ? "Try a different match."
          : order
            ? "That comes later. Try again."
            : "That makes " + (sum + nums[i]) + ". Try a new combination.",
      );
      if (!match) select([]);
      return;
    }
    updated.done = match || order ? [...r.done, i] : [...chosen, i];
    if (
      updated.done.length === (match ? rows.length : order ? seq.length - 1 : 3)
    )
      finish(updated, "solved");
    else change(updated);
    select([]);
    tell("");
  }
  function hint() {
    tell(
      match
        ? rows[next].join(" → ")
        : order
          ? "Next step is " + seq[next + 1]
          : "One solution starts with " +
            nums[0] +
            " + " +
            nums[1] +
            ". What’s missing?",
    );
    change({ ...r, hints: r.hints + 1 });
  }
  const picked = r.outcome ? r.done : chosen;
  return (
    <div className="stack miniGame">
      <h3>
        {order
          ? seq[0]
          : match
            ? "Match each term to its partner"
            : "Choose three numbers that add up to " + goal}
      </h3>
      {order ? (
        <>
          <ol>
            {r.done.map((i) => (
              <li key={i}>{seq[i + 1]}</li>
            ))}
          </ol>
          {r.tiles
            .filter((i) => !r.done.includes(i))
            .map((i) => (
              <button key={i} className="btn" onClick={() => pick(i)}>
                {seq[1 + i]}
              </button>
            ))}
        </>
      ) : match ? (
        <div className="pairGrid">
          {[rows.map((_, i) => i), r.tiles].map((col, j) => (
            <div key={j}>
              {col.map((i) => (
                <button
                  key={i}
                  className="btn"
                  disabled={r.done.includes(i)}
                  aria-pressed={!j && chosen.includes(i)}
                  onClick={() => {
                    if (j) pick(i);
                    else {
                      select([i]);
                      tell("");
                    }
                  }}
                >
                  {rows[i][j]}
                  {r.done.includes(i) && " ✓"}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="equation">
            {picked.map((i) => nums[i]).join(" + ") || "?"} ={" "}
            {r.outcome ? goal : sum}
          </div>
          <div className="numGrid">
            {r.tiles.map((i) => (
              <button
                key={i}
                disabled={!!r.outcome}
                className="btn"
                aria-pressed={picked.includes(i)}
                onClick={() => pick(i)}
              >
                {nums[i]}
              </button>
            ))}
          </div>
        </>
      )}
      {!r.outcome && (
        <div className="between">
          <button className="btn" onClick={hint}>
            Hint
          </button>
          <p aria-live="polite">
            {note || r.tries + " tries · " + r.hints + " hints"}
          </p>
        </div>
      )}
    </div>
  );
}
const cards = [
  ["mate", "Checkmate in one move · 1 min"],
  ["chess", "Strategy · Untimed"],
  ["target", "Mental maths · 2 min"],
  ["order", "Sequences · 2 min"],
  ["match", "Science vocabulary · 3 min"],
] as const;
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function Games({ c }: { c: Context }) {
  const profile = c.user.practice_id,
    prefix = "vr.game.1." + profile + ".",
    pending = prefix + "pending.";
  const [round, show] = useState<Round>(),
    [stats, set] = useState<Stat[]>([]),
    [sync, status] = useState(""),
    [level, choose] = useState("beginner"),
    [storageWarning, warn] = useState(false);
  function save(key: string, val: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      warn(true);
    }
  }
  function change(r: Round) {
    save(prefix + r.game, r);
    show(r);
  }
  async function flush() {
    try {
      for (const key of Object.keys(localStorage).filter((k) =>
        k.startsWith(pending),
      )) {
        const result = read(key, null);
        if (result) {
          await api("practice", result);
          localStorage.removeItem(key);
        }
      }
      set(await api<Stat[]>("practice"));
      status("");
    } catch {
      status("Can’t sync right now. Retry when you’re online.");
    }
  }
  useEffect(() => {
    flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [profile]);
  function begin(
    game: Game,
    index = game === "mate"
      ? Math.floor(Date.now() / 86400000) % 3
      : Math.floor(Math.random() * 3),
    mode = level,
  ) {
    change({
      game,
      index,
      id: crypto.randomUUID(),
      level: mode,
      tries: 0,
      hints: 0,
      moves: [],
      done: [],
      tiles: shuffle(
        game === "order"
          ? sequences[index].length - 1
          : game === "match"
            ? 4
            : 6,
      ),
    });
  }
  function finish(r: Round, outcome: Outcome) {
    save(pending + r.id, {
      profile,
      round_id: r.id,
      game: r.game,
      tries: r.tries,
      hints: r.hints,
      outcome,
    });
    change({ ...r, outcome });
    flush();
  }
  const props = round ? { round, change, finish } : null;
  return (
    <div className="stack gameArea">
      {storageWarning && (
        <div role="alert">
          This browser can’t save your progress. Allow local storage and try
          again.
        </div>
      )}
      {sync && (
        <button className="btn" onClick={flush}>
          {sync}
        </button>
      )}
      {round && props ? (
        <div className="panel pad stack gamePanel">
          <div className="between">
            <button
              className="icon"
              aria-label="All games"
              onClick={() => show(undefined)}
            >
              <ArrowLeft />
            </button>
            <h2>{titles[round.game]}</h2>
            <button
              className="btn"
              onClick={() => {
                if (
                  round.outcome ||
                  confirm("Start over and discard this round?")
                )
                  begin(round.game, round.index, round.level);
              }}
            >
              Restart
            </button>
          </div>
          {round.game === "chess" || round.game === "mate" ? (
            <Board key={round.id} {...props} />
          ) : (
            <Mini key={round.id} {...props} />
          )}
          {round.outcome && (
            <div className="successBox stack">
              <h3>
                <CheckCircle2 size={20} />{" "}
                {round.outcome === "solved"
                  ? "Solved!"
                  : round.outcome === "draw"
                    ? "Draw"
                    : round.outcome === "white"
                      ? "White wins"
                      : "Black wins"}
              </h3>
              <p>
                {round.tries} {round.game === "chess" ? "moves" : "tries"} ·{" "}
                {round.hints} hints
              </p>
              <button
                className="btn lime"
                onClick={() =>
                  begin(round.game, (round.index + 1) % 3, round.level)
                }
              >
                {round.game === "chess" ? "Play again" : "Next round"}{" "}
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="gameGrid">
            {cards.map(([game, skill], i) => {
              const prior = read<Round | null>(prefix + game, null),
                resume = prior && !prior.outcome,
                stat = stats.find((x) => x.game === game),
                Icon = [Trophy, Shapes, Calculator, Layers, Shapes][i];
              return (
                <section
                  key={game}
                  className={"panel pad stack gameCard " + game}
                >
                  <div className="between">
                    <div className="gameIcon">
                      {i < 2 ? i ? "♞" : "♛" : <Icon />}
                    </div>
                    <small>
                      {stat
                        ? stat.rounds +
                          " finished" +
                          (stat.best
                            ? " · Best in " + stat.best + " tries"
                            : "")
                        : ""}
                    </small>
                  </div>
                  <div>
                    <h2>{titles[game]}</h2>
                    <p>{skill}</p>
                  </div>
                  {game === "chess" && (
                    <select
                      aria-label="Chess opponent"
                      value={level}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="beginner">Beginner computer</option>
                      <option value="intermediate">
                        Intermediate computer
                      </option>
                      <option value="local">Two players on this device</option>
                    </select>
                  )}
                  <div className="row wrap">
                    {resume && (
                      <button className="btn lime" onClick={() => show(prior)}>
                        Resume game
                      </button>
                    )}
                    <button
                      className={"btn " + (!resume ? "dark" : "")}
                      onClick={() => {
                        if (!resume || confirm("Replace this unfinished game?"))
                          begin(game);
                      }}
                    >
                      {resume
                        ? "New round"
                        : game === "chess"
                          ? "Play chess"
                          : game === "mate"
                            ? "Solve puzzle"
                            : "Play " + titles[game]}{" "}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
          <small>
            Unfinished games stay on this device. Finished rounds sync to your
            account. Personal bests count rounds without hints.
          </small>
        </>
      )}
    </div>
  );
}
