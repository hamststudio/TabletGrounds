import type { Avatar } from "@/lib/items";
import type { Quality } from "./types";
import { isGun, type WeaponKind } from "./weapons";

export const PILL_W = 44;
export const PILL_H = 84;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bodyPath(ctx: CanvasRenderingContext2D) {
  rr(ctx, -22, -62, 44, 84, 22);
}

/** Огнестрел: рисуется дулом вдоль +X, рукоять в начале координат */
export function drawGun(ctx: CanvasRenderingContext2D, kind: WeaponKind) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#101018";
  const box = (x: number, y: number, w: number, h: number, fill: string, r = 2) => {
    ctx.fillStyle = fill;
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  };
  switch (kind) {
    case "pistol":
      box(-4, -2, 9, 17, "#2c2f3a", 2);
      box(-7, -11, 34, 11, "#5b6270", 3);
      box(21, -9, 8, 7, "#3a3f4b", 1);
      ctx.fillStyle = "#9aa4b5";
      ctx.fillRect(-4, -9, 20, 2);
      break;
    case "revolver":
      box(-4, -2, 9, 17, "#6a4426", 3);
      box(-8, -12, 24, 13, "#8d96a3", 3);
      box(14, -10, 28, 6, "#6f7886", 2);
      ctx.fillStyle = "#4d5563";
      ctx.beginPath();
      ctx.arc(2, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#222";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(2 + Math.cos(i * 1.57) * 4, -6 + Math.sin(i * 1.57) * 4, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "m4a1":
      box(-30, -10, 24, 11, "#2c2f3a", 3);
      box(-8, -13, 38, 13, "#3b404d", 3);
      box(30, -11, 22, 9, "#4b5160", 2);
      box(52, -9, 14, 4, "#1c1e26", 1);
      box(8, -1, 9, 18, "#232630", 2);
      box(-2, -1, 7, 13, "#2c2f3a", 2);
      ctx.fillStyle = "#9aa4b5";
      ctx.fillRect(-4, -17, 12, 4);
      ctx.fillRect(34, -15, 3, 4);
      break;
    case "shotgun":
      box(-30, -9, 26, 10, "#7a4d28", 3);
      box(-6, -11, 22, 10, "#4b5160", 2);
      box(16, -10, 52, 5, "#6f7886", 2);
      box(16, -5, 52, 5, "#5b6270", 2);
      box(26, -1, 22, 8, "#7a4d28", 3);
      box(-3, -1, 7, 12, "#2c2f3a", 2);
      break;
    default:
      break;
  }
}

export function drawWeapon(ctx: CanvasRenderingContext2D, kind: WeaponKind) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#1a1a24";
  switch (kind) {
    case "pole": {
      ctx.fillStyle = "#9a6a3a";
      rr(ctx, -3, -128, 6, 168, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(-4.5, -128, 9, 9);
      ctx.strokeRect(-4.5, -128, 9, 9);
      ctx.fillRect(-4.5, 31, 9, 9);
      ctx.strokeRect(-4.5, 31, 9, 9);
      ctx.fillStyle = "#222";
      ctx.fillRect(-3.5, -4, 7, 14);
      break;
    }
    case "axe": {
      ctx.fillStyle = "#8a5a30";
      rr(ctx, -3.5, -62, 7, 80, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#aab4c2";
      ctx.beginPath();
      ctx.moveTo(3, -64);
      ctx.quadraticCurveTo(14, -78, 34, -72);
      ctx.quadraticCurveTo(26, -52, 34, -32);
      ctx.quadraticCurveTo(14, -28, 3, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#eef3fa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, -70);
      ctx.quadraticCurveTo(25, -52, 32, -34);
      ctx.stroke();
      break;
    }
    case "pistol":
    case "revolver":
    case "m4a1":
    case "shotgun":
      drawGun(ctx, kind);
      break;
    case "dagger": {
      ctx.fillStyle = "#5a3b22";
      rr(ctx, -3, -4, 6, 14, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(-8, -8, 16, 5);
      ctx.strokeRect(-8, -8, 16, 5);
      ctx.fillStyle = "#dfe6ee";
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(0, -40);
      ctx.lineTo(4, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "sword": {
      ctx.fillStyle = "#5a3b22";
      rr(ctx, -3.5, -2, 7, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9a227";
      rr(ctx, -13, -8, 26, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e6edf5";
      ctx.beginPath();
      ctx.moveTo(-5, -8);
      ctx.lineTo(-4, -68);
      ctx.lineTo(0, -78);
      ctx.lineTo(4, -68);
      ctx.lineTo(5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#9fb0c4";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, -66);
      ctx.stroke();
      break;
    }
    case "bat": {
      ctx.fillStyle = "#c58a4b";
      ctx.beginPath();
      ctx.moveTo(-3, 14);
      ctx.lineTo(3, 14);
      ctx.lineTo(5, -30);
      ctx.quadraticCurveTo(8, -50, 7, -72);
      ctx.quadraticCurveTo(0, -80, -7, -72);
      ctx.quadraticCurveTo(-8, -50, -5, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#222";
      ctx.fillRect(-3.5, 2, 7, 12);
      break;
    }
    case "sledge": {
      ctx.fillStyle = "#8a5a30";
      rr(ctx, -3.5, -62, 7, 78, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#8d96a3";
      rr(ctx, -18, -84, 36, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#b9c2cf";
      ctx.fillRect(-15, -81, 30, 5);
      break;
    }
    case "hammer": {
      ctx.fillStyle = "#6a4426";
      rr(ctx, -4.5, -80, 9, 98, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4d5563";
      rr(ctx, -32, -116, 64, 42, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#7c8696";
      ctx.fillRect(-28, -112, 56, 7);
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(-34, -100, 6, 16);
      ctx.fillRect(28, -100, 6, 16);
      break;
    }
  }
}

function drawFace(ctx: CanvasRenderingContext2D, face: string) {
  const fx = 6;
  const ey = -40;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#15151f";
  ctx.fillStyle = "#15151f";
  ctx.lineWidth = 2.5;
  const eyes = (r = 3.4) => {
    ctx.beginPath();
    ctx.arc(fx - 8, ey, r, 0, Math.PI * 2);
    ctx.arc(fx + 8, ey, r, 0, Math.PI * 2);
    ctx.fill();
  };
  switch (face) {
    case "smile":
      eyes();
      ctx.beginPath();
      ctx.arc(fx, -34, 7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    case "angry":
      eyes(3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx - 14, ey - 9);
      ctx.lineTo(fx - 4, ey - 4);
      ctx.moveTo(fx + 14, ey - 9);
      ctx.lineTo(fx + 4, ey - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, -26, 7, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      break;
    case "sleepy":
      ctx.beginPath();
      ctx.arc(fx - 8, ey, 4, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.arc(fx + 8, ey, 4, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(fx, -30, 3, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "cool":
      ctx.fillStyle = "#0b0b12";
      rr(ctx, fx - 17, ey - 6, 15, 11, 4);
      ctx.fill();
      rr(ctx, fx + 2, ey - 6, 15, 11, 4);
      ctx.fill();
      ctx.fillRect(fx - 3, ey - 3, 6, 3);
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.fillRect(fx - 14, ey - 4, 4, 2);
      ctx.fillRect(fx + 5, ey - 4, 4, 2);
      ctx.beginPath();
      ctx.moveTo(fx - 5, -30);
      ctx.quadraticCurveTo(fx + 2, -26, fx + 9, -31);
      ctx.stroke();
      break;
    case "shock":
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(fx - 8, ey, 6.5, 0, Math.PI * 2);
      ctx.arc(fx + 8, ey, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.arc(fx - 7, ey, 2.4, 0, Math.PI * 2);
      ctx.arc(fx + 9, ey, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(fx, -27, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "smirk":
      eyes(3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx + 3, ey - 10);
      ctx.lineTo(fx + 14, ey - 7);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 6, -30);
      ctx.quadraticCurveTo(fx + 4, -26, fx + 11, -34);
      ctx.stroke();
      break;
    case "cat":
      eyes(3.6);
      ctx.fillStyle = "#ff8aa8";
      ctx.beginPath();
      ctx.moveTo(fx - 3, -34);
      ctx.lineTo(fx + 3, -34);
      ctx.lineTo(fx, -30);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx - 4, -29, 4, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(fx + 4, -29, 4, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx - 12, -34);
      ctx.lineTo(fx - 24, -37);
      ctx.moveTo(fx - 12, -30);
      ctx.lineTo(fx - 24, -29);
      ctx.moveTo(fx + 12, -34);
      ctx.lineTo(fx + 24, -37);
      ctx.moveTo(fx + 12, -30);
      ctx.lineTo(fx + 24, -29);
      ctx.stroke();
      break;
    case "robot":
      ctx.fillStyle = "#12e0ff";
      ctx.fillRect(fx - 14, ey - 5, 10, 10);
      ctx.fillRect(fx + 4, ey - 5, 10, 10);
      ctx.fillStyle = "#15151f";
      ctx.fillRect(fx - 9, -32, 18, 8);
      ctx.strokeStyle = "#8be9ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -6; i <= 6; i += 4) {
        ctx.moveTo(fx + i, -32);
        ctx.lineTo(fx + i, -24);
      }
      ctx.stroke();
      break;
    case "wink":
      ctx.beginPath();
      ctx.arc(fx - 8, ey, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx + 8, ey + 3, 5, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, -34, 7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#ff6b8b";
      ctx.beginPath();
      ctx.ellipse(fx + 3, -27.5, 3, 4, 0, 0, Math.PI);
      ctx.fill();
      break;
    case "love": {
      const heart = (x: number, y: number, s: number) => {
        ctx.beginPath();
        ctx.moveTo(x, y + s * 0.9);
        ctx.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.9, y - s * 1.4, x, y - s * 0.5);
        ctx.bezierCurveTo(x + s * 0.9, y - s * 1.4, x + s * 1.7, y - s * 0.2, x, y + s * 0.9);
        ctx.fill();
      };
      ctx.fillStyle = "#ff2e63";
      heart(fx - 8, ey, 6);
      heart(fx + 8, ey, 6);
      ctx.fillStyle = "rgba(255,120,150,.55)";
      ctx.beginPath();
      ctx.ellipse(fx - 15, -31, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(fx + 15, -31, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx, -33, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }
    case "xeyes":
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const ex of [fx - 8, fx + 8]) {
        ctx.moveTo(ex - 4.5, ey - 4.5);
        ctx.lineTo(ex + 4.5, ey + 4.5);
        ctx.moveTo(ex + 4.5, ey - 4.5);
        ctx.lineTo(ex - 4.5, ey + 4.5);
      }
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 8, -29);
      ctx.lineTo(fx - 4, -32);
      ctx.lineTo(fx, -28);
      ctx.lineTo(fx + 4, -32);
      ctx.lineTo(fx + 8, -29);
      ctx.stroke();
      break;
    case "cry":
      eyes(3.6);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(fx - 9, ey - 1.2, 1.2, 0, Math.PI * 2);
      ctx.arc(fx + 7, ey - 1.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#15151f";
      ctx.beginPath();
      ctx.moveTo(fx - 14, ey - 6);
      ctx.lineTo(fx - 4, ey - 9);
      ctx.moveTo(fx + 14, ey - 6);
      ctx.lineTo(fx + 4, ey - 9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, -24, 6, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#5fc6ff";
      for (const ex of [fx - 8, fx + 8]) {
        ctx.beginPath();
        ctx.moveTo(ex, ey + 4);
        ctx.quadraticCurveTo(ex - 4, ey + 11, ex, ey + 14);
        ctx.quadraticCurveTo(ex + 4, ey + 11, ex, ey + 4);
        ctx.fill();
      }
      break;
    case "starry": {
      const star = (x: number, y: number, r: number) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? r : r * 0.45;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      ctx.fillStyle = "#ffd23f";
      ctx.lineWidth = 1.5;
      star(fx - 8, ey, 7.5);
      star(fx + 8, ey, 7.5);
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.arc(fx, -33, 7, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff6b8b";
      ctx.beginPath();
      ctx.ellipse(fx, -28.5, 4, 2.5, 0, 0, Math.PI);
      ctx.fill();
      break;
    }
    case "cyclops":
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(fx + 1, ey, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#ff3b3b";
      ctx.beginPath();
      ctx.arc(fx + 3, ey, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.arc(fx + 4, ey, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx - 10, ey - 13);
      ctx.lineTo(fx + 12, ey - 10);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 7, -27);
      ctx.lineTo(fx + 9, -27);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -3; i <= 5; i += 4) {
        ctx.moveTo(fx + i, -27);
        ctx.lineTo(fx + i, -23);
      }
      ctx.stroke();
      break;
    case "vampire":
      eyes(3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx - 14, ey - 8);
      ctx.lineTo(fx - 4, ey - 5);
      ctx.moveTo(fx + 14, ey - 8);
      ctx.lineTo(fx + 4, ey - 5);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx, -34, 8, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.lineWidth = 1.2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(fx + s * 6.5 - 2, -29);
        ctx.lineTo(fx + s * 6.5 + 2, -29);
        ctx.lineTo(fx + s * 6.5, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#c1121f";
      ctx.beginPath();
      ctx.arc(fx + 6.5, -22, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "evil":
      ctx.fillStyle = "#ff3b3b";
      ctx.beginPath();
      ctx.ellipse(fx - 8, ey, 4.5, 3, 0.35, 0, Math.PI * 2);
      ctx.ellipse(fx + 8, ey, 4.5, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#15151f";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(fx - 16, ey - 10);
      ctx.lineTo(fx - 3, ey - 3);
      ctx.moveTo(fx + 16, ey - 10);
      ctx.lineTo(fx + 3, ey - 3);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx, -36, 10, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -6; i <= 6; i += 3) {
        const yy = -36 + Math.sqrt(100 - i * i);
        ctx.moveTo(fx + i, yy - 3);
        ctx.lineTo(fx + i, yy);
      }
      ctx.stroke();
      break;
    case "zombie":
      ctx.fillStyle = "rgba(120,200,90,.35)";
      ctx.beginPath();
      ctx.ellipse(fx - 6, -36, 15, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f4f4d8";
      ctx.beginPath();
      ctx.arc(fx - 8, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.arc(fx - 6.5, ey + 1, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx + 4, ey - 4);
      ctx.lineTo(fx + 12, ey + 4);
      ctx.moveTo(fx + 12, ey - 4);
      ctx.lineTo(fx + 4, ey + 4);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 8, -29);
      ctx.lineTo(fx + 10, -30);
      ctx.stroke();
      ctx.beginPath();
      for (let i = -5; i <= 9; i += 4) {
        ctx.moveTo(fx + i, -33);
        ctx.lineTo(fx + i, -26);
      }
      ctx.stroke();
      break;
  }
}

function drawClothes(ctx: CanvasRenderingContext2D, id: string) {
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  switch (id) {
    case "tshirt":
      ctx.fillStyle = "#3ec1ff";
      ctx.fillRect(-24, -22, 48, 50);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(2, -4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3ec1ff";
      ctx.beginPath();
      ctx.arc(2, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "hoodie":
      ctx.fillStyle = "#6b4de6";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#5740c0";
      rr(ctx, -12, 4, 26, 12, 4);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -26);
      ctx.lineTo(-5, -12);
      ctx.moveTo(9, -26);
      ctx.lineTo(9, -12);
      ctx.stroke();
      break;
    case "suit":
      ctx.fillStyle = "#23283a";
      ctx.fillRect(-24, -24, 48, 52);
      ctx.fillStyle = "#f4f4f8";
      ctx.beginPath();
      ctx.moveTo(-8, -24);
      ctx.lineTo(12, -24);
      ctx.lineTo(2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d62839";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(5, -24);
      ctx.lineTo(7, -6);
      ctx.lineTo(2, 2);
      ctx.lineTo(-3, -6);
      ctx.closePath();
      ctx.fill();
      break;
    case "armor":
      ctx.fillStyle = "#9aa4b5";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "#4d5563";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-24, -10);
      ctx.lineTo(24, -10);
      ctx.moveTo(-24, 8);
      ctx.lineTo(24, 8);
      ctx.moveTo(2, -26);
      ctx.lineTo(2, 28);
      ctx.stroke();
      ctx.fillStyle = "#e1e6ef";
      for (const [x, y] of [[-14, -18], [18, -18], [-14, 0], [18, 0]]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "stripes":
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#ffffff" : "#2850b8";
        ctx.fillRect(-24, -26 + i * 8, 48, 8);
      }
      break;
    case "pajama":
      ctx.fillStyle = "#a9d8ff";
      ctx.fillRect(-24, -24, 48, 52);
      ctx.fillStyle = "#fff";
      for (const [x, y] of [[-12, -12], [8, -4], [-6, 10], [14, 14], [-16, 2]]) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "overalls":
      ctx.fillStyle = "#e0463a";
      ctx.fillRect(-24, -26, 48, 20);
      ctx.fillStyle = "#3a6ea5";
      ctx.fillRect(-24, -8, 48, 38);
      ctx.fillRect(-14, -26, 28, 20);
      ctx.fillStyle = "#2f5a8a";
      ctx.fillRect(-14, -26, 5, 8);
      ctx.fillRect(9, -26, 5, 8);
      ctx.strokeStyle = "#2a4d78";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-9, 4, 18, 12);
      ctx.fillStyle = "#ffd23f";
      for (const x of [-11, 11]) {
        ctx.beginPath();
        ctx.arc(x, -10, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "jersey":
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-24, -26, 6, 54);
      ctx.fillRect(18, -26, 6, 54);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.lineJoin = "miter";
      ctx.beginPath();
      ctx.moveTo(-7, -10);
      ctx.lineTo(9, -10);
      ctx.lineTo(-1, 14);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(2, -16);
      ctx.lineTo(12, -26);
      ctx.stroke();
      break;
    case "labcoat":
      ctx.fillStyle = "#f5f7fb";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#dbe3ee";
      ctx.beginPath();
      ctx.moveTo(-12, -26);
      ctx.lineTo(2, -8);
      ctx.lineTo(2, -26);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -26);
      ctx.lineTo(2, -8);
      ctx.lineTo(2, -26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#aab6c8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.lineTo(2, 28);
      ctx.stroke();
      ctx.strokeRect(-19, 6, 13, 11);
      ctx.fillStyle = "#3ec1ff";
      ctx.fillRect(-16, 2, 2, 8);
      ctx.strokeStyle = "#444b5c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(2, -20, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#c7d0dc";
      ctx.beginPath();
      ctx.arc(2, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "hawaii":
      ctx.fillStyle = "#1fa8a0";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#157f79";
      for (const [x, y] of [[-14, -4], [10, 6], [-4, 18], [14, -16]]) {
        ctx.beginPath();
        ctx.ellipse(x + 6, y + 3, 7, 3, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [x, y, c] of [[-14, -16, "#ff6ad5"], [-4, 4, "#ffd23f"], [14, 2, "#ff6ad5"], [-16, 12, "#ffd23f"], [8, 18, "#ff8a3d"]] as [number, number, string][]) {
        ctx.fillStyle = c;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fff4b0";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f4f4f8";
      ctx.beginPath();
      ctx.moveTo(-10, -26);
      ctx.lineTo(2, -6);
      ctx.lineTo(14, -26);
      ctx.closePath();
      ctx.fill();
      break;
    case "ninja":
      ctx.fillStyle = "#1c1c26";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#2c2c3a";
      ctx.beginPath();
      ctx.moveTo(-24, -26);
      ctx.lineTo(-14, -26);
      ctx.lineTo(24, 12);
      ctx.lineTo(24, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c1121f";
      ctx.fillRect(-24, 8, 48, 8);
      ctx.fillRect(2, 14, 7, 14);
      ctx.fillStyle = "#b8c0cc";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? 7 : 2.6;
        const a = (i * Math.PI) / 4;
        ctx.lineTo(-8 + Math.cos(a) * rad, -8 + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case "scarf":
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-24, -22, 48, 12);
      ctx.fillStyle = "#fff";
      for (let x = -24; x < 24; x += 12) ctx.fillRect(x, -22, 6, 12);
      ctx.fillStyle = "#e63946";
      ctx.fillRect(8, -10, 13, 28);
      ctx.fillStyle = "#fff";
      ctx.fillRect(8, -2, 13, 5);
      ctx.fillRect(8, 10, 13, 5);
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(8, -10, 13, 28);
      break;
    case "camo":
      ctx.fillStyle = "#5b6b3a";
      ctx.fillRect(-24, -26, 48, 54);
      for (const [x, y, rx, ry, c] of [[-12, -16, 11, 7, "#3e4a28"], [12, -8, 10, 8, "#8a9a5b"], [-6, 4, 12, 7, "#2b3320"], [14, 16, 9, 7, "#3e4a28"], [-16, 18, 8, 6, "#8a9a5b"], [4, -22, 8, 5, "#8a9a5b"]] as [number, number, number, number, string][]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "golden": {
      const gg = ctx.createLinearGradient(-24, 0, 24, 0);
      gg.addColorStop(0, "#ffe27a");
      gg.addColorStop(0.5, "#d9a21b");
      gg.addColorStop(1, "#a8720a");
      ctx.fillStyle = gg;
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "#7a5206";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, -12);
      ctx.lineTo(24, -12);
      ctx.moveTo(-24, 12);
      ctx.lineTo(24, 12);
      ctx.moveTo(-8, -26);
      ctx.lineTo(-8, 28);
      ctx.moveTo(12, -26);
      ctx.lineTo(12, 28);
      ctx.stroke();
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.lineTo(8, 0);
      ctx.lineTo(2, 8);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillRect(-20, -24, 4, 16);
      break;
    }
    case "raincoat":
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#e0b01f";
      ctx.fillRect(-24, -26, 48, 8);
      ctx.fillRect(-1, -18, 3, 46);
      ctx.fillStyle = "#7a5a00";
      for (const y of [-8, 6, 20]) {
        ctx.beginPath();
        ctx.arc(7, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "chainmail":
      ctx.fillStyle = "#8d96a3";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "rgba(255,255,255,.45)";
      ctx.lineWidth = 1.4;
      for (let y = -22; y < 28; y += 8) {
        for (let x = -22 + ((y / 8) & 1) * 4; x < 24; x += 8) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI);
          ctx.stroke();
        }
      }
      break;
    case "leather":
      ctx.fillStyle = "#1d1d27";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "#c8ccd6";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -26);
      ctx.lineTo(8, 28);
      ctx.stroke();
      ctx.fillStyle = "#c8ccd6";
      for (const [x, y] of [[-17, -20], [17, -20], [-18, 2], [16, 6]]) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#33333f";
      ctx.beginPath();
      ctx.moveTo(-24, -26);
      ctx.lineTo(-6, -26);
      ctx.lineTo(-14, -8);
      ctx.closePath();
      ctx.fill();
      break;
    case "santa":
      ctx.fillStyle = "#d62839";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-24, -26, 48, 8);
      ctx.fillRect(-24, 22, 48, 8);
      ctx.fillRect(-2, -18, 5, 40);
      ctx.fillStyle = "#15151f";
      ctx.fillRect(-24, 0, 48, 8);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-4, -1, 12, 10);
      break;
    case "denim":
      ctx.fillStyle = "#3a6ea5";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "#8fb8e6";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-20, -18, 17, 14);
      ctx.strokeRect(8, -18, 14, 14);
      ctx.beginPath();
      ctx.moveTo(2, -26);
      ctx.lineTo(2, 28);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.arc(2, -14, 2.3, 0, Math.PI * 2);
      ctx.arc(2, 4, 2.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "prison":
      ctx.fillStyle = "#f08a24";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#15151f";
      ctx.font = "bold 18px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("13", 2, 4);
      ctx.fillRect(-24, -26, 48, 4);
      break;
    case "puffer":
      ctx.fillStyle = "#2fd1a5";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.lineWidth = 2;
      for (let y = -12; y < 28; y += 13) {
        ctx.beginPath();
        ctx.moveTo(-24, y);
        ctx.quadraticCurveTo(0, y + 5, 24, y);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.fillRect(-20, -22, 5, 46);
      break;
    case "spacesuit":
      ctx.fillStyle = "#f2f2f7";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#3ec1ff";
      ctx.fillRect(-24, 10, 48, 5);
      ctx.fillStyle = "#ff8a3d";
      rr(ctx, -12, -14, 26, 18, 3);
      ctx.fill();
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(-4, -5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3ec1ff";
      ctx.beginPath();
      ctx.arc(7, -5, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "bee":
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#1a1208" : "#ffd23f";
        ctx.fillRect(-24, -26 + i * 8, 48, 8);
      }
      break;
    case "tiger":
      ctx.fillStyle = "#f08a24";
      ctx.fillRect(-24, -26, 48, 54);
      ctx.fillStyle = "#fff3dc";
      ctx.beginPath();
      ctx.ellipse(2, 8, 11, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a1208";
      for (const y of [-22, -10, 2, 14]) {
        ctx.beginPath();
        ctx.moveTo(-24, y);
        ctx.lineTo(-9, y + 4);
        ctx.lineTo(-24, y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(24, y + 4);
        ctx.lineTo(13, y + 8);
        ctx.lineTo(24, y + 12);
        ctx.closePath();
        ctx.fill();
      }
      break;
  }
}

function drawAccessory(ctx: CanvasRenderingContext2D, id: string, t: number) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#15151f";
  switch (id) {
    case "viking":
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#f1e6c8";
        ctx.beginPath();
        ctx.moveTo(s * 18, -56);
        ctx.quadraticCurveTo(s * 38, -58, s * 36, -84);
        ctx.quadraticCurveTo(s * 28, -66, s * 12, -64);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#8d96a3";
      ctx.beginPath();
      ctx.arc(0, -52, 22, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5b6270";
      ctx.fillRect(-22, -56, 44, 6);
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(-2, -72, 4, 20);
      break;
    case "sombrero":
      ctx.fillStyle = "#e6b422";
      ctx.beginPath();
      ctx.ellipse(0, -58, 42, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, -60);
      ctx.quadraticCurveTo(-14, -84, 0, -86);
      ctx.quadraticCurveTo(14, -84, 16, -60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d62839";
      ctx.fillRect(-15, -68, 30, 6);
      break;
    case "party":
      ctx.fillStyle = "#ff6ad5";
      ctx.beginPath();
      ctx.moveTo(-14, -58);
      ctx.lineTo(0, -98);
      ctx.lineTo(14, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd23f";
      for (const [x, y] of [[-4, -72], [4, -82], [5, -64]]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3ec1ff";
      ctx.beginPath();
      ctx.arc(0, -99, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "santahat":
      ctx.fillStyle = "#d62839";
      ctx.beginPath();
      ctx.moveTo(-21, -56);
      ctx.quadraticCurveTo(-18, -86, 12, -84);
      ctx.quadraticCurveTo(26, -80, 30, -66);
      ctx.lineTo(21, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      rr(ctx, -24, -62, 48, 10, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(30, -64, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "straw":
      ctx.fillStyle = "#e8c872";
      ctx.beginPath();
      ctx.ellipse(0, -57, 38, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -58, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c1121f";
      ctx.fillRect(-18, -66, 36, 6);
      ctx.strokeStyle = "rgba(150,110,30,.6)";
      ctx.lineWidth = 1.2;
      for (let x = -28; x < 30; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, -59);
        ctx.lineTo(x + 3, -55);
        ctx.stroke();
      }
      break;
    case "goggles":
      ctx.strokeStyle = "#5a3b22";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-22, -46);
      ctx.lineTo(22, -46);
      ctx.stroke();
      for (const gx of [-2, 14]) {
        ctx.fillStyle = "#a6e3ff";
        ctx.strokeStyle = "#c9a227";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(gx, -40, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.7)";
        ctx.fillRect(gx - 5, -45, 4, 3);
      }
      break;
    case "shades":
      ctx.fillStyle = "#0b0b12";
      rr(ctx, -12, -47, 18, 13, 5);
      ctx.fill();
      rr(ctx, 6, -47, 18, 13, 5);
      ctx.fill();
      ctx.strokeStyle = "#0b0b12";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(5, -42);
      ctx.lineTo(8, -42);
      ctx.moveTo(-12, -42);
      ctx.lineTo(-22, -44);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.fillRect(-9, -45, 5, 2);
      ctx.fillRect(9, -45, 5, 2);
      break;
    case "laurel":
      ctx.fillStyle = "#4fae4a";
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i * Math.PI) / 8;
        const px = Math.cos(a) * 21;
        const py = -50 + Math.sin(a) * 19;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + Math.PI / 2 + (i % 2 ? 0.5 : -0.5));
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#d62839";
      for (const x of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.arc(x, -66 + Math.abs(x) * 0.25, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "bandana":
      ctx.fillStyle = "#d62839";
      ctx.fillRect(-22, -58, 44, 9);
      ctx.strokeRect(-22, -58, 44, 9);
      ctx.fillStyle = "#fff";
      for (const x of [-14, -4, 6, 16]) {
        ctx.beginPath();
        ctx.arc(x, -53.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#d62839";
      ctx.beginPath();
      ctx.moveTo(-22, -54);
      ctx.lineTo(-38, -60);
      ctx.lineTo(-34, -52);
      ctx.lineTo(-40, -44);
      ctx.lineTo(-22, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "catears":
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#2a2d3e";
        ctx.beginPath();
        ctx.moveTo(s * 20, -56);
        ctx.lineTo(s * 17, -80);
        ctx.lineTo(s * 3, -62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ff8aa8";
        ctx.beginPath();
        ctx.moveTo(s * 16, -60);
        ctx.lineTo(s * 15, -73);
        ctx.lineTo(s * 8, -63);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case "afro":
      ctx.fillStyle = "#3b2314";
      ctx.beginPath();
      ctx.arc(0, -72, 25, 0, Math.PI * 2);
      ctx.arc(-18, -64, 12, 0, Math.PI * 2);
      ctx.arc(18, -64, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5a3a22";
      for (const [x, y] of [[-8, -80], [6, -84], [14, -72], [-14, -70], [0, -70]]) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "mohawk":
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 ? "#3ec1ff" : "#ff6ad5";
        ctx.beginPath();
        ctx.moveTo(i * 7 - 5, -60);
        ctx.lineTo(i * 7 + 0, -86 + Math.abs(i) * 6);
        ctx.lineTo(i * 7 + 5, -60);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "cap":
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(0, -52, 22, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c92a37";
      rr(ctx, 4, -54, 28, 6, 3);
      ctx.fill();
      ctx.stroke();
      break;
    case "tophat":
      ctx.fillStyle = "#16161f";
      rr(ctx, -15, -92, 30, 38, 3);
      ctx.fill();
      ctx.stroke();
      rr(ctx, -26, -58, 52, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d62839";
      ctx.fillRect(-15, -66, 30, 7);
      break;
    case "crown":
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.moveTo(-16, -58);
      ctx.lineTo(-18, -80);
      ctx.lineTo(-8, -70);
      ctx.lineTo(0, -84);
      ctx.lineTo(8, -70);
      ctx.lineTo(18, -80);
      ctx.lineTo(16, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.arc(0, -64, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "horns":
      ctx.fillStyle = "#e63946";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 10, -58);
        ctx.quadraticCurveTo(s * 22, -66, s * 18, -82);
        ctx.quadraticCurveTo(s * 12, -68, s * 4, -62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "glasses":
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(190,230,255,.35)";
      ctx.beginPath();
      ctx.arc(-2, -40, 8.5, 0, Math.PI * 2);
      ctx.arc(14, -40, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6.5, -40);
      ctx.lineTo(5.5, -40);
      ctx.moveTo(-10.5, -40);
      ctx.lineTo(-22, -42);
      ctx.stroke();
      break;
    case "headband":
      ctx.fillStyle = "#e63946";
      ctx.fillRect(-22, -54, 44, 8);
      ctx.beginPath();
      ctx.moveTo(-22, -50);
      ctx.lineTo(-36, -44 + Math.sin(t * 8) * 3);
      ctx.lineTo(-33, -52);
      ctx.lineTo(-40, -58 + Math.sin(t * 8) * 3);
      ctx.lineTo(-22, -54);
      ctx.fill();
      break;
    case "halo":
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -74 + Math.sin(t * 3) * 2, 15, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "helmet":
      ctx.fillStyle = "#8d96a3";
      ctx.beginPath();
      ctx.arc(0, -46, 24, Math.PI, 0);
      ctx.lineTo(24, -44);
      ctx.lineTo(-24, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4d5563";
      ctx.fillRect(-3, -70, 6, 26);
      break;
    case "bow":
      ctx.fillStyle = "#ff6ad5";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-8, -64);
        ctx.lineTo(-8 + s * 14, -74);
        ctx.lineTo(-8 + s * 14, -56);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(-8, -64, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "mustache":
      ctx.fillStyle = "#2b1b12";
      ctx.beginPath();
      ctx.moveTo(6, -31);
      ctx.quadraticCurveTo(-4, -38, -10, -28);
      ctx.quadraticCurveTo(-2, -30, 6, -26);
      ctx.quadraticCurveTo(14, -30, 22, -28);
      ctx.quadraticCurveTo(16, -38, 6, -31);
      ctx.fill();
      break;
    case "propeller": {
      ctx.fillStyle = "#3ec1ff";
      ctx.beginPath();
      ctx.arc(0, -56, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-1.5, -72, 3, 8);
      const s = Math.cos(t * 22);
      ctx.fillStyle = "#e63946";
      ctx.beginPath();
      ctx.ellipse(0, -72, 16 * Math.abs(s) + 1, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "wizard":
      ctx.fillStyle = "#2c2370";
      ctx.beginPath();
      ctx.ellipse(0, -57, 28, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3b2f8f";
      ctx.beginPath();
      ctx.moveTo(-17, -58);
      ctx.quadraticCurveTo(-10, -92, 14, -110);
      ctx.quadraticCurveTo(16, -84, 17, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-17, -66, 34, 6);
      ctx.beginPath();
      ctx.arc(-3, -80, 2.6, 0, Math.PI * 2);
      ctx.arc(6, -92, 2, 0, Math.PI * 2);
      ctx.arc(5, -72, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "pirate":
      ctx.fillStyle = "#2a2a38";
      ctx.beginPath();
      ctx.moveTo(-30, -52);
      ctx.quadraticCurveTo(-24, -82, 0, -82);
      ctx.quadraticCurveTo(24, -82, 30, -52);
      ctx.quadraticCurveTo(0, -62, -30, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-27, -54);
      ctx.quadraticCurveTo(0, -63, 27, -54);
      ctx.stroke();
      ctx.fillStyle = "#f4f4f8";
      ctx.beginPath();
      ctx.arc(0, -69, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, -66, 6, 4);
      ctx.strokeStyle = "#f4f4f8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, -64);
      ctx.lineTo(8, -58);
      ctx.moveTo(8, -64);
      ctx.lineTo(-8, -58);
      ctx.stroke();
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.arc(-2, -70, 1.2, 0, Math.PI * 2);
      ctx.arc(2, -70, 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "cowboy":
      ctx.fillStyle = "#8a5a2b";
      ctx.beginPath();
      ctx.moveTo(-36, -62);
      ctx.quadraticCurveTo(-28, -50, 0, -52);
      ctx.quadraticCurveTo(28, -50, 36, -62);
      ctx.quadraticCurveTo(24, -57, 0, -58);
      ctx.quadraticCurveTo(-24, -57, -36, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#a06a32";
      rr(ctx, -15, -82, 30, 28, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#3b2410";
      ctx.fillRect(-15, -64, 30, 6);
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.arc(0, -61, 2.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "chef":
      ctx.fillStyle = "#fff";
      for (const [cx, cy, r] of [[-12, -68, 10], [0, -75, 12], [12, -68, 10]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      rr(ctx, -17, -66, 34, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#cfd6e2";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -64);
      ctx.lineTo(-6, -54);
      ctx.moveTo(6, -64);
      ctx.lineTo(6, -54);
      ctx.stroke();
      break;
    case "monocle":
      ctx.strokeStyle = "#d4a017";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(190,230,255,.3)";
      ctx.beginPath();
      ctx.arc(14, -40, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18, -31);
      ctx.quadraticCurveTo(24, -22, 16, -8);
      ctx.stroke();
      break;
    case "eyepatch":
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -46);
      ctx.lineTo(-22, -54);
      ctx.moveTo(22, -42);
      ctx.lineTo(24, -44);
      ctx.stroke();
      ctx.fillStyle = "#15151f";
      ctx.beginPath();
      ctx.ellipse(14, -40, 10, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.25)";
      ctx.beginPath();
      ctx.ellipse(11, -43, 3, 2, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "headphones":
      ctx.strokeStyle = "#2a2d3e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -40, 26, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2.5;
      for (const x of [-33, 21]) {
        ctx.fillStyle = "#2a2d3e";
        rr(ctx, x, -50, 12, 22, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ff4d6d";
        rr(ctx, x + 3, -45, 6, 12, 3);
        ctx.fill();
      }
      break;
    case "beanie":
      ctx.fillStyle = "#2fd1a5";
      ctx.beginPath();
      ctx.arc(0, -46, 23, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1fa386";
      rr(ctx, -25, -53, 50, 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -19; x <= 19; x += 6) {
        ctx.moveTo(x, -53);
        ctx.lineTo(x, -43);
      }
      ctx.stroke();
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, -73, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "bunny": {
      const sway = Math.sin(t * 3) * 0.05;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 9, -60);
        ctx.rotate(s * 0.15 + sway * s);
        ctx.fillStyle = "#f4f4f8";
        ctx.beginPath();
        ctx.ellipse(0, -20, 7, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ff9ecb";
        ctx.beginPath();
        ctx.ellipse(0, -19, 3.2, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case "unicorn": {
      for (const [c, dx, dy] of [["#ff6ad5", 0, 0], ["#3ec1ff", 4, 5], ["#ffd23f", 8, 10]] as [string, number, number][]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-6 + dx * 0.3, -60);
        ctx.quadraticCurveTo(-26 + dx, -66 + dy * 0.4, -26 + dx, -42 + dy + Math.sin(t * 3 + dx) * 1.5);
        ctx.stroke();
      }
      ctx.lineCap = "butt";
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "#ffe9a3";
      ctx.beginPath();
      ctx.moveTo(1, -60);
      ctx.lineTo(7, -92);
      ctx.lineTo(13, -60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#e0a63a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -68);
      ctx.lineTo(11, -72);
      ctx.moveTo(4.5, -76);
      ctx.lineTo(9.5, -80);
      ctx.stroke();
      break;
    }
    case "flower":
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.ellipse(-8 + Math.cos(a) * 7, -63 + Math.sin(a) * 7, 5, 3.2, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.arc(-8, -63, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "antenna":
      for (const s of [-1, 1]) {
        const sw = Math.sin(t * 4 + s) * 3;
        ctx.strokeStyle = "#8d96a3";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(s * 8, -62);
        ctx.quadraticCurveTo(s * 10 + sw, -74, s * 15 + sw, -86);
        ctx.stroke();
        ctx.strokeStyle = "#15151f";
        ctx.lineWidth = 2;
        ctx.fillStyle = s < 0 ? "#e63946" : "#7ddc5a";
        ctx.beginPath();
        ctx.arc(s * 15 + sw, -88, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "flame":
      for (let i = -2; i <= 2; i++) {
        const h = 24 + Math.sin(t * 9 + i * 1.7) * 8 + (2 - Math.abs(i)) * 6;
        const sw = Math.sin(t * 7 + i) * 3;
        const x = i * 9;
        ctx.fillStyle = "#ff5a1f";
        ctx.beginPath();
        ctx.moveTo(x - 6, -58);
        ctx.quadraticCurveTo(x - 7, -58 - h * 0.55, x + sw, -58 - h);
        ctx.quadraticCurveTo(x + 7, -58 - h * 0.55, x + 6, -58);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd23f";
        ctx.beginPath();
        ctx.moveTo(x - 3, -58);
        ctx.quadraticCurveTo(x - 3.5, -58 - h * 0.4, x + sw * 0.6, -58 - h * 0.62);
        ctx.quadraticCurveTo(x + 3.5, -58 - h * 0.4, x + 3, -58);
        ctx.closePath();
        ctx.fill();
      }
      break;
  }
}

let GFX: Quality = "standard";
/** Качество графики (влияет на моргание, блики и т.д.) */
export function setGfx(q: Quality) {
  GFX = q;
}

export interface PillOpts {
  facing: 1 | -1;
  t: number;
  rot?: number; // наклон (скольжение / рэгдолл)
  walk?: number; // 0..1 интенсивность хода
  flash?: number; // 0..1 белая вспышка урона
  weapon?: WeaponKind | null;
  swing?: number; // -1 нет замаха, 0..1 прогресс
  blocking?: boolean;
  parryGlow?: boolean;
  alpha?: number;
  scale?: number;
  squash?: number; // вертикальное растяжение
  center?: boolean; // x,y - центр тела (вращение вокруг центра)
  anchor?: number; // локальная y-точка, которая ставится в (x,y) в режиме center
  half?: "top" | "bottom"; // половинка разломанной таблетки
  kick?: number; // отдача огнестрела 0..1
  bomb?: number; // >0 - бомба за спиной (оставшееся время)
  seed?: number;
  shut?: boolean; // глаза закрыты (оглушён)
}

const BLINK_FACES = new Set(["smile", "angry", "smirk", "cat", "cry", "vampire", "evil"]);

function drawBomb(ctx: CanvasRenderingContext2D, fuse: number, t: number) {
  const hot = fuse < 4 ? Math.sin(t * (10 + (4 - fuse) * 6)) > 0 : false;
  ctx.save();
  ctx.translate(-30, -6);
  ctx.fillStyle = "#1a1a24";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hot ? "#ff4d4d" : "#3a3a4a";
  ctx.beginPath();
  ctx.arc(-4, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#555";
  ctx.fillRect(-4, -18, 8, 6);
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(6, -26, 12, -24);
  ctx.stroke();
  ctx.fillStyle = Math.sin(t * 30) > 0 ? "#ffd23f" : "#ff6a1a";
  ctx.beginPath();
  ctx.arc(12, -24, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPill(ctx: CanvasRenderingContext2D, av: Avatar, x: number, feetY: number, o: PillOpts) {
  const swing = o.swing ?? -1;
  const sc = o.scale ?? 1;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  if (o.center) {
    ctx.translate(x, feetY);
    ctx.scale(o.facing * sc, sc);
    ctx.rotate(o.rot ?? 0);
    ctx.translate(0, -(o.anchor ?? -20));
  } else {
    ctx.translate(x, feetY - 22 * sc);
    ctx.scale(o.facing * sc, sc);
    const wob = o.walk ? Math.sin(o.t * 16) * 0.07 * o.walk : Math.sin(o.t * 2.2) * 0.012;
    ctx.rotate((o.rot ?? 0) + wob);
    const sq0 = o.squash ?? 0;
    ctx.scale(1 - sq0 * 0.4, 1 + sq0);
  }
  if (o.half) {
    ctx.beginPath();
    ctx.rect(-60, o.half === "top" ? -90 : -20, 120, o.half === "top" ? 70 : 70);
    ctx.clip();
  }

  // бомба за спиной
  if (o.bomb && o.bomb > 0) drawBomb(ctx, o.bomb, o.t);

  // плащ
  if (av.clothes === "cape") {
    ctx.fillStyle = "#c1121f";
    ctx.beginPath();
    ctx.moveTo(-14, -30);
    ctx.quadraticCurveTo(-48 - Math.abs(o.walk ?? 0) * 10, -6, -40, 28);
    ctx.lineTo(-8, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#15151f";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // задняя рука
  if (!o.half) drawHand(ctx, -25, -14 + Math.sin(o.t * 2.2) * 1.5);

  // тело
  ctx.save();
  bodyPath(ctx);
  ctx.clip();
  ctx.fillStyle = av.color1;
  ctx.fillRect(-24, -64, 48, 44);
  ctx.fillStyle = av.color2;
  ctx.fillRect(-24, -20, 48, 44);
  drawClothes(ctx, av.clothes);
  if (GFX === "high") {
    // объём: мягкий градиент и глянец
    const vg = ctx.createLinearGradient(-24, 0, 24, 0);
    vg.addColorStop(0, "rgba(255,255,255,.2)");
    vg.addColorStop(0.45, "rgba(255,255,255,0)");
    vg.addColorStop(1, "rgba(0,0,0,.28)");
    ctx.fillStyle = vg;
    ctx.fillRect(-24, -64, 48, 90);
    ctx.fillStyle = "rgba(255,255,255,.2)";
    ctx.beginPath();
    ctx.ellipse(-8, -50, 5, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // блик и тень
  ctx.fillStyle = "rgba(255,255,255,.28)";
  rr(ctx, -16, -56, 7, 34, 3.5);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.14)";
  ctx.fillRect(10, -64, 14, 90);
  if (av.clothes === "cape") {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(-14, -28, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#15151f";
  bodyPath(ctx);
  ctx.stroke();
  // линия раздела таблетки
  if (av.clothes === "none" && !o.half) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.beginPath();
    ctx.moveTo(-21.5, -20);
    ctx.lineTo(21.5, -20);
    ctx.stroke();
  }
  // место разлома
  if (o.half) {
    ctx.fillStyle = "#e0425f";
    ctx.fillRect(-22, o.half === "top" ? -22 : -20, 44, 3);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-14, o.half === "top" ? -19 : -20, 28, 1.5);
  }

  drawFace(ctx, av.face);
  // моргание и закрытые глаза (только «Высокая» графика)
  if (GFX === "high" && BLINK_FACES.has(av.face) && o.half !== "bottom") {
    const bt = (o.t + (o.seed ?? 0)) % 3.7;
    const closed = o.shut || bt < 0.16;
    if (closed) {
      const ey = -40;
      ctx.fillStyle = av.color1;
      ctx.fillRect(-8, ey - 4.4, 28, 9);
      ctx.fillStyle = "rgba(0,0,0,.14)";
      ctx.fillRect(10, ey - 4.4, 10, 9);
      ctx.strokeStyle = "#15151f";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-2, ey - 2.5, 4.2, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.moveTo(14 + 4.2 * Math.cos(0.12 * Math.PI), ey - 2.5 + 4.2 * Math.sin(0.12 * Math.PI));
      ctx.arc(14, ey - 2.5, 4.2, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    }
  }
  drawAccessory(ctx, av.accessory, o.t);

  if (o.flash && o.flash > 0) {
    ctx.save();
    bodyPath(ctx);
    ctx.clip();
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, o.flash)})`;
    ctx.fillRect(-24, -64, 48, 90);
    ctx.restore();
  }

  if (o.half) {
    ctx.restore();
    return;
  }

  // передняя рука / оружие
  const weapon = o.weapon || null;
  if (o.blocking) {
    drawHand(ctx, 22, -30);
    drawHand(ctx, 28, -20);
    ctx.lineWidth = 4;
    ctx.strokeStyle = o.parryGlow ? "rgba(255,255,255,.95)" : "rgba(120,200,255,.7)";
    ctx.beginPath();
    ctx.arc(10, -30, 44, -0.8, 0.8);
    ctx.stroke();
  } else if (weapon && isGun(weapon)) {
    ctx.save();
    const kick = o.kick ?? 0;
    ctx.translate(26 - kick * 6, -24);
    ctx.rotate(-kick * 0.12);
    drawGun(ctx, weapon);
    drawHand(ctx, 1, 4);
    if (kick > 0.55) {
      const mx = weapon === "pistol" ? 30 : weapon === "revolver" ? 44 : weapon === "m4a1" ? 68 : 70;
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.moveTo(mx, -8);
      ctx.lineTo(mx + 16, -14);
      ctx.lineTo(mx + 9, -6);
      ctx.lineTo(mx + 20, -2);
      ctx.lineTo(mx + 8, -1);
      ctx.lineTo(mx + 14, 6);
      ctx.lineTo(mx, -3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (weapon) {
    ctx.save();
    const hx = 24;
    const hy = -22;
    ctx.translate(hx, hy);
    let ang = 0.45;
    if (swing >= 0) {
      const p = Math.min(1, swing);
      const e = p < 0.4 ? -0.9 * (p / 0.4) : -0.9 + 3.3 * Math.pow((p - 0.4) / 0.6, 0.6);
      ang = e;
    }
    ctx.rotate(ang);
    drawWeapon(ctx, weapon);
    drawHand(ctx, 0, 2);
    ctx.restore();
  } else {
    let hx = 25;
    let hy = -18 + Math.sin(o.t * 2.2 + 1) * 1.5;
    if (swing >= 0) {
      const p = Math.min(1, swing);
      const ext = p < 0.3 ? -8 * (p / 0.3) : Math.sin(((p - 0.3) / 0.7) * Math.PI) * 36 - 8 * (1 - (p - 0.3) / 0.7);
      hx += ext;
      hy = -30;
    }
    drawHand(ctx, hx, hy);
  }
  ctx.restore();
}

function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#f4f4f8";
  ctx.strokeStyle = "#15151f";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
