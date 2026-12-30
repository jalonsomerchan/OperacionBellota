import { expect, it } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
import { course, type RoutePoint } from "./routes";
import type { Player } from "./physics";
import { activeEncounter } from "./encounters";
import { combatInput } from "./testNavigator";

// The navigator uses only the same walking, jumping and drop-through inputs
// as the player. Waypoints are test fixtures, never visible objectives.
export class Navigator {
  points: RoutePoint[];
  at = 0;
  constructor(g: Game) {
    this.points = [
      ...course(g.index, g.level.length, g.rideEnd).path,
      { x: g.level.length - 20, y: 212 },
    ];
  }
  input(p: Player) {
    while (this.at < this.points.length) {
      const w = this.points[this.at];
      if (
        Math.abs(w.x - p.x) < 3 &&
        Math.abs(w.y - p.y) < (p.ride === 3 ? 4 : 2) &&
        !p.dy
      )
        this.at++;
      else break;
    }
    const w = this.points[this.at];
    if (!w) return [];
    const dx = w.x - p.x;
    const jump = w.y < p.y - 2 && !p.dy && !p.jumping;
    const down = w.y > p.y + 5 && !p.dy;
    return [
      dx < -2,
      dx > 2,
      p.ride === 3 && w.y < p.y - 0.8,
      p.ride === 3 ? w.y > p.y + 3 : down,
      jump,
      false,
      false,
    ];
  }
}
for (const [i, l] of levels.entries()) {
  it("Terreno real · " + l.name, () => {
    const g = new Game(i, 0, false, false, 1);
    // Geometry independent of combat: traverse the actual stage, physics
    // and both camera axes without damage or blocking enemy arenas.
    g.encounters.forEach((a) => (a.complete = true));
    g.enemies = [];
    g.items = [];
    g.flank = Infinity;
    g.ambush = 0;
    const p = g.players[0],
      nav = new Navigator(g);
    let ymin = Infinity,
      ymax = -Infinity,
      xBack = 0;
    for (let t = 0; t < 26000 && !g.result; t++) {
      const input = nav.input(p);
      if (input[0]) xBack++;
      g.step([input]);
      ymin = Math.min(ymin, g.camY);
      ymax = Math.max(ymax, g.camY);
    }
    expect(
      g.result,
      JSON.stringify({
        p: [p.x, p.y, p.dy],
        at: nav.at,
        w: nav.points[nav.at],
        cam: g.cam,
        result: g.result,
      }),
    ).toBe("Misión cumplida");
    expect(ymax - ymin).toBeGreaterThan(550);
    expect(xBack).toBeGreaterThan(10);
  });
}
it("una pared sólida no se atraviesa desde abajo", () => {
  const g = new Game(0, 0, false, false, 1);
  const i = g.ground.findIndex(
    (b, i) => i > 0 && g.ground[i - 1].y - b.y > 100,
  );
  const wall = g.ground[i],
    p = g.players[0];
  g.enemies = [];
  g.items = [];
  g.flank = Infinity;
  g.ambush = 0;
  g.encounters = [];
  p.x = wall.x - 1;
  p.y = g.floor(p.x);
  g.cam = p.x - 180;
  for (let t = 0; t < 90; t++) g.step([[false, true]]);
  expect(p.x).toBeLessThan(wall.x);
});

// Complete real missions without bypassing waves or changing health. A bot can
// choose the terrain path and fight in each enclosed encounter.
for (const [i, l] of levels.entries()) {
  it(
    "Campaña completa · " + l.name,
    () => {
      const g = new Game(i, 0, false, false, 1);
      const p = g.players[0],
        nav = new Navigator(g);
      let lives = p.lives;
      for (let t = 0; t < 40000 && !g.result; t++) {
        if (p.lives < lives) {
          lives = p.lives;
          // Re-establish the local route after a normal checkpoint respawn.
          const completed = g.encounters.filter((a) => a.complete).at(-1);
          if (completed && p.x >= completed.x) {
            const j = nav.points.findIndex((w) => w.x >= completed.x + 15);
            if (j >= 0) nav.at = j;
          } else nav.at = 0;
          if (p.x >= g.level.length - 610) nav.at = nav.points.length - 2;
        }
        const arena = activeEncounter(g.encounters);
        const guard = g.enemies.find((e) => (e.boss || e.mini) && e.hp > 0);
        if (arena) {
          g.step([combatInput(g, p, t)]);
        } else if (!guard && p.x > g.level.length - 470) {
          g.step([
            [false, true, false, p.y < 212 && !p.dy, false, t % 2 === 0, false],
          ]);
        } else if (guard && p.x > g.level.length - 600) {
          // Fight from a distance, jumping for airborne guards and aiming forward.
          const dx = guard.x - p.x;
          const heal =
            p.hp <= 2
              ? g.items.find(
                  (o) =>
                    o.k === 28 &&
                    Math.abs(o.x - p.x) < 175 &&
                    o.x < guard.x - 50,
                )
              : undefined;
          const move = heal
            ? Math.sign(heal.x - p.x)
            : dx < 0
              ? -1
              : dx > (guard.air ? 95 : 130)
                ? 1
                : 0;
          const danger = g.shots.some((s) => {
            if (!s.hostile || s.life <= 0 || Math.abs(s.vx) < 0.1) return false;
            const dt = (p.x - s.x) / s.vx,
              y = s.y + s.vy * dt + (s.g * dt * dt) / 2;
            return dt >= 0 && dt < 18 && y > p.y - 29 && y < p.y + 4;
          });
          const highShot = g.shots.some((s) => {
            if (!s.hostile || s.life <= 0 || Math.abs(s.vx) < 0.1) return false;
            const dt = (p.x - s.x) / s.vx,
              y = s.y + s.vy * dt + (s.g * dt * dt) / 2;
            return dt >= 0 && dt < 14 && y > p.y - 40 && y < p.y - 20;
          });
          g.step([
            [
              move < 0,
              move > 0,
              false,
              (!p.dy && highShot && !danger) ||
                (!guard.air && p.y < guard.y - 36 && !danger),
              (danger || (guard.air && p.y > guard.y + 16)) && t % 2 === 0,
              t % 2 === 0,
              true,
            ],
          ]);
        } else {
          // Once the arena has been cleared, a combat manoeuvre may leave us
          // past its centre; the terrain path resumes from the exit side.
          const completed = g.encounters.filter((a) => a.complete).at(-1);
          if (completed && nav.points[nav.at]?.x < completed.x + 15) {
            const j = nav.points.findIndex((w) => w.x >= completed.x + 15);
            if (j >= 0) nav.at = j;
          }
          const input = nav.input(p);
          input[5] = t % 2 === 0;
          input[6] = t % 150 === 0;
          g.step([input]);
        }
      }
      expect(
        g.result,
        JSON.stringify({
          p: [p.x, p.y, p.hp, p.lives, p.ride],
          at: nav.at,
          w: nav.points[nav.at],
          enc: g.encounters.map((a) => [a.complete, a.next]),
          tick: g.tick,
          end: g.level.length,
          guard: g.enemies
            .filter((e) => e.boss || e.mini)
            .map((e) => [e.hp, e.x, e.y]),
        }),
      ).toBe("Misión cumplida");
    },
    10000,
  );
}
