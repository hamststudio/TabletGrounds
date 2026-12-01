import type { Avatar } from "@/lib/items";
import type { WeaponKind } from "./weapons";

export type Quality = "low" | "standard" | "high";
export type Scenario = "zombie" | "bomb";

export interface Input {
  left: boolean;
  right: boolean;
  block: boolean;
  attack: boolean;
  attackP: boolean;
  jumpP: boolean;
  slideP: boolean;
}

export const newInput = (): Input => ({ left: false, right: false, block: false, attack: false, attackP: false, jumpP: false, slideP: false });

/** поза бойца в момент, когда он напоролся на шипы (замораживается) */
export interface StuckPose {
  up: boolean; // true - влетел «на ногах» (прыжок/бег/скольжение), false - влетел рэгдоллом
  rot: number;
  swing: number;
  weapon: WeaponKind | null;
  blocking: boolean;
  walk: number;
  squash: number;
  t: number; // «замороженное» время анимации
}

export interface NetLink {
  send(ev: string, data: unknown): void;
}

export interface Stats {
  damage: number;
  distance: number;
  moves: number;
  parries: number;
  speedBonus: number;
  roundsWon: number;
  kills: number;
}

export interface CoinBreakdown {
  damage: number;
  movement: number;
  speed: number;
  parry: number;
  bonus: number;
  total: number;
}

export interface MatchResult {
  won: boolean;
  forfeit: boolean;
  quit: boolean;
  myWins: number;
  oppWins: number;
  stats: Stats;
  coins: CoinBreakdown;
  mapName: string;
  scenario?: Scenario;
  kills?: number;
  time?: number;
}

export interface PlayerInfo {
  id: string;
  name: string;
  avatar: Avatar;
}

export type AtkKind = WeaponKind | "fist" | "slide" | "bite";

export interface Atk {
  x: number;
  y: number;
  f: 1 | -1;
  k: AtkKind;
  from?: string;
}

export interface HitRes {
  r: "miss" | "hit" | "block" | "parry";
  dmg: number;
}

export interface Half {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  part: "top" | "bottom";
  avatar: Avatar;
  facing: 1 | -1;
  life: number;
}

export interface Fighter {
  id: string;
  name: string;
  avatar: Avatar;
  remote: boolean;
  team: "p" | "z";
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  facing: 1 | -1;
  hp: number;
  stamina: number;
  onGround: boolean;
  air: number;
  airJumps: number;
  slideT: number;
  slideCd: number;
  hitSlide: boolean;
  attackT: number;
  attackDur: number;
  attackCd: number;
  hitDone: boolean;
  weapon: { kind: WeaponKind; uses: number } | null;
  blocking: boolean;
  blockT: number;
  blockCd: number;
  stun: number;
  hurt: number;
  invuln: number;
  regenDelay: number;
  lowStam: number;
  dead: boolean;
  input: Input;
  stats: Stats;
  /* физика и паркур */
  rag: number; // время рэгдолла (сек)
  rot: number;
  trot: number;
  vrot: number;
  split: boolean;
  stuck: boolean;
  spk: StuckPose | null;
  impactCd: number;
  wall: -1 | 0 | 1;
  wallT: number;
  wallSlide: boolean;
  /* сценарии */
  spd: number;
  spec: boolean;
  bomb: number;
  kick: number;
  deadT: number;
  lastHit: string;
  seed: number;
}

export function newFighter(p: PlayerInfo, remote: boolean): Fighter {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    remote,
    team: "p",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    facing: 1,
    hp: 100,
    stamina: 100,
    onGround: false,
    air: 1,
    airJumps: 1,
    slideT: 0,
    slideCd: 0,
    hitSlide: false,
    attackT: 0,
    attackDur: 0.3,
    attackCd: 0,
    hitDone: true,
    weapon: null,
    blocking: false,
    blockT: 0,
    blockCd: 0,
    stun: 0,
    hurt: 0,
    invuln: 0,
    regenDelay: 0,
    lowStam: 0,
    dead: false,
    input: newInput(),
    stats: { damage: 0, distance: 0, moves: 0, parries: 0, speedBonus: 0, roundsWon: 0, kills: 0 },
    rag: 0,
    rot: 0,
    trot: 0,
    vrot: 0,
    split: false,
    stuck: false,
    spk: null,
    impactCd: 0,
    wall: 0,
    wallT: 0,
    wallSlide: false,
    spd: 1,
    spec: false,
    bomb: 0,
    kick: 0,
    deadT: 0,
    lastHit: "",
    seed: Math.random() * 10,
  };
}
