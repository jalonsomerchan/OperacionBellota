import { muzzle } from "./animation";
import type { Player } from "./physics";
import type { Game } from "./game";
import { carbine } from "./catalog";

export function attack(
  world: Game,
  p: Player,
  dx: number,
  up: boolean,
  down: boolean,
  fire: boolean,
  pulse: boolean,
  fireTap = false,
) {
  p.angle = up
    ? dx
      ? -Math.PI / 4
      : -Math.PI / 2
    : down && p.dy
      ? Math.PI / 4
      : 0;
  // Una pulsación por disparo; el potenciador de cadencia habilita fuego sostenido.
  const tapped = fireTap || (!!fire && !p.fireHeld);
  p.fireHeld = !!fire;
  const { rapid, power } = p.boost;
  const special = pulse && p.recharge <= 0;
  if (!special && (!(tapped || (rapid > 0 && fire)) || p.cd > 0)) return;
  const { interval, damage, speed, pulseDelay, pulseDamage } = carbine;
  p.cd = rapid ? interval / 2 : interval;
  p.flash = 3;
  if (special) p.recharge = pulseDelay;
  const strength = (special ? pulseDamage : damage) * (power ? 2 : 1);
  const vx = p.d * Math.cos(p.angle),
    vy = Math.sin(p.angle);
  const tip = muzzle(p);
  // El primer paso atraviesa la boca del cañón sin saltarse obstáculos cercanos.
  const inset = p.ride >= 0 ? 34 : 15;

  world.sound(0);
  world.shoot(
    p.x + p.d * tip.x - vx * inset,
    p.y - tip.y - vy * inset,
    vx * speed,
    vy * speed,
    strength,
    false,
    0,
    special,
  );
}
