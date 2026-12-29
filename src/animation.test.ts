import { expect, it } from "vitest";
import { enemy, think } from "./ai";
import { heroPose, enemyPose, vehiclePose } from "./animation";
import { integrate, player } from "./physics";
import { Game } from "./game";

for (const id of [0, 1]) {
  it("salto, ápice, descenso y aterrizaje del protagonista " + id, () => {
    const p = player(id);
    const poses = new Set<number>();
    for (let t = 0; t < 45; t++) {
      integrate(p, [false, true, false, false, t === 0], 0, []);
      const a = heroPose(p, t);
      if (!p.dy) continue;
      poses.add(a.frame);
      expect(a.weapon).toBe(true);
      expect(a.y - a.size - p.y).toBeCloseTo(-46);
    }
    expect([...poses]).toEqual([0, 1, 2, 3].map((i) => 240 + id * 16 + i));
    expect(p.land).toBeGreaterThan(0);
    expect(heroPose(p, 45).size).toBeLessThan(46);
    integrate(p, [], 0, []);
    integrate(p, [false, false, false, false, true], 0, []);
    expect(p.land).toBe(0);
    expect(p.dy).toBeLessThan(0);
  });
  it("entrada y salida de los cuatro vehículos " + id, () => {
    for (let ride = 0; ride < 4; ride++) {
      const p = player(id);
      p.previousRide = ride;
      for (const boarding of [true, false]) {
        p.ride = boarding ? ride : -1;
        for (p.mount = 18; p.mount > 0; p.mount--) {
          expect(vehiclePose(p).frame).toBe(40 + ride);
          expect(vehiclePose(p).visible).toBe(true);
          expect(heroPose(p, 0).weapon).toBe(false);
        }
        expect(vehiclePose(p).visible).toBe(boarding);
      }
    }
  });
}
for (let row = 0; row < 22; row++) {
  it("animación del enemigo " + row, () => {
    const e = enemy(row < 14 ? row : row + 2, 300, false, row >= 14);
    let maxJump = 0;
    const frames = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const y = e.y;
      if (i === 206) e.hp = e.max * 0.4;
      e.state = think(e, 0, 180, 2, () => {});
      const a = enemyPose(e);
      frames.add(a.frame - 56 - row * 6);
      maxJump = Math.max(maxJump, Math.abs(y - e.y));
    }
    expect(maxJump).toBeLessThanOrEqual(10);
    expect(frames).toContain(2);
    expect(frames).toContain(3);
    e.hit = 4;
    expect(enemyPose(e).frame).toBe(56 + row * 6 + 4);
    e.time = -1;
    for (e.dead = 22; e.dead > 0; e.dead--) {
      const a = enemyPose(e);
      expect(a.frame).toBe(56 + row * 6 + 5);
      expect(a.size).toBeGreaterThan(20);
      expect(a.alpha).toBeGreaterThan(0);
      expect(a.warning).toBe(false);
    }
  });
}
it("los veteranos en supervivencia no saltan a la posición del minijefe", () => {
  const g = new Game(0, 0, false, true, 1);
  const e = enemy(1, 180, true);
  g.enemies = [e];
  g.step([]);
  expect(Math.abs(e.x - 180)).toBeLessThan(3);
});
