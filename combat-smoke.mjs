import { chromium } from "playwright";
import assert from "node:assert/strict";

// Observe the arcade shoot sound in a production browser without exposing state
// or adding debug hooks to the app. Each successful shot plays tone 260 once.
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    window.fired = 0;
    const descriptor = Object.getOwnPropertyDescriptor(AudioParam.prototype, "value");
    Object.defineProperty(AudioParam.prototype, "value", {
      ...descriptor,
      set(value) {
        if (value === 260) window.fired++;
        return descriptor.set.call(this, value);
      },
    });
    window.pad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0, 0] };
    Object.defineProperty(navigator, "getGamepads", { value: () => [window.pad] });
  });
  await page.goto(process.env.URL || "http://localhost:4173/");
  await page.getByText("Campaña", { exact: true }).click();
  await page.getByText("Paco Bellota", { exact: true }).click();
  await page.getByRole("button", { name: /1-1 Arco de la Estrella/ }).click();
  await page.waitForSelector("canvas");
  const count = () => page.evaluate(() => window.fired);
  const expectCount = async (target) => {
    await page.waitForFunction((n) => window.fired >= n, target);
    assert.equal(await count(), target);
  };
  await page.keyboard.down("KeyJ");
  await expectCount(1);
  await page.waitForTimeout(1400);
  assert.equal(await count(), 1, "mantener la tecla no debe repetir");
  await page.keyboard.up("KeyJ");
  await page.waitForTimeout(350);
  await page.keyboard.press("KeyJ");
  await expectCount(2);
  await page.waitForTimeout(500);
  await page.getByText("FUEGO", { exact: true }).tap();
  await expectCount(3);
  await page.waitForTimeout(600);
  await page.evaluate(() => (window.pad.buttons[2].pressed = true));
  await expectCount(4);
  await page.waitForTimeout(1400);
  assert.equal(await count(), 4, "mantener X del mando no debe repetir");
  await page.evaluate(() => (window.pad.buttons[2].pressed = false));
  await page.waitForTimeout(500);
  await page.evaluate(() => (window.pad.buttons[2].pressed = true));
  await expectCount(5);
  await page.evaluate(() => (window.pad.buttons[2].pressed = false));
  assert.deepEqual(errors, []);
  console.log("OK: un disparo por pulsación real (teclado, toque y Gamepad API simulado)");
} finally {
  await browser.close();
}
