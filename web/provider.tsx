import { useEffect, useState } from "react";
import { api } from "./api";

type Job = {
  id: number;
  name: string;
  state: string;
  estimate: number;
  prompt: string;
  duration: number;
  language: string;
  provider_id?: string;
};
type Overview = {
  enabled: boolean;
  rate: number;
  held: number;
  cap: number;
  jobs: Job[];
};
const usd = (cents: number) => "$" + (cents / 100).toFixed(2);
type Input = {
  prompt: string;
  lang: string;
  seconds: number;
  load: (file: File) => void;
  disabled: boolean;
};
export function Provider({ input }: { input?: Input }) {
  const [info, update] = useState<Overview>(),
    [err, error] = useState(""),
    [busy, wait] = useState(false),
    [notice, notify] = useState("");
  async function sync() {
    update(await api<Overview>("provider"));
  }
  useEffect(() => {
    sync().catch((e) => error(e.message));
  }, []);
  async function action(task: () => Promise<unknown>, message = "") {
    wait(true);
    error("");
    notify("");
    try {
      await task();
      await sync();
      notify(message);
    } catch (e) {
      error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const locked = busy || input?.disabled;
  const seconds = Math.min(15, Math.max(4, input?.seconds || 5));
  const price = Math.ceil(((info?.rate || 0) * seconds) / 100);
  async function download(id: number) {
    if (!input) return;
    const response = await fetch("/api/provider/" + id + "/clip");
    if (!response.ok)
      throw Error(
        (await response.json()).detail || "Could not download this video.",
      );
    input.load(
      new File([await response.blob()], "seedance.mp4", { type: "video/mp4" }),
    );
  }
  return (
    <div className={"stack providerJobs " + (input ? "" : "panel pad")}>
      <div className="between">
        <h3>Higgsfield · Seedance 2.0</h3>
        <button
          type="button"
          className="btn"
          disabled={locked}
          onClick={() => action(sync)}
        >
          Reload
        </button>
      </div>
      {info && !info.enabled && (
        <p>
          Paid generation is off.{" "}
          {input
            ? "You can still copy the prompt or render locally."
            : "An operator must set school limits and connect a server-side API key."}
        </p>
      )}
      {info?.enabled && (
        <>
          <p>
            School reservations · {usd(info.held)} of {usd(info.cap)} USD
          </p>
          <small>
            These are lifetime estimates. Verify actual charges in the provider
            console.
          </small>
        </>
      )}
      {input && info?.enabled && (
        <>
          <small>
            The administrator will see this prompt. Approval sends the displayed
            text to Higgsfield. Exclude student names and private material.
          </small>
          {input.seconds > 15 ? (
            <p>
              Shorten the narration to fit 15 seconds before requesting this
              clip.
            </p>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={
                locked || !input.seconds || price + info.held > info.cap
              }
              onClick={() =>
                action(
                  () =>
                    api("provider", {
                      language: input.lang,
                      prompt: input.prompt,
                      duration: seconds,
                      estimate: price,
                    }),
                  "Sent for school approval.",
                )
              }
            >
              Request approval · {seconds}s at 720p · {usd(price)}
            </button>
          )}
        </>
      )}
      {err && <p role="alert">{err}</p>}
      {notice && <p role="status">{notice}</p>}
      {info?.jobs.map((j) => (
        <section className="stack" key={j.id}>
          <b>
            #{j.id} · {j.name} · {j.state}
          </b>
          <small>
            {j.language} · {j.duration}s · {usd(j.estimate)} reserved estimate
          </small>
          <p>{j.prompt}</p>
          {j.provider_id && <small>Provider ID · {j.provider_id}</small>}
          {!input && j.state === "review" && (
            <div className="row wrap">
              <button
                type="button"
                className="btn"
                disabled={locked}
                onClick={() =>
                  action(() =>
                    api("provider/" + j.id, { action: "decline" }, "PUT"),
                  )
                }
              >
                Decline
              </button>
              <button
                type="button"
                className="btn lime"
                disabled={
                  locked || !info.enabled || info.held + j.estimate > info.cap
                }
                onClick={() => {
                  if (
                    confirm(
                      "Send this prompt to Higgsfield and authorize a paid render estimated at " +
                        usd(j.estimate) +
                        " USD?",
                    )
                  )
                    action(() =>
                      api(
                        "provider/" + j.id,
                        { action: "approve", confirmed_cents: j.estimate },
                        "PUT",
                      ),
                    );
                }}
              >
                Approve paid render · {usd(j.estimate)}
              </button>
            </div>
          )}
          {["unknown", "submitting"].includes(j.state) && (
            <strong>
              Check the provider console before any further submission. The
              reservation stays in place.
            </strong>
          )}
          {j.provider_id && ["in_progress", "queued"].includes(j.state) && (
            <button
              type="button"
              className="btn"
              disabled={locked}
              onClick={() =>
                action(() => api("provider/" + j.id + "/refresh", {}))
              }
            >
              Check generation
            </button>
          )}
          {input && j.state === "completed" && (
            <button
              className="btn"
              type="button"
              disabled={locked || input.lang !== j.language}
              onClick={() =>
                action(
                  () => download(j.id),
                  "Imported. Review the clip before saving.",
                )
              }
            >
              Use this MP4
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
