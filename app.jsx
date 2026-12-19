import { Heart, BadgeCheck, ArrowUp, ArrowDown } from "lucide-react";
import { posters } from "./model";

import { Reader, Practice, Game, Creator, Quiz, Clip } from "./learning";
import { Gamepad2, Brain, VolumeX, Volume2 } from "lucide-react";
import React, {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
} from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Compass,
  Clapperboard,
  Bookmark,
  Download,
  History,
  Sparkles,
  Settings,
  CircleHelp,
  Search,
  Bell,
  ChevronDown,
  GraduationCap,
  Presentation,
  ShieldCheck,
  Menu,
  X,
  Check,
  Play,
  Pause,
  Flame,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  BookOpen,
  LibraryBig,
  Users,
  Wallet,
  MessageSquareText,
  BookMarked,
  Plus,
  Clock3,
  ThumbsUp,
  ThumbsDown,
  Send,
  RotateCcw,
  MonitorPlay,
  Film,
  Pencil,
  CheckCircle2,
  Languages,
  Maximize2,
  ChevronLeft,
  ClosedCaption,
  Target,
  FolderOpen,
  Save,
  LayoutDashboard,
  BarChart3,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import "./ux.css";
import {
  art,
  captions,
  people,
  roles,
  langs,
  initial,
  samples,
  facts,
  time,
  download,
} from "./model";
const Context = createContext(),
  useApp = () => useContext(Context);
const roleIcons = [GraduationCap, Presentation, ShieldCheck];
const nav = [
  [
    [Clapperboard, "Vidya Reels"],
    [House, "Home"],
    [Compass, "Explore"],
    [Sparkles, "Ask Vidya"],
    [Brain, "Quiz break"],
    [Gamepad2, "Match game"],
    [Bookmark, "Saved"],
    [Download, "Downloads"],
    [History, "History"],
  ],
  [
    [LayoutDashboard, "Dashboard"],
    [Clapperboard, "Create reel"],
    [Sparkles, "AI Lesson Studio"],
    [LibraryBig, "My lessons"],
    [MessageSquareText, "Feedback"],
    [BookMarked, "Textbooks"],
    [Activity, "Generation jobs"],
  ],
  [
    [LayoutDashboard, "Dashboard"],
    [LibraryBig, "Moderation"],
    [BookMarked, "Textbooks"],
    [Users, "Users"],
    [Activity, "Generation jobs"],
    [Wallet, "AI usage"],
  ],
];
function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 40 40" width="39" height="39">
        <rect width="40" height="40" rx="12" fill="#c0f36b" />
        <path
          d="M9 12L14 28Q15 31 18 29L32 21Q34 19 31 17L19 10Q16 8 16 12L18 20L11 10Q8 9 9 12"
          fill="#112a28"
        />
        <path d="M20 16L26 20L20 24Z" fill="#c0f36b" />
      </svg>
      VidyaReel
    </div>
  );
}
function Avatar({ r }) {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      className="avatar"
      aria-label={people[r]}
    >
      <circle
        cx="20"
        cy="20"
        r="20"
        fill={["#ffd59d", "#d4d0fe", "#bddfdc"][r]}
      />
      <path d="M8 40Q10 29 20 29T32 40" fill={r ? "#08655b" : "#3a546f"} />
      {r > 0 && (
        <rect x="8" y="5" width="24" height="28" rx="11" fill="#322325" />
      )}
      <path d="M17 24h6v7q-3 5-6 0" fill="#c97a4d" />
      <rect x="11" y="8" width="18" height="21" rx="9" fill="#f4aa70" />
      <path
        d="M11 21Q5 10 13 8Q17 3 26 6L30 4Q29 8 27 9Q33 11 29 20L26 13Q21 17 14 14Z"
        fill="#321f17"
      />
      <circle cx="16" cy="19" r="1" />
      <circle cx="24" cy="19" r="1" />
      <path d="M17.5 23q2.5 3 5 0" stroke="#743f35" fill="none" />
    </svg>
  );
}
function Btn({ icon: I, children, cls = "", ...props }) {
  return (
    <button className={"btn " + cls} {...props}>
      {I && <I size={17} />}
      {children}
    </button>
  );
}
function Icon({ icon: I, label, ...p }) {
  return (
    <button className="icon" title={label} aria-label={label} {...p}>
      <I size={20} />
    </button>
  );
}
function Select({ items, ...p }) {
  return (
    <select {...p}>
      {items.map((i) => (
        <option key={i}>{i}</option>
      ))}
    </select>
  );
}
function Title({ title, sub, children }) {
  return (
    <header className="heading between">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </header>
  );
}
function Section({ title, action, children }) {
  return (
    <>
      <div className="between section">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </>
  );
}
function Empty({ text = "Nothing here yet", children }) {
  return (
    <div className="empty panel">
      <FolderOpen size={34} />
      <h3>{text}</h3>
      {children}
    </div>
  );
}
function Tabs({ items, value, set }) {
  return (
    <div className="tabs">
      {items.map((i) => (
        <button
          key={i}
          className={value === i ? "active" : ""}
          onClick={() => set(i)}
        >
          {i}
        </button>
      ))}
    </div>
  );
}
function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="pad stack">
        <div className="between">
          <h2>{title}</h2>
          <Icon icon={X} label="Close" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
function locationState() {
  let [r, page, id] = decodeURIComponent(location.hash.slice(1)).split("/");
  r = [0, 1, 2].includes(+r) ? +r : 0;
  return {
    r,
    page: page || nav[r][0][1],
    id: id === undefined ? -1 : +id || 0,
  };
}
function App() {
  const [data, setData] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("vrUI5")) || initial;
      } catch {
        return initial;
      }
    }),
    [route, setRoute] = useState(locationState),
    [menu, m] = useState(""),
    [query, q] = useState(""),
    [toast, t] = useState(""),
    [drawer, d] = useState(false);
  const { r, page, id } = route,
    Role = roleIcons[r],
    search = useRef(),
    timer = useRef();
  const update = (o) => setData((old) => ({ ...old, ...o }));
  const say = (s) => {
    clearTimeout(timer.current);
    t(s);
    timer.current = setTimeout(() => t(""), 3200);
  };
  function go(p, i = -1, role = r) {
    location.hash = [role, p, i].join("/");
    m("");
    q("");
    d(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    try {
      localStorage.setItem("vrUI5", JSON.stringify(data));
    } catch {}
  }, [data]);
  useEffect(() => {
    const change = () => {
        setRoute(locationState());
        m("");
        d(false);
        q("");
      },
      key = (e) => {
        if (e.key === "Escape") {
          m("");
          d(false);
        }
        if ((e.ctrlKey || e.metaKey) && e.key === "k") {
          e.preventDefault();
          search.current?.focus();
        }
      },
      outside = (e) => {
        if (!e.target.closest(".popup")) m("");
      };
    window.addEventListener("hashchange", change);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("hashchange", change);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  const lessons = data.lessons.filter((l) => r || l.status === "Published"),
    lesson =
      (page === "Vidya Reels" && id === -1
        ? lessons[0]
        : lessons.find((l) => l.id === id)) || lessons[0];
  const open = (l) =>
    go(
      r === 0
        ? l.short
          ? "Vidya Reels"
          : "Watch"
        : r === 1
          ? l.short
            ? "Create reel"
            : "AI Lesson Studio"
          : "Review",
      l.id,
    );
  const results = lessons.filter((l) =>
    (l.title + " " + l.subject + " " + l.chapter)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  function link([I, p]) {
    return (
      <button
        className={"nav " + (page === p ? "chosen" : "")}
        key={p}
        onClick={() =>
          go(
            p,
            p === "Create reel" ||
              p === "Vidya Reels" ||
              p === "AI Lesson Studio"
              ? -1
              : 0,
          )
        }
      >
        <I />
        {p}
        {p === "Ask Vidya" && <small className="ai">AI</small>}
      </button>
    );
  }
  const toggle = (name) => m(menu === name ? "" : name);
  const unread = !data.read;
  const saved = (l) => {
    const has = data.saved.includes(l.id);
    update({
      saved: has ? data.saved.filter((i) => i !== l.id) : [...data.saved, l.id],
    });
    say(has ? "Removed from saved lessons" : "Lesson saved");
  };
  const get = (l) => {
    download({ ...l, scenes: captions(l, data.lang) });
    update({ downloads: [l.id, ...data.downloads.filter((i) => i !== l.id)] });
    say("Offline lesson notes downloaded");
  };
  const langPanel = (
    <>
      <label>
        Preferred lesson language
        <Select
          value={data.lang}
          items={langs}
          onChange={(e) => update({ lang: e.target.value })}
        />
      </label>
      <p>
        This sets the default for captions and new lesson drafts. The interface
        stays in English.
      </p>
    </>
  );
  return (
    <Context.Provider
      value={{
        ...route,
        data,
        update,
        go,
        say,
        lesson,
        lessons,
        open,
        saved,
        get,
      }}
    >
      {drawer && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => d(false)}
        />
      )}
      <aside className={drawer ? "show" : ""}>
        <button className="brandBtn" onClick={() => go(nav[r][0][1])}>
          <Brand />
        </button>
        <nav>
          {nav[r].slice(0, 4).map(link)}
          <div className="label">
            {["Practice & library", "Resources", "Operations"][r]}
          </div>
          {nav[r].slice(4).map(link)}
        </nav>
        <div className="bottom">
          {!r && <Weekly />}
          {link([Settings, "Settings"])}
          {link([CircleHelp, "Help center"])}
        </div>
      </aside>
      <div
        className={"workspace " + (page === "Vidya Reels" ? "feedPage" : "")}
      >
        <div className="bar">
          <div className="mobile">
            <Icon icon={Menu} label="Open navigation" onClick={() => d(true)} />
          </div>
          <div className="phoneBrand">
            <Brand />
          </div>
          <div className="popup search">
            <Search size={19} />
            <input
              ref={search}
              aria-label="Search lessons"
              placeholder={
                matchMedia("(max-width:560px)").matches
                  ? "Search"
                  : "Search lessons, topics..."
              }
              value={query}
              onChange={(e) => {
                q(e.target.value);
                m("search");
              }}
              onFocus={() => m("search")}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results.length) open(results[0]);
              }}
            />
            <kbd>Ctrl K</kbd>
            {menu === "search" && (
              <div className="drop">
                <strong>{query ? "Search results" : "Quick access"}</strong>
                {results.slice(0, 6).map((l) => (
                  <button key={l.id} onClick={() => open(l)}>
                    <img src={art[l.cover]} />
                    {l.title}
                  </button>
                ))}
                {!results.length && <p>Try a different science topic.</p>}
              </div>
            )}
          </div>
          <div className="row actions">
            <div className="popup">
              <Btn cls="role" icon={Role} onClick={() => toggle("role")}>
                {roles[r]}
                <ChevronDown size={15} />
              </Btn>
              {menu === "role" && (
                <div className="drop">
                  <strong>Switch workspace</strong>
                  {roles.map((v, i) => {
                    let I = roleIcons[i];
                    return (
                      <button key={v} onClick={() => go(nav[i][0][1], -1, i)}>
                        <I size={18} />
                        {v}
                        {i === r && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <span className="divider" />
            <div className="language">
              <Btn cls="plain" icon={Languages} onClick={() => m("language")}>
                {data.lang}
                <ChevronDown size={14} />
              </Btn>
            </div>
            <div className="popup">
              <Icon
                icon={Bell}
                label="Notifications"
                onClick={() => {
                  toggle("bell");
                  update({ read: true });
                }}
              />
              {unread && <i />}
              {menu === "bell" && (
                <div className="drop">
                  <strong>Notifications</strong>
                  <button
                    onClick={() => go(["Explore", "Feedback", "Moderation"][r])}
                  >
                    {
                      [
                        "Your science library is ready to explore.",
                        "New feedback on Current Electricity",
                        "Electric Circuits is ready for review.",
                      ][r]
                    }
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
            <div className="popup">
              <button
                className="row"
                aria-label="Profile"
                onClick={() => toggle("profile")}
              >
                <Avatar r={r} />
                <ChevronDown size={15} />
              </button>
              {menu === "profile" && (
                <div className="drop">
                  <strong>{people[r]}</strong>
                  <button onClick={() => go("Settings")}>Settings</button>
                  <button onClick={() => m("role")}>Switch workspace</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <main key={r + page + id}>
          {page === "Settings" || page === "Help center" ? (
            <Preferences>{langPanel}</Preferences>
          ) : !r && !lessons.length ? (
            <Empty text="No published lessons yet">
              <p>Ask your teacher to publish the first lesson.</p>
            </Empty>
          ) : page === "Vidya Reels" ? (
            <Reels />
          ) : page === "Quiz break" ? (
            <Practice app={{ data, lessons, update, go }} />
          ) : page === "Match game" ? (
            <Game app={{ data, update, go }} />
          ) : r === 1 && page === "Create reel" ? (
            <Creator app={{ data, update, lesson, go, say, id }} />
          ) : r === 1 && page === "AI Lesson Studio" ? (
            <Studio fresh={id === -1} />
          ) : page === "Watch" || page === "Review" ? (
            <Player />
          ) : page === "Ask Vidya" ? (
            <Ask />
          ) : r === 0 ? (
            <Student />
          ) : (
            <Management />
          )}
        </main>
        <div className="dock">
          {(r === 0
            ? [
                [Clapperboard, "Vidya Reels", "Reels"],
                [Compass, "Explore"],
                [Brain, "Quiz break", "Quiz"],
                [Gamepad2, "Match game", "Play"],
                [Bookmark, "Saved"],
              ]
            : r === 1
              ? [
                  [House, "Dashboard", "Home"],
                  [LibraryBig, "My lessons", "Lessons"],
                  [Plus, "Create reel", "Create"],
                  [MessageSquareText, "Feedback"],
                ]
              : [
                  [House, "Dashboard", "Home"],
                  [ShieldCheck, "Moderation", "Review"],
                  [Users, "Users"],
                  [Wallet, "AI usage", "Usage"],
                ]
          ).map(([I, p, n]) => (
            <button
              key={p}
              aria-current={page === p ? "page" : undefined}
              onClick={() => go(p)}
            >
              <I size={21} />
              {n || p}
            </button>
          ))}
        </div>
      </div>
      {menu === "language" && (
        <Dialog title="Language" close={() => m("")}>
          {langPanel}
          <Btn cls="dark" onClick={() => m("")}>
            Done
          </Btn>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
function Weekly() {
  const { data } = useApp(),
    n = Object.values(data.progress).filter((x) => x === 100).length;
  return (
    <div className="weekly">
      <div className="row">
        <Target size={19} />
        <b>Weekly goal</b>
      </div>
      <div className="track">
        <div style={{ width: Math.min(n * 20, 100) + "%" }} />
      </div>
      <small>
        <b>{n} of 5</b> lessons completed
      </small>
    </div>
  );
}
function Preferences({ children }) {
  let { page, r } = useApp();
  return (
    <>
      <Title title={page} />
      <div className="panel pad stack slim">
        {page === "Settings" ? (
          <>
            <div className="row">
              <Avatar r={r} />
              <div>
                <h3>{people[r]}</h3>
                <p>{roles[r]} · Class 9 Science</p>
              </div>
            </div>
            {children}
            <small>Preferences are saved on this device.</small>
          </>
        ) : (
          Object.entries({
            "How do I switch roles?":
              "Use the workspace selector in the top bar to switch between Student, Teacher and Admin. These are demo profiles.",
            "How do I publish a lesson?":
              "In Teacher, select Create reel. Enter a topic or upload a textbook photo, edit the script, choose a clip and verify the quiz. Use AI Lesson Studio for longer lessons.",
            "What works offline?":
              "Download an illustrated HTML revision sheet from a lesson. Run the local server for source search and uploads.",
            "Where is my data stored?":
              "Posts stay in this browser. The local reader stores indexed passages on this computer. Use only shareable classroom material.",
          }).map(([k, v]) => (
            <details key={k}>
              <summary>{k}</summary>
              <p>{v}</p>
            </details>
          ))
        )}
      </div>
    </>
  );
}
function Student() {
  const { page, data, lessons, open, go, get } = useApp(),
    [searchText, typeSearch] = useState(""),
    home = page === "Home",
    explore = page === "Explore",
    [filter, f] = useState("All"),
    [lang, setLang] = useState("All languages");
  const list =
    page === "History"
      ? lessons.filter((l) => data.progress[l.id])
      : page === "Saved"
        ? lessons.filter((l) => data.saved.includes(l.id))
        : page === "Downloads"
          ? lessons.filter((l) => data.downloads.includes(l.id))
          : lessons;
  const current =
      lessons.find(
        (l) =>
          l.id === data.recent &&
          data.progress[l.id] > 0 &&
          data.progress[l.id] < 100,
      ) ||
      lessons.find(
        (l) => data.progress[l.id] > 0 && data.progress[l.id] < 100,
      ) ||
      lessons[0],
    progress = data.progress[current.id] || 0;
  const display = list.filter(
    (l) =>
      (!home || l !== current) &&
      [l.title, l.chapter, l.subject, l.creator || "Ananya Joshi"]
        .join(" ")
        .toLowerCase()
        .includes(searchText.trim().toLowerCase()) &&
      (filter === "All" || filter === l.subject) &&
      (lang === "All languages" || lang === l.language),
  );
  return (
    <>
      <Title
        title={
          home ? (
            <>
              Welcome back, Aarav! <span className="wave">👋</span>
            </>
          ) : (
            page
          )
        }
        sub={
          home
            ? "Class 9  •  Maharashtra State Board"
            : explore
              ? "Find your next Class 9 science lesson."
              : page === "Downloads"
                ? "Illustrated revision sheets for offline study."
                : ""
        }
      >
        {home ? (
          <div className="streak row">
            <Flame fill="#ff9229" stroke="#f37813" size={19} />5 day streak
          </div>
        ) : (
          <Select
            aria-label="Filter language"
            items={["All languages", ...langs]}
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          />
        )}
      </Title>
      {!home && (
        <label className="findPhone">
          <Search size={18} />
          <input
            placeholder="Search topics or teachers"
            value={searchText}
            onChange={(e) => typeSearch(e.target.value)}
          />
          {searchText && (
            <Icon
              label="Clear search"
              icon={X}
              onClick={() => typeSearch("")}
            />
          )}
        </label>
      )}
      {home && (
        <>
          <div
            className="hero"
            style={{ backgroundImage: "url(" + art[current.cover] + ")" }}
          >
            <div className="heroInner">
              <div className="eyebrow row">
                <span className="miniPlay">
                  <Play fill="currentColor" size={10} />
                </span>
                {progress > 0 && progress < 100
                  ? "Continue learning"
                  : "Featured lesson"}
              </div>
              <h1>{current.title}</h1>
              <div className="meta row">
                Science <span>•</span> {current.subject}
                <span>•</span>
                {current.language}
              </div>
              <div className="row meter">
                <div className="track">
                  <div style={{ width: progress + "%" }} />
                </div>
                {progress}%
              </div>
              <Btn cls="lime" onClick={() => open(current)}>
                <Play size={16} fill="currentColor" />
                {progress > 0 && progress < 100
                  ? "Resume lesson"
                  : "Watch lesson"}
              </Btn>
            </div>
          </div>
          <div className="between section">
            <h2>Recommended for you</h2>
            <button className="row see" onClick={() => go("Explore")}>
              View all <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}
      {!home && (
        <Tabs
          items={["All", "Physics", "Chemistry", "Biology"]}
          value={filter}
          set={f}
        />
      )}
      <div className="grid">
        {display.slice(0, home ? 6 : undefined).map((l) => (
          <Card key={l.id} l={l} />
        ))}
      </div>
      {!display.length && (
        <Empty text="No matching lessons">
          <Btn
            icon={Compass}
            onClick={() => {
              f("All");
              typeSearch("");
              setLang("All languages");
              go("Explore");
            }}
          >
            Explore lessons
          </Btn>
        </Empty>
      )}
    </>
  );
}
function Card({ l }) {
  let { saved, open, data, get, page } = useApp(),
    marked = data.saved.includes(l.id);
  return (
    <article className="card">
      <button
        className="thumb"
        onClick={() => open(l)}
        aria-label={"Watch " + l.title}
      >
        <img src={art[l.cover]} />
        <span className="duration">{time(l.duration)}</span>
        <span className="hoverPlay">
          <Play fill="white" size={21} />
        </span>
      </button>
      <div className="cardContent">
        <div className="between">
          <span className={"tag " + l.subject}>{l.subject}</span>
          <button
            className="save"
            aria-label={(marked ? "Unsave " : "Save ") + l.title}
            aria-pressed={marked}
            onClick={() => saved(l)}
          >
            <Bookmark size={20} fill={marked ? "currentColor" : "none"} />
          </button>
        </div>
        <h3>
          <button onClick={() => open(l)}>{l.title}</button>
        </h3>
        <div className="row foot">
          <Languages size={15} />
          {l.language}
          <span>•</span>
          <ShieldCheck size={15} />
          Teacher verified
        </div>
        {page === "Downloads" && (
          <Btn cls="full" icon={Download} onClick={() => get(l)}>
            Download notes
          </Btn>
        )}
        {page === "History" && <p>{data.progress[l.id]}% completed</p>}
      </div>
    </article>
  );
}
function Preview({ l, initialTime = 0, onProgress, auto = false, lang }) {
  const [second, s] = useState(initialTime),
    [playing, play] = useState(auto),
    [cc, c] = useState(true),
    [speed, v] = useState(1),
    ref = useRef();
  const idx = Math.min(2, Math.floor((second / l.duration) * 3));
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => s((x) => Math.min(x + 1, l.duration)),
      1000 / speed,
    );
    return () => clearInterval(timer);
  }, [playing, speed]);
  useEffect(() => {
    if (playing && second === l.duration) play(false);
    if (onProgress) onProgress(Math.floor((second / l.duration) * 100));
  }, [second]);
  function start() {
    if (second >= l.duration) s(0);
    play(!playing);
  }
  return (
    <div className="player" ref={ref}>
      <img
        src={art[l.cover]}
        alt=""
        style={{ objectPosition: l.cover ? "center" : "85% center" }}
      />
      <button
        aria-label={playing ? "Pause" : "Play"}
        className="surface"
        onClick={start}
      >
        {!playing && (
          <span>
            <Play fill="#15231f" />
          </span>
        )}
      </button>
      <span className="previewLabel">Scene {idx + 1} / 3 · Preview</span>
      {cc && (
        <div className="captions">
          <span>{captions(l, lang)[idx]}</span>
        </div>
      )}
      <div className="controls row">
        <Icon
          icon={playing ? Pause : Play}
          label={playing ? "Pause preview" : "Play preview"}
          onClick={start}
        />
        <span>
          {time(second)} / {time(l.duration)}
        </span>
        <input
          type="range"
          min="0"
          max={l.duration}
          aria-label="Seek"
          value={second}
          onChange={(e) => s(+e.target.value)}
        />
        <button onClick={() => v(speed === 2 ? 1 : speed + 0.5)}>
          {speed}×
        </button>
        <Icon
          icon={ClosedCaption}
          label="Toggle captions"
          onClick={() => c(!cc)}
        />
        <Icon
          icon={Maximize2}
          label="Fullscreen"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : ref.current.requestFullscreen?.()
          }
        />
      </div>
    </div>
  );
}
function Player() {
  const {
      lesson: l,
      lessons,
      r,
      go,
      update,
      data,
      saved,
      get,
      say,
      page,
    } = useApp(),
    [tab, set] = useState("Overview"),
    [lang, c] = useState(data.lang),
    [score, rate] = useState(0),
    [text, msg] = useState(""),
    next = lessons[(lessons.indexOf(l) + 1) % lessons.length];
  const progress = (x) =>
    x > 0 &&
    update({ recent: l.id, progress: { ...data.progress, [l.id]: x } });
  return (
    <>
      <button
        className="row back"
        onClick={() => go(r ? "Moderation" : "Explore")}
      >
        <ArrowLeft size={17} />
        {r ? "Moderation" : "Explore"}
      </button>
      <div className="split">
        <div className="stack">
          {l.clip ? (
            <Clip controls id={l.clip} />
          ) : (
            <Preview
              l={l}

              lang={lang}
              initialTime={
                !r && data.progress[l.id] < 100
                  ? Math.ceil((l.duration * data.progress[l.id]) / 100)
                  : 0
              }
              onProgress={r ? null : progress}
            />
          )}
          <div>
            <h1>{l.title}</h1>
            <p>
              Science · {l.subject} · {l.language} · {time(l.duration)}
            </p>
          </div>
          {!r ? (
            <div className="row wrap">
              <Btn
                icon={Bookmark}
                cls={data.saved.includes(l.id) ? "dark" : ""}
                onClick={() => saved(l)}
              >
                {data.saved.includes(l.id) ? "Saved" : "Save"}
              </Btn>
              <Btn icon={Download} onClick={() => get(l)}>
                Download notes
              </Btn>
              <Btn icon={Sparkles} onClick={() => go("Ask Vidya", l.id)}>
                Ask Vidya
              </Btn>
              <Select
                items={captions(l, "Hindi") === l.scenes ? ["Original"] : langs}
                aria-label="Caption language"
                value={lang}
                onChange={(e) => c(e.target.value)}
              />
            </div>
          ) : (
            <Moderate l={l} />
          )}
          <Tabs
            items={["Overview", "Transcript", "Textbook"]}
            value={tab}
            set={set}
          />
          <div className="panel pad stack">
            {tab === "Overview" ? (
              <>
                <h3>{l.scenes[0]}</h3>
                <p>{l.scenes[1]}</p>
                <small>
                  Storyboard preview · Silent sample with timed text. Original
                  lessons include Marathi and Hindi captions.
                </small>
              </>
            ) : tab === "Transcript" ? (
              captions(l, lang).map((s, i) => (
                <div key={i}>
                  <b>{time((i * l.duration) / 3)}</b>
                  <p>{s}</p>
                </div>
              ))
            ) : (
              <Source l={l} />
            )}
          </div>
          {!r && (
            <div className="panel pad stack">
              <div className="between">
                <h3>Did this lesson help?</h3>
                <div className="row">
                  {[1, -1].map((n) => (
                    <Btn
                      key={n}
                      aria-label={n === 1 ? "Yes" : "No"}
                      icon={n === 1 ? ThumbsUp : ThumbsDown}
                      cls={score === n ? "dark" : ""}
                      onClick={() => rate(n)}
                    />
                  ))}
                </div>
              </div>
              <input
                placeholder="Leave a comment (optional)"
                value={text}
                onChange={(e) => msg(e.target.value)}
              />
              <Btn
                disabled={!score}
                onClick={() => {
                  update({
                    feedback: [
                      { lesson: l.title, score, text },
                      ...data.feedback,
                    ],
                  });
                  msg("");
                  rate(0);
                  say("Feedback shared with your teacher");
                }}
              >
                Send feedback
              </Btn>
            </div>
          )}
        </div>
        <div className="stack">
          <h2>{r ? "Review details" : "Up next"}</h2>
          {r ? (
            <div className="panel pad stack">
              <Status l={l} />
              <Source l={l} />
            </div>
          ) : (
            <>
              <Card l={next} />
              <Btn cls="dark" onClick={() => go("Watch", next.id)}>
                Next lesson <ArrowRight size={17} />
              </Btn>
              {lessons
                .filter((x) => x !== l && x !== next)
                .slice(0, 4)
                .map((x) => (
                  <button
                    key={x.id}
                    className="row mini"
                    onClick={() => go("Watch", x.id)}
                  >
                    <img src={art[x.cover]} />
                    {x.title}
                  </button>
                ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
function Source({ l }) {
  if (l.source)
    return (
      <div className="stack">
        <b>
          {l.source.title} · Page {l.source.page}
        </b>
        <p>{l.source.text}</p>
      </div>
    );
  if (l.short) return <p>Teacher-authored script · No textbook attached</p>;
  return (
    <div className="stack">
      <div className="row">
        <BookOpen size={19} />
        <b>Class 9 Science · {l.chapter}</b>
      </div>
      <small>VidyaReel Science reader · Demo page {l.cover + 1}</small>
      <p>
        {facts[l.cover][3]} {facts[l.cover][4]}
      </p>
      <small>
        Original example text. Check against the selected textbook before
        classroom use.
      </small>
    </div>
  );
}
function Ask() {
  const app = useApp();
  return (
    <div className="slim stack">
      <h1>Ask Vidya</h1>
      <Reader app={app} />
    </div>
  );
}
function Status({ l }) {
  return (
    <span
      className={
        "tag " +
        (l.status === "Published"
          ? "Biology"
          : l.status === "Draft"
            ? "muted"
            : "orange")
      }
    >
      {l.status}
    </span>
  );
}
function Moderate({ l }) {
  const { data, update, say } = useApp();
  function change(status) {
    update({
      lessons: data.lessons.map((x) =>
        x.id === l.id
          ? { ...x, status, approved: x.approved || x.status === "Published" }
          : x,
      ),
    });
    say("Lesson moved to " + status);
  }
  return (
    <div className="row wrap">
      {l.status === "Published" ? (
        <Btn onClick={() => change("Draft")}>Unpublish</Btn>
      ) : l.approved ? (
        <Btn cls="dark" onClick={() => change("Published")}>
          Publish
        </Btn>
      ) : l.status === "Under review" ? (
        <Btn onClick={() => change("Draft")}>Return to teacher</Btn>
      ) : (
        <Btn onClick={() => change("Under review")}>Request review</Btn>
      )}
    </div>
  );
}
function LessonTable({ rows }) {
  let { open, r } = useApp();
  return rows.length ? (
    <div className="panel table">
      {rows.map((l) => (
        <div className="lessonRow" key={l.id}>
          <button className="row mini" onClick={() => open(l)}>
            <img src={art[l.cover]} />
            <div>
              {l.title}
              <small>
                {l.language} · {time(l.duration)}
              </small>
            </div>
          </button>
          <Status l={l} />
          <button className="row edit" onClick={() => open(l)}>
            {r === 1 ? "Edit" : "Review"}
            <ChevronRight size={16} />
          </button>
        </div>
      ))}
    </div>
  ) : (
    <Empty text="No lessons in this view" />
  );
}
function Usage() {
  let { data, go } = useApp();
  return (
    <div className="panel pad stack usage">
      <div className="between">
        <h3>AI budget</h3>
        <Wallet size={21} />
      </div>
      <h2>
        ₹{data.spent.toLocaleString("en-IN")}{" "}
        <small>of ₹{data.budget.toLocaleString("en-IN")}</small>
      </h2>
      <div className="track">
        <div
          style={{
            width: Math.min((data.spent / data.budget) * 100, 100) + "%",
          }}
        />
      </div>
      <p>
        ₹{Math.max(0, data.budget - data.spent).toLocaleString("en-IN")}{" "}
        available for generation
      </p>
      <Btn onClick={() => go("AI usage")}>
        View usage <ArrowRight size={16} />
      </Btn>
    </div>
  );
}
function Management() {
  const { page, r, go, data, update, lessons, say, open } = useApp(),
    teacher = r === 1,
    [filter, f] = useState(
      ["All", "Published", "Draft", "Under review"][locationState().id] ||
        "All",
    ),
    [modal, m] = useState(""),
    [file, pick] = useState(null);
  const pub = lessons.filter((l) => l.status === "Published"),
    pending = lessons.filter((l) => l.status === "Under review"),
    draft = lessons.filter((l) => l.status === "Draft"),
    recent = [...pending, ...draft, ...pub];
  const create = (
      <div className="row wrap">
        <Btn cls="lime" icon={Plus} onClick={() => go("Create reel")}>
          Create reel
        </Btn>
        <Btn icon={Plus} onClick={() => go("AI Lesson Studio", -1)}>
          Create lesson
        </Btn>
      </div>
    ),
    manage = teacher ? "My lessons" : "Moderation";
  const stats = teacher
    ? [
        [LibraryBig, "Total lessons", lessons.length, manage],
        [CheckCircle2, "Published", pub.length, manage],
        [Pencil, "Drafts", draft.length, manage],
        [MessageSquareText, "Responses", data.feedback.length, "Feedback"],
      ]
    : [
        [
          Users,
          "Active users",
          data.users.filter((u) => u.active).length,
          "Users",
        ],
        [LibraryBig, "Published", pub.length, manage],
        [Clock3, "In review", pending.length, manage],
        [BookMarked, "Textbooks", data.books.length, "Textbooks"],
      ];
  function submit(e) {
    e.preventDefault();
    let fields = Object.fromEntries(new FormData(e.currentTarget));
    if (modal === "Add user")
      update({ users: [...data.users, { ...fields, active: true }] });
    else if (modal === "Set budget") update({ budget: +fields.budget });
    else
      update({
        books: [
          { ...fields, name: file.name.replace(/\.pdf$/i, ""), pending: true },
          ...data.books,
        ],
      });
    say("Changes saved in this preview");
    m("");
    pick(null);
  }
  if (page === "Dashboard")
    return (
      <>
        <Title
          title={teacher ? "Welcome back, Ananya!" : "School overview"}
          sub={
            teacher
              ? "Your Class 9 science workspace."
              : "Manage your library, people and AI usage."
          }
        >
          {teacher ? (
            create
          ) : (
            <Btn cls="lime" icon={ShieldCheck} onClick={() => go(manage)}>
              Review lessons
            </Btn>
          )}
        </Title>
        <div className="stats">
          {stats.map(([I, k, n, p], i) => (
            <button
              key={k}
              onClick={() =>
                go(p, { Published: 1, Drafts: 2, "In review": 3 }[k] || 0)
              }
              className="panel stat"
            >
              <div className="between">
                <span className={"tile tone" + i}>
                  <I size={21} />
                </span>
                <ArrowUpRight size={17} />
              </div>
              <h1>{n}</h1>
              <p>{k}</p>
            </button>
          ))}
        </div>
        <div className="split">
          <div>
            <Section
              title={teacher ? "Recent lessons" : "Lesson moderation"}
              action={
                <button className="row see" onClick={() => go(manage)}>
                  View all <ArrowRight size={16} />
                </button>
              }
            >
              <LessonTable rows={recent.slice(0, 5)} />
            </Section>
          </div>
          <div>
            <Section title={teacher ? "Lesson activity" : "Resources"}>
              {teacher ? (
                <div className="panel pad stack">
                  <div className="between">
                    <h3>Views this week</h3>
                    <BarChart3 size={20} />
                  </div>
                  <h1>328</h1>
                  <div className="bars">
                    {[36, 48, 29, 72, 51, 62, 30].map((v, i) => (
                      <div key={i} title={v + " views"}>
                        <i style={{ height: v * 1.5 }} />
                        {"MTWTFSS"[i]}
                      </div>
                    ))}
                  </div>
                  <Btn onClick={() => go("Feedback")}>
                    Read feedback <ArrowRight size={16} />
                  </Btn>
                </div>
              ) : (
                <Usage />
              )}
            </Section>
          </div>
        </div>
      </>
    );
  if (page === manage)
    return (
      <>
        <Title
          title={page}
          sub={
            teacher
              ? "Edit drafts, review scenes and publish lessons."
              : "Open a lesson to review its source and manage access."
          }
        >
          {teacher && create}
        </Title>
        <Tabs
          items={["All", "Draft", "Under review", "Published"]}
          value={filter}
          set={f}
        />
        <LessonTable
          rows={recent.filter((l) => filter === "All" || filter === l.status)}
        />
      </>
    );
  const add =
    page === "Users"
      ? "Add user"
      : page === "Textbooks" && !teacher
        ? "Upload textbook"
        : page === "AI usage"
          ? "Set budget"
          : "";
  return (
    <>
      <Title
        title={page}
        sub={
          {
            Textbooks: "Class 9 • Science and Technology",
            Users: "Manage access for demo profiles.",
            Feedback: "What students say about your lessons.",
            "Generation jobs": "Sample rendering history for Class 9 Science.",
            "AI usage": "Estimated spend for this demo workspace.",
          }[page]
        }
      >
        {add && (
          <Btn
            icon={add === "Set budget" ? Settings : Plus}
            cls="lime"
            onClick={() => m(add)}
          >
            {add}
          </Btn>
        )}
      </Title>
      {page === "Feedback" && (
        <div className="stack">
          {data.feedback.map((x, i) => (
            <div className="panel pad stack" key={i}>
              <div className="row">
                {x.score === 1 ? (
                  <ThumbsUp size={18} />
                ) : (
                  <ThumbsDown size={18} />
                )}
                <h3>{x.lesson}</h3>
              </div>
              <p>{x.text || "No comment"}</p>
            </div>
          ))}
        </div>
      )}
      {page === "Textbooks" && (
        <div className="stack">
          {data.books.map((b, i) => (
            <div key={i} className="panel pad between">
              <div className="row">
                <span className="tile tone1">
                  <BookOpen />
                </span>
                <div>
                  <h3>{b.name}</h3>
                  <p>
                    {b.board} · {b.language}
                  </p>
                </div>
              </div>
              <span className="tag Biology">
                {b.pending ? "Demo upload" : "Indexed"}
              </span>
            </div>
          ))}
        </div>
      )}
      {page === "Users" && (
        <div className="panel table">
          {data.users.map((u, i) => (
            <div className="between" key={i}>
              <div>
                <h3>{u.name}</h3>
                <p>
                  {u.role} · {u.active ? "Active" : "Inactive"}
                </p>
              </div>
              {i === 2 ? (
                <small>Current user</small>
              ) : (
                <Btn
                  onClick={() =>
                    update({
                      users: data.users.map((x, n) =>
                        n === i ? { ...x, active: !x.active } : x,
                      ),
                    })
                  }
                >
                  {u.active ? "Deactivate" : "Activate"}
                </Btn>
              )}
            </div>
          ))}
        </div>
      )}
      {page === "Generation jobs" && (
        <div className="panel table">
          {lessons
            .filter((x) => x.status !== "Draft")
            .map((l) => (
              <button
                className="between full"
                key={l.id}
                onClick={() => open(l)}
              >
                <span className="row">
                  <Film size={19} />
                  {l.title}
                </span>
                <span className="tag Biology">Completed</span>
              </button>
            ))}
        </div>
      )}
      {page === "AI usage" && (
        <div className="split">
          <div className="panel table">
            {[
              ["Illustrations", 530],
              ["Video clips", 420],
              ["Narration", 210],
              ["Scripts and search", 80],
            ].map(([s, n]) => (
              <div key={s} className="between">
                <h3>{s}</h3>
                <b>₹{n}</b>
              </div>
            ))}
          </div>
          <Usage />
        </div>
      )}
      {modal && (
        <Dialog
          title={modal}
          close={() => {
            m("");
            pick(null);
          }}
        >
          <form className="stack" onSubmit={submit}>
            {modal === "Add user" ? (
              <>
                <label>
                  Name
                  <input name="name" required pattern=".*\S.*" />
                </label>
                <label>
                  Role
                  <Select items={roles} name="role" />
                </label>
                <small>
                  Demo roster only. No account or invitation will be created.
                </small>
              </>
            ) : modal === "Set budget" ? (
              <label>
                Budget in rupees
                <input
                  name="budget"
                  defaultValue={data.budget}
                  type="number"
                  min="1"
                  required
                />
              </label>
            ) : (
              <>
                <label>
                  Textbook PDF
                  <input
                    type="file"
                    accept=".pdf"
                    required
                    onChange={(e) => pick(e.target.files[0])}
                  />
                </label>
                <label>
                  Board
                  <Select
                    items={["Maharashtra State Board", "NCERT"]}
                    name="board"
                  />
                </label>
                <label>
                  Language
                  <Select items={langs} name="language" />
                </label>
                <small>
                  Only the file name is saved. This demo does not read or send
                  your PDF.
                </small>
              </>
            )}
            <Btn cls="dark" disabled={modal === "Upload textbook" && !file}>
              Save changes
            </Btn>
          </form>
        </Dialog>
      )}
    </>
  );
}

function Studio({ fresh }) {
  const { data, lesson, go, say, update } = useApp(),
    base = fresh
      ? {
          ...samples[1],
          title: "",
          duration: 180,
          language: data.lang,
          id: -1,
          status: "Draft",
        }
      : lesson;
  const [l, edit] = useState(base),
    [step, to] = useState(fresh ? 0 : 1),
    [scene, pick] = useState(0),
    [loading, run] = useState(false),
    [checked, check] = useState(false);
  const change = (o) => edit({ ...l, ...o }),
    next = (n) => {
      check(false);
      to(n);
      window.scrollTo(0, 0);
    };
  function generate(e) {
    e.preventDefault();
    if (!l.title.trim()) return;
    run(true);
  }
  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        run(false);
        next(step + 1);
      }, 1300);
      return () => clearTimeout(timer);
    }
  }, [loading]);
  function save(status) {
    const item = {
      ...l,
      id: fresh ? Math.max(...data.lessons.map((x) => x.id)) + 1 : l.id,
      status,
      approved: status === "Published",
    };
    update({
      lessons: [item, ...data.lessons.filter((x) => x.id !== item.id)],
    });
    say(
      status === "Published"
        ? "Published to the student library"
        : "Saved to My lessons",
    );
    go("My lessons");
  }
  function select(chapter) {
    let x = samples.find((s) => s.chapter === chapter);
    change({
      chapter,
      cover: x.cover,
      subject: x.subject,
      title: x.title,
      scenes: [...x.scenes],
    });
    pick(0);
  }
  function sceneEdit(s) {
    change({ scenes: l.scenes.map((v, i) => (i === scene ? s : v)) });
  }
  return (
    <>
      <Title
        title="AI Lesson Studio"
        sub="Create a teacher-verified science lesson."
      >
        {!loading && (
          <Btn
            icon={Save}
            disabled={!l.title.trim()}
            onClick={() => save("Draft")}
          >
            Save draft
          </Btn>
        )}
      </Title>
      <div className="steps">
        {["Lesson details", "Storyboard", "Review & publish"].map((k, i) => (
          <button
            className={step >= i ? "current" : ""}
            onClick={() => next(i)}
            key={k}
            disabled={i > step || loading}
          >
            <b>{step > i ? <Check size={16} /> : i + 1}</b>
            {k}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="empty panel">
          <div className="spinner" />
          <h2>
            {step ? "Assembling your preview…" : "Preparing scene drafts…"}
          </h2>
          <p>Simulated generation · No credits used</p>
        </div>
      ) : !step ? (
        <div className="split">
          <form className="panel pad stack" onSubmit={generate}>
            <h2>Lesson details</h2>
            <div className="fields">
              <label>
                Class
                <Select items={["Class 9"]} />
              </label>
              <label>
                Subject
                <Select items={["Science"]} />
              </label>
            </div>
            <label>
              Textbook chapter
              <Select
                items={samples.map((x) => x.chapter)}
                value={l.chapter}
                onChange={(e) => select(e.target.value)}
              />
            </label>
            <label>
              Lesson topic
              <input
                required
                maxLength={75}
                value={l.title}
                placeholder="e.g. Newton’s First Law"
                onChange={(e) => change({ title: e.target.value })}
              />
            </label>
            <div className="fields">
              <label>
                Narration language
                <Select
                  items={langs}
                  value={l.language}
                  onChange={(e) => change({ language: e.target.value })}
                />
              </label>
              <label>
                Duration
                <select
                  value={l.duration}
                  onChange={(e) => change({ duration: +e.target.value })}
                >
                  {[...new Set([120, 180, 240, 300, l.duration])].map((n) => (
                    <option value={n} key={n}>
                      {time(n)} min
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Key points (optional)
              <textarea
                rows="3"
                placeholder="Use a familiar example, like a moving bus…"
                value={l.notes || ""}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
            <Btn cls="lime end" icon={Sparkles} disabled={!l.title.trim()}>
              Generate storyboard <ArrowRight size={16} />
            </Btn>
          </form>
          <div className="stack">
            <div className="panel pad stack">
              <h3>Lesson preview</h3>
              <img className="cover" src={art[l.cover]} />
              <h2>{l.title || l.chapter}</h2>
              <p>
                {l.language} · {time(l.duration)} · 3 scenes
              </p>
            </div>
            <div className="panel pad stack">
              <Source l={l} />
              <small>
                This demo uses a preset storyboard per chapter. Custom prompts
                and language do not generate new media.
              </small>
            </div>
          </div>
        </div>
      ) : step === 1 ? (
        <>
          <div className="split">
            <div className="panel pad stack">
              <div className="between">
                <h2>{l.title}</h2>
                <Status l={l} />
              </div>
              <img className="cover story" src={art[l.cover]} />
              <div className="sceneTabs">
                {l.scenes.map((v, i) => (
                  <button
                    key={i}
                    className={scene === i ? "chosen" : ""}
                    onClick={() => pick(i)}
                  >
                    Scene 0{i + 1}
                    <small>{time((l.duration * i) / 3)}</small>
                  </button>
                ))}
              </div>
              <label>
                Narration · Scene {scene + 1}
                <textarea
                  rows="3"
                  value={l.scenes[scene]}
                  onChange={(e) => sceneEdit(e.target.value)}
                />
              </label>
              <div className="between">
                <Btn
                  icon={RotateCcw}
                  onClick={() => sceneEdit(samples[l.cover].scenes[scene])}
                >
                  Reset scene
                </Btn>
                <Btn onClick={() => pick((scene + 1) % 3)}>
                  Next scene <ChevronRight size={16} />
                </Btn>
              </div>
            </div>
            <div className="stack">
              <div className="panel pad stack">
                <h3>Textbook source</h3>
                <Source l={l} />
              </div>
              <div className="panel pad stack">
                <h3>Generation settings</h3>
                <p>
                  {l.language} · {time(l.duration)} · 360p
                </p>
                <p>{l.notes}</p>
                <small>
                  Sample storyboard · Edit the text for each scene. Saving a
                  draft of a published lesson removes it from the library until
                  approved again.
                </small>
              </div>
            </div>
          </div>
          <div className="between section">
            <Btn onClick={() => next(0)} icon={ArrowLeft}>
              Details
            </Btn>
            <Btn
              cls="lime"
              disabled={l.scenes.some((s) => !s.trim())}
              onClick={() => run(true)}
              icon={MonitorPlay}
            >
              Generate preview
            </Btn>
          </div>
        </>
      ) : (
        <div className="split">
          <div className="stack">
            <Preview l={l} />
            <h2>{l.title}</h2>
            <Btn icon={Pencil} onClick={() => next(1)}>
              Edit storyboard
            </Btn>
          </div>
          <div className="panel pad stack">
            <h2>Teacher review</h2>
            <Source l={l} />
            <label className="row confirm">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => check(e.target.checked)}
              />
              I’ve reviewed the scenes and sources for this demo.
            </label>
            <Btn
              disabled={!checked}
              cls="lime"
              icon={CheckCircle2}
              onClick={() => save("Published")}
            >
              Approve & publish
            </Btn>
            <Btn onClick={() => save("Under review")}>Save for review</Btn>
          </div>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);

function Reels() {
  const app = useApp(),
    { lesson: l, lessons, data, go, saved, update } = app,
    touch = useRef(0),
    index = lessons.indexOf(l),
    [part, set] = useState(0),
    [playing, play] = useState(true),
    [muted, mute] = useState(!data.sound),
    [test, show] = useState(false),
    [ask, chat] = useState(false),
    [replay, again] = useState(0);
  const upNext = lessons
    .slice(index + 1)
    .concat(lessons.slice(0, index))
    .slice(0, 3);
  const step = (n) => {
    if (lessons.length === 1) {
      set(0);
      show(false);
      play(true);
      again(replay + 1);
      return;
    }
    go(
      "Vidya Reels",
      lessons[(index + n + lessons.length) % lessons.length].id,
    );
  };
  const line = captions(l, data.lang)[part],
    moving = playing && !test && !ask;
  const like = data.likes?.[l.id],
    marked = data.saved.includes(l.id);
  function toggleLike() {
    update({ likes: { ...data.likes, [l.id]: !like } });
  }
  function sound() {
    mute(!muted);
    update({ sound: muted });
  }
  useEffect(() => {
    if (!moving || l.clip) return;
    const timer = setTimeout(
      () => (part === 2 ? show(true) : set(part + 1)),
      Math.max(6000, line.split(" ").length * 460),
    );
    if (!muted && "speechSynthesis" in window) {
      const speech = new SpeechSynthesisUtterance(line);
      speech.lang = /[\u0900-\u097F]/.test(line)
        ? (l.short ? l.language : data.lang) === "Hindi"
          ? "hi-IN"
          : "mr-IN"
        : "en-IN";
      speech.rate = 1.05;
      window.speechSynthesis.speak(speech);
    }
    return () => {
      clearTimeout(timer);
      if (!muted) window.speechSynthesis?.cancel();
    };
  }, [part, moving, muted, test, line, replay]);
  useEffect(() => {
    let key = (e) => {
      if (e.target.closest("input,select,textarea,dialog")) return;
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        step(e.key === "ArrowUp" ? -1 : 1);
      } else if (e.key === " " && e.target === document.body) {
        e.preventDefault();
        play((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const handleWheel = useRef(0);
  function wheel(e) {
    if (test || ask || Math.abs(e.deltaY) < 22) return;
    let now = Date.now();
    if (
      now - handleWheel.current > 400 &&
      now - (window.lastReelWheel || 0) > 750
    ) {
      window.lastReelWheel = now;
      step(Math.sign(e.deltaY));
    }
    handleWheel.current = now;
  }
  return (
    <div className="stage">
      <div
        className="screen"
        onWheel={wheel}
        onTouchStart={(e) => (touch.current = e.touches[0].clientY)}
        onTouchEnd={(e) => {
          let dy = e.changedTouches[0].clientY - touch.current;
          if (!test && Math.abs(dy) > 55) step(dy < 0 ? 1 : -1);
        }}
      >
        {l.clip ? (
          <Clip
            key={replay}
            id={l.clip}
            muted={muted}
            playing={moving}
            ended={() => show(true)}
          />
        ) : (
          <img
            className="keyArt"
            src={posters[l.cover] || art[l.cover]}
            alt=""
          />
        )}
        <div className="shade" />
        <button
          aria-label={playing ? "Pause reel" : "Play reel"}
          className="tapTarget"
          onClick={() => play(!playing)}
        >
          {!playing && (
            <span>
              <Play fill="white" />
            </span>
          )}
        </button>
        <div className="filmBar">
          <span className="frostTag">
            <span /> {l.subject}
          </span>
          <div className="row">
            <Icon
              icon={muted ? VolumeX : Volume2}
              label={muted ? "Read aloud" : "Mute narration"}
              onClick={sound}
            />
            <Icon
              icon={playing ? Pause : Play}
              label={playing ? "Pause" : "Play"}
              onClick={() => play(!playing)}
            />
          </div>
        </div>
        <div className="toolsRail">
          <button aria-pressed={!!like} onClick={toggleLike}>
            <Heart
              fill={like ? "#ff675e" : "none"}
              color={like ? "#ff675e" : "white"}
            />
            {like ? "Liked" : "Like"}
          </button>
          <button aria-pressed={marked} onClick={() => saved(l)}>
            <Bookmark fill={marked ? "white" : "none"} />
            {marked ? "Saved" : "Save"}
          </button>
          <button onClick={() => chat(true)}>
            <Sparkles />
            Ask
          </button>
          <button aria-label="Full lesson" onClick={() => go("Watch", l.id)}>
            <BookOpen />
            Lesson
          </button>
        </div>
        <div className="screenText">
          <div className="creatorLine">
            <Avatar r={1} />
            <b>{l.creator || "Ananya Joshi"}</b>
            <BadgeCheck fill="#bdf468" color="#15332c" size={18} />
          </div>
          <h1 className={line.length > 65 ? "longLine" : ""}>
            {l.clip ? l.title : line}
          </h1>
          <div className="captionInfo">
            {l.clip ? "Class 9 Science" : l.title} <span>·</span>{" "}
            {l.clip ? l.language : l.short ? l.language : data.lang}
          </div>
          <button className="tryQuiz" onClick={() => show(true)}>
            <Brain size={18} />
            Quick quiz <ChevronRight size={16} />
          </button>
        </div>
        {!l.clip && (
          <div className="seekParts">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                aria-label={"Scene " + (i + 1)}
                onClick={() => {
                  set(i);
                  play(true);
                  again(replay + 1);
                }}
                className={part >= i ? "lit" : ""}
              />
            ))}
          </div>
        )}
        {test && (
          <div className="quizLayer">
            <Icon
              icon={X}
              label="Back to reel"
              onClick={() => {
                set(0);
                again(replay + 1);
                show(false);
                play(false);
              }}
            />
            <Quiz l={l} app={app} done={() => step(1)} />
          </div>
        )}
      </div>
      <div className="pager">
        <Icon icon={ArrowUp} label="Previous reel" onClick={() => step(-1)} />
        <Icon icon={ArrowDown} label="Next reel" onClick={() => step(1)} />
      </div>
      <div className="suggestions">
        <div className="between">
          <h2>Up next</h2>
          <button onClick={() => go("Explore")}>
            See all <ChevronRight size={15} />
          </button>
        </div>
        {upNext.map((x) => (
          <button
            className="nextCard"
            key={x.id}
            onClick={() => go("Vidya Reels", x.id)}
          >
            <img src={art[x.cover]} />
            <div>
              <small>{x.subject}</small>
              <b>{x.title}</b>
              <small>{x.creator || "Ananya Joshi"}</small>
            </div>
          </button>
        ))}
        <div className="gamePromo">
          <div className="row">
            <Gamepad2 size={19} />
            QUICK GAME
          </div>
          <h2>Science match</h2>
          <p>Match 4 terms to their meanings.</p>
          <button onClick={() => go("Match game")}>
            Play now <ArrowRight size={15} />
          </button>
        </div>
        <div className="keyhint">
          <kbd>↑</kbd>
          <kbd>↓</kbd> or scroll to switch reels
        </div>
      </div>
      {ask && (
        <Dialog title="Ask Vidya" close={() => chat(false)}>
          <Reader app={app} />
        </Dialog>
      )}
    </div>
  );
}
