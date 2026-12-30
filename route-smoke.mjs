import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [label, viewport] of [
    [/^1-1 /, { width: 960, height: 540 }],
    [/^5-4 /, { width: 844, height: 390 }],
    [/^11-10 /, { width: 960, height: 540 }],
  ]) {
    const page = await browser.newPage({ viewport, hasTouch: viewport.width === 844 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // A completed-campaign fixture only unlocks the existing level menu.
    await page.addInitScript(() => localStorage.setItem("bellota", JSON.stringify({unlock:110,completed:[]})));
    await page.goto(process.env.URL || "http://localhost:4173/");
    await page.getByText("Campaña", { exact: true }).click();
    await page.getByText("Paco Bellota", { exact: true }).click();
    await page.getByRole("button", { name: label }).click();
    await page.waitForSelector("canvas");
    assert.ok(await page.locator("canvas").isVisible());
    await page.keyboard.down("KeyD");
    await page.waitForTimeout(900);
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    await page.keyboard.up("KeyD");
    assert.deepEqual(errors, []);
    if (process.env.SCREENSHOTS)
      await page.screenshot({path: process.env.SCREENSHOTS + "/route-" + label.source.slice(1,5).trim() + ".png"});
    console.log("OK:", label, viewport);
    await page.close();
  }
} finally {
  await browser.close();
}
