import { firstGunner, gunnerAtlas } from "./barrage";
import { newBoss, regionalRow } from "./expansion";
import { carbine } from "./catalog";
import type { Enemy } from "./ai";
import type { Player } from "./physics";

// La extracción del atlas ajustó cada silueta (incluidos destellos y armas)
// a una celda cuadrada. Recuperamos el tamaño relativo y el eje del cuerpo.
// Cada par indica tamaño y desplazamiento horizontal hacia donde mira.
// Orden: reposo, paso, preparación, ataque, daño, derrota.
type Cell = readonly [number, number];
type Strip = readonly [Cell, Cell, Cell, Cell, Cell, Cell];
// prettier-ignore
const strips: readonly Strip[] = [
  [[45,4],[44,4],[44,5],[58,11],[43,2],[57,1]], // infantería
  [[49,5],[47,5],[45,3],[57,9],[51,6],[52,0]], // pesado
  [[44,1],[42,0],[43,-1],[61,12],[41,0],[61,0]], // granadero
  [[48,3],[46,3],[44,2],[58,9],[49,0],[59,0]], // cigüeña
  [[44,2],[44,1],[44,-1],[58,10],[44,1],[63,0]], // legionario
  [[48,1],[50,1],[42,0],[65,11],[48,4],[62,0]], // gladiador
  [[44,-1],[44,-1],[43,-2],[56,6],[43,0],[56,0]], // centurión
  [[44,1],[44,2],[48,-1],[54,8],[45,0],[52,0]], // bastón
  [[44,2],[44,2],[46,-1],[52,9],[44,0],[49,0]], // zapatilla
  [[45,3],[46,3],[43,1],[53,0],[44,1],[53,0]], // oveja
  [[48,2],[48,2],[48,2],[61,0],[45,1],[60,0]], // toro
  [[45,2],[50,3],[42,1],[64,11],[46,0],[62,0]], // rana
  [[45,2],[49,3],[52,0],[63,6],[50,0],[61,0]], // buitre
  [[28,0],[28,0],[28,0],[35,0],[27,0],[33,0]], // cerezas
  [[98,-3],[103,-3],[103,-4],[140,13],[92,0],[126,0]],
  [[98,-3],[97,-3],[108,3],[153,22],[97,0],[132,0]],
  [[98,4],[100,4],[96,3],[117,8],[95,2],[113,0]],
  [[98,0],[98,0],[99,4],[139,16],[93,0],[125,0]],
  [[98,-6],[95,-6],[89,-6],[148,19],[94,-3],[120,0]],
  [[98,-3],[97,-4],[98,-6],[156,18],[107,0],[140,0]],
  [[98,7],[103,7],[109,9],[159,29],[103,0],[150,0]],
  [[98,3],[105,3],[95,2],[139,24],[102,0],[113,0]],
];
// Mantener el torso sobre la caja de colisión al extender el arma.
// prettier-ignore
const gunnerShift = [
 [4,3,5,7,2,0], [1,1,0,3,1,0], [0,0,2,4,0,0],
 [4,3,5,8,2,0], [4,3,5,7,1,0], [3,3,4,7,1,0],
 [3,2,3,8,1,0], [4,3,5,7,2,0], [2,2,3,6,1,0],
 [1,1,0,5,0,0], [2,2,3,6,0,0],
];
export function enemyPose(e: Enemy, floor = 212) {
  const gunner = e.k >= firstGunner;
  const expanded = e.k >= newBoss;
  const row = expanded ? regionalRow(e.k) : e.boss ? e.k - 2 : e.k;
  const attacking = e.state === "attack";
  const warning = e.state === "warn";
  const frame = e.dead
    ? 5
    : e.hit > 0
      ? 4
      : warning
        ? 2
        : attacking
          ? 3
          : e.state === "walk" || e.air
            ? Math.floor(e.time / (e.air ? 8 : 11)) % 2
            : 0;
  const [size, shift] = gunner
    ? [64, gunnerShift[e.k - firstGunner][frame]]
    : expanded
      ? [[43, 52, 101, 49, 53, 112, 47, 45, 103][row], 0]
      : strips[row][frame];
  const scale = e.elite ? 1.25 : 1;
  const age = e.dead ? 22 - e.dead : 0;
  const drop = e.dead
    ? Math.min(Math.max(0, floor - e.y), age * age * 0.45)
    : 0;
  const enter = e.boss && !e.dead ? Math.min(1, e.time / 30) : 1;
  const bob =
    !e.dead && !e.air && e.state === "idle" && Math.sin(e.time * 0.09) > 0.5
      ? -1
      : 0;
  return {
    frame: gunner
      ? gunnerAtlas + (e.k - firstGunner) * 6 + frame
      : (expanded ? 264 : 56) + row * 6 + frame,
    size: size * scale,
    x: e.x + e.dir * shift * scale,
    y:
      e.y +
      drop +
      bob -
      (e.dead ? Math.sin(Math.min(1, age / 14) * Math.PI) * 5 : 0),
    alpha: e.dead ? Math.min(1, e.dead / 9) : enter,
    warning: warning && !e.dead,
  };
}

export function jumpPhase(dy: number) {
  return dy < -2 ? 0 : dy < 1.6 ? 1 : dy < 4.6 ? 2 : 3;
}

// Poses especiales y de movimiento, con la carabina dibujada en las manos.
export const heroBase = (id: number) => 232 + id * 16;
export const powerIcon = (index: number) => 224 + index;
export function legsFrame(p: Player) {
  const base = heroBase(p.id);
  return p.dy
    ? base + 8 + jumpPhase(p.dy)
    : base + 4 + (Math.floor(p.stride / 10) % 4);
}
export function heroPose(p: Player, tick: number) {
  const base = heroBase(p.id),
    special = 208 + 8 * p.id;
  const pose = (
    frame: number,
    size: number,
    dx = 3,
    dy = 0,
    weapon = true,
  ) => ({
    frame,
    size,
    x: p.x + dx * p.d,
    y: p.y + dy,
    weapon,
  });
  if (p.lives <= 0) return pose(special + 1, 54, 0, 0, false);
  if (p.mount > 0) {
    const entering = p.ride >= 0;
    const u = entering ? 1 - p.mount / 18 : p.mount / 18;
    return pose(
      special + (entering ? 2 : 3),
      46,
      1,
      -Math.sin(Math.PI * u) * 20 - u * 20,
      false,
    );
  }
  if (p.hurt > 0) return pose(special, 45, -1, 0, false);
  const recoil = p.flash > 0 ? 1 : 0;
  if (p.duck) return pose(base + 2, 37, 2 - recoil);
  if (p.angle < -1.5) return pose(base + (p.dy ? 15 : 12), 51, 0);
  if (p.angle < 0) return pose(base + 13, 47, 2);
  if (p.angle > 0 && p.dy) return pose(base + 14, 45, 2, -1);
  if (p.dy) {
    const size = [46, 41, 44, 46][jumpPhase(p.dy)];
    return pose(legsFrame(p), size, 3 - recoil, size - 46);
  }
  if (p.land > 0) return pose(base + 3, 41, 2);
  if (p.moving) return pose(legsFrame(p), 45, 3 - recoil);
  if (p.recharge > carbine.pulseDelay - 6) return pose(special + 5, 45, 2);
  return pose(
    base + recoil,
    46,
    3 - recoil,
    Math.sin(tick / 14) > 0.6 ? -1 : 0,
  );
}
export function muzzle(p: Player) {
  if (p.ride >= 0)
    return { x: 38 * Math.cos(p.angle), y: 24 - 38 * Math.sin(p.angle) };
  if (p.angle < -1.5) return { x: 9, y: 50 };
  if (p.angle < 0) return { x: 21, y: 41 };
  if (p.angle > 0) return { x: 21, y: 16 };
  return { x: 22, y: p.duck ? 18 : p.land > 0 ? 22 : 26 };
}
export function vehiclePose(p: Player) {
  const entering = p.ride >= 0;
  const u = p.mount > 0 ? (entering ? 1 - p.mount / 18 : p.mount / 18) : 1;
  const ride = entering ? p.ride : p.previousRide;
  return {
    frame: 40 + ride,
    alpha: Math.min(1, 2 * u),
    x: p.x + (1 - u) * 30 * p.d,
    y: p.y,
    visible: ride >= 0 && (entering || p.mount > 0),
  };
}
