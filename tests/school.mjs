import { checkGames } from "./games.mjs";
import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const db = "browser_" + randomBytes(5).toString("hex"),
  base = "http://127.0.0.1:8791/",
  dir = ".vr/" + db;
let service;
async function start() {
  service = spawn(".venv/Scripts/python.exe", ["-m", "tests.live", db], {
    stdio: "inherit",
    windowsHide: true,
  });
  for (let i = 0; i < 100; i++) {
    if (service.exitCode !== null) throw Error("startup failed");
    try {
      if ((await fetch(base + "api/me")).ok) return;
    } catch {}
    await wait(160);
  }
  throw Error("No response");
}
async function stop() {
  if (service?.exitCode === null) {
    const stopped = new Promise((resolve) => service.once("exit", resolve));
    service.kill();
    await stopped;
  }
}
const browser = await chromium.launch({ channel: "chrome" }),
  errors = [];
async function page(width) {
  const p = await browser.newPage({ viewport: { width, height: 880 } });
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base);
  return p;
}
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const fill = (p, k, v) => p.locator('[name="' + k + '"]').fill(v);
const see = (p, s) => p.getByText(s, { exact: true }).first().waitFor();
async function register(p, name, role, code) {
  await click(p, role + " sign-up");
  await fill(p, "name", name);
  await fill(p, "username", name);
  await fill(p, "password", "testing-only-123");
  if (code) await fill(p, "code", code);
  await click(p, code ? "Create student account" : "Request approval");
}
try {
  await start();
  const a = await page(1360);
  await a.goto(base + "#setup=" + readFileSync(dir + "/bootstrap.key", "utf8"));
  await a.reload();
  await see(a, "Create your school");
  await a.screenshot({ path: ".vr/setup.png" });
  await fill(a, "name", "Admin");
  await fill(a, "username", "owner");
  await fill(a, "school", "School test");
  await fill(a, "password", "temporary-123");
  await click(a, "Create school");
  await see(a, "People");
  await click(a, "Renders");
  await a.getByText(/^Paid generation is off/).waitFor();
  await click(a, "People");
  const t = await page(1360);
  await see(t, "Welcome back");
  await t.screenshot({ path: ".vr/signin.png" });
  await register(t, "Teacher", "Teacher");
  await t.getByRole("status").waitFor();
  await click(a, "Refresh");
  await click(a, "Approve teacher");
  await see(a, "@teacher · teacher · active");
  await fill(t, "username", "Teacher");
  await fill(t, "password", "testing-only-123");
  await t.locator("form button").click();
  await click(t, "Classes");
  await fill(t, "title", "9A Science");
  await click(t, "Create class");
  await see(t, "9A Science");
  const code = await t
    .locator("button")
    .filter({ hasText: /[A-F0-9]{10}/ })
    .first()
    .textContent();
  const s = await page(390);
  await register(s, "Student", "Student", code.trim());
  await see(s, "No published lessons yet");
  await click(t, "Create reel");
  await fill(t, "title", "Why do we move forward?");
  await fill(t, "source", "Science 1, page 12");
  await fill(t, "chapter", "Motion");
  await click(t, "Continue");
  await t
    .getByPlaceholder("Write one short explanation in the selected language.")
    .fill("बस अचानक थांबली तर काय होते? बस थांबली तरी शरीराचा वरचा भाग पुढे सरकतो.");
  await click(t, "Auto-arrange");
  await click(t, "Scene 2");
  await click(t, "Animated robot teacher");
  await click(t, "Duplicate scene");
  await t.getByLabel("Visual", { exact: true }).selectOption("fraction");
  await t.getByLabel("On-screen text").fill("3/0");
  assert.ok(
    await t.getByRole("button", { name: "Render narrated MP4" }).isDisabled(),
  );
  await t.getByLabel("On-screen text").fill("3/4");
  await t.getByAltText("Scene preview").waitFor();
  await t.setViewportSize({ width: 390, height: 860 });
  assert.ok(
    await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.ok(
    await t
      .locator(".storyEditor")
      .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
  );
  await t.locator(".storyEditor").screenshot({ path: ".vr/story-mobile.png" });
  await t.setViewportSize({ width: 1360, height: 880 });
  await click(t, "Move earlier");
  await click(t, "Remove scene");
  await click(t, "Scene 1");
  await click(t, "Animated cat teacher");
  await t.getByText("Use Higgsfield instead", { exact: true }).click();
  await t.getByText(/^Paid generation is off/).waitFor();
  await t.getByText("Use Higgsfield instead", { exact: true }).click();
  await click(t, "Render narrated MP4");
  await t
    .getByText("Ready. Preview your clip below before continuing.")
    .waitFor({ timeout: 90000 });
  await t.locator("video").waitFor();
  const [job] = await (await t.request.get(base + "api/renders")).json();
  assert.deepEqual(
    job.storyboard.scenes.map((row) => row.presenter),
    ["cat", "robot"],
  );
  const repeat = await t.request.post(base + "api/renders", {
    data: job,
    headers: { "X-Vidya": "school" },
  });
  assert.equal((await repeat.json()).id, job.id);
  await click(t, "Animated owl teacher");
  assert.equal(await t.locator("video").count(), 0);
  await t.getByText("Recent clips", { exact: true }).click();
  await t.getByRole("button", { name: /Marathi · Science · 2 scenes/ }).click();
  await t.locator("video").waitFor();
  await click(t, "Continue");
  for (const [k, v] of Object.entries({
    question: "What resists a change in motion?",
    A: "Inertia",
    B: "Heat",
    C: "Light",
    explanation: "Objects resist a change in motion.",
  }))
    await fill(t, k, v);
  await click(t, "Save draft");
  await t.locator(".lessonEntry").first().click();
  await t.getByRole("checkbox").check();
  await click(t, "Publish to class");
  await see(t, "published");
  await click(s, "Refresh");
  await s.locator("video").waitFor();
  await s.waitForFunction(
    () => document.querySelector("video")?.readyState >= 2,
  );
  await s.screenshot({ path: ".vr/student.png" });
  await s.getByLabel("Chapter playlist").selectOption({ index: 1 });
  await click(s, "+ Follow");
  await click(s, "Following");
  await click(s, "Quick quiz");
  await click(s, "B. Heat");
  await see(s, "Review the answer");
  await click(s, "Review (1)");
  await click(s, "Quick quiz");
  await click(s, "Replay");
  await click(s, "Quick quiz");
  await click(s, "A. Inertia");
  await see(s, "Correct!");
  await s
    .locator("summary")
    .filter({ hasText: "Source and reporting" })
    .click();
  await s.getByLabel("Playback quality").selectOption("low");
  await s.waitForFunction(
    () =>
      document.querySelector("video")?.currentSrc.includes("quality=low") &&
      document.querySelector("video").readyState >= 2,
  );
  await s.getByText("Keep offline for 24 hours", { exact: true }).click();
  await fill(s, "passphrase", "test-private-offline");
  await click(s, "Download lesson");
  await s.getByText(/^Saved on this device/).waitFor({ timeout: 25000 });
  await click(s, "Prepare offline practice");
  await s.getByText(/^Ready for offline practice/).waitFor();
  await s.context().setOffline(true);
  await click(s, "Replay");
  await s.waitForFunction(
    () =>
      document.querySelector("video")?.currentSrc.startsWith("blob:") &&
      document.querySelector("video")?.readyState >= 2,
  );
  await click(s, "Quick quiz");
  await click(s, "A. Inertia");
  await s.getByText(/^Answer saved/).waitFor();
  await s.context().setOffline(false);
  await see(s, "Correct!");
  await click(t, "Refresh");
  await t.locator(".lessonEntry").click();
  await t.getByText(/^1 offline practice attempts/).waitFor();
  await click(t, "← All reels");
  console.log(
    "PASS: offline playback and delayed quiz feedback, separated from online results",
  );
  await s.context().setOffline(true);
  await s.reload();
  await see(s, "VidyaReel · Offline");
  await fill(s, "key", "wrong-passphrase");
  await click(s, "Unlock lesson");
  await see(s, "Check your passphrase or download the lesson again.");
  await fill(s, "key", "test-private-offline");
  await click(s, "Unlock lesson");
  await see(s, "Why do we move forward?");
  await s.waitForFunction(
    () => document.querySelector("video")?.readyState >= 1,
  );
  await click(s, "Inertia");
  await see(
    s,
    "Answer saved for sync. Sign in to the same account when online.",
  );
  await click(s, "Lock lesson");
  await s.context().setOffline(false);
  await s.getByText("Quick quiz", { exact: true }).waitFor({ timeout: 15000 });
  await s.waitForFunction(
    () => !Object.keys(localStorage).some((k) => k.startsWith("vr.offline.")),
  );
  await click(t, "Refresh");
  await t.locator(".lessonEntry").click();
  await t.getByText(/^2 offline practice attempts/).waitFor();
  await click(t, "← All reels");
  console.log(
    "PASS: encrypted offline reload, wrong passphrase rejection, lesson playback and queued answer sync",
  );
  await checkGames(s, click, see);
  await stop();
  await start();
  await t.reload();
  await see(t, "2 attempts · 1 correct");
  await s.reload();
  await s.locator("video").waitFor();
  await t.locator(".lessonEntry").click();
  await click(t, "Unpublish");
  await see(t, "withdrawn");
  await s.reload();
  await see(s, "No published lessons yet");
  await click(t, "Create reel");
  await click(t, "Add source");
  const book = t.locator(".bookReader");
  await fill(book, "title", "Forces and Motion");
  await fill(book, "edition", "Test edition");
  await click(t, "Paste lesson text instead");
  await t
    .getByLabel("Extracted text")
    .fill(
      "Inertia is resistance to a change in motion. An object at rest stays at rest unless acted on by a net force.",
    );
  await click(t, "Index reviewed pages");
  const prompt = book.locator('[name="question"]');
  await prompt.waitFor({ timeout: 65000 });
  assert.equal(await prompt.inputValue(), "Explain Inertia");
  await click(t, "Find lesson material");
  await t.getByText("Use in reel", { exact: true }).waitFor({ timeout: 90000 });
  await click(t, "Recall a term");
  await book.getByText(/____/).waitFor();
  await click(t, "Apply the idea");
  await click(t, "Use in reel");
  const draft = t.locator(".editLesson");
  assert.equal(
    await draft.locator('[name="language"]').inputValue(),
    "English",
  );
  assert.match(
    await draft.locator('[name="source"]').inputValue(),
    /Forces and Motion/,
  );
  await click(t, "Continue");
  await click(t, "Scene 2");
  assert.equal(
    await t
      .getByRole("button", { name: "Animated robot teacher" })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click(t, "Animated owl teacher");
  await t.getByAltText("Scene preview").waitFor();
  assert.match(
    await t
      .getByPlaceholder("Write one short explanation in the selected language.")
      .inputValue(),
    /Inertia/i,
  );
  assert.match(
    await draft.locator('[name="question"]').inputValue(),
    /trolley/,
  );
  assert.equal(
    await t.getByLabel("Visual", { exact: true }).inputValue(),
    "inertia",
  );
  await t.screenshot({ path: ".vr/studio-v3.png", fullPage: true });
  await click(t, "Render narrated MP4");
  await t
    .getByText("Ready. Preview your clip below before continuing.")
    .waitFor({ timeout: 100000 });
  await click(t, "Continue");
  await click(t, "Save draft");
  await t
    .locator(".lessonEntry")
    .filter({ hasText: "Explain Inertia" })
    .waitFor({ timeout: 30000 });
  await t.reload();
  await t
    .locator(".lessonEntry")
    .filter({ hasText: "Explain Inertia" })
    .click();
  await see(t, "Forces and Motion · Test edition · p. 1");
  await see(t, "Publish to class");
  console.log(
    "PASS: reviewed text, source-derived prompt, cited script, generated quiz, English animated MP4, saved draft",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: 3 browser contexts, publication, grade, restart, withdrawal",
  );
} catch (e) {
  for (const context of browser.contexts())
    for (const page of context.pages())
      console.log((await page.locator("body").innerText()).slice(0, 700));
  throw e;
} finally {
  await browser.close();
  await stop();
}
