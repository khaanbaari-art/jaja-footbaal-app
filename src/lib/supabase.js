import { createClient } from "@supabase/supabase-js";

// This is a public publishable key. Database access is protected by RLS.
const supabaseUrl = "https://mlmsljvzjgyphsbafill.supabase.co";
const supabasePublishableKey = "sb_publishable_FYF0Xe-JuhyrkJp4SdE_KQ_ir9dGWsJ";

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
