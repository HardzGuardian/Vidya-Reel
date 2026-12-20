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
  voice: string;
  pace: number;
};
const portraits = Object.values(
  import.meta.glob("../art/portrait*.webp", { eager: true, import: "default" }),
) as string[];
export function Render({
  initial,
  suggested,
  invalidate,
  renderWait,
  lang,
  load,
}: {
  initial: string;
  suggested: string;
  invalidate: () => void;
  renderWait: (busy: boolean) => void;
  lang: string;
  load: (file: File) => void;
}) {
  const [text, edit] = useState(initial.slice(0, 500)),
    [art, pick] = useState(7),
    [scene, select] = useState(suggested),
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
  const voice =
    mode !== "classic" && neural.includes(lang) ? "neural" : "classic";
  const seconds = Math.max(
    1,
    Math.round((text.trim().split(/\s+/).length * 40) / pace),
  );
  const diagrams: Record<string, string> = {
    none: "Presenter only",
    inertia: "Inertia · braking trolley",
    evaporation: "Evaporation · water particles",
    circuit: "Electricity · switch and bulb",
    plant: "Photosynthesis · leaf and sunlight",
  };
  const prompt =
    "Create a " +
    Math.max(4, Math.min(15, seconds)) +
    "-second portrait 9:16 educational reel featuring an original ginger cat with round glasses. Begin with a close-up, then show " +
    (scene === "none" ? "a classroom example" : diagrams[scene]) +
    ". Keep the same presenter. Accurate physics. Use a clear " +
    lang +
    " voice. Speak exactly this dialogue: " +
    text;
  function reset() {
    invalidate();
    set("");
  }
  async function useVideo(id: string) {
    const r = await fetch("/api/renders/" + id + "/video");
    if (!r.ok) throw Error("Clip is unavailable.");
    load(
      new File([await r.blob()], "illustrated-science.mp4", {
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
        scene: art === 7 ? scene : "none",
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
      <h3>Choose your presenter</h3>
      <button
        type="button"
        className={"btn " + (art === 7 ? "lime" : "")}
        aria-pressed={art === 7}
        disabled={busy}
        onClick={() => {
          if (art !== 7) reset();
          pick(7);
        }}
      >
        Animated cat teacher
      </button>
      <small>
        {art === 7
          ? "The cat moves and speaks with your narration."
          : "A still illustration with narration and captions."}
      </small>
      {art === 7 && (
        <label>
          Animated demonstration
          <select
            value={scene}
            disabled={busy}
            onChange={(e) => {
              reset();
              select(e.target.value);
            }}
          >
            {Object.entries(diagrams).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      )}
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
      <label>
        Narration · {lang}
        <textarea
          rows={6}
          disabled={busy}
          maxLength={500}
          value={text}
          placeholder="Write one short explanation in the selected language."
          onChange={(e) => {
            reset();
            edit(e.target.value);
          }}
        />
      </label>
      <small>
        {text.length}/500 characters{" "}
        {text.trim() && " · About " + seconds + " seconds"}
        {seconds > 30 ? " · Consider splitting this into two reels." : ""}
      </small>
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
        disabled={busy || text.trim().length < 6}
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
              disabled={busy || j.language !== lang}
              onClick={async () => {
                wait(true);
                renderWait(true);
                try {
                  await useVideo(j.id);
                  edit(j.script);
                  pick(j.artwork);
                  speed(j.pace);
                  select(j.scene);
                  choose(j.voice);
                } catch (e) {
                  set((e as Error).message);
                } finally {
                  wait(false);
                  renderWait(false);
                }
              }}
            >
              {j.language} · {j.artwork === 7 ? "Cat" : "Scene"} ·{" "}
              {j.script.slice(0, 23)}…
            </button>
          ))}
        <small>
          Choose a matching language on the Lesson step to reuse a clip.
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
