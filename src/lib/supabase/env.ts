export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
/** Publishable key (sb_publishable_…). Falls back to the legacy anon key name. */
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** False while .env.local still holds the placeholder values. */
export const isSupabaseConfigured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("your-project-ref") &&
  SUPABASE_PUBLISHABLE_KEY.length > 0 &&
  !SUPABASE_PUBLISHABLE_KEY.startsWith("your-");
