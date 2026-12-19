import { chromium } from "playwright";
import assert from "node:assert/strict";
import { quiz } from "./questions.mjs";
const browser = await chromium.launch({ channel: "chrome" }),
  p = await browser.newPage({ viewport: { width: 390, height: 844 } });
p.on("pageerror", (e) => {
  console.error(e);
  process.exitCode = 1;
});
p.setDefaultTimeout(9000);
const click = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click(),
  visit = async (path) => {
    await p.goto("http://127.0.0.1:8765/#" + path);
    await p.waitForTimeout(250);
  };
try {
  await visit("0/Vidya Reels");
  await click("Quick quiz");
  await p.locator(".quiz button").nth(1).click();
  await p.getByText("Correct!", { exact: true }).waitFor();
  await p.screenshot({ path: "previews/quiz.png" });
  await visit("0/Match game");
  for (let [, , , , , term, description] of quiz) {
    const a = p.getByRole("button", { name: term, exact: true });
    if (await a.count()) {
      await a.click();
      await click(description);
    }
  }
  await p.getByText("All four pairs in 4 moves!").waitFor();
  await visit("1/Create reel");
  await p
    .getByPlaceholder("Why do we lean forward when a bus stops?")
    .fill("Explain inertia");
  await click("Build reel prompt");
  await p.getByText("Choose video").waitFor({ timeout: 120000 });
  await click("Choose video");
  await p.locator(".exportHelp summary").click();

  await p.waitForFunction(
    () =>
      document.querySelector("button.btn.dark") &&
      !document.querySelector("button.btn.dark").disabled,
    null,
    { timeout: 120000 },
  );
  const down = p.waitForEvent("download");
  await click("Export prompt JSON");
  assert.equal((await down).suggestedFilename(), "seedance-request.json");
  await click("Add quiz");
  await p.getByRole("checkbox").check();
  await click("Post to Vidya Reels");
  await p.waitForURL("**/#1/My%20lessons/-1");
  await click("Teacher");
  await click("Student");
  await p
    .locator(".captionInfo")
    .getByText("Newton’s Laws of Motion")
    .waitFor();
  await click("Quick quiz");
  await p.locator(".quiz button").first().click();
  await p.getByText("Correct!", { exact: true }).waitFor();
  console.log("Published, played quiz and matched terms");
} finally {
  await browser.close();
}
