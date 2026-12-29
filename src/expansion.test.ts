import { expect, it } from "vitest";
import { enemy, think } from "./ai";
import { enemyPose } from "./animation";
import { Game } from "./game";
import { routes, regionalRow } from "./expansion";
import { kinds } from "./catalog";
it("las rutas y los encuentros cubren la misma distancia", () => {
  for (const r of routes) {
    const army = r.army.replaceAll(" ", "").toLowerCase();
    expect(army.length).toBe(r.path.replaceAll(" ", "").length);
    for (const k of army) expect(k === "." || kinds.includes(k)).toBe(true);
  }
});
for (let k = 24; k <= 32; k++)
  it("señal, ataque y poses regionales " + k, () => {
    const e = enemy(k, 320, false, k < 27);
    const seen = new Set<number>();
    for (let i = 0; i < 240; i++) {
      e.state = think(e, 50, 212, 1, () => {});
      if (e.state === "attack") expect(seen.has(2)).toBe(true);
      seen.add(enemyPose(e).frame - 264 - regionalRow(k) * 6);
    }
    e.hit = 3;
    expect(enemyPose(e).frame).toBe(268 + regionalRow(k) * 6);
    e.dead = 22;
    expect(enemyPose(e).frame).toBe(269 + regionalRow(k) * 6);
    expect(seen).toEqual(new Set([0, 1, 2, 3]));
  });
for (let zone = 8; zone < 11; zone++)
  it("jefe regional de supervivencia " + zone, () => {
    const g = new Game(zone * 10, 0, false, true, 1);
    g.wave = 4;
    g.next();
    expect(g.enemies.some((e) => e.boss && e.k === 16 + zone)).toBe(true);
  });
