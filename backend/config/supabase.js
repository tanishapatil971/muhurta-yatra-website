const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'tour-photos';

function isSupabaseConfigured() {
  return Boolean(supabaseUrl && serviceRoleKey);
}

const supabaseAdmin = isSupabaseConfigured()
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

module.exports = {
  supabaseAdmin,
  isSupabaseConfigured,
  STORAGE_BUCKET,
};
