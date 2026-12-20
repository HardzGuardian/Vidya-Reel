import type { Board } from "./storyboard";
import { useEffect, useState } from "react";
import { FileUp, Sparkles, BookOpen } from "lucide-react";
import { api, fields, type Context } from "./api";
type Book = {
  id: number;
  title: string;
  class_name: string;
  shared: boolean;
  edition: string;
  language: string;
};
type Page = { page: number; text: string; id: number };
export type Answer = {
  storyboard?: Board;
  draft?: Record<string, string | number>;
  answer: string;
  script?: string;
  scene?: string;
  quizzes?: Array<Record<string, string | number>>;
  sources: Page[];
};
export function Books({
  c,
  draft,
}: {
  c: Context;
  draft?: (data: Answer) => void;
}) {
  const [books, load] = useState<Book[]>([]),
    [selected, pick] = useState<number>(),
    [pages, set] = useState<string[]>([]),
    [idx, change] = useState(0),
    [topic, suggest] = useState(""),
    [quiz, choose] = useState(0),
    [lang, language] = useState("English"),
    [adding, add] = useState(false),
    [busy, working] = useState(""),
    [err, fail] = useState(""),
    [answer, show] = useState<Answer>(),
    [passage, expand] = useState("");
  const current = books.find((x) => x.id === selected) || books[0],
    teacher = c.user.role === "teacher";
  async function refresh() {
    load(await api<Book[]>("books"));
  }
  useEffect(() => {
    refresh().catch((e) => fail(e.message));
  }, []);
  async function perform(label: string, action: () => Promise<void>) {
    working(label);
    fail("");
    try {
      await action();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      working("");
    }
  }
  return (
    <div className="stack bookReader">
      <div className="between">
        <h2>{draft ? "Start from a chapter" : "Ask Vidya"}</h2>
        {teacher && c.rooms.length > 0 && (
          <button
            disabled={!!busy}
            className="btn"
            onClick={() => {
              add(!adding);
              fail("");
            }}
          >
            <FileUp size={17} />
            {adding ? "Cancel" : "Add source"}
          </button>
        )}
      </div>
      {adding ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const data = fields(e.currentTarget);
            perform("Indexing pages…", async () => {
              const r = await api<{ id: number; suggestion: string }>("books", {
                ...data,
                language: lang,
                pages,
              });
              await refresh();
              pick(r.id);
              suggest(draft ? r.suggestion : "");
              expand("");
              show(undefined);
              set([]);
              add(false);
            });
          }}
        >
          <label>
            Class
            <select name="class_id">
              {c.rooms.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Chapter or book
            <input name="title" maxLength={100} minLength={2} required />
          </label>
          <label>
            Board, grade and edition
            <input
              name="edition"
              placeholder="Maharashtra · Class 9 · 2026"
              required
              maxLength={90}
            />
          </label>
          <label>
            Subject
            <input name="subject" required defaultValue="Science" />
          </label>
          <label>
            Page language
            <select
              value={lang}
              disabled={!!busy}
              onChange={(e) => {
                language(e.target.value);
                set([]);
              }}
            >
              {["English", "Marathi", "Hindi"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Textbook photo or PDF
            <input
              type="file"
              key={lang}
              accept="image/jpeg,image/png,application/pdf"
              disabled={!!busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                set([]);
                perform("Reading your pages…", async () => {
                  const body = new FormData();
                  body.set("file", file);
                  body.set("language", lang);
                  set(
                    (await api<{ pages: string[] }>("books/extract", body))
                      .pages,
                  );
                  change(0);
                });
              }}
            />
          </label>
          <small>
            Use approved material only. Up to 50 pages or 15 MB. Your indexed
            pages start private.
          </small>
          {!pages.length && (
            <button
              type="button"
              disabled={!!busy}
              className="btn"
              onClick={() => {
                set([""]);
                change(0);
              }}
            >
              Paste lesson text instead
            </button>
          )}
          {pages.length > 0 && (
            <>
              <label>
                Review and correct
                <select value={idx} onChange={(e) => change(+e.target.value)}>
                  {pages.map((_, i) => (
                    <option key={i} value={i}>
                      Page {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                aria-label="Extracted text"
                rows={6}
                value={pages[idx]}
                onChange={(e) =>
                  set(pages.map((s, i) => (i === idx ? e.target.value : s)))
                }
              />
              <button
                className="btn lime"
                disabled={!!busy || pages.join("").trim().length < 12}
              >
                Index reviewed pages
              </button>
            </>
          )}
        </form>
      ) : current ? (
        <>
          <label>
            Source
            <select
              value={current.id}
              disabled={!!busy}
              onChange={(e) => {
                pick(+e.target.value);
                suggest("");
                show(undefined);
                expand("");
              }}
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} · {b.class_name}
                </option>
              ))}
            </select>
          </label>
          <small>
            {current.edition} · {current.language} ·{" "}
            {current.shared ? "Shared with class" : "Private"}
          </small>
          {teacher && (
            <div className="row wrap">
              <button
                className="btn"
                disabled={!!busy}
                onClick={() =>
                  perform("Updating…", async () => {
                    await api(
                      "books/" + current.id,
                      { shared: !current.shared },
                      "PUT",
                    );
                    await refresh();
                  })
                }
              >
                {current.shared ? "Make private" : "Share with class"}
              </button>
              <button
                className="btn"
                disabled={!!busy}
                onClick={() => {
                  if (
                    confirm(
                      "Delete indexed pages? Existing lesson citations remain.",
                    )
                  )
                    perform("Removing…", async () => {
                      await api("books/" + current.id, {}, "DELETE");
                      show(undefined);
                      suggest("");
                      expand("");
                      await refresh();
                    });
                }}
              >
                Delete source
              </button>
            </div>
          )}
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = fields(e.currentTarget);
              perform("Looking up a passage…", async () => {
                show(undefined);
                expand("");
                choose(0);
                show(await api<Answer>("books/" + current.id + "/ask", data));
              });
            }}
          >
            <label>
              {draft ? "Lesson topic or question" : "Ask about this chapter"}
              <textarea
                name="question"
                value={topic}
                disabled={!!busy}
                onChange={(e) => {
                  suggest(e.target.value);
                  show(undefined);
                  expand("");
                }}
                minLength={2}
                maxLength={320}
                required
                rows={2}
                placeholder="What is inertia?"
              />
            </label>
            <button className="btn dark" disabled={!!busy}>
              <Sparkles size={17} />
              {draft ? "Find lesson material" : "Find answer"}
            </button>
          </form>
          {answer && (
            <div className="stack">
              <h3>Source excerpt</h3>
              <p>{answer.answer}</p>
              <button
                className="btn"
                onClick={() =>
                  perform("Opening…", async () =>
                    expand(
                      (
                        await api<{ body: string }>(
                          "books/" +
                            current.id +
                            "/pages/" +
                            answer.sources[0].page,
                        )
                      ).body,
                    ),
                  )
                }
              >
                <BookOpen size={16} />
                Read page {answer.sources[0].page}
              </button>
              {passage && <p className="passage">{passage}</p>}
              {draft && (
                <div className="studioPreview stack">
                  <h3>Lesson plan</h3>
                  {answer.scene !== "none" && (
                    <small>
                      The opening question and example are teaching suggestions.
                      Check them against your chapter.
                    </small>
                  )}
                  {answer.script &&
                    answer.script.split("\n").map((text, i) => (
                      <div key={i}>
                        <small>
                          {text === answer.answer
                            ? "From your page"
                            : i === 0
                              ? "Opening question"
                              : answer.scene !== "none"
                                ? "Example"
                                : answer.sources[0].text.includes(text)
                                  ? "Example from your page"
                                  : "Reflect"}
                        </small>
                        <p>{text}</p>
                      </div>
                    ))}
                  {!answer.script && (
                    <p>Shorten the passage in the narration editor.</p>
                  )}
                  {!!answer.quizzes?.length ? (
                    <>
                      <div className="row wrap">
                        {answer.quizzes.map((q, i) => (
                          <button
                            key={i}
                            className={"btn " + (i === quiz ? "dark" : "")}
                            aria-pressed={i === quiz}
                            onClick={() => choose(i)}
                          >
                            {q.kind === "Apply"
                              ? "Apply the idea"
                              : "Recall a term"}
                          </button>
                        ))}
                      </div>
                      <p>{answer.quizzes[quiz]?.question}</p>
                    </>
                  ) : (
                    <p>
                      Add a question in the Quiz step. This excerpt doesn’t have
                      enough distinct terms.
                    </p>
                  )}
                  <button
                    className="btn lime"
                    onClick={() =>
                      draft({
                        ...answer,
                        draft: { ...answer.draft, ...answer.quizzes?.[quiz] },
                      })
                    }
                  >
                    Use in reel
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <p>
          {teacher
            ? "Add an approved chapter to start, or fill in a lesson manually."
            : "No shared chapters yet."}
        </p>
      )}
      {busy && <p role="status">{busy}</p>}
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
