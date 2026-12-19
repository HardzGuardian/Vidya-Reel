import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage();
p.on("pageerror", console.error);
for (const width of [390, 1440, 1280, 768, 320]) {
  await p.setViewportSize({
    width,
    height:
      width === 390 ? 844 : width === 320 ? 568 : width === 1280 ? 720 : 900,
  });
  for (let [i, s] of [
    "0/Vidya Reels",
    "1/Create reel/-1",
    "0/Quiz break",
    "2/Dashboard",
    "1/Dashboard",
    "0/Explore",
  ].entries()) {
    await p.goto("http://127.0.0.1:8765/#" + s);
    await p.waitForTimeout(140);
    await p.evaluate(() => document.fonts.ready);
    const o = await p.evaluate(() => [
      document.body.scrollWidth - innerWidth,
      document.body.scrollHeight - innerHeight,
    ]);
    if (o[0] > 0 || (!i && o[1] > 0)) console.log(width, s, o);
    if (i < 2)
      await p.screenshot({
        path: "previews/" + width + (i ? "-creator" : "-feed") + ".png",
      });
  }
}
await b.close();
