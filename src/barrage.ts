import type { Enemy } from "./ai";
export const firstGunner = 33;
export const gunnerAtlas = 328;
// Nombre, proyectil, cadencia, velocidad y patrón de tiro.
export const gunners = [
  ["Torre del Bujaco", "almena", 138, 2.1, "arc"],
  ["Legionario de Emérita", "pilum", 145, 3.2, "spear"],
  ["Alimoche artillero", "pluma", 154, 2.3, "fan"],
  ["Picota pirata", "hueso", 130, 2.6, "double"],
  ["Pimiento pistolero", "guindilla", 126, 3, "burst"],
  ["Torta de Trujillo", "quesito", 142, 2.2, "bounce"],
  ["Tambor del Carnaval", "confeti", 158, 2.1, "fan"],
  ["Bellota bandolera", "bellotazo", 124, 2.7, "double"],
  ["Colmena de asalto", "miel", 134, 2, "arc"],
  ["Campana del Mayorga", "badajo", 148, 2.5, "bounce"],
  ["Carpa del embalse", "espina", 140, 2.7, "burst"],
] as const;
// Cada columna corresponde a una sección de 160 px. Dúo, alto, raso o descanso.
const formations = [
  "rahrrd",
  "hdrrar",
  "rdhadrr",
  "rrdahr",
  "ahrrdh",
  "drrahdar",
  "harrrd",
  "rdhahra",
  "hhrradr",
  "rdrahr",
  "hahrdr",
  "drhrrda",
  "rahdrd",
  "rrdhha",
  "hdrardr",
  "drrahr",
  "rhahdr",
  "hdrrad",
  "ahrrdr",
  "dhrard",
  "rhddrar",
  "rradrd",
  "drhhrr",
  "hrdarrd",
  "harhdr",
  "rdrrha",
  "hhdrrad",
  "hradrh",
  "drharh",
  "ahdrhdr",
  "rhdard",
  "hhrrda",
  "dhrardh",
];
export function formation(level: number, j: number) {
  const line = formations[level];
  return line[j % line.length];
}
export function barrage(
  e: Enemy,
  x: number,
  y: number,
  diff: number,
  fire: (vx: number, vy: number, g: number) => void,
) {
  const [, , base, speed, style] = gunners[e.k - firstGunner];
  if (e.dropping) {
    e.dir = Math.sign(x - e.x) || 1;
    e.y = Math.min(212, e.y + 2 + e.time * 0.115);
    e.dropping = e.y < 212;
    if (!e.dropping) e.time = 0;
    return "walk";
  }
  const period = base - 5 * diff;
  const t = e.time + e.delay;
  const a = t % period;
  const dx = x - e.x;
  if (t < period - 23 || (a >= 30 && a < period - 23)) {
    e.dir = Math.sign(dx) || 1;
    if (e.y === 212 && Math.abs(dx) > 125 + (e.delay % 65)) {
      e.x += e.dir * (0.65 + (e.delay % 5) * 0.12);
      return "walk";
    }
    return "idle";
  }
  if (a >= period - 23) return "warn";
  const dy = y - e.y + 20;
  const angle = Math.atan2(dy, dx);
  const shot = (offset: number) =>
    fire(speed * Math.cos(angle + offset), speed * Math.sin(angle + offset), 0);
  if (a === 0) {
    if (style === "arc" || style === "spear") {
      const duration = Math.max(22, Math.abs(dx) / speed);
      const g = Math.min(
        style === "arc" ? 0.058 : 0.012,
        (8 * Math.max(25, Math.min(y, e.y - 20) - 12)) / duration ** 2,
      );
      fire(dx / duration, dy / duration - (g * (duration + 1)) / 2, g);
    } else if (style === "bounce") fire(speed * e.dir, -1.7, 0.075);
    else if (style === "fan") {
      shot(-0.19);
      shot(0);
      shot(0.19);
    } else shot(0);
  }
  if (
    (a === 13 && style === "double") ||
    ((a === 9 || a === 18) && style === "burst")
  )
    shot(0);
  return "attack";
}
