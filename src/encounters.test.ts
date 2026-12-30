import { describe, it, expect } from "vitest";
import { activeEncounter, createEncounters, tickEncounter } from "./encounters";
import { enemy, type Enemy } from "./ai";
import { player } from "./physics";
import { levels } from "./catalog";
import { firstGunner } from "./barrage";

const zones = [
  { x: 200, end: 600, y: 189 },
  { x: 950, end: 1350, y: 135 },
];
function fixture(index = 2) {
  const g = {
    encounters: createEncounters(index, zones),
    enemies: [] as Enemy[],
    items: [] as { x: number; y: number; k: number }[],
    makeEnemy: enemy,
    save: 0,
    say: () => undefined,
  };
  const p = player(0);
  return { g, p };
}
describe("arena encounters", () => {
  it("generates deterministic regional waves for every mission", () => {
    for (let i = 0; i < levels.length; i++) {
      const a = createEncounters(i, zones);
      expect(a).toEqual(createEncounters(i, zones));
      for (const e of a) {
        expect(e.waves.length).toBeGreaterThanOrEqual(2);
        expect(e.waves.length).toBeLessThanOrEqual(3);
        for (const w of e.waves) {
          expect(w.length).toBeGreaterThanOrEqual(2);
          expect(w.length).toBeLessThanOrEqual(4);
          expect(w).toContain(firstGunner + levels[i].zone);
          expect(w.every((k) => Number.isInteger(k) && k >= 0)).toBe(true);
        }
      }
    }
  });
  it("triggers on entering and traps both players without skipping ahead", () => {
    const { g, p } = fixture();
    p.x = 214;
    tickEncounter(g, [p]);
    expect(activeEncounter(g.encounters)).toBeUndefined();
    const ally = player(1);
    p.x = 215;
    tickEncounter(g, [p, ally]);
    expect(activeEncounter(g.encounters)).toBe(g.encounters[0]);
    expect(ally.x).toBe(215);
    p.x = 1400;
    tickEncounter(g, [p, ally]);
    expect(p.x).toBe(585);
    expect(g.encounters[1].active).toBe(false);
  });
  it("spawns falling enemies, waits until all are dead, opens immediately after final wave and never restarts", () => {
    const { g, p } = fixture();
    p.x = 250;
    const first = g.encounters[0];
    const unrelated = enemy(0, 100);
    g.enemies.push(unrelated);
    const tick = (n: number) => {
      for (let i = 0; i < n; i++) tickEncounter(g, [p]);
    };
    tick(31);
    expect(first.next).toBe(1);
    expect(g.enemies.filter((e) => e.encounterId === 0)).toHaveLength(
      first.waves[0].length,
    );
    expect(
      g.enemies
        .filter((e) => e.encounterId === 0)
        .every(
          (e) =>
            e.dropping &&
            e.y < first.floor - 100 &&
            e.x > first.x &&
            e.x < first.end,
        ),
    ).toBe(true);
    tick(100);
    expect(first.next).toBe(1);
    for (const e of g.enemies) if (e.encounterId === 0) e.hp = 0;
    tick(46);
    expect(first.next).toBe(2);
    expect(g.items.map((o) => o.k)).toEqual([28, 43]);
    for (const e of g.enemies) if (e.encounterId === 0) e.hp = 0;
    tick(1);
    expect(first.complete).toBe(true);
    expect(g.save).toBe(first.end - 24);
    expect(unrelated.hp).toBeGreaterThan(0);
    tick(60);
    expect(first.next).toBe(2);
    expect(g.items).toHaveLength(2);
    p.x = 975;
    tick(31);
    expect(g.enemies.some((e) => e.encounterId === 1 && e.hp > 0)).toBe(true);
  });
});
