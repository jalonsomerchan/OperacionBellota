import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [label, viewport] of [
    [/^1-1 /, { width: 960, height: 540 }],
    [/^1-2 /, { width: 844, height: 390 }],
  ]) {
    const page = await browser.newPage({
      viewport,
      hasTouch: viewport.width === 844,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(() =>
      localStorage.setItem(
        "bellota",
        JSON.stringify({ unlock: 110, completed: [], low: true }),
      ),
    );
    await page.goto(process.env.URL || "http://localhost:5173/");
    // Observe the actual Game created by the level menu. The wrapper only
    // records state; all movement below is sent through real keyboard events.
    await page.evaluate(async () => {
      const { Game } = await import("/src/game.ts");
      const { course } = await import("/src/routes.ts");
      const original = Game.prototype.step;
      Game.prototype.step = function (inputs) {
        original.call(this, inputs);
        if (!window.observed)
          window.observed = {
            g: this,
            path: course(this.index, this.level.length, this.rideEnd).path,
          };
      };
    });
    await page.getByText("Campaña", { exact: true }).click();
    await page.getByText("Paco Bellota", { exact: true }).click();
    await page.getByRole("button", { name: label }).click();
    await page.waitForSelector("canvas");
    await page.waitForFunction(() => window.observed);
    const initial = await page.evaluate(() => window.observed.g.camY);
    await page.evaluate(() => {
      let at = 0,
        keys = new Set();
      function key(code, pressed) {
        if (pressed === keys.has(code)) return;
        document.dispatchEvent(
          new KeyboardEvent(pressed ? "keydown" : "keyup", {
            code,
            bubbles: true,
          }),
        );
        if (pressed) keys.add(code);
        else keys.delete(code);
      }
      function drive() {
        const { g, path } = window.observed,
          p = g.players[0];
        if (g.result || window.stop) return;
        while (
          at < path.length &&
          Math.abs(path[at].x - p.x) < 7 &&
          Math.abs(path[at].y - p.y) < 4 &&
          !p.dy
        )
          at++;
        const w = path[at];
        if (!w) return;
        const dx = w.x - p.x;
        key("KeyA", dx < -5);
        key("KeyD", dx > 5);
        key("Space", w.y < p.y - 2 && !p.dy && !p.jumping);
        key("KeyS", w.y > p.y + 5 && !p.dy);
        key("KeyJ", !keys.has("KeyJ"));
        key("KeyK", true);
        requestAnimationFrame(drive);
      }
      drive();
    });
    try {
      await page.waitForFunction(
        (start) => Math.abs(window.observed.g.camY - start) > 115,
        initial,
        { timeout: 90000 },
      );
    } catch (err) {
      console.error(
        await page.evaluate(() => {
          const g = window.observed.g;
          return {
            p: g.players[0],
            camY: g.camY,
            tick: g.tick,
            result: g.result,
          };
        }),
      );
      await page.screenshot({ path: "/tmp/vertical-failure.png" });
      throw err;
    }
    const state = await page.evaluate(() => {
      window.stop = true;
      const g = window.observed.g;
      return {
        x: g.players[0].x,
        y: g.players[0].y,
        camY: g.camY,
        tick: g.tick,
      };
    });
    assert.ok(Math.abs(state.camY - initial) > 115);
    assert.deepEqual(errors, []);
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path:
          process.env.SCREENSHOTS +
          "/vertical-" +
          label.source.slice(1, 4) +
          ".png",
      });
    console.log("OK vertical", label, state);
    await page.close();
  }
} finally {
  await browser.close();
}
