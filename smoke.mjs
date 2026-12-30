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
  await p.waitForSelector("main.hero .portrait");
  for (const [width, height] of [
    [844, 390],
    [960, 540],
  ]) {
    await p.setViewportSize({ width, height });
    const area = await p.locator("main.hero").boundingBox();
    const box = await p.locator("main.hero .box").boundingBox();
    assert.ok(
      area.width >= width * 0.8 &&
        box.width > width * 0.5 &&
        box.height < area.height,
    );
  }
  await p.screenshot({ path: "/tmp/selection.png" });
  for (let i = 0; i < 2; i++) {
    await p.keyboard.press("Enter");
    await p.waitForTimeout(200);
  }
  await p.waitForSelector("canvas", { timeout: 6000 });
  await p.waitForFunction(() => document.querySelector("canvas").width >= 960);
  await p.keyboard.down("KeyD");
  // Repetir toques para la Bellotera semiautomática durante esta prueba.
  const fire = async (ms) => {
    const until = Date.now() + ms;
    do {
      await p.keyboard.press("KeyJ", { delay: 35 });
      await p.waitForTimeout(125);
    } while (Date.now() < until);
  };
  const firing = fire(6300);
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
  // Superar una pantalla completa de desplazamiento antes de comprobar los disparos.
  await firing;
  await p.keyboard.up("KeyD");
  await p.keyboard.down("KeyS");
  await p.waitForTimeout(260);
  await p.keyboard.press("KeyJ", { delay: 35 });
  await p.waitForTimeout(45);
  const shot = await p.screenshot({ path: "/tmp/crouch.png" });
  const visible = await p.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(
      new Blob([new Uint8Array(bytes)], { type: "image/png" }),
    );
    const ctx = new OffscreenCanvas(960, 540).getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(390, 375, 570, 40).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] === 255 && pixels[i + 1] === 191 && pixels[i + 2] === 24)
        count++;
    return count;
  }, Array.from(shot));
  assert.ok(visible > 10, "No hay proyectiles visibles tras avanzar la cámara");
  await p.keyboard.up("KeyS");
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
