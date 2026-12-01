"use client";

import { useEffect, useRef } from "react";
import { drawPill } from "@/game/draw";
import type { Avatar } from "@/lib/items";

export function PillPreview({ avatar, width = 220, height = 260, scale = 2, animate = true, className }: { avatar: Avatar; width?: number; height?: number; scale?: number; animate?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = width * dpr;
    c.height = height * dpr;
    const ctx = c.getContext("2d") as CanvasRenderingContext2D;
    let raf = 0;
    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawPill(ctx, avatar, width / 2, height - 14, { facing: 1, t: t / 1000, scale });
      if (animate) raf = requestAnimationFrame(draw);
    };
    draw(0);
    return () => cancelAnimationFrame(raf);
  }, [avatar, width, height, scale, animate]);
  return <canvas ref={ref} className={className} style={{ width, height }} />;
}
