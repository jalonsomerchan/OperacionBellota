import { migrate } from "./progress";
import { defaults } from "./input";
function load() {
  try {
    return JSON.parse(localStorage.getItem("bellota") || "{}");
  } catch {
    return {};
  }
}
const stored = load() ?? {};
export const cfg = {
  keys: defaults,

  best: 0,
  volume: 0.7,
  ambient: 0.4,
  shake: 1,
  sens: 0.38,
  rumble: true,
  low: false,
  mute: false,
  size: 1,
  touch: navigator.maxTouchPoints > 0,
  ...stored,
  ...migrate(stored.unlock ?? 0, stored.completed),
} as {
  keys: string[][];
  unlock: number;
  completed: number[];
  best: number;
  volume: number;
  ambient: number;
  shake: number;
  sens: number;
  rumble: boolean;
  low: boolean;
  mute: boolean;
  size: number;
  touch: boolean;
};
export function save() {
  try {
    localStorage.setItem("bellota", JSON.stringify(cfg));
  } catch {
    console.warn("El navegador no permite guardar la partida");
  }
}
