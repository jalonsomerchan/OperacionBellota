export const perWorld = 10;
export const originalSlots = [0, 4, 9];
export function migrate(unlock: number, completed?: number[]) {
  if (completed) return { unlock, completed };
  const convert = (i: number) =>
    Math.floor(i / 3) * perWorld + originalSlots[i % 3];
  const count = Math.max(0, Math.min(33, Math.floor(unlock) || 0));
  return {
    unlock: convert(count),
    completed: Array.from({ length: count }, (_, i) => convert(i)),
  };
}
