import type { Quality } from "./types";

export const W = 1280;
export const H = 720;

export type MapId = "colosseum" | "office" | "castle" | "street" | "subway";

export interface Platform {
  x: number;
  y: number; // верхняя грань
  w: number;
  solid?: boolean; // боковые стены (здания)
  style: "plank" | "sand" | "stone" | "floor" | "desk" | "shelf" | "castlefloor" | "rampart" | "pavement" | "bench" | "bin" | "track" | "metro" | "walkway";
}

/** Зона шипов на боковой стене (side: -1 левая стена, 1 правая) */
export interface SpikeZone {
  side: -1 | 1;
  y0: number;
  y1: number;
}

export interface MapDef {
  id: MapId;
  name: string;
  platforms: Platform[];
  minX: number;
  maxX: number;
  killY: number;
  spawnL: number;
  spawnR: number;
  spawnY: number;
  backWall: boolean; // кровь может ложиться на заднюю стену
  glass: boolean;
  spikes?: SpikeZone[];
  train?: boolean;
  trainTop?: number;
  scenarioOnly?: boolean;
}

export const GLASS_L = 100;
export const GLASS_R = 1180;
/** расстояние от границы, при котором тело касается шипов */
export const SPIKE_REACH = 12;

export const MAPS: Record<MapId, MapDef> = {
  colosseum: {
    id: "colosseum",
    name: "Колизей",
    platforms: [
      { x: 0, y: 600, w: 1280, style: "sand" },
      { x: 290, y: 470, w: 200, style: "stone" },
      { x: 790, y: 470, w: 200, style: "stone" },
      { x: 540, y: 350, w: 200, style: "stone" },
    ],
    minX: 82,
    maxX: 1198,
    killY: 900,
    spawnL: 260,
    spawnR: 1020,
    spawnY: 600,
    backWall: true,
    glass: false,
  },
  office: {
    id: "office",
    name: "Офис",
    platforms: [
      { x: GLASS_L, y: 600, w: GLASS_R - GLASS_L, solid: false, style: "floor" },
      { x: 230, y: 520, w: 200, style: "desk" },
      { x: 850, y: 520, w: 200, style: "desk" },
      { x: 520, y: 420, w: 240, style: "shelf" },
    ],
    minX: GLASS_L + 22,
    maxX: GLASS_R - 22,
    killY: 840,
    spawnL: 260,
    spawnR: 1020,
    spawnY: 600,
    backWall: true,
    glass: true,
  },
  castle: {
    id: "castle",
    name: "Замок",
    platforms: [
      { x: 0, y: 600, w: 1280, style: "castlefloor" },
      { x: 250, y: 470, w: 200, style: "rampart" },
      { x: 830, y: 470, w: 200, style: "rampart" },
      { x: 540, y: 350, w: 200, style: "rampart" },
    ],
    minX: 84,
    maxX: W - 84,
    killY: 900,
    spawnL: 260,
    spawnR: 1020,
    spawnY: 600,
    backWall: true,
    glass: false,
    spikes: [
      { side: -1, y0: 190, y1: 490 },
      { side: 1, y0: 190, y1: 490 },
    ],
  },
  street: {
    id: "street",
    name: "Улица",
    platforms: [
      { x: 0, y: 600, w: 1280, style: "pavement" },
      { x: 230, y: 548, w: 140, style: "bench" },
      { x: 520, y: 552, w: 50, style: "bin" },
      { x: 705, y: 552, w: 50, style: "bin" },
      { x: 910, y: 548, w: 140, style: "bench" },
    ],
    minX: 82,
    maxX: 1198,
    killY: 900,
    spawnL: 150,
    spawnR: 1130,
    spawnY: 600,
    backWall: true,
    glass: false,
  },
  subway: {
    id: "subway",
    name: "Метро",
    platforms: [
      { x: 0, y: 600, w: 1280, style: "track" },
      { x: 70, y: 470, w: 300, style: "metro" },
      { x: 910, y: 470, w: 300, style: "metro" },
      { x: 520, y: 380, w: 240, style: "walkway" },
    ],
    minX: 82,
    maxX: 1198,
    killY: 900,
    spawnL: 420,
    spawnR: 860,
    spawnY: 600,
    backWall: true,
    glass: false,
    train: true,
    trainTop: 490,
    scenarioOnly: true,
  },
};

/** Карты арены (метро - только для сценария) */
export const MAP_IDS = (Object.keys(MAPS) as MapId[]).filter((id) => !MAPS[id].scenarioOnly);

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ---------- Отрисовка статического фона ---------- */

function skyline(ctx: CanvasRenderingContext2D, rnd: () => number, baseY: number, color: string, minH: number, maxH: number, lit: string | null) {
  let x = -20;
  while (x < W + 20) {
    const w = 50 + rnd() * 80;
    const h = minH + rnd() * (maxH - minH);
    ctx.fillStyle = color;
    ctx.fillRect(x, baseY - h, w, h + 400);
    if (lit) {
      ctx.fillStyle = lit;
      for (let wy = baseY - h + 10; wy < baseY - 6; wy += 16) {
        for (let wx = x + 8; wx < x + w - 10; wx += 14) {
          if (rnd() > 0.55) ctx.fillRect(wx, wy, 6, 8);
        }
      }
    }
    x += w + 4;
  }
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform, mapId: MapId) {
  ctx.lineJoin = "round";
  switch (p.style) {
    case "castlefloor": {
      const g = ctx.createLinearGradient(0, p.y, 0, H);
      g.addColorStop(0, "#6a667e");
      g.addColorStop(1, "#3a374a");
      ctx.fillStyle = g;
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = "#8e8aa6";
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.strokeStyle = "rgba(0,0,0,.3)";
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        const yy = p.y + 5 + row * 28;
        ctx.beginPath();
        ctx.moveTo(p.x, yy);
        ctx.lineTo(p.x + p.w, yy);
        ctx.stroke();
        for (let x = (row % 2) * 45; x < p.w; x += 90) {
          ctx.beginPath();
          ctx.moveTo(p.x + x, yy);
          ctx.lineTo(p.x + x, yy + 28);
          ctx.stroke();
        }
      }
      break;
    }
    case "rampart": {
      ctx.fillStyle = "#615d75";
      ctx.fillRect(p.x, p.y, p.w, 26);
      ctx.fillStyle = "#8e8aa6";
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, 26);
      for (let x = 20; x < p.w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(p.x + x, p.y + 5);
        ctx.lineTo(p.x + x, p.y + 26);
        ctx.stroke();
      }
      // арка под зубцами
      ctx.fillStyle = "#3d3a4d";
      ctx.beginPath();
      ctx.moveTo(p.x + p.w / 2 - 34, p.y + 26);
      ctx.lineTo(p.x + p.w / 2 - 34, p.y + 52);
      ctx.arc(p.x + p.w / 2, p.y + 52, 34, Math.PI, 0);
      ctx.lineTo(p.x + p.w / 2 + 34, p.y + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#4e4a62";
      ctx.fillRect(p.x + p.w / 2 - 34, p.y + 26, 68, 28);
      ctx.fillStyle = "#3d3a4d";
      ctx.fillRect(p.x + p.w / 2 - 22, p.y + 32, 44, 22);
      break;
    }
    case "pavement": {
      const g = ctx.createLinearGradient(0, p.y, 0, H);
      g.addColorStop(0, "#3d4056");
      g.addColorStop(0.25, "#2a2c3d");
      g.addColorStop(1, "#16171f");
      ctx.fillStyle = g;
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = "#7a7e9c";
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.fillStyle = "rgba(255,255,255,.07)";
      for (let x = 0; x < p.w; x += 70) ctx.fillRect(p.x + x, p.y + 6, 2, 22);
      ctx.fillStyle = "#d9b53a";
      for (let x = 20; x < p.w; x += 120) ctx.fillRect(p.x + x, p.y + 70, 60, 5);
      break;
    }
    case "bench": {
      ctx.fillStyle = "#14141c";
      ctx.fillRect(p.x + 12, p.y + 6, 6, 40);
      ctx.fillRect(p.x + p.w - 18, p.y + 6, 6, 40);
      ctx.fillRect(p.x + 8, p.y - 34, 6, 40);
      ctx.fillRect(p.x + p.w - 14, p.y - 34, 6, 40);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 ? "#7a4d28" : "#8c5a31";
        ctx.fillRect(p.x + 4, p.y - 32 + i * 9, p.w - 8, 7);
      }
      ctx.fillStyle = "#a3703f";
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = "#c58d55";
      ctx.fillRect(p.x, p.y, p.w, 3);
      break;
    }
    case "bin": {
      ctx.fillStyle = "#44564e";
      rrect(ctx, p.x + 3, p.y + 6, p.w - 6, 42, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.lineWidth = 2;
      for (let x = 12; x < p.w - 8; x += 9) {
        ctx.beginPath();
        ctx.moveTo(p.x + x, p.y + 12);
        ctx.lineTo(p.x + x, p.y + 44);
        ctx.stroke();
      }
      ctx.fillStyle = "#2e3b35";
      rrect(ctx, p.x, p.y, p.w, 8, 3);
      ctx.fill();
      ctx.fillStyle = "#6b8277";
      ctx.fillRect(p.x + 2, p.y, p.w - 4, 2);
      break;
    }
    case "track": {
      const g = ctx.createLinearGradient(0, p.y, 0, H);
      g.addColorStop(0, "#5a5d6a");
      g.addColorStop(1, "#2a2c34");
      ctx.fillStyle = g;
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = "#7d8190";
      ctx.fillRect(p.x, p.y, p.w, 4);
      // шпалы и рельсы
      ctx.fillStyle = "#3a2a20";
      for (let x = 0; x < p.w; x += 46) ctx.fillRect(p.x + x, p.y + 14, 30, 10);
      ctx.fillStyle = "#b0b6c6";
      ctx.fillRect(p.x, p.y + 8, p.w, 4);
      ctx.fillStyle = "#6b7080";
      ctx.fillRect(p.x, p.y + 12, p.w, 2);
      ctx.fillStyle = "#b0b6c6";
      ctx.fillRect(p.x, p.y + 30, p.w, 4);
      break;
    }
    case "metro": {
      ctx.fillStyle = "#4a4e5c";
      ctx.fillRect(p.x + 10, p.y + 22, p.w - 20, 110);
      ctx.fillStyle = "#c4c9cf";
      ctx.fillRect(p.x, p.y, p.w, 22);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillStyle = "#15151f";
      for (let x = 8; x < p.w - 8; x += 20) ctx.fillRect(p.x + x, p.y + 1, 8, 3);
      ctx.fillStyle = "rgba(0,0,0,.18)";
      ctx.fillRect(p.x, p.y + 18, p.w, 4);
      break;
    }
    case "walkway": {
      ctx.fillStyle = "#5b6370";
      ctx.fillRect(p.x, p.y, p.w, 12);
      ctx.fillStyle = "#8d96a3";
      ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.fillStyle = "#3a404a";
      ctx.fillRect(p.x + 16, p.y + 12, 10, 40);
      ctx.fillRect(p.x + p.w - 26, p.y + 12, 10, 40);
      ctx.strokeStyle = "#8d96a3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 34);
      ctx.lineTo(p.x + p.w, p.y - 34);
      for (let x = 0; x <= p.w; x += 40) {
        ctx.moveTo(p.x + x, p.y - 34);
        ctx.lineTo(p.x + x, p.y);
      }
      ctx.stroke();
      break;
    }
    case "plank": {
      ctx.fillStyle = "#4a4e72";
      ctx.fillRect(p.x + 12, p.y, 8, 40);
      ctx.fillRect(p.x + p.w - 20, p.y, 8, 40);
      ctx.fillStyle = "#8a6a45";
      ctx.fillRect(p.x, p.y, p.w, 14);
      ctx.fillStyle = "#b58b58";
      ctx.fillRect(p.x, p.y, p.w, 4);
      break;
    }
    case "sand": {
      const g = ctx.createLinearGradient(0, p.y, 0, H);
      g.addColorStop(0, "#e5bf80");
      g.addColorStop(1, "#b98a4c");
      ctx.fillStyle = g;
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = "rgba(120,80,30,.25)";
      for (let i = 0; i < 60; i++) {
        const sx = (i * 197) % p.w;
        const sy = p.y + 12 + ((i * 53) % (H - p.y - 16));
        ctx.fillRect(p.x + sx, sy, 24, 2);
      }
      ctx.fillStyle = "#f3d9a2";
      ctx.fillRect(p.x, p.y, p.w, 4);
      break;
    }
    case "stone": {
      ctx.fillStyle = "#8c8579";
      ctx.fillRect(p.x, p.y, p.w, 18);
      ctx.fillStyle = "#b5ad9d";
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillStyle = "#6e675c";
      ctx.fillRect(p.x + 14, p.y + 18, 18, 36);
      ctx.fillRect(p.x + p.w - 32, p.y + 18, 18, 36);
      ctx.strokeStyle = "#5c564c";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, 18);
      break;
    }
    case "floor": {
      ctx.fillStyle = "#56668a";
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = "#6a7ba0";
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.strokeStyle = "rgba(0,0,0,.18)";
      ctx.lineWidth = 2;
      for (let x = p.x; x < p.x + p.w; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, p.y + 6);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      break;
    }
    case "desk": {
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(p.x + 12, p.y + 14, 12, 66);
      ctx.fillRect(p.x + p.w - 24, p.y + 14, 12, 66);
      ctx.fillStyle = "#a57544";
      ctx.fillRect(p.x, p.y, p.w, 14);
      ctx.fillStyle = "#c4915a";
      ctx.fillRect(p.x, p.y, p.w, 4);
      // монитор на столе (за персонажами)
      ctx.fillStyle = "#222836";
      ctx.fillRect(p.x + p.w / 2 - 28, p.y - 46, 56, 38);
      ctx.fillStyle = "#5fc6ff";
      ctx.fillRect(p.x + p.w / 2 - 24, p.y - 42, 48, 30);
      ctx.fillStyle = "#222836";
      ctx.fillRect(p.x + p.w / 2 - 5, p.y - 8, 10, 8);
      break;
    }
    case "shelf": {
      ctx.fillStyle = "#5a3f26";
      ctx.fillRect(p.x, p.y, p.w, 12);
      ctx.fillStyle = "#7a5636";
      ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillRect(p.x + 8, p.y + 12, 8, 24);
      ctx.fillRect(p.x + p.w - 16, p.y + 12, 8, 24);
      const cols = ["#e63946", "#3ec1ff", "#ffd23f", "#7ddc5a", "#9b5cff"];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(p.x + 24 + i * 22, p.y - 26 + (i % 3) * 3, 14, 26 - (i % 3) * 3);
      }
      break;
    }
  }
  void mapId;
}

function stars(ctx: CanvasRenderingContext2D, rnd: () => number, n: number, maxY: number) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.35 + rnd() * 0.65;
    ctx.fillStyle = "#fff";
    const s = rnd() < 0.15 ? 3 : 2;
    ctx.fillRect(rnd() * W, rnd() * maxY, s, s);
  }
  ctx.globalAlpha = 1;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Замок: ночной тронный зал, на боковых стенах - шипы */
function renderCastleBackground(ctx: CanvasRenderingContext2D, rnd: () => number, q: Quality) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0e1230");
  g.addColorStop(1, "#3a2a52");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  stars(ctx, rnd, q === "low" ? 20 : 70, 300);
  // зал
  ctx.fillStyle = "#4a4658";
  ctx.fillRect(44, 0, W - 88, 600);
  ctx.strokeStyle = "rgba(0,0,0,.22)";
  ctx.lineWidth = 2;
  for (let row = 0; row * 30 < 600; row++) {
    ctx.beginPath();
    ctx.moveTo(44, row * 30);
    ctx.lineTo(W - 44, row * 30);
    ctx.stroke();
    if (q === "low") continue;
    for (let x = 44 + (row % 2) * 30; x < W - 44; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, row * 30);
      ctx.lineTo(x, row * 30 + 30);
      ctx.stroke();
    }
  }
  // арочные окна с луной
  for (const wx of [210, 565, 920]) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx, 330);
    ctx.lineTo(wx, 150);
    ctx.arc(wx + 75, 150, 75, Math.PI, 0);
    ctx.lineTo(wx + 150, 330);
    ctx.closePath();
    ctx.clip();
    const sg = ctx.createLinearGradient(0, 70, 0, 330);
    sg.addColorStop(0, "#1b2150");
    sg.addColorStop(1, "#5a4a80");
    ctx.fillStyle = sg;
    ctx.fillRect(wx, 70, 150, 270);
    if (wx === 920) {
      ctx.fillStyle = "#f4f1d8";
      ctx.beginPath();
      ctx.arc(wx + 95, 150, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "#2b2836";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(wx, 330);
    ctx.lineTo(wx, 150);
    ctx.arc(wx + 75, 150, 75, Math.PI, 0);
    ctx.lineTo(wx + 150, 330);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx + 75, 75);
    ctx.lineTo(wx + 75, 330);
    ctx.moveTo(wx, 230);
    ctx.lineTo(wx + 150, 230);
    ctx.stroke();
  }
  // знамёна
  for (const bx of [420, 800]) {
    ctx.fillStyle = "#8a1626";
    ctx.beginPath();
    ctx.moveTo(bx, 90);
    ctx.lineTo(bx + 56, 90);
    ctx.lineTo(bx + 56, 270);
    ctx.lineTo(bx + 28, 244);
    ctx.lineTo(bx, 270);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e6b422";
    ctx.beginPath();
    ctx.arc(bx + 28, 150, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 4, 86, 64, 6);
  }
  // факелы
  for (const tx of [150, 680, 1130]) {
    ctx.fillStyle = "#2b2420";
    ctx.fillRect(tx - 3, 330, 6, 38);
    ctx.fillStyle = "#ff8a2a";
    ctx.beginPath();
    ctx.moveTo(tx - 9, 332);
    ctx.quadraticCurveTo(tx - 12, 306, tx, 288);
    ctx.quadraticCurveTo(tx + 12, 306, tx + 9, 332);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd86b";
    ctx.beginPath();
    ctx.moveTo(tx - 4, 332);
    ctx.quadraticCurveTo(tx - 5, 312, tx, 304);
    ctx.quadraticCurveTo(tx + 5, 312, tx + 4, 332);
    ctx.fill();
    if (q !== "low") glow(ctx, tx, 312, 120, "255,150,60", 0.28);
  }
  // боковые стены: выше 510 стена отступает, чтобы поместились шипы
  ctx.fillStyle = "#2b2836";
  ctx.fillRect(0, 0, 44, 510);
  ctx.fillRect(W - 44, 0, 44, 510);
  ctx.fillRect(0, 510, 62, H - 510);
  ctx.fillRect(W - 62, 510, 62, H - 510);
  ctx.fillStyle = "#3c3850";
  ctx.fillRect(40, 0, 4, 510);
  ctx.fillRect(W - 44, 0, 4, 510);
  ctx.fillRect(58, 510, 4, 90);
  ctx.fillRect(W - 62, 510, 4, 90);
}

/** Улица ночью */
function renderStreetBackground(ctx: CanvasRenderingContext2D, rnd: () => number, q: Quality) {
  const g = ctx.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, "#060818");
  g.addColorStop(0.6, "#1a2044");
  g.addColorStop(1, "#3b3057");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  stars(ctx, rnd, q === "low" ? 25 : 90, 320);
  ctx.fillStyle = "#f4f1d8";
  ctx.beginPath();
  ctx.arc(1010, 110, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(6,8,24,.25)";
  ctx.beginPath();
  ctx.arc(1000, 102, 30, 0, Math.PI * 2);
  ctx.fill();
  const lit = q === "low" ? null : "rgba(255,206,110,.6)";
  skyline(ctx, rnd, 470, "#10142b", 110, 330, lit);
  skyline(ctx, rnd, 580, "#0a0c1f", 140, 360, lit);
  // кирпичный забор позади
  ctx.fillStyle = "#1e1c2c";
  ctx.fillRect(0, 470, W, 130);
  ctx.strokeStyle = "rgba(0,0,0,.35)";
  ctx.lineWidth = 2;
  for (let y = 470; y < 600; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  if (q !== "low") {
    ctx.fillStyle = "#2a2840";
    ctx.fillRect(0, 466, W, 6);
    // граффити
    ctx.strokeStyle = "#ff4d8d";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(430, 540);
    ctx.bezierCurveTo(450, 490, 480, 570, 510, 510);
    ctx.bezierCurveTo(530, 480, 560, 560, 590, 520);
    ctx.stroke();
    ctx.strokeStyle = "#3ec1ff";
    ctx.beginPath();
    ctx.moveTo(850, 520);
    ctx.lineTo(900, 500);
    ctx.lineTo(930, 540);
    ctx.stroke();
  }
  // уличные фонари
  for (const lx of [330, 640, 950]) {
    ctx.fillStyle = "#14141f";
    ctx.fillRect(lx - 4, 340, 8, 260);
    ctx.fillRect(lx - 4, 336, 40, 6);
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.ellipse(lx + 32, 346, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (q !== "low") {
      glow(ctx, lx + 32, 356, 170, "255,214,120", 0.3);
      ctx.fillStyle = "rgba(255,230,160,.07)";
      ctx.beginPath();
      ctx.moveTo(lx + 22, 352);
      ctx.lineTo(lx + 42, 352);
      ctx.lineTo(lx + 120, 600);
      ctx.lineTo(lx - 56, 600);
      ctx.closePath();
      ctx.fill();
    }
  }
  // здания по бокам
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : W - 70;
    ctx.fillStyle = "#0d0f20";
    ctx.fillRect(x0, 0, 70, H);
    ctx.fillStyle = "#2a2d4a";
    ctx.fillRect(side === 0 ? 66 : W - 70, 0, 4, H);
    for (let y = 40; y < 560; y += 70) {
      ctx.fillStyle = rnd() > 0.45 ? "rgba(255,206,110,.7)" : "#171a30";
      ctx.fillRect(x0 + 14, y, 40, 40);
    }
  }
}

/** Метро: станция с путями, по которым ходят поезда */
function renderSubwayBackground(ctx: CanvasRenderingContext2D, rnd: () => number, q: Quality) {
  ctx.fillStyle = "#d4dcd8";
  ctx.fillRect(0, 0, W, H);
  // плитка
  ctx.strokeStyle = "rgba(0,0,0,.12)";
  ctx.lineWidth = 1;
  const step = q === "low" ? 80 : 40;
  for (let x = 0; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }
  for (let y = 0; y < 600; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // зелёная полоса
  ctx.fillStyle = "#2f7d5b";
  ctx.fillRect(0, 300, W, 34);
  ctx.fillStyle = "#256449";
  ctx.fillRect(0, 334, W, 6);
  // потолок и светильники
  ctx.fillStyle = "#2c3038";
  ctx.fillRect(0, 0, W, 70);
  for (let x = 90; x < W - 60; x += 220) {
    ctx.fillStyle = "#fffbe0";
    ctx.fillRect(x, 28, 120, 10);
    if (q !== "low") glow(ctx, x + 60, 40, 150, "255,250,200", 0.16);
  }
  // колонны
  for (const cx of [430, 850]) {
    ctx.fillStyle = "#9aa4a0";
    ctx.fillRect(cx, 70, 40, 530);
    ctx.fillStyle = "#b9c3bf";
    ctx.fillRect(cx, 70, 10, 530);
    ctx.fillStyle = "#6f7a76";
    ctx.fillRect(cx + 30, 70, 10, 530);
  }
  // вывеска станции
  ctx.fillStyle = "#1b4fa0";
  ctx.fillRect(540, 100, 200, 54);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 28px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ПРОСПЕКТ", 640, 138);
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.arc(560, 127, 9, 0, Math.PI * 2);
  ctx.fill();
  // плакаты
  const pc = ["#e63946", "#ffd23f", "#3ec1ff", "#7ddc5a"];
  for (const px of [130, 300, 990, 1130]) {
    ctx.fillStyle = "#f4f4f8";
    ctx.fillRect(px, 190, 70, 96);
    ctx.fillStyle = pc[Math.floor(rnd() * pc.length)];
    ctx.fillRect(px + 6, 196, 58, 50);
    ctx.fillStyle = "#555";
    ctx.fillRect(px + 8, 254, 54, 4);
    ctx.fillRect(px + 8, 264, 38, 4);
  }
  // тоннели по бокам
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : W - 80;
    const tg = ctx.createLinearGradient(side === 0 ? 0 : W, 0, side === 0 ? 80 : W - 80, 0);
    tg.addColorStop(0, "#050608");
    tg.addColorStop(1, "#1d2028");
    ctx.fillStyle = tg;
    ctx.fillRect(x0, 340, 80, 260);
    ctx.fillStyle = "#6f7a76";
    ctx.fillRect(x0, 70, 80, 270);
  }
  ctx.fillStyle = "#2c3038";
  ctx.fillRect(0, 600, W, H - 600);
}

function drawSpikes(ctx: CanvasRenderingContext2D, map: MapDef) {
  if (!map.spikes) return;
  for (const z of map.spikes) {
    const base = z.side < 0 ? 44 : W - 44;
    const tip = z.side < 0 ? 76 : W - 76;
    for (let y = z.y0; y < z.y1; y += 26) {
      const g = ctx.createLinearGradient(base, 0, tip, 0);
      g.addColorStop(0, "#6b7280");
      g.addColorStop(1, "#e3e7ee");
      ctx.fillStyle = g;
      ctx.strokeStyle = "#2a2c38";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base, y);
      ctx.lineTo(tip, y + 11);
      ctx.lineTo(base, y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // предупреждающие пятна ржавчины
    ctx.fillStyle = "rgba(140,30,30,.35)";
    ctx.fillRect(z.side < 0 ? 30 : W - 44, z.y0, 14, z.y1 - z.y0);
  }
}

/** Дополнительные детали и свет для «Высокой» графики */
function detailLayer(ctx: CanvasRenderingContext2D, map: MapDef, rnd: () => number) {
  // мягкие тени под платформами
  for (const p of map.platforms) {
    if (p.w >= W - 10) continue;
    const g = ctx.createLinearGradient(0, p.y + 10, 0, p.y + 60);
    g.addColorStop(0, "rgba(0,0,0,.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x + 8, p.y + 10, p.w - 16, 50);
  }
  // фактура пола и блики
  for (const p of map.platforms) {
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.fillRect(p.x, p.y, p.w, 1.5);
    if (p.w >= W - 10) {
      for (let i = 0; i < 150; i++) {
        ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.1)";
        ctx.fillRect(rnd() * p.w, p.y + 8 + rnd() * (H - p.y - 10), 2 + rnd() * 6, 1.5);
      }
    }
  }
  // световые столбы
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const x = 180 + i * 400 + rnd() * 80;
    const g = ctx.createLinearGradient(x, 0, x + 140, 600);
    g.addColorStop(0, "rgba(255,240,200,.08)");
    g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 70, 0);
    ctx.lineTo(x + 260, 600);
    ctx.lineTo(x + 120, 600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  // виньетка
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.38)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

export function renderMapBackground(ctx: CanvasRenderingContext2D, map: MapDef, q: Quality = "standard") {
  const rnd = mulberry32(hashString(map.id));
  if (map.id === "castle") {
    renderCastleBackground(ctx, rnd, q);
  } else if (map.id === "street") {
    renderStreetBackground(ctx, rnd, q);
  } else if (map.id === "subway") {
    renderSubwayBackground(ctx, rnd, q);
  } else if (map.id === "colosseum") {
    const g = ctx.createLinearGradient(0, 0, 0, 400);
    g.addColorStop(0, "#7ec8ff");
    g.addColorStop(1, "#ffe2a8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // трибуны
    ctx.fillStyle = "#b88a5a";
    ctx.fillRect(0, 90, W, 520);
    ctx.fillStyle = "#a07848";
    for (let y = 90; y < 600; y += 26) ctx.fillRect(0, y, W, 2);
    // толпа
    const cols = ["#e63946", "#3ec1ff", "#ffd23f", "#7ddc5a", "#ff6ad5", "#f2f2f7"];
    for (let row = 0; row < 4; row++) {
      for (let x = 10; x < W; x += 22) {
        ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
        ctx.beginPath();
        ctx.arc(x + (row % 2) * 11 + rnd() * 4, 120 + row * 26, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // арки
    for (let row = 0; row < 2; row++) {
      const top = row === 0 ? 240 : 380;
      const hh = row === 0 ? 120 : 220;
      for (let x = 40; x < W - 40; x += 160) {
        ctx.fillStyle = "#6e5232";
        ctx.beginPath();
        ctx.moveTo(x, top + hh);
        ctx.lineTo(x, top + 40);
        ctx.arc(x + 50, top + 40, 50, Math.PI, 0);
        ctx.lineTo(x + 100, top + hh);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3b2b19";
        ctx.beginPath();
        ctx.moveTo(x + 10, top + hh);
        ctx.lineTo(x + 10, top + 40);
        ctx.arc(x + 50, top + 40, 40, Math.PI, 0);
        ctx.lineTo(x + 90, top + hh);
        ctx.closePath();
        ctx.fill();
      }
    }
    // колонны по краям
    ctx.fillStyle = "#8c8579";
    ctx.fillRect(0, 0, 70, H);
    ctx.fillRect(W - 70, 0, 70, H);
    ctx.fillStyle = "#a9a294";
    ctx.fillRect(0, 0, 14, H);
    ctx.fillRect(W - 70, 0, 14, H);
    ctx.fillStyle = "#6e675c";
    for (let y = 40; y < H; y += 60) {
      ctx.fillRect(0, y, 70, 3);
      ctx.fillRect(W - 70, y, 70, 3);
    }
  } else {
    // офис: снаружи небо и город
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7cc4ff");
    g.addColorStop(1, "#dff1ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    skyline(ctx, rnd, 560, "#8fa9c4", 150, 380, "rgba(255,255,255,.35)");
    skyline(ctx, rnd, 700, "#6b86a6", 100, 300, "rgba(255,255,255,.3)");
    // интерьер
    ctx.fillStyle = "#e9e4da";
    ctx.fillRect(GLASS_L, 0, GLASS_R - GLASS_L, 600);
    ctx.fillStyle = "#cfc8bb";
    ctx.fillRect(GLASS_L, 0, GLASS_R - GLASS_L, 44);
    ctx.fillStyle = "#fffbe8";
    for (let x = GLASS_L + 120; x < GLASS_R - 100; x += 240) ctx.fillRect(x, 14, 120, 10);
    ctx.fillStyle = "#cdbfa6";
    ctx.fillRect(GLASS_L, 470, GLASS_R - GLASS_L, 130);
    ctx.fillStyle = "#b9a98c";
    ctx.fillRect(GLASS_L, 466, GLASS_R - GLASS_L, 5);
    // окна на задней стене (виден город)
    for (let i = 0; i < 3; i++) {
      const wx = GLASS_L + 90 + i * 330;
      ctx.fillStyle = "#b9c9d8";
      ctx.fillRect(wx - 6, 96, 232, 252);
      ctx.fillStyle = "#a6d6ff";
      ctx.fillRect(wx, 102, 220, 240);
      ctx.fillStyle = "#8fa9c4";
      ctx.fillRect(wx, 250, 40, 92);
      ctx.fillRect(wx + 60, 220, 50, 122);
      ctx.fillRect(wx + 130, 270, 60, 72);
      ctx.fillStyle = "#b9c9d8";
      ctx.fillRect(wx + 108, 102, 4, 240);
    }
    // часы
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 70, 0, 0, 0);
    ctx.stroke();
    // растения
    for (const px of [GLASS_L + 30, GLASS_R - 60]) {
      ctx.fillStyle = "#7a4b2a";
      ctx.fillRect(px, 548, 30, 52);
      ctx.fillStyle = "#3f9d4b";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(px + 15 + (i - 2.5) * 6, 530 - (i % 3) * 14, 7, 28, (i - 2.5) * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const p of map.platforms) drawPlatform(ctx, p, map.id);
  drawSpikes(ctx, map);
  if (q === "high") detailLayer(ctx, map, rnd);
}

export function drawGlass(ctx: CanvasRenderingContext2D, left: boolean, right: boolean, t: number) {
  for (const side of [0, 1]) {
    const broken = side === 0 ? left : right;
    const x = side === 0 ? GLASS_L - 10 : GLASS_R;
    ctx.fillStyle = "#9db6cc";
    ctx.fillRect(x, 0, 10, 44);
    if (!broken) {
      ctx.fillStyle = "rgba(160,215,255,.28)";
      ctx.fillRect(x, 44, 10, 556);
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillRect(x + 2, 60 + Math.sin(t) * 0, 3, 120);
      ctx.fillRect(x + 2, 220, 3, 40);
      ctx.strokeStyle = "rgba(255,255,255,.6)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 44, 10, 556);
    } else {
      ctx.fillStyle = "rgba(190,230,255,.7)";
      const dir = side === 0 ? 1 : -1;
      for (let i = 0; i < 6; i++) {
        const bx = x + (side === 0 ? 0 : 10);
        ctx.beginPath();
        ctx.moveTo(bx, 44 + i * 14);
        ctx.lineTo(bx + dir * (6 + (i % 3) * 3), 44 + i * 14 + 7);
        ctx.lineTo(bx, 44 + i * 14 + 14);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx, 586 - i * 12);
        ctx.lineTo(bx + dir * (5 + (i % 2) * 4), 586 - i * 12 + 6);
        ctx.lineTo(bx, 586 - i * 12 + 12);
        ctx.fill();
      }
    }
  }
}
