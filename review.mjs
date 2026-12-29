import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1020, height: 850 },
  });
  page.on("pageerror", console.error);
  await page.goto(process.env.DEV_URL || "http://localhost:5173/");
  await page.waitForSelector(".menu");
  await page.evaluate(async () => {
    const { Game } = await import("/src/game.ts");
    const { renderer } = await import("/src/render.ts");
    const { enemy } = await import("/src/ai.ts");
    const { player, integrate } = await import("/src/physics.ts");
    const g = new Game(0, 0, false, false, 1);
    const host = document.createElement("div");
    host.style.width = "1440px";
    document.body.append(host);
    const r = await renderer(host, g, false);
    const area = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-2000px";
    document.body.replaceChildren(area, host);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.canvas.width = 1020;
    ctx.canvas.height = 850;
    area.append(ctx.canvas);
    ctx.canvas.style = "width:1020px;height:850px;image-rendering:auto";
    g.players = [];
    g.enemies = [];
    g.items = [];
    g.platforms = [];
    g.tick = 150;
    const gForJump = (p, t) =>
      integrate(p, [false, false, false, false, t === 0], 0, []);
    window.sheet = async (start, count, heroes = false) => {
      g.players = [];
      g.enemies = [];
      ctx.fillStyle = "#242635";
      ctx.fillRect(0, 0, 1020, 850);
      for (let row = 0; row < count; row++) {
        const k = start + row;
        const size = heroes ? 85 : 170;
        const n = heroes ? 12 : 6;
        for (let f = 0; f < n; f++) {
          if (heroes) {
            const p = player(k % 2);
            Object.assign(p, {
              x: 240,
              y: 185,
              shield: 0,

              d: 1,
            });
            const poses = [
              [
                {},
                { moving: true, stride: 0 },
                { moving: true, stride: 10 },
                { moving: true, stride: 20 },
                { moving: true, stride: 30 },
                { dy: -6 },
                { dy: -1 },
                { dy: 3 },
                { dy: 6 },
                { land: 4 },
                { duck: true },
                { hurt: 3 },
              ],
              [
                { angle: -1.57 },
                { angle: -0.785 },
                { angle: 0.785, dy: 3 },
                { flash: 2 },
                { recharge: 150, flash: 3 },
                { lives: 0 },
                { ride: 0, mount: 16 },
                { ride: 1, mount: 9 },
                { ride: 2, mount: 2 },
                { ride: 3, mount: 0 },
                { mount: 14, previousRide: 0 },
                { mount: 3, previousRide: 0 },
              ],
              [
                {},
                { angle: -1.57, dy: -4 },
                { angle: -0.785, moving: true },
                { dy: 4 },
                { duck: true },
                { angle: 0.785, dy: 3 },
              ],
            ];
            Object.assign(
              p,
              poses[Math.min(2, Math.floor(k / 2))][k >= 4 ? f % 6 : f],
            );
            if (start === 4) {
              p.flash = 3;
              p.recharge = k >= 6 ? 150 : 0;
            }
            if (k >= 4 && f >= 6) p.d = -1;
            if (start === 16)
              Object.assign(p, {
                duck: false,
                land: 0,
                d: 1,
                stride: (f % 4) * 10,
                moving: true,
                dy: f < 4 ? 0 : [-5, 0.2, 3, 6][f % 4],
                angle: f < 4 ? -0.785 : f < 8 ? -1.57 : 0.785,
              });
            if (start === 18) {
              const runner = player(k % 2);
              runner.shield = 0;
              const steps = [0, 1, 7, 14, 20, 24, 29, 34, 41, 44, 47, 51];
              for (let j = 0; j < steps[f]; j++) gForJump(runner, j);
              runner.x = 240;
              runner.y = 185;
              g.players = [runner];
            } else g.players = [p];
          } else {
            const e = enemy(k >= 14 ? k + 2 : k, 240, false, k >= 14);
            Object.assign(e, {
              time: f === 1 ? 77 : 48,
              dir: 1,
              y: 185,
              state: ["idle", "walk", "warn", "attack", "idle", "idle"][f],
              hit: f === 4 ? 3 : 0,
              dead: f === 5 ? 22 : 0,
            });
            g.enemies = [e];
          }
          r.paint(0, true);
          const width = start >= 16 ? 60 : heroes ? 96 : k >= 14 ? 222 : 96;
          const height = start >= 16 ? 78 : heroes ? 116 : k >= 14 ? 138 : 62;
          const scale = size / width;
          const x = f * size,
            y = (count === 8 ? 106 : 120) * row;
          const ratio = host.firstChild.width / 480;
          ctx.drawImage(
            host.firstChild,
            (240 - width / 2) * ratio,
            (189 - height) * ratio,
            width * ratio,
            height * ratio,
            x,
            y,
            size,
            height * scale,
          );
          ctx.fillStyle = "#6bf4fb";
          ctx.fillRect(x + size / 2, y + (height - 4) * scale, 1, 6);
        }
      }
    };
  });
  for (const [name, args] of [
    ["one", [0, 7]],
    ["two", [7, 7]],
    ["boss", [14, 8]],
    ["heroes", [0, 4, true]],
    ["fire", [4, 4, true]],
    ["stride", [16, 2, true]],
    ["jump", [18, 2, true]],
  ]) {
    await page.evaluate((a) => window.sheet(...a), args);
    await page.screenshot({
      clip: {
        x: 0,
        y: 0,
        width: 1020,
        height: args[1] * (args[1] === 8 ? 106 : 120),
      },
      path: "/tmp/review-" + name + ".png",
    });
  }
} finally {
  await browser.close();
}
