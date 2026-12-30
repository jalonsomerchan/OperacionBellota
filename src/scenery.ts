import { Texture } from "pixi.js";

// Piedra, sombra, cara iluminada, borde y vegetación en el orden de catalog.zones.
const palettes = [
  "826352 493546 b98c68 ffda90 91ad51",
  "b57556 673e40 e5aa78 ffe3ac b49f50",
  "655960 362e42 988078 d5ec80 739641",
  "895560 472f48 c58276 ffd5cb ee8099",
  "67675e 303947 a09a73 ccf580 67aa55",
  "a66b47 563441 da9b61 ffd680 96a74d",
  "954e41 522e40 ce7950 ffc16e 889544",
  "795331 432b38 af783f ffe28a a9ba49",
  "575269 30283e 878298 ffcd58 e59935",
  "8c7068 48354b bf9780 ffe1a2 83b267",
  "477083 24364e 789eaa a6faff 4fbfaf",
];

export function scenery(zone: number, seed: number, frames: Texture[]) {
  const [stone, shade, light, edge, leaf] = palettes[zone]
    .split(" ")
    .map((s) => "#" + s);
  const wild = [2, 3, 4, 7, 8].includes(zone);
  const ink = "#201a30",
    wood = "#93512e",
    gold = "#ffb951";
  const cache = new Map<string, number>();
  function tile(width: number, variant: number, ground = false, wall = false) {
    const key = [width, variant, ground, wall].join("/");
    const old = cache.get(key);
    if (old !== undefined) return old;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = ground ? 58 : 28;
    const ctx = canvas.getContext("2d")!;
    let state = seed * 7159 + variant * 257 + width;
    function rand(n: number) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor((state / 4294967296) * n);
    }
    function box(x: number, y: number, w: number, h: number, color: string) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    function block(x: number, y: number, w: number, h: number) {
      box(x, y, w - 1, h - 1, shade);
      box(x + 1, y, w - 2, h - 3, stone);
      box(x + 1, y, w - 3, 1, light);
      box(x, y + 1, 1, h - 4, light);
      for (let j = 0; j < w / 5; j++)
        box(
          x + 2 + rand(w - 6),
          y + 1 + rand(h - 4),
          1 + rand(3),
          1,
          rand(3) ? shade : light,
        );
    }
    const kind = (variant + zone) % 3;
    if (ground) {
      box(0, 0, width, 58, ink);
      for (let y = 5; y < 58; y += 10) {
        for (let x = 0; x < width;) {
          const w = Math.min(width - x, 12 + rand(4) * 6);
          if (w >= 8) block(x, y, w, 10);
          x += w;
        }
      }
      if (!wall && kind === 0) {
        // Hueco abovedado con reja de hierro.
        const x = 24 + rand(width - 48);
        for (let j = 0; j < 5; j++) {
          box(x - 10 - j * 2, 11 + j * 2, 20 + j * 4, 42, light);
          box(x - 8 - j * 2, 13 + j * 2, 16 + j * 4, 42, shade);
        }
        for (let j = 0; j < 5; j++)
          box(x - 5 - j * 2, 16 + j * 2, 10 + j * 4, 40, ink);
        for (let j = -10; j <= 10; j += 5) {
          box(x + j, 19, 3, 34, shade);
          box(x + j, 20, 1, 24, stone);
        }
        box(x - 14, 28, 28, 2, stone);
      } else if (!wall && kind === 1) {
        for (const x of [9, width - 25]) {
          box(x, 5, 16, 50, ink);
          for (let y = 6; y < 52; y += 12) block(x + 1, y, 15, 12);
          block(x - 2, 5, 21, 8);
        }
      }
      const fade = ctx.createLinearGradient(0, 6, 0, 55);
      fade.addColorStop(0, "#17112733");
      fade.addColorStop(1, "#100e23fc");
      if (!wall) {
        ctx.fillStyle = fade;
        ctx.fillRect(0, 5, width, 53);
      }
    } else {
      const timber = kind === 1;
      const metal = kind === 2 && !wild;
      for (const x of [5, width - 17]) {
        for (let j = 0; j < 9; j++) {
          const left = x === 5 ? x : x + j;
          box(left, 11 + j, 12 - j, 1, ink);
          box(left + 1, 11 + j, 9 - j, 1, timber ? wood : shade);
        }
      }
      box(0, 0, width, 12, ink);
      box(2, 12, width - 4, 2, ink);
      if (timber) {
        box(1, 3, width - 2, 8, wood);
        for (let j = 0; j < width / 2; j++)
          box(
            2 + rand(width - 10),
            4 + rand(6),
            rand(7) + 1,
            1,
            rand(2) ? "#683432" : "#cc793d",
          );
        for (let x = 5; x < width; x += 19) {
          box(x, 2, 5, 10, ink);
          box(x + 1, 2, 3, 9, "#786875");
          box(x + 1, 5, 2, 2, gold);
        }
      } else if (metal) {
        box(1, 3, width - 2, 8, shade);
        for (let x = 4; x < width - 9; x += 10)
          for (let j = 0; j < 6; j++) box(x + 5 - j, 4 + j, 4, 1, gold);
        box(2, 11, width - 4, 1, light);
      } else {
        const count = Math.round(width / 16);
        for (let j = 0; j < count; j++) {
          const x = Math.floor((width * j) / count);
          block(x + 1, 3, Math.floor((width * (j + 1)) / count) - x - 1, 10);
        }
      }
    }
    if (!wall) {
      box(0, 0, width, 1, ink);
      box(0, 1, width, 2, edge);
      box(0, 3, width, 1, wild ? leaf : light);
      for (let x = 3; x < width; x += 7 + rand(12)) {
        box(x, 2, 1, 2, shade);
        if (wild || (ground && kind === 2)) {
          const len = rand(ground ? 22 : 8);
          for (let j = 0; j < len; j += 3) {
            const dx = x + (j % 2 ? 1 : -1);
            box(dx, 4 + j, 4, 4, shade);
            box(dx, 4 + j, 3, 2, leaf);
            box(dx, 4 + j, 1, 1, edge);
          }
        }
      }
    }
    const texture = Texture.from(canvas);
    texture.source.scaleMode = "nearest";
    const index = frames.push(texture) - 1;
    cache.set(key, index);
    return index;
  }
  return {
    tile,
    dispose() {
      for (const index of cache.values()) frames[index].destroy(true);
    },
  };
}
