import type { Enemy } from "./ai";

// Ataques por ciclos. Se fija la dirección antes de la señal de peligro.
export function regionalAI(
  e: Enemy,
  x: number,
  y: number,
  diff: number,
  fire: (vx: number, vy: number, g: number) => void,
) {
  const { k, time: t, phase } = e;
  const period = Math.max(
    84,
    [148, 162, 165, 122, 138, 146, 153, 129, 142][k - 24] -
      diff * 6 -
      phase * 24 -
      (e.elite ? 12 : 0),
  );
  const a = t % period,
    dx = x - e.x;
  const attacking = t >= period && a < 44;
  const warn = a >= period - 28;
  if (!warn && !attacking) e.dir = Math.sign(dx) || e.dir;
  const d = e.dir;
  const approach = (goal: number, step: number) =>
    (e.y += Math.max(-step, Math.min(step, goal - e.y)));
  const fan = (count: number, gap: number, speed: number) => {
    const direction = Math.atan2(y - e.y + (e.boss ? 45 : 20), dx);
    for (let j = 0; j < count; j++) {
      const angle = direction + (j - (count - 1) / 2) * gap;
      fire(Math.cos(angle) * speed, Math.sin(angle) * speed, 0);
    }
  };
  const arc = attacking ? Math.sin((a / 44) * Math.PI) : 0;
  if (k === 27) approach(119 + Math.sin(t / 17) * 30, 3);
  if (k === 29) approach(116 + 94 * arc, 7);
  if (k === 31) approach(212 - 73 * arc, 6);
  if (k === 24) approach(127 + Math.sin(t / 22) * 14 + 68 * arc, 6);
  if (k === 25) approach(212 - 60 * arc, 5);
  if (warn) return "warn";
  if (!attacking) {
    const gap = [175, 102, 198, 154, 88, 117, 166, 88, 66][k - 24];
    if (Math.abs(dx) > gap) {
      e.x += d * (k === 32 ? 1.26 : k === 28 ? 1.07 : 0.78);
      return "walk";
    }
    return "idle";
  }
  switch (k) {
    case 27: // Avispa: aguijones en dos tiempos, con retroceso.
      if (a === 0 || a === 16) fan(1, 0, 2.4);
      if (a < 12) e.x -= d * 1.35;
      break;
    case 28: // Jabalí: dos arrancadas con un frenazo intermedio.
      if (a < 15 || (a >= 25 && a < 39)) e.x += d * 4.4;
      break;
    case 29: // Gárgola: picado y esquirlas al remontar.
      e.x += d * 2.7;
      if (a === 23) fan(2, 0.5, 1.9);
      break;
    case 30: // Campanero: ondas a dos alturas.
      if (a === 0 || a === 24)
        for (const side of [-1, 1]) fire(2.15 * side, a === 0 ? 0 : -0.48, 0);
      break;
    case 31: // Lucio: salto y puñetazo al caer.
      e.x += d * (a < 20 ? 1.4 : 3.4);
      if (a === 37) fan(1, 0, 2.8);
      break;
    case 32: // Cangrejo: retrocede mientras dispara con las dos pinzas.
      if (a === 0 || a === 12) fan(2, 0.31, 2.15);
      if (a > 15) e.x -= d * 1.55;
      break;
    case 24: // Reina: lluvia de miel seguida de una ráfaga dirigida.
      if (a % 10 === 0) fire(d * (1.3 + a / 22), -1.6, 0.072);
      if (a === 22) fan(3 + phase * 2, 0.24, 2.15);
      break;
    case 25: // Mayorga: martillazo y ondas de choque.
      if (a < 26) e.x += d * 2;
      if (a === 12 && phase) fan(3, 0.3, 2.2);
      if (a === 41)
        for (const side of [-1, 1])
          for (const speed of [1.6, 2.6]) fire(side * speed, 0.55, 0);
      break;
    case 26: // Siluro: abanico eléctrico que rota dejando huecos.
      if (a % 12 === 0) {
        for (let j = 0; j < 5 + phase; j++) {
          const angle = j * 0.53 - 1.65 + a * 0.012;
          fire(d * 2.45 * Math.cos(angle), 2.45 * Math.sin(angle), 0);
        }
      }
      if (a === 42 && phase) fan(1, 0, 3.3);
  }
  return "attack";
}
