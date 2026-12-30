import { boosts, timers } from "./boosts";
export const clamp = (v: number, l: number, h: number) =>
  Math.max(l, Math.min(v, h));
export function player(id: number) {
  return {
    id,
    x: 50,
    y: 212,
    dy: 0,
    d: 1,
    hp: 6,
    lives: 3,
    shield: 60,
    boost: timers(),
    flash: 0,
    cd: 0,
    fireHeld: false,
    recharge: 0,
    ride: -1,
    duck: false,
    moving: false,
    jumping: false,
    angle: 0,
    mount: 0,
    previousRide: -1,
    stride: 0,
    hurt: 0,
    land: 0,
  };
}
export type Player = ReturnType<typeof player>;
export function integrate(
  p: Player,
  inputs: boolean[],
  camera: number,
  platforms: { x: number; y: number; w: number }[],
) {
  const [left, right, up, down, jump] = inputs;
  const dx = Number(!!right) - Number(!!left);
  p.shield--;
  p.hurt--;
  p.cd--;
  p.recharge--;
  p.flash--;
  p.land--;
  p.mount--;
  for (const { id } of boosts) if (p.boost[id] > 0) p.boost[id]--;
  const pace = p.boost.speed ? 1.35 : 1;
  p.moving = !!dx;
  p.duck = !!down && !p.dy && p.ride < 0;
  if (dx) p.d = dx;
  const initialX = p.x;
  p.x = clamp(
    p.x + dx * pace * (p.duck ? 0.8 : p.ride === 2 ? 3.7 : 2.1),
    camera + 12,
    camera + 468,
  );
  if (jump && !p.jumping && !p.dy) {
    p.dy = p.boost.jump ? -9.25 : -7.65;
  }
  p.jumping = !!jump;
  const prev = p.y;
  p.y += p.dy += 0.34;
  if (p.ride === 3) {
    p.y = clamp(prev + pace * (down ? 2 : jump || up ? -2 : 0), 62, 212);
    p.dy = 0;
  } else {
    if (p.y < 76) {
      p.y = 76;
      p.dy = Math.max(0.01, p.dy);
    }
    let landed = false;
    for (const b of platforms)
      if (
        p.x > b.x - 6 &&
        p.x < b.x + b.w + 6 &&
        prev <= b.y &&
        p.y >= b.y &&
        !down
      ) {
        p.y = b.y;
        landed = true;
      }
    if (p.y >= 212 || landed) {
      if (p.dy > 2) p.land = 6;
      p.y = Math.min(212, p.y);
      p.dy = 0;
    }
  }

  if (p.dy) {
    p.land = 0;
    p.duck = false;
  }
  if (!p.moving) p.stride = 0;
  else if (!p.dy && !p.duck)
    p.stride = (p.stride + Math.abs(p.x - initialX)) % 40;
}
