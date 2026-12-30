import { expect, it } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
import { firstGunner, gunners } from "./barrage";
import { enemy, think } from "./ai";
for (const [zone, [name]] of gunners.entries())
  it(name + " avisa y dispara", () => {
    const e = enemy(firstGunner + zone, 320);
    let warning = 0,
      shots = 0;
    for (let t = 0; t < 170; t++) {
      const state = think(e, 110, 192, 1, () => {
        expect(warning).toBeGreaterThanOrEqual(23);
        shots++;
      });
      if (state === "warn") warning++;
    }
    expect(shots).toBeGreaterThan(0);
  });
for (const [i, l] of levels.entries())
  it("Refuerzos · " + l.name, () => {
    const g = new Game(i, 0, false, false, 1);
    const arena = g.encounters[0];
    const p = g.players[0];
    p.x = arena.x + 30;
    p.y = arena.floor;
    g.cam = arena.x - 20;
    g.camY = arena.floor - 195;
    const count = g.enemies.filter((e) => e.k === firstGunner + l.zone).length;
    expect(
      count +
        g.encounters
          .flatMap((a) => a.waves.flat())
          .filter((k) => k === firstGunner + l.zone).length,
    ).toBeGreaterThanOrEqual(6);
    let fired = 0,
      peak = 0;
    const shoot = g.shoot.bind(g);
    g.shoot = (...args: Parameters<Game["shoot"]>) => {
      if (args[5] && args[9] === l.zone) fired++;
      shoot(...args);
    };
    for (let t = 0; t < 400 && !g.result; t++) {
      g.step([[false, false, false, false, t % 55 === 0, false, false]]);
      peak = Math.max(
        peak,
        g.enemies.filter((e) => e.hp > 0 && e.x >= g.cam && e.x <= g.cam + 480)
          .length,
      );
    }
    expect(fired, l.name).toBeGreaterThan(0);
    expect(peak, l.name).toBeGreaterThanOrEqual(3);
  });
