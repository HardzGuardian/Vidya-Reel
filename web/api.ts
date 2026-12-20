export type Person = {
  practice_id: string;
  id: number;
  name: string;
  username: string;
  role: "teacher" | "student" | "admin";
  status: string;
};
export type Profile = { user: Person | null; school: { name: string } | null };
export type Room = {
  id: number;
  title: string;
  teacher_name: string;
  code?: string;
  expires?: string;
  members?: { id: number; name: string; username: string; active: boolean }[];
};
export type Reel = {
  id: number;
  title: string;
  class_name: string;
  class_id: number;
  subject: string;
  language: string;
  source: string;
  chapter: string;
  sequence_no: number;
  citation?: string;
  teacher_name: string;
  question: string;
  choices: string[];
  correct?: number;
  explanation?: string;
  state: string;
  attempts?: number;
  offline_rounds?: number;
  answered?: number;
  successes?: number;
  saved?: boolean;
  liked?: boolean;
  latest?: boolean | null;
  following?: boolean;
  reported?: boolean;
  reports?: string[];
};
export type Context = {
  user: Person;
  rooms: Room[];
  reels: Reel[];
  people: Person[];
  go: (s: string) => void;
  busy: boolean;
  run: (
    action: () => Promise<unknown>,
    notice?: string,
    route?: string,
  ) => Promise<boolean>;
};
export async function api<T = unknown>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const form = body instanceof FormData;
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      "X-Vidya": "school",
      ...(!form && body ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? body : JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && path !== "login") location.reload();
    throw Error(data?.detail || "Service unavailable. Please retry.");
  }
  return data;
}
export function fields(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}
export const media = (id: number, low = false) =>
  "/api/reels/" + id + "/media" + (low ? "?quality=low" : "");
