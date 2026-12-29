export const boosts = [
  { id: "speed", name: "Velocidad", color: 0x39e8fa },
  { id: "jump", name: "Salto", color: 0x93f651 },
  { id: "rapid", name: "Cadencia", color: 0xffd435 },
  { id: "power", name: "Fuerza", color: 0xff6759 },
] as const;
export const duration = 12 * 60;
export const firstBoost = 41;
export const drop = (index: number) => firstBoost + (index % boosts.length);
export function boostFor(item: number) {
  return boosts[item - firstBoost];
}
export type Timers = Record<(typeof boosts)[number]["id"], number>;
export function timers(): Timers {
  return { speed: 0, jump: 0, rapid: 0, power: 0 };
}
