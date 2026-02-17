const supabase = require('../supabaseClient');

async function hasRole(userId, role) {
  const { data, error } = await supabase.rpc('has_role', { _user_id: userId, _role: role });
  if (error) throw error;
  if (typeof data === 'boolean') return data;
  if (Array.isArray(data) && data.length) {
    return data[0] === true || data[0] === 't';
  }
  return !!data;
}

module.exports = { hasRole };
