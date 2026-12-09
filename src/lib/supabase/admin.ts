import { createClient } from "@supabase/supabase-js";

/**
 * Server-only admin client. NEVER import this file in client components.
 * Only instantiated when SUPABASE_SERVICE_ROLE_KEY is explicitly configured.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes("your-project-id")) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
