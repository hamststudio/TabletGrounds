"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/lib/app";
import { CATALOG, CATEGORY_NAMES, PILL_COLORS, isOwned, itemKey, type Avatar, type Category } from "@/lib/items";
import { Background, BackButton, CoinIcon } from "./ui";
import { PillPreview } from "./PillPreview";

type Tab = "color" | Category;

export function AvatarScreen({ go }: { go: (s: string) => void }) {
  const { profile, update } = useApp();
  const [draft, setDraft] = useState<Avatar>(() => ({ ...(profile as NonNullable<typeof profile>).avatar }));
  const [tab, setTab] = useState<Tab>("color");
  const [msg, setMsg] = useState<string | null>(null);

  const unowned = useMemo(() => {
    if (!profile) return [];
    const list: { cat: Category; id: string; name: string; price: number }[] = [];
    (["face", "clothes", "accessory"] as Category[]).forEach((cat) => {
      const id = draft[cat === "face" ? "face" : cat === "clothes" ? "clothes" : "accessory"];
      if (!isOwned(profile, cat, id)) {
        const it = CATALOG[cat].find((i) => i.id === id);
        if (it) list.push({ cat, id, name: it.name, price: it.price });
      }
    });
    return list;
  }, [draft, profile]);

  if (!profile) return null;
  const cost = unowned.reduce((s, i) => s + i.price, 0);
  const canAfford = profile.coins >= cost;
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile.avatar);

  const apply = () => {
    if (!canAfford) return;
    update((p) => ({
      ...p,
      coins: p.coins - cost,
      owned: [...p.owned, ...unowned.map((u) => itemKey(u.cat, u.id))],
      avatar: { ...draft },
    }));
    setMsg(cost > 0 ? "Покупка совершена, образ сохранён" : "Образ сохранён");
    setTimeout(() => setMsg(null), 2200);
  };

  const tabs: { id: Tab; name: string }[] = [{ id: "color", name: "Цвет" }, { id: "face", name: CATEGORY_NAMES.face }, { id: "clothes", name: CATEGORY_NAMES.clothes }, { id: "accessory", name: CATEGORY_NAMES.accessory }];

  const setField = (cat: Category, id: string) => setDraft((d) => ({ ...d, [cat]: id }));

  return (
    <Background>
      <div className="w-full max-w-4xl pop">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-3xl font-black">Аватар и магазин</h2>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2 font-bold" style={{ background: "var(--panel)", border: "2px solid var(--line)" }}>
            <CoinIcon /> {profile.coins}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-[260px_1fr]">
          <div className="panel flex flex-col items-center">
            <div className="rounded-2xl" style={{ background: "radial-gradient(circle at 50% 30%, #2a3156, #12162a)" }}>
              <PillPreview avatar={draft} width={220} height={260} scale={2} />
            </div>
            <div className="mt-3 text-lg font-black">{profile.username}</div>
            {unowned.length > 0 && (
              <div className="mt-2 w-full text-sm" style={{ color: "var(--muted)" }}>
                {unowned.map((u) => (
                  <div key={u.cat + u.id} className="flex justify-between">
                    <span>{u.name}</span>
                    <span>
                      {u.price} <CoinIcon size={14} />
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button className="btn btn-primary mt-3" disabled={!dirty || !canAfford} onClick={apply}>
              {cost > 0 ? `Купить и надеть (${cost})` : "Сохранить"}
            </button>
            {!canAfford && <div className="mt-2 text-xs" style={{ color: "#ff8a8a" }}>Не хватает монет</div>}
            {dirty && (
              <button className="btn btn-small mt-2" onClick={() => setDraft({ ...profile.avatar })}>
                Сбросить
              </button>
            )}
            {msg && <div className="mt-2 text-sm accent-text">{msg}</div>}
          </div>

          <div className="panel">
            <div className="mb-4 flex flex-wrap gap-2">
              {tabs.map((t) => (
                <button key={t.id} className={`btn btn-small !w-auto ${tab === t.id ? "btn-primary" : ""}`} onClick={() => setTab(t.id)}>
                  {t.name}
                </button>
              ))}
            </div>

            {tab === "color" ? (
              <div className="space-y-5">
                {(["color1", "color2"] as const).map((k, i) => (
                  <div key={k}>
                    <div className="mb-2 text-sm font-bold" style={{ color: "var(--muted)" }}>
                      {i === 0 ? "Верхняя половина таблетки" : "Нижняя половина таблетки"}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PILL_COLORS.map((c) => (
                        <button
                          key={c}
                          aria-label={c}
                          className={`chip ${draft[k] === c ? "chip-active" : ""}`}
                          style={{ width: 44, height: 44, background: c }}
                          onClick={() => setDraft((d) => ({ ...d, [k]: c }))}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {CATALOG[tab].map((it) => {
                  const owned = isOwned(profile, tab, it.id);
                  const active = draft[tab] === it.id;
                  const av = { ...draft, [tab]: it.id } as Avatar;
                  return (
                    <button key={it.id} className={`chip flex flex-col items-center p-2 ${active ? "chip-active" : ""}`} onClick={() => setField(tab, it.id)}>
                      <PillPreview avatar={av} width={84} height={104} scale={0.95} animate={false} />
                      <div className="mt-1 text-sm font-bold">{it.name}</div>
                      <div className="text-xs" style={{ color: owned ? "#7ddc5a" : "var(--muted)" }}>
                        {owned ? (active && profile.avatar[tab] === it.id ? "Надето" : "Есть") : (
                          <>
                            {it.price} <CoinIcon size={12} />
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="mx-auto max-w-xs">
          <BackButton onClick={() => go("menu")} label="В меню" />
        </div>
      </div>
    </Background>
  );
}
