"use client";

import { useState } from "react";
import { useApp } from "@/lib/app";
import { Background, Logo } from "./ui";

export function AuthScreen() {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    let res: string | null;
    if (mode === "up") res = await signUp(username, password);
    else res = await signIn(username, password);
    setBusy(false);
    if (res) setErr(res);
  };

  return (
    <Background>
      <div className="w-full max-w-md pop">
        <div className="mb-6">
          <Logo big />
          <p className="mt-2 text-center" style={{ color: "var(--muted)" }}>
            Онлайн симулятор битв таблеток
          </p>
        </div>
        <form className="panel" onSubmit={submit}>
          <div className="mb-5 grid grid-cols-2 gap-2">
            <button type="button" className={`btn btn-small ${mode === "in" ? "btn-primary" : ""}`} onClick={() => setMode("in")}>
              Вход
            </button>
            <button type="button" className={`btn btn-small ${mode === "up" ? "btn-primary" : ""}`} onClick={() => setMode("up")}>
              Регистрация
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm" style={{ color: "var(--muted)" }}>
                Ник
              </label>
              <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={16} autoComplete="username" required />
            </div>
            <div>
              <label className="mb-1 block text-sm" style={{ color: "var(--muted)" }}>
                Пароль
              </label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "up" ? "new-password" : "current-password"} required minLength={6} />
            </div>
          </div>

          {err && (
            <div className="mt-4 rounded-xl border-2 px-3 py-2 text-sm" style={{ borderColor: "#ff4d4d", background: "rgba(255,77,77,.12)" }}>
              {err}
            </div>
          )}

          <button className="btn btn-primary mt-5" disabled={busy}>
            {busy ? "Подождите..." : mode === "in" ? "Войти" : "Создать аккаунт"}
          </button>

        </form>
      </div>
    </Background>
  );
}
