import type { Avatar } from "@/lib/items";
import { PILL_H } from "./draw";
import { RAD, type Game } from "./engine";
import { sfx } from "./fx";
import { H, W } from "./maps";
import { newFighter, type Atk, type Fighter, type MatchResult, type Scenario } from "./types";
import { GUN_KINDS, WEAPON_KINDS, WEAPONS, usesOf, type WeaponKind } from "./weapons";

const COIN_PER_KILL = 3;
const TRAIN_WARN = 3;
const TRAIN_LEN = 780;
const TRAIN_SPEED = 1500;

interface TrainState {
  t: number;
  dir: 1 | -1;
  hit: Set<string>;
  horn: boolean;
}

interface BombState {
  ph: "wait" | "count" | "play" | "over";
  hold: string;
  fuse: number;
  alive: string[];
  cd: number;
  winner: string;
  winnerName: string;
  round: number;
}

const ZOMBIE_C1 = ["#7ddc5a", "#5fb04a", "#8fbf6a", "#a0d468", "#6fcf7a", "#9acd5a"];
const ZOMBIE_C2 = ["#d9d9c3", "#b8c9a0", "#e6e0c2", "#c9d6b2"];
const ZOMBIE_CLOTHES = ["none", "tshirt", "hoodie", "stripes", "overalls", "labcoat", "none", "jersey"];

function zombieAvatar(n: number): Avatar {
  return {
    color1: ZOMBIE_C1[n % ZOMBIE_C1.length],
    color2: ZOMBIE_C2[(n * 7) % ZOMBIE_C2.length],
    face: "zombie",
    clothes: ZOMBIE_CLOTHES[(n * 5) % ZOMBIE_CLOTHES.length],
    accessory: "none",
  };
}

function idNum(id: string) {
  return parseInt(id.replace(/\D/g, ""), 10) || 0;
}

export class Scenarios {
  kind: Scenario;
  online: boolean;
  hostId = "";
  roster = new Map<string, { name: string; avatar: Avatar; ts: number }>();
  private humans = new Map<string, Fighter>();
  private wasHost = false;
  /* зомби */
  private zseq = 1;
  private zspawn = 2.5;
  private kills = 0;
  private coins = 0;
  private elapsed = 0;
  private over = false;
  private overT = 0;
  private trainCd = 16 + Math.random() * 8;
  private train: TrainState | null = null;
  private snapT = 0;
  /* бомба */
  bs: BombState = { ph: "wait", hold: "", fuse: 0, alive: [], cd: 0, winner: "", winnerName: "", round: 0 };
  private bsT = 0;
  private lastPass = -10;

  constructor(private g: Game, kind: Scenario) {
    this.kind = kind;
    this.online = g.opts.mode === "online";
    if (!this.online) this.hostId = g.me.id;
  }

  isHost() {
    return !this.online || this.hostId === this.g.me.id;
  }

  start() {
    const g = this.g;
    const m = g.map;
    g.phase = "fight";
    const x = this.kind === "zombie" ? 600 + Math.random() * 80 : m.spawnL + Math.random() * (m.spawnR - m.spawnL);
    g.resetFighter(g.me, x, 1);
    this.wasHost = this.isHost();
    if (this.kind === "zombie") g.banner = "";
  }

  itemKinds(): WeaponKind[] {
    if (this.kind === "bomb") return [];
    return [...WEAPON_KINDS, ...GUN_KINDS, ...GUN_KINDS];
  }

  /* ---------- вспомогательное ---------- */

  private zombies() {
    return this.g.fs.filter((f) => f.team === "z" && !f.dead);
  }

  private humanList() {
    return this.g.fs.filter((f) => f.team === "p");
  }

  private humansAlive() {
    return this.g.fs.filter((f) => f.team === "p" && !f.dead && !f.spec);
  }

  foes(f: Fighter): Fighter[] {
    if (this.kind === "zombie") return f.team === "z" ? this.humansAlive() : this.zombies();
    return this.humansAlive().filter((o) => o !== f);
  }

  private send(ev: string, data: unknown) {
    if (this.online) this.g.opts.net?.send(ev, data);
  }

  private posOf(id: string): { x: number; y: number } | null {
    const f = id === this.g.me.id ? this.g.me : this.humans.get(id);
    return f ? { x: f.x, y: f.y } : null;
  }

  private nearestAlive(x: number, exclude: string): string {
    let best = "";
    let bd = Infinity;
    for (const id of this.bs.alive) {
      if (id === exclude) continue;
      const p = this.posOf(id);
      const d = p ? Math.abs(p.x - x) : 9999;
      if (d < bd) {
        bd = d;
        best = id;
      }
    }
    return best;
  }

  /* ---------- удары и выстрелы ---------- */

  melee(f: Fighter, a: Atk) {
    const g = this.g;
    if (this.kind === "zombie") {
      if (f.team === "z") {
        // зомби (симулирует хост) кусает людей
        if (!g.me.dead) g.applyHit(g.me, a);
        this.send("atk", a);
      } else {
        this.send("atk", a);
        if (this.isHost()) this.hitZombies(a, f);
      }
      return;
    }
    // бомба: удар сообщаем всем, цели применяют его к себе сами
    this.send("atk", a);
  }

  private hitZombies(a: Atk, by: Fighter | null) {
    const g = this.g;
    for (const z of this.zombies()) {
      const res = g.applyHit(z, a);
      if (res.r === "hit" && by === g.me) g.me.stats.damage += res.dmg;
    }
  }

  fire(f: Fighter, kind: WeaponKind) {
    const g = this.g;
    const st = WEAPONS[kind];
    const gs = st.gun!;
    const dir = f.facing;
    const x0 = f.x + dir * 34;
    const y0 = f.y - 42;
    const spreads: number[] = [];
    for (let i = 0; i < gs.pellets; i++) spreads.push((Math.random() - 0.5) * 2 * gs.spread);
    f.vx -= dir * (kind === "shotgun" ? 180 : 40);
    this.shoot(f.id, x0, y0, dir, kind, spreads);
    if (f === g.me) this.send("shot", { from: f.id, x: x0, y: y0, f: dir, k: kind, s: spreads });
  }

  /** трассировка пуль (применяет урон только хост) */
  private shoot(fromId: string, x0: number, y0: number, dir: number, kind: WeaponKind, spreads: number[]) {
    const g = this.g;
    const st = WEAPONS[kind];
    sfx("shot");
    g.shake = Math.max(g.shake, 2.5);
    g.fx.sparks(x0 + dir * 16, y0, "#ffe27a", 4);
    const apply = this.isHost();
    const zs = this.zombies();
    for (const s of spreads) {
      let hit: Fighter | null = null;
      let hd = st.range;
      for (const z of zs) {
        const dxz = (z.x - x0) * dir;
        if (dxz < -8 || dxz > hd) continue;
        const yAt = y0 + s * Math.max(0, dxz);
        const top = z.y - (z.rag > 0 ? RAD * 2 : PILL_H) + 2;
        if (yAt >= top && yAt <= z.y - 2) {
          hit = z;
          hd = Math.max(0, dxz);
        }
      }
      const ex = hit ? x0 + dir * hd : x0 + dir * st.range;
      const ey = y0 + s * (hit ? hd : st.range);
      g.fx.tracer(x0, y0, Math.max(g.map.minX - 20, Math.min(g.map.maxX + 20, ex)), ey);
      if (hit && apply) {
        const by = fromId === g.me.id ? g.me : this.humans.get(fromId) ?? null;
        this.damageZombie(hit, st.dmg, dir as 1 | -1, st.kb / Math.sqrt(st.gun?.pellets ?? 1), st.stun, fromId);
        if (by === g.me) g.me.stats.damage += st.dmg;
      }
    }
    const shooter = fromId === g.me.id ? g.me : this.humans.get(fromId);
    if (shooter) shooter.kick = 1;
  }

  private damageZombie(z: Fighter, dmg: number, dir: 1 | -1, kb: number, stun: number, from: string) {
    const g = this.g;
    if (z.dead) return;
    z.hp -= dmg;
    z.stun = Math.max(z.stun, stun);
    z.hurt = 0.22;
    z.vx += dir * kb;
    z.lastHit = from;
    g.hitFx(z, dir, dmg);
    if (z.hp <= 0) {
      z.hp = 0;
      g.die(z, { vx: dir * Math.max(kb, 260), vy: -260 });
    }
  }

  /* ---------- смерть ---------- */

  onDeath(f: Fighter) {
    const g = this.g;
    if (f.team === "z") {
      f.deadT = 0;
      const by = f.lastHit;
      if (by && !by.startsWith("z")) {
        if (by === g.me.id) this.award();
        else this.send("zkill", { by });
      }
      return;
    }
    if (this.kind === "bomb" && f === g.me) {
      if (this.isHost()) this.playerDied(g.me.id);
      else this.send("pd", { id: g.me.id });
    }
  }

  private award() {
    const g = this.g;
    this.kills++;
    this.coins += COIN_PER_KILL;
    g.me.stats.kills++;
    g.addText(g.me.x, g.me.y - 120, `+${COIN_PER_KILL}`, "#ffd23f");
    sfx("pick");
  }

  /* ---------- сеть ---------- */

  handleNet(ev: string, d: Record<string, unknown>) {
    const g = this.g;
    const n = (k: string) => Number(d[k] ?? 0);
    switch (ev) {
      case "roster":
        this.onRoster((d.list as { id: string; name: string; avatar: Avatar; ts: number }[]) || []);
        break;
      case "ps": {
        const id = String(d.id);
        if (id === g.me.id || !this.roster.has(id)) break;
        const f = this.ensureHuman(id);
        if (f) g.applyState(f, d);
        break;
      }
      case "bye": {
        const id = String(d.id);
        this.removeHuman(id);
        break;
      }
      case "atk": {
        const a = d as unknown as Atk;
        const from = String(a.from ?? "");
        if (this.kind === "zombie") {
          if (from.startsWith("z")) {
            if (!g.me.dead && !g.me.spec) g.applyHit(g.me, a);
          } else if (this.isHost()) {
            this.hitZombies(a, null);
            const f = this.humans.get(from);
            if (f) f.attackT = Math.max(f.attackT, 0.1);
          }
        } else if (!g.me.dead && !g.me.spec) {
          const res = g.applyHit(g.me, a);
          if (res.r === "hit" && this.bs.ph === "play" && this.bs.hold === from) {
            if (this.isHost()) this.passBomb(from, g.me.id);
            else this.send("pass", { from, to: g.me.id });
          }
        }
        break;
      }
      case "shot": {
        const f = this.humans.get(String(d.from));
        if (f) f.kick = 1;
        this.shoot(String(d.from), n("x"), n("y"), n("f") >= 0 ? 1 : -1, d.k as WeaponKind, (d.s as number[]) || [0]);
        break;
      }
      case "zs":
        this.onZombieSnap((d.z as unknown[][]) || []);
        break;
      case "zkill":
        if (String(d.by) === g.me.id) this.award();
        break;
      case "train":
        if (!this.train) this.startTrain(n("dir") >= 0 ? 1 : -1);
        break;
      case "bs":
        this.onBombState(d);
        break;
      case "bstart":
        this.onBombStart(d);
        break;
      case "boom":
        this.applyBoom(String(d.id));
        break;
      case "pd":
        if (this.isHost()) this.playerDied(String(d.id));
        break;
      case "pass":
        if (this.isHost()) this.passBomb(String(d.from), String(d.to));
        break;
    }
  }

  private ensureHuman(id: string): Fighter | null {
    let f = this.humans.get(id);
    if (!f) {
      const r = this.roster.get(id);
      f = newFighter({ id, name: r?.name ?? "Игрок", avatar: r?.avatar ?? this.g.me.avatar }, true);
      f.spec = true;
      this.humans.set(id, f);
      this.g.fs.push(f);
    }
    return f;
  }

  private removeHuman(id: string) {
    const f = this.humans.get(id);
    if (!f) return;
    this.humans.delete(id);
    this.g.fs = this.g.fs.filter((x) => x !== f);
  }

  private onRoster(list: { id: string; name: string; avatar: Avatar; ts: number }[]) {
    const g = this.g;
    this.roster = new Map(list.map((p) => [p.id, { name: p.name, avatar: p.avatar, ts: p.ts }]));
    const sorted = list.slice().sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
    this.hostId = sorted[0]?.id ?? g.me.id;
    for (const p of list) if (p.id !== g.me.id) this.ensureHuman(p.id);
    for (const id of Array.from(this.humans.keys())) if (!this.roster.has(id)) this.removeHuman(id);
    const host = this.isHost();
    if (host && !this.wasHost) {
      // стали хостом: берём на себя управление зомби
      for (const z of g.fs) if (z.team === "z") z.remote = false;
      for (const z of g.fs) if (z.team === "z") this.zseq = Math.max(this.zseq, idNum(z.id) + 1);
    }
    this.wasHost = host;
  }

  /* ---------- обновление ---------- */

  update(dt: number) {
    const g = this.g;
    if (this.kind === "zombie") this.updateZombie(dt);
    else this.updateBomb(dt);
    // метка бомбы на бойцах
    for (const f of g.fs) f.bomb = this.kind === "bomb" && this.bs.ph === "play" && this.bs.hold === f.id && !f.dead ? Math.max(0.1, this.bs.fuse) : 0;
    g.me.spd = this.kind === "bomb" && g.me.bomb > 0 ? 1.1 : 1;
  }

  /* --- зомби --- */

  private updateZombie(dt: number) {
    const g = this.g;
    if (!this.over) this.elapsed += dt;
    this.updateTrain(dt);

    if (this.isHost()) {
      const humans = Math.max(1, this.humansAlive().length);
      this.zspawn -= dt;
      if (this.zspawn <= 0) {
        this.zspawn = (Math.max(0.9, 3.2 - this.elapsed / 45) * (0.8 + Math.random() * 0.4)) / (1 + (humans - 1) * 0.5);
        const cap = Math.min(20, 7 + Math.floor(this.elapsed / 25)) + (humans - 1) * 3;
        if (this.zombies().length < cap && !this.over) this.spawnZombie();
      }
      for (const z of g.fs) {
        if (z.team !== "z") continue;
        if (z.dead) {
          z.deadT += dt;
          continue;
        }
        this.aiZombie(z);
      }
      g.fs = g.fs.filter((f) => !(f.team === "z" && f.dead && f.deadT > 3.5));
      this.snapT += dt;
      if (this.online && this.snapT >= 0.066) {
        this.snapT = 0;
        const r = (v: number) => Math.round(v * 10) / 10;
        const list = g.fs
          .filter((f) => f.team === "z")
          .map((z) => [z.id, r(z.x), r(z.y), Math.round(z.vx), Math.round(z.vy), z.facing, Math.round(z.hp), r(z.attackT), Math.round(z.rot * 100) / 100, (z.dead ? 1 : 0) | (z.rag > 0 ? 2 : 0) | (z.split ? 4 : 0), r(z.hurt)]);
        this.send("zs", { z: list });
      }
    }

    // конец игры: все игроки мертвы
    if (!this.over && this.humansAlive().length === 0 && g.me.dead) {
      this.over = true;
      this.overT = 0;
      g.banner = "Вы погибли";
    }
    if (this.over) {
      this.overT += dt;
      if (this.overT > 3.2) this.endGame();
    }
  }

  private endGame() {
    const g = this.g;
    if (g.ended) return;
    g.ended = true;
    if (this.online) this.send("bye", { id: g.me.id });
    const r = this.result(false);
    g.stop();
    g.opts.onEnd(r);
  }

  private spawnZombie() {
    const g = this.g;
    const m = g.map;
    const side = Math.random() < 0.5 ? -1 : 1;
    const id = "z" + this.zseq++;
    const z = newFighter({ id, name: "Зомби", avatar: zombieAvatar(idNum(id)) }, false);
    z.team = "z";
    z.hp = 45 + Math.min(40, this.elapsed / 3);
    z.spd = 0.3 + Math.random() * 0.22 + Math.min(0.12, this.elapsed / 600);
    z.x = z.tx = side < 0 ? m.minX + 4 : m.maxX - 4;
    z.y = z.ty = m.spawnY - 2;
    z.facing = (side < 0 ? 1 : -1) as 1 | -1;
    g.fs.push(z);
  }

  private aiZombie(z: Fighter) {
    const g = this.g;
    z.stamina = 100;
    const inp = z.input;
    inp.left = inp.right = false;
    if (z.stun > 0 || z.rag > 0 || z.stuck) return;
    let t: Fighter | null = null;
    let bd = Infinity;
    for (const h of this.humansAlive()) {
      const d = Math.abs(h.x - z.x) + Math.abs(h.y - z.y) * 0.6;
      if (d < bd) {
        bd = d;
        t = h;
      }
    }
    if (!t) return;
    const dx = t.x - z.x;
    const dy = t.y - z.y;
    const dir = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > 30) {
      inp.right = dir > 0;
      inp.left = dir < 0;
    }
    if (z.onGround) {
      const ahead = g.groundAt(z.x + dir * 40, z.y, 12);
      if (!ahead && dy <= 20 && Math.abs(dx) > 30) {
        const far = g.groundAt(z.x + dir * 170, z.y, 100);
        if (far && far.y <= z.y + 70 && far.y >= z.y - 110) inp.jumpP = true;
        else inp.left = inp.right = false;
      }
      if (dy < -70 && Math.abs(dx) < 240 && Math.random() < 0.04) inp.jumpP = true;
    }
    if (Math.abs(dx) < 46 && Math.abs(dy) < 70 && z.attackCd <= 0 && z.attackT <= 0) inp.attackP = true;
  }

  private onZombieSnap(list: unknown[][]) {
    const g = this.g;
    if (this.isHost()) return;
    const seen = new Set<string>();
    for (const e of list) {
      const id = String(e[0]);
      seen.add(id);
      let z = g.fs.find((f) => f.id === id);
      const flags = Number(e[9]);
      if (!z) {
        z = newFighter({ id, name: "Зомби", avatar: zombieAvatar(idNum(id)) }, true);
        z.team = "z";
        z.x = z.tx = Number(e[1]);
        z.y = z.ty = Number(e[2]);
        z.attackDur = 0.5;
        g.fs.push(z);
      }
      this.zseq = Math.max(this.zseq, idNum(id) + 1);
      const hp = Number(e[6]);
      if (hp < z.hp - 0.5 && !z.dead) g.remoteHurt(z, z.hp - hp);
      z.tx = Number(e[1]);
      z.ty = Number(e[2]);
      z.vx = Number(e[3]);
      z.vy = Number(e[4]);
      z.facing = Number(e[5]) >= 0 ? 1 : -1;
      z.hp = hp;
      z.attackT = Number(e[7]);
      z.trot = Number(e[8]);
      z.dead = (flags & 1) !== 0;
      z.rag = flags & 2 ? 1 : 0;
      if (flags & 4 && !z.split) g.spawnHalves(z, 600);
      z.split = (flags & 4) !== 0;
      z.hurt = Number(e[10]);
      z.onGround = Math.abs(z.vy) < 5;
      if (Math.abs(z.tx - z.x) > 300 || Math.abs(z.ty - z.y) > 300) {
        z.x = z.tx;
        z.y = z.ty;
      }
    }
    g.fs = g.fs.filter((f) => f.team !== "z" || seen.has(f.id));
  }

  /* --- поезд --- */

  private startTrain(dir: 1 | -1) {
    this.train = { t: 0, dir, hit: new Set(), horn: false };
  }

  private trainLeft(tr: TrainState) {
    const s = Math.max(0, tr.t - TRAIN_WARN);
    return tr.dir > 0 ? -TRAIN_LEN + TRAIN_SPEED * s : W - TRAIN_SPEED * s;
  }

  private updateTrain(dt: number) {
    const g = this.g;
    const top = g.map.trainTop;
    if (!g.map.train || top === undefined) return;
    if (!this.train) {
      if (this.isHost() && !this.over) {
        this.trainCd -= dt;
        if (this.trainCd <= 0) {
          this.trainCd = 26 + Math.random() * 16;
          const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
          this.startTrain(dir);
          this.send("train", { dir });
        }
      }
      return;
    }
    const tr = this.train;
    tr.t += dt;
    if (!tr.horn) {
      tr.horn = true;
      sfx("horn");
    }
    if (tr.t >= TRAIN_WARN) {
      const left = this.trainLeft(tr);
      for (const f of g.fs) {
        if (f.dead || f.spec || f.remote || tr.hit.has(f.id) || f.stuck) continue;
        if (f.team === "z" && !this.isHost()) continue;
        if (f.y > top + 6 && f.x > left - 8 && f.x < left + TRAIN_LEN + 8) {
          tr.hit.add(f.id);
          this.trainHit(f, tr.dir);
        }
      }
      if ((tr.dir > 0 && left > W + 20) || (tr.dir < 0 && left < -TRAIN_LEN - 20)) this.train = null;
    }
  }

  private trainHit(f: Fighter, dir: 1 | -1) {
    const g = this.g;
    sfx("hit");
    g.shake = 14;
    f.hp -= 55;
    f.hurt = 0.3;
    g.addText(f.x, f.y - 100, "Сбит поездом!", "#ff6b6b");
    g.bleed(f, dir, 55);
    g.fx.sparks(f.x, f.y - 40, "#ffe27a", 12);
    if (f.hp <= 0) {
      f.hp = 0;
      g.die(f, { vx: dir * 1400, vy: -520 });
    } else g.startRagdoll(f, dir * 1400, -520, 2);
    f.lastHit = "";
  }

  /* --- бомба --- */

  private presentIds() {
    return [this.g.me.id, ...Array.from(this.humans.keys())];
  }

  private syncBomb() {
    this.bsT = 0;
    this.send("bs", { ...this.bs });
  }

  private updateBomb(dt: number) {
    const g = this.g;
    const bs = this.bs;
    // наблюдатель: пришёл посреди раунда
    g.me.spec = (bs.ph === "play" || bs.ph === "over") && !bs.alive.includes(g.me.id) && !g.me.dead && bs.round > 0;
    if (bs.ph === "play") bs.fuse -= dt;
    if (!this.isHost()) return;

    const ids = this.presentIds();
    if (bs.ph === "wait") {
      if (ids.length >= 2) {
        bs.ph = "count";
        bs.cd = 5;
        this.syncBomb();
      }
    } else if (bs.ph === "count") {
      if (ids.length < 2) {
        bs.ph = "wait";
        this.syncBomb();
      } else {
        bs.cd -= dt;
        if (bs.cd <= 0) this.startBombRound(ids);
      }
    } else if (bs.ph === "play") {
      const before = bs.alive.length;
      const gone = bs.alive.filter((id) => !ids.includes(id));
      if (gone.length) {
        for (const id of gone) this.playerDied(id);
      } else if (bs.alive.length !== before) this.syncBomb();
      if (bs.ph === "play" && bs.fuse <= 0) this.explode(bs.hold);
    } else if (bs.ph === "over") {
      bs.cd -= dt;
      if (bs.cd <= 0) {
        bs.ph = ids.length >= 2 ? "count" : "wait";
        bs.cd = 4;
        g.banner = "";
        this.syncBomb();
      }
    }
    this.bsT += dt;
    if (this.bsT > 0.3) this.syncBomb();
  }

  private startBombRound(ids: string[]) {
    const g = this.g;
    const m = g.map;
    const alive = ids.slice();
    const span = m.maxX - m.minX - 160;
    const slots = alive.map((_, i) => m.minX + 80 + ((i + 0.5) * span) / alive.length);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    const spawn: Record<string, number> = {};
    alive.forEach((id, i) => (spawn[id] = slots[i]));
    const hold = alive[Math.floor(Math.random() * alive.length)];
    const data = { alive, hold, fuse: 14, round: this.bs.round + 1, spawn };
    this.send("bstart", data);
    this.onBombStart(data as unknown as Record<string, unknown>);
  }

  private onBombStart(d: Record<string, unknown>) {
    const g = this.g;
    const alive = (d.alive as string[]) || [];
    const spawn = (d.spawn as Record<string, number>) || {};
    this.bs = { ph: "play", hold: String(d.hold), fuse: Number(d.fuse), alive, cd: 0, winner: "", winnerName: "", round: Number(d.round) };
    g.halves = [];
    g.items = [];
    const x = spawn[g.me.id] ?? g.map.spawnL;
    g.resetFighter(g.me, x, x < W / 2 ? 1 : -1);
    g.me.spec = !alive.includes(g.me.id);
    g.banner = "";
    for (const f of this.humans.values()) {
      f.dead = false;
      f.split = false;
      f.stuck = false;
      f.rag = 0;
      f.rot = f.trot = 0;
    }
    this.lastPass = -10;
  }

  private onBombState(d: Record<string, unknown>) {
    if (this.isHost()) return;
    const g = this.g;
    const prev = this.bs.ph;
    const bs = this.bs;
    bs.ph = d.ph as BombState["ph"];
    bs.hold = String(d.hold ?? "");
    bs.fuse = Number(d.fuse ?? 0);
    bs.alive = (d.alive as string[]) || [];
    bs.cd = Number(d.cd ?? 0);
    bs.winner = String(d.winner ?? "");
    bs.winnerName = String(d.winnerName ?? "");
    bs.round = Number(d.round ?? 0);
    if (bs.ph === "over" && prev !== "over") this.onRoundOver();
    if (bs.ph !== "over" && prev === "over") g.banner = "";
  }

  private onRoundOver() {
    const g = this.g;
    const bs = this.bs;
    g.banner = bs.winner ? `Победитель: ${bs.winnerName}` : "Никто не выжил";
    if (bs.winner === g.me.id) g.me.stats.roundsWon++;
  }

  private passBomb(from: string, to: string) {
    const bs = this.bs;
    const now = this.g.time;
    if (bs.ph !== "play" || bs.hold !== from || !bs.alive.includes(to) || to === from || now - this.lastPass < 0.9) return;
    this.lastPass = now;
    bs.hold = to;
    bs.fuse = Math.max(bs.fuse, 3);
    this.syncBomb();
  }

  private playerDied(id: string) {
    const bs = this.bs;
    if (bs.ph !== "play" || !bs.alive.includes(id)) return;
    const p = this.posOf(id);
    bs.alive = bs.alive.filter((x) => x !== id);
    if (bs.alive.length <= 1) {
      this.endBombRound();
      return;
    }
    if (bs.hold === id) {
      bs.hold = this.nearestAlive(p?.x ?? 640, id);
      bs.fuse = Math.max(bs.fuse, 5);
    }
    this.syncBomb();
  }

  private explode(id: string) {
    const bs = this.bs;
    const p = this.posOf(id);
    this.send("boom", { id });
    bs.alive = bs.alive.filter((x) => x !== id);
    this.applyBoom(id);
    if (bs.alive.length <= 1) {
      this.endBombRound();
      return;
    }
    // бомбу получает ближайший к взорвавшемуся игрок
    bs.hold = this.nearestAlive(p?.x ?? 640, id);
    bs.fuse = 10;
    this.syncBomb();
  }

  private endBombRound() {
    const bs = this.bs;
    bs.ph = "over";
    bs.cd = 4;
    bs.winner = bs.alive[0] ?? "";
    const w = bs.winner ? (bs.winner === this.g.me.id ? this.g.me : this.humans.get(bs.winner)) : null;
    bs.winnerName = w?.name ?? "";
    this.onRoundOver();
    this.syncBomb();
  }

  private applyBoom(id: string) {
    const g = this.g;
    const f = id === g.me.id ? g.me : this.humans.get(id);
    if (!f) return;
    g.explosion(f.x, f.y - 40);
    if (f === g.me && !g.me.dead && !g.me.spec) {
      g.me.hp = 0;
      g.me.vx = (Math.random() < 0.5 ? -1 : 1) * 500;
      g.me.vy = -700;
      g.splitFighter(g.me, 1300);
    }
  }

  /* ---------- результат ---------- */

  result(quit: boolean): MatchResult {
    const g = this.g;
    const coins = this.kind === "zombie" ? this.coins : 0;
    return {
      won: false,
      forfeit: false,
      quit,
      myWins: g.me.stats.roundsWon,
      oppWins: 0,
      stats: { ...g.me.stats },
      coins: { damage: 0, movement: 0, speed: 0, parry: 0, bonus: 0, total: coins },
      mapName: g.map.name,
      scenario: this.kind,
      kills: this.kills,
      time: Math.round(this.elapsed),
    };
  }

  /* ---------- отрисовка ---------- */

  drawFront(c: CanvasRenderingContext2D) {
    const g = this.g;
    if (this.train) this.drawTrain(c, this.train);
    if (this.kind === "bomb" && this.bs.ph === "play") {
      const f = this.humanList().find((x) => x.id === this.bs.hold);
      if (f && !f.dead && !f.spec) {
        c.textAlign = "center";
        c.font = "bold 18px 'Trebuchet MS', sans-serif";
        c.lineWidth = 4;
        c.strokeStyle = "rgba(0,0,0,.8)";
        const txt = `БОМБА ${Math.max(0, this.bs.fuse).toFixed(1)}`;
        c.strokeText(txt, f.x, f.y - PILL_H - 40);
        c.fillStyle = Math.sin(g.time * 14) > 0 ? "#ff5a4d" : "#ffd23f";
        c.fillText(txt, f.x, f.y - PILL_H - 40);
      }
    }
  }

  private drawTrain(c: CanvasRenderingContext2D, tr: TrainState) {
    const g = this.g;
    const top = g.map.trainTop ?? 490;
    if (tr.t < TRAIN_WARN) {
      // предупреждение: мигающий сигнал у тоннеля
      const on = Math.floor(tr.t * 6) % 2 === 0;
      const x = tr.dir > 0 ? 40 : W - 40;
      c.fillStyle = on ? "#ff3b3b" : "#5a1a1a";
      c.beginPath();
      c.arc(x, top - 40, 14, 0, Math.PI * 2);
      c.fill();
      if (on && g.q !== "low") {
        const gr = c.createRadialGradient(x, top - 40, 2, x, top - 40, 90);
        gr.addColorStop(0, "rgba(255,60,60,.55)");
        gr.addColorStop(1, "rgba(255,60,60,0)");
        c.fillStyle = gr;
        c.fillRect(x - 90, top - 130, 180, 180);
      }
      return;
    }
    const left = this.trainLeft(tr);
    const cars = 3;
    const cw = TRAIN_LEN / cars - 6;
    for (let i = 0; i < cars; i++) {
      const x = left + i * (TRAIN_LEN / cars);
      const bg = c.createLinearGradient(0, top, 0, 604);
      bg.addColorStop(0, "#5b7fb5");
      bg.addColorStop(1, "#2f4a77");
      c.fillStyle = bg;
      c.beginPath();
      c.roundRect(x, top, cw, 108, 10);
      c.fill();
      c.fillStyle = "#e9eef7";
      c.fillRect(x, top + 62, cw, 8);
      c.fillStyle = "#ffd23f";
      c.fillRect(x, top + 72, cw, 4);
      for (let w = 0; w < 4; w++) {
        c.fillStyle = "#ffeaa0";
        c.beginPath();
        c.roundRect(x + 18 + w * ((cw - 36) / 4), top + 14, (cw - 36) / 4 - 14, 34, 5);
        c.fill();
      }
      c.fillStyle = "#1a1c24";
      for (const wx of [x + 30, x + cw - 40]) {
        c.beginPath();
        c.arc(wx, 598, 10, 0, Math.PI * 2);
        c.fill();
      }
    }
    // фара
    const hx = tr.dir > 0 ? left + TRAIN_LEN - 8 : left + 2;
    c.fillStyle = "#fffbe0";
    c.fillRect(hx - 3, top + 80, 10, 14);
    if (g.q !== "low") {
      const gr = c.createRadialGradient(hx, top + 86, 2, hx, top + 86, 120);
      gr.addColorStop(0, "rgba(255,250,200,.5)");
      gr.addColorStop(1, "rgba(255,250,200,0)");
      c.fillStyle = gr;
      c.fillRect(hx - 120, top - 34, 240, 240);
    }
  }

  drawHud(c: CanvasRenderingContext2D) {
    const g = this.g;
    const me = g.me;
    const text = (s: string, x: number, y: number, size: number, color = "#fff", align: CanvasTextAlign = "left") => {
      c.textAlign = align;
      c.font = `bold ${size}px 'Trebuchet MS', sans-serif`;
      c.lineWidth = Math.max(3, size / 5);
      c.strokeStyle = "rgba(0,0,0,.7)";
      c.strokeText(s, x, y);
      c.fillStyle = color;
      c.fillText(s, x, y);
    };
    const bar = (x: number, y: number, w: number, pct: number, color: string, h = 20) => {
      c.fillStyle = "rgba(0,0,0,.55)";
      c.fillRect(x - 3, y - 3, w + 6, h + 6);
      c.fillStyle = color;
      c.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), h);
      c.fillStyle = "rgba(255,255,255,.25)";
      c.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), Math.min(6, h / 3));
    };
    // я
    text(me.name, 30, 24, 20);
    const hp = me.hp / 100;
    bar(30, 32, 360, hp, hp > 0.5 ? "#5fe36b" : hp > 0.25 ? "#ffcf3f" : "#ff4d4d");
    c.fillStyle = "rgba(0,0,0,.55)";
    c.fillRect(27, 58, 260, 14);
    c.fillStyle = g.lowSt > 0 && Math.floor(g.time * 12) % 2 ? "#ff4d4d" : "#4dc3ff";
    c.fillRect(30, 61, 254 * Math.max(0, me.stamina / 100), 8);
    if (me.weapon) {
      const w = WEAPONS[me.weapon.kind];
      text(`${w.name}  ${me.weapon.uses}/${usesOf(me.weapon.kind)}`, 30, 96, 16, "#ffe27a");
    }

    if (this.kind === "zombie") {
      const t = Math.floor(this.elapsed);
      text(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, W / 2 - 20, 44, 38, "#fff", "center");
      text(`Убито: ${this.kills}    Монеты: +${this.coins}`, W / 2 - 20, 76, 18, "#ffe27a", "center");
      // союзники
      let i = 0;
      for (const h of this.humanList()) {
        if (h === me || h.spec) continue;
        const y = 24 + i * 34;
        text(h.name, W - 110, y, 14, "#ffd0d0", "right");
        bar(W - 330, y + 4, 200, h.hp / 100, "#5fe36b", 8);
        i++;
        if (i >= 3) break;
      }
      if (this.train && this.train.t < TRAIN_WARN && Math.floor(g.time * 5) % 2 === 0) text("⚠ Поезд приближается!", W / 2, 130, 30, "#ff6b6b", "center");
      if (me.dead && !this.over) text("Вы погибли. Союзники ещё сражаются...", W / 2, H / 2 - 40, 30, "#fff", "center");
      if (g.banner) text(g.banner, W / 2, H / 2 - 40, 64, "#fff", "center");
      if (this.elapsed < 4 && !me.dead) text("Выживайте! Убивайте зомби - получайте монеты", W / 2, H / 2 - 120, 24, "#cfd3f0", "center");
      return;
    }

    // бомба
    const bs = this.bs;
    const n = this.presentIds().length;
    if (bs.ph === "wait") text(`Ожидание игроков (${n}/2)...`, W / 2, 60, 30, "#fff", "center");
    else if (bs.ph === "count") text(`Раунд начнётся через ${Math.max(0, Math.ceil(bs.cd))}`, W / 2, 60, 30, "#fff", "center");
    else if (bs.ph === "play") {
      const hold = this.humanList().find((f) => f.id === bs.hold);
      text(Math.max(0, bs.fuse).toFixed(1), W / 2 - 20, 56, 44, bs.fuse < 4 ? "#ff6b6b" : "#fff", "center");
      text(`Игроков в живых: ${bs.alive.length}   Бомба у: ${hold?.name ?? "..."}`, W / 2 - 20, 82, 16, "rgba(255,255,255,.85)", "center");
      if (bs.hold === me.id && !me.dead) text("У ВАС БОМБА! Ударьте кого-нибудь!", W / 2, 130, 28, Math.floor(g.time * 6) % 2 ? "#ff5a4d" : "#ffd23f", "center");
      if (me.spec) text("Вы наблюдаете за раундом", W / 2, H - 80, 26, "#cfd3f0", "center");
      else if (me.dead) text("Вы выбыли и наблюдаете за раундом", W / 2, H - 80, 26, "#cfd3f0", "center");
    }
    if (g.banner) text(g.banner, W / 2, H / 2 - 40, 56, "#fff", "center");
    text(`Побед: ${me.stats.roundsWon}`, W - 110, 24, 18, "#ffe27a", "right");
  }
}
