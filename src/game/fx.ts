import { GLASS_L, GLASS_R, H, W, type MapDef } from "./maps";
import type { Quality } from "./types";

/* ---------- Звук ---------- */

let actx: AudioContext | null = null;
export type SfxType = "hit" | "parry" | "pick" | "glass" | "swing" | "ko" | "shot" | "boom" | "horn" | "thud";

export function sfx(type: SfxType) {
  try {
    if (!actx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      actx = new AC();
    }
    if (actx.state === "suspended") void actx.resume();
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.connect(g);
    g.connect(actx.destination);
    const cfg: Record<SfxType, [OscillatorType, number, number, number, number]> = {
      hit: ["square", 160, 50, 0.14, 0.16],
      parry: ["triangle", 900, 1500, 0.18, 0.14],
      pick: ["triangle", 400, 800, 0.15, 0.1],
      glass: ["sawtooth", 2400, 400, 0.3, 0.12],
      swing: ["sine", 300, 150, 0.1, 0.05],
      ko: ["sawtooth", 300, 60, 0.5, 0.15],
      shot: ["sawtooth", 900, 90, 0.09, 0.09],
      boom: ["sawtooth", 140, 24, 0.7, 0.28],
      horn: ["square", 190, 170, 0.9, 0.1],
      thud: ["sine", 120, 40, 0.18, 0.2],
    };
    const c = cfg[type] || cfg.hit;
    o.type = c[0];
    o.frequency.setValueAtTime(c[1] || 200, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, c[2] || 80), t + (c[3] || 0.2));
    g.gain.setValueAtTime(c[4] || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (c[3] || 0.2));
    o.start(t);
    o.stop(t + (c[3] || 0.2) + 0.02);
  } catch {
    /* звук недоступен */
  }
}

/* ---------- Частицы ---------- */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
  shape: "sq" | "circ" | "star";
}
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
}
interface FloatText {
  x: number;
  y: number;
  txt: string;
  life: number;
  color: string;
}
interface Tracer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export class Fx {
  parts: Particle[] = [];
  drops: Drop[] = [];
  texts: FloatText[] = [];
  tracers: Tracer[] = [];
  bloodLayer: HTMLCanvasElement;
  private bctx: CanvasRenderingContext2D;
  private mul: number;

  constructor(public q: Quality) {
    this.mul = q === "low" ? 0.35 : q === "high" ? 1.35 : 1;
    this.bloodLayer = document.createElement("canvas");
    this.bloodLayer.width = W;
    this.bloodLayer.height = H;
    this.bctx = this.bloodLayer.getContext("2d") as CanvasRenderingContext2D;
  }

  private cnt(n: number) {
    return Math.max(1, Math.round(n * this.mul));
  }

  push(p: Particle) {
    if (this.parts.length < (this.q === "low" ? 120 : 600)) this.parts.push(p);
  }

  dust(x: number, y: number, n: number) {
    for (let i = 0; i < this.cnt(n); i++) {
      this.push({ x: x + (Math.random() - 0.5) * 24, y: y - 2, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 60, life: 0.35, max: 0.35, color: "rgba(230,230,230,0.7)", size: 3 + Math.random() * 3, grav: 0, shape: "circ" });
    }
  }

  sparks(x: number, y: number, color: string, n: number) {
    for (let i = 0; i < this.cnt(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 120 + Math.random() * 280;
      this.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.3 + Math.random() * 0.25, max: 0.55, color, size: 3 + Math.random() * 4, grav: 600, shape: "star" });
    }
  }

  burst(x: number, y: number, colors: string[], n: number, speed: number, life: number, size: number) {
    for (let i = 0; i < this.cnt(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: life * (0.6 + Math.random() * 0.6), max: life * 1.2, color: colors[i % colors.length], size: size * (0.5 + Math.random()), grav: -30, shape: "circ" });
    }
  }

  addText(x: number, y: number, txt: string, color: string) {
    this.texts.push({ x: Math.max(110, Math.min(W - 110, x)), y, txt, life: 1.1, color });
  }

  tracer(x1: number, y1: number, x2: number, y2: number) {
    if (this.tracers.length < 40) this.tracers.push({ x1, y1, x2, y2, life: 0.09 });
  }

  spawnBlood(x: number, y: number, dir: number, n: number) {
    const k = this.q === "low" ? 0.5 : 1;
    for (let i = 0; i < Math.max(2, Math.round(n * k)); i++) {
      this.drops.push({
        x,
        y: y + (Math.random() - 0.5) * 16,
        vx: dir * (60 + Math.random() * 300) + (Math.random() - 0.5) * 140,
        vy: -(80 + Math.random() * 340),
        life: 0.5 + Math.random() * 0.9,
        r: 1.5 + Math.random() * 2.3,
      });
    }
  }

  stain(x: number, y: number, kind: "floor" | "wall" | "back", r: number) {
    const c = this.bctx;
    c.fillStyle = kind === "back" ? "rgba(140,10,30,0.8)" : "rgba(170,14,38,0.92)";
    c.beginPath();
    if (kind === "floor") c.ellipse(x, y + 1, r * 2.2, Math.max(1.6, r * 0.7), 0, 0, Math.PI * 2);
    else if (kind === "wall") c.ellipse(x, y, Math.max(1.5, r * 0.8), r * 2.2, 0, 0, Math.PI * 2);
    else c.arc(x, y, r * 1.3, 0, Math.PI * 2);
    c.fill();
    if (kind !== "back" && Math.random() > 0.4) {
      c.beginPath();
      c.arc(x + (Math.random() - 0.5) * r * 6, y + (kind === "wall" ? Math.random() * r * 4 : 0), 1 + Math.random() * 1.3, 0, Math.PI * 2);
      c.fill();
    }
  }

  update(dt: number, m: MapDef, glass: { left: boolean; right: boolean }, lowest: number) {
    for (const p of this.parts) {
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 36 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const t of this.tracers) t.life -= dt;
    this.tracers = this.tracers.filter((t) => t.life > 0);

    const keep: Drop[] = [];
    for (const d of this.drops) {
      d.life -= dt;
      const py = d.y;
      d.vy += 1500 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      let done = false;
      for (const p of m.platforms) {
        if (d.vy > 0 && py <= p.y && d.y >= p.y && d.x >= p.x && d.x <= p.x + p.w) {
          this.stain(d.x, p.y, "floor", d.r);
          done = true;
          break;
        }
      }
      if (!done && m.backWall) {
        const wl = m.glass ? GLASS_L : 70;
        const wr = m.glass ? GLASS_R : W - 70;
        if (d.x <= wl && !(m.glass && glass.left)) {
          this.stain(wl + 2, d.y, "wall", d.r);
          done = true;
        } else if (d.x >= wr && !(m.glass && glass.right)) {
          this.stain(wr - 2, d.y, "wall", d.r);
          done = true;
        } else if (d.life <= 0 && d.y < lowest) {
          this.stain(d.x, d.y, "back", d.r);
          done = true;
        }
      }
      if (!done && d.y < m.killY + 20 && (d.life > -2 || m.backWall === false)) keep.push(d);
    }
    this.drops = keep.filter((d) => d.y < m.killY);
  }

  render(c: CanvasRenderingContext2D) {
    for (const t of this.tracers) {
      c.strokeStyle = `rgba(255,236,160,${Math.min(1, t.life * 12)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(t.x1, t.y1);
      c.lineTo(t.x2, t.y2);
      c.stroke();
    }
    for (const p of this.parts) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      c.globalAlpha = a;
      c.fillStyle = p.color;
      if (p.shape === "circ") {
        c.beginPath();
        c.arc(p.x, p.y, p.size * (0.6 + a * 0.4), 0, Math.PI * 2);
        c.fill();
      } else if (p.shape === "sq") {
        c.fillRect(p.x, p.y, p.size, p.size);
      } else {
        c.fillRect(p.x - p.size / 2, p.y - 1, p.size, 2);
        c.fillRect(p.x - 1, p.y - p.size / 2, 2, p.size);
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = "#b3122b";
    for (const d of this.drops) {
      c.beginPath();
      c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      c.fill();
    }
    c.textAlign = "center";
    c.font = "bold 22px 'Trebuchet MS', sans-serif";
    for (const t of this.texts) {
      c.globalAlpha = Math.min(1, t.life * 2);
      c.lineWidth = 4;
      c.strokeStyle = "rgba(0,0,0,.7)";
      c.strokeText(t.txt, t.x, t.y);
      c.fillStyle = t.color;
      c.fillText(t.txt, t.x, t.y);
    }
    c.globalAlpha = 1;
  }
}
