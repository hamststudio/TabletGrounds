export type MeleeKind = "dagger" | "sword" | "bat" | "sledge" | "hammer" | "pole" | "axe";
export type GunKind = "pistol" | "revolver" | "m4a1" | "shotgun";
export type WeaponKind = MeleeKind | GunKind;

export interface GunStats {
  ammo: number;
  pellets: number;
  spread: number; // разброс (радианы)
  auto: boolean;
}

export interface WeaponStats {
  name: string;
  dmg: number;
  range: number;
  dur: number; // длительность замаха
  cd: number; // перезарядка
  kb: number; // отбрасывание
  stun: number;
  ragdoll?: boolean; // удар отправляет цель в рэгдолл
  gun?: GunStats;
}

export const FIST: WeaponStats = { name: "Кулак", dmg: 7, range: 50, dur: 0.26, cd: 0.36, kb: 260, stun: 0.22 };
export const BITE: WeaponStats = { name: "Укус", dmg: 9, range: 48, dur: 0.5, cd: 1.0, kb: 200, stun: 0.2 };

export const WEAPONS: Record<WeaponKind, WeaponStats> = {
  dagger: { name: "Кинжал", dmg: 11, range: 60, dur: 0.2, cd: 0.26, kb: 190, stun: 0.18 },
  sword: { name: "Меч", dmg: 17, range: 98, dur: 0.3, cd: 0.45, kb: 320, stun: 0.26 },
  bat: { name: "Бита", dmg: 19, range: 94, dur: 0.34, cd: 0.55, kb: 560, stun: 0.3 },
  sledge: { name: "Кувалда", dmg: 27, range: 98, dur: 0.44, cd: 0.8, kb: 480, stun: 0.34 },
  hammer: { name: "Огромный молот", dmg: 38, range: 132, dur: 0.6, cd: 1.15, kb: 680, stun: 0.45, ragdoll: true },
  pole: { name: "Шест", dmg: 13, range: 150, dur: 0.4, cd: 0.62, kb: 760, stun: 0.34 },
  axe: { name: "Топор", dmg: 24, range: 88, dur: 0.38, cd: 0.7, kb: 380, stun: 0.3 },
  pistol: { name: "Пистолет", dmg: 14, range: 640, dur: 0.12, cd: 0.3, kb: 90, stun: 0.08, gun: { ammo: 12, pellets: 1, spread: 0.02, auto: false } },
  revolver: { name: "Револьвер", dmg: 34, range: 780, dur: 0.14, cd: 0.7, kb: 220, stun: 0.14, gun: { ammo: 6, pellets: 1, spread: 0.015, auto: false } },
  m4a1: { name: "M4A1", dmg: 11, range: 720, dur: 0.08, cd: 0.095, kb: 60, stun: 0.06, gun: { ammo: 30, pellets: 1, spread: 0.05, auto: true } },
  shotgun: { name: "Дробовик", dmg: 9, range: 300, dur: 0.2, cd: 0.85, kb: 380, stun: 0.16, gun: { ammo: 6, pellets: 6, spread: 0.24, auto: false } },
};

/** Холодное оружие (арена и сценарии) */
export const WEAPON_KINDS: WeaponKind[] = ["dagger", "sword", "bat", "sledge", "hammer", "pole", "axe"];
/** Огнестрельное оружие (только режимы, где оно разрешено) */
export const GUN_KINDS: WeaponKind[] = ["pistol", "revolver", "m4a1", "shotgun"];
export const WEAPON_USES = 3;

export function isGun(k: WeaponKind | null | undefined): boolean {
  return !!k && !!WEAPONS[k].gun;
}

export function usesOf(k: WeaponKind): number {
  return WEAPONS[k].gun?.ammo ?? WEAPON_USES;
}
