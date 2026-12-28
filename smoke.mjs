import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 960, height: 540 },
    hasTouch: true,
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() => {
    window.pad = {
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      axes: [0, 0],
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [window.pad],
    });
  });
  await p.goto(process.env.URL || "http://localhost:4173/");
  await p.waitForSelector(".menu");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/title.png" });
  const pad = async (i) => {
    await p.waitForTimeout(140);
    await p.evaluate((i) => (window.pad.buttons[i].pressed = true), i);
    await p.waitForTimeout(100);
    await p.evaluate((i) => (window.pad.buttons[i].pressed = false), i);
  };
  await pad(13);
  assert.match(
    await p.evaluate(() => document.activeElement.textContent),
    /Cooperativo/,
  );
  await pad(12);
  await pad(0);
  await p.waitForSelector(".hero");
  for (let i = 0; i < 2; i++) {
    await p.keyboard.press("Enter");
    await p.waitForTimeout(200);
  }
  await p.waitForSelector("canvas", { timeout: 6000 });
  await p.keyboard.down("KeyD");
  await p.keyboard.down("KeyJ");
  console.log(
    "FPS de Chromium local",
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          const start = performance.now();
          let count = 0;
          function frame(now) {
            count++;
            if (now - start >= 1600)
              resolve(Math.round((1000 * count) / (now - start)));
            else requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        }),
    ),
  );
  await p.screenshot({ path: "/tmp/play.png" });
  await p.keyboard.up("KeyD");
  await p.keyboard.up("KeyJ");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.locator(".touch button").first().tap();
  await p.locator(".touch button").last().tap();
  await p.locator(".stick").tap({ position: { x: 57, y: 36 } });
  await p.locator(".pauseBtn").tap();
  await p.getByText("Ajustes").click();
  await p.locator("input").first().press("ArrowLeft");
  await p.waitForFunction(
    () =>
      navigator.serviceWorker.controller !== null ||
      navigator.serviceWorker.ready.then(() => true),
  );
  await p.reload();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.bellota).volume),
    0.65,
  );
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector(".menu");
  await p.getByText("Supervivencia").tap();
  await p.getByText("María Cereza").tap();
  await p.getByText("Empezar").tap();
  await p.waitForSelector("canvas");
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok((await p.locator("canvas").boundingBox()).width <= 390);
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.getByText("Continuar").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "OK · teclado, mando simulado, táctil, ajustes, pausa, offline y supervivencia",
  );
} finally {
  await b.close();
}
