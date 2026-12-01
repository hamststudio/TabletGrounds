import { drawGun, drawPill, drawWeapon, PILL_H, setGfx } from "./draw";
import { drawGlass, GLASS_L, GLASS_R, H, MAPS, renderMapBackground, SPIKE_REACH, W, type MapDef, type MapId } from "./maps";
import { BITE, FIST, isGun, usesOf, WEAPON_KINDS, WEAPONS, type WeaponKind, type WeaponStats } from "./weapons";
import { Bot, type Difficulty } from "./bot";
import { Fx, sfx } from "./fx";
import { Scenarios } from "./scenario";
import {
  newFighter,
  newInput,
  type Atk,
  type AtkKind,
  type CoinBreakdown,
  type Fighter,
  type Half,
  type HitRes,
  type Input,
  type MatchResult,
  type NetLink,
  type PlayerInfo,
  type Quality,
  type StuckPose,
  type Scenario,
  type Stats,
} from "./types";

export { newInput };
export type { CoinBreakdown, Fighter, Input, MatchResult, NetLink, PlayerInfo, Quality, Scenario, Stats, Difficulty };

export interface EngineOpts {
  mapId: MapId;
  mode: "bot" | "online";
  scenario?: Scenario;
  me: PlayerInfo;
  opp: PlayerInfo;
  difficulty: Difficulty;
  blood: boolean;
  graphics: Quality;
  host: boolean;
  net?: NetLink;
  onEnd: (r: MatchResult) => void;
}

/* ---------- Константы ---------- */

const NOINPUT: Input = newInput();
const STEP = 1 / 60;
export const G = 1900;
export const MOVE = 290;
const JUMP_V = 640;
const JUMP_COST = 16;
const AIR_COST = 14;
const WALL_COST = 12;
const SLIDE_COST = 26;
const SLIDE_T = 0.45;
const SLIDE_SPEED = 600;
const PARRY_WINDOW = 0.2;
const ROUND_TIME = 90;
const BREAK_SPEED = 380;
const WALL_SLIDE_V = 120;
const SLIDE_STATS: WeaponStats = { name: "Скольжение", dmg: 6, range: 40, dur: 0, cd: 0, kb: 320, stun: 0.22 };
export const HALF_W = 22;
export const RAD = 22; // радиус «шара» рэгдолла
const IMPACT_MIN = 480; // скорость, с которой удар о поверхность в рэгдолле наносит урон
const SPLIT_SPEED = 1150; // скорость, при которой таблетка разламывается

export function statsOf(k: AtkKind): WeaponStats {
  if (k === "fist") return FIST;
  if (k === "bite") return BITE;
  if (k === "slide") return SLIDE_STATS;
  return WEAPONS[k];
}

/* ---------- Игра ---------- */

type Phase = "countdown" | "fight" | "roundEnd" | "matchEnd";

export class Game {
  input: Input = newInput();
  map: MapDef;
  me: Fighter;
  opp: Fighter;
  fs: Fighter[] = [];
  fx: Fx;
  q: Quality;
  scn: Scenarios | null = null;
  time = 0;
  phase: Phase = "countdown";
  banner = "";
  items: { id: number; kind: WeaponKind; x: number; y: number; vy: number; age: number }[] = [];
  itemSeq = 1;
  glassBroken = { left: false, right: false };
  halves: Half[] = [];
  ended = false;
  lowSt = 0;
  roundTime = 0;
  private ctx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement;
  private rs: number;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private tick = 0;
  private phaseT = 3.2;
  private round = 1;
  private myWins = 0;
  private oppWins = 0;
  private matchOver = false;
  private spawnTimer = 3;
  shake = 0;
  private bot: Bot | null = null;
  private finishedResult: MatchResult | null = null;
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, public opts: EngineOpts) {
    this.q = opts.graphics;
    setGfx(this.q);
    this.rs = this.q === "low" ? 0.62 : 1;
    canvas.width = Math.round(W * this.rs);
    canvas.height = Math.round(H * this.rs);
    this.ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    this.map = MAPS[opts.mapId];
    this.bg = document.createElement("canvas");
    this.bg.width = W;
    this.bg.height = H;
    renderMapBackground(this.bg.getContext("2d") as CanvasRenderingContext2D, this.map, this.q);
    this.fx = new Fx(this.q);
    this.me = newFighter(opts.me, false);
    this.me.input = this.input;
    this.opp = newFighter(opts.opp, opts.mode === "online" && !opts.scenario);
    if (opts.scenario) {
      this.opp.dead = true;
      this.opp.spec = true;
      this.fs = [this.me];
      this.scn = new Scenarios(this, opts.scenario);
      this.scn.start();
    } else {
      this.fs = [this.me, this.opp];
      if (opts.mode === "bot") this.bot = new Bot(this, opts.difficulty);
      this.resetRound();
    }
    this.attachKeys();
  }

  get noDamage() {
    return this.scn?.kind === "bomb";
  }

  /* --- управление --- */

  private attachKeys() {
    const map: Record<string, keyof Input | "slide" | "jump"> = {
      KeyA: "left",
      ArrowLeft: "left",
      KeyD: "right",
      ArrowRight: "right",
      KeyW: "jump",
      ArrowUp: "jump",
      Space: "jump",
      KeyS: "slide",
      ArrowDown: "slide",
      ShiftLeft: "slide",
      ShiftRight: "slide",
      KeyJ: "attack",
      KeyZ: "attack",
      KeyK: "block",
      KeyX: "block",
    };
    const down = (e: KeyboardEvent) => {
      const a = map[e.code];
      if (!a) return;
      e.preventDefault();
      if (e.repeat) return;
      if (a === "jump") this.input.jumpP = true;
      else if (a === "slide") this.input.slideP = true;
      else if (a === "attack") {
        this.input.attack = true;
        this.input.attackP = true;
      } else this.input[a] = true;
    };
    const up = (e: KeyboardEvent) => {
      const a = map[e.code];
      if (!a) return;
      if (a === "jump" || a === "slide") return;
      this.input[a] = false;
    };
    const pd = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (e.button === 0) {
        this.input.attack = true;
        this.input.attackP = true;
      } else if (e.button === 2) this.input.block = true;
    };
    const pu = (e: PointerEvent) => {
      if (e.button === 0) this.input.attack = false;
      else if (e.button === 2) this.input.block = false;
    };
    const cm = (e: Event) => e.preventDefault();
    const blur = () => {
      this.input.left = this.input.right = this.input.block = this.input.attack = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    this.canvas.addEventListener("pointerdown", pd);
    window.addEventListener("pointerup", pu);
    this.canvas.addEventListener("contextmenu", cm);
    this.cleanup.push(() => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      this.canvas.removeEventListener("pointerdown", pd);
      window.removeEventListener("pointerup", pu);
      this.canvas.removeEventListener("contextmenu", cm);
    });
  }

  start() {
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.cleanup.forEach((c) => c());
    this.cleanup = [];
  }

  /** выход игрока из матча */
  quit() {
    if (this.ended) return;
    this.ended = true;
    if (this.opts.mode === "online") this.opts.net?.send(this.scn ? "bye" : "left", { id: this.me.id });
    const r = this.scn ? this.scn.result(true) : this.buildResult(false, false, true);
    this.stop();
    this.opts.onEnd(r);
  }

  private loop = (now: number) => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 6) {
      this.update(STEP);
      this.acc -= STEP;
      n++;
    }
    if (n >= 6) this.acc = 0;
    this.render();
    if (!this.ended) this.raf = requestAnimationFrame(this.loop);
  };

  /* --- раунды (арена) --- */

  resetFighter(f: Fighter, x: number, face: 1 | -1) {
    const m = this.map;
    f.x = f.tx = x;
    f.y = f.ty = m.spawnY - 2;
    f.vx = f.vy = 0;
    f.facing = face;
    f.hp = 100;
    f.stamina = 100;
    f.onGround = false;
    f.airJumps = 1;
    f.slideT = f.attackT = f.attackCd = f.blockT = f.blockCd = f.stun = f.hurt = f.invuln = f.slideCd = 0;
    f.blocking = false;
    f.weapon = null;
    f.dead = false;
    f.hitDone = true;
    f.rag = f.rot = f.trot = f.vrot = f.impactCd = f.kick = f.bomb = f.wallT = 0;
    f.split = false;
    f.stuck = false;
    f.spk = null;
    f.wall = 0;
    f.wallSlide = false;
  }

  private resetRound() {
    const m = this.map;
    const meLeft = this.opts.mode === "bot" || this.opts.host;
    this.resetFighter(this.me, meLeft ? m.spawnL : m.spawnR, meLeft ? 1 : -1);
    this.resetFighter(this.opp, meLeft ? m.spawnR : m.spawnL, meLeft ? -1 : 1);
    this.items = [];
    this.halves = [];
    this.spawnTimer = 3;
    this.roundTime = 0;
    this.phase = "countdown";
    this.phaseT = 3.2;
    this.banner = "";
  }

  private endRound(winner: "me" | "opp" | "draw") {
    if (this.phase !== "fight") return;
    this.phase = "roundEnd";
    this.phaseT = 2.8;
    if (winner === "me") {
      this.myWins++;
      this.me.stats.roundsWon++;
      this.me.stats.speedBonus += Math.max(0, 60 - this.roundTime) * 0.4;
      this.banner = "Раунд ваш";
    } else if (winner === "opp") {
      this.oppWins++;
      this.banner = "Раунд проигран";
    } else this.banner = "Ничья";
    if (this.myWins >= 2 || this.oppWins >= 2) {
      this.matchOver = true;
      this.banner = this.myWins >= 2 ? "ПОБЕДА" : "ПОРАЖЕНИЕ";
    }
  }

  private afterRoundEnd() {
    if (this.matchOver) {
      this.phase = "matchEnd";
      this.finish(false);
    } else {
      this.round++;
      this.resetRound();
    }
  }

  finish(forfeit: boolean) {
    if (this.ended) return;
    this.ended = true;
    const won = this.myWins >= 2 || forfeit;
    this.finishedResult = this.buildResult(won, forfeit, false);
    this.stop();
    this.opts.onEnd(this.finishedResult);
  }

  private buildResult(won: boolean, forfeit: boolean, quit: boolean): MatchResult {
    const s = this.me.stats;
    const diffMult: Record<string, number> = { easy: 0.6, medium: 1, hard: 1.4 };
    const mult = this.opts.mode === "bot" ? diffMult[this.opts.difficulty] : 1.25;
    let coins: CoinBreakdown = { damage: 0, movement: 0, speed: 0, parry: 0, bonus: 0, total: 0 };
    if (!quit) {
      const damage = Math.round(s.damage * 0.35 * mult);
      const movement = Math.round((s.distance / 220 + s.moves * 0.6) * mult);
      const speed = Math.round(s.speedBonus * mult);
      const parry = Math.round(s.parries * 5 * mult);
      const bonus = Math.round((won ? 30 : 8) * mult);
      coins = { damage, movement, speed, parry, bonus, total: damage + movement + speed + parry + bonus };
    }
    return { won, forfeit, quit, myWins: this.myWins, oppWins: this.oppWins, stats: { ...s }, coins, mapName: this.map.name };
  }

  /* --- сеть --- */

  handleNet(ev: string, d: Record<string, unknown>) {
    if (this.ended) return;
    const n = (k: string) => Number(d[k] ?? 0);
    switch (ev) {
      case "s":
        if (!this.scn) this.applyState(this.opp, d);
        break;
      case "atk": {
        if (this.scn) {
          this.scn.handleNet(ev, d);
          break;
        }
        const a = d as unknown as Atk;
        const res = this.applyHit(this.me, a);
        this.opts.net?.send("res", res);
        break;
      }
      case "res":
        this.onAttackResult(this.me, d as unknown as HitRes);
        break;
      case "dead":
        if (!this.scn && this.phase === "fight") {
          this.opp.dead = true;
          this.endRound("me");
        }
        break;
      case "spawn":
        this.items.push({ id: n("id"), kind: d.kind as WeaponKind, x: n("x"), y: -40, vy: 0, age: 0 });
        break;
      case "pick":
        this.items = this.items.filter((i) => i.id !== n("id"));
        sfx("pick");
        break;
      case "glass":
        this.breakGlass(d.side === "left" ? "left" : "right", false);
        break;
      case "roundEnd": {
        if (this.phase !== "fight") break;
        const w = d.w as string;
        const hostIsMe = this.opts.host;
        if (w === "draw") this.endRound("draw");
        else this.endRound((w === "host") === hostIsMe ? "me" : "opp");
        break;
      }
      case "left":
        if (this.scn) break;
        this.myWins = 2;
        this.banner = "Соперник вышел";
        this.phase = "matchEnd";
        this.finish(true);
        break;
      default:
        this.scn?.handleNet(ev, d);
    }
  }

  /** состояние игрока одним пакетом */
  stateOf(f: Fighter): Record<string, unknown> {
    const r = (v: number) => Math.round(v * 10) / 10;
    return {
      x: r(f.x),
      y: r(f.y),
      vx: Math.round(f.vx),
      vy: Math.round(f.vy),
      f: f.facing,
      hp: Math.round(f.hp),
      sp: Math.round(f.stamina),
      sl: f.slideT > 0 ? 1 : 0,
      at: r(f.attackT),
      ad: f.attackDur,
      w: f.weapon?.kind ?? null,
      u: f.weapon?.uses ?? 0,
      bl: f.blocking,
      bt: r(f.blockT),
      hu: r(f.hurt),
      d: f.dead,
      g: f.onGround,
      ro: Math.round(f.rot * 100) / 100,
      rg: f.rag > 0,
      spl: f.split,
      stk: f.stuck,
      kp: f.stuck ? f.spk : null,
      sc: f.spec,
      ws: f.wallSlide,
    };
  }

  applyState(o: Fighter, d: Record<string, unknown>) {
    const n = (k: string) => Number(d[k] ?? 0);
    const hp = n("hp");
    if (this.scn && hp < o.hp - 0.5 && !o.dead) this.remoteHurt(o, o.hp - hp);
    o.tx = n("x");
    o.ty = n("y");
    o.vx = n("vx");
    o.vy = n("vy");
    o.facing = n("f") >= 0 ? 1 : -1;
    o.hp = hp;
    o.stamina = n("sp");
    o.slideT = n("sl") ? 0.2 : 0;
    o.attackT = n("at");
    o.attackDur = n("ad") || 0.3;
    const wk = d.w as WeaponKind | null;
    if (wk && isGun(wk) && o.weapon && o.weapon.uses > n("u")) o.kick = 1;
    o.weapon = wk ? { kind: wk, uses: n("u") } : null;
    o.blocking = !!d.bl;
    o.blockT = n("bt");
    o.hurt = n("hu");
    o.dead = !!d.d;
    o.onGround = !!d.g;
    o.trot = n("ro");
    o.rag = d.rg ? 1 : 0;
    o.stuck = !!d.stk;
    o.spk = o.stuck && d.kp ? (d.kp as StuckPose) : null;
    o.spec = !!d.sc;
    o.wallSlide = !!d.ws;
    const spl = !!d.spl;
    if (spl && !o.split) this.spawnHalves(o, 600);
    o.split = spl;
    if (Math.abs(o.tx - o.x) > 300 || Math.abs(o.ty - o.y) > 300) {
      o.x = o.tx;
      o.y = o.ty;
      o.rot = o.trot;
    }
  }

  /** чужой боец потерял здоровье (сценарии) - показываем эффекты */
  remoteHurt(o: Fighter, dmg: number) {
    const dir = o.facing === 1 ? -1 : 1;
    this.fx.sparks(o.x, o.y - 44, "#ffe27a", 6);
    this.fx.addText(o.x + (Math.random() - 0.5) * 20, o.y - 96, `-${Math.round(dmg)}`, "#ff6b6b");
    this.bleed(o, dir, dmg);
  }

  private sendState() {
    this.opts.net?.send(this.scn ? "ps" : "s", this.scn ? { id: this.me.id, ...this.stateOf(this.me) } : this.stateOf(this.me));
  }

  /* --- обновление --- */

  private update(dt: number) {
    this.time += dt;
    this.tick++;
    const scn = this.scn;
    const fighting = scn ? true : this.phase === "fight";

    if (!scn) {
      if (this.phase === "countdown") {
        this.phaseT -= dt;
        if (this.phaseT <= 0) {
          this.phase = "fight";
          this.banner = "";
        }
      } else if (this.phase === "roundEnd") {
        this.phaseT -= dt;
        if (this.phaseT <= 0) this.afterRoundEnd();
      }
      if (this.ended) return;
      if (fighting) {
        this.roundTime += dt;
        this.bot?.update(dt);
      }
    } else {
      scn.update(dt);
      if (this.ended) return;
    }

    const prevX = this.me.x;
    for (const f of this.fs) {
      if (f.remote) this.stepRemote(f, dt);
      else this.stepFighter(f, dt, fighting && !(f === this.me && f.spec));
    }
    if (fighting) this.me.stats.distance += Math.abs(this.me.x - prevX);
    if (!scn) this.separate();

    if (fighting) {
      this.updateItems(dt);
      if (!scn) this.checkTime();
    } else this.updateItemsPhysics(dt);

    this.updateFx(dt);
    if (this.opts.mode === "online" && this.tick % (scn ? 4 : 3) === 0 && !this.me.spec) this.sendState();
    else if (this.opts.mode === "online" && scn && this.me.spec && this.tick % 20 === 0) this.sendState();
    this.shake = Math.max(0, this.shake - dt * 30);
    this.lowSt = Math.max(0, this.lowSt - dt);
  }

  private checkTime() {
    if (this.roundTime < ROUND_TIME) return;
    const diff = this.me.hp - this.opp.hp;
    if (this.opts.mode === "bot") {
      this.endRound(diff > 0 ? "me" : diff < 0 ? "opp" : "draw");
    } else if (this.opts.host) {
      const w = diff === 0 ? "draw" : diff > 0 ? "host" : "guest";
      this.opts.net?.send("roundEnd", { w });
      this.endRound(w === "draw" ? "draw" : w === "host" ? "me" : "opp");
    } else if (this.roundTime > ROUND_TIME + 4) {
      this.endRound(diff > 0 ? "me" : diff < 0 ? "opp" : "draw");
    }
  }

  private lowestTop() {
    return Math.max(...this.map.platforms.map((p) => p.y));
  }

  /** платформа под точкой (для ботов, теней и т.д.) */
  groundAt(x: number, y: number, tol = 10): { x: number; y: number; w: number } | null {
    let best: { x: number; y: number; w: number } | null = null;
    for (const p of this.map.platforms) {
      if (x >= p.x - 4 && x <= p.x + p.w + 4 && p.y >= y - tol) {
        if (!best || p.y < best.y) best = p;
      }
    }
    return best;
  }

  get itemList() {
    return this.items;
  }
  get currentPhase() {
    return this.phase;
  }
  get platforms() {
    return this.map.platforms;
  }
  get lowest() {
    return this.lowestTop();
  }

  /** противники бойца */
  foesOf(f: Fighter): Fighter[] {
    if (this.scn) return this.scn.foes(f);
    const o = f === this.me ? this.opp : this.me;
    return [o];
  }

  private stepRemote(f: Fighter, dt: number) {
    if (f.spec) return;
    const k = Math.min(1, dt * 14);
    f.x += (f.tx - f.x) * k;
    f.y += (f.ty - f.y) * k;
    f.rot += (f.trot - f.rot) * k;
    f.attackT = Math.max(0, f.attackT - dt);
    f.blockT += dt;
    f.hurt = Math.max(0, f.hurt - dt);
    f.kick = Math.max(0, f.kick - dt * 8);
    f.wallSlide = f.wallSlide && !f.onGround;
  }

  private stepFighter(f: Fighter, dt: number, canAct: boolean) {
    const map = this.map;
    f.impactCd -= dt;
    f.invuln -= dt;
    f.hurt = Math.max(0, f.hurt - dt);
    f.kick = Math.max(0, f.kick - dt * 8);
    if (f.spec) return;
    if (f.stuck) {
      f.vx = f.vy = 0;
      return;
    }
    if (f.rag > 0 || f.dead) {
      this.stepRagdoll(f, dt);
      return;
    }
    const inp = canAct ? f.input : NOINPUT;
    f.stun = Math.max(0, f.stun - dt);
    f.attackCd -= dt;
    f.slideCd -= dt;
    f.blockCd -= dt;
    f.regenDelay -= dt;
    f.lowStam -= dt;
    f.wallT -= dt;
    const stunned = f.stun > 0;

    // блок
    const wantBlock = inp.block && !stunned && f.onGround && f.slideT <= 0 && f.attackT <= 0 && f.stamina > 5 && (f.blocking || f.blockCd <= 0);
    if (wantBlock && !f.blocking) {
      f.blocking = true;
      f.blockT = 0;
    }
    if (!wantBlock && f.blocking) {
      f.blocking = false;
      f.blockCd = 0.35;
    }
    if (f.blocking) f.blockT += dt;

    // направление
    const dirIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (!stunned && f.slideT <= 0 && dirIn !== 0 && f.attackT <= 0) f.facing = dirIn as 1 | -1;

    // горизонтальная скорость
    if (f.slideT > 0) {
      f.slideT -= dt;
      const k = Math.max(0, f.slideT / SLIDE_T);
      f.vx = f.facing * SLIDE_SPEED * (0.3 + 0.7 * k);
    } else if (stunned) {
      f.vx -= f.vx * Math.min(1, dt * (f.onGround ? 4 : 0.5));
    } else {
      const target = dirIn * MOVE * f.spd * (f.blocking ? 0.3 : f.attackT > 0 ? 0.55 : 1);
      f.vx += (target - f.vx) * Math.min(1, dt * (f.onGround ? 14 : 5));
    }

    // прыжок
    f.air += dt;
    if (f.onGround) f.air = 0;
    if (inp.jumpP && !stunned && f.slideT <= 0 && !f.blocking) {
      if (f.onGround || f.air < 0.09) {
        if (f.stamina >= JUMP_COST) {
          f.vy = -JUMP_V;
          f.stamina -= JUMP_COST;
          f.regenDelay = 0.5;
          f.onGround = false;
          f.air = 1;
          f.stats.moves++;
          this.fx.dust(f.x, f.y, 5);
        } else if (f === this.me) this.lowSt = 0.5;
      } else if (f.wallT > 0 && f.wall !== 0) {
        // прыжок от стены
        if (f.stamina >= WALL_COST) {
          f.vy = -JUMP_V * 0.96;
          f.vx = -f.wall * 360;
          f.facing = -f.wall as 1 | -1;
          f.stamina -= WALL_COST;
          f.regenDelay = 0.5;
          f.airJumps = 1;
          f.wallT = 0;
          f.wall = 0;
          f.wallSlide = false;
          f.stats.moves++;
          this.fx.dust(f.x - f.facing * 18, f.y - 40, 6);
        } else if (f === this.me) this.lowSt = 0.5;
      } else if (f.airJumps > 0) {
        if (f.stamina >= AIR_COST) {
          f.vy = -JUMP_V * 0.92;
          f.airJumps--;
          f.stamina -= AIR_COST;
          f.regenDelay = 0.5;
          f.stats.moves++;
          this.fx.dust(f.x, f.y, 6);
        } else if (f === this.me) this.lowSt = 0.5;
      }
    }
    inp.jumpP = false;

    // скольжение
    if (inp.slideP && !stunned && f.onGround && f.slideT <= 0 && f.slideCd <= 0 && !f.blocking) {
      if (f.stamina >= SLIDE_COST) {
        f.slideT = SLIDE_T;
        f.slideCd = 0.8;
        f.stamina -= SLIDE_COST;
        f.regenDelay = 0.6;
        f.hitSlide = false;
        f.attackT = 0;
        f.stats.moves++;
      } else if (f === this.me) this.lowSt = 0.5;
    }
    inp.slideP = false;

    // атака
    if ((inp.attackP || inp.attack) && !stunned) this.startAttack(f);
    inp.attackP = false;
    if (f.attackT > 0) {
      f.attackT -= dt;
      const p = 1 - Math.max(0, f.attackT) / f.attackDur;
      if (!f.hitDone && p >= 0.45) {
        f.hitDone = true;
        this.doAttackHit(f, f.weapon ? f.weapon.kind : f.team === "z" ? "bite" : "fist");
      }
      if (f.attackT <= 0) {
        f.attackT = 0;
        if (f.weapon && f.weapon.uses <= 0) {
          this.vaporize(f);
          f.weapon = null;
        }
      }
    }
    // удар скольжением
    if (f.slideT > 0 && !f.hitSlide) {
      for (const foe of this.foesOf(f)) {
        if (!foe.dead && !foe.spec && Math.abs(foe.x - f.x) < 46 && Math.abs(foe.y - f.y) < 50 && (foe.x - f.x) * f.facing > -10) {
          f.hitSlide = true;
          this.doAttackHit(f, "slide");
          break;
        }
      }
    }

    // стамина
    if (!f.blocking && f.slideT <= 0 && f.regenDelay <= 0) f.stamina = Math.min(100, f.stamina + 26 * dt);

    // скольжение по стене: прижались к стене в воздухе и падаем
    f.wallSlide = !f.onGround && f.wall !== 0 && dirIn === f.wall && !stunned && f.vy > 0 && f.stamina > 1;
    if (f.wallSlide) {
      f.stamina = Math.max(0, f.stamina - 5 * dt);
      f.regenDelay = Math.max(f.regenDelay, 0.3);
      if (this.tick % 5 === 0) this.fx.dust(f.x + f.wall * 18, f.y - 30, 1);
    }

    // гравитация и перемещение
    const prevY = f.y;
    const wasGround = f.onGround;
    f.vy += G * dt;
    if (f.vy > 1500) f.vy = 1500;
    if (f.wallSlide && f.vy > WALL_SLIDE_V) f.vy = WALL_SLIDE_V;
    let nx = f.x + f.vx * dt;
    f.y += f.vy * dt;

    // границы и стекло
    let minX = map.minX;
    let maxX = map.maxX;
    if (map.glass) {
      if (this.glassBroken.left) minX = -90;
      if (this.glassBroken.right) maxX = W + 90;
    }
    if (nx < minX) {
      if (map.glass && !this.glassBroken.left && Math.abs(f.vx) > BREAK_SPEED && f.vx < 0) this.breakGlass("left", true);
      else {
        nx = minX;
        f.vx = Math.max(0, f.vx);
      }
    }
    if (nx > maxX) {
      if (map.glass && !this.glassBroken.right && Math.abs(f.vx) > BREAK_SPEED && f.vx > 0) this.breakGlass("right", true);
      else {
        nx = maxX;
        f.vx = Math.min(0, f.vx);
      }
    }
    f.x = nx;
    let wallSide: -1 | 0 | 1 = 0;
    if (f.x <= minX + 0.6) wallSide = -1;
    else if (f.x >= maxX - 0.6) wallSide = 1;
    // стены зданий
    for (const p of map.platforms) {
      if (!p.solid || f.y <= p.y + 8) continue;
      if (f.x + HALF_W > p.x && f.x - HALF_W < p.x + p.w) {
        const l = f.x + HALF_W - p.x;
        const r = p.x + p.w - (f.x - HALF_W);
        if (l < r) {
          f.x = p.x - HALF_W;
          f.vx = Math.min(f.vx, 0);
          wallSide = 1;
        } else {
          f.x = p.x + p.w + HALF_W;
          f.vx = Math.max(f.vx, 0);
          wallSide = -1;
        }
      }
    }
    // приземление
    f.onGround = false;
    if (f.vy >= 0) {
      for (const p of map.platforms) {
        if (prevY <= p.y + 1 && f.y >= p.y && f.x >= p.x - 10 && f.x <= p.x + p.w + 10) {
          f.y = p.y;
          if (!wasGround && f.vy > 500) this.fx.dust(f.x, f.y, 6);
          f.vy = 0;
          f.onGround = true;
          f.airJumps = 1;
          break;
        }
      }
    }
    f.wall = f.onGround ? 0 : wallSide;
    if (f.wall !== 0) f.wallT = 0.12;

    // подбор предметов
    if (!f.weapon && !f.dead && canAct) this.tryPickup(f);

    this.checkSpikes(f);
    if (f.y > map.killY && !f.dead) {
      f.hp = 0;
      this.die(f);
    }
  }

  /** физика «тряпичной куклы»: отлёт, отскоки, качение. Урон от ударов о поверхности */
  private stepRagdoll(f: Fighter, dt: number) {
    const map = this.map;
    if (f.y > map.killY + 260) {
      f.vx = f.vy = f.vrot = 0;
      if (!f.dead) {
        f.hp = 0;
        this.die(f);
      }
      return;
    }
    f.vy = Math.min(1900, f.vy + G * dt);
    const prevY = f.y;
    let nx = f.x + f.vx * dt;
    f.y += f.vy * dt;
    f.rot += f.vrot * dt;

    let minX = map.minX;
    let maxX = map.maxX;
    if (map.glass) {
      if (this.glassBroken.left) minX = -90;
      if (this.glassBroken.right) maxX = W + 90;
    }
    if (nx < minX) {
      if (map.glass && !this.glassBroken.left && Math.abs(f.vx) > BREAK_SPEED && f.vx < 0) this.breakGlass("left", true);
      else {
        this.impact(f, Math.abs(f.vx), -1);
        nx = minX;
        f.vx = Math.abs(f.vx) * 0.35;
        f.vrot *= -0.5;
      }
    }
    if (nx > maxX) {
      if (map.glass && !this.glassBroken.right && Math.abs(f.vx) > BREAK_SPEED && f.vx > 0) this.breakGlass("right", true);
      else {
        this.impact(f, Math.abs(f.vx), 1);
        nx = maxX;
        f.vx = -Math.abs(f.vx) * 0.35;
        f.vrot *= -0.5;
      }
    }
    f.x = nx;
    if (f.split) return;

    const wasGround = f.onGround;
    f.onGround = false;
    if (f.vy >= 0) {
      for (const p of map.platforms) {
        if (prevY <= p.y + 1 && f.y >= p.y && f.x >= p.x - 10 && f.x <= p.x + p.w + 10) {
          f.y = p.y;
          const sp = f.vy;
          if (sp > 200) this.impact(f, sp, 0);
          if (f.split) return;
          if (sp > 260) {
            f.vy = -sp * 0.32;
            f.vx *= 0.82;
            f.vrot += (Math.random() - 0.5) * 5;
            if (!wasGround) this.fx.dust(f.x, f.y, 4);
          } else {
            f.vy = 0;
            f.onGround = true;
          }
          break;
        }
      }
    }
    if (f.onGround) {
      f.vx -= f.vx * Math.min(1, dt * 2.4);
      f.vrot += (f.vx / RAD - f.vrot) * Math.min(1, dt * 8);
      if (Math.abs(f.vx) < 30) {
        f.vx = 0;
        const base = Math.PI / 2;
        const tgt = Math.round((f.rot - base) / Math.PI) * Math.PI + base;
        f.rot += (tgt - f.rot) * Math.min(1, dt * 10);
        f.vrot *= 0.4;
      }
    } else {
      f.vx -= f.vx * dt * 0.08;
    }

    if (!f.dead) {
      f.rag -= dt;
      if (f.rag <= 0 && f.onGround && Math.abs(f.vx) < 70) {
        // встаём
        f.rag = 0;
        f.rot = 0;
        f.vrot = 0;
        f.stun = Math.max(f.stun, 0.3);
        f.airJumps = 1;
      }
    }
    this.checkSpikes(f);
    if (f.y > map.killY && !f.dead) {
      f.hp = 0;
      this.die(f);
    }
  }

  /** удар о поверхность в рэгдолле: скорость превращается в урон */
  private impact(f: Fighter, speed: number, side: number) {
    if (f.remote || f.dead || f.impactCd > 0 || speed < IMPACT_MIN) return;
    f.impactCd = 0.2;
    const dmg = Math.round((speed - 400) * 0.055);
    this.fx.sparks(f.x + side * 14, f.y - 24, "#ffe27a", 8);
    this.fx.dust(f.x, f.y, 5);
    sfx("thud");
    this.shake = Math.max(this.shake, 4 + speed / 120);
    f.hp -= dmg;
    f.hurt = 0.22;
    this.fx.addText(f.x, f.y - 70, `-${dmg}`, "#ff6b6b");
    this.bleed(f, side === 0 ? (f.vx >= 0 ? 1 : -1) : -side, dmg + 6);
    if (speed >= SPLIT_SPEED || (f.hp <= 0 && speed >= 850)) {
      f.hp = 0;
      this.splitFighter(f, speed);
    } else if (f.hp <= 0) {
      f.hp = 0;
      this.die(f);
    }
  }

  private checkSpikes(f: Fighter) {
    const sp = this.map.spikes;
    if (!sp || f.stuck || f.remote || f.spec) return;
    if (f.dead && Math.abs(f.vx) < 40) return;
    const lying = f.rag > 0 || f.dead;
    const cy = f.y - (lying ? RAD : 42);
    for (const z of sp) {
      if (cy < z.y0 || cy > z.y1) continue;
      const dist = z.side < 0 ? f.x - this.map.minX : this.map.maxX - f.x;
      if (dist > SPIKE_REACH) continue;
      // запоминаем позу, в которой боец влетел в шипы, - в ней он и «зависнет»
      const wasLying = f.rag > 0 || f.dead;
      f.spk = {
        up: !wasLying,
        rot: wasLying ? f.rot : f.slideT > 0 ? 1.35 : f.stun > 0 ? -0.18 : f.wallSlide ? -f.wall * 0.1 * f.facing : 0,
        swing: f.attackT > 0 && f.attackDur > 0 ? 1 - f.attackT / f.attackDur : -1,
        weapon: f.weapon?.kind ?? null,
        blocking: f.blocking,
        walk: f.onGround && f.slideT <= 0 ? Math.min(1, Math.abs(f.vx) / MOVE) : 0,
        squash: !f.onGround ? Math.min(0.14, Math.abs(f.vy) / 4500) : 0,
        t: this.time,
      };
      f.stuck = true;
      f.vx = f.vy = f.vrot = 0;
      f.x = z.side < 0 ? this.map.minX + 4 : this.map.maxX - 4;
      // позу не меняем: рэгдолл остаётся с тем же углом, «стоячий» - на тех же ногах
      if (wasLying) f.y = cy + RAD;
      f.rag = 1e9;
      f.onGround = false;
      f.hp = 0;
      sfx("hit");
      this.shake = Math.max(this.shake, 9);
      this.fx.sparks(f.x - z.side * 10, cy, "#ffffff", 14);
      this.addText(f.x, cy - 50, "Нанизан на шипы!", "#ff6b6b");
      if (this.opts.blood) {
        this.fx.spawnBlood(f.x - z.side * 10, cy, -z.side, 22);
        for (let i = 0; i < 4; i++) this.fx.stain(z.side < 0 ? 62 : W - 62, cy - 30 + i * 22, "wall", 3 + Math.random() * 2);
      }
      this.die(f);
      return;
    }
  }

  /** отправить в рэгдолл */
  startRagdoll(f: Fighter, vx: number, vy: number, dur: number) {
    if (f.dead) return;
    f.rag = dur;
    f.vx = vx;
    f.vy = vy;
    f.vrot = (vx >= 0 ? 1 : -1) * (6 + Math.random() * 4);
    f.onGround = false;
    f.attackT = 0;
    f.slideT = 0;
    f.blocking = false;
    f.hitDone = true;
    f.wallSlide = false;
  }

  /** таблетка разламывается на две половинки */
  splitFighter(f: Fighter, speed = 900) {
    if (f.split) return;
    f.split = true;
    this.spawnHalves(f, speed);
    if (this.opts.blood) this.fx.spawnBlood(f.x, f.y - 30, f.vx >= 0 ? 1 : -1, 26);
    this.addText(f.x, f.y - 80, "Разломился!", "#ff6b6b");
    this.fx.burst(f.x, f.y - 30, ["#ffffff", f.avatar.color1, f.avatar.color2], 14, 260, 0.6, 5);
    this.die(f);
  }

  spawnHalves(f: Fighter, speed: number) {
    const base = Math.min(500, speed * 0.25);
    const mk = (part: "top" | "bottom", s: number): Half => ({
      x: f.x,
      y: f.y - (part === "top" ? 40 : 18),
      vx: f.vx * 0.6 + s * (140 + Math.random() * 80),
      vy: Math.min(0, f.vy * 0.4) - base * (part === "top" ? 0.9 : 0.5) - 120,
      rot: f.rot,
      vrot: s * (4 + Math.random() * 4),
      part,
      avatar: f.avatar,
      facing: f.facing,
      life: 0,
    });
    this.halves.push(mk("top", -1), mk("bottom", 1));
  }

  /* --- атаки --- */

  private startAttack(f: Fighter) {
    if (f.attackCd > 0 || f.stun > 0 || f.slideT > 0 || f.blocking || f.dead || f.attackT > 0) return;
    let foe: Fighter | null = null;
    let bd = 170;
    for (const o of this.foesOf(f)) {
      if (o.dead || o.spec) continue;
      const dd = Math.abs(o.x - f.x);
      if (dd < bd && Math.abs(o.y - f.y) < 100) {
        bd = dd;
        foe = o;
      }
    }
    if (foe) {
      const d = foe.x - f.x;
      if (Math.abs(d) > 4) f.facing = d > 0 ? 1 : -1;
    }
    // огнестрел
    if (f.weapon && isGun(f.weapon.kind)) {
      const st = WEAPONS[f.weapon.kind];
      if (!st.gun!.auto && !f.input.attackP) return;
      if (!this.scn) return;
      f.attackCd = st.cd;
      f.kick = 1;
      f.weapon.uses--;
      this.scn.fire(f, f.weapon.kind);
      if (f.weapon.uses <= 0) {
        this.vaporize(f);
        f.weapon = null;
      }
      return;
    }
    const st = f.weapon ? WEAPONS[f.weapon.kind] : f.team === "z" ? BITE : FIST;
    f.attackDur = st.dur;
    f.attackT = st.dur;
    f.attackCd = st.cd;
    f.hitDone = false;
    if (f.weapon) f.weapon.uses--;
    if (f === this.me) sfx("swing");
  }

  private doAttackHit(f: Fighter, kind: AtkKind) {
    const a: Atk = { x: f.x, y: f.y, f: f.facing, k: kind, from: f.id };
    const st = statsOf(kind);
    // стекло
    if (this.map.glass && kind !== "fist" && kind !== "dagger" && kind !== "bite") {
      if (f.facing === -1 && !this.glassBroken.left && f.x - st.range <= GLASS_L + 8 && st.dmg >= 17) this.breakGlass("left", true);
      if (f.facing === 1 && !this.glassBroken.right && f.x + st.range >= GLASS_R - 8 && st.dmg >= 17) this.breakGlass("right", true);
    }
    if (this.scn) {
      this.scn.melee(f, a);
      return;
    }
    if (this.opts.mode === "online") {
      if (f === this.me) this.opts.net?.send("atk", a);
      return;
    }
    const target = f === this.me ? this.opp : this.me;
    const res = this.applyHit(target, a);
    this.onAttackResult(f, res);
  }

  /** Применить удар к цели (цель симулируется локально) */
  applyHit(t: Fighter, a: Atk): HitRes {
    if (this.phase !== "fight" || t.spec) return { r: "miss", dmg: 0 };
    const st = statsOf(a.k);
    const x1 = a.x + a.f * st.range;
    const lo = Math.min(a.x, x1);
    const hi = Math.max(a.x, x1);
    const ay0 = a.k === "slide" ? a.y - 40 : a.y - 80;
    const ay1 = a.y + 4;
    const ty1 = t.y;
    const ty0 = t.y - (t.rag > 0 ? RAD * 2 : t.slideT > 0 ? 36 : PILL_H);
    const overlap = t.x + 20 > lo && t.x - 20 < hi && ty1 > ay0 && ty0 < ay1;
    if (!overlap || t.dead || t.invuln > 0) return { r: "miss", dmg: 0 };
    const dir = a.f;
    const base = this.noDamage ? 0 : st.dmg;
    if (a.from) t.lastHit = a.from;
    // блок
    if (t.blocking && t.facing === -dir) {
      if (t.blockT <= PARRY_WINDOW) {
        t.stamina = Math.min(100, t.stamina + 25);
        if (t === this.me) t.stats.parries++;
        t.invuln = 0.3;
        this.addText(t.x, t.y - 100, "ПАРИРОВАНИЕ", "#9fe9ff");
        this.fx.sparks(t.x + dir * -18, t.y - 40, "#bff3ff", 14);
        sfx("parry");
        this.shake = Math.max(this.shake, 4);
        return { r: "parry", dmg: 0 };
      }
      const dmg = base > 0 ? Math.max(1, Math.round(base * 0.2)) : 0;
      t.hp -= dmg;
      t.stamina -= st.dmg * 1.3;
      t.vx += dir * st.kb * 0.25;
      t.invuln = 0.1;
      this.fx.sparks(t.x - dir * 18, t.y - 40, "#9ec9ff", 6);
      sfx("hit");
      this.bleed(t, dir, dmg);
      if (t.stamina <= 0) {
        t.stamina = 0;
        t.stun = 0.7;
        t.blocking = false;
        t.blockCd = 0.6;
        this.addText(t.x, t.y - 100, "Гард сломан", "#ffb347");
      }
      if (t.hp <= 0) {
        t.hp = 0;
        this.die(t, { vx: dir * 260, vy: -220 });
      }
      return { r: "block", dmg };
    }
    // попадание
    t.hp -= base;
    t.stun = st.stun;
    t.hurt = 0.22;
    t.invuln = 0.12;
    t.vx = dir * st.kb;
    t.vy = -st.kb * 0.45;
    t.onGround = false;
    t.attackT = 0;
    t.slideT = 0;
    t.blocking = false;
    this.hitFx(t, dir, base);
    if (st.ragdoll && t.hp > 0) this.startRagdoll(t, dir * st.kb * 1.25, -st.kb * 0.55, 1.3);
    if (t.hp <= 0) {
      t.hp = 0;
      this.die(t, { vx: dir * Math.max(st.kb, 320), vy: -300 });
    }
    return { r: "hit", dmg: base };
  }

  hitFx(t: Fighter, dir: 1 | -1, dmg: number) {
    this.fx.sparks(t.x, t.y - 44, "#ffe27a", 8 + Math.round(dmg / 6));
    if (dmg > 0) this.fx.addText(t.x + (Math.random() - 0.5) * 20, t.y - 96, `-${dmg}`, "#ff6b6b");
    this.shake = Math.max(this.shake, 3 + dmg / 6);
    sfx("hit");
    this.bleed(t, dir, dmg);
  }

  /** кровь после любого урона (если включена в настройках) */
  bleed(f: Fighter, dir: number, dmg: number) {
    if (!this.opts.blood || dmg <= 0) return;
    this.fx.spawnBlood(f.x, f.y - (f.rag > 0 || f.dead ? 22 : 44), dir, 6 + Math.round(dmg / 3));
  }

  addText(x: number, y: number, txt: string, color: string) {
    this.fx.addText(x, y, txt, color);
  }

  private onAttackResult(att: Fighter, res: HitRes) {
    const foe = att === this.me ? this.opp : this.me;
    if (att === this.me) {
      if (res.r === "hit" || res.r === "block") att.stats.damage += res.dmg;
      if (this.opts.mode === "online" && res.r === "hit") this.hitFx(foe, att.facing, res.dmg);
    }
    if (res.r === "parry") {
      att.stun = 0.9;
      att.attackT = 0;
      att.vx = -att.facing * 220;
      att.vy = -160;
      att.onGround = false;
      this.addText(att.x, att.y - 100, "Парирован!", "#ffb347");
    }
  }

  die(f: Fighter, impulse?: { vx: number; vy: number }) {
    if (f.dead) return;
    f.dead = true;
    f.blocking = false;
    f.attackT = 0;
    f.slideT = 0;
    f.weapon = null;
    f.rag = 1e9;
    if (!f.stuck && !f.split) {
      if (impulse) {
        f.vx = impulse.vx;
        f.vy = Math.min(f.vy, impulse.vy);
        f.vrot = (impulse.vx >= 0 ? 1 : -1) * (6 + Math.random() * 4);
        f.onGround = false;
      } else f.vrot = (f.vx >= 0 ? 1 : -1) * 3;
    }
    this.fx.sparks(f.x, f.y - 40, "#ffffff", 20);
    sfx("ko");
    this.shake = 12;
    if (this.scn) {
      this.scn.onDeath(f);
      return;
    }
    if (this.phase !== "fight") return;
    if (f === this.me) {
      if (this.opts.mode === "online") this.opts.net?.send("dead", {});
      this.endRound("opp");
    } else if (!f.remote) this.endRound("me");
  }

  private separate() {
    const a = this.me;
    const b = this.opp;
    if (a.dead || b.dead || a.slideT > 0 || b.slideT > 0 || a.rag > 0 || b.rag > 0) return;
    const dx = b.x - a.x;
    if (Math.abs(dx) < 34 && Math.abs(a.y - b.y) < 60) {
      const push = (34 - Math.abs(dx)) * 0.25;
      const s = dx >= 0 ? 1 : -1;
      a.x -= s * push;
      if (!b.remote) b.x += s * push;
    }
  }

  /* --- предметы --- */

  private updateItems(dt: number) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.scn ? 5 + Math.random() * 3 : 6 + Math.random() * 5;
      const kinds = this.scn ? this.scn.itemKinds() : WEAPON_KINDS;
      const canSpawn = this.scn ? this.scn.isHost() && kinds.length > 0 : this.opts.mode === "bot" || this.opts.host;
      if (canSpawn && this.items.length < (this.scn ? 5 : 3)) {
        const p = this.map.platforms[Math.floor(Math.random() * this.map.platforms.length)];
        let x = p.x + 40 + Math.random() * Math.max(10, p.w - 80);
        x = Math.min(this.map.maxX - 10, Math.max(this.map.minX + 10, x));
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const id = this.itemSeq++;
        this.items.push({ id, kind, x, y: -40, vy: 0, age: 0 });
        if (this.opts.mode === "online") this.opts.net?.send("spawn", { id, kind, x });
      }
    }
    this.updateItemsPhysics(dt);
  }

  private updateItemsPhysics(dt: number) {
    for (const it of this.items) {
      it.age += dt;
      const prev = it.y;
      it.vy = Math.min(900, it.vy + 1400 * dt);
      it.y += it.vy * dt;
      for (const p of this.map.platforms) {
        if (it.vy >= 0 && prev <= p.y + 1 && it.y >= p.y && it.x >= p.x && it.x <= p.x + p.w) {
          it.y = p.y;
          it.vy = 0;
        }
      }
    }
    this.items = this.items.filter((i) => i.y < this.map.killY + 60);
  }

  private tryPickup(f: Fighter) {
    if (f.remote || f.team !== "p") return;
    if (this.opts.mode === "online" && f !== this.me) return;
    for (const it of this.items) {
      if (it.age < 0.4) continue;
      if (Math.abs(it.x - f.x) < 36 && it.y >= f.y - PILL_H && it.y <= f.y + 12) {
        f.weapon = { kind: it.kind, uses: usesOf(it.kind) };
        this.items = this.items.filter((i) => i.id !== it.id);
        if (this.opts.mode === "online") this.opts.net?.send("pick", { id: it.id });
        this.addText(f.x, f.y - 100, WEAPONS[it.kind].name, "#ffe27a");
        this.fx.sparks(f.x, f.y - 30, "#ffe27a", 10);
        sfx("pick");
        break;
      }
    }
  }

  private vaporize(f: Fighter) {
    const k = f.weapon?.kind;
    const c = k === "hammer" || k === "sledge" ? "#9aa4b5" : k === "bat" || k === "pole" ? "#c58a4b" : "#dfe6ee";
    for (let i = 0; i < Math.max(4, Math.round(22 * (this.q === "low" ? 0.3 : 1))); i++) {
      this.fx.push({
        x: f.x + f.facing * 30,
        y: f.y - 50,
        vx: (Math.random() - 0.5) * 140,
        vy: -60 - Math.random() * 140,
        life: 0.7 + Math.random() * 0.5,
        max: 1.2,
        color: i % 3 ? c : "#ffffff",
        size: 3 + Math.random() * 5,
        grav: -40,
        shape: "circ",
      });
    }
    this.addText(f.x, f.y - 100, isGun(k) ? "Патроны кончились" : "Оружие испарилось", "#d6d6ff");
  }

  /* --- стекло --- */

  private breakGlass(side: "left" | "right", local: boolean) {
    if (this.glassBroken[side]) return;
    this.glassBroken[side] = true;
    sfx("glass");
    this.shake = 10;
    const x = side === "left" ? GLASS_L - 5 : GLASS_R + 5;
    const n = this.q === "low" ? 20 : 70;
    for (let i = 0; i < n; i++) {
      this.fx.push({
        x,
        y: 60 + Math.random() * 530,
        vx: (side === "left" ? -1 : 1) * (60 + Math.random() * 380) + (Math.random() - 0.5) * 100,
        vy: (Math.random() - 0.7) * 300,
        life: 0.8 + Math.random() * 0.9,
        max: 1.6,
        color: Math.random() > 0.5 ? "#bfe6ff" : "#ffffff",
        size: 3 + Math.random() * 6,
        grav: 1300,
        shape: "sq",
      });
    }
    if (local && this.opts.mode === "online" && !this.scn) this.opts.net?.send("glass", { side });
  }

  /** взрыв (бомба) */
  explosion(x: number, y: number) {
    sfx("boom");
    this.shake = 16;
    this.fx.burst(x, y, ["#ffd23f", "#ff8a2a", "#ff4d2a", "#ffffff"], 40, 520, 0.7, 9);
    this.fx.burst(x, y, ["rgba(60,60,70,.8)", "rgba(90,90,100,.7)"], 18, 200, 1.1, 14);
    this.fx.sparks(x, y, "#ffe27a", 24);
  }

  /* --- эффекты --- */

  private updateFx(dt: number) {
    this.fx.update(dt, this.map, this.glassBroken, this.lowestTop());
    for (const h of this.halves) {
      h.life += dt;
      const prevY = h.y;
      h.vy = Math.min(1700, h.vy + G * dt);
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.vrot * dt;
      h.x = Math.max(this.map.minX - 30, Math.min(this.map.maxX + 30, h.x));
      for (const p of this.map.platforms) {
        if (h.vy >= 0 && prevY <= p.y - 18 + 1 && h.y >= p.y - 18 && h.x >= p.x - 10 && h.x <= p.x + p.w + 10) {
          h.y = p.y - 18;
          if (h.vy > 260) {
            h.vy = -h.vy * 0.3;
            h.vrot *= 0.7;
          } else h.vy = 0;
          h.vx *= 0.85;
          if (h.vy === 0) h.vrot *= 0.8;
        }
      }
    }
  }

  /* --- рендер --- */

  private render() {
    const c = this.ctx;
    c.setTransform(this.rs, 0, 0, this.rs, 0, 0);
    c.save();
    if (this.shake > 0.1) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    c.drawImage(this.bg, 0, 0);
    if (this.map.glass) drawGlass(c, this.glassBroken.left, this.glassBroken.right, this.time);
    c.drawImage(this.fx.bloodLayer, 0, 0);

    for (const it of this.items) this.drawItem(c, it);
    const rank = (f: Fighter) => (f.team === "z" ? 0 : f === this.me ? 2 : 1);
    const order = this.fs.slice().sort((a, b) => rank(a) - rank(b));
    if (this.q !== "low") for (const f of order) this.drawShadow(c, f);
    for (const f of order) this.drawFighter(c, f);
    for (const h of this.halves) {
      drawPill(c, h.avatar, h.x, h.y, { facing: h.facing, t: this.time, rot: h.rot * h.facing, center: true, anchor: h.part === "top" ? -41 : 1, half: h.part, alpha: 0.95 });
    }
    this.scn?.drawFront(c);
    this.fx.render(c);
    c.restore();
    this.drawHud(c);
  }

  private drawShadow(c: CanvasRenderingContext2D, f: Fighter) {
    if (f.spec || f.split || f.stuck) return;
    if (f.dead && !f.onGround) return;
    const g = this.groundAt(f.x, f.y, 2);
    if (!g) return;
    const dist = Math.max(0, g.y - f.y);
    const lying = f.rag > 0 || f.dead;
    if (this.q === "high" && !lying) {
      // точная тень: силуэт таблетки, наклонённый по направлению света
      c.save();
      c.translate(f.x, g.y + 1);
      c.transform(1, 0, -0.85, 0.2, 0, 0);
      c.fillStyle = `rgba(0,0,0,${Math.max(0.06, 0.34 - dist / 600)})`;
      c.beginPath();
      c.roundRect(-22, -84 - dist * 0.5, 44, 84, 22);
      c.fill();
      c.restore();
      c.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.3 - dist / 700)})`;
      c.beginPath();
      c.ellipse(f.x, g.y + 1, 22 - Math.min(10, dist / 25), 4, 0, 0, Math.PI * 2);
      c.fill();
      return;
    }
    c.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.3 - dist / 700)})`;
    c.beginPath();
    c.ellipse(f.x, g.y + 1, (lying ? 34 : 24) - Math.min(10, dist / 25), 5, 0, 0, Math.PI * 2);
    c.fill();
  }

  private drawFighter(c: CanvasRenderingContext2D, f: Fighter) {
    if (f.spec || f.split) return;
    const swing = f.attackT > 0 ? 1 - f.attackT / f.attackDur : -1;
    const moving = f.onGround && !f.slideT ? Math.min(1, Math.abs(f.vx) / MOVE) : 0;
    const air = !f.onGround ? Math.min(0.14, Math.abs(f.vy) / 4500) : 0;
    const lying = f.rag > 0 || f.dead || f.stuck;
    const sp = f.stuck ? f.spk : null;
    const base = {
      facing: f.facing,
      t: sp ? sp.t : this.time,
      walk: moving,
      flash: f.hurt > 0 ? f.hurt / 0.22 : 0,
      weapon: f.weapon?.kind ?? null,
      swing,
      blocking: f.blocking,
      parryGlow: f.blocking && f.blockT <= PARRY_WINDOW,
      alpha: f.dead ? 0.55 : 1,
      squash: air,
      kick: f.kick,
      bomb: f.bomb,
      seed: f.seed,
      shut: f.stun > 0 || f.hurt > 0 || f.dead || lying,
    };
    if (sp && sp.up) {
      // влетел «на ногах» - висит на шипах в той же позе и анимации
      drawPill(c, f.avatar, f.x, f.y, { ...base, rot: sp.rot, walk: sp.walk, squash: sp.squash, swing: sp.swing, weapon: sp.weapon, blocking: sp.blocking, parryGlow: false });
    } else if (lying) {
      drawPill(c, f.avatar, f.x, f.y - RAD, { ...base, center: true, anchor: -20, rot: f.rot * f.facing, weapon: null, walk: 0, squash: 0 });
    } else {
      const lean = f.wallSlide ? -f.wall * 0.1 : 0;
      drawPill(c, f.avatar, f.x, f.y, { ...base, rot: f.slideT > 0 ? 1.35 : f.stun > 0 ? -0.18 : lean * f.facing });
    }
    if (f.team === "z") return;
    c.textAlign = "center";
    c.font = "bold 14px 'Trebuchet MS', sans-serif";
    c.lineWidth = 3;
    c.strokeStyle = "rgba(0,0,0,.7)";
    const ny = f.y - PILL_H - 18;
    if (!f.dead) {
      c.strokeText(f.name, f.x, ny);
      c.fillStyle = f === this.me ? "#ffffff" : "#ffd0d0";
      c.fillText(f.name, f.x, ny);
      if (this.scn && f !== this.me && this.scn.kind === "zombie") {
        c.fillStyle = "rgba(0,0,0,.6)";
        c.fillRect(f.x - 22, ny + 4, 44, 6);
        c.fillStyle = "#5fe36b";
        c.fillRect(f.x - 21, ny + 5, 42 * Math.max(0, f.hp / 100), 4);
      }
    }
  }

  private drawItem(c: CanvasRenderingContext2D, it: { kind: WeaponKind; x: number; y: number; age: number }) {
    const bob = Math.sin(it.age * 4) * 3;
    if (this.q !== "low") {
      const g = c.createRadialGradient(it.x, it.y - 14, 2, it.x, it.y - 14, 36);
      g.addColorStop(0, "rgba(255,240,150,.55)");
      g.addColorStop(1, "rgba(255,240,150,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(it.x, it.y - 14, 36, 0, Math.PI * 2);
      c.fill();
    }
    c.save();
    c.translate(it.x, it.y - 14 + bob);
    if (isGun(it.kind)) {
      const s = it.kind === "m4a1" || it.kind === "shotgun" ? 0.62 : 0.85;
      c.scale(s, s);
      c.translate(it.kind === "m4a1" || it.kind === "shotgun" ? -20 : -10, 0);
      drawGun(c, it.kind);
    } else {
      c.rotate(-Math.PI / 2 + 0.35);
      const long = it.kind === "hammer" || it.kind === "pole";
      const s = long ? 0.5 : 0.62;
      c.scale(s, s);
      c.translate(0, it.kind === "hammer" ? 30 : it.kind === "pole" ? 45 : 20);
      drawWeapon(c, it.kind);
    }
    c.restore();
    c.textAlign = "center";
    c.font = "bold 12px 'Trebuchet MS', sans-serif";
    c.fillStyle = "rgba(255,255,255,.85)";
    c.fillText(WEAPONS[it.kind].name, it.x, it.y - 44 + bob);
  }

  private drawHud(c: CanvasRenderingContext2D) {
    if (this.scn) {
      this.scn.drawHud(c);
      return;
    }
    const bar = (x: number, w: number, f: Fighter, left: boolean, wins: number) => {
      c.textAlign = left ? "left" : "right";
      c.font = "bold 20px 'Trebuchet MS', sans-serif";
      c.fillStyle = "#fff";
      c.lineWidth = 4;
      c.strokeStyle = "rgba(0,0,0,.6)";
      const tx = left ? x : x + w;
      c.strokeText(f.name, tx, 20);
      c.fillText(f.name, tx, 20);
      c.fillStyle = "rgba(0,0,0,.55)";
      c.fillRect(x - 3, 27, w + 6, 26);
      const pct = Math.max(0, f.hp / 100);
      c.fillStyle = pct > 0.5 ? "#5fe36b" : pct > 0.25 ? "#ffcf3f" : "#ff4d4d";
      const bw = w * pct;
      c.fillRect(left ? x : x + w - bw, 30, bw, 20);
      c.fillStyle = "rgba(255,255,255,.25)";
      c.fillRect(left ? x : x + w - bw, 30, bw, 6);
      // стамина
      c.fillStyle = "rgba(0,0,0,.55)";
      c.fillRect(x - 3, 56, w * 0.7 + 6, 14);
      const sp = Math.max(0, f.stamina / 100);
      c.fillStyle = f === this.me && this.lowSt > 0 && Math.floor(this.time * 12) % 2 ? "#ff4d4d" : "#4dc3ff";
      const sw = w * 0.7 * sp;
      c.fillRect(left ? x : x + w * 0.7 - sw, 59, sw, 8);
      // победы
      for (let i = 0; i < 2; i++) {
        const cx = left ? x + 8 + i * 22 : x + w - 8 - i * 22;
        c.beginPath();
        c.arc(cx, 90, 8, 0, Math.PI * 2);
        c.fillStyle = i < wins ? "#ffd23f" : "rgba(0,0,0,.5)";
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 2;
        c.stroke();
      }
      // оружие
      if (f.weapon) {
        c.font = "bold 15px 'Trebuchet MS', sans-serif";
        c.fillStyle = "#ffe27a";
        c.textAlign = left ? "left" : "right";
        c.fillText(WEAPONS[f.weapon.kind].name, left ? x + 60 : x + w - 60, 96);
        for (let i = 0; i < usesOf(f.weapon.kind); i++) {
          c.beginPath();
          const px = left ? x + 60 + 6 + i * 16 : x + w - 60 - 6 - i * 16;
          c.arc(px, 108, 5, 0, Math.PI * 2);
          c.fillStyle = i < f.weapon.uses ? "#ffe27a" : "rgba(0,0,0,.5)";
          c.fill();
        }
      }
    };
    bar(30, 470, this.me, true, this.myWins);
    bar(W - 570, 470, this.opp, false, this.oppWins);

    c.textAlign = "center";
    c.font = "bold 40px 'Trebuchet MS', sans-serif";
    c.lineWidth = 6;
    c.strokeStyle = "rgba(0,0,0,.7)";
    const left = Math.max(0, Math.ceil(ROUND_TIME - this.roundTime));
    c.strokeText(String(left), W / 2 - 20, 56);
    c.fillStyle = left < 10 ? "#ff6b6b" : "#fff";
    c.fillText(String(left), W / 2 - 20, 56);
    c.font = "bold 16px 'Trebuchet MS', sans-serif";
    c.fillStyle = "rgba(255,255,255,.8)";
    c.fillText(`Раунд ${this.round}  -  ${this.map.name}`, W / 2 - 20, 80);

    // центральные сообщения
    let msg = this.banner;
    let size = 72;
    if (this.phase === "countdown") {
      const n = Math.ceil(this.phaseT - 0.2);
      msg = n > 0 ? String(n) : "Бой!";
      size = 110;
    } else if (this.phase === "fight" && this.roundTime < 0.8) {
      msg = "Бой!";
      size = 90;
    }
    if (msg) {
      c.font = `bold ${size}px 'Trebuchet MS', sans-serif`;
      c.lineWidth = 10;
      c.strokeStyle = "rgba(0,0,0,.75)";
      c.strokeText(msg, W / 2, H / 2 - 40);
      c.fillStyle = "#fff";
      c.fillText(msg, W / 2, H / 2 - 40);
    }
  }
}
