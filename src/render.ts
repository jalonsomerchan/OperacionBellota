import { Application, Assets, Texture, Rectangle, Sprite, Text } from "pixi.js";
import { bosses, guns, vehicles, specs } from "./catalog";
import type { Game } from "./game";
export async function renderer(host: HTMLElement, g: Game) {
  const app = new Application();
  await app.init({
    width: 480,
    height: 270,
    autoStart: false,
    antialias: false,
    roundPixels: true,
  });
  const [sheet, bg, moves, actions, decor] = await Promise.all(
    [
      "atlas.png",
      "stage" + g.index + ".webp",
      "moves.png",
      "actions.png",
      "decor.png",
    ].map((url) => Assets.load<Texture>(url)),
  );
  const frames = [sheet, moves, actions, decor].flatMap((tex) => {
    tex.source.scaleMode = "nearest";
    return Array.from(
      { length: (tex.height / 128) * 8 },
      (_, i) =>
        new Texture({
          source: tex.source,
          frame: new Rectangle(
            (i % 8) * 128,
            Math.floor(i / 8) * 128,
            128,
            128,
          ),
        }),
    );
  });
  host.replaceChildren(app.canvas);
  const sprites: Sprite[] = [],
    texts: Text[] = [];
  let n = 0,
    m = 0;
  function draw(
    i: number,
    x: number,
    y: number,
    w: number,
    h = w,
    d = 1,
    tint = 0xffffff,
    angle = 0,
    alpha = 1,
  ) {
    const s = sprites[n++] ?? new Sprite();
    if (!s.parent) {
      sprites.push(s);
      app.stage.addChild(s);
    }
    s.texture = i === -1 ? bg : i === -2 ? Texture.WHITE : frames[i];
    s.anchor.set(0.5, 0.97);
    s.position.set(Math.round(x), Math.round(y));
    s.scale.set((w * d) / s.texture.width, h / s.texture.height);
    s.rotation = angle;
    s.tint = tint;
    s.visible = true;
    s.alpha = alpha;
    s.zIndex = n;
  }
  function label(
    value: string,
    x: number,
    y: number,
    size = 8,
    fill = 0xffdb44,
    center = true,
  ) {
    const s =
      texts[m++] ??
      new Text({
        style: {
          fontFamily: "Press Start 2P",
          stroke: { color: 0x15111f, width: 3 },
        },
      });
    if (!s.parent) {
      texts.push(s);
      app.stage.addChild(s);
    }
    s.visible = true;
    s.text = value;
    s.style.fontSize = size;
    s.style.fill = fill;
    s.anchor.set(center ? 0.5 : 0, 0.5);
    s.position.set(x, y);
    s.zIndex = 2000;
  }
  app.stage.sortableChildren = true;
  return {
    dispose: () => app.destroy(true, { children: true }),
    paint: (shake: number, low: boolean) => {
      n = m = 0;
      const t = g.tick,
        c = g.cam,
        offset = Math.floor(c * 0.22 + (g.index % 3) * 193) % 800;
      app.stage.x = g.shake > 0 ? Math.round(Math.sin(t * 7) * shake * 2) : 0;
      for (let j = 0; j < 2; j++)
        draw(
          -1,
          399 - offset + 800 * j,
          225,
          802,
          240,
          (Math.floor((c * 0.22 + (g.index % 3) * 193) / 800) + j) % 2 ? -1 : 1,
        );
      draw(-2, 240, 225, 500, 240, 1, 0x211838, 0, 0.18);
      if (!low) {
        for (let j = 0; j < 3; j++) {
          const x = 75 + j * 320 - ((c * 0.63 + g.index * 113) % 320);
          draw(208 + g.level.zone, x, 215, 119, 119, 1, 0xd1c4b8);
          draw(216 + g.level.zone, x + 120, 215, 52, 52, 1, 0xc0ad9a);
        }
      }
      if (!low)
        for (let i = 0; i < 34; i++)
          draw(
            -2,
            (i * 133 + t * 0.42) % 480,
            (i * 71 + t * 0.28) % 212,
            2,
            2,
            1,
            0xffef99,
            0,
            0.8,
          );
      draw(-2, 240, 276, 500, 66, 1, 0x292135);
      for (let x = -c % 112; x < 600; x += 112)
        for (let j = 0; j < 3; j++)
          draw(54, x, 236 + j * 21, 124, 145, 1, j === 0 ? 0xffffff : 0x514258);
      draw(-2, 240, 272, 510, 37, 1, 0x151327, 0, 0.68);
      for (const b of g.platforms)
        if (b.x > c - 140 && b.x < c + 490)
          draw(55, b.x - c + b.w / 2, b.y + 18, b.w * 1.1, 120);
      for (const o of g.items)
        if (o.k >= 0 && o.x > c - 50 && o.x < c + 540) {
          if (o.k === 60) {
            label("?", o.x - c, 205, 8);
            continue;
          }
          const w =
            o.k < 15 ? 39 : o.k >= 24 && o.k < 28 ? 83 : o.k > 40 ? 37 : 30;
          draw(
            o.k === 61 ? 46 : o.k > 40 ? 8 + o.k : o.k + 16,
            o.x - c,
            o.y + (o.k >= 28 ? Math.sin(t / 10) * 3 : 0),
            w,
          );
        }
      for (const e of g.enemies) {
        const x = e.x - c;
        if (x < -70 || x > 550) continue;
        const warn = e.state === "warn",
          attack = e.state === "attack";
        const frame = e.dead
          ? 5
          : e.hit > 0
            ? 4
            : warn
              ? 2
              : attack
                ? 3
                : e.state === "idle"
                  ? 0
                  : Math.floor(e.time / 12) % 2;
        const w =
          (e.boss ? Math.min(1, e.time / 34) : 1) *
          (e.boss ? 98 : e.k === 13 ? 26 : e.elite ? 56 : 44) *
          (e.dead ? e.dead / 22 : 1);
        draw(
          56 + (e.k >= 16 ? e.k - 2 : e.k) * 6 + frame,
          x,
          e.y,
          w,
          w + 2 * Math.sin(t * 0.2),
          e.dir,
          e.hit > 0
            ? 0xff6655
            : e.phase
              ? 0xffb2a1
              : e.elite
                ? 0xffb688
                : 0xffffff,
          e.dead ? e.dead * 0.24 : 0,
        );
        if (e.turn > 0) label("FASE 2", x, 52, 9);
        else if (warn) label("!", x, e.y - w - 6, 13, 0xff5322);
        if (e.boss) {
          label(bosses[e.k - 16], 240, 243);
          draw(-2, 240, 257, 200 * Math.max(0, e.hp / e.max), 6, 1, 0xff4132);
        }
      }
      for (const p of g.players) {
        const x = p.x - c,
          y = p.y,
          base = p.id * 4;
        const alt = 192 + p.id * 8;
        const a =
          p.lives <= 0
            ? alt + 3
            : p.shield > 78
              ? 10 + base
              : p.mount > 0
                ? alt + (p.ride >= 0 ? 5 : 6)
                : p.gd > 24
                  ? alt + 2
                  : p.swap > 4
                    ? alt + 7
                    : p.duck
                      ? 9 + base
                      : p.land > 0
                        ? alt + 1
                        : p.angle < -1.5 && p.cd > 0 && !p.dy && !p.moving
                          ? alt + 4
                          : p.dy > 0
                            ? alt
                            : p.dy < 0
                              ? 8 + base
                              : p.moving
                                ? base + (Math.floor(t / 6) % 4)
                                : base + 3;
        if (p.ride >= 0) draw(40 + p.ride, x, y, 82, 82, p.d);
        if (p.ride < 0 || p.mount > 0) {
          draw(
            a,
            x,
            y - (p.mount > 0 ? Math.sin((p.mount / 18) * Math.PI) * 46 : 0),
            46,
            46 + Math.sin(t / 9),
            p.d,
            0xffffff,
            0,
            p.shield > 0 && t % 6 < 3 ? 0.55 : 1,
          );
          if (p.lives > 0 && p.mount <= 0 && a !== alt + 7 && a !== alt + 4) {
            const w = [18, 34, 25, 36, 39, 36][p.gun];
            const angle = p.d * (p.angle - (p.swap > 0 ? 0.6 : 0));
            if (p.cd > 0 && p.cd >= specs[p.gun][0] - 2)
              draw(
                -2,
                x + p.d * (w + 5) * Math.cos(angle),
                y - (p.duck ? 9 : 20) + Math.sin(angle) * p.d * w,
                10,
                7,
                1,
                0xffcb43,
                angle,
              );
            draw(
              p.gd > 24 ? 47 : 48 + p.gun,
              x + p.d * (w * 0.42 + (p.cd > 8 ? 0 : 3)) * Math.cos(angle),
              y - (p.duck ? 8 : 17) + Math.sin(angle) * p.d * 13,
              w,
              w,
              p.d,
              0xffffff,
              angle,
            );
          }
        }
      }
      for (const s of g.shots)
        if (s.life > 0) {
          if (s.fx && low) continue;
          draw(
            -2,
            s.x,
            s.y,
            s.fx ? 3 : s.blast ? 10 : 6,
            s.hostile ? 6 : 3,
            1,
            s.hostile ? 0xff291b : s.fx ? 0xff891c : 0xfff366,
            Math.atan2(s.vy, s.vx),
          );
        }
      if (!low)
        for (let j = 0; j < 4; j++)
          draw(
            216 + [0, 1, 2, 3, 6, 4, 0, 7][g.level.zone],
            j * 208 + 35 - ((c * 1.24) % 208),
            292,
            65,
            65,
            1,
            0x64596e,
          );
      draw(-2, 240, 33, 500, 35, 1, 0x101326, 0, 0.88);
      g.players.forEach((p, i) => {
        const x = i ? 343 : 2;
        draw(p.id * 4 + 3, x + 14, 31, 30);
        label("P" + (i + 1) + " ×" + p.lives, x + 32, 7, 7, 0xffffff, false);
        for (let j = 0; j < 6; j++)
          draw(
            -2,
            x + 37 + j * 14,
            18,
            12,
            5,
            1,
            j < p.hp ? 0x65ef72 : 0x623648,
          );
        label(
          (p.ride >= 0
            ? vehicles[p.ride]
            : guns[p.gun] + " " + (p.gun ? p.ammo : "∞")) +
            " G" +
            p.gren,
          x + 32,
          26,
          6,
          0xffde55,
          false,
        );
      });
      label(String(g.score).padStart(8, "0"), 240, 10, 10);
      label(
        g.combo > 1
          ? "COMBO ×" + g.combo
          : g.survival
            ? "OLEADA " + g.wave
            : "MISIÓN " + (g.index + 1),
        240,
        25,
        7,
        0xffffff,
      );
      if (g.timer > 0 || t < 115)
        label(
          g.timer > 0 ? g.message : g.level.name.toUpperCase(),
          240,
          77,
          12,
        );
      for (let i = n; i < sprites.length; i++) sprites[i].visible = false;
      for (let i = m; i < texts.length; i++) texts[i].visible = false;
      app.render();
    },
  };
}
