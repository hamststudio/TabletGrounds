import type { Game } from "./engine";
import { FIST, WEAPONS } from "./weapons";

export type Difficulty = "easy" | "medium" | "hard";

interface Level {
  think: number; // период принятия решений
  block: number; // шанс блока
  aggr: number; // агрессия
  slide: number; // шанс скольжения
  item: number; // стремление к оружию
}

const LEVELS: Record<Difficulty, Level> = {
  easy: { think: 0.34, block: 0.1, aggr: 0.45, slide: 0, item: 0.5 },
  medium: { think: 0.18, block: 0.38, aggr: 0.75, slide: 0.08, item: 0.85 },
  hard: { think: 0.07, block: 0.7, aggr: 1, slide: 0.2, item: 1 },
};

type Goal = "foe" | "item";

/* ---------- навигация по платформам ---------- */
interface Plat {
  x: number;
  y: number;
  w: number;
}

/** шаг маршрута: «прыжок» на платформу выше/рядом или «спуск» вниз */
interface Nav {
  from: Plat;
  to: Plat;
  kind: "jump" | "drop";
  x: number; // точка разбега (прыжок) или точка схода с края (спуск)
  dbl: boolean; // нужен двойной прыжок
  t0: number;
}

const UP_MAX = 180; // максимальная высота, которую берёт двойной прыжок (с запасом)
const DBL_DY = 95; // выше этого одного прыжка не хватает
const UP_GAP = 160; // макс. горизонтальный разрыв при прыжке вверх/вбок
const DROP_GAP = 115; // насколько от края может быть нижняя платформа

const gapBetween = (a: Plat, b: Plat) => Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
const gapToPoint = (x: number, b: Plat) => (x < b.x ? b.x - x : x > b.x + b.w ? x - (b.x + b.w) : 0);
const clampTo = (x: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, x)));

export class Bot {
  private lv: Level;
  private timer = 0;
  private moveDir = 0;
  private blockUntil = 0;
  private clock = 0;
  /* цель бота: идти за оружием или за игроком. Выбор «закрепляется» на время,
     чтобы бот не метался между предметом и соперником */
  private goal: Goal = "foe";
  private goalItem = -1;
  private goalUntil = 0;
  private nextPick = 0;
  /* текущий шаг маршрута по платформам */
  private nav: Nav | null = null;
  private navBan = 0;

  constructor(private g: Game, diff: Difficulty) {
    this.lv = LEVELS[diff];
  }

  update(dt: number) {
    const g = this.g;
    const me = g.opp;
    const foe = g.me;
    this.clock += dt;
    me.input.block = this.clock < this.blockUntil;
    if (me.dead || foe.dead || me.stun > 0 || me.rag > 0 || me.stuck) {
      me.input.left = me.input.right = false;
      this.nav = null;
      return;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = this.lv.think * (0.7 + Math.random() * 0.6);
      this.think();
    }
    me.input.left = this.moveDir < 0;
    me.input.right = this.moveDir > 0;

    // маршрут по платформам: разбег, прыжок (двойной), спуск
    if (this.nav) this.runNav();

    // экстренное восстановление в воздухе
    if (!me.onGround && me.vy > 0 && !g.groundAt(me.x, me.y, 4) && me.y > g.lowest - 40) {
      const target = this.nearestPlatformX(me.x);
      this.moveDir = target > me.x ? 1 : -1;
      me.input.left = this.moveDir < 0;
      me.input.right = this.moveDir > 0;
      if (me.airJumps > 0 && me.stamina >= 14 && me.y > g.lowest + 10) me.input.jumpP = true;
      // прыжок от стены, если прижало к ней при падении
      else if (me.wallT > 0 && me.wall !== 0 && me.stamina >= 12 && me.y > g.lowest + 40) me.input.jumpP = true;
    }
  }

  private nearestPlatformX(x: number) {
    let best = x;
    let bd = Infinity;
    for (const p of this.g.platforms) {
      const cx = Math.min(p.x + p.w - 20, Math.max(p.x + 20, x));
      const d = Math.abs(cx - x) + Math.abs(p.y - this.g.lowest) * 0.3;
      if (d < bd) {
        bd = d;
        best = cx;
      }
    }
    return best;
  }

  /* ---------- навигация ---------- */

  /** платформа, на которой стоят в точке (x, y) */
  private onPlat(x: number, y: number, tol: number): Plat | null {
    for (const p of this.g.platforms) {
      if (Math.abs(p.y - y) <= tol && x >= p.x - 10 && x <= p.x + p.w + 10) return p;
    }
    return null;
  }

  /** платформа под целью (стоящей или в воздухе) */
  private platAt(x: number, y: number, standing: boolean): Plat | null {
    return (standing ? this.onPlat(x, y, 8) : null) ?? this.g.groundAt(x, y, 8);
  }

  /** точка, с которой можно сойти с края платформы a, чтобы упасть на b */
  private dropExit(a: Plat, b: Plat, fromX: number): number | null {
    let best: number | null = null;
    let bc = Infinity;
    for (const c of [a.x - 22, a.x + a.w + 22]) {
      const gp = gapToPoint(c, b);
      if (gp > DROP_GAP) continue;
      const cost = Math.abs(fromX - c) + gp * 2;
      if (cost < bc) {
        bc = cost;
        best = c;
      }
    }
    return best;
  }

  /** можно ли перебраться с платформы a на платформу b за один шаг */
  private linked(a: Plat, b: Plat) {
    if (a === b) return false;
    const dy = a.y - b.y;
    if (dy >= -10) return dy <= UP_MAX && gapBetween(a, b) <= UP_GAP;
    return this.dropExit(a, b, (a.x + a.w / 2)) !== null;
  }

  /** кратчайший маршрут между платформами (поиск в ширину) */
  private route(from: Plat, to: Plat): Plat[] | null {
    const ps = this.g.platforms as Plat[];
    const prev = new Map<Plat, Plat | null>();
    prev.set(from, null);
    const queue: Plat[] = [from];
    while (queue.length) {
      const c = queue.shift()!;
      if (c === to) break;
      for (const n of ps) {
        if (prev.has(n) || !this.linked(c, n)) continue;
        prev.set(n, c);
        queue.push(n);
      }
    }
    if (!prev.has(to)) return null;
    const path: Plat[] = [to];
    let cur = to;
    for (;;) {
      const pr = prev.get(cur);
      if (!pr) break;
      path.push(pr);
      cur = pr;
    }
    return path.reverse();
  }

  /** сколько переходов до платформы с предметом (0 - та же, null - не добраться) */
  private hopsTo(x: number, y: number): number | null {
    const me = this.g.opp;
    const here = this.onPlat(me.x, me.y, 4);
    const there = this.platAt(x, y, true);
    if (!here || !there) return null;
    if (here === there) return 0;
    const path = this.route(here, there);
    return path ? path.length - 1 : null;
  }

  /** построить следующий шаг маршрута к цели, если она на другой платформе */
  private planNav(tPlat: Plat | null, tx: number, ty: number, range: number): Nav | null {
    const g = this.g;
    const me = g.opp;
    if (!tPlat || !me.onGround || this.clock < this.navBan) return null;
    const from = this.onPlat(me.x, me.y, 4);
    if (!from || from === tPlat) return null;
    // уже можем ударить - маршрут не нужен
    if (Math.abs(tx - me.x) <= range + 30 && Math.abs(ty - me.y) < 90) return null;
    const path = this.route(from, tPlat);
    if (!path || path.length < 2) return null;
    const to = path[1];
    const old = this.nav && this.nav.from === from && this.nav.to === to ? this.nav : null;
    const t0 = old ? old.t0 : this.clock;
    if (this.clock - t0 > 7) {
      // не получается - временно возвращаемся к обычному поведению
      this.navBan = this.clock + 2;
      return null;
    }
    const dy = from.y - to.y;
    if (dy < -10) {
      const x = this.dropExit(from, to, me.x);
      return x === null ? null : { from, to, kind: "drop", x, dbl: false, t0 };
    }
    // прыжок: разбег с точки, откуда проще попасть на платформу
    const lim0 = g.map.spikes ? g.map.minX + 90 : -Infinity;
    const lim1 = g.map.spikes ? g.map.maxX - 90 : Infinity;
    const a0 = Math.max(from.x + 12, lim0);
    const a1 = Math.min(from.x + from.w - 12, lim1);
    const ins = Math.min(25, Math.max(4, to.w / 2 - 6));
    const b0 = to.x + ins;
    const b1 = to.x + to.w - ins;
    const o0 = Math.max(a0, b0);
    const o1 = Math.min(a1, b1);
    const x = o0 <= o1 ? clampTo(me.x, o0, o1) : b0 > a1 ? a1 : a0;
    return { from, to, kind: "jump", x, dbl: dy > DBL_DY, t0 };
  }

  /** покадровое исполнение шага маршрута */
  private runNav() {
    const g = this.g;
    const me = g.opp;
    const nav = this.nav;
    if (!nav) return;
    if (me.input.block) return;
    const setDir = (d: number) => {
      me.input.left = d < 0;
      me.input.right = d > 0;
    };
    if (me.onGround) {
      if (this.onPlat(me.x, me.y, 4) !== nav.from) {
        // приземлились на другой платформе - сразу планируем следующий шаг
        this.nav = null;
        this.timer = 0;
        return;
      }
      const dx = nav.x - me.x;
      if (nav.kind === "drop") {
        setDir(dx >= 0 ? 1 : -1);
        return;
      }
      if (Math.abs(dx) > 6) {
        setDir(dx > 0 ? 1 : -1);
        return;
      }
      // на месте: прыгаем, когда хватает выносливости на (двойной) прыжок
      setDir(0);
      if (me.stamina >= (nav.dbl ? 34 : 18) && me.attackT <= 0 && me.stun <= 0 && !me.blocking) {
        me.input.jumpP = true;
        const ins = Math.min(25, Math.max(4, nav.to.w / 2 - 6));
        setDir(clampTo(me.x, nav.to.x + ins, nav.to.x + nav.to.w - ins) - me.x);
      }
      return;
    }
    // в воздухе: тянемся к платформе и при необходимости делаем второй прыжок
    if (nav.kind === "drop" && me.y < nav.from.y + 28) {
      setDir(nav.x < nav.from.x + nav.from.w / 2 ? -1 : 1);
      return;
    }
    const ins = Math.min(25, Math.max(4, nav.to.w / 2 - 6));
    const d = clampTo(me.x, nav.to.x + ins, nav.to.x + nav.to.w - ins) - me.x;
    me.input.left = d < -8;
    me.input.right = d > 8;
    if (nav.kind === "jump" && me.airJumps > 0 && me.stamina >= 14 && me.stun <= 0 && me.vy > -60 && me.y > nav.to.y - 14) {
      me.input.jumpP = true;
    }
    if (me.y > nav.from.y + 300 || (me.vy > 0 && me.airJumps <= 0 && me.y > nav.to.y + 60)) this.nav = null;
  }

  /** выбираем, куда идти: к оружию или к игроку (и держимся выбора) */
  private chooseGoal(dist: number, range: number) {
    const g = this.g;
    const me = g.opp;
    const foe = g.me;
    const items = g.itemList;
    if (me.weapon) {
      this.goal = "foe";
      return;
    }
    if (this.goal === "item") {
      const cur = items.find((i) => i.id === this.goalItem);
      const reached = cur && Math.abs(cur.x - me.x) < 10 && Math.abs(cur.y - me.y) < 40;
      const foeThreat = foe.attackT > 0 && dist < range + 40;
      if (!cur || reached || this.clock > this.goalUntil || foeThreat) {
        this.goal = "foe";
        this.nextPick = this.clock + 1.5;
      }
      return;
    }
    if (this.clock < this.nextPick) return;
    this.nextPick = this.clock + 0.8;
    let best: { id: number; x: number; d: number; hops: number } | null = null;
    for (const it of items) {
      if (it.y >= g.lowest + 5) continue;
      const d = Math.abs(it.x - me.x);
      let cost = -1;
      let hops = 0;
      const h = this.hopsTo(it.x, it.y);
      if (d < 520 && it.y >= me.y - 140 && it.y <= me.y + 90 && (h === 0 || !me.onGround)) cost = d;
      else if (d < 800 && me.onGround) {
        // предмет на другой платформе: берём, если до неё можно добраться по маршруту
        if (h !== null && h > 0 && h <= 3) {
          hops = h;
          cost = d + h * 120;
        }
      }
      if (cost >= 0 && (!best || cost < best.d)) best = { id: it.id, x: it.x, d: cost, hops };
    }
    if (!best) return;
    // оружие стоит того, если оно заметно ближе соперника или соперник далеко
    const worth = best.d < dist * 1.1 || dist > 260;
    if (worth && Math.random() < this.lv.item) {
      this.goal = "item";
      this.goalItem = best.id;
      this.goalUntil = this.clock + 2.5 + best.d / 250 + best.hops * 1.5;
    }
  }

  private think() {
    const g = this.g;
    const lv = this.lv;
    const me = g.opp;
    const foe = g.me;
    const dx = foe.x - me.x;
    const dist = Math.abs(dx);
    const dir = dx >= 0 ? 1 : -1;
    const st = me.weapon ? WEAPONS[me.weapon.kind] : FIST;
    const range = st.range;

    this.chooseGoal(dist, range);
    const item = this.goal === "item" ? g.itemList.find((i) => i.id === this.goalItem) : undefined;
    const itemTarget: number | null = item ? item.x : null;

    // если цель на другой платформе - строим маршрут (запрыгнуть, перепрыгнуть, спуститься)
    if (me.onGround) {
      const tPlat = item ? this.platAt(item.x, item.y, true) : this.platAt(foe.x, foe.y, foe.onGround);
      this.nav = this.planNav(tPlat, item ? item.x : foe.x, item ? item.y : foe.y, range);
    }
    const navOn = this.nav !== null;

    let moveDir = 0;
    if (item && itemTarget !== null) {
      moveDir = Math.abs(itemTarget - me.x) > 8 ? (itemTarget > me.x ? 1 : -1) : 0;
      // предмет выше - подпрыгиваем
      if (!navOn && me.onGround && item.y < me.y - 60 && Math.abs(itemTarget - me.x) < 200 && me.stamina >= 16 && Math.random() < 0.6) me.input.jumpP = true;
    } else if (dist > range * 0.8) {
      moveDir = dir;
    } else if (dist < range * 0.35 && Math.random() < 0.35) {
      moveDir = -dir;
    } else if (Math.random() < 0.15) {
      moveDir = Math.random() < 0.5 ? -1 : 1;
    }

    // замок: держимся подальше от стен с шипами
    if (g.map.spikes) {
      if (me.x < g.map.minX + 70) moveDir = 1;
      else if (me.x > g.map.maxX - 70) moveDir = -1;
    }

    // защита от падения
    if (navOn) moveDir = 0;
    if (moveDir !== 0 && me.onGround) {
      const ahead = g.groundAt(me.x + moveDir * 46, me.y, 12);
      if (!ahead) {
        const far = g.groundAt(me.x + moveDir * 190, me.y, 100);
        const reachable = far && far.y <= me.y + 70 && far.y >= me.y - 110;
        if (reachable && me.stamina >= 16 && (itemTarget !== null || dist > range || foe.y < me.y + 10)) {
          me.input.jumpP = true;
        } else moveDir = 0;
      }
    }
    this.moveDir = moveDir;

    // прыжок к цели выше
    if (this.goal === "foe" && !navOn) {
      if (me.onGround && foe.y < me.y - 70 && dist < 280 && Math.random() < 0.5 && me.stamina >= 16) me.input.jumpP = true;
      else if (me.onGround && Math.random() < 0.02 * lv.aggr && me.stamina > 60) me.input.jumpP = true;
    }

    // скольжение
    if (this.goal === "foe" && !navOn && me.onGround && dist > 150 && dist < 340 && me.stamina > 55 && Math.random() < lv.slide && g.groundAt(me.x + dir * 150, me.y, 12)) {
      me.facing = dir as 1 | -1;
      me.input.left = false;
      me.input.right = false;
      this.moveDir = dir;
      me.input.slideP = true;
    }

    // блок
    if (foe.attackT > 0 && !foe.hitDone && dist < (foe.weapon ? WEAPONS[foe.weapon.kind].range : FIST.range) + 30 && Math.random() < lv.block) {
      this.blockUntil = this.clock + 0.3 + Math.random() * 0.2;
      this.moveDir = 0;
    }

    // атака
    if (dist <= range && Math.abs(foe.y - me.y) < 90 && me.attackCd <= 0 && this.clock >= this.blockUntil && Math.random() < lv.aggr) {
      me.input.attackP = true;
    }
  }
}
