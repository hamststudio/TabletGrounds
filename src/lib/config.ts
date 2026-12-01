/**
 * Настройки Supabase.
 *
 * URL проекта и anon (publishable) ключ — публичные значения, их безопасно
 * хранить во фронтенде (доступ к данным защищён RLS-политиками, см. supabase/schema.sql).
 *
 * Способы задать значения:
 *  1) GitHub Pages через Actions: добавьте секреты VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY
 *     (Settings → Secrets and variables → Actions) — workflow подставит их при сборке.
 *  2) Локально: создайте файл .env с теми же переменными.
 *  3) Или просто впишите значения ниже.
 */
const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

export const SUPABASE_URL: string = env.VITE_SUPABASE_URL || "https://YOUR-PROJECT-REF.supabase.co";
export const SUPABASE_ANON_KEY: string = env.VITE_SUPABASE_ANON_KEY || "YOUR-SUPABASE-ANON-KEY";

/** Служебный домен для внутренних адресов аккаунтов (почта игрокам не нужна). Зарезервированный .invalid — письма туда не уходят. */
export const AUTH_DOMAIN: string = env.VITE_AUTH_DOMAIN || "tabletgrounds.invalid";
