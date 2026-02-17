const supabase = require('../supabaseClient');

exports.getMyProfile = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user_id)
      .maybeSingle();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const user_id = req.user.id;
    const updates = req.body;

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', user_id)
      .select()
      .single();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

// public minimal profile from your public_profiles view
exports.getPublicProfile = async (req, res) => {
  try {
    const user_id = req.params.user_id;
    const { data, error } = await supabase
      .from('public_profiles')
      .select('*')
      .eq('user_id', user_id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getMyEthAddress = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { data, error } = await supabase.from('profiles').select('eth_address').eq('user_id', user_id).maybeSingle();
    if (error) throw error;
    res.json({ eth_address: data ? data.eth_address : null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.setMyEthAddress = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { eth_address } = req.body;
    if (!eth_address) return res.status(400).json({ error: 'eth_address is required' });
    const { data, error } = await supabase.from('profiles').update({ eth_address, eth_address_lower: eth_address.toLowerCase() }).eq('user_id', user_id).select().single();
    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};
