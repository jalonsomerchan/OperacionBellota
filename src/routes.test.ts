import { expect, it } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
import { course, type Ledge, type RoutePoint } from "./routes";
import type { Player } from "./physics";

// A control-only test navigator. Descend to the ground, choose ledges
// that actually overlap, jump up them, then walk to the beacon.
function itinerary(ledges: Ledge[], target: RoutePoint): RoutePoint[] {
  if (target.y === 212) return [target];
  const end = ledges.find(
    (b) => b.y === target.y && target.x > b.x + 5 && target.x < b.x + b.w - 5,
  );
  if (!end) throw Error("Objetivo sin plataforma: " + JSON.stringify(target));
  const parents = (next: Ledge): Ledge[] | null => {
    if (212 - next.y <= 73) return [next];
    for (const lower of ledges
      .filter(
        (b) =>
          b.y > next.y &&
          b.y - next.y <= 73 &&
          Math.min(b.x + b.w, next.x + next.w) - Math.max(b.x, next.x) >= 10,
      )
      .sort((a, b) => a.y - b.y)) {
      const path = parents(lower);
      if (path) return [...path, next];
    }
    return null;
  };
  const chain = parents(end);
  if (!chain) throw Error("Sin escalera física " + JSON.stringify(target));
  const points: RoutePoint[] = [];
  let previous: Ledge | undefined;
  for (const step of chain) {
    const x = previous
      ? (Math.min(previous.x + previous.w, step.x + step.w) +
          Math.max(previous.x, step.x)) /
        2
      : step.x + step.w / 2;
    points.push({ x, y: previous?.y ?? 212 }, { x, y: step.y });
    previous = step;
  }
  points.push(target);
  return points;
}
class Navigator {
  waypoint: RoutePoint[] = [];
  destination = -1;
  mode = "descend";
  input(g: Game, p: Player) {
    const target = g.target;
    if (!target) return [false, true, false, false, false, false, false];
    if (this.destination !== g.routeIndex) {
      this.destination = g.routeIndex;
      this.mode = "descend";
      this.waypoint = [];
    }
    if (this.mode === "descend") {
      if (p.y < 212 || p.dy)
        return [false, false, false, true, false, false, false];
      // The room is isolated: never use coincident scenery outside it.
      const room = g.routeRooms[target.section];
      this.waypoint = itinerary(
        g.platforms.filter((b) => b.x >= room.x && b.x < room.end),
        target,
      );
      this.mode = "walk";
    }
    let w = this.waypoint[0];
    if (!w) return [false, false, false, false, false, false, false];
    if (Math.abs(w.x - p.x) < 3 && Math.abs(w.y - p.y) < 2 && !p.dy) {
      this.waypoint.shift();
      w = this.waypoint[0];
      if (!w) return [false, false, false, false, false, false, false];
    }
    const dx = w.x - p.x;
    const jump = !p.dy && !p.jumping && Math.abs(dx) < 4 && w.y < p.y - 2;
    const down = w.y > p.y + 10 && !p.dy;
    // If a jump intersects a taller ledge, first descend through it.
    return [dx < -2, dx > 2, false, down, jump, false, false];
  }
}

it("110 recorridos diferentes, con tres habitaciones, objetivos reales y tramos de retorno", () => {
  const keys = new Set<string>();
  let withReturn = 0;
  for (const [i, l] of levels.entries()) {
    const g = new Game(i, 0, false, false, 1);
    expect(g.routeRooms.length).toBe(3);
    expect(g.route.length).toBeGreaterThanOrEqual(9);
    expect(g.route.every((s) => s.x > 300 && s.gate < l.length - 600)).toBe(
      true,
    );
    expect(g.route.some((s) => s.y <= 120)).toBe(true);
    const signatures = g.route.map((s) => [s.x, s.y, s.gate]);
    keys.add(JSON.stringify(signatures));
    if (g.route.some((s, j) => j > 0 && s.x < g.route[j - 1].x)) withReturn++;
    for (const s of g.route)
      expect(
        itinerary(
          g.platforms.filter(
            (b) =>
              b.x >= g.routeRooms[s.section].x &&
              b.x < g.routeRooms[s.section].end,
          ),
          s,
        ).length,
      ).toBeGreaterThan(0);
  }
  expect(keys.size).toBe(110);
  expect(withReturn).toBeGreaterThan(65);
});
for (const [i, l] of levels.entries())
  it("Recorrido físico · " + l.name, () => {
    const g = new Game(i, 0, false, false, 0);
    // Geometry test isolates the controller, collisions, camera and gates;
    // boss and combat coverage remain in game.test.ts.
    g.enemies = [];
    g.flank = Infinity;
    g.ambush = 0;
    g.items = [];
    const p = g.players[0];
    const nav = new Navigator();
    for (let t = 0; t < 14000 && !g.result; t++) g.step([nav.input(g, p)]);
    expect(
      g.routeIndex,
      JSON.stringify({
        p: [p.x, p.y, p.dy],
        target: g.target,
        way: nav.waypoint,
      }),
    ).toBe(g.route.length);
    expect(g.result).toBe("Misión cumplida");
  });
it("Reaparecer conserva objetivos y no salta la puerta", () => {
  const g = new Game(0, 0, false, false, 1),
    p = g.players[0];
  p.x = g.target!.gate + 30;
  g.move(p, []);
  expect(p.x).toBeLessThan(g.target!.gate);
  p.hp = 1;
  p.shield = 0;
  g.hurt(p);
  expect(g.routeIndex).toBe(0);
  expect(p.x).toBeLessThan(g.target!.gate);
  expect(course(0, g.level.length, g.rideEnd).stops).toEqual(g.route);
});

it("la cámara cooperativa deja volver atrás al compañero aunque el otro espere en la puerta", () => {
  const g = new Game(0, 0, true, false, 0);
  g.enemies = [];
  g.flank = Infinity;
  g.ambush = 0;
  g.items = [];
  const j = g.route.findIndex((s, i) => i > 0 && s.x < g.route[i - 1].x - 70);
  expect(j).toBeGreaterThan(0);
  g.routeIndex = j;
  const [p, q] = g.players;
  p.x = q.x = g.target!.gate - 18;
  g.cam = p.x - 180;
  const nav = new Navigator();
  for (let t = 0; t < 1400 && g.routeIndex === j; t++)
    g.step([nav.input(g, p), []]);
  expect(g.routeIndex).toBeGreaterThan(j);
});
it("los objetivos se pueden alcanzar también con el helicóptero", () => {
  const g = new Game(50, 0, false, false, 0);
  g.enemies = [];
  g.flank = Infinity;
  g.ambush = 0;
  g.items = [];
  const p = g.players[0];
  p.ride = 3;
  g.rideEnd = Infinity;
  for (let t = 0; t < 10000 && g.target; t++) {
    const s = g.target;
    g.step([
      [s.x < p.x - 3, s.x > p.x + 3, s.y < p.y - 3, s.y > p.y + 3, false],
    ]);
  }
  expect(g.routeIndex).toBe(g.route.length);
});
