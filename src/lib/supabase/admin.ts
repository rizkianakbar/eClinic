import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

/** Bypasses RLS: only for trusted server code, never client code. */
export function createAdminClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
