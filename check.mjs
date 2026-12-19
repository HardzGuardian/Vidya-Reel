import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" }),
  page = await browser.newPage();
page.setDefaultTimeout(3500);
const url = pathToFileURL("dist/index.html").href,
  errors = [];
page.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
const visit = async (path) => {
  await page.goto(url + "#" + path);
  await page.waitForTimeout(120);
  await page.evaluate(() => document.fonts.ready);
};
for (const width of [1440, 390, 1024]) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 940 });
  for (let [i, path] of [
    "0/Home",
    "1/Dashboard",
    "2/Dashboard",
    "1/AI Lesson Studio/-1",
    "1/AI Lesson Studio/7",
    "0/Watch/1",
    "0/Explore",
    "0/Ask Vidya",
    "2/Users",
    "2/Moderation",
    "2/Textbooks",
    "2/AI usage",
    "1/Generation jobs",
    "0/Settings",
    "0/Vidya Reels",
    "0/History",
    "0/Saved",
    "0/Downloads",
    "1/My lessons",
    "1/Feedback",
    "2/Review/1",
    "0/Help center",
    "0/Quiz break",
    "0/Match game",
    "1/Create reel",
  ].entries()) {
    await visit(path);
    if (await page.evaluate(() => document.body.scrollWidth > innerWidth))
      errors.push("overflow " + width + path);
    if ((i < 6 || i === 14 || i > 21) && width !== 1024)
      await page.screenshot({
        path: "previews/" + width + "-" + i + ".png",
        fullPage: i > 0,
      });
  }
}
const click = async (s) =>
  page.getByRole("button", { name: s, exact: true }).first().click();
await visit("0/Home");
await click("Student");
await click("Teacher");
await click("Create lesson");
await page.getByPlaceholder("e.g. Newton’s First Law").fill("Motion preview");
await click("Generate storyboard");
await click("Scene 02 1:00");
await page.locator("textarea").fill("Inertia test");
await click("Generate preview");
await page.getByRole("checkbox").check();
await click("Approve & publish");
await page.getByText("Motion preview").first().waitFor();
await visit("0/Explore");
await click("Watch Motion preview");
await click("Transcript");
await page.getByText("Inertia test", { exact: true }).waitFor();
await visit("2/Review/9");
await click("Unpublish");
await visit("0/Explore");
if (await page.getByText("Motion preview").count())
  errors.push("still visible");
await visit("0/Vidya Reels");
await click("Next reel");
await click("Full lesson");
await page.getByLabel("Caption language").selectOption("Marathi");
await page.getByText("बस थांबली की आपण पुढे का झुकतो?").first().waitFor();
const down = page.waitForEvent("download");
await click("Download notes");
console.log((await down).suggestedFilename());
console.log("workflow done", errors);
await browser.close();
if (errors.length) process.exitCode = 1;
