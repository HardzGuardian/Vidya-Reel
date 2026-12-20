import assert from "node:assert/strict";
import { Chess } from "chess.js";
export async function checkGames(s, click, see) {
  const sq = (x) => s.locator('[data-square="' + x + '"]').click();
  await click(s, "Play");
  await s.screenshot({ path: ".vr/play.png", fullPage: true });
  await click(s, "Play chess");
  await sq("e2");
  await sq("e4");
  await see(s, "White to move");
  await s.screenshot({ path: ".vr/board.png" });
  assert.equal(
    await s.evaluate(() => document.body.scrollWidth <= innerWidth),
    true,
  );
  await s.reload();
  await click(s, "Play");
  await click(s, "Resume game");
  await s.locator(".moves").filter({ hasText: "e4" }).waitFor();
  await click(s, "All games");
  await s.getByLabel("Chess opponent").selectOption("local");
  s.once("dialog", (d) => d.accept());
  await click(s, "New round");
  await s.context().setOffline(true);
  for (const x of ["f2", "f3", "e7", "e5", "g2", "g4", "d8", "h4"]) await sq(x);
  await see(s, "Black wins");
  await click(s, "All games");
  await click(s, "Solve puzzle");
  const fens = [
    "6k1/5ppp/8/8/8/8/8/R5K1",
    "7k/8/5KQ1/8/8/8/8/8",
    "1k6/ppp5/8/8/8/8/8/1K5Q",
  ];
  for (let i = 0; i < 3; i++) {
    const index =
      Number((await s.getByText(/^Puzzle /).textContent()).at(-1)) - 1;
    const winning = new Chess(fens[index] + " w - - 0 1")
      .moves({ verbose: true })
      .filter((x) => x.san.endsWith("#"));
    assert.equal(winning.length, 1);
    await sq(winning[0].from);
    await sq(winning[0].to);
    await see(s, "Solved!");
    if (i < 2) await click(s, "Next round");
  }
  await click(s, "All games");
  await click(s, "Play Number Target");
  const goal = Number(
    (await s.locator(".miniGame h3").innerText()).split(" ").at(-1),
  );
  for (const n of { 13: [2, 4, 7], 28: [5, 8, 15], 30: [4, 7, 19] }[goal])
    await click(s, String(n));
  await see(s, "Solved!");
  await click(s, "All games");
  await click(s, "Play Put It in Order");
  while (await s.locator(".miniGame button").count()) {
    await click(s, "Hint");
    const text = await s.locator(".miniGame p").textContent();
    await click(s, text.slice("Next step is ".length));
  }
  await see(s, "Solved!");
  await click(s, "All games");
  await click(s, "Play Science Match");
  for (let i = 0; i < 4; i++) {
    await s.locator(".pairGrid>div:first-child button").nth(i).click();
    await click(s, "Hint");
    await click(
      s,
      (await s.locator(".miniGame p").textContent()).split(" → ")[1],
    );
  }
  await see(s, "Solved!");
  await s.context().setOffline(false);
  await s.waitForFunction(
    async () =>
      (await (await fetch("/api/practice")).json()).reduce(
        (n, x) => n + x.rounds,
        0,
      ) === 7,
  );
  await click(s, "All games");
  await s.reload();
  await click(s, "Play");
  await s.getByText(/^3 finished/).waitFor();
  await click(s, "Reels");
  console.log(
    "PASS: chess worker, resume, local checkmate, three puzzles and three games offline, seven synchronized results",
  );
}
