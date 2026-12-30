import type { Game } from "./game";
import type { Player } from "./physics";
import { drop } from "./boosts";
import { activeEncounter } from "./encounters";
export function combatInput(g: Game, p: Player, t: number) {
  const arena = activeEncounter(g.encounters);
  const enemies = g.enemies.filter(
    (e) =>
      e.hp > 0 &&
      (arena
        ? e.encounterId === g.encounters.indexOf(arena)
        : Math.abs(e.x - p.x) < 280),
  );
  const target = enemies.sort(
    (a, b) =>
      Math.abs(a.x - p.x) +
      Math.abs(a.y - p.y) * 0.45 -
      Math.abs(b.x - p.x) -
      Math.abs(b.y - p.y) * 0.45,
  )[0];
  const danger = g.shots.some((s) => {
    if (!s.hostile || s.life <= 0 || Math.abs(s.vx) < 0.05) return false;
    const dt = (p.x - s.x) / s.vx;
    const y = s.y + s.vy * dt + (s.g * dt * (dt + 1)) / 2;
    return dt >= 0 && dt < 16 && y > p.y - 34 && y < p.y + 3;
  });
  const pickup = g.items
    .filter(
      (o) =>
        (arena
          ? o.x > arena.x + 15 && o.x < arena.end - 15
          : Math.abs(o.x - p.x) < 175) &&
        Math.abs(o.y - g.floor(o.x)) < 35 &&
        ((o.k === 28 && p.hp <= 3) || (o.k === drop(2) && !p.boost.rapid)),
    )
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  let move = 0,
    up = false,
    down = false,
    jump = danger && t % 2 === 0;
  if (pickup) {
    move = Math.abs(pickup.x - p.x) > 8 ? Math.sign(pickup.x - p.x) : 0;
    if (p.y < pickup.y - 12) {
      down = true;
      jump = false;
    }
  } else if (target) {
    const dx = target.x - p.x,
      vertical = p.y - target.y;
    if (vertical > 32) {
      // Pursue airborne opponents and fire vertically when underneath;
      // otherwise use diagonal shots or jump to their altitude.
      up = true;
      if (Math.abs(dx) > 17) move = Math.sign(dx);
      if (Math.abs(dx) > 90 || Math.abs(dx) < 55) jump ||= t % 2 === 0;
    } else {
      if (!target.air && p.y < g.floor(p.x) - 5) {
        down = true;
        jump = false;
      }
      if (Math.abs(dx) > 100 || Math.sign(dx) !== p.d) move = Math.sign(dx);
      if (Math.abs(dx) < 24 && !target.air && !down) jump ||= t % 2 === 0;
    }
  } else if (arena && p.x < arena.x + 115) move = 1;

  return [move < 0, move > 0, up, down, jump, t % 2 === 0, !!target];
}
