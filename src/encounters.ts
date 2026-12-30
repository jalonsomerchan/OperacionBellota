import { drop } from "./boosts";
import { firstGunner } from "./barrage";
import { enemyId, kinds, levels } from "./catalog";
import type { Enemy } from "./ai";
import type { Player } from "./physics";

export interface Encounter {
  x: number;
  end: number;
  floor: number;
  waves: number[][];
  next: number;
  delay: number;
  active: boolean;
  complete: boolean;
}

type Arena = { x: number; end: number; y: number };
type EncounterGame = {
  encounters: Encounter[];
  enemies: Enemy[];
  items: { x: number; y: number; k: number }[];
  makeEnemy: (k: number, x: number, elite?: boolean) => Enemy;
  say: (message: string) => void;
  save: number;
};

// Deterministic combinations drawn from the mission's own regional roster.
// Difficulty grows through combinations of enemies, not arbitrary health multipliers.
export function createEncounters(index: number, zones: Arena[]): Encounter[] {
  const level = levels[index];
  const roster = [
    ...new Set(Array.from(level.army, (c) => kinds.indexOf(c.toLowerCase()))),
  ]
    .filter((k) => k >= 0)
    .map(enemyId);
  return zones.map((zone, arena) => {
    const count = index > 2 && (level.seed + arena) % 3 !== 0 ? 3 : 2;
    const waves = Array.from({ length: count }, (_, wave) => {
      const size = 3 + Number(wave > 0 && (index + arena) % 3 !== 0);
      return Array.from({ length: size }, (_, i) =>
        i === 1 || (wave === 2 && i === 3)
          ? firstGunner + level.zone
          : (roster[
              (level.seed + arena * 3 + wave * 2 + i * 5) % roster.length
            ] ?? firstGunner + level.zone),
      );
    });
    return {
      x: zone.x,
      end: zone.end,
      floor: zone.y,
      waves,
      next: 0,
      delay: 0,
      active: false,
      complete: false,
    };
  });
}

export function activeEncounter(encounters: readonly Encounter[]) {
  return encounters.find((e) => e.active && !e.complete);
}

// Call after movement and before enemy simulation. The caller locks the camera
// to the arena and applies the same bounds to encounter enemies after their AI.
export function tickEncounter(g: EncounterGame, live: Player[]) {
  if (!live.length) return;
  let arena = activeEncounter(g.encounters);
  if (!arena) {
    const next = g.encounters.find((e) => !e.complete);
    if (!next || !live.some((p) => p.x >= next.x + 15)) return;
    arena = next;
    arena.active = true;
    arena.delay = 30;
    if (!g.items.some((o) => o.k === 28 && Math.abs(o.x - next.x - 56) <= 24))
      g.items.push({ x: arena.x + 56, y: arena.floor, k: 28 });
    g.say("¡EMBOSCADA! ELIMINA A LOS ENEMIGOS");
  }
  const id = g.encounters.indexOf(arena);
  for (const p of live) {
    // Co-op: both living players remain inside once the combat starts.
    const x = Math.min(arena.end - 15, Math.max(arena.x + 15, p.x));
    if (p.x !== x) {
      p.x = x;
      if (p.y > arena.floor || p.y < arena.floor - 120) {
        p.y = arena.floor;
        p.dy = 0;
      }
    }
  }
  for (const e of g.enemies)
    if (
      e.encounterId < 0 &&
      e.hp > 0 &&
      !e.boss &&
      !e.mini &&
      e.x >= arena.x &&
      e.x <= arena.end
    )
      e.encounterId = id;
  if (g.enemies.some((e) => e.encounterId === id && e.hp > 0)) return;
  if (arena.next === arena.waves.length) {
    arena.complete = true;
    arena.active = false;
    g.save = Math.max(g.save, arena.end - 24);
    g.say("¡PASO ABIERTO!");
    return;
  }
  if (arena.delay > 0) {
    arena.delay--;
    return;
  }
  if (arena.next === 1)
    g.items.push({ x: (arena.x + arena.end) / 2, y: arena.floor, k: drop(2) });
  const wave = arena.waves[arena.next++];
  // Place reinforcements at spread-out locations, preferring the side away
  // from players. They fall into the arena rather than teleporting onto heroes.
  const midpoint = (arena.x + arena.end) / 2;
  const leftOccupied =
    live.filter((p) => p.x < midpoint).length >= live.length / 2;
  for (let i = 0; i < wave.length; i++) {
    const fraction = (i + 1) / (wave.length + 1);
    const x =
      arena.x +
      30 +
      (arena.end - arena.x - 60) * (leftOccupied ? 1 - fraction : fraction);
    const e = g.makeEnemy(wave[i], x);
    e.encounterId = id;
    e.y = arena.floor - 140 - 24 * i;
    e.dropping = true;
    g.enemies.push(e);
  }
  arena.delay = 45;
  g.say(`OLEADA ${arena.next}/${arena.waves.length}`);
}
