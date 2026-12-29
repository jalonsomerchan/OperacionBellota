import { boosts, drop, duration } from "./boosts";
import { carbine } from "./catalog";
import { it, expect } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
for (const hero of [0, 1])
  for (const [i, l] of levels.entries())
    it(l.name + " J" + hero, () => {
      const g = new Game(i, hero, false, false, 1);
      const guard = g.enemies.find((e) => e.boss || e.mini)!;
      let combatTicks = 0;
      for (let t = 0; t < 6500 && !g.result; t++) {
        if (guard.time === 0 && guard.hp !== guard.max)
          throw new Error("Daño antes de la entrada");
        if (guard.time > 0) combatTicks++;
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
      expect(guard.hp).toBeLessThanOrEqual(0);
      expect(combatTicks).toBeGreaterThanOrEqual(guard.boss ? 8 * 60 : 60);
      expect([g.result, g.players[0].x]).toEqual([
        "Misión cumplida",
        expect.any(Number),
      ]);
    });
for (const id of [0, 1]) {
  for (const [i, { id: key }] of boosts.entries()) {
    it("potenciador " + key + " J" + id, () => {
      const g = new Game(0, id, true, false, 1);
      const [p, q] = g.players;
      g.items = [{ x: p.x, y: p.y, k: drop(i) }];
      g.step([]);
      expect(p.boost[key]).toBe(duration);
      expect(q.boost[key]).toBe(0);
      const input = [false, true, false, false, true, true];
      const ox = p.x;
      g.step([input]);
      expect(p.x - ox).toBeCloseTo(key === "speed" ? 2.835 : 2.1);
      expect(p.dy).toBeCloseTo(key === "jump" ? -8.91 : -7.31);
      expect(p.cd).toBe(key === "rapid" ? 4 : 8);
      expect(g.shots[0].damage).toBe(key === "power" ? 6 : 3);
      p.boost[key] = 1;
      g.step([]);
      expect(p.boost[key]).toBe(0);
    });
  }
  for (const ride of [-1, 0, 1, 2, 3])
    it("misma carabina J" + id + " vehículo " + ride, () => {
      const g = new Game(0, id, false, true, 0);
      const p = g.players[0];
      p.ride = ride;
      g.rideEnd = 500;
      g.step([[false, false, false, false, false, true]]);
      const shots = g.shots.filter((s) => s.life > 0);
      expect(shots).toHaveLength(1);
      expect(shots[0].damage).toBe(carbine.damage);
      expect(shots[0].vx).toBe(carbine.speed);
    });
}
it("los cuatro efectos se combinan y repetir uno renueva solo el suyo", () => {
  const g = new Game(0, 0, false, false, 1);
  const p = g.players[0];
  g.items = boosts.map((_, i) => ({ x: p.x, y: p.y, k: drop(i) }));
  g.step([]);
  g.items = [{ x: p.x, y: p.y, k: drop(0) }];
  g.step([]);
  expect(Object.values(p.boost)).toEqual([
    duration,
    duration - 1,
    duration - 1,
    duration - 1,
  ]);
});
it("el pulso abre secretos y necesita recargarse", () => {
  const g = new Game(0, 0, false, false, 1);
  g.items = [{ x: 140, y: 212, k: 60 }];
  for (let i = 0; i < 20; i++)
    g.step([[false, false, false, false, false, false, true]]);
  expect(g.items[0].k).toBe(61);
  expect(g.players[0].recharge).toBe(carbine.pulseDelay - 19);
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
it("respeta la pausa de disparo con munición ilimitada", () => {
  const g = new Game(0, 0, false, false, 1);

  g.step([[false, false, true, false, false, true]]);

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
