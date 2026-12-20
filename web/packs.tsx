import { useState, useEffect } from "react";
import { createStore, del, keys, get, set } from "idb-keyval";
import { queue } from "./offline";
import { media, type Reel } from "./api";

const enc = new TextEncoder();
const db = () => createStore("vidya-lessons-v1", "lessons");
type Pack = {
  until: number;
  iv: Uint8Array<ArrayBuffer>;
  salt: Uint8Array<ArrayBuffer>;
  cipher: ArrayBuffer;
};
type Lesson = Pick<Reel, "id" | "title" | "question" | "choices" | "source"> & {
  profile: string;
  url: string;
  until: number;
};
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, hash: "SHA-256", iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
function name(profile: string, id: number) {
  return profile + "/" + id;
}
const clock = (until: number) => new Date(until).toLocaleString();
async function savePack(r: Reel, profile: string, password: string) {
  const worker = await navigator.serviceWorker.register("/offline-worker.js");
  await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) =>
      setTimeout(() => reject(Error("Offline reader unavailable.")), 20000),
    ),
  ]);
  if (!worker.active) throw Error("Retry after refreshing the page.");
  const response = await fetch(media(r.id, true));
  if (!response.ok) throw Error("This lesson is no longer available.");
  if (Number(response.headers.get("content-length")) > 45 * 1024 * 1024)
    throw Error("Choose a clip smaller than 45 MB.");
  const blob = await response.blob();
  const until = Date.now() + 86400000,
    iv = random(12),
    salt = random(16);
  const { id, title, question, choices, source } = r;
  const header = enc.encode(
    JSON.stringify({ profile, id, title, question, choices, source, until }),
  );
  const data = await new Blob([
    new Uint32Array([header.byteLength]),
    header,
    blob,
  ]).arrayBuffer();
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await keyFor(password, salt),
    data,
  );
  await set(name(profile, id), { until, iv, salt, cipher }, db());
  return until;
}

async function unlock(id: string, password: string): Promise<Lesson> {
  const pack = await get<Pack>(id, db());
  if (!pack || pack.until <= Date.now()) throw Error("Expired");
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: pack.iv },
    await keyFor(password, pack.salt),
    pack.cipher,
  );
  const offset = 4 + new Uint32Array(data, 0, 1)[0];
  const info = JSON.parse(new TextDecoder().decode(data.slice(4, offset)));
  if (info.until !== pack.until || name(info.profile, info.id) !== id)
    throw Error("Invalid");
  return {
    ...info,
    url: URL.createObjectURL(
      new Blob([data.slice(offset)], { type: "video/mp4" }),
    ),
  };
}

export async function prune(profile?: string, reels: Reel[] = []) {
  const store = db(),
    ids = await keys<string>(store);
  const current = new Set(reels.map((x) => name(profile || "", x.id)));
  for (const id of ids) {
    if (profile && id.startsWith(profile + "/") && !current.has(id))
      await del(id, store);
    else if (((await get<Pack>(id, store))?.until || 0) <= Date.now())
      await del(id, store);
  }
}

export function Download({ r, profile }: { r: Reel; profile: string }) {
  const [until, saved] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const id = name(profile, r.id);
  useEffect(() => {
    get<Pack>(id, db())
      .then((p) => {
        if (p && p.until > Date.now()) saved(p.until);
      })
      .catch(() => warn("Offline storage unavailable."));
  }, [id]);
  if (!navigator.serviceWorker || !crypto.subtle) return null;
  return (
    <details className="downloadPack">
      <summary>Keep offline for 24 hours</summary>
      {until ? (
        <>
          <p>Saved on this device until {clock(until)}.</p>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await del(id, db());
              saved(0);
            }}
          >
            Remove download
          </button>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const password = String(new FormData(form).get("passphrase"));
            wait(true);
            warn("");
            try {
              saved(await savePack(r, profile, password));
              form.reset();
            } catch (err) {
              warn((err as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <small>
            Use a personal device. This encrypted copy can stay available while
            offline even if the teacher withdraws it. Reopen VidyaReel on this
            browser to study.
          </small>
          <label>
            Offline passphrase
            <input
              type="password"
              name="passphrase"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              placeholder="At least 10 characters"
              required
            />
          </label>
          <small>Choose a separate passphrase. It cannot be recovered.</small>
          <button className="btn" disabled={busy}>
            {busy ? "Preparing download…" : "Download lesson"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
export function OfflineReader() {
  const [packs, list] = useState<[string, number][]>([]),
    [lesson, open] = useState<Lesson>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [answered, answer] = useState(false);
  useEffect(() => {
    const online = () => location.reload();
    window.addEventListener("online", online);
    async function load() {
      await prune();
      const store = db(),
        result: [string, number][] = [];
      for (const id of await keys<string>(store)) {
        const pack = await get<Pack>(id, store);
        if (pack) result.push([id, pack.until]);
      }
      list(result);
    }
    load().catch(() => warn("Offline storage unavailable."));
    return () => window.removeEventListener("online", online);
  }, []);
  useEffect(() => {
    if (!lesson) return;
    const expiry = setTimeout(
      () => {
        open(undefined);
        list((p) => p.filter(([, t]) => t > Date.now()));
        prune().catch(() => {});
      },
      Math.max(0, lesson.until - Date.now()),
    );
    return () => {
      URL.revokeObjectURL(lesson.url);
      clearTimeout(expiry);
    };
  }, [lesson]);
  return (
    <main className="offlineReader panel pad stack">
      <h2>VidyaReel · Offline</h2>
      {lesson ? (
        <>
          <h3>{lesson.title}</h3>
          <video controls playsInline src={lesson.url} />
          <small>{lesson.source}</small>
          <h3>{lesson.question}</h3>
          {lesson.choices.map((choice, i) => (
            <button
              className="btn"
              key={i}
              disabled={answered}
              onClick={() => {
                try {
                  queue(lesson.profile, lesson.id, i, crypto.randomUUID());
                  answer(true);
                } catch {
                  warn("Could not save this answer.");
                }
              }}
            >
              {choice}
            </button>
          ))}
          {answered && (
            <p>
              Answer saved for sync. Sign in to the same account when online.
            </p>
          )}
          <button className="btn dark" onClick={() => open(undefined)}>
            Lock lesson
          </button>
        </>
      ) : (
        <>
          <p>
            {packs.length
              ? "Unlock a download using its offline passphrase."
              : "Connect to your school to open the feed."}
          </p>
          {packs.map(([id, until], i) => (
            <form
              className="stack"
              key={id}
              onSubmit={async (e) => {
                e.preventDefault();
                const password = String(
                  new FormData(e.currentTarget).get("key"),
                );
                wait(true);
                warn("");
                try {
                  open(await unlock(id, password));
                  answer(false);
                } catch {
                  warn("Check your passphrase or download the lesson again.");
                } finally {
                  wait(false);
                }
              }}
            >
              <label>
                Lesson {i + 1} · Expires {clock(until)}
                <input
                  type="password"
                  autoComplete="off"
                  name="key"
                  required
                  placeholder="Offline passphrase"
                />
              </label>
              <button className="btn lime" disabled={busy}>
                Unlock lesson
              </button>
            </form>
          ))}
          <button className="btn" onClick={() => location.reload()}>
            Retry connection
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
