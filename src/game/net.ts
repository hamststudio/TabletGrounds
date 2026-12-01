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

/**
 * Протокол: ВСЕ сообщения идут одним broadcast-событием "msg".
 * Внутри payload лежит конверт { ev, data, from }:
 *   ev   - наше внутреннее имя события (s, ps, atk, hello, ...)
 *   data - полезная нагрузка
 *   from - id отправителя (для фильтрации чужих сообщений)
 * Так не нужен wildcard-подписчик ({ event: "*" }), а все события гарантированно
 * проходят через один и тот же binding.
 *
 * Префикс NS меняйте при несовместимых изменениях протокола: старые вкладки/кэш
 * окажутся в других каналах и не будут мешать новым клиентам.
 */
const NS = "tg2";
const MSG = "msg";

interface Envelope {
  ev: string;
  data: Record<string, unknown>;
  from: string;
}

function asEnvelope(msg: unknown): Envelope | null {
  const p = (msg as { payload?: unknown } | null)?.payload as Partial<Envelope> | undefined;
  if (!p || typeof p.ev !== "string" || typeof p.from !== "string") return null;
  return { ev: p.ev, data: (p.data && typeof p.data === "object" ? p.data : {}) as Record<string, unknown>, from: p.from };
}

/* ------------------------------------------------------------------ */
/* Жизненный цикл каналов                                               */
/* ------------------------------------------------------------------ */

/**
 * sb.channel(topic) в supabase-js возвращает УЖЕ существующий канал с тем же topic, а
 * removeChannel() асинхронный. Если создать канал с тем же именем сразу после удаления
 * (React StrictMode, повторный вход в поиск, следующая комната), мы получим «умирающий»
 * канал, а ch.on("presence") бросит "cannot add presence callbacks after subscribe()".
 * Поэтому: удаляем через leaveChannel и открываем через openChannel, который ждёт удаления.
 */
const leaving = new Map<string, Promise<unknown>>();

function leaveChannel(ch: RealtimeChannel): Promise<unknown> {
  const topic = ch.topic;
  const p: Promise<unknown> = getSupabase()
    .removeChannel(ch)
    .catch(() => "error")
    .then(() => {
      if (leaving.get(topic) === p) leaving.delete(topic);
    });
  leaving.set(topic, p);
  return p;
}

async function openChannel(
  topic: string,
  config: { presence?: { key: string } },
  isCancelled: () => boolean,
): Promise<RealtimeChannel | null> {
  const sb = getSupabase();
  const full = "realtime:" + topic;
  for (let i = 0; i < 4; i++) {
    const pending = leaving.get(full);
    if (pending) await pending;
    const stale = sb.getChannels().find((c) => c.topic === full);
    if (!stale) break;
    if (!leaving.has(full)) await leaveChannel(stale);
  }
  if (isCancelled()) return null;
  return sb.channel(topic, { config: { broadcast: { self: false, ack: false }, ...config } });
}

/* ------------------------------------------------------------------ */
/* MatchLink - то, что получает игра (engine.ts)                       */
/* ------------------------------------------------------------------ */

export class MatchLink implements NetLink {
  private handler: Handler | null = null;
  private buffer: [string, Record<string, unknown>][] = [];
  private lastRoster: Record<string, unknown> | null = null;
  private attached = false;
  private closed = false;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private ch: RealtimeChannel,
    private selfId: string,
  ) {}

  send(ev: string, data: unknown) {
    if (this.closed) return;
    const payload: Envelope = { ev, data: (data ?? {}) as Record<string, unknown>, from: this.selfId };
    try {
      void Promise.resolve(this.ch.send({ type: "broadcast", event: MSG, payload })).catch(() => undefined);
    } catch {
      /* канал мог закрыться - игнорируем */
    }
  }

  /** входящее сообщение от канала; пока игра не подключила handler - копим в буфере */
  push(ev: string, data: Record<string, unknown>) {
    if (this.closed) return;
    if (ev === "roster") this.lastRoster = data;
    if (this.handler) {
      this.handler(ev, data);
      return;
    }
    if (ev === "roster") this.buffer = this.buffer.filter(([e]) => e !== "roster");
    if (this.buffer.length < 300) this.buffer.push([ev, data]);
  }

  setHandler(h: Handler) {
    // повторное подключение (StrictMode монтирует эффект дважды) - отменяем отложенное закрытие
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
    const again = this.attached;
    this.attached = true;
    this.handler = h;
    const queued = this.buffer;
    this.buffer = [];
    for (const [e, d] of queued) h(e, d);
    // новый экземпляр игры должен сразу узнать состав комнаты
    if (again && this.lastRoster && !queued.some(([e]) => e === "roster")) h("roster", this.lastRoster);
  }

  /**
   * Закрытие откладывается на короткое время: так успевает уйти последнее сообщение
   * ("left"/"bye"), а повторный setHandler (StrictMode) может отменить закрытие.
   */
  close() {
    if (this.closed || this.closeTimer) return;
    this.closeTimer = setTimeout(() => {
      this.closeTimer = null;
      this.closed = true;
      this.handler = null;
      this.buffer = [];
      void leaveChannel(this.ch);
    }, 150);
  }
}

/* ------------------------------------------------------------------ */
/* Арена 1 на 1                                                         */
/* ------------------------------------------------------------------ */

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

const CONNECT_ERROR = "Не удалось подключиться к серверу. Проверьте интернет и настройки Realtime в Supabase (Allow public access).";

/**
 * Поиск соперника через Supabase Realtime (presence в общем лобби).
 * Два ожидающих игрока объединяются в пару и обмениваются "hello" в отдельном канале матча.
 * Возвращает функцию отмены ПОИСКА. Если матч уже найден, канал принадлежит игре
 * (MatchLink) и отмена поиска его не трогает - его закрывает link.close().
 */
export function findMatch(me: PeerInfo, h: FindHandlers): () => void {
  let cancelled = false; // поиск отменён (на уже найденный матч не влияет)
  let paired = false;
  let established = false;
  let lobby: RealtimeChannel | null = null;
  let matchCh: RealtimeChannel | null = null;
  let helloTimer: ReturnType<typeof setInterval> | null = null;
  let giveUp: ReturnType<typeof setTimeout> | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;

  const stopLobby = () => {
    if (lobby) {
      void leaveChannel(lobby);
      lobby = null;
    }
  };

  const dropAttempt = () => {
    if (helloTimer) clearInterval(helloTimer);
    if (giveUp) clearTimeout(giveUp);
    helloTimer = giveUp = null;
    if (matchCh) {
      void leaveChannel(matchCh);
      matchCh = null;
    }
  };

  const enterLobby = async () => {
    if (cancelled || established) return;
    paired = false;
    const ch = await openChannel(`${NS}-lobby`, { presence: { key: me.id } }, () => cancelled);
    if (!ch) return;
    lobby = ch;
    const ts = Date.now();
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
      void connect(partner.id);
    });
    ch.subscribe(async (status, err) => {
      if (status === "SUBSCRIBED") {
        await ch.track({ ts, name: me.name });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("[net] lobby:", status, err);
        if (!cancelled && !paired) h.onError(CONNECT_ERROR);
      }
    });
  };

  const connect = async (partnerId: string) => {
    stopLobby();
    const matchId = [me.id, partnerId].sort().join("_");
    const ch = await openChannel(`${NS}-m-${matchId}`, { presence: { key: me.id } }, () => cancelled);
    if (!ch) return;
    matchCh = ch;
    const link = new MatchLink(ch, me.id);
    const hello = (ack: boolean) => link.send("hello", { id: me.id, name: me.name, avatar: me.avatar, ack });

    ch.on("broadcast", { event: MSG }, (msg) => {
      const env = asEnvelope(msg);
      if (!env || env.from !== partnerId) return;
      if (env.ev === "hello") {
        const p = env.data as unknown as PeerInfo & { ack?: boolean };
        if (!established) {
          if (cancelled) return;
          established = true;
          if (helloTimer) clearInterval(helloTimer);
          if (giveUp) clearTimeout(giveUp);
          helloTimer = giveUp = null;
          matchCh = null; // канал теперь принадлежит игре
          // отвечаем ДО onFound, чтобы партнёр точно получил подтверждение
          if (!p.ack) hello(true);
          h.onFound({ matchId, opp: { id: partnerId, name: p.name, avatar: p.avatar }, host: me.id < partnerId, link });
        } else if (!p.ack) {
          hello(true); // партнёр не получил наш ответ и шлёт hello снова
        }
        return;
      }
      // сообщения игры; если игра ещё не подключилась, MatchLink накопит их в буфере
      link.push(env.ev, env.data);
    });
    ch.on("presence", { event: "leave" }, ({ key }: { key: string }) => {
      if (established && key === partnerId) link.push("left", {});
    });
    ch.subscribe(async (status, err) => {
      if (status === "SUBSCRIBED") {
        await ch.track({ at: Date.now() });
        if (established) return; // это повторный join после реконнекта
        hello(false);
        if (!helloTimer) helloTimer = setInterval(() => hello(false), 600);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("[net] match:", status, err);
      }
    });
    giveUp = setTimeout(() => {
      if (established || cancelled) return;
      dropAttempt();
      retry = setTimeout(() => void enterLobby(), 400 + Math.random() * 800);
    }, 9000);
  };

  void enterLobby();

  return () => {
    cancelled = true;
    if (retry) clearTimeout(retry);
    retry = null;
    stopLobby();
    if (!established) dropAttempt();
  };
}

/* ------------------------------------------------------------------ */
/* Комнаты сценариев (зомби / бомба)                                    */
/* ------------------------------------------------------------------ */

export interface RoomJoined {
  room: string;
  link: MatchLink;
}

export interface RoomHandlers {
  onReady: (r: RoomJoined) => void;
  onError: (msg: string) => void;
}

const MAX_ROOMS = 30;

/**
 * Вход в общую комнату сценария (зомби - до 4 игроков, бомба - до 8).
 * Все участники общаются в одном канале Supabase Realtime. Список игроков (roster)
 * приходит в игру событием "roster" при любом изменении присутствия.
 * Возвращает функцию отмены ВХОДА. После onReady канал принадлежит игре (MatchLink),
 * и отмена его не трогает - иначе игра перестала бы получать сообщения и roster.
 */
export function joinRoom(kind: "zombie" | "bomb", me: PeerInfo, h: RoomHandlers): () => void {
  const cap = kind === "bomb" ? 8 : 4;
  let idx = 1;
  let cancelled = false;
  let ready = false;
  let ch: RealtimeChannel | null = null; // канал, который мы ещё «держим» сами
  let retry: ReturnType<typeof setTimeout> | null = null;

  const attempt = async () => {
    if (cancelled) return;
    if (idx > MAX_ROOMS) {
      h.onError("Все комнаты заняты. Попробуйте позже.");
      return;
    }
    const room = `${NS}-room-${kind}-${idx}`;
    const c = await openChannel(room, { presence: { key: me.id } }, () => cancelled);
    if (!c) return;
    ch = c;
    const link = new MatchLink(c, me.id);
    const ts = Date.now();
    let decided = false;
    let rejected = false;

    c.on("broadcast", { event: MSG }, (msg) => {
      if (rejected || (cancelled && !decided)) return;
      const env = asEnvelope(msg);
      if (!env || env.from === me.id) return;
      link.push(env.ev, env.data);
    });
    c.on("presence", { event: "sync" }, () => {
      if (rejected || (cancelled && !decided)) return;
      const st = c.presenceState() as Record<string, { ts?: number; name?: string; avatar?: Avatar }[]>;
      const all = Object.entries(st)
        .map(([id, v]) => ({ id, ts: v[0]?.ts ?? 0, name: v[0]?.name ?? "Игрок", avatar: v[0]?.avatar }))
        .sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
      if (!decided) {
        const pos = all.findIndex((x) => x.id === me.id);
        if (pos < 0) return; // наше присутствие ещё не дошло
        decided = true;
        if (pos >= cap) {
          // комната заполнена - идём в следующую
          rejected = true;
          ch = null;
          void leaveChannel(c);
          idx++;
          retry = setTimeout(() => void attempt(), 150);
          return;
        }
        ready = true;
        ch = null; // канал теперь принадлежит игре
        h.onReady({ room, link });
      }
      // лишние (сверх лимита) в состав не попадают - они сами уйдут в другую комнату
      link.push("roster", { list: all.slice(0, cap) });
    });
    c.subscribe(async (status, err) => {
      if (status === "SUBSCRIBED") {
        await c.track({ ts, name: me.name, avatar: me.avatar });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("[net] room:", status, err);
        if (!cancelled && !decided) h.onError(CONNECT_ERROR);
      }
    });
  };
  void attempt();

  return () => {
    cancelled = true;
    if (retry) clearTimeout(retry);
    retry = null;
    if (!ready && ch) void leaveChannel(ch);
    ch = null;
  };
}
