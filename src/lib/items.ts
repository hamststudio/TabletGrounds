export interface Avatar {
  color1: string;
  color2: string;
  face: string;
  clothes: string;
  accessory: string;
}

export type Graphics = "low" | "standard" | "high";

export interface Settings {
  blood: boolean;
  accent: string;
  graphics: Graphics;
}

export const GRAPHICS_LEVELS: Graphics[] = ["low", "standard", "high"];

export interface Profile {
  username: string;
  coins: number;
  avatar: Avatar;
  owned: string[];
  settings: Settings;
  wins: number;
  losses: number;
}

export type Category = "face" | "clothes" | "accessory";

export interface ShopItem {
  id: string;
  name: string;
  price: number;
}

export const FACES: ShopItem[] = [
  { id: "smile", name: "Улыбка", price: 0 },
  { id: "angry", name: "Злой", price: 60 },
  { id: "sleepy", name: "Сонный", price: 60 },
  { id: "cool", name: "Крутой", price: 120 },
  { id: "shock", name: "Шок", price: 90 },
  { id: "smirk", name: "Ухмылка", price: 100 },
  { id: "cat", name: "Кот", price: 160 },
  { id: "robot", name: "Робот", price: 220 },
  { id: "wink", name: "Подмигивание", price: 70 },
  { id: "love", name: "Влюблённый", price: 110 },
  { id: "xeyes", name: "Нокаут", price: 90 },
  { id: "cry", name: "Плакса", price: 80 },
  { id: "starry", name: "Звёздные глаза", price: 140 },
  { id: "cyclops", name: "Циклоп", price: 150 },
  { id: "vampire", name: "Вампир", price: 190 },
  { id: "evil", name: "Злодей", price: 170 },
  { id: "zombie", name: "Зомби", price: 130 },
];

export const CLOTHES: ShopItem[] = [
  { id: "none", name: "Без одежды", price: 0 },
  { id: "tshirt", name: "Футболка", price: 80 },
  { id: "hoodie", name: "Худи", price: 140 },
  { id: "suit", name: "Костюм", price: 200 },
  { id: "armor", name: "Броня", price: 260 },
  { id: "stripes", name: "Тельняшка", price: 120 },
  { id: "cape", name: "Плащ", price: 240 },
  { id: "pajama", name: "Пижама", price: 100 },
  { id: "overalls", name: "Комбинезон", price: 150 },
  { id: "jersey", name: "Спорт-форма", price: 130 },
  { id: "labcoat", name: "Халат врача", price: 160 },
  { id: "hawaii", name: "Гавайка", price: 130 },
  { id: "ninja", name: "Ниндзя", price: 220 },
  { id: "scarf", name: "Шарф", price: 110 },
  { id: "camo", name: "Камуфляж", price: 140 },
  { id: "golden", name: "Золотой доспех", price: 450 },
  { id: "tiger", name: "Тигровая шкура", price: 180 },
  { id: "raincoat", name: "Дождевик", price: 120 },
  { id: "chainmail", name: "Кольчуга", price: 230 },
  { id: "leather", name: "Косуха", price: 190 },
  { id: "santa", name: "Костюм Деда Мороза", price: 170 },
  { id: "denim", name: "Джинсовка", price: 130 },
  { id: "prison", name: "Роба заключённого", price: 110 },
  { id: "puffer", name: "Пуховик", price: 150 },
  { id: "spacesuit", name: "Скафандр", price: 320 },
  { id: "bee", name: "Пчёлка", price: 100 },
];

export const ACCESSORIES: ShopItem[] = [
  { id: "none", name: "Нет", price: 0 },
  { id: "cap", name: "Кепка", price: 70 },
  { id: "tophat", name: "Цилиндр", price: 150 },
  { id: "crown", name: "Корона", price: 400 },
  { id: "horns", name: "Рожки", price: 130 },
  { id: "glasses", name: "Очки", price: 90 },
  { id: "headband", name: "Повязка", price: 60 },
  { id: "halo", name: "Нимб", price: 300 },
  { id: "helmet", name: "Шлем", price: 180 },
  { id: "bow", name: "Бант", price: 80 },
  { id: "mustache", name: "Усы", price: 110 },
  { id: "propeller", name: "Пропеллер", price: 170 },
  { id: "wizard", name: "Шляпа мага", price: 200 },
  { id: "pirate", name: "Пиратка", price: 190 },
  { id: "cowboy", name: "Ковбойская шляпа", price: 160 },
  { id: "chef", name: "Поварской колпак", price: 140 },
  { id: "monocle", name: "Монокль", price: 120 },
  { id: "eyepatch", name: "Повязка на глаз", price: 100 },
  { id: "headphones", name: "Наушники", price: 150 },
  { id: "beanie", name: "Шапка с бубоном", price: 90 },
  { id: "bunny", name: "Заячьи уши", price: 170 },
  { id: "unicorn", name: "Единорог", price: 280 },
  { id: "flower", name: "Цветок", price: 70 },
  { id: "antenna", name: "Антенны", price: 90 },
  { id: "flame", name: "Огненный венец", price: 350 },
  { id: "viking", name: "Шлем викинга", price: 210 },
  { id: "sombrero", name: "Сомбреро", price: 150 },
  { id: "party", name: "Праздничный колпак", price: 80 },
  { id: "santahat", name: "Новогодний колпак", price: 120 },
  { id: "straw", name: "Соломенная шляпа", price: 100 },
  { id: "goggles", name: "Очки пилота", price: 160 },
  { id: "shades", name: "Тёмные очки", price: 130 },
  { id: "laurel", name: "Лавровый венок", price: 260 },
  { id: "bandana", name: "Бандана", price: 70 },
  { id: "catears", name: "Кошачьи ушки", price: 140 },
  { id: "afro", name: "Афро-парик", price: 170 },
  { id: "mohawk", name: "Ирокез", price: 150 },
];

export const CATALOG: Record<Category, ShopItem[]> = {
  face: FACES,
  clothes: CLOTHES,
  accessory: ACCESSORIES,
};

export const CATEGORY_NAMES: Record<Category, string> = {
  face: "Лица",
  clothes: "Одежда",
  accessory: "Аксессуары",
};

export const PILL_COLORS = [
  "#ff4d6d",
  "#ff8a3d",
  "#ffd23f",
  "#7ddc5a",
  "#2fd1a5",
  "#3ec1ff",
  "#4c6fff",
  "#9b5cff",
  "#ff6ad5",
  "#f2f2f7",
  "#8d94b8",
  "#2a2d3e",
  "#c1121f",
  "#ffb3c6",
  "#a0e7e5",
  "#b8f2a0",
  "#ffd6a5",
  "#e6b422",
  "#7a1fa2",
  "#0b6e4f",
  "#1b9aaa",
  "#5e3b2a",
  "#d9d9e3",
  "#ff9ecb",
];

export const ACCENT_COLORS = [
  { id: "#ff4d6d", name: "Малина" },
  { id: "#ff8a3d", name: "Апельсин" },
  { id: "#ffd23f", name: "Лимон" },
  { id: "#7ddc5a", name: "Лайм" },
  { id: "#2fd1a5", name: "Мята" },
  { id: "#3ec1ff", name: "Лёд" },
  { id: "#4c6fff", name: "Индиго" },
  { id: "#9b5cff", name: "Фиалка" },
  { id: "#ff6ad5", name: "Фуксия" },
];

export const DEFAULT_AVATAR: Avatar = {
  color1: "#ff4d6d",
  color2: "#f2f2f7",
  face: "smile",
  clothes: "none",
  accessory: "none",
};

export function itemKey(cat: Category, id: string) {
  return `${cat}:${id}`;
}

export function defaultProfile(username: string): Profile {
  return {
    username,
    coins: 150,
    avatar: { ...DEFAULT_AVATAR },
    owned: [],
    settings: { blood: false, accent: "#ff4d6d", graphics: "standard" },
    wins: 0,
    losses: 0,
  };
}

export function isOwned(p: Profile, cat: Category, id: string) {
  const item = CATALOG[cat].find((i) => i.id === id);
  if (!item) return false;
  return item.price === 0 || p.owned.includes(itemKey(cat, id));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomAvatar(): Avatar {
  return {
    color1: pick(PILL_COLORS),
    color2: pick(PILL_COLORS),
    face: pick(FACES).id,
    clothes: pick(CLOTHES).id,
    accessory: pick(ACCESSORIES).id,
  };
}

export function sanitizeAvatar(a: Partial<Avatar> | undefined): Avatar {
  const d = DEFAULT_AVATAR;
  const x = a || {};
  return {
    color1: typeof x.color1 === "string" ? x.color1 : d.color1,
    color2: typeof x.color2 === "string" ? x.color2 : d.color2,
    face: FACES.some((f) => f.id === x.face) ? (x.face as string) : d.face,
    clothes: CLOTHES.some((f) => f.id === x.clothes) ? (x.clothes as string) : d.clothes,
    accessory: ACCESSORIES.some((f) => f.id === x.accessory) ? (x.accessory as string) : d.accessory,
  };
}
