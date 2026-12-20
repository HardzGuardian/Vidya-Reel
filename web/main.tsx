import { Provider } from "./provider";
import { OfflineReader, prune } from "./packs";
import { useSync } from "./offline";
import { Games } from "./games";
import { Books } from "./books";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Play,
  Gamepad2,
  ShieldCheck,
  GraduationCap,
  Users,
  Clapperboard,
  Plus,
  LogOut,
  Bookmark,
  RefreshCw,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
} from "lucide-react";
import {
  api,
  fields,
  type Profile,
  type Person,
  type Reel,
  type Room,
  type Context,
} from "./api";
import { Studio, Library, Feed } from "./reels";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "../style.css";
import "./school.css";
import bus from "../art/portrait1.webp";
import cat from "../art/portrait0.webp";
const key = new URLSearchParams(location.hash.slice(1)).get("setup");
if (key) history.replaceState(null, "", location.pathname);
function Brand() {
  return (
    <div className="brand">
      <span>
        <Play fill="currentColor" size={21} />
      </span>
      VidyaReel
    </div>
  );
}
function Account({
  profile,
  refresh,
}: {
  profile: Profile;
  refresh: () => Promise<void>;
}) {
  const first = !profile.school,
    [mode, switchTo] = useState(first ? "admin" : "login"),
    [err, error] = useState(""),
    [waiting, wait] = useState(false),
    [notice, tell] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const x = fields(e.currentTarget);
    wait(true);
    error("");
    tell("");
    try {
      if (mode === "login") await api("login", x);
      else {
        const result = await api<{ pending: boolean }>("register", {
          ...x,
          role: mode,
        });
        if (result.pending) {
          tell(
            "Registration received. Ask your school administrator to approve your teacher account.",
          );
          switchTo("login");
          return;
        }
      }
      await refresh();
    } catch (e) {
      error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="access">
      <div className="intro">
        <img src={first ? cat : bus} />
        <div>
          <Brand />
        </div>
        <article>
          <span>SCIENCE IN MOTION</span>
          <h1>
            One curious question
            <br />
            at a time.
          </h1>
          <p>Learn with your teachers, one short reel at a time.</p>
        </article>
      </div>
      <section>
        <div className="stack">
          <Brand />
          <div>
            <small>{profile.school?.name || "School setup"}</small>
            <h1>
              {mode === "login"
                ? "Welcome back"
                : first
                  ? "Create your school"
                  : mode === "teacher"
                    ? "Teacher registration"
                    : "Join your class"}
            </h1>
            <p>
              {first
                ? "Set up the first administrator account."
                : mode === "login"
                  ? "Sign in to your learning space."
                  : mode === "teacher"
                    ? "Your administrator will review your request."
                    : "Use the code your teacher shared."}
            </p>
          </div>
          {!first && (
            <div className="tabs">
              {["login", "student", "teacher"].map((x, i) => (
                <button
                  key={x}
                  className={x === mode ? "active" : ""}
                  onClick={() => {
                    switchTo(x);
                    error("");
                    tell("");
                  }}
                >
                  {["Sign in", "Student sign-up", "Teacher sign-up"][i]}
                </button>
              ))}
            </div>
          )}
          <form key={mode} className="stack" onSubmit={submit}>
            {first && (
              <>
                <label>
                  School name
                  <input required name="school" maxLength={100} />
                </label>
                <label>
                  One-time setup key
                  <input
                    name="code"
                    type="password"
                    autoComplete="off"
                    defaultValue={key || ""}
                    required
                  />
                </label>
                {!key && (
                  <small>
                    On the school computer, run{" "}
                    <code>.venv\Scripts\python manage.py setup</code> to open
                    your private setup link.
                  </small>
                )}
              </>
            )}
            {mode !== "login" && (
              <label>
                Display name
                <input
                  required
                  name="name"
                  minLength={2}
                  maxLength={70}
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              Username
              <input
                required
                name="username"
                autoComplete="username"
                pattern="[a-zA-Z0-9_.\-]{3,40}"
                title="Use 3 to 40 letters, numbers, underscores, dots or hyphens."
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder="At least 10 characters"
              />
            </label>
            {mode === "student" && (
              <label>
                Class code
                <input required name="code" autoComplete="off" />
              </label>
            )}
            {err && <p role="alert">{err}</p>}
            {notice && <p role="status">{notice}</p>}
            <button disabled={waiting} className="btn lime">
              {waiting
                ? "Please wait…"
                : first
                  ? "Create school"
                  : mode === "login"
                    ? "Sign in"
                    : mode === "teacher"
                      ? "Request approval"
                      : "Create student account"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
function People({ c }: { c: Context }) {
  return (
    <div className="panel table">
      {c.people.map((x) => (
        <div className="between" key={x.id}>
          <div>
            <h3>{x.name}</h3>
            <p>
              @{x.username} · {x.role} · {x.status}
            </p>
          </div>
          {x.role !== "admin" && (
            <button
              className="btn"
              disabled={c.busy}
              onClick={() =>
                c.run(
                  () =>
                    api(
                      "users/" + x.id,
                      { status: x.status === "active" ? "disabled" : "active" },
                      "PUT",
                    ),
                  "Access updated",
                )
              }
            >
              {x.status === "active"
                ? "Disable"
                : x.status === "pending"
                  ? "Approve teacher"
                  : "Restore"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
function Rooms({ c }: { c: Context }) {
  const student = c.user.role === "student",
    teacher = c.user.role === "teacher";
  return (
    <div className="stack">
      {(student || teacher) && (
        <form
          className="panel pad row wrap"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (
              await c.run(
                () => api(student ? "classes/join" : "classes", fields(form)),
                student ? "Class joined" : "Class created",
              )
            )
              form.reset();
          }}
        >
          <input
            name={student ? "code" : "title"}
            minLength={2}
            maxLength={65}
            placeholder={
              student ? "Enter a class code" : "Class name, e.g. 9A Science"
            }
            aria-label={student ? "Class code" : "Class name"}
            required
          />
          <button className="btn lime" disabled={c.busy}>
            <Plus size={17} />
            {student ? "Join class" : "Create class"}
          </button>
        </form>
      )}
      {c.rooms.map((room) => (
        <div className="panel pad stack" key={room.id}>
          <div>
            <h2>{room.title}</h2>
            <p>
              {room.teacher_name}{" "}
              {room.members &&
                " · " +
                  room.members.filter((m) => m.active).length +
                  " students"}
            </p>
          </div>
          {teacher && (
            <div className="row wrap">
              <button
                className="btn"
                onClick={() =>
                  c.run(
                    () => navigator.clipboard.writeText(room.code!),
                    "Class code copied",
                  )
                }
              >
                <Copy size={16} /> {room.code}
              </button>
              <small>
                Expires {new Date(room.expires!).toLocaleDateString()}
              </small>
              <button
                className="btn"
                disabled={c.busy}
                onClick={() => {
                  if (confirm("Replace the current class code?"))
                    c.run(
                      () => api("classes/" + room.id + "/renew", {}),
                      "New code ready",
                    );
                }}
              >
                New code
              </button>
            </div>
          )}
          {room.members?.map((m) => (
            <div key={m.id} className="between">
              <div>
                {m.name}
                <small>@{m.username}</small>
              </div>
              {teacher && (
                <button
                  className="btn"
                  disabled={c.busy}
                  onClick={() =>
                    c.run(
                      () =>
                        api(
                          "classes/" + room.id + "/members/" + m.id,
                          { active: !m.active },
                          "PUT",
                        ),
                      "Access updated",
                    )
                  }
                >
                  {m.active ? "Revoke access" : "Restore access"}
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
      {!c.rooms.length && <p>No classes yet.</p>}
    </div>
  );
}
const sections = {
  admin: ["People", "Classes", "Moderation", "Renders"],
  teacher: ["My reels", "Create reel", "Classes", "Ask"],
  student: ["Reels", "Saved", "Play", "Classes", "Ask"],
};
const icons: Record<string, typeof Play> = {
  "My reels": Clapperboard,
  Reels: Clapperboard,
  Saved: Bookmark,
  Play: Gamepad2,
  People: Users,
  Classes: GraduationCap,
  Ask: BookOpen,
  Moderation: ShieldCheck,
  Renders: Clapperboard,
  "Create reel": Plus,
};
function App() {
  const [profile, setProfile] = useState<Profile>(),
    [rooms, setRooms] = useState<Room[]>([]),
    [reels, setReels] = useState<Reel[]>([]),
    [people, setPeople] = useState<Person[]>([]),
    [route, go] = useState(""),
    [busy, wait] = useState(false),
    [msg, tell] = useState(""),
    [err, error] = useState("");
  const timer = useRef(0);
  async function refresh() {
    const p = await api<Profile>("me");
    if (p.user) {
      const [groups, posts, users] = await Promise.all([
        api<Room[]>("classes"),
        api<Reel[]>("reels"),
        p.user.role === "admin" ? api<Person[]>("users") : Promise.resolve([]),
      ]);
      setRooms(groups);
      setReels(posts);
      if (p.user.role === "student")
        prune(p.user.practice_id, posts).catch(() => {});
      setPeople(users);
    } else {
      setRooms([]);
      setPeople([]);
      setReels([]);
      go("");
    }
    setProfile(p);
  }
  async function run(action: () => Promise<unknown>, note = "", to = "") {
    if (busy) return false;
    wait(true);
    error("");
    tell("");
    try {
      await action();
      await refresh();
      if (to) go(to);
      tell(note);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => tell(""), 2800);
      return true;
    } catch (e) {
      error((e as Error).message);
      return false;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh().catch((e) => error(e.message));
  }, []);
  const syncNotice = useSync(
    profile?.user?.role === "student" ? profile.user.practice_id : undefined,
    refresh,
  );
  if (!profile && err) return <OfflineReader />;
  if (!profile)
    return (
      <div className="empty">
        {err || "Opening VidyaReel…"}
        {err && <button onClick={() => location.reload()}>Retry</button>}
      </div>
    );
  if (!profile.user) return <Account profile={profile} refresh={refresh} />;
  const user = profile.user,
    nav = sections[user.role],
    page = nav.includes(route) ? route : nav[0];
  const c: Context = {
    user,
    people,
    reels,
    rooms,
    run,
    go: (s) => {
      go(s);
      error("");
      window.scrollTo(0, 0);
    },
    busy,
  };
  return (
    <div className="school">
      <aside>
        <Brand />
        <nav>
          {nav.map((p) => {
            const I = icons[p];
            return (
              <button
                key={p}
                className={"nav " + (p === page ? "chosen" : "")}
                onClick={() => c.go(p)}
              >
                <I />
                {p}
              </button>
            );
          })}
        </nav>
        <div className="bottom">
          <BookOpen />
          <h3>{profile.school?.name}</h3>
          <small>{user.role} workspace</small>
        </div>
      </aside>
      <div className="workspace">
        <div className="bar">
          <div className="miniBrand">
            <Brand />
          </div>
          <b className="wide">{profile.school?.name}</b>
          <div className="row">
            <button
              aria-label="Refresh"
              className="icon"
              disabled={busy}
              onClick={() => run(async () => {}, "Up to date")}
            >
              <RefreshCw size={18} />
            </button>
            <b className="badge">{user.name[0].toUpperCase()}</b>
            <div className="wide">
              {user.name}
              <small>{user.role}</small>
            </div>
            <button
              className="icon"
              title="Sign out"
              aria-label="Sign out"
              disabled={busy}
              onClick={() => run(() => api("logout", {}))}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <main key={page}>
          <header className="between heading">
            <div>
              <h1>{page}</h1>
              <p>
                {page === "People"
                  ? "Verify teacher requests and manage school access."
                  : page === "Create reel"
                    ? "Prepare one concept, a clip and a question."
                    : page === "My reels"
                      ? reels.filter((r) => r.state === "published").length +
                        " published · " +
                        reels.reduce((a, r) => a + (r.attempts || 0), 0) +
                        " quiz attempts"
                      : page === "Play"
                        ? "Practice at your own pace. Games don’t affect your grades."
                        : user.role === "student" &&
                            ["Reels", "Saved"].includes(page)
                          ? ""
                          : user.name + " · " + user.role}
              </p>
            </div>
            {page === "My reels" && (
              <button
                className="btn lime"
                onClick={() => c.go(rooms.length ? "Create reel" : "Classes")}
              >
                <Plus size={18} />
                {rooms.length ? "New reel" : "Set up class"}
              </button>
            )}
          </header>
          {err && <div role="alert">{err}</div>}
          {syncNotice && <p role="status">{syncNotice}</p>}
          {page === "Play" ? (
            <Games c={c} />
          ) : page === "Ask" ? (
            <div className="panel pad slim">
              <Books c={c} />
            </div>
          ) : page === "Classes" ? (
            <Rooms c={c} />
          ) : page === "Renders" ? (
            <Provider />
          ) : page === "People" ? (
            <People c={c} />
          ) : page === "Create reel" ? (
            <Studio c={c} />
          ) : user.role === "student" ? (
            <Feed c={c} saved={page === "Saved"} />
          ) : (
            <Library c={c} />
          )}
        </main>
      </div>
      {msg && (
        <div role="status" className="toast">
          <Check size={18} />
          {msg}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
