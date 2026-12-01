"use client";

import type { MatchResult } from "@/game/engine";
import { Background, CoinIcon } from "./ui";

export function ResultScreen({ result, online, onAgain, onMenu }: { result: MatchResult; online: boolean; onAgain: () => void; onMenu: () => void }) {
  const c = result.coins;
  const rows: [string, number][] = [
    ["Урон", c.damage],
    ["Движение", c.movement],
    ["Скорость", c.speed],
    ["Парирование", c.parry],
    [result.won ? "Бонус за победу" : "Бонус за участие", c.bonus],
  ];
  const scn = result.scenario;
  const title = scn ? (result.quit ? "Вы покинули игру" : "Игра окончена") : result.quit ? "Вы покинули бой" : result.won ? "Победа" : "Поражение";
  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <div className="panel text-center">
          <div className="text-4xl font-black" style={{ color: scn ? "#ffd23f" : result.won ? "#7ddc5a" : "#ff6b6b" }}>
            {title}
          </div>
          <div className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {scn ? result.mapName : `${result.mapName} - счёт раундов ${result.myWins}:${result.oppWins}`}
            {result.forfeit ? " (соперник вышел)" : ""}
          </div>

          {scn === "zombie" && (
            <div className="mt-5 rounded-2xl p-4 text-left" style={{ background: "var(--panel2)" }}>
              <div className="flex justify-between py-1">
                <span style={{ color: "var(--muted)" }}>Убито зомби</span>
                <span className="font-bold">{result.kills ?? 0}</span>
              </div>
              <div className="flex justify-between py-1">
                <span style={{ color: "var(--muted)" }}>Время в игре</span>
                <span className="font-bold">{fmt(result.time ?? 0)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t-2 pt-3 text-xl font-black" style={{ borderColor: "var(--line)" }}>
                <span>Итого</span>
                <span className="flex items-center gap-2">
                  +{c.total} <CoinIcon size={24} />
                </span>
              </div>
            </div>
          )}
          {scn === "bomb" && (
            <div className="mt-5 rounded-2xl p-4 text-left" style={{ background: "var(--panel2)" }}>
              <div className="flex justify-between py-1">
                <span style={{ color: "var(--muted)" }}>Выиграно раундов</span>
                <span className="font-bold">{result.myWins}</span>
              </div>
              <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                В этом режиме монеты не выдаются.
              </div>
            </div>
          )}

          {!result.quit && !scn && (
            <div className="mt-5 rounded-2xl p-4 text-left" style={{ background: "var(--panel2)" }}>
              {rows.map(([n, v]) => (
                <div key={n} className="flex justify-between py-1">
                  <span style={{ color: "var(--muted)" }}>{n}</span>
                  <span className="font-bold">+{v}</span>
                </div>
              ))}
              <div className="mt-2 flex items-center justify-between border-t-2 pt-3 text-xl font-black" style={{ borderColor: "var(--line)" }}>
                <span>Итого</span>
                <span className="flex items-center gap-2">
                  +{c.total} <CoinIcon size={24} />
                </span>
              </div>
            </div>
          )}

          <div className="mt-5 space-y-3">
            <button className="btn btn-primary" onClick={onAgain}>
              {online ? (scn ? "Играть ещё раз" : "Искать нового соперника") : "Сыграть ещё раз"}
            </button>
            <button className="btn" onClick={onMenu}>
              В главное меню
            </button>
          </div>
        </div>
      </div>
    </Background>
  );
}
