import { scenery } from "./scenery";
import { gunners, gunnerAtlas } from "./barrage";
import {
  Application,
  Assets,
  Graphics,
  Texture,
  Rectangle,
  Sprite,
  Text,
} from "pixi.js";
import { bosses, carbine, vehicles } from "./catalog";
import {
  legsFrame,
  enemyPose,
  heroPose,
  vehiclePose,
  muzzle,
  heroBase,
  powerIcon,
} from "./animation";
import { boosts, boostFor, duration, firstBoost } from "./boosts";
import type { Game } from "./game";
import { activeEncounter } from "./encounters";
export async function renderer(host: HTMLElement, g: Game, reduced: boolean) {
  const app = new Application();
  // Mantén las coordenadas del mundo y adapta solo la densidad del lienzo.
  const scaleFor = (low: boolean) =>
    Math.min(
      low ? 2 : 4,
      Math.max(
        1,
        Math.ceil((host.clientWidth * window.devicePixelRatio) / 480),
      ),
    );
  let density = scaleFor(reduced);
  await app.init({
    resolution: density,
    width: 480,
    height: 270,
    autoStart: false,
    antialias: false,
    roundPixels: true,
  });
  const [sheet, bg, moves, decor, powers, heroes, frontier, shooters] =
    await Promise.all(
      [
        "atlas.png",
        "stage" + g.level.background + ".webp",
        "moves.png",
        "decor.png",
        "powers.png",
        "heroes.png",
        "frontier.png",
        "shooters.png",
      ].map((url) => Assets.load<Texture>(url)),
    );
  const frames = [
    sheet,
    moves,
    decor,
    powers,
    heroes,
    frontier,
    shooters,
  ].flatMap((tex) => {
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
  // El mismo paso o salto se mantiene al cambiar de dirección de tiro.
  function slice(frame: number, top: number, bottom: number) {
    const { source, frame: box } = frames[frame];
    frames.push(
      new Texture({
        source,
        frame: new Rectangle(box.x, box.y + top, 128, bottom - top),
      }),
    );
    return frames.length - 1;
  }
  const legs = Array.from({ length: 16 }, (_, i) =>
    slice(heroBase(i >> 3) + 4 + (i % 8), 74, 124),
  );
  const torsos = Array.from({ length: 8 }, (_, i) =>
    slice(heroBase(i >> 2) + 12 + (i % 4), 0, 78),
  );
  // Texturas compartidas por todos los proyectiles y destellos de la partida.
  function effect(shape: Graphics) {
    const texture = app.renderer.generateTexture({
      target: shape,
      resolution: 4,
    });
    shape.destroy();
    frames.push(texture);
    return frames.length - 1;
  }
  const tracer = effect(
    new Graphics().roundRect(0, 0, 16, 8, 4).fill(0xffffff),
  );
  const flash = effect(
    new Graphics()
      .poly([
        0, 8, 6, 5, 4, 0, 12, 5, 24, 3, 18, 8, 24, 13, 12, 11, 4, 16, 6, 11,
      ])
      .fill(0xff9822)
      .poly([0, 8, 8, 6, 7, 3, 18, 8, 7, 13, 8, 10])
      .fill(0xfff8b8),
  );
  host.replaceChildren(app.canvas);
  function resize() {
    const next = scaleFor(reduced);
    if (next === density) return;
    density = next;
    app.renderer.resize(480, 270, density);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  window.addEventListener("resize", resize);
  const sprites: Sprite[] = [],
    texts: Text[] = [];
  let n = 0,
    m = 0,
    worldY = 0;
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
    anchorY = 0.97,
  ) {
    const s = sprites[n++] ?? new Sprite();
    if (!s.parent) {
      sprites.push(s);
      app.stage.addChild(s);
    }
    s.texture = i === -1 ? bg : i === -2 ? Texture.WHITE : frames[i];
    s.anchor.set(0.5, anchorY);
    s.position.set(Math.round(x), Math.round(y - worldY));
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
    s.position.set(x, y - worldY);
    s.zIndex = 2000;
  }
  const terrain = scenery(g.level.zone, g.level.seed, frames);
  app.stage.sortableChildren = true;
  return {
    dispose: () => {
      terrain.dispose();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      frames[tracer].destroy(true);
      frames[flash].destroy(true);
      app.destroy(true, { children: true });
    },
    paint: (shake: number, low: boolean) => {
      if (low !== reduced) {
        reduced = low;
        resize();
      }
      n = m = 0;
      worldY = 0;
      const t = g.tick,
        c = g.cam,
        offset = Math.floor(c * 0.22 + (g.level.seed % 10) * 193) % 800;
      app.stage.x = g.shake > 0 ? Math.round(Math.sin(t * 7) * shake * 2) : 0;
      for (let j = 0; j < 2; j++)
        draw(
          -1,
          399 - offset + 800 * j,
          270 + Math.max(-24, Math.min(24, -g.camY * 0.06)),
          802,
          318,
          (Math.floor((c * 0.22 + (g.level.seed % 10) * 193) / 800) + j) % 2
            ? -1
            : 1,
        );

      const prop = 318 + 3 * (g.level.zone - 8);
      {
        const zone = g.level.zone;
        const main = zone >= 8 ? prop : 192 + zone;
        const small = zone >= 8 ? prop + 1 : 200 + zone;
        const accents = [197, 201, 200, 194, 206, 192, 204, 202, 199, 192, 206];
        const scroll = c * 0.63 + g.index * 113;
        for (
          let j = Math.floor(scroll / 248) - 1;
          j <= Math.floor(scroll / 248) + 2;
          j++
        ) {
          const x = 60 + j * 248 - scroll;
          const v = (j + g.level.seed + 12) % 6;
          const size = 84 + v * 9;
          draw(
            main,
            x,
            g.floor(c + x) - g.camY + 3,
            size,
            size,
            v % 2 ? 1 : -1,
            0xd1c4b8,
          );
          draw(
            small,
            x + 48 + v * 6,
            g.floor(c + x + 48 + v * 6) - g.camY + 3,
            48 + v * 3,
            48 + v * 3,
            1,
            0xc0ad9a,
          );
          if (!low && v !== 2)
            draw(
              accents[zone],
              x + 151,
              g.floor(c + x + 151) - g.camY + 3,
              v % 2 ? 63 : 42,
              v % 2 ? 63 : 42,
              1,
              0xd2c3ad,
            );
        }
      }
      const weather = g.level.weather;
      draw(
        -2,
        240,
        225,
        500,
        240,
        1,
        [0x151932, 0x54243a, 0x102349, 0x151135][weather],
        0,
        weather === 3 ? 0.56 : 0.39,
      );
      if (!low)
        for (let i = 0; i < 34; i++)
          draw(
            -2,
            (i * 133 + t * (weather === 2 ? 1.4 : 0.42)) % 480,
            (i * 71 + t * (weather === 2 ? 4 : 0.28)) % 212,
            weather === 2 ? 1 : 2,
            weather === 2 ? 9 : 2,
            1,
            [0xffef99, 0xff945d, 0xc0eaff, 0x8dffcd][weather],
            weather === 2 ? -0.32 : 0,
            0.45,
          );
      const camera = Math.round(c);
      worldY = Math.round(g.camY);
      // Continuous solid cliff faces; the top edge is exactly the collision
      // surface. Draw clipped tile columns, only the visible rows.
      const ground = g.ground.length
        ? g.ground
        : [{ x: Math.floor(camera / 128) * 128, y: 212, w: 640 }];
      for (const b of ground) {
        if (b.x + b.w < camera || b.x > camera + 480 || b.y - worldY > 270)
          continue;
        for (let x = b.x; x < b.x + b.w; x += 128) {
          const w = Math.min(128, b.x + b.w - x);
          if (x + w < camera || x > camera + 480) continue;
          const variant = (((Math.floor(x / 128) + g.level.seed) % 6) + 6) % 6;
          // Cache tile sizes, avoid stretching the walkable top detail.
          const tex = terrain.tile(Math.max(32, w), variant, true);
          const wallTex = terrain.tile(Math.max(32, w), variant, true, true);
          const y = b.y;
          if (y - worldY >= -58)
            draw(tex, x - camera + w / 2, y, w, 58, 1, 0xffffff, 0, 1, 0);
          // Texture rows underneath have no top edge (solid masonry).
          const start = Math.max(0, Math.floor((worldY - y - 58) / 58));
          for (let row = start; y + 58 + row * 58 - worldY < 270; row++)
            draw(
              wallTex,
              x - camera + w / 2,
              y + 58 + row * 58,
              w,
              58,
              1,
              0x9b8699,
              0,
              1,
              0,
            );
        }
      }
      for (const b of g.platforms) {
        if (b.x + b.w < camera || b.x > camera + 480) continue;
        const variant =
          (((Math.floor(b.x / 37) + b.y + g.level.seed) % 6) + 6) % 6;
        draw(
          terrain.tile(b.w, variant),
          b.x - camera + b.w / 2,
          b.y,
          b.w,
          28,
          1,
          0xffffff,
          0,
          1,
          0,
        );
      }
      const arena = activeEncounter(g.encounters);
      if (arena) {
        for (const edge of [arena.x, arena.end]) {
          const x = edge - c;
          draw(
            -2,
            x,
            arena.floor,
            7,
            Math.max(260, arena.floor - worldY + 20),
            1,
            0x401b2f,
            0,
            0.94,
          );
          for (let y = arena.floor - 10; y > worldY - 15; y -= 25)
            draw(-2, x, y, 23, 4, 1, 0xffb74b, 0, 0.9);
        }
      }
      for (const o of g.items)
        if (o.k >= 0 && o.x > c - 50 && o.x < c + 540) {
          if (o.k === 60) {
            label("?", o.x - c, o.y - 7, 8);
            continue;
          }
          if (boostFor(o.k)) {
            draw(
              powerIcon(o.k - firstBoost),
              o.x - c,
              o.y - 2 + Math.sin(t / 10) * 2,
              25,
            );
            continue;
          }
          const w = o.k < 15 ? 39 : o.k >= 24 && o.k < 28 ? 83 : 30;
          draw(
            o.k === 61 ? 46 : o.k + 16,
            o.x - c,
            o.y + (o.k >= 28 ? Math.sin(t / 10) * 3 : 0),
            w,
          );
        }
      for (const e of g.enemies) {
        const x = e.x - c;
        if (x < -70 || x > 550 || e.y - worldY > 420 || e.y - worldY < -100)
          continue;
        const pose = enemyPose(e, g.floor(e.x));
        if (e.dropping && !e.dead)
          draw(gunnerAtlas + gunners.length * 7, x, e.y - 30, 44, 40);
        draw(
          pose.frame,
          pose.x - c,
          pose.y,
          pose.size,
          pose.size,
          e.dir,
          e.hit > 0 && !e.dead
            ? 0xff6655
            : e.phase
              ? 0xffb2a1
              : e.elite
                ? 0xffb688
                : 0xffffff,
          0,
          pose.alpha,
        );
        if (!e.dead && e.turn > 0) label("FASE 2", x, e.y - 100, 9);
        else if (pose.warning)
          label(
            "!",
            x,
            pose.y - Math.min(pose.size, e.boss ? 120 : 49) - 6,
            13,
            0xff5322,
          );
        if (e.boss || e.mini) {
          const yy = worldY;
          worldY = 0;
          label(e.mini ? "MINIJEFE" : bosses[e.k - 16], 240, 243);
          const width = e.mini ? 124 : 200;
          const remaining = width * Math.max(0, e.hp / e.max);
          draw(-2, 240, 257, width + 2, 8, 1, 0x180f22);
          draw(-2, 240, 256, width, 6, 1, 0x612333);
          draw(
            -2,
            240 - (width - remaining) / 2,
            256,
            remaining,
            6,
            1,
            e.mini ? 0xffba39 : 0xff4132,
          );
          worldY = yy;
        }
      }
      for (const s of g.shots) {
        if (s.life <= 0) continue;
        const x = s.x - c;
        if (x < -20 || x > 500) continue;
        if (s.fx) {
          if (!low) draw(-2, x, s.y, 3, 3, 1, 0xff891c);
          continue;
        }
        const angle = Math.atan2(s.vy, s.vx);
        if (s.ammo >= 0) {
          const spear = s.ammo === 1;
          draw(
            gunnerAtlas + gunners.length * 6 + s.ammo,
            x,
            s.y,
            spear ? 27 : 13,
            spear ? 16 : 13,
            1,
            0xffffff,
            angle,
            1,
            0.5,
          );
          continue;
        }
        const length = s.hostile
          ? 8
          : s.blast
            ? 16
            : s.damage > carbine.damage
              ? 13
              : 10;
        const height = s.hostile || s.blast ? 7 : 4;
        const color = s.hostile ? 0xff3929 : s.blast ? 0x5fffea : 0xffbf18;
        const core = s.hostile ? 0xffebae : 0xffffe8;
        if (!low)
          draw(
            -2,
            x - s.vx * 0.85,
            s.y - s.vy * 0.85,
            length + 4,
            height - 1,
            1,
            color,
            angle,
            0.55,
            0.5,
          );
        draw(
          tracer,
          x,
          s.y,
          length + 2,
          height + 2,
          1,
          0x23162a,
          angle,
          1,
          0.5,
        );
        draw(tracer, x, s.y, length, height, 1, color, angle, 1, 0.5);
        draw(tracer, x, s.y, length - 4, height - 2, 1, core, angle, 1, 0.5);
      }
      for (const p of g.players) {
        const vehicle = vehiclePose(p);
        if (vehicle.visible && p.lives > 0)
          draw(
            vehicle.frame,
            vehicle.x - c,
            vehicle.y,
            82,
            82,
            p.d,
            0xffffff,
            0,
            vehicle.alpha,
          );
        if (p.flash > 0 && p.lives > 0 && p.mount <= 0 && p.hurt <= 0) {
          const tip = muzzle(p);
          const big = p.recharge > carbine.pulseDelay - 4 || p.boost.power > 0;
          draw(
            flash,
            p.x - c + p.d * tip.x,
            p.y - tip.y,
            big ? 19 : 13,
            big ? 13 : 9,
            p.d,
            0xffffff,
            p.angle * p.d,
            1,
            0.5,
          );
        }
        if (p.ride >= 0 && p.mount <= 0 && p.lives > 0) continue;
        const pose = heroPose(p, t);
        const alpha = p.shield > 0 && t % 6 < 3 && p.lives > 0 ? 0.6 : 1;
        const local = pose.frame - heroBase(p.id);
        if (local >= 12 && (p.dy || p.moving)) {
          const step = legsFrame(p) - heroBase(p.id) - 4;
          const waist = p.y - 18;
          const legHeight = p.dy ? [16, 14, 16, 18][step % 4] : 18;
          draw(
            legs[step + 8 * p.id],
            p.x - c + 3 * p.d,
            waist,
            46,
            legHeight,
            p.d,
            0xffffff,
            0,
            alpha,
            0,
          );
          draw(
            torsos[local - 12 + 4 * p.id],
            p.x - c,
            waist + 1,
            46,
            28,
            p.d,
            0xffffff,
            0,
            alpha,
            1,
          );
        } else
          draw(
            pose.frame,
            pose.x - c,
            pose.y,
            pose.size,
            pose.size,
            p.d,
            0xffffff,
            0,
            alpha,
          );
      }
      worldY = 0;
      if (!low) {
        const local =
          g.level.zone >= 8
            ? prop + 2
            : 200 + [0, 1, 2, 3, 6, 4, 0, 7][g.level.zone];
        const scroll = c * 1.24;
        const start = Math.floor(scroll / 184);
        for (let j = start; j < start + 4; j++) {
          const v = (j + g.level.seed) % 5;
          const size = 48 + v * 6;
          draw(
            [local, 200, local, 206, local][v],
            j * 184 + 38 + v * 14 - scroll,
            284,
            size,
            size,
            v % 2 ? 1 : -1,
            0x64596e,
          );
        }
      }

      draw(-2, 240, 33, 500, 35, 1, 0x101326, 0, 0.88);
      g.players.forEach((p, i) => {
        const x = i ? 343 : 2;
        draw(heroBase(p.id), x + 14, 31, 30);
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
          p.ride >= 0 ? vehicles[p.ride] : carbine.name,
          x + 32,
          26,
          6,
          0xffde55,
          false,
        );
        const ready = 1 - Math.max(0, p.recharge) / carbine.pulseDelay;
        label("PULSO", x + 86, 7, 5, ready === 1 ? 0x79ffff : 0xd9d3e2, false);
        draw(-2, x + 107, 28, 32, 4, 1, 0x44405d);
        draw(-2, x + 91 + 16 * ready, 28, 32 * ready, 4, 1, 0x56f7fc);
        let slot = 0,
          latest = duration - 55;
        let notice = "",
          noticeColor = 0;
        boosts.forEach(({ id, color, name }, index) => {
          const remaining = p.boost[id];
          if (!remaining) return;
          const bx = x + 15 + slot++ * 31;
          draw(-2, bx, 56, 28, 22, 1, 0x101326, 0, 0.82);
          draw(powerIcon(index), bx, 52, 16);
          draw(-2, bx, 55, (24 * remaining) / duration, 2, 1, color);
          if (remaining > latest) {
            notice = name;
            noticeColor = color;
            latest = remaining;
          }
        });
        if (notice) label(notice.toUpperCase(), x + 65, 65, 6, noticeColor);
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
