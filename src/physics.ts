import { boosts, timers } from "./boosts";
import { floorAt, type Ledge } from "./routes";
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
  platforms: Ledge[],
  ground: Ledge[] = [],
  minY = 76,
  minX = camera + 12,
  maxX = camera + 468,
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
    minX,
    maxX,
  );
  if (jump && !p.jumping && !p.dy) {
    p.dy = p.boost.jump ? -9.25 : -7.65;
  }
  p.jumping = !!jump;
  const prev = p.y;
  // A higher terrain face is solid: the hero must jump onto it, not
  // merely walk through the wall. He may walk off a ledge and fall.
  const floor = (x: number) => (ground.length ? floorAt(ground, x) : 212);
  if (ground.length && p.y > floor(p.x) + 1) p.x = initialX;
  p.y += p.dy += 0.34;
  if (p.ride === 3) {
    p.y = clamp(
      prev + pace * (down ? 2 : jump || up ? -2 : 0),
      ground.length ? minY : 62,
      floor(p.x),
    );
    p.dy = 0;
  } else {
    if (p.y < minY) {
      p.y = minY;
      p.dy = Math.max(0.01, p.dy);
    }
    let landed = false;
    let landing = floor(p.x);
    for (const b of platforms)
      if (
        p.x > b.x - 6 &&
        p.x < b.x + b.w + 6 &&
        prev <= b.y &&
        p.y >= b.y &&
        !down
      ) {
        landing = Math.min(landing, b.y);
        landed = true;
      }
    if (p.y >= landing || landed) {
      if (p.dy > 2) p.land = 6;
      p.y = landing;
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
