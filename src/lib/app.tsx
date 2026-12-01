"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultProfile, GRAPHICS_LEVELS, sanitizeAvatar, type Graphics, type Profile } from "./items";
import { AUTH_DOMAIN } from "./config";
import { getSupabase } from "./supabase";

interface AppCtx {
  profile: Profile | null;
  ready: boolean;
  userId: string;
  signIn: (username: string, password: string) => Promise<string | null>;
  signUp: (username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  update: (fn: (p: Profile) => Profile) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AppProvider missing");
  return c;
}

const LS_ACCENT = "tg_accent";

/** Быстрый детерминированный 128-битный хеш (cyrb128) — нужен только для получения внутреннего адреса аккаунта из ника. */
function hash128(str: string): string {
  let h1 = 1779033703,
    h2 = 3144134277,
    h3 = 1013904242,
    h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [h1 ^ h2 ^ h3 ^ h4, h2 ^ h1, h3 ^ h1, h4 ^ h1].map((n) => (n >>> 0).toString(16).padStart(8, "0")).join("");
}

/** Аккаунт идентифицируется только ником: внутренний адрес строится из него автоматически. */
function accountKey(username: string): string {
  const norm = username.trim().normalize("NFC").toLowerCase();
  return `u${hash128(norm)}@${AUTH_DOMAIN}`;
}

function authError(msg: string, signup: boolean): string {
  const m = msg.toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("user_already_exists")) return "Такой ник уже занят";
  if (m.includes("invalid login credentials")) return "Неверный ник или пароль";
  if (m.includes("password") && m.includes("least")) return "Пароль должен быть не короче 6 символов";
  if (m.includes("rate limit") || m.includes("too many")) return "Слишком много попыток. Подождите немного и повторите";
  if (m.includes("fetch") || m.includes("network")) return "Нет соединения. Проверьте интернет и попробуйте снова";
  return signup ? "Не удалось создать аккаунт. Попробуйте ещё раз" : "Не удалось войти. Попробуйте ещё раз";
}

function normalizeProfile(raw: Partial<Profile> | null | undefined, username: string): Profile {
  const d = defaultProfile(username);
  const r = raw || {};
  return {
    username: r.username || username,
    coins: typeof r.coins === "number" ? r.coins : d.coins,
    avatar: sanitizeAvatar(r.avatar),
    owned: Array.isArray(r.owned) ? r.owned : [],
    settings: {
      blood: !!r.settings?.blood,
      accent: r.settings?.accent || d.settings.accent,
      graphics: GRAPHICS_LEVELS.includes(r.settings?.graphics as Graphics) ? (r.settings?.graphics as Graphics) : d.settings.graphics,
    },
    wins: r.wins || 0,
    losses: r.losses || 0,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef("");

  // акцент
  useEffect(() => {
    const a = profile?.settings.accent;
    if (a) {
      document.documentElement.style.setProperty("--accent", a);
      try {
        localStorage.setItem(LS_ACCENT, a);
      } catch {
        /* ignore */
      }
    }
  }, [profile?.settings.accent]);

  useEffect(() => {
    try {
      const a = localStorage.getItem(LS_ACCENT);
      if (a) document.documentElement.style.setProperty("--accent", a);
    } catch {
      /* ignore */
    }
  }, []);

  const loadRemote = useCallback(async (uid: string, fallbackName: string) => {
    const sb = getSupabase();
    userRef.current = uid;
    setUserId(uid);
    const { data, error } = await sb.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      setProfile(
        normalizeProfile(
          {
            username: data.username,
            coins: data.coins,
            avatar: data.avatar,
            owned: data.owned,
            settings: data.settings,
            wins: data.wins,
            losses: data.losses,
          },
          fallbackName,
        ),
      );
    } else {
      const p = defaultProfile(fallbackName);
      setProfile(p);
      await sb.from("profiles").upsert({ id: uid, username: p.username, coins: p.coins, avatar: p.avatar, owned: p.owned, settings: p.settings, wins: 0, losses: 0 });
    }
  }, []);

  // восстановление сессии
  useEffect(() => {
    let unsub: (() => void) | null = null;
    let alive = true;
    (async () => {
      const sb = getSupabase();
      try {
        const { data } = await sb.auth.getSession();
        const u = data.session?.user;
        if (u && alive) await loadRemote(u.id, (u.user_metadata?.username as string) || "Игрок");
      } catch {
        /* нет соединения — покажем экран входа */
      }
      const sub = sb.auth.onAuthStateChange((ev) => {
        if (ev === "SIGNED_OUT") {
          setProfile(null);
          setUserId("");
        }
      });
      unsub = () => sub.data.subscription.unsubscribe();
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
      unsub?.();
    };
  }, [loadRemote]);

  const persist = useCallback((p: Profile) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      if (!userRef.current) return;
      try {
        await getSupabase().from("profiles").upsert({
          id: userRef.current,
          username: p.username,
          coins: p.coins,
          avatar: p.avatar,
          owned: p.owned,
          settings: p.settings,
          wins: p.wins,
          losses: p.losses,
          updated_at: new Date().toISOString(),
        });
      } catch {
        /* повторим при следующем изменении */
      }
    }, 500);
  }, []);

  const update = useCallback(
    (fn: (p: Profile) => Profile) => {
      setProfile((prev) => {
        if (!prev) return prev;
        const next = fn(prev);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const signUp = useCallback(
    async (username: string, password: string) => {
      username = username.trim();
      if (username.length < 2 || username.length > 16) return "Ник должен быть от 2 до 16 символов";
      if (password.length < 6) return "Пароль должен быть не короче 6 символов";
      const sb = getSupabase();
      try {
        const email = accountKey(username);
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
        if (error) return authError(error.message, true);
        let user = data.user;
        if (!data.session) {
          // если проект требует подтверждения, пробуем сразу войти
          const r = await sb.auth.signInWithPassword({ email, password });
          if (r.error || !r.data.user) return "Не удалось создать аккаунт. Попробуйте ещё раз";
          user = r.data.user;
        }
        if (!user) return "Не удалось создать аккаунт. Попробуйте ещё раз";
        await loadRemote(user.id, username);
        return null;
      } catch (e) {
        return authError(String((e as Error)?.message || e), true);
      }
    },
    [loadRemote],
  );

  const signIn = useCallback(
    async (username: string, password: string) => {
      username = username.trim();
      if (!username) return "Введите ник";
      const sb = getSupabase();
      try {
        const { data, error } = await sb.auth.signInWithPassword({ email: accountKey(username), password });
        if (error) return authError(error.message, false);
        const u = data.user;
        await loadRemote(u.id, (u.user_metadata?.username as string) || username);
        return null;
      } catch (e) {
        return authError(String((e as Error)?.message || e), false);
      }
    },
    [loadRemote],
  );

  const signOut = useCallback(async () => {
    try {
      await getSupabase().auth.signOut();
    } catch {
      /* ignore */
    }
    userRef.current = "";
    setUserId("");
    setProfile(null);
  }, []);

  const value = useMemo<AppCtx>(
    () => ({ profile, ready, userId, signIn, signUp, signOut, update }),
    [profile, ready, userId, signIn, signUp, signOut, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
