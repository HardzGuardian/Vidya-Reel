import {
  Camera,
  ArrowLeft,
  BookOpen,
  Clapperboard,
  FileUp,
  Plus,
  Play,
} from "lucide-react";
import React, { useEffect, useState, useRef } from "react";
import {
  Sparkles,
  Check,
  ArrowRight,
  Gamepad2,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { samples, art, captions, posters } from "./model";
import { quiz } from "./questions.mjs";
export function question(l) {
  return l.quiz || quiz[l.cover];
}
export function Quiz({ l, app, done, label = "Next reel" }) {
  const { data, update } = app,
    [choice, pick] = useState(null),
    q = question(l),
    correct = q[4],
    right = choice === correct,
    attempted = choice !== null;
  function choose(i) {
    if (attempted) return;
    pick(i);
    update({ scores: { ...data.scores, [l.id]: i === correct } });
  }
  return (
    <div className="quiz stack">
      <small>
        {attempted ? (right ? "Correct!" : "Let’s review") : "QUICK QUIZ"}
      </small>
      <h3>{q[0]}</h3>
      {q.slice(1, 4).map((v, i) => (
        <button
          key={i}
          className={
            attempted && i === correct ? "right" : i === choice ? "miss" : ""
          }
          disabled={attempted}
          onClick={() => choose(i)}
        >
          <b>{"ABC"[i]}</b>
          {v}
          {attempted && i === correct && <Check size={18} />}
        </button>
      ))}
      {attempted && <p>{l.explanation || l.scenes[1]}</p>}
      <button className="btn dark" onClick={done}>
        {attempted ? label : "Skip question"} <ArrowRight size={16} />
      </button>
    </div>
  );
}
function shuffle(list) {
  let a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function Practice({ app }) {
  const { data, lessons, go } = app,
    [round, newRound] = useState(0),
    [deck, setDeck] = useState(() => shuffle(lessons)),
    [pos, next] = useState(0),
    wrong = lessons.filter((l) => data.scores?.[l.id] === false);
  function start(list) {
    newRound(round + 1);
    setDeck(shuffle(list));
    next(0);
  }
  return (
    <div className="slim stack">
      <div className="between">
        <h1>Quiz break</h1>
        <button className="btn" onClick={() => go("Match game")}>
          Play match game
        </button>
      </div>
      <p>
        {lessons.filter((l) => data.scores?.[l.id]).length} of {lessons.length}{" "}
        correct on your latest attempts
      </p>
      <div className="track">
        <div style={{ width: (100 * pos) / deck.length + "%" }} />
      </div>
      {pos < deck.length ? (
        <div className="panel pad">
          <Quiz
            key={round + ":" + pos + ":" + deck[pos].id}
            app={app}
            l={deck[pos]}
            done={() => next(pos + 1)}
            label="Continue"
          />
        </div>
      ) : (
        <div className="panel pad stack">
          <Trophy />
          <h2>Round complete</h2>
          <button className="btn dark" onClick={() => start(lessons)}>
            New round
          </button>
        </div>
      )}
      {wrong.length > 0 && (
        <button className="btn" onClick={() => start(wrong)}>
          Practice missed questions ({wrong.length})
        </button>
      )}
    </div>
  );
}
export function Game({ app }) {
  const { data, update, go } = app,
    [deck, deal] = useState(() => shuffle(quiz).slice(0, 4)),
    [defs, setDefs] = useState(() => shuffle(deck)),
    [selected, set] = useState(null),
    [matches, match] = useState([]),
    [moves, inc] = useState(0),
    [msg, tell] = useState("Choose a term, then tap its meaning.");
  function play(q) {
    if (!selected) return;
    inc(moves + 1);
    set(null);
    if (q !== selected) return tell("Try again. Choose a term first.");
    match([...matches, q]);
    tell("Correct match!");
    if (matches.length === 3)
      update({ best: Math.min(data.best || Infinity, moves + 1) });
  }
  function reset() {
    const d = shuffle(quiz).slice(0, 4);
    deal(d);
    setDefs(shuffle(d));
    match([]);
    inc(0);
    set(null);
    tell("Choose a term, then tap its meaning.");
  }
  return (
    <div className="stack slim">
      <h1>Science match</h1>
      <div className="between">
        <b>
          {moves} moves · Best {data.best || "—"}
        </b>
        <button className="btn" onClick={reset}>
          New game
        </button>
      </div>
      {matches.length === 4 ? (
        <div className="panel pad stack">
          <Trophy />
          <h2>All four pairs in {moves} moves!</h2>
          <button className="btn lime" onClick={reset}>
            Play again
          </button>
          <button className="btn" onClick={() => go("Quiz break")}>
            Try a quiz
          </button>
        </div>
      ) : (
        <>
          <p role="status">
            {msg} {matches.length}/4
          </p>
          <div className="pairs">
            {[deck, defs].map((items, i) => (
              <div key={i}>
                {items.map((q) => (
                  <button
                    key={q[5]}
                    disabled={matches.includes(q) || (i === 1 && !selected)}
                    className={
                      matches.includes(q)
                        ? "done"
                        : selected === q && i === 0
                          ? "picked"
                          : ""
                    }
                    onClick={() => (i ? play(q) : set(q))}
                  >
                    {matches.includes(q) && <Check size={16} />}
                    {q[5 + i]}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
const live = location.protocol.startsWith("http");
async function api(path, payload) {
  const form = payload instanceof FormData;
  const r = await fetch("/api/" + path, {
    method: payload ? "POST" : "GET",
    headers: {
      "X-Vidya": "local",
      ...(!form && payload ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? payload : JSON.stringify(payload),
  });
  if (!r.headers.get("Content-Type")?.includes("application/json"))
    throw Error("Open the local Python server to use retrieval.");
  const result = await r.json();
  if (!r.ok)
    throw Error(
      typeof result.detail === "string"
        ? result.detail
        : "Check the request and try again.",
    );
  return result;
}
export function Reader({ app, onDraft }) {
  const [mode, switchMode] = useState(0),
    [docs, setDocs] = useState([]),
    [doc, select] = useState((!onDraft && app.lesson.source?.doc) || "reader"),
    [query, ask] = useState(""),
    [result, show] = useState(null),
    [busy, wait] = useState(""),
    [err, warn] = useState(""),
    [lang, language] = useState("English"),
    [preview, peek] = useState("");
  useEffect(() => {
    if (live)
      api("sources")
        .then(setDocs)
        .catch((e) => warn(e.message));
  }, []);
  async function upload(file) {
    if (!file) return;
    wait("Reading and indexing pages…");
    warn("");
    show(null);
    peek("");
    try {
      let body = new FormData();
      body.append("file", file);
      let x = await api("sources?language=" + lang, body);
      setDocs(await api("sources"));
      select(x.doc);
      peek(
        x.preview +
          (x.skipped ? " · Skipped blank or scanned pages: " + x.skipped : ""),
      );
      ask(x.preview.slice(0, 110));
    } catch (e) {
      warn(e.message);
    } finally {
      wait("");
    }
  }
  async function run(q) {
    if (!q.trim() || busy) return;
    ask(q);
    warn("");
    wait("Searching and checking the excerpt…");
    show(null);
    try {
      let x = await api("ask", { question: q, doc });
      show(x);
      if (onDraft && x.sources.length) onDraft(q, x);
    } catch (e) {
      warn(e.message);
    } finally {
      wait("");
    }
  }
  if (!live && onDraft)
    return (
      <div className="panel pad stack">
        <h2>Pick a starter topic</h2>
        {samples.map((l) => (
          <button
            className="btn"
            key={l.id}
            onClick={() =>
              onDraft(l.title, {
                sources: [
                  {
                    doc: "reader",
                    page: l.id + 1,
                    text: l.scenes.join(" "),
                    title: "Demo reader",
                  },
                ],
              })
            }
          >
            {l.title}
          </button>
        ))}
        <small>Open the local server to add your own sources.</small>
      </div>
    );
  if (!live)
    return (
      <div className="panel pad stack">
        <h3>Local reader</h3>
        <p>
          Start server.py and open http://127.0.0.1:8765 for AI questions and
          page uploads.
        </p>
      </div>
    );
  return (
    <div className="panel pad stack">
      {onDraft ? (
        <>
          <h2>What do you want to teach?</h2>
          <div className="sourceTabs">
            <button aria-pressed={!mode} onClick={() => switchMode(0)}>
              <Sparkles size={17} />
              Type a topic
            </button>
            <button aria-pressed={!!mode} onClick={() => switchMode(1)}>
              <Camera size={17} />
              Photo or PDF
            </button>
          </div>
        </>
      ) : (
        <h3>Ask from a source</h3>
      )}
      {!!mode && onDraft && (
        <>
          <label>
            Photo language
            <select value={lang} onChange={(e) => language(e.target.value)}>
              {["English", "Marathi", "Hindi"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="dropZone">
            <FileUp />
            Upload a page or chapter
            <input
              disabled={!!busy}
              type="file"
              accept=".pdf,image/png,image/jpeg"
              onChange={(e) => upload(e.target.files[0])}
            />
          </label>
          <small>
            Indexed on this computer. Use teaching material only. Every demo
            role can search these sources.
          </small>
        </>
      )}
      <label>
        Source
        <select
          disabled={!!busy}
          value={doc}
          onChange={(e) => {
            select(e.target.value);
            show(null);
            peek("");
          }}
        >
          {docs.map((d) => (
            <option value={d.doc} key={d.doc}>
              {d.title}
            </option>
          ))}
        </select>
      </label>
      {preview && <small>{preview}</small>}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
      >
        <label>
          {onDraft ? "Topic or prompt" : "Your question"}
          <textarea
            rows={3}
            value={query}
            disabled={!!busy}
            maxLength={400}
            onChange={(e) => ask(e.target.value)}
            placeholder="Why do we lean forward when a bus stops?"
          />
        </label>
        {doc === "reader" && !busy && (
          <div className="suggestChips">
            {["Inertia", "Gravity", "Photosynthesis"].map((s) => (
              <button type="button" onClick={() => ask(s)} key={s}>
                {s}
              </button>
            ))}
          </div>
        )}
        <button disabled={!!busy || !query.trim()} className="btn lime">
          <Sparkles size={17} />
          {busy ? "Working…" : onDraft ? "Build reel prompt" : "Ask Vidya"}
        </button>
      </form>
      {busy && <p role="status">{busy}</p>}
      {err && <p role="alert">{err}</p>}
      {result && (
        <div className="stack">
          <small>{result.mode}</small>
          <b>{result.answer}</b>
          {result.sources.map((s) => (
            <details key={s.chunk}>
              <summary>
                {s.title} · Page {s.page} · Passage {s.chunk + 1}
              </summary>
              <p>{s.text}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
function media(key, file) {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open("vidyaMedia", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("media");
    db.onerror = () => reject(db.error);
    db.onsuccess = () => {
      const tx = db.result.transaction(
          "media",
          file ? "readwrite" : "readonly",
        ),
        store = tx.objectStore("media"),
        request = file ? store.put(file, key) : store.get(key);
      tx.oncomplete = () => {
        db.result.close();
        resolve(request.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
export function Clip({
  id,
  playing = true,
  ended,
  controls = false,
  muted = false,
}) {
  const [url, set] = useState(""),
    ref = useRef();
  useEffect(() => {
    let path,
      active = true;
    media(id)
      .then((file) => {
        if (active && file) {
          path = URL.createObjectURL(file);
          set(path);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (path) URL.revokeObjectURL(path);
    };
  }, [id]);
  useEffect(() => {
    if (url && ref.current) {
      if (playing)
        ref.current.play().catch(() => {
          if (ref.current) {
            ref.current.muted = true;
            ref.current.play().catch(() => {});
          }
        });
      else ref.current.pause();
    }
  }, [url, playing]);
  return url ? (
    <video
      className={controls ? "film" : "clip"}
      ref={ref}
      src={url}
      playsInline
      muted={muted}
      controls={controls}
      onEnded={ended}
    />
  ) : (
    <span>Clip unavailable on this device</span>
  );
}
function fillBlank(text) {
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const sentence = sentences.find(
    (s) => s.length >= 22 && s.length <= 120 && !s.endsWith("?"),
  );
  if (!sentence) return ["", "", "", "", 0];
  const words = sentence.match(/[\p{L}\p{M}]{5,}/gu) || [];
  const word = words.sort((a, b) => b.length - a.length)[0];
  if (!word) return ["", "", "", "", 0];
  const others = Array.from(
    new Set(
      (text.match(/[\p{L}\p{M}]{4,}/gu) || []).filter(
        (x) => x.toLowerCase() !== word.toLowerCase(),
      ),
    ),
  );
  const choices = shuffle([word, ...others.slice(0, 2)]);
  return [
    sentence.replace(word, "____"),
    choices[0],
    choices[1] || "",
    choices[2] || "",
    choices.indexOf(word),
  ];
}
export function Creator({ app }) {
  const { data, update, go, say, lesson, id: editId } = app,
    existing =
      editId >= 0 && lesson.short && lesson.id === editId ? lesson : null,
    [step, move] = useState(existing ? 1 : 0),
    [part, seek] = useState(0),
    [title, name] = useState(""),
    [lines, write] = useState(["", "", ""]),
    [q, edit] = useState(["", "", "", "", 0]),
    [source, cite] = useState(null),
    [cover, choose] = useState(1),
    [clip, attach] = useState(null),
    [ok, verify] = useState(false),
    [error, warn] = useState(""),
    [lang, language] = useState("English");
  useEffect(() => verify(false), [lines, q, lang, title, clip, cover]);
  function jump(n) {
    move(n);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (existing) {
      name(existing.title);
      write(existing.scenes);
      edit(existing.quiz);
      cite(existing.source);
      choose(existing.cover);
      attach(existing.clip);
      language(existing.language);
    }
  }, []);
  function draft(prompt, x) {
    let ref = x.sources[0],
      i = ref.doc === "reader" ? ref.page - 1 : 1,
      base = samples[i];
    choose(i);
    name(ref.doc === "reader" ? base.title : prompt.slice(0, 70));
    cite(ref);
    const sentences = ref.text.split(/(?<=[.!?।])\s+/);
    write(
      ref.doc === "reader"
        ? [...captions(base, lang)]
        : [
            prompt.slice(0, 100),
            x.answer.slice(0, 200),
            sentences.at(-1).slice(0, 150),
          ],
    );
    edit(ref.doc === "reader" ? quiz[i].slice(0, 5) : fillBlank(ref.text));
    verify(false);
    attach(null);
    jump(1);
  }
  const prompt =
    "Vertical 9:16, 12-second science comedy for school. An original expressive ginger cat in round glasses, teal classroom, reaction closeups. One visual demonstration. No text overlays. Topic: " +
    title +
    ". Speak in " +
    lang +
    ". Dialogue: " +
    lines.join(" ") +
    " End with a curious look before the quiz.";
  function exportPrompt() {
    const p = {
        prompt,
        duration: 12,
        aspect_ratio: "9:16",
        resolution: "480p",
        generate_audio: true,
      },
      a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
    );
    a.download = "seedance-request.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function add(file) {
    if (!file) return;
    warn("");
    verify(false);
    if (file.size > 60 * 1024 * 1024 || file.type !== "video/mp4")
      return warn("Select an MP4 under 60 MB.");
    try {
      const key = crypto.randomUUID();
      await media(key, file);
      attach(key);
    } catch {
      warn("Unable to save the clip on this device.");
    }
  }
  const ready =
    title.trim() &&
    lines.every((v) => v.trim()) &&
    q.slice(0, 4).every((v) => v.trim()) &&
    new Set(q.slice(1, 4).map((s) => s.trim().toLowerCase())).size === 3 &&
    ok;
  function post() {
    if (!ready) return;
    const id = existing?.id ?? Math.max(...data.lessons.map((l) => l.id)) + 1;
    update({
      lessons: [
        {
          ...samples[cover],
          title,
          scenes: lines,
          source,
          clip,
          quiz: q,
          language: lang,
          id,
          duration: 21,
          approved: true,
          creator: "Ananya Joshi",
          short: true,
        },
        ...data.lessons.filter((x) => x.id !== id),
      ],
    });
    say("Posted to Vidya Reels");
    go("My lessons");
  }
  return (
    <>
      <div className="between heading">
        <h1>{existing ? "Edit reel" : "Create a reel"}</h1>
        <button className="back" onClick={() => go("My lessons")}>
          <ArrowLeft size={16} />
          My lessons
        </button>
      </div>
      <div className="wizardSteps">
        {["Topic", "Script", "Video", "Quiz & post"].map((t, i) => (
          <button
            key={t}
            className={i <= step ? "reached" : ""}
            disabled={i >= step}
            onClick={() => jump(i)}
          >
            <b>{i < step ? <Check size={14} /> : i + 1}</b>
            {t}
          </button>
        ))}
      </div>
      <div className="wizard">
        <div className="stack">
          <div hidden={step !== 0}>
            <Reader app={app} onDraft={draft} />
            <button className="manual" onClick={() => jump(1)}>
              {title ? "Return to script" : "Write my own script"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
          {step > 0 && (
            <div className="panel pad stack">
              {step === 1 ? (
                <>
                  {" "}
                  <h3>Reel script</h3>
                  {source && (
                    <small>
                      Based on {source.title}, page {source.page}. Verify and
                      edit each line before posting.
                    </small>
                  )}
                  <label>
                    Title
                    <input
                      maxLength={80}
                      value={title}
                      onChange={(e) => name(e.target.value)}
                    />
                  </label>
                  <label>
                    Cover
                    <select
                      value={cover}
                      onChange={(e) => choose(+e.target.value)}
                    >
                      {samples.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Speaking language
                    <select
                      value={lang}
                      onChange={(e) => {
                        language(e.target.value);
                        if (source?.doc === "reader")
                          write([
                            ...captions(
                              samples[source.page - 1],
                              e.target.value,
                            ),
                          ]);
                      }}
                    >
                      {["English", "Marathi", "Hindi"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  {lines.map((s, i) => (
                    <label key={i}>
                      {["Hook", "Explain", "Example"][i]}
                      <textarea
                        rows={2}
                        value={s}
                        onFocus={() => seek(Math.min(i, 2))}
                        maxLength={200}
                        onChange={(e) =>
                          write(
                            lines.map((x, n) => (n === i ? e.target.value : x)),
                          )
                        }
                      />
                    </label>
                  ))}
                </>
              ) : step === 2 ? (
                <>
                  {" "}
                  <h3>Choose your video</h3>
                  <p>
                    Continue with the illustrated reel, or import a finished
                    clip from Higgsfield.
                  </p>
                  <details className="exportHelp">
                    <summary>Generate with Higgsfield · Seedance 2.0</summary>
                    <p>{prompt}</p>
                    <small>
                      {
                        lines.join(" ").trim().split(/\s+/).filter(Boolean)
                          .length
                      }{" "}
                      spoken words · 12 seconds · 480p
                    </small>
                    <small>
                      Keep dialogue under about 25 words for 12 seconds. Shorten
                      longer scripts before exporting. No requests or payments
                      are made here.
                    </small>
                    <button
                      className="btn dark"
                      disabled={!title.trim() || !lines.every((x) => x.trim())}
                      onClick={exportPrompt}
                    >
                      Export prompt JSON
                    </button>
                  </details>
                  <label>
                    Import finished MP4 (optional)
                    <input
                      type="file"
                      accept="video/mp4"
                      onChange={(e) => add(e.target.files[0])}
                    />
                  </label>
                  {error && <p>{error}</p>}
                  {clip ? (
                    <>
                      <Clip id={clip} controls playing={false} />
                      <button onClick={() => attach(null)}>Remove clip</button>
                    </>
                  ) : (
                    <small>
                      Without a clip, students see a narrated cat slideshow.
                    </small>
                  )}
                </>
              ) : (
                <>
                  {" "}
                  <h3>Pause for a quiz</h3>
                  {q.slice(0, 4).map((s, i) => (
                    <label key={i}>
                      {["Question", "A", "B", "C"][i]}
                      <input
                        maxLength={125}
                        value={s}
                        onFocus={() => seek(Math.min(i, 2))}
                        onChange={(e) =>
                          edit(q.map((x, n) => (n === i ? e.target.value : x)))
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Correct answer
                    <select
                      value={q[4]}
                      onChange={(e) =>
                        edit([...q.slice(0, 4), +e.target.value])
                      }
                    >
                      {["A", "B", "C"].map((v, i) => (
                        <option key={v} value={i}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="row confirm">
                    <input
                      type="checkbox"
                      checked={ok}
                      onChange={(e) => verify(e.target.checked)}
                    />
                    I checked the script, source, clip and correct answer.
                  </label>
                  <button className="btn lime" disabled={!ready} onClick={post}>
                    Post to Vidya Reels
                  </button>
                </>
              )}
              <div className="between">
                <button className="btn" onClick={() => jump(step - 1)}>
                  <ArrowLeft size={15} />
                  Back
                </button>
                {step < 3 && (
                  <button
                    disabled={!title.trim() || lines.some((x) => !x.trim())}
                    className="btn lime"
                    onClick={() => jump(step + 1)}
                  >
                    {step === 1 ? "Choose video" : "Add quiz"}{" "}
                    <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="previewAside">
          <div className="mockReel">
            {clip ? (
              <Clip id={clip} controls playing={false} />
            ) : (
              <>
                <img src={posters[cover] || art[cover]} alt="" />
                <div className="shade" />
                <div className="mockCaption">
                  <small>{step ? "REEL PREVIEW" : "EXAMPLE REEL"}</small>
                  <h2>{lines[part] || samples[cover].scenes[part]}</h2>
                  <p>{title || samples[cover].title}</p>
                </div>
              </>
            )}
          </div>
          {!clip && (
            <div className="previewNav">
              {["Hook", "Explain", "Example"].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={i === part}
                  onClick={() => seek(i)}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
