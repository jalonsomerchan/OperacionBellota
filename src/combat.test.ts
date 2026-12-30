import { afterEach, describe, expect, it, vi } from "vitest";
import { attack } from "./combat";
import { enemy, campaignProgress, survivalProgress } from "./ai";
import { carbine, levels } from "./catalog";
import { firstGunner } from "./barrage";
import { player } from "./physics";
import { clearInputs, defaults, pressKey, pressed, pressTouch, read, touch } from "./input";
import type { Game } from "./game";

function firing() {
  const p = player(0);
  const world = { shoot: vi.fn(), sound: vi.fn() };
  const tick = (held: boolean, tap = false) => {
    p.cd--;
    if (p.boost.rapid > 0) p.boost.rapid--;
    attack(world as unknown as Game, p, 0, false, false, held, false, tap);
  };
  return { p, world, tick };
}
afterEach(() => {
  clearInputs();
  vi.unstubAllGlobals();
});

describe("Bellotera semiautomática", () => {
  it("mantener Fuego solo dispara una vez, aunque se recupere la cadencia", () => {
    const { tick, world, p } = firing();
    for (let t = 0; t < 120; t++) tick(true);
    expect(world.shoot).toHaveBeenCalledTimes(1);
    expect(p.cd).toBeLessThan(0);
    tick(false);
    tick(true);
    expect(world.shoot).toHaveBeenCalledTimes(2);
    expect(world.shoot.mock.calls[0][4]).toBe(carbine.damage);
  });
  it("las pulsaciones rápidas respetan la cadencia y cada jugador es independiente", () => {
    const first = firing();
    const second = firing();
    for (let t = 0; t < 40; t++) first.tick(t % 2 === 0);
    expect(first.world.shoot).toHaveBeenCalledTimes(5);
    expect(second.world.shoot).not.toHaveBeenCalled();
    second.tick(true);
    expect(second.world.shoot).toHaveBeenCalledTimes(1);
  });
  it("solo el rayo mantiene el disparo continuo y al caducar vuelve a pulsación", () => {
    const { tick, world, p } = firing();
    p.boost.rapid = 17;
    for (let t = 0; t < 16; t++) tick(true);
    expect(world.shoot).toHaveBeenCalledTimes(4);
    for (let t = 0; t < 40; t++) tick(true);
    expect(world.shoot).toHaveBeenCalledTimes(4);
    tick(false);
    tick(true);
    expect(world.shoot).toHaveBeenCalledTimes(5);
  });
  it("una tecla y toque rápidos entre pasos se consumen una sola vez", () => {
    vi.stubGlobal("navigator", { getGamepads: () => [] });
    const { tick, world } = firing();
    pressKey("KeyJ");
    pressKey("KeyJ", true);
    pressed.delete("KeyJ");
    const simulate = () => {
      const a = read(defaults[0], 0, 0.38);
      tick(a[5], a[7]);
      return a;
    };
    expect(simulate().slice(5)).toEqual([false, false, true]);
    expect(simulate()[7]).toBe(false);
    expect(world.shoot).toHaveBeenCalledTimes(1);
    for (let n = 0; n < 8; n++) simulate();
    pressTouch(5);
    touch.delete(5);
    expect(simulate()[7]).toBe(true);
    expect(world.shoot).toHaveBeenCalledTimes(2);
  });
  it("Gamepad API: mantener X dispara una sola vez y soltar/repetir vuelve a disparar", () => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
    vi.stubGlobal("navigator", { getGamepads: () => [{ buttons, axes: [0, 0] }] });
    const { tick, world } = firing();
    const simulate = () => {
      const a = read(defaults[0], 0, 0.38);
      tick(a[5], a[7]);
    };
    buttons[2].pressed = true;
    for (let n = 0; n < 32; n++) simulate();
    expect(world.shoot).toHaveBeenCalledTimes(1);
    buttons[2].pressed = false;
    simulate();
    buttons[2].pressed = true;
    simulate();
    expect(world.shoot).toHaveBeenCalledTimes(2);
  });
  it("limpiar controles descarta pulsaciones pendientes de pausa o desenfoque", () => {
    vi.stubGlobal("navigator", { getGamepads: () => [] });
    pressKey("KeyJ");
    pressTouch(5);
    clearInputs();
    expect(read(defaults[0], 0, 0.38)[5]).toBe(false);
    expect(read(defaults[0], 0, 0.38)[7]).toBe(false);
  });
});

describe("resistencia creciente", () => {
  it("el nivel inicial conserva vida y progresan todos los arquetipos", () => {
    for (const [k, elite, boss, mini] of [
      [0, false, false, false],
      [1, false, false, false],
      [firstGunner, false, false, false],
      [7, true, false, false],
      [7, false, false, true],
      [16, false, true, false],
    ] as const) {
      const hp = (i: number) => enemy(k, 100, elite, boss, mini, campaignProgress(i)).hp;
      expect(hp(0)).toBe(enemy(k, 100, elite, boss, mini).hp);
      expect(hp(55)).toBeGreaterThan(hp(0));
      expect(hp(levels.length - 1)).toBeGreaterThan(hp(55));
      const last = enemy(k, 100, elite, boss, mini, campaignProgress(109));
      expect(last.hp).toBe(last.max);
      expect(last.hp).toBeLessThanOrEqual(Math.ceil(hp(0) * (boss ? 1.12 : mini ? 1.2 : elite ? 1.3 : 1.65)));
    }
  });
  it("oleadas escalan por oleada, independientemente de la arena, con límite razonable", () => {
    expect(survivalProgress(1)).toBe(0);
    expect(survivalProgress(12)).toBeGreaterThan(survivalProgress(3));
    expect(survivalProgress(99999)).toBe(1.6);
    const first = enemy(1, 200, false, false, false, survivalProgress(1));
    const late = enemy(1, 200, false, false, false, survivalProgress(99999));
    expect(late.hp).toBeGreaterThan(first.hp);
    expect(late.hp).toBeLessThanOrEqual(Math.ceil(first.hp * 2.04));
  });
});
