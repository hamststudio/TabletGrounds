"use client";

import type { ReactNode } from "react";

export function PillIcon({ size = 40, c1 = "var(--accent)", c2 = "#f2f2f7", rot = 0 }: { size?: number; c1?: string; c2?: string; rot?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
      <defs>
        <clipPath id={`pc-${size}-${rot}`}>
          <rect x="18" y="4" width="28" height="56" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#pc-${size}-${rot})`}>
        <rect x="18" y="4" width="28" height="28" fill={c1} />
        <rect x="18" y="32" width="28" height="28" fill={c2} />
        <rect x="21" y="8" width="4" height="18" rx="2" fill="rgba(255,255,255,.4)" />
      </g>
      <rect x="18" y="4" width="28" height="56" rx="14" fill="none" stroke="#15151f" strokeWidth="3" />
    </svg>
  );
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: "inline-block", verticalAlign: "middle" }}>
      <circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#a87b00" strokeWidth="2" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#a87b00" strokeWidth="1.5" />
      <rect x="10.8" y="8" width="2.4" height="8" rx="1" fill="#a87b00" />
    </svg>
  );
}

export function Logo({ big = false }: { big?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-3 select-none">
      <PillIcon size={big ? 64 : 44} rot={-18} />
      <h1 className={`${big ? "text-5xl" : "text-3xl"} font-black tracking-tight`} style={{ textShadow: "0 3px 0 rgba(0,0,0,.4)" }}>
        Tablet<span className="accent-text">Grounds</span>
      </h1>
      <PillIcon size={big ? 64 : 44} c1="#3ec1ff" rot={18} />
    </div>
  );
}

const FLOATERS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37) % 100,
  dur: 14 + ((i * 7) % 14),
  delay: -((i * 5) % 20),
  size: 30 + ((i * 11) % 46),
  c1: ["#ff4d6d", "#3ec1ff", "#ffd23f", "#7ddc5a", "#9b5cff", "#ff8a3d"][i % 6],
  rot: (i * 53) % 360,
}));

export function Background({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden" style={{ background: "radial-gradient(ellipse at 50% 0%, #1c2140 0%, #0d0f1a 70%)" }}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {FLOATERS.map((f, i) => (
          <div key={i} className="floaty" style={{ left: `${f.left}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}>
            <PillIcon size={f.size} c1={f.c1} rot={f.rot} />
          </div>
        ))}
      </div>
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-8">{children}</div>
    </div>
  );
}

export function BackButton({ onClick, label = "Назад" }: { onClick: () => void; label?: string }) {
  return (
    <button className="btn btn-small mt-4" onClick={onClick}>
      <span className="inline-flex items-center justify-center gap-2">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {label}
      </span>
    </button>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-5 text-center">
      <h2 className="text-3xl font-black">{children}</h2>
      {sub && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{sub}</p>}
    </div>
  );
}

export function Icon({ name, size = 28 }: { name: "left" | "right" | "up" | "slide" | "fist" | "shield"; size?: number }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {name === "left" && <path d="M15 5l-7 7 7 7" {...p} />}
      {name === "right" && <path d="M9 5l7 7-7 7" {...p} />}
      {name === "up" && <path d="M5 15l7-7 7 7M5 21l7-7 7 7" {...p} />}
      {name === "slide" && <path d="M3 17h14M12 11l6 6-6 6M4 8h8M4 12h5" {...p} />}
      {name === "fist" && <path d="M7 11V7a2 2 0 014 0v3m0 0V6a2 2 0 014 0v5m0 0V8a2 2 0 014 0v7a6 6 0 01-6 6h-2a6 6 0 01-5-3l-3-5a2 2 0 013-2l1 1" {...p} />}
      {name === "shield" && <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" {...p} />}
    </svg>
  );
}
