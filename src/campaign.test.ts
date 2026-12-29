import { it, expect } from "vitest";
import { levels, zones, kinds } from "./catalog";
import { migrate } from "./progress";
it("once mundos de diez misiones con rutas y encuentros distintos", () => {
  expect(zones).toHaveLength(11);
  expect(levels).toHaveLength(110);
  for (const key of ["name", "path", "army"] as const)
    expect(new Set(levels.map((l) => l[key])).size, key).toBe(110);
  for (const [i, l] of levels.entries()) {
    expect(l.zone).toBe(Math.floor(i / 10));
    expect(l.final).toBe(i % 10 === 9);
    expect(Math.floor(l.background / 3)).toBe(l.zone);
    if (!l.line) continue;
    expect(kinds).toContain(l.guard);
    expect(l.path.length).toBe(l.army.length);
    expect(l.path.length).toBe(l.line.length);
    expect(l.events[1]).toBeLessThan(l.second!);
    for (const j of [...l.events, ...l.supplies.flat()])
      expect(j).toBeLessThan(l.path.length);
  }
});
it("conserva victorias y acceso de las partidas antiguas", () => {
  for (let n = 0; n <= 33; n++) {
    const p = migrate(n);
    expect(p.completed).toHaveLength(n);
    expect(p.completed.map((i) => levels[i].seed)).toEqual(
      Array.from({ length: n }, (_, i) => i),
    );
    if (n < 33) expect(levels[p.unlock].seed).toBe(n);
    else expect(p.unlock).toBe(110);
    expect(migrate(p.unlock, p.completed)).toEqual(p);
  }
});
