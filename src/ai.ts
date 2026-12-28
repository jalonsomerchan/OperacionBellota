export function enemy(k: number, x: number, elite = false, boss = false) {
  const hp = boss
    ? 105 + (k - 16) * 10
    : (elite ? 12 : 0) + [4, 10, 5, 4, 5, 7, 9, 4, 4, 5, 11, 7, 4, 2][k];
  return {
    state: "idle",
    k,
    x,
    y: [3, 12, 18, 22].includes(k) ? 120 : 212,
    hp,
    max: hp,
    elite,
    boss,
    time: 0,
    hit: 0,
    dir: -1,
    turn: 0,
    dead: 0,
    phase: 0,
    air: [3, 12, 18, 22].includes(k),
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
  const period = Math.max(
    65,
    (boss ? 126 : 153 - k * 3) - diff * 9 - (e.elite ? 10 : 0) - e.phase * 24,
  );
  const a = t % period;
  if (a < period - 24 && (a >= 30 || t < period)) e.dir = Math.sign(dx) || 1;
  const d = e.dir;
  if (e.air) e.y = 120 + Math.sin(t / 30) * 25;
  const charge = [4, 5, 7, 9, 10, 12, 17, 21, 23].includes(k);
  const leap = [5, 11, 13, 20, 23].includes(k);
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
          e.y = 120 + Math.sin((a / 46) * Math.PI) * 80;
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
    if (k === 12) e.y = 120 + Math.sin((a / 30) * Math.PI) * 90;
  } else if (Math.abs(dx) > (charge ? 52 : 155))
    e.x += d * (k === 13 ? 1.55 : 0.43 + (k % 4) * 0.19);
  if (leap)
    e.y =
      212 - Math.max(0, Math.sin(((a - 5) / 42) * Math.PI)) * (a < 48 ? 70 : 0);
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
  return a < 26 && t >= period
    ? "attack"
    : Math.abs(dx) < (charge ? 52 : 155) && !leap
      ? "idle"
      : "walk";
}
