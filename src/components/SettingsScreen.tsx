"use client";

import { useApp } from "@/lib/app";
import { ACCENT_COLORS, type Graphics } from "@/lib/items";
import { Background, BackButton, Title } from "./ui";

export function SettingsScreen({ go }: { go: (s: string) => void }) {
  const { profile, update } = useApp();
  if (!profile) return null;
  const blood = profile.settings.blood;
  const gfx = profile.settings.graphics;
  const levels: { id: Graphics; name: string; desc: string }[] = [
    { id: "low", name: "Низкая", desc: "Эффектов мало, оптимизировано очень много объектов. Подходит для слабых устройств, но выглядит плоховато." },
    { id: "standard", name: "Стандартная", desc: "Золотая середина! Непроработанные тени, эффектов достаточно!" },
    { id: "high", name: "Высокая", desc: "Новые детали повсюду, эффекты и точные тени! Персонажи умеют закрывать глаза, моргать. Красиво, но может лагать на слабом устройстве." },
  ];
  return (
    <Background>
      <div className="w-full max-w-md pop">
        <Title>Настройки</Title>
        <div className="panel space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-lg font-bold">Кровь</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                При ударе вылетают капли и остаются на стенах и полу до конца боя.
              </div>
            </div>
            <button
              role="switch"
              aria-checked={blood}
              aria-label="Кровь"
              onClick={() => update((p) => ({ ...p, settings: { ...p.settings, blood: !p.settings.blood } }))}
              className="relative shrink-0 rounded-full"
              style={{ width: 72, height: 38, background: blood ? "var(--accent)" : "#2b3250", border: "2px solid var(--line)", transition: "background .15s" }}
            >
              <span className="absolute top-1 rounded-full bg-white" style={{ width: 28, height: 28, left: blood ? 38 : 4, transition: "left .15s" }} />
            </button>
          </div>
          <div className="-mt-3 text-sm font-bold" style={{ color: blood ? "var(--accent)" : "var(--muted)" }}>
            {blood ? "Да" : "Нет"}
          </div>

          <div>
            <div className="mb-1 text-lg font-bold">Графика</div>
            <div className="mb-3 grid grid-cols-3 gap-2">
              {levels.map((l) => (
                <button
                  key={l.id}
                  className={`btn btn-small ${gfx === l.id ? "btn-primary" : ""}`}
                  onClick={() => update((p) => ({ ...p, settings: { ...p.settings, graphics: l.id } }))}
                >
                  {l.name}
                </button>
              ))}
            </div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {levels.find((l) => l.id === gfx)?.desc}
            </div>
          </div>

          <div>
            <div className="mb-1 text-lg font-bold">Тема</div>
            <div className="mb-3 text-xs" style={{ color: "var(--muted)" }}>
              Цвет акцента интерфейса.
            </div>
            <div className="flex flex-wrap gap-3">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  title={c.name}
                  aria-label={c.name}
                  className={`chip ${profile.settings.accent === c.id ? "chip-active" : ""}`}
                  style={{ width: 46, height: 46, background: c.id }}
                  onClick={() => update((p) => ({ ...p, settings: { ...p.settings, accent: c.id } }))}
                />
              ))}
            </div>
          </div>
        </div>
        <BackButton onClick={() => go("menu")} label="В меню" />
      </div>
    </Background>
  );
}
