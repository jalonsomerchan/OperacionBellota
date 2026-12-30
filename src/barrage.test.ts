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
    const arena=g.encounters[0];
    const p=g.players[0];p.x=arena.x+30;p.y=arena.floor;g.cam=arena.x-20;g.camY=arena.floor-195;
    const count = g.enemies.filter((e) => e.k === firstGunner + l.zone).length;
    expect(count).toBeGreaterThanOrEqual(l.army.length * 0.45);
    let fired = 0,
      peak = 0;
    for (let t = 0; t < 3200 && !g.result; t++) {
      g.step([[false, false, false, false, false, t % 2 === 0, t % 320 === 0]]);
      fired += g.shots.filter(
        (s) => s.life === 219 && s.ammo === l.zone,
      ).length;
      peak = Math.max(
        peak,
        g.enemies.filter((e) => e.hp > 0 && e.x >= g.cam && e.x <= g.cam + 480)
          .length,
      );
    }
    expect(fired, l.name).toBeGreaterThan(0);
    expect(peak, l.name).toBeGreaterThanOrEqual(3);
  });
