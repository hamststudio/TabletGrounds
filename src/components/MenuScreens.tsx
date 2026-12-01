"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app";
import type { Difficulty } from "@/game/bot";
import { findMatch, joinRoom, type MatchFound, type RoomJoined } from "@/game/net";
import { Background, BackButton, CoinIcon, Logo, Title } from "./ui";
import { PillPreview } from "./PillPreview";

export function MainMenu({ go }: { go: (s: string) => void }) {
  const { profile, signOut } = useApp();
  if (!profile) return null;
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <div className="mb-6">
          <Logo big />
        </div>
        <div className="panel">
          <div className="mb-5 flex items-center gap-4">
            <div className="rounded-2xl p-1" style={{ background: "var(--panel2)" }}>
              <PillPreview avatar={profile.avatar} width={84} height={104} scale={0.95} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xl font-black">{profile.username}</div>
              <div className="mt-1 flex items-center gap-1 font-bold">
                <CoinIcon /> {profile.coins}
              </div>
              <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                Побед: {profile.wins} / Поражений: {profile.losses}
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <button className="btn btn-primary" onClick={() => go("mode")}>
              Играть
            </button>
            <button className="btn" onClick={() => go("avatar")}>
              Аватар
            </button>
            <button className="btn" onClick={() => go("settings")}>
              Настройки
            </button>
            <button className="btn btn-small" onClick={() => void signOut()}>
              Выйти из аккаунта
            </button>
          </div>
        </div>
      </div>
    </Background>
  );
}

export function ModeSelect({ go }: { go: (s: string) => void }) {
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <Title sub="Выберите режим">Играть</Title>
        <div className="panel space-y-3">
          <button className="btn btn-primary" onClick={() => go("arena")}>
            Арена
          </button>
          <button className="btn" onClick={() => go("scenarios")}>
            Сценарии
          </button>
        </div>
        <BackButton onClick={() => go("menu")} />
      </div>
    </Background>
  );
}

export function Scenarios({ go, onSolo, onRoom }: { go: (s: string) => void; onSolo: (k: "zombie") => void; onRoom: (k: "zombie" | "bomb") => void }) {
  const [pick, setPick] = useState<"zombie" | null>(null);
  if (pick === "zombie") {
    return (
      <Background>
        <div className="w-full max-w-md pop">
          <Title sub="Карта: метро. Деньги дают за убийство зомби-таблеток">Зомби</Title>
          <div className="panel space-y-3">
            <button className="btn btn-primary" onClick={() => onSolo("zombie")}>
              <div>В одиночку</div>
              <div className="mt-1 text-xs font-normal opacity-80">Отбивайтесь от зомби и поездов в метро</div>
            </button>
            <button className="btn" onClick={() => onRoom("zombie")}>
              <div>Онлайн</div>
              <div className="mt-1 text-xs font-normal" style={{ color: "var(--muted)" }}>
                Кооператив до 4 игроков, огня по своим нет
              </div>
            </button>
          </div>
          <BackButton onClick={() => setPick(null)} />
        </div>
      </Background>
    );
  }
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <Title sub="Особые режимы с новыми правилами">Сценарии</Title>
        <div className="panel space-y-3">
          <button className="btn btn-primary" onClick={() => setPick("zombie")}>
            <div>Зомби</div>
            <div className="mt-1 text-xs font-normal opacity-80">Метро, зомби-таблетки, поезда и огнестрельное оружие. Один или онлайн</div>
          </button>
          <button className="btn" onClick={() => onRoom("bomb")}>
            <div>Бомба</div>
            <div className="mt-1 text-xs font-normal" style={{ color: "var(--muted)" }}>
              Передайте бомбу ударом, пока она не взорвалась. Только онлайн
            </div>
          </button>
        </div>
        <BackButton onClick={() => go("mode")} />
      </div>
    </Background>
  );
}

export function RoomQueue({ kind, go, onReady }: { kind: "zombie" | "bomb"; go: (s: string) => void; onReady: (kind: "zombie" | "bomb", r: RoomJoined, sid: string) => void }) {
  const { profile, userId } = useApp();
  const [err, setErr] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const sidRef = useRef("");

  useEffect(() => {
    if (!profile) return;
    if (!sidRef.current) sidRef.current = `${(userId || "u").slice(0, 8)}-${Math.random().toString(36).slice(2, 10)}`;
    setErr(null);
    setSecs(0);
    // joinRoom возвращает отмену именно ВХОДА: после onReady канал принадлежит игре
    // (link), поэтому размонтирование этого экрана больше не обрывает приём сообщений.
    const cancel = joinRoom(
      kind,
      { id: sidRef.current, name: profile.username, avatar: profile.avatar },
      {
        onReady: (r) => onReady(kind, r, sidRef.current),
        onError: (m) => setErr(m),
      },
    );
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => {
      cancel();
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return (
    <Background>
      <div className="w-full max-w-md pop text-center">
        <Title>{kind === "zombie" ? "Зомби: онлайн" : "Бомба"}</Title>
        <div className="panel py-8">
          {err ? (
            <>
              <p style={{ color: "#ff8a8a" }}>{err}</p>
              <button className="btn btn-small btn-primary mt-4" onClick={() => setAttempt((a) => a + 1)}>
                Повторить
              </button>
            </>
          ) : (
            <>
              <svg className="spin mx-auto mb-4" width="56" height="56" viewBox="0 0 50 50" aria-hidden>
                <circle cx="25" cy="25" r="20" fill="none" stroke="var(--line)" strokeWidth="6" />
                <path d="M25 5a20 20 0 0120 20" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />
              </svg>
              <div className="text-xl font-bold">Подключение к комнате...</div>
              <div className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                {kind === "bomb" ? "Раунд начнётся, когда в комнате будет минимум 2 игрока. Те, кто зайдёт позже, наблюдают до следующего раунда." : "К вам могут присоединиться другие игроки."}
              </div>
              {secs >= 12 && (
                <div className="mt-3 text-xs" style={{ color: "#ffb86b" }}>
                  Подключение занимает дольше обычного ({secs} с). Если ничего не происходит, проверьте интернет и включённую опцию «Allow public access» в Supabase → Realtime → Settings.
                </div>
              )}
            </>
          )}
        </div>
        <BackButton onClick={() => go("scenarios")} label="Отмена" />
      </div>
    </Background>
  );
}

export function ArenaSelect({ go }: { go: (s: string) => void }) {
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <Title sub="Случайная карта: Колизей, Офис, Замок или Улица">Арена</Title>
        <div className="panel space-y-3">
          <button className="btn btn-primary" onClick={() => go("queue")}>
            Публичная
          </button>
          <button className="btn" onClick={() => go("difficulty")}>
            Играть с ботом
          </button>
        </div>
        <BackButton onClick={() => go("mode")} />
      </div>
    </Background>
  );
}

export function DifficultySelect({ go, start }: { go: (s: string) => void; start: (d: Difficulty) => void }) {
  const items: { id: Difficulty; name: string; desc: string }[] = [
    { id: "easy", name: "Лёгкая", desc: "Бот медлителен и редко блокирует. Награда x0.6" },
    { id: "medium", name: "Средняя", desc: "Бот блокирует и использует оружие. Награда x1" },
    { id: "hard", name: "Сложная", desc: "Быстрые реакции, парирование, скольжение. Награда x1.4" },
  ];
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <Title sub="Бот выйдет в случайной одежде">Сложность</Title>
        <div className="panel space-y-3">
          {items.map((d) => (
            <button key={d.id} className="btn" onClick={() => start(d.id)}>
              <div>{d.name}</div>
              <div className="mt-1 text-xs font-normal" style={{ color: "var(--muted)" }}>
                {d.desc}
              </div>
            </button>
          ))}
        </div>
        <BackButton onClick={() => go("arena")} />
      </div>
    </Background>
  );
}

export function Queue({ go, onFound }: { go: (s: string) => void; onFound: (m: MatchFound) => void }) {
  const { profile, userId } = useApp();
  const [err, setErr] = useState<string | null>(null);
  const [found, setFound] = useState<MatchFound | null>(null);
  const [secs, setSecs] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const sidRef = useRef("");

  useEffect(() => {
    if (!profile) return;
    if (!sidRef.current) sidRef.current = `${(userId || "u").slice(0, 8)}-${Math.random().toString(36).slice(2, 10)}`;
    setErr(null);
    setFound(null);
    setSecs(0);
    let startTimer: ReturnType<typeof setTimeout> | null = null;
    let foundLink: MatchFound | null = null;
    const cancel = findMatch(
      { id: sidRef.current, name: profile.username, avatar: profile.avatar },
      {
        onFound: (m) => {
          foundLink = m;
          setFound(m);
          startTimer = setTimeout(() => {
            startTimer = null;
            foundLink = null;
            onFound(m);
          }, 1400);
        },
        onError: (m) => setErr(m),
      },
    );
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => {
      // cancel() отменяет только ПОИСК. Если матч уже передан в игру (onFound(m) вызван),
      // канал принадлежит игре и живёт дальше - раньше именно эта отмена глушила приём
      // всех сообщений соперника сразу после старта боя.
      cancel();
      clearInterval(t);
      if (startTimer) clearTimeout(startTimer);
      if (foundLink) {
        // соперник найден, но бой не начался (нажали «Отмена») - сообщаем ему и закрываем канал
        foundLink.link.send("left", {});
        foundLink.link.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return (
    <Background>
      <div className="w-full max-w-md pop text-center">
        <Title>Публичная арена</Title>
        <div className="panel py-8">
          {err ? (
            <>
              <p style={{ color: "#ff8a8a" }}>{err}</p>
              <button className="btn btn-small btn-primary mt-4" onClick={() => setAttempt((a) => a + 1)}>
                Повторить
              </button>
            </>
          ) : found ? (
            <>
              <div className="mb-3 text-xl font-black accent-text">Соперник найден</div>
              <div className="flex items-center justify-center gap-6">
                <PillPreview avatar={profile?.avatar ?? found.opp.avatar} width={100} height={130} scale={1.2} />
                <span className="text-2xl font-black">VS</span>
                <PillPreview avatar={found.opp.avatar} width={100} height={130} scale={1.2} />
              </div>
              <div className="mt-2 font-bold">{found.opp.name}</div>
            </>
          ) : (
            <>
              <svg className="spin mx-auto mb-4" width="56" height="56" viewBox="0 0 50 50" aria-hidden>
                <circle cx="25" cy="25" r="20" fill="none" stroke="var(--line)" strokeWidth="6" />
                <path d="M25 5a20 20 0 0120 20" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />
              </svg>
              <div className="text-xl font-bold">Ожидание соперника...</div>
              <div className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                Прошло {secs} с. Как только появится второй игрок, бой начнётся.
              </div>
            </>
          )}
        </div>
        <BackButton onClick={() => go("arena")} label="Отмена" />
      </div>
    </Background>
  );
}
