import {
  Storyboard,
  blank,
  problem,
  cast,
  visuals,
  type Board,
  type Scene,
} from "./storyboard";
import { Provider } from "./provider";
import { useState, useEffect } from "react";
import { api } from "./api";
type Job = {
  id: string;
  state: string;
  language: string;
  script: string;
  artwork: number;
  scene: string;
  storyboard?: Board;
  voice: string;
  pace: number;
};
const portraits = Object.values(
  import.meta.glob("../art/portrait*.webp", { eager: true, import: "default" }),
) as string[];
export function Render({
  initial,
  planned,
  subject,
  title,
  active,
  invalidate,
  renderWait,
  lang,
  load,
}: {
  initial: string;
  planned?: Board;
  subject: string;
  title: string;
  active: boolean;
  invalidate: () => void;
  renderWait: (busy: boolean) => void;
  lang: string;
  load: (file: File) => void;
}) {
  const [scenes, edit] = useState<Scene[]>(
      () => planned?.scenes || [blank(initial.slice(0, 750))],
    ),
    [index, select] = useState(0),
    [art, pick] = useState(7),
    [neural, voices] = useState<string[]>([]),
    [mode, choose] = useState("auto"),
    [pace, speed] = useState(100),
    [status, set] = useState(""),
    [busy, wait] = useState(false),
    [jobs, list] = useState<Job[]>([]);
  useEffect(() => {
    api<string[]>("renders/voices")
      .then(voices)
      .catch(() => voices([]));
    api<Job[]>("renders")
      .then(list)
      .catch(() => set("Could not load recent clips."));
  }, []);
  const text = scenes.map((row) => row.narration.trim()).join("\n");
  const board = { subject, scenes };
  const invalid = scenes.findIndex((row) => problem(row));
  const issue =
    text && (text.trim().length < 6 || !/\p{L}/u.test(text))
      ? "Enter at least six characters including spoken words."
      : art !== 7
        ? text.length > 500
          ? "Still illustrations support up to 500 characters."
          : ""
        : text.length > 750
          ? "Shorten your narration to 750 characters."
          : invalid < 0
            ? ""
            : "Scene " + (invalid + 1) + " · " + problem(scenes[invalid]);
  const voice =
    mode !== "classic" && neural.includes(lang) ? "neural" : "classic";
  const seconds = Math.max(
    1,
    Math.round(
      (text.trim().split(/\s+/).length * 40) / pace +
        (art === 7
          ? scenes.filter((row) => row.visual === "question").length * 1.6
          : 0),
    ),
  );
  const prompt =
    "Create a " +
    Math.max(4, Math.min(15, seconds)) +
    "-second 9:16 educational video about " +
    subject +
    ". Original cartoon teachers. Clear " +
    lang +
    " dialogue, in order. " +
    scenes
      .map(
        (s, i) =>
          i +
          1 +
          ". " +
          cast[s.presenter][1] +
          ", " +
          visuals[s.visual] +
          (s.label ? " (" + s.label + ")" : "") +
          '. Say "' +
          s.narration.trim() +
          '"',
      )
      .join(" ");
  function change(rows: Scene[], i: number) {
    reset();
    edit(rows);
    select(i);
  }
  async function arrange() {
    wait(true);
    renderWait(true);
    try {
      const result = await api<Board>("renders/plan", {
        subject,
        title,
        script: text,
        presenter: scenes[0].presenter,
      });
      change(result.scenes, 0);
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
      renderWait(false);
    }
  }
  function reset() {
    invalidate();
    set("");
  }
  async function useVideo(id: string) {
    const r = await fetch("/api/renders/" + id + "/video");
    if (!r.ok) throw Error("Clip is unavailable.");
    load(
      new File([await r.blob()], "vidyareel-lesson.mp4", {
        type: "video/mp4",
      }),
    );
    set("Ready. Preview your clip below before continuing.");
  }
  async function start() {
    wait(true);
    renderWait(true);
    set("Scheduling your render…");
    try {
      let job = await api<Job>("renders", {
        script: text,
        artwork: art,
        storyboard: art === 7 ? board : undefined,
        voice,
        pace,
        language: lang,
      });
      for (
        let n = 0;
        n < 200 && ["rendering", "queued"].includes(job.state);
        n++
      ) {
        set(
          job.state === "queued"
            ? "Waiting for the renderer…"
            : "Adding narration and captions…",
        );
        await new Promise((r) => setTimeout(r, 1200));
        job = await api<Job>("renders/" + job.id);
      }
      if (job.state === "ready") {
        await useVideo(job.id);
        list(await api<Job[]>("renders"));
      } else
        set(
          job.state === "failed"
            ? "Render failed. Check the script and retry."
            : "Still processing. Check recent clips later.",
        );
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
      renderWait(false);
    }
  }
  return (
    <div className="stack">
      {active && art === 7 && (
        <Storyboard
          board={board}
          index={index}
          select={select}
          change={change}
          arrange={arrange}
          busy={busy}
          lang={lang}
        />
      )}
      {art !== 7 && (
        <>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              reset();
              pick(7);
            }}
          >
            Return to animated scenes
          </button>
          <label>
            Narration · {lang}
            <textarea rows={5} value={text} readOnly />
          </label>
          <small>
            Edit the narration in your storyboard. This illustration replaces
            all scene visuals for this render.
          </small>
        </>
      )}
      <small>
        {text.length}/{art === 7 ? 750 : 500} characters{" "}
        {text && " · About " + seconds + " seconds"}
      </small>
      {issue && text && <small role="status">{issue}</small>}
      <div className="fields">
        <label>
          Voice
          <select
            value={voice}
            disabled={busy || !neural.includes(lang)}
            onChange={(e) => {
              reset();
              choose(e.target.value);
            }}
          >
            {neural.includes(lang) && (
              <option value="neural">Neural · local</option>
            )}
            <option value="classic">Standard · local</option>
          </select>
        </label>
        <label>
          Speaking pace
          <select
            disabled={busy}
            value={pace}
            onChange={(e) => {
              reset();
              speed(Number(e.target.value));
            }}
          >
            <option value={85}>Slow</option>
            <option value={100}>Natural</option>
            <option value={115}>Brisk</option>
          </select>
        </label>
      </div>
      <details>
        <summary>Use a still illustration</summary>
        <div className="illustrations">
          {portraits.map((url, i) => (
            <button
              key={i}
              type="button"
              aria-label={
                [
                  "Space",
                  "Motion",
                  "Atoms",
                  "Plants",
                  "Electricity",
                  "Chemistry",
                  "DNA",
                ][i]
              }
              aria-pressed={i === art}
              disabled={busy}
              onClick={() => {
                reset();
                pick(i);
              }}
            >
              <img src={url} />
            </button>
          ))}
        </div>
      </details>
      <button
        type="button"
        className="btn dark"
        disabled={busy || !!issue || text.trim().length < 6}
        onClick={start}
      >
        Render narrated MP4
      </button>
      {status && <p role="status">{status}</p>}
      <details>
        <summary>Recent clips</summary>
        {jobs
          .filter((j) => j.state === "ready")
          .map((j) => (
            <button
              key={j.id}
              type="button"
              className="btn full"
              disabled={
                busy ||
                j.language !== lang ||
                (!!j.storyboard && j.storyboard.subject !== subject)
              }
              onClick={async () => {
                wait(true);
                renderWait(true);
                try {
                  await useVideo(j.id);
                  edit(
                    j.storyboard?.scenes || [
                      blank(j.script, j.scene === "none" ? "host" : j.scene),
                    ],
                  );
                  select(0);
                  pick(j.artwork);
                  speed(j.pace);

                  choose(j.voice);
                } catch (e) {
                  set((e as Error).message);
                } finally {
                  wait(false);
                  renderWait(false);
                }
              }}
            >
              {j.language} ·{" "}
              {j.storyboard
                ? j.storyboard.subject +
                  " · " +
                  j.storyboard.scenes.length +
                  " scenes"
                : j.artwork === 7
                  ? "Cat"
                  : "Still"}{" "}
              · {j.script.slice(0, 23)}…
            </button>
          ))}
        <small>
          Choose a matching subject and language on the Lesson step to reuse a
          clip.
        </small>
      </details>
      <details>
        <summary>Use Higgsfield instead</summary>
        <p>
          Copy this prompt into your video tool and upload its MP4 below. Check
          generation costs in that service.
        </p>
        <textarea rows={5} readOnly value={prompt} />
        <Provider
          input={{
            prompt,
            lang,
            seconds: text.trim().length >= 6 ? seconds : 0,
            load,
            disabled: busy,
          }}
        />
      </details>
    </div>
  );
}
