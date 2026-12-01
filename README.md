# TabletGrounds — битвы таблеток

Браузерная игра: аккаунты, профиль, онлайн-арена и сценарии работают на Supabase. Сборка — один статический `index.html`, готовый к размещению на GitHub Pages.

## 1. Настройка Supabase

1. Создайте проект на https://supabase.com.
2. **SQL Editor** → выполните содержимое `supabase/schema.sql` (таблица профилей + защита RLS).
3. **Authentication → Sign In / Providers → Email**: оставьте Email включённым и **выключите «Confirm email»**.
   Регистрация в игре идёт только по нику и паролю — почта не нужна (внутренний адрес создаётся автоматически).
4. **Project Settings → API**: скопируйте `Project URL` и `anon / publishable key`.
5. Realtime (онлайн-бои) работает на публичных каналах — в **Realtime → Settings** должна быть включена опция *Allow public access*.

## 2. Деплой на GitHub Pages

1. Загрузите проект в репозиторий GitHub (ветка `main`).
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_SUPABASE_URL` — Project URL
   - `VITE_SUPABASE_ANON_KEY` — anon key
4. Сделайте push — workflow `.github/workflows/deploy.yml` соберёт и опубликует сайт.

Либо впишите URL и ключ прямо в `src/lib/config.ts` (anon-ключ публичный).

## Локальная разработка

```bash
cp .env.example .env   # впишите значения
npm install
npm run dev
npm run build
```
