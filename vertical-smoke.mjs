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
        if (window.freeze) return;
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
    const driven = await page.evaluate(async (start) => {
      const { read, defaults } = await import("/src/input.ts");
      let at = 0,
        keys = new Set();
      const { g, path } = window.observed,
        p = g.players[0];
      // Accelerate the same browser keyboard input loop for the software
      // renderer. No position, HP, enemy or camera overrides.
      g.sound = () => {};
      function key(code, pressed) {
        if (pressed === keys.has(code)) return;
        window.dispatchEvent(
          new KeyboardEvent(pressed ? "keydown" : "keyup", {
            code,
            bubbles: true,
            cancelable: true,
          }),
        );
        if (pressed) keys.add(code);
        else keys.delete(code);
      }
      for (
        let t = 0;
        t < 6000 && !g.result && Math.abs(g.camY - start) <= 115;
        t++
      ) {
        while (
          at < path.length &&
          Math.abs(path[at].x - p.x) < 3 &&
          Math.abs(path[at].y - p.y) < 2 &&
          !p.dy
        )
          at++;
        const w = path[at];
        if (!w) break;
        const dx = w.x - p.x;
        key("KeyA", dx < -2);
        key("KeyD", dx > 2);
        key("Space", w.y < p.y - 2 && !p.dy && !p.jumping);
        key("KeyS", w.y > p.y + 5 && !p.dy);
        key("KeyJ", t % 2 === 0);
        key("KeyK", true);
        g.step([read(defaults[0], 0, 0.38)]);
      }
      for (const code of [...keys]) key(code, false);
      window.freeze = true; // freeze the naturally reached frame for capture
      return {
        x: p.x,
        y: p.y,
        camY: g.camY,
        tick: g.tick,
        result: g.result,
        at,
      };
    }, initial);
    assert.ok(Math.abs(driven.camY - initial) > 115, JSON.stringify(driven));
    await page.waitForTimeout(350);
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
