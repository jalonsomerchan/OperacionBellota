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
// Capturar también pulsaciones que empiezan y terminan entre dos pasos.
const keyTaps = new Set<string>();
const touchTaps = new Set<number>();
export function pressKey(code: string, repeat = false) {
  if (!repeat && !pressed.has(code)) {
    keyTaps.add(code);
    pressed.add(code);
  }
}
export function pressTouch(action: number) {
  if (!touch.has(action)) touchTaps.add(action);
  touch.add(action);
}
export function clearInputs() {
  pressed.clear();
  touch.clear();
  keyTaps.clear();
  touchTaps.clear();
}
export function read(keys: string[], slot: number, sensitivity: number) {
  const pad = Array.from(navigator.getGamepads?.() || []).filter(Boolean)[slot];
  const actions = keys.map(
    (k, i) =>
      pressed.has(k) ||
      (!slot && touch.has(i)) ||
      !!pad?.buttons[[14, 15, 12, 13, 0, 2, 1][i]]?.pressed ||
      !!(pad && i < 4 && pad.axes[i >> 1] * (i % 2 ? 1 : -1) > sensitivity),
  );
  if (keys.length > 5) {
    const keyboardTap = keyTaps.delete(keys[5]);
    const touchscreenTap = slot === 0 && touchTaps.delete(5);
    actions[7] = keyboardTap || touchscreenTap;
  }
  return actions;
}
