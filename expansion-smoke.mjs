import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() =>
    localStorage.setItem(
      "bellota",
      JSON.stringify({
        unlock: Number(location.hash.slice(1)),
        completed: Array.from(
          { length: Number(location.hash.slice(1)) },
          (_, j) => j,
        ),
      }),
    ),
  );
  for (const i of [1, 13, 22, 35, 46, 57, 68, 71, 82, 96, 108, 109]) {
    await p.goto(
      (process.env.URL || "http://localhost:4173/") + "?mission=" + i + "#" + i,
    );
    await p.locator(".menu button").first().click();
    await p
      .locator(".portrait")
      .nth(i % 2)
      .click();
    await p.waitForSelector(".line button");
    assert.equal(await p.locator(".line button").count(), 110);
    assert.equal(await p.locator(".line button:enabled").count(), i + 1);
    if (i === 96) await p.screenshot({ path: "/tmp/ob-map.png" });
    await p.locator(".line button").nth(i).click();
    await p.waitForSelector("canvas");
    await p.waitForTimeout(500);
    await p.screenshot({ path: "/tmp/ob-level" + i + ".png" });
    assert.deepEqual(errors, []);
    console.log(i + 1, "OK");
  }
} finally {
  await b.close();
}
