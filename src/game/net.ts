import type { RealtimeChannel } from "@supabase/supabase-js";
import type { Avatar } from "@/lib/items";
import { getSupabase } from "@/lib/supabase";
import type { NetLink } from "./engine";

export interface PeerInfo {
  id: string;
  name: string;
  avatar: Avatar;
}

type Handler = (ev: string, data: Record<string, unknown>) => void;

export class MatchLink implements NetLink {
  private handler: Handler | null = null;
  private buffer: [string, Record<string, unknown>][] = [];
  constructor(private ch: RealtimeChannel) {}

  send(ev: string, data: unknown) {
    void this.ch.send({ type: "broadcast", event: ev, payload: data });
  }

  push(ev: string, data: Record<string, unknown>) {
    if (this.handler) this.handler(ev, data);
    else if (this.buffer.length < 200) this.buffer.push([ev, data]);
  }

  setHandler(h: Handler) {
    this.handler = h;
    for (const [e, d] of this.buffer) h(e, d);
    this.buffer = [];
  }

  close() {
    this.handler = null;
    void getSupabase().removeChannel(this.ch);
  }
}

export interface MatchFound {
  matchId: string;
  opp: PeerInfo;
  host: boolean;
  link: MatchLink;
}

export interface FindHandlers {
  onFound: (m: MatchFound) => void;
  onError: (msg: string) => void;
}

/**
 * Поиск соперника через Supabase Realtime (presence в общем лобби).
 * Два ожидающих игрока объединяются в пару и обмениваются "hello" в отдельном канале матча.
 * Возвращает функцию отмены поиска.
 */
export function findMatch(me: PeerInfo, h: FindHandlers): () => void {
  const sb = getSupabase();
  let cancelled = false;
  let paired = false;
  let lobby: RealtimeChannel | null = null;
  let matchCh: RealtimeChannel | null = null;
  let helloTimer: ReturnType<typeof setInterval> | null = null;
  let giveUp: ReturnType<typeof setTimeout> | null = null;

  const stopLobby = () => {
    if (lobby) {
      void sb.removeChannel(lobby);
      lobby = null;
    }
  };

  const cleanupMatchAttempt = () => {
    if (helloTimer) clearInterval(helloTimer);
    if (giveUp) clearTimeout(giveUp);
    helloTimer = giveUp = null;
    if (matchCh) {
      void sb.removeChannel(matchCh);
      matchCh = null;
    }
  };

  const enterLobby = () => {
    if (cancelled) return;
    paired = false;
    const ch = sb.channel("tg-lobby", { config: { presence: { key: me.id } } });
    lobby = ch;
    ch.on("presence", { event: "sync" }, () => {
      if (paired || cancelled) return;
      const st = ch.presenceState() as Record<string, { ts?: number }[]>;
      const list = Object.entries(st)
        .map(([k, v]) => ({ id: k, ts: v[0]?.ts ?? 0 }))
        .sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
      const idx = list.findIndex((x) => x.id === me.id);
      if (idx < 0) return;
      const partner = idx % 2 === 0 ? list[idx + 1] : list[idx - 1];
      if (!partner) return;
      paired = true;
      connect(partner.id);
    });
    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await ch.track({ ts: Date.now(), name: me.name });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        if (!cancelled && !paired) h.onError("Не удалось подключиться. Проверьте интернет и попробуйте снова.");
      }
    });
  };

  const connect = (partnerId: string) => {
    stopLobby();
    const matchId = [me.id, partnerId].sort().join("_");
    const ch = sb.channel("tg-m-" + matchId, { config: { broadcast: { self: false }, presence: { key: me.id } } });
    matchCh = ch;
    let established = false;
    const link = new MatchLink(ch);
    const hello = () => void ch.send({ type: "broadcast", event: "hello", payload: { id: me.id, name: me.name, avatar: me.avatar } });

    ch.on("broadcast", { event: "*" }, (msg: { event: string; payload: Record<string, unknown> }) => {
      if (cancelled) return;
      if (msg.event === "hello") {
        const p = msg.payload as unknown as PeerInfo;
        if (established || p.id !== partnerId) return;
        established = true;
        hello();
        if (helloTimer) clearInterval(helloTimer);
        if (giveUp) clearTimeout(giveUp);
        helloTimer = giveUp = null;
        matchCh = null; // канал теперь принадлежит игре
        h.onFound({ matchId, opp: p, host: me.id < partnerId, link });
        return;
      }
      link.push(msg.event, msg.payload || {});
    });
    ch.on("presence", { event: "leave" }, ({ key }: { key: string }) => {
      if (established && key === partnerId) link.push("left", {});
    });
    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await ch.track({ at: Date.now() });
        hello();
        helloTimer = setInterval(hello, 600);
      }
    });
    giveUp = setTimeout(() => {
      if (established || cancelled) return;
      cleanupMatchAttempt();
      setTimeout(enterLobby, 400 + Math.random() * 800);
    }, 9000);
  };

  enterLobby();

  return () => {
    cancelled = true;
    stopLobby();
    cleanupMatchAttempt();
  };
}

export interface RoomJoined {
  room: string;
  link: MatchLink;
}

export interface RoomHandlers {
  onReady: (r: RoomJoined) => void;
  onError: (msg: string) => void;
}

/**
 * Вход в общую комнату сценария (зомби - до 4 игроков, бомба - до 8).
 * Все участники общаются в одном канале Supabase Realtime. Список игроков (roster)
 * приходит в игру событием "roster" при любом изменении присутствия.
 */
export function joinRoom(kind: "zombie" | "bomb", me: PeerInfo, h: RoomHandlers): () => void {
  const sb = getSupabase();
  const cap = kind === "bomb" ? 8 : 4;
  let idx = 1;
  let cancelled = false;
  let ch: RealtimeChannel | null = null;

  const attempt = () => {
    if (cancelled) return;
    const room = `tg-room-${kind}-${idx}`;
    const c = sb.channel(room, { config: { broadcast: { self: false }, presence: { key: me.id } } });
    ch = c;
    const link = new MatchLink(c);
    let decided = false;
    c.on("broadcast", { event: "*" }, (msg: { event: string; payload: Record<string, unknown> }) => {
      if (cancelled) return;
      link.push(msg.event, msg.payload || {});
    });
    c.on("presence", { event: "sync" }, () => {
      if (cancelled) return;
      const st = c.presenceState() as Record<string, { ts?: number; name?: string; avatar?: Avatar }[]>;
      const list = Object.entries(st)
        .map(([id, v]) => ({ id, ts: v[0]?.ts ?? 0, name: v[0]?.name ?? "Игрок", avatar: v[0]?.avatar }))
        .sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
      if (!decided) {
        const pos = list.findIndex((x) => x.id === me.id);
        if (pos < 0) return;
        decided = true;
        if (pos >= cap) {
          // комната заполнена - идём в следующую
          void sb.removeChannel(c);
          ch = null;
          idx++;
          setTimeout(attempt, 150);
          return;
        }
        ch = null; // канал теперь принадлежит игре
        h.onReady({ room, link });
      }
      link.push("roster", { list });
    });
    c.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await c.track({ ts: Date.now(), name: me.name, avatar: me.avatar });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        if (!cancelled && !decided) h.onError("Не удалось подключиться. Проверьте интернет и попробуйте снова.");
      }
    });
  };
  attempt();

  return () => {
    cancelled = true;
    if (ch) void sb.removeChannel(ch);
    ch = null;
  };
}
