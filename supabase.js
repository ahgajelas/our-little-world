import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const SUPABASE_URL = "https://ftszmqxgifnjvdzlyecl.supabase.co";
const SUPABASE_KEY = "sb_publishable_coVN3pEori7xMtvxEMFeew_JdHMzyPe";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);