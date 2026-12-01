"use client";

import { useEffect, useState } from "react";
import { AppProvider, useApp } from "@/lib/app";
import { randomAvatar } from "@/lib/items";
import type { Difficulty } from "@/game/bot";
import type { MatchResult } from "@/game/engine";
import { hashString, MAP_IDS } from "@/game/maps";
import type { MatchFound, RoomJoined } from "@/game/net";
import { setGfx } from "@/game/draw";
import type { Scenario } from "@/game/types";
import { AuthScreen } from "./AuthScreen";
import { AvatarScreen } from "./AvatarScreen";
import { GameScreen } from "./GameScreen";
import { ArenaSelect, DifficultySelect, MainMenu, ModeSelect, Queue, RoomQueue, Scenarios } from "./MenuScreens";
import { ResultScreen } from "./ResultScreen";
import { SettingsScreen } from "./SettingsScreen";
import type { GameCfg } from "./types";
import { Background, Logo } from "./ui";

type Screen = "menu" | "mode" | "arena" | "difficulty" | "queue" | "room" | "scenarios" | "avatar" | "settings" | "game" | "result";

const BOT_NAMES = ["Пилюля", "Драже", "Капсула", "Таблетка", "Аспирин", "Витамин", "Леденец", "Бронебой", "Тихоня", "Задира"];

function Shell() {
  const { profile, ready, update } = useApp();
  const [screen, setScreen] = useState<Screen>("menu");
  const [cfg, setCfg] = useState<GameCfg | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [roomKind, setRoomKind] = useState<Scenario>("zombie");
  const graphics = profile?.settings.graphics ?? "standard";

  useEffect(() => {
    setGfx(graphics);
  }, [graphics]);

  if (!ready) {
    return (
      <Background>
        <Logo big />
        <p className="mt-4" style={{ color: "var(--muted)" }}>
          Загрузка...
        </p>
      </Background>
    );
  }
  if (!profile) return <AuthScreen />;

  const go = (s: string) => setScreen(s as Screen);

  const startBot = (difficulty: Difficulty) => {
    const mapId = MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)];
    setCfg({
      mode: "bot",
      difficulty,
      mapId,
      me: { id: "me", name: profile.username, avatar: profile.avatar },
      opp: { id: "bot", name: `Бот ${BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)]}`, avatar: randomAvatar() },
      host: true,
    });
    setScreen("game");
  };

  const startOnline = (m: MatchFound) => {
    setCfg({
      mode: "online",
      difficulty: "medium",
      mapId: MAP_IDS[hashString(m.matchId) % MAP_IDS.length],
      me: { id: "me", name: profile.username, avatar: profile.avatar },
      opp: { id: m.opp.id, name: m.opp.name, avatar: m.opp.avatar },
      host: m.host,
      link: m.link,
    });
    setScreen("game");
  };

  const startZombieSolo = () => {
    setCfg({
      mode: "bot",
      scenario: "zombie",
      difficulty: "medium",
      mapId: "subway",
      me: { id: "me", name: profile.username, avatar: profile.avatar },
      opp: { id: "none", name: "", avatar: profile.avatar },
      host: true,
    });
    setScreen("game");
  };

  const openRoom = (k: Scenario) => {
    setRoomKind(k);
    setScreen("room");
  };

  const startRoom = (k: Scenario, r: RoomJoined, sid: string) => {
    setCfg({
      mode: "online",
      scenario: k,
      difficulty: "medium",
      mapId: k === "zombie" ? "subway" : MAP_IDS[hashString(r.room) % MAP_IDS.length],
      me: { id: sid, name: profile.username, avatar: profile.avatar },
      opp: { id: "none", name: "", avatar: profile.avatar },
      host: false,
      link: r.link,
    });
    setScreen("game");
  };

  const onEnd = (r: MatchResult) => {
    update((p) =>
      r.scenario
        ? { ...p, coins: p.coins + r.coins.total }
        : {
            ...p,
            coins: p.coins + r.coins.total,
            wins: p.wins + (r.won && !r.quit ? 1 : 0),
            losses: p.losses + (!r.won || r.quit ? 1 : 0),
          },
    );
    setResult(r);
    setScreen("result");
  };

  switch (screen) {
    case "mode":
      return <ModeSelect go={go} />;
    case "arena":
      return <ArenaSelect go={go} />;
    case "difficulty":
      return <DifficultySelect go={go} start={startBot} />;
    case "queue":
      return <Queue go={go} onFound={startOnline} />;
    case "scenarios":
      return <Scenarios go={go} onSolo={startZombieSolo} onRoom={openRoom} />;
    case "room":
      return <RoomQueue kind={roomKind} go={go} onReady={startRoom} />;
    case "avatar":
      return <AvatarScreen go={go} />;
    case "settings":
      return <SettingsScreen go={go} />;
    case "game":
      return cfg ? <GameScreen cfg={cfg} blood={profile.settings.blood} graphics={graphics} onEnd={onEnd} /> : <MainMenu go={go} />;
    case "result":
      return result ? (
        <ResultScreen
          result={result}
          online={cfg?.mode === "online"}
          onMenu={() => setScreen("menu")}
          onAgain={() => {
            if (cfg?.scenario) {
              if (cfg.mode === "online") openRoom(cfg.scenario);
              else startZombieSolo();
            } else if (cfg?.mode === "online") setScreen("queue");
            else startBot(cfg?.difficulty ?? "medium");
          }}
        />
      ) : (
        <MainMenu go={go} />
      );
    default:
      return <MainMenu go={go} />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
