import { it, expect } from "vitest";
import { Game } from "./game";
import { levels } from "./catalog";
import { combatInput } from "./testNavigator";

// Exercise each arena in isolation: ordinary campaign enemies elsewhere and
// unrelated ambush triggers are omitted. Only the player's initial location is
// supplied; all subsequent movement, firing, damage, pickups and lives use Game.step.
export function playArena(index: number, arenaIndex: number) {
  const g = new Game(index, 0, false, false, 1);
  const arena = g.encounters[arenaIndex];
  const p = g.players[0];
  g.encounters.slice(0, arenaIndex).forEach((e) => (e.complete = true));
  g.enemies = [];
  g.flank = Infinity;
  g.ambush = 0;
  p.x = arena.x + 16;
  p.y = g.floor(p.x);
  g.save = p.x;
  g.cam = arena.x - 30;
  g.step([[]]);
  let t = 0;
  for (; t < 4800 && !g.result && !arena.complete; t++) {
    g.step([combatInput(g, p, t)]);
  }
  return {
    complete: arena.complete,
    tick: t,
    max: arena.waves.length,
    next: arena.next,
    hp: p.hp,
    lives: p.lives,
    result: g.result,
    x: p.x,
    y: p.y,
    remaining: g.enemies
      .filter((e) => e.hp > 0)
      .map((e) => ({ k: e.k, hp: e.hp, x: e.x, y: e.y })),
  };
}
for (const [index, l] of levels.entries())
  for (const arena of new Game(index, 0, false, false, 1).encounters.keys()) {
    it(`arena ${index}/${arena}: ${l.name}`, () => {
      const result = playArena(index, arena);
      expect(result.complete, JSON.stringify(result)).toBe(true);
      expect(result.lives).toBeGreaterThan(0);
    });
  }
