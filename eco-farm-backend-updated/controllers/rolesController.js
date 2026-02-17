const supabase = require('../supabaseClient');

exports.listMyRoles = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user_id);

    if (error) throw error;
    res.json({ roles: data.map(r => r.role) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.addRole = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { role } = req.body;
    if (!role) return res.status(400).json({ error: 'role required' });

    const payload = { user_id, role };
    const { data, error } = await supabase
      .from('user_roles')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.removeRole = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { role } = req.body;
    if (!role) return res.status(400).json({ error: 'role required' });

    const { data, error } = await supabase
      .from('user_roles')
      .delete()
      .match({ user_id, role });

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};
