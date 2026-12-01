"use client";

import { useEffect, useRef, useState } from "react";
import { Game, type MatchResult, type Quality } from "@/game/engine";
import type { GameCfg } from "./types";
import { Icon } from "./ui";

function TouchBtn({ size, icon, label, onDown, onUp, style }: { size: number; icon: "left" | "right" | "up" | "slide" | "fist" | "shield"; label: string; onDown: () => void; onUp?: () => void; style?: React.CSSProperties }) {
  const [down, setDown] = useState(false);
  return (
    <div
      className={`touch-btn ${down ? "down" : ""}`}
      style={{ width: size, height: size, position: "absolute", ...style }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDown(true);
        onDown();
      }}
      onPointerUp={() => {
        setDown(false);
        onUp?.();
      }}
      onPointerCancel={() => {
        setDown(false);
        onUp?.();
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
      role="button"
    >
      <div className="flex flex-col items-center">
        <Icon name={icon} size={size * 0.42} />
        <span style={{ fontSize: Math.max(10, size * 0.14) }}>{label}</span>
      </div>
    </div>
  );
}

export function GameScreen({ cfg, blood, graphics, onEnd }: { cfg: GameCfg; blood: boolean; graphics: Quality; onEnd: (r: MatchResult) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [touch, setTouch] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new Game(canvas, {
      mapId: cfg.mapId,
      mode: cfg.mode,
      scenario: cfg.scenario,
      me: cfg.me,
      opp: cfg.opp,
      difficulty: cfg.difficulty,
      blood,
      graphics,
      host: cfg.host,
      net: cfg.link,
      onEnd: (r) => endRef.current(r),
    });
    gameRef.current = game;
    cfg.link?.setHandler((ev, d) => game.handleNet(ev, d));
    game.start();
    return () => {
      game.stop();
      cfg.link?.close();
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg]);

  const inp = () => gameRef.current?.input;

  return (
    <div className="fixed inset-0 select-none bg-black" style={{ touchAction: "none" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />

      <button
        className="btn btn-small !w-auto"
        style={{ position: "absolute", right: 8, top: 8, opacity: 0.8, padding: "5px 12px", fontSize: 13 }}
        onClick={() => setConfirmQuit(true)}
      >
        Выйти
      </button>

      {!touch && (
        <div className="pointer-events-none absolute bottom-2 left-3 hidden rounded-lg px-3 py-1 text-xs md:block" style={{ background: "rgba(0,0,0,.55)", color: "#cfd3f0" }}>
          A/D - ход, W/Пробел - прыжок, S/Shift - скольжение, J/ЛКМ - удар, K/ПКМ - блок. В воздухе у стены: зажмите в её сторону - скольжение, прыжок - отскок
        </div>
      )}

      {touch && (
        <>
          <TouchBtn size={78} icon="left" label="Влево" style={{ left: 14, bottom: 26 }} onDown={() => inp() && (inp()!.left = true)} onUp={() => inp() && (inp()!.left = false)} />
          <TouchBtn size={78} icon="right" label="Вправо" style={{ left: 104, bottom: 26 }} onDown={() => inp() && (inp()!.right = true)} onUp={() => inp() && (inp()!.right = false)} />
          <TouchBtn size={66} icon="up" label="Прыжок" style={{ right: 100, bottom: 108 }} onDown={() => inp() && (inp()!.jumpP = true)} />
          <TouchBtn size={66} icon="slide" label="Скольж." style={{ right: 176, bottom: 30 }} onDown={() => inp() && (inp()!.slideP = true)} />
          <TouchBtn
            size={84}
            icon="fist"
            label="Удар"
            style={{ right: 14, bottom: 30 }}
            onDown={() => {
              const i = inp();
              if (i) {
                i.attack = true;
                i.attackP = true;
              }
            }}
            onUp={() => inp() && (inp()!.attack = false)}
          />
          <TouchBtn size={66} icon="shield" label="Блок" style={{ right: 16, bottom: 128 }} onDown={() => inp() && (inp()!.block = true)} onUp={() => inp() && (inp()!.block = false)} />
        </>
      )}

      {confirmQuit && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,.6)" }}>
          <div className="panel pop w-80 text-center">
            <div className="mb-4 text-xl font-black">{cfg.scenario ? "Покинуть игру?" : "Покинуть бой?"}</div>
            <p className="mb-4 text-sm" style={{ color: "var(--muted)" }}>
              {cfg.scenario === "zombie" ? "Игра завершится, монеты за убитых зомби сохранятся." : cfg.scenario === "bomb" ? "Вы покинете комнату." : "Награда не будет начислена, засчитается поражение."}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn btn-small" onClick={() => setConfirmQuit(false)}>
                Остаться
              </button>
              <button className="btn btn-small btn-primary" onClick={() => gameRef.current?.quit()}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
