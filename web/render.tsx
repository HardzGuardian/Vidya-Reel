import { useState, useEffect } from "react";
import { api } from "./api";
type Job = {
  id: string;
  state: string;
  language: string;
  script: string;
  artwork: number;
};
const portraits = Object.values(
  import.meta.glob("../art/portrait*.webp", { eager: true, import: "default" }),
) as string[];
export function Render({
  initial,
  lang,
  load,
}: {
  initial: string;
  lang: string;
  load: (file: File) => void;
}) {
  const [text, edit] = useState(initial.slice(0, 500)),
    [art, pick] = useState(7),
    [status, set] = useState(""),
    [busy, wait] = useState(false),
    [jobs, list] = useState<Job[]>([]);
  useEffect(() => {
    api<Job[]>("renders")
      .then(list)
      .catch(() => set("Could not load recent clips."));
  }, []);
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
    set("Scheduling your render…");
    try {
      let job = await api<Job>("renders", {
        script: text,
        artwork: art,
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
    }
  }
  return (
    <div className="stack">
      <h3>Choose your presenter</h3>
      <button
        type="button"
        className={"btn " + (art === 7 ? "lime" : "")}
        aria-pressed={art === 7}
        onClick={() => pick(7)}
      >
        Animated cat teacher
      </button>
      <small>
        {art === 7
          ? "The cat moves and speaks with your narration."
          : "A still illustration with narration and captions."}
      </small>
      <label>
        Narration · {lang}
        <textarea
          rows={4}
          maxLength={500}
          value={text}
          placeholder="Write one short explanation in the selected language."
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <small>Or choose an illustrated scene</small>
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
            onClick={() => pick(i)}
          >
            <img src={url} />
          </button>
        ))}
      </div>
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
              onClick={() => useVideo(j.id).catch((e) => set(e.message))}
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
        <textarea
          rows={5}
          readOnly
          value={
            "Create a 12-second portrait 9:16 science reel featuring an original ginger cat with round glasses. Illustrate the concept with one classroom example. Use a clear " +
            lang +
            " voice. Dialogue: " +
            text
          }
        />
      </details>
    </div>
  );
}
