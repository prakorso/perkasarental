import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const backendConfigured = Boolean(url && key);
/** Hanya dibuat jika env tersedia; tanpa env, admin berjalan sebagai demo data contoh. */
export const supabase = backendConfigured ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
