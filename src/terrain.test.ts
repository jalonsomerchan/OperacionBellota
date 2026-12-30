import { expect, it } from "vitest";
import { levels } from "./catalog";
import { course, floorAt } from "./routes";

it("110 terrenos únicos, grandes desniveles, 3 arenas planas y salida accesible", () => {
  const signatures = new Set<string>();
  for (const [index, l] of levels.entries()) {
    const c = course(index, l.length, 1000);
    expect(c.ground[0].x).toBe(0);
    expect(c.ground.at(-1)!.x + c.ground.at(-1)!.w).toBe(l.length);
    expect(floorAt(c.ground, 50)).toBe(212);
    expect(floorAt(c.ground, l.length - 550)).toBe(212);
    expect(c.minY).toBeLessThanOrEqual(212 - 320);
    expect(c.maxY).toBeGreaterThanOrEqual(212 + 320);
    expect(c.sections).toHaveLength(3);
    expect(new Set(c.sections.map((s) => s.y)).size).toBe(3);
    let ascents = 0,
      descents = 0;
    c.ground.forEach((g, i) => {
      expect(g.w).toBeGreaterThanOrEqual(140);
      expect(floorAt(c.ground, g.x)).toBe(g.y);
      expect(floorAt(c.ground, g.x + g.w - 0.01)).toBe(g.y);
      if (!i) return;
      const p = c.ground[i - 1];
      expect(p.x + p.w).toBe(g.x);
      if (p.y - g.y > 80) ascents++;
      if (g.y - p.y > 80) descents++;
      const rise = Math.abs(p.y - g.y);
      if (rise <= 60) return;
      const lower = p.y > g.y ? p : g,
        high = Math.min(p.y, g.y),
        low = Math.max(p.y, g.y);
      const ladder = c.ledges
        .filter(
          (b) =>
            b.x >= lower.x &&
            b.x + b.w <= lower.x + lower.w &&
            b.y > high &&
            b.y < low,
        )
        .sort((a, b) => b.y - a.y);
      expect(ladder.length).toBeGreaterThan(0);
      let lastY = low;
      for (const b of ladder) {
        expect(lastY - b.y).toBeLessThanOrEqual(60);
        lastY = b.y;
      }
      expect(lastY - high).toBeLessThanOrEqual(60);
    });
    expect(ascents).toBeGreaterThanOrEqual(2);
    expect(descents).toBeGreaterThanOrEqual(2);
    for (const s of c.sections) {
      expect(s.end - s.x).toBeGreaterThanOrEqual(360);
      expect(s.end - s.x).toBeLessThanOrEqual(420);
      for (let x = s.x; x < s.end; x += 15)
        expect(floorAt(c.ground, x)).toBe(s.y);
      expect(c.ledges.some((b) => b.x < s.end && b.x + b.w > s.x)).toBe(false);
    }
    for (const b of c.ledges) {
      expect(b.w).toBeGreaterThan(30);
      expect(b.y).toBeLessThan(floorAt(c.ground, b.x + 1));
      expect(b.y).toBeLessThan(floorAt(c.ground, b.x + b.w - 1));
    }
    expect(c.path.some((p, i) => i > 0 && p.x < c.path[i - 1].x - 10)).toBe(
      true,
    );
    signatures.add(JSON.stringify(c.ground));
  }
  expect(signatures.size).toBe(110);
});
