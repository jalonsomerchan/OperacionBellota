/** World-space terrain. Ground spans are half-open [x,x+w), with solid earth
 * below y; ledges are one-way platforms, used by the same physics and renderer.
 * Every arena is bounded by traversable climbs and drops, not visual beacons. */
export type Ledge = { x: number; y: number; w: number };
export type RoutePoint = { x: number; y: number };
export type TerrainSection = { x: number; end: number; y: number };
export type TerrainCourse = {
  ground: Ledge[];
  ledges: Ledge[];
  sections: TerrainSection[];
  minY: number;
  maxY: number;
  /** Traversal landmarks for testing; not gameplay objectives. */
  path: RoutePoint[];
};

// Authored contour families: ridge, gorge, switchback, plateau, terraces,
// mountain pass, quarry, double saddle. Each mission varies its height and
// proportions while preserving substantial vertical travel in both directions.
const contours = [
  [-370, 365, -195],
  [370, -390, 160],
  [-420, -90, 365],
  [390, 120, -370],
  [-160, 410, -380],
  [150, -355, 410],
  [-385, 375, 130],
  [370, -405, -160],
  [405, -130, -370],
  [-360, 185, 415],
  [120, -385, 370],
  [-170, -375, 405],
] as const;
const BASE = 212;
const plateau = 148; // enough space for the mirrored switchback ledges
const divide = (delta: number) =>
  Math.max(1, Math.ceil(Math.abs(delta) / (delta < 0 ? 175 : 220)));

/** Floor at a world x. Binary search because mission spans are sorted. */
export function floorAt(ground: readonly Ledge[], x: number): number {
  if (!ground.length) return BASE;
  let lo = 0,
    hi = ground.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (ground[mid].x <= x) lo = mid;
    else hi = mid - 1;
  }
  return ground[lo].y;
}

export function course(
  index: number,
  length: number,
  vehicleSectionEnd: number,
): TerrainCourse {
  const zone = Math.floor(index / 10),
    slot = index % 10;
  const key = (slot * 5 + zone * 7) % contours.length;
  const elevations = contours[key].map((h, i) => {
    const variant = ((zone * 19 + slot * 13 + i * 31) % 37) - 18;
    return BASE + h + variant;
  });
  const heights = [BASE, ...elevations, BASE];
  const arenaWidths = Array.from(
    { length: 3 },
    (_, i) => 360 + ((zone * 17 + slot * 11 + i * 23) % 61),
  );
  const start = 280,
    finish = 620;
  const connectors = Array.from({ length: 4 }, (_, i) => {
    const a = heights[i],
      b = heights[i + 1],
      steps = divide(b - a);
    // Include a landing/start apron at each end, so no ladder intrudes into
    // the combat section even when its first wall descends into the arena.
    return Array.from({ length: steps + 1 }, (_, j) =>
      Math.round(a + ((b - a) * j) / steps),
    );
  });
  const count = connectors.reduce((n, c) => n + c.length, 0);
  const space =
    length - start - finish - arenaWidths.reduce((n, w) => n + w, 0);
  // Allocate spare room to passages using a deterministic, varied weight.
  const weights = connectors.flatMap((c, i) =>
    c.map((_, j) => {
      const phase =
        (((vehicleSectionEnd + index * 149 + i * 83 + j * 41) % 101) + 101) %
        101;
      return 40 + phase;
    }),
  );
  const minimum = Math.min(plateau, Math.floor(space / count));
  const spare = Math.max(0, space - minimum * count);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map(
    (w) => minimum + Math.floor((spare * w) / totalWeight),
  );
  widths[widths.length - 1] += space - widths.reduce((a, b) => a + b, 0);

  const ground: Ledge[] = [],
    ledges: Ledge[] = [],
    sections: TerrainSection[] = [],
    path: RoutePoint[] = [];
  let x = 0,
    widthIndex = 0;
  const add = (y: number, w: number) => {
    const segment = { x, y, w };
    ground.push(segment);
    x += w;
    return segment;
  };
  const point = (x: number, y: number) => path.push({ x, y });
  add(BASE, start);
  point(50, BASE);
  // Place overlapping ledges on the lower side of every substantial wall.
  // Near/far/near alternation is intentional: a tall climb cannot be beaten
  // just by keeping right pressed; the player must jump and move back left.
  const stairs = (
    wall: number,
    high: number,
    low: number,
    sign: -1 | 1,
    available: number,
  ) => {
    const rise = low - high;
    if (rise <= 60) return [];
    const steps = Math.ceil(rise / 53),
      chain: Ledge[] = [];
    const reach = Math.min(137, available - 8);
    const near = Math.min(93, reach),
      far = reach;
    for (let i = 1; i < steps; i++) {
      const outside = i % 2 === 1 ? near : far;
      const inside = i % 2 === 1 ? 8 : Math.min(49, outside - 35);
      const left = sign < 0 ? wall - outside : wall + inside;
      const b = {
        x: left,
        y: Math.round(low - (rise * i) / steps),
        w: outside - inside,
      };
      ledges.push(b);
      chain.push(b);
    }
    return chain;
  };
  const traverse = (previous: Ledge, next: Ledge) => {
    const wall = next.x,
      rise = previous.y - next.y;
    if (rise > 0) {
      const chain = stairs(wall, next.y, previous.y, -1, previous.w);
      if (!chain.length) {
        point(wall - 22, previous.y);
        point(wall + 18, next.y);
        return;
      }
      // Travel to ledge centre, then use overlap to align for next jump. The
      // final horizontal jump reaches the solid top from the last ledge.
      let b = chain[0];
      const first = b.x + b.w - 15;
      point(first, previous.y);
      point(first, b.y);
      for (const nextLedge of chain.slice(1)) {
        const overlap =
          (Math.max(b.x, nextLedge.x) +
            Math.min(b.x + b.w, nextLedge.x + nextLedge.w)) /
          2;
        point(overlap, b.y);
        point(overlap, nextLedge.y);
        // Force a horizontal traverse of the alternating ledge before the
        // subsequent jump; choosing the far edge gives clear turning space.
        point(nextLedge.x + 13, nextLedge.y);
        b = nextLedge;
      }
      point(b.x + b.w - 8, b.y);
      point(wall + 15, next.y);
    } else if (rise < 0) {
      stairs(wall, previous.y, next.y, 1, next.w);
      point(wall - 10, previous.y);
      point(wall + Math.min(next.w - 12, 143), next.y);
    } else point(wall + Math.min(next.w / 2, 80), next.y);
  };
  let previous = ground[0];
  for (let i = 0; i < connectors.length; i++) {
    for (const y of connectors[i]) {
      const next = add(y, widths[widthIndex++]);
      traverse(previous, next);
      previous = next;
    }
    if (i < 3) {
      const arena = add(heights[i + 1], arenaWidths[i]);
      sections.push({ x: arena.x, end: arena.x + arena.w, y: arena.y });
      point(arena.x + arena.w / 2, arena.y);
      previous = arena;
    }
  }
  add(BASE, length - x);
  point(length - 50, BASE);
  return {
    ground,
    ledges,
    sections,
    minY: Math.min(...heights, ...ledges.map((b) => b.y)),
    maxY: Math.max(...heights),
    path,
  };
}
