export const defaults = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "Space", "KeyJ", "KeyK"],
  [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Numpad0",
    "Numpad1",
    "Numpad2",
  ],
];
export const pressed = new Set<string>(),
  touch = new Set<number>();
export function read(keys: string[], slot: number, sensitivity: number) {
  const pad = Array.from(navigator.getGamepads?.() || []).filter(Boolean)[slot];
  return keys.map(
    (k, i) =>
      pressed.has(k) ||
      (!slot && touch.has(i)) ||
      !!pad?.buttons[[14, 15, 12, 13, 0, 2, 1][i]]?.pressed ||
      !!(pad && i < 4 && pad.axes[i >> 1] * (i % 2 ? 1 : -1) > sensitivity),
  );
}
