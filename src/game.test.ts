import { it, expect } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
for (const hero of [0, 1])
  for (const [i, l] of levels.entries())
    it(l.name + " J" + hero, () => {
      const g = new Game(i, hero, false, false, 1);
      for (let t = 0; t < 6500 && !g.result; t++) {
        const p = g.players[0];
        const target = g.enemies.find(
          (e) => e.hp > 0 && e.x > p.x - 15 && e.x < p.x + 210 && e.air,
        );
        const jump = !!target && p.ride !== 3 && t % 2 === 0;
        g.step([
          [
            g.enemies.some((e) => e.boss && e.x < p.x && e.hp > 0),
            !g.enemies.some(
              (e) =>
                (e.boss || (e.elite && e.x > g.level.length - 155)) &&
                e.hp > 0 &&
                e.x - p.x < 190,
            ),
            p.ride === 3 && !!target && p.y > 146,
            p.ride === 3 && !target,
            jump,
            true,
            g.enemies.some((e) => e.boss && Math.abs(e.x - p.x) < 175) ||
              t % 320 === 0,
          ],
        ]);
      }
      expect([g.result, g.players[0].x]).toEqual([
        "Misión cumplida",
        expect.any(Number),
      ]);
    });
for (let id = 0; id < 2; id++)
  for (let gun = 0; gun < 6; gun++)
    it("disparo " + id + gun, () => {
      const g = new Game(0, id, false, true, 0);
      Object.assign(g.players[0], { gun, ammo: 2 });
      g.step([[false, false, false, false, false, true]]);
      expect(g.shots.filter((s) => s.life > 0)).toHaveLength(gun === 1 ? 5 : 1);
      expect(g.players[0].ammo).toBe(gun ? 1 : 2);
    });
it("controles independientes y cámara compartida", () => {
  const g = new Game(0, 1, true, false, 1);
  g.step([
    [false, true],
    [false, false, false, false, true],
  ]);
  expect(g.players[0].x).toBeGreaterThan(50);
  expect(g.players[1].y).toBeLessThan(212);
  expect(g.players[1].x).toBe(85);
});
it("suministros, quinta oleada y límites de entidades", () => {
  const g = new Game(0, 0, false, true, 2);
  g.wave = 4;
  g.pending = 0;
  g.step([]);
  expect(g.rest).toBeGreaterThan(0);
  expect(g.items.some((o) => o.k === 28)).toBe(true);
  for (let t = 0; t < 270; t++) g.step([]);
  expect(g.wave).toBe(5);
  expect(g.enemies.some((e) => e.boss)).toBe(true);
  for (let t = 0; t < 600; t++) g.shoot(1, 1, 1, 1, 1);
  expect(g.shots).toHaveLength(360);
});
it("pierde la partida al quedarse sin vidas", () => {
  const g = new Game(0, 0, false, true, 1);
  for (let i = 0; i < 18; i++) {
    g.players[0].shield = 0;
    g.hurt(g.players[0]);
  }
  g.step([]);
  expect(g.result).toBe("Fin de partida");
});
it("respeta la pausa de disparo y recupera la pistola", () => {
  const g = new Game(0, 0, false, false, 1);
  const p = g.players[0];
  p.gun = 5;
  p.ammo = 1;
  g.step([[false, false, true, false, false, true]]);
  expect(p.gun).toBe(0);
  expect(g.shots[0].vy).toBeLessThan(0);
  g.step([[false, false, false, false, false, true]]);
  expect(g.shots[1].life).toBe(0);
});
it("rendimiento de 3600 pasos en arena con proyectiles", () => {
  const g = new Game(0, 0, true, true, 2);
  const begin = performance.now();
  for (let n = 0; n < 3600; n++) {
    for (const p of g.players) p.shield = 40;
    g.step([
      [n % 300 > 150, n % 300 <= 150, false, false, n % 45 === 0, true],
      [false, false, false, false, false, true],
    ]);
  }
  console.info(
    "Simulación de 60 s sin GPU en ms",
    Math.round(performance.now() - begin),
  );
  expect(g.tick).toBe(3600);
  expect(g.enemies.length).toBeLessThanOrEqual(7);
});
