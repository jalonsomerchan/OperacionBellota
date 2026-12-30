import { firstGunner, formation, gunners } from "./barrage";
import { boostFor, drop, duration, timers } from "./boosts";
import { attack } from "./combat";
import { levels, kinds, enemyId, bosses } from "./catalog";
import {
  enemy,
  think,
  campaignProgress,
  survivalProgress,
  type Enemy,
} from "./ai";
import { clamp, player, integrate, type Player } from "./physics";
import { course, floorAt, type Ledge } from "./routes";
import {
  createEncounters,
  tickEncounter,
  activeEncounter,
  type Encounter,
} from "./encounters";
const pellet = () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  g: 0,
  damage: 0,
  life: 0,
  blast: false,
  hostile: false,
  fx: false,
  ammo: -1,
  bounces: 0,
});
export class Game {
  level = levels[0];
  index = 0;
  survival = false;
  diff = 1;
  tick = 0;
  cam = 0;
  camY = 0;
  minY = 76;
  maxY = 212;
  ground: Ledge[] = [];
  encounters: Encounter[] = [];
  floor(x: number) {
    return this.ground.length ? floorAt(this.ground, x) : 212;
  }
  score = 0;
  combo = 0;
  chain = 0;
  wave = 0;
  rest = 0;
  pending = 0;
  save = 0;
  secrets = 0;
  rideEnd = 0;
  flank = 565;
  ambush = 0;
  rescues = 0;
  shake = 0;
  result = "";
  message = "";
  timer = 0;
  players: Player[] = [];
  enemies: Enemy[] = [];
  shots = Array.from({ length: 360 }, pellet);
  items: { x: number; y: number; k: number }[] = [];
  platforms: { x: number; y: number; w: number }[] = [];
  sound = (_n: number) => {};
  makeEnemy(k: number, x: number, elite = false, boss = false, mini = false) {
    const e = enemy(
      k,
      x,
      elite,
      boss,
      mini,
      this.survival
        ? survivalProgress(this.wave)
        : campaignProgress(this.index),
    );
    e.y += this.floor(x) - 212;
    return e;
  }
  constructor(
    index: number,
    id: number,
    coop: boolean,
    survival: boolean,
    diff: number,
  ) {
    this.index = index;
    this.level = levels[index];
    const i = this.level.seed;
    this.survival = survival;
    this.diff = diff;
    this.players = [player(id)];
    if (coop) this.players.push({ ...player(1 - id), x: 85 });
    const { army, path, zone, length } = this.level;
    if (survival) {
      this.platforms = [
        { x: 38, y: 158, w: 102 },
        { x: 195, y: 112, w: 90 },
        { x: 340, y: 158, w: 102 },
      ];
      if (zone >= 8) {
        const layouts = [
          [
            [20, 166, 100],
            [142, 122, 82],
            [270, 122, 82],
            [370, 166, 90],
          ],
          [
            [32, 147, 120],
            [190, 88, 100],
            [328, 147, 120],
          ],
          [
            [18, 132, 90],
            [148, 166, 72],
            [260, 166, 72],
            [372, 132, 90],
          ],
        ];
        this.platforms = layouts[zone - 8].map(([x, y, w]) => ({ x, y, w }));
      }
      this.next();
      return;
    }
    const [garage, , secret, rescue] = this.level.events;
    this.rideEnd = 260 + garage * 160 + 1050 + (i % 3) * 160;
    this.ambush = 0; // Campaign reinforcements now come from the enclosed waves.
    this.flank = Infinity;
    this.items.push(
      { x: secret * 160 + 310, y: 212, k: 60 },
      { x: rescue * 160 + 230, y: 152, k: 14 },
    );
    this.platforms.push({ x: rescue * 160 + 180, y: 152, w: 110 });
    const [boxes, meds, bonuses] = this.level.supplies;
    Array.from(army).forEach((c, j) => {
      const x = 260 + j * 160,
        k = kinds.indexOf(c.toLowerCase()),
        h = Number(path[j] || 0);
      if (k >= 0)
        for (let l = 0; l < (k === 13 ? 3 : 1); l++)
          this.enemies.push(
            this.makeEnemy(enemyId(k), x + 55 * l, c !== c.toLowerCase()),
          );
      const squad = this.level.line[j] ?? formation(i, j);
      if (squad !== "a" && j < army.length - 1) {
        const high = squad === "h" && h > 0;
        const gunner = this.makeEnemy(
          firstGunner + zone,
          high ? x - 55 : x + 76,
        );
        if (high) gunner.y -= h * 30;
        else if (h >= 2 && (j + i) % 3 === 0) {
          const guard = this.makeEnemy(firstGunner + zone, x - 52);
          guard.y -= h * 30;
          this.enemies.push(guard);
        }
        this.enemies.push(gunner);
        if (squad === "d")
          this.enemies.push(this.makeEnemy(firstGunner + zone, x - 42));
      }
      if (h) {
        const y = 212 - h * 30;
        if (h >= 3) this.platforms.push({ x: x - 145, y: 152, w: 63 });
        this.platforms.push({ x: x - 80, y, w: 80 + 20 * (j % 3) });
        this.items.push({ x: x - 38, y, k: j % 6 === 2 ? 14 : 30 });
      }
      if (bonuses.includes(j))
        this.items.push({
          x: x - 90,
          y: 212,
          k: drop(bonuses.indexOf(j) + i),
        });
      if (boxes.includes(j)) this.items.push({ x, y: 212, k: 15 });
      if (meds.includes(j)) this.items.push({ x: x + 52, y: 212, k: 28 });
      if (j === garage) this.items.push({ x, y: 212, k: 24 + this.level.ride });
    });
    const layout = course(index, length, this.rideEnd);
    this.ground = layout.ground;
    this.minY = layout.minY - 120;
    this.maxY = layout.maxY;
    this.encounters = createEncounters(index, layout.sections);
    this.platforms = layout.ledges;
    // Keep the existing scenery, secret caches, supplies and regional roster.
    // Arena enemies are generated in waves, not duplicated in the initial line.
    const walls = this.ground.filter(
      (b, j) => j > 0 && Math.abs(b.y - this.ground[j - 1].y) > 80,
    );
    this.enemies = this.enemies.filter(
      (e) =>
        !this.encounters.some((r) => e.x >= r.x - 25 && e.x <= r.end + 25) &&
        !walls.some((w) => Math.abs(e.x - w.x) < 100),
    );
    // Steep climb and descent landings are traversal spaces, not cramped
    // combat arenas. The larger mandatory encounters supply the challenge.
    this.enemies.forEach((e) => {
      e.y = this.floor(e.x) - (e.air ? 92 : 0);
    });
    this.items = this.items.filter(
      (o) => o.k !== 15 || !walls.some((w) => Math.abs(o.x - w.x) < 105),
    );
    for (const o of this.items) {
      const f = this.floor(o.x);
      const support = this.platforms
        .filter((b) => o.x >= b.x + 8 && o.x <= b.x + b.w - 8 && b.y < f)
        .sort((a, b) => b.y - a.y)[0];
      o.y = o.y < 212 && support ? support.y : f;
    }
    // Crates remain optional breakables rather than impassable barriers at
    // the foot of a cliff; the mandatory challenge is the terrain itself.
    for (const room of this.encounters) {
      this.items = this.items.filter(
        (o) => !(o.x > room.x && o.x < room.end && o.k === 15),
      );
      this.items.push({ x: room.x + 48, y: room.floor, k: 28 });
      this.items.push({ x: room.x + 85, y: room.floor, k: drop((i + 2) % 4) });
      this.items.push({
        x: room.end + 35,
        y: this.floor(room.end + 35),
        k: 28,
      });
    }
    this.items.push({ x: length - 610, y: 212, k: 28 });
    if (this.level.final)
      this.items.push({ x: length - 570, y: 212, k: drop(3) });
    const guardian = this.level.final
      ? this.makeEnemy(16 + zone, length - 125, false, true)
      : this.makeEnemy(
          this.level.guard
            ? enemyId(kinds.indexOf(this.level.guard))
            : [1, 6, 12, 11, 10, 7, 3, 9, 28, 30, 32][zone],
          length - 125,
          true,
          false,
          true,
        );
    // Different arenas: aerial foes have a broad firing balcony; grounded
    // guardians have accessible low platforms for dodging and recovery.
    this.platforms = this.platforms.filter((b) => b.x + b.w < length - 485);
    const arenaY = guardian.air ? 145 : 164;
    this.platforms.push({ x: length - 405, y: arenaY, w: 132 });
    this.platforms.push({ x: length - 209, y: 172, w: 88 });
    this.items.push({ x: length - 423, y: 212, k: 28 });
    this.items.push({ x: length - 369, y: 212, k: drop(zone < 4 ? 1 : 2) });
    this.items.push({
      x: length - 304,
      y: guardian.air ? arenaY : 212,
      k: drop(zone === 0 ? 0 : 3),
    });
    if (guardian.air) this.items.push({ x: length - 265, y: 212, k: 28 });
    if (this.level.final && zone >= 8) {
      // The final three bosses are longer encounters, so their arenas offer
      // an extra recoverable cache rather than an arbitrary health cap.
      this.items.push({ x: length - 310, y: 212, k: 28 });
      this.items.push({ x: length - 240, y: 172, k: drop(3) });
    }
    for (const o of this.items)
      if (
        o.y < 212 &&
        o.x > length - 570 &&
        !this.platforms.some(
          (b) => b.y === o.y && o.x >= b.x && o.x <= b.x + b.w,
        )
      )
        o.y = 212;
    for (const e of this.enemies)
      if (
        !e.air &&
        e.y < 212 &&
        e.x > length - 570 &&
        !this.platforms.some(
          (b) => b.y === e.y && e.x >= b.x && e.x <= b.x + b.w,
        )
      )
        e.y = 212;
    this.enemies.push(guardian);
  }
  crates = 0;
  crateDrop() {
    return drop(this.level.seed + 2 + this.crates++);
  }
  say(s: string) {
    this.message = s;
    this.timer = 110;
  }
  next() {
    this.wave++;
    this.pending = Math.min(36, 4 + this.wave);
    this.say("OLEADA " + this.wave);
    if (this.wave % 5 === 0)
      this.enemies.push(
        this.makeEnemy(
          16 + ((this.wave / 5 - 1 + this.level.zone) % bosses.length),
          420,
          false,
          true,
        ),
      );
  }
  shoot(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    hostile = false,
    g = 0,
    blast = false,
    fx = false,
    ammo = -1,
  ) {
    const b = this.shots.find((b) => b.life <= 0);
    if (b)
      Object.assign(b, {
        x,
        y,
        vx,
        vy,
        damage,
        hostile,
        g,
        blast,
        fx,
        ammo,
        bounces: gunners[ammo]?.[4] === "bounce" ? 2 : 0,
        life: fx ? 18 : hostile ? 220 : 100,
      });
  }
  burst(x: number, y: number) {
    this.shake = 6;
    this.sound(1);
    for (let j = 0; j < 12; j++)
      this.shoot(
        x,
        y,
        Math.cos(j * 2.4) * 3,
        -Math.random() * 4,
        0,
        false,
        0.2,
        false,
        true,
      );
  }
  hurt(p: Player) {
    if (p.shield > 0 || p.lives <= 0) return;
    p.shield = 85;
    p.hurt = 7;
    this.sound(2);
    this.shake = 9;
    if (--p.hp <= 0 && --p.lives > 0) {
      p.hp = 6;
      const arena = activeEncounter(this.encounters);
      p.x = arena
        ? clamp(
            Math.max(arena.x + 35, this.cam + 35),
            arena.x + 15,
            arena.end - 20,
          )
        : Math.max(50, this.save);
      p.y = this.floor(p.x);
      p.shield = 130;
      p.hurt = 0;
      p.dy = 0;
      p.boost = timers();
      p.recharge = 0;
    }
  }
  move(p: Player, a: boolean[]) {
    const [left, right, up, down, jump, fire, pulse, fireTap] = a;
    const dx = Number(!!right) - Number(!!left);
    if (jump && !p.jumping && !p.dy && p.ride !== 3) this.sound(3);
    const arena = activeEncounter(this.encounters);
    integrate(
      p,
      a,
      this.cam,
      this.platforms,
      this.ground,
      this.minY,
      arena ? Math.max(this.cam + 12, arena.x + 15) : this.cam + 12,
      arena ? Math.min(this.cam + 468, arena.end - 15) : this.cam + 468,
    );
    for (const o of this.items)
      if (o.k === 15 && Math.abs(p.y - o.y) < 28 && Math.abs(p.x - o.x) < 24) {
        if (p.ride >= 0) {
          o.k = this.crateDrop();
          this.burst(o.x, o.y - 17);
        } else p.x = o.x + (p.x <= o.x ? -24 : 24);
      }
    if (p.ride >= 0 && p.x > this.rideEnd) {
      p.previousRide = p.ride;
      p.ride = -1;
      p.mount = 18;
      this.say("¡A PIE!");
    }
    attack(this, p, dx, up, down, fire, pulse, fireTap);
    for (const o of this.items)
      if (
        Math.abs(o.x - p.x) < 23 &&
        Math.abs(o.y - p.y) < 32 &&
        o.k !== 15 &&
        o.k !== 60 &&
        (o.k !== 28 || p.hp < 6) &&
        o.k >= 0
      ) {
        const k = o.k;
        if (k === 61) {
          this.secrets++;
          this.score += 1500;
          this.say("¡BELLOTA SECRETA! +1500");
        }
        const bonus = boostFor(k);
        if (bonus) {
          p.boost[bonus.id] = duration;
          if (bonus.id === "rapid") p.cd = Math.min(p.cd, 4);
        }
        if (k === 14) {
          this.rescues++;
          this.say("¡VECINO LIBRE! +500");
          this.score += 500;
        }
        if (k === 28) p.hp = 6;
        if (k >= 24 && k < 28) {
          for (const ally of this.players) {
            if (ally.lives <= 0) continue;
            ally.ride = k - 24;
            ally.mount = 18;
          }
        }
        this.score += 100;
        this.sound(4);
        o.k = -1;
      }
  }
  step(inputs: boolean[][]) {
    if (this.result) return;
    this.tick++;
    this.timer--;
    this.shake--;
    if (--this.chain <= 0) this.combo = 0;
    this.players.forEach((p, i) => {
      if (p.lives > 0) this.move(p, inputs[i] || []);
    });
    const live = this.players.filter((p) => p.lives > 0);
    if (!live.length) {
      this.result = "Fin de partida";
      return;
    }
    const lead = Math.max(...live.map((p) => p.x)),
      end = this.survival ? 480 : this.level.length;
    tickEncounter(this, live);
    const arena = activeEncounter(this.encounters);
    const focus = arena ? (arena.x + arena.end) / 2 - 240 : lead - 180;
    this.cam = clamp(focus, 0, end - 480);
    if (!this.survival) {
      const front = live.reduce((a, b) => (a.x > b.x ? a : b));
      const low = Math.max(...live.map((p) => p.y));
      const high = Math.min(...live.map((p) => p.y));
      const y = arena
        ? arena.floor - 195
        : low - high < 150
          ? (low + high) / 2 - 170
          : front.y - 170;
      const goal = clamp(y, this.minY - 25, this.maxY - 185);
      this.camY += (goal - this.camY) * 0.2;
    }
    live.forEach((p) => (p.x = Math.max(this.cam + 12, p.x)));
    if (!this.survival && !arena && lead >= this.flank && lead < end - 600) {
      const backup = this.makeEnemy(
        firstGunner + this.level.zone,
        this.cam + 12,
      );
      backup.delay = 76;
      backup.y = this.floor(backup.x);
      this.enemies.push(backup);
      for (let j = 0; j < 3 + this.diff; j++) {
        const runner = this.makeEnemy(
          firstGunner + this.level.zone,
          this.cam + 465 - 42 * j,
        );
        runner.delay = 60 - j * 7;
        runner.dropping = true;
        runner.y = this.floor(runner.x) - 190 - 38 * j;
        this.enemies.push(runner);
      }
      this.flank = lead + 780 + 100 * (this.level.seed % 3);
    }
    if (!arena && this.ambush && lead >= this.ambush) {
      this.say("¡EMBOSCADA!");
      for (let j = 0; j < 3; j++)
        this.enemies.push(
          this.makeEnemy(
            this.level.zone < 8
              ? (this.level.seed + 2 * j) % 14
              : enemyId(
                  14 + (this.level.zone - 8) * 2 + ((j + (this.tick % 2)) % 2),
                ),
            lead + (j === 0 ? -125 : 130 + j * 52),
          ),
        );
      const nextTrap = this.level.second ? this.level.second * 160 + 260 : 0;
      this.ambush = nextTrap > this.ambush ? nextTrap : 0;
    }
    if (
      !this.survival &&
      lead >= end - 610 &&
      this.save < end - 610 &&
      this.encounters.every((room) => room.complete) &&
      !arena
    ) {
      this.save = end - 610;
      this.say("PUNTO DE CONTROL");
    }
    if (
      this.survival &&
      this.pending &&
      this.enemies.length < 7 &&
      this.tick % 65 === 1
    ) {
      this.pending--;
      this.enemies.push(
        this.makeEnemy(
          this.pending % 3 === 0
            ? firstGunner + this.level.zone
            : enemyId(
                (this.wave * 3 + this.pending * 7 + this.level.zone) %
                  kinds.length,
              ),
          lead > 240 ? 18 : 462,
          this.wave > 3 && this.pending % 4 === 0,
        ),
      );
    }
    for (const e of this.enemies) {
      if (e.dead) {
        e.dead--;
        continue;
      }
      if (e.x > this.cam + 520 || e.x < this.cam - 60) continue;
      if (arena && e.encounterId < 0 && (e.x < arena.x || e.x > arena.end))
        continue;
      // Refuerzos llegan desde arriba, visibles y vulnerables al aterrizar.
      if (e.dropping && !this.survival) {
        const landing = this.floor(e.x) - (e.air ? 85 : 0);
        e.y = Math.min(landing, e.y + 3 + Math.min(e.time++, 22) * 0.18);
        if (e.y >= landing) {
          e.dropping = false;
          e.time = 0;
        }
        e.state = "walk";
        continue;
      }
      const oldX = e.x;
      const offset = this.floor(e.x) - 212;
      e.y -= offset;
      const target = live.reduce((p, q) =>
        Math.abs(p.x - e.x) < Math.abs(q.x - e.x) ? p : q,
      );
      e.hit--;
      const state = think(
        e,
        target.x,
        target.y - 20 - offset,
        this.diff +
          (this.survival ? Math.min(4, Math.floor(this.wave / 4)) : 0),
        (vx, vy, g) =>
          this.shoot(
            e.x,
            e.y + offset - (e.boss ? 45 : 20),
            vx,
            vy,
            1,
            true,
            g,
            false,
            false,
            e.k >= firstGunner ? e.k - firstGunner : -1,
          ),
      );
      e.state = state;
      if (
        !this.survival &&
        !e.boss &&
        Math.abs(this.floor(e.x) - this.floor(oldX)) > 35
      )
        e.x = oldX;
      if (arena && e.encounterId >= 0)
        e.x = clamp(e.x, arena.x + 18, arena.end - 18);
      e.y += this.floor(e.x) - 212;
      if (!this.survival && e.elite && e.x > end - 340)
        e.x = Math.max(end - 150, e.x);
      if (e.boss || this.survival)
        e.x = clamp(e.x, this.cam + 18, this.cam + 462);
      if (e.boss && !this.survival) e.x = Math.max(end - 365, e.x);
      if (e.time === 1 && e.boss) this.say("¡ALERTA! JEFE FINAL");
      for (const p of live)
        if (
          Math.abs(p.x - e.x) < (e.boss ? 39 : 19) &&
          p.y > e.y - (e.boss ? 82 : 36) &&
          p.y - 36 < e.y
        )
          this.hurt(p);
      if (e.k === 10)
        for (const o of this.items)
          if (o.k === 15 && Math.abs(o.x - e.x) < 20) {
            o.k = this.crateDrop();
            e.x -= e.dir * 45;
            this.burst(o.x, o.y);
          }
    }
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      s.life--;
      s.x += s.vx;
      s.y += s.vy += s.g;
      if (s.fx) continue;
      if (s.x < this.cam - 60 || s.x > this.cam + 540) {
        s.life = 0;
        continue;
      }
      if (s.y >= this.floor(s.x) + 2) {
        if (s.bounces > 0) {
          s.y = this.floor(s.x) - 3;
          s.vy = -2.65;
          s.bounces--;
        } else s.life = 0;
      }
      if (s.hostile) {
        for (const p of live)
          if (
            Math.abs(s.x - p.x) < 12 &&
            s.y > p.y - (p.duck ? 19 : 38) &&
            s.y < p.y
          ) {
            this.hurt(p);
            s.life = 0;
          }
        continue;
      }
      for (const o of this.items)
        if (
          (o.k === 15 || (o.k === 60 && s.blast)) &&
          Math.abs(s.x - o.x) < (o.k === 60 ? 65 : 17) &&
          Math.abs(s.y - o.y) < 52
        ) {
          o.k = o.k === 60 ? 61 : this.crateDrop();
          this.burst(o.x, o.y - 17);
          s.life = 0;
          break;
        }
      for (const e of this.enemies) {
        if (e.hp <= 0 || ((e.boss || e.mini) && !e.time)) continue;
        const r = e.boss ? 45 : 19;
        if (Math.abs(s.x - e.x) < r && Math.abs(s.y - e.y + r) < r + 6) {
          s.life = 0;
          if (!s.blast) {
            e.hp -= s.damage;
            e.hit = 5;
          }
          break;
        }
      }
      if (!s.life && s.blast) {
        this.burst(s.x, s.y);
        for (const e of this.enemies)
          if (
            (!(e.boss || e.mini) || e.time > 0) &&
            Math.hypot(s.x - e.x, s.y - e.y + 24) < 78
          ) {
            e.hp -= s.damage;
            e.hit = 6;
          }
      }
    }
    for (const e of this.enemies)
      if (e.hp <= 0 && !e.dead && e.time >= 0) {
        e.time = -1;
        e.dead = 22;
        this.burst(e.x, e.y - 25);
        this.score += (e.boss ? 5000 : 100) * Math.min(10, ++this.combo);
        this.chain = 120;
      }
    this.enemies = this.enemies.filter((e) => e.dead || e.hp > 0);
    if (this.survival && !this.pending && !this.enemies.length) {
      if (!this.rest) {
        this.rest = 255;
        this.items = [
          { x: 160, y: 212, k: 28 },
          { x: 260, y: 212, k: drop(this.wave) },
          { x: 320, y: 212, k: drop(this.wave + 2) },
        ];
        this.say("¡SUMINISTROS!");
      }
      if (!--this.rest) this.next();
    } else if (
      !this.survival &&
      this.encounters.every((room) => room.complete) &&
      lead > end - 36 &&
      !this.enemies.some((e) => e.boss || (e.x > end - 160 && e.elite))
    )
      this.result = "Misión cumplida";
  }
}
