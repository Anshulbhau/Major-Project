const { createClient } = require('@supabase/supabase-js');
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.warn('Supabase URL or Service Role Key not set in .env');
}
const supabase = createClient(url, key, {
  auth: { persistSession: false }
});
module.exports = supabase;
