import { gripFor } from "./animation";
import { specs } from "./catalog";
import type { Player } from "./physics";
import type { Game } from "./game";
export function attack(
  world: Game,
  p: Player,
  dx: number,
  up: boolean,
  down: boolean,
  fire: boolean,
  gren: boolean,
) {
  const w = p.ride >= 0 ? [5, 3, 2, 3][p.ride] : p.gun;
  const [delay, damage, speed, , count] = specs[w];
  p.angle = up ? (dx ? -0.785 : -1.57) : down && p.dy ? 0.785 : 0;
  const y = p.y - (p.duck ? 12 : 22);
  if (fire && p.cd <= 0) {
    p.cd = delay;
    world.sound(0);
    const hand = p.ride < 0 && p.angle !== 0 ? gripFor(p) : null;
    for (let j = 0; j < count; j++) {
      let b = p.angle + (j - (count - 1) / 2) * 0.105;
      world.shoot(
        hand ? p.x + p.d * hand.x : p.x,
        hand ? p.y - hand.y : y,
        p.d * speed * Math.cos(b),
        speed * Math.sin(b),
        damage,
        false,
        0,
        w === 5,
      );
    }
    if (p.ride < 0 && w && --p.ammo <= 0) p.gun = 0;
  }
  if (gren && p.gd <= 0 && p.gren) {
    p.gd = 35;
    p.gren--;
    world.shoot(p.x, y, p.d * 3, -4, 20, false, 0.18, true);
  }
}
