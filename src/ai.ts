import { firstGunner, barrage } from "./barrage";
import { regionalAI } from "./regionalAI";
import { levels } from "./catalog";
import { newBoss, newEnemy, regionalEnemies } from "./expansion";
// Los jefes aéreos y los que saltan tienen menos ventanas de tiro.
export const bossHealth = [
  820, 805, 625, 540, 725, 930, 660, 700, 740, 820, 1230,
];
// La campaña aumenta la resistencia gradualmente; las oleadas escalan con
// rendimientos decrecientes para evitar enemigos con vida desproporcionada.
export function campaignProgress(index: number) {
  return Math.max(0, Math.min(1, index / Math.max(1, levels.length - 1)));
}
export function survivalProgress(wave: number) {
  return Math.min(1.6, Math.log2(Math.max(1, wave)) / 4);
}
export function enemy(
  k: number,
  x: number,
  elite = false,
  boss = false,
  mini = false,
  progression = 0,
) {
  const extra = regionalEnemies[k - newEnemy];
  const air = extra?.air ?? [3, 12, 18, 22, 24].includes(k);
  const base = extra?.hp ?? [4, 10, 5, 4, 5, 7, 9, 4, 4, 5, 11, 7, 4, 2][k];
  const baseHp = boss
    ? bossHealth[k - 16]
    : mini
      ? (air ? 110 : 185) + base * 2
      : k >= firstGunner
        ? 6
        : Math.ceil(base * 1.5) + (elite ? 24 : 0);
  // Los jefes ya tienen reservas grandes y los veteranos reciben una bonificación
  // fija: mantener sus arquetipos y evitar multiplicar desmesuradamente su vida.
  const resistance = boss ? 0.12 : mini ? 0.20 : elite ? 0.30 : 0.65;
  const hp = Math.max(1, Math.round(baseHp * (1 + resistance * progression)));
  return {
    state: "idle",
    k,
    x,
    y: air ? 120 : 212,
    hp,
    max: hp,
    elite,
    boss,
    mini,
    time: 0,
    dropping: false,
    encounterId: -1,
    delay: (Math.abs(Math.round(x * 7)) % 34) + 33,
    hit: 0,
    dir: -1,
    turn: 0,
    dead: 0,
    phase: 0,
    air,
  };
}
export type Enemy = ReturnType<typeof enemy>;
export function think(
  e: Enemy,
  x: number,
  y: number,
  diff: number,
  fire: (vx: number, vy: number, g: number) => void,
) {
  const { k, boss } = e,
    t = ++e.time,
    dx = x - e.x;
  if (boss && e.hp <= e.max / 2 && !e.phase) {
    e.phase = 1;
    e.turn = 32;
  }
  if (e.turn > 0) {
    e.turn--;
    return "warn";
  }
  if (boss && t < 32) return "idle";
  if (k >= firstGunner) return barrage(e, x, y, diff, fire);
  if (k >= newBoss) return regionalAI(e, x, y, diff, fire);
  const period = Math.max(
    65,
    (boss ? 126 : 153 - k * 3) - diff * 9 - (e.elite ? 10 : 0) - e.phase * 24,
  );
  const a = t % period;
  if (a < period - 24 && (a >= 30 || t < period)) e.dir = Math.sign(dx) || 1;
  const d = e.dir;
  // Limitar la velocidad al retomar una trayectoria después de un cambio de fase.
  const approach = (goal: number, step: number) =>
    e.y + Math.max(-step, Math.min(step, goal - e.y));
  const hover = 120 + Math.sin(t / 30) * 25;
  const dive = k === 12 ? 30 : k === 18 ? 46 : 0;
  if (e.air) {
    const blend = t >= period && a < dive ? Math.sin((a / dive) * Math.PI) : 0;
    e.y = approach(hover + (210 - hover) * blend, dive ? 10 : 2);
  }
  const charge = [4, 5, 7, 9, 10, 12, 17, 21, 23].includes(k);
  const leap = [5, 11, 13, 20, 23].includes(k);
  if (leap) {
    const span = Math.min(period - 29, 42);
    const u = Math.min(1, Math.max(0, (a - 5) / span));
    e.y = approach(212 - 70 * Math.sin(u * Math.PI), 6.2);
  }
  if (a >= period - 24) return "warn";
  if (boss && t >= period) {
    // Ataques secundarios que dejan libre parte de la arena.
    switch (k) {
      case 16:
        if (a === 36) fire(d * 3, -2, 0.052);
        break;
      case 17:
        if (a === 28) fire(d * 3, 1.3, 0);
        break;
      case 18:
        if (a < 46) {
          e.x += d * 2;
        }
        break;
      case 19:
        if (a % 14 === 0) fire(Math.sin(t) * 2, -4, 0.09);
        break;
      case 20:
        if (a === 47) {
          fire(-2, 1.55, 0);
          fire(2, 1.55, 0);
        }
        break;
      case 21:
        if (a === 19) fire(d * 2.7, -2.5, 0.1);
        break;
      case 22:
        if (a % 20 === 0) fire(d, 2.4, 0.03);
        break;
      case 23:
        if (e.phase && a === 44) {
          fire(-3, 1, 0);
          fire(3, 1, 0);
        }
        break;
    }
  }
  if (a < 30 && t >= period && charge) {
    e.x += d * (k === 10 ? 4 : 2.5 + e.phase);
  } else if (Math.abs(dx) > (charge ? 52 : 155))
    e.x += d * (k === 13 ? 1.55 : 0.43 + (k % 4) * 0.19);
  if (
    (a === 0 || ((k === 1 || k === 16) && [8, 16, 24].includes(a))) &&
    (!charge || boss)
  ) {
    const angle = Math.atan2(y - e.y + (boss ? 27 : 0), dx),
      speed = 1.6 + diff * 0.23;
    const n = boss ? 2 + (k % 4) + e.phase * 2 : k === 6 ? 3 : 1;
    for (let j = 0; j < n; j++) {
      const b = angle + (j - (n - 1) / 2) * 0.23;
      if ([2, 8, 11, 20].includes(k))
        fire(d * (2 + j * 0.25), -3 - j * 0.17, 0.084);
      else fire(Math.cos(b) * speed, Math.sin(b) * speed, 0);
    }
  }
  return a < (dive || (charge ? 30 : 26)) && t >= period
    ? "attack"
    : Math.abs(dx) < (charge ? 52 : 155) && !leap
      ? "idle"
      : "walk";
}
