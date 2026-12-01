import type { Difficulty } from "@/game/bot";
import type { PlayerInfo } from "@/game/engine";
import type { MapId } from "@/game/maps";
import type { MatchLink } from "@/game/net";
import type { Scenario } from "@/game/types";

export interface GameCfg {
  mode: "bot" | "online";
  difficulty: Difficulty;
  mapId: MapId;
  me: PlayerInfo;
  opp: PlayerInfo;
  host: boolean;
  link?: MatchLink;
  scenario?: Scenario;
}
