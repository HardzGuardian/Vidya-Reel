import { useEffect, useState } from "react";
import { media } from "./api";
const prefix = (id: string) => "vr.offline." + id + ".";
export function queue(
  profile: string,
  reel: number,
  choice: number,
  id: string,
) {
  localStorage.setItem(
    prefix(profile) + id,
    JSON.stringify({ reel, choice, request_id: id, offline_profile: profile }),
  );
  window.dispatchEvent(new Event("practiceQueued"));
}
export function useSync(
  profile: string | undefined,
  refresh: () => Promise<void>,
) {
  const [message, notify] = useState("");
  useEffect(() => {
    notify("");
    if (!profile) return;
    let active = true,
      running = false;
    async function sync() {
      if (!profile || running) return;
      running = true;
      let changed = false,
        skipped = false;
      try {
        const keys = Object.keys(localStorage).filter((k) =>
          k.startsWith(prefix(profile)),
        );
        if (!keys.length) return;
        for (const key of keys) {
          if (!active) return;
          const data = JSON.parse(localStorage.getItem(key) || "null");
          if (!data) continue;
          const response = await fetch(
            "/api/reels/" + Number(data.reel) + "/attempts",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Vidya": "school",
              },
              body: JSON.stringify(data),
            },
          );
          if (!response.ok && response.status !== 404) throw new Error();
          if (!active) return;
          if (response.ok)
            window.dispatchEvent(
              new CustomEvent("syncedQuiz", {
                detail: { ...data, ...(await response.json()) },
              }),
            );
          else skipped = true;
          localStorage.removeItem(key);
          changed = true;
        }
        if (active && changed) {
          notify(
            skipped
              ? "A lesson is no longer available. Its offline answer wasn’t recorded."
              : "",
          );
          await refresh();
        }
      } catch {
        if (active) notify("Offline practice pending. Reconnect to sync.");
      } finally {
        running = false;
      }
    }
    sync();
    const retry = window.setInterval(sync, 30000);
    window.addEventListener("online", sync);
    window.addEventListener("practiceQueued", sync);
    return () => {
      active = false;
      clearInterval(retry);
      window.removeEventListener("online", sync);
      window.removeEventListener("practiceQueued", sync);
    };
  }, [profile]);
  return message;
}
export function useClip(id: number, low = false) {
  const [url, set] = useState(""),
    [working, wait] = useState(false),
    [error, tell] = useState("");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function prepare() {
    wait(true);
    tell("");
    try {
      const r = await fetch(media(id, low));
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      if (blob.size > 80 * 1024 * 1024)
        tell("Choose a smaller reel for offline practice.");
      else set(URL.createObjectURL(blob));
    } catch {
      tell("Connect to the school to prepare this lesson.");
    } finally {
      wait(false);
    }
  }
  return { url, working, error, prepare };
}
