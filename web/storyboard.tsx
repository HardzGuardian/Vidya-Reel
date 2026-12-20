import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Trash2,
  Plus,
  WandSparkles,
} from "lucide-react";
import "./story.css";

export const cast = {
  cat: ["Milo", "ginger cat with round glasses"],
  owl: ["Tara", "owl wearing a graduation cap"],
  robot: ["Byte", "teal robot with an antenna"],
  elephant: ["Rumi", "elephant wearing a beret"],
};
const groups = {
  "Teaching tools": {
    host: "Presenter",
    focus: "Key idea",
    question: "Question",
    compare: "Compare two ideas",
    steps: "Step by step",
    timeline: "Timeline",
  },
  Maths: { fraction: "Fraction wheel", angle: "Angle" },
  "Science & geography": {
    water: "Water cycle",
    inertia: "Inertia · braking trolley",
    evaporation: "Evaporation · particles",
    circuit: "Electric circuit",
    plant: "Photosynthesis",
  },
  "Music & art": { sound: "Sound waves", colours: "RGB light mixing" },
};
export const visuals: Record<string, string> = Object.assign(
  {},
  ...Object.values(groups),
);
type Presenter = keyof typeof cast;
export type Scene = {
  presenter: Presenter;
  visual: string;
  narration: string;
  label: string;
};
export type Board = { subject: string; scenes: Scene[] };
export const blank = (
  narration = "",
  visual = "host",
  presenter: Presenter = "cat",
): Scene => ({ presenter, visual, narration, label: "" });
const hints: Record<string, string> = {
  host: "Heading (optional)",
  focus: "Key idea",
  question: "Question on screen",
  compare: "Two items, e.g. Noun | Verb",
  steps: "2–4 steps, e.g. Input | Process | Output",
  timeline: "2–4 events, e.g. 1947 | 1950",
  fraction: "Fraction, e.g. 3/4",
  angle: "Angle in degrees, e.g. 60",
};
export function problem(s: Scene) {
  const v = s.visual,
    label = s.label.trim();
  const numeric = label.replace(/[०-९]/g, (digit) =>
    String(digit.charCodeAt(0) - 0x966),
  );
  if (!/[\p{L}\p{Nd}]/u.test(s.narration)) return "Add narration.";
  if (s.narration.trim().length > 500)
    return "Split this scene into shorter parts.";
  if (s.narration.split(/\s+/).some((w) => w.length > 35))
    return "Split long words or links.";
  if (v === "fraction") {
    const [a, b] = numeric.split("/").map(Number);
    if (!/^\d{1,2}\s*\/\s*\d{1,2}$/.test(numeric) || !a || a > b || b > 16)
      return "Use a fraction up to 1 with 1–16 parts.";
  }
  if (
    v === "angle" &&
    (!/^\d{1,3}\s*°?$/.test(numeric) ||
      parseInt(numeric) < 1 ||
      parseInt(numeric) > 180)
  )
    return "Choose 1–180 degrees.";
  if (["steps", "compare", "timeline"].includes(v)) {
    const items = label.split("|");
    if (
      items.length < 2 ||
      items.length > (v === "compare" ? 2 : 4) ||
      items.some((w) => !w.trim() || w.trim().length > 36)
    )
      return "Separate short items (up to 36 characters each) with |.";
  }
  if (["question", "focus"].includes(v) && !label)
    return "Add text for the screen.";
  return "";
}
const portrait = (who: Presenter) => "/api/renders/characters/" + who;
function Preview({ board, index }: { board: Board; index: number }) {
  const scene = board.scenes[index];
  const incomplete = board.scenes.some(problem);
  const payload = problem(scene)
    ? ""
    : JSON.stringify(incomplete ? { ...board, scenes: [scene] } : board);
  const position = incomplete ? 0 : index;
  const [image, show] = useState("");
  const [failed, fail] = useState(false);
  useEffect(() => {
    show("");
    fail(false);
    if (!payload) return;
    const controller = new AbortController();
    let url = "";
    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/renders/preview?position=" + position, {
          method: "POST",
          headers: { "X-Vidya": "school", "Content-Type": "application/json" },
          signal: controller.signal,
          body: payload,
        });
        if (!r.ok) throw Error();
        const blob = await r.blob();
        if (!controller.signal.aborted) {
          url = URL.createObjectURL(blob);
          show(url);
        }
      } catch {
        if (!controller.signal.aborted) fail(true);
      }
    }, 260);
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [payload, position]);
  return (
    <div className="scenePreview">
      <img
        src={image || portrait(scene.presenter)}
        alt={image ? "Scene preview" : cast[scene.presenter][0]}
      />
      <small>
        {failed
          ? "Preview unavailable"
          : image
            ? "Scene " + (index + 1) + " of " + board.scenes.length
            : cast[scene.presenter][0]}
      </small>
    </div>
  );
}
export function Storyboard({
  board,
  index,
  select,
  change,
  arrange,
  busy,
  lang,
}: {
  board: Board;
  index: number;
  select: (i: number) => void;
  change: (scenes: Scene[], i: number) => void;
  arrange: () => void;
  busy: boolean;
  lang: string;
}) {
  const scenes = board.scenes,
    s = scenes[index];
  const patch = (values: Partial<Scene>) =>
    change(
      scenes.map((row, i) => (i === index ? { ...row, ...values } : row)),
      index,
    );
  function insert(scene: Scene) {
    const next = scenes.slice();
    next.splice(index + 1, 0, scene);
    change(next, index + 1);
  }
  function move(to: number) {
    const next = scenes.slice();
    next.splice(index, 1);
    next.splice(to, 0, s);
    change(next, to);
  }
  return (
    <div className="storyEditor">
      <div className="storyBar">
        <h3>Storyboard</h3>
        {scenes.length === 1 && (
          <button
            type="button"
            disabled={busy || !s.narration.trim()}
            onClick={arrange}
          >
            <WandSparkles size={16} />
            Auto-arrange
          </button>
        )}
        <button
          type="button"
          disabled={busy || scenes.length >= 8}
          onClick={() => insert(blank("", "host", s.presenter))}
        >
          <Plus size={16} />
          Add scene
        </button>
      </div>
      {scenes.length === 1 ? (
        <small>
          Paste your script to suggest visuals and presenters. Each sentence
          becomes a scene, or use line breaks to group sentences.
        </small>
      ) : (
        <div className="shotTabs">
          {scenes.map((row, i) => (
            <button
              type="button"
              key={i}
              aria-label={"Scene " + (i + 1)}
              aria-pressed={i === index}
              onClick={() => select(i)}
              title={row.narration}
            >
              <img src={portrait(row.presenter)} alt="" />
              {i + 1}
              {problem(row) ? " !" : ""}
            </button>
          ))}
        </div>
      )}
      <div className="storyCard">
        <div className="storyBar">
          <strong>Scene {index + 1}</strong>
          {scenes.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Move earlier"
                title="Move earlier"
                disabled={busy || index === 0}
                onClick={() => move(index - 1)}
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Move later"
                title="Move later"
                disabled={busy || index === scenes.length - 1}
                onClick={() => move(index + 1)}
              >
                <ArrowRight size={16} />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Duplicate scene"
            title="Duplicate scene"
            disabled={busy || scenes.length >= 8}
            onClick={() => insert({ ...s })}
          >
            <Copy size={16} />
          </button>
          {scenes.length > 1 && (
            <button
              type="button"
              aria-label="Remove scene"
              title="Remove scene"
              disabled={busy}
              onClick={() =>
                change(
                  scenes.filter((_, i) => i !== index),
                  Math.min(index, scenes.length - 2),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
        <div className="personas">
          {(Object.keys(cast) as Presenter[]).map((id) => (
            <button
              type="button"
              aria-label={"Animated " + id + " teacher"}
              key={id}
              disabled={busy}
              aria-pressed={s.presenter === id}
              onClick={() => patch({ presenter: id })}
            >
              <img src={portrait(id)} alt="" />
              {cast[id][0]}
            </button>
          ))}
        </div>
        {scenes.length > 1 && (
          <button
            className="allCast"
            type="button"
            disabled={
              busy || scenes.every((row) => row.presenter === s.presenter)
            }
            onClick={() =>
              change(
                scenes.map((row) => ({ ...row, presenter: s.presenter })),
                index,
              )
            }
          >
            Use {cast[s.presenter][0]} in every scene
          </button>
        )}
        <div className="storyBody">
          <div>
            <label>
              Visual
              <select
                aria-label="Visual"
                disabled={busy}
                value={s.visual}
                onChange={(e) => patch({ visual: e.target.value, label: "" })}
              >
                {Object.entries(groups).map(([name, entries]) => (
                  <optgroup label={name} key={name}>
                    {Object.entries(entries).map(([id, text]) => (
                      <option value={id} key={id}>
                        {text}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {hints[s.visual] && (
              <label>
                {hints[s.visual]}
                <input
                  aria-label="On-screen text"
                  disabled={busy}
                  value={s.label}
                  maxLength={96}
                  onChange={(e) => patch({ label: e.target.value })}
                />
              </label>
            )}
            <label>
              Narration · {lang}
              <textarea
                disabled={busy}
                maxLength={scenes.length === 1 ? 750 : 500}
                rows={4}
                value={s.narration}
                onChange={(e) => patch({ narration: e.target.value })}
                placeholder="Write one short explanation in the selected language."
              />
            </label>
          </div>
          <Preview board={board} index={index} />
        </div>
      </div>
    </div>
  );
}
