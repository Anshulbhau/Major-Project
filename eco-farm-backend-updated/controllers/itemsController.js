const supabase = require('../supabaseClient');

exports.listItems = async (req, res) => {
  try{
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
};

exports.createItem = async (req, res) => {
  try{
    const payload = req.body;
    payload.created_by = req.user.id;
    const { data, error } = await supabase
      .from('items')
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
};

exports.getItem = async (req, res) => {
  try{
    const id = req.params.id;
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({error: 'Not found'});
    res.json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
};

exports.updateItem = async (req, res) => {
  try{
    const id = req.params.id;
    const updates = req.body;
    const { data, error } = await supabase
      .from('items')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    res.json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
};

exports.deleteItem = async (req, res) => {
  try{
    const id = req.params.id;
    const { data, error } = await supabase
      .from('items')
      .delete()
      .eq('id', id);
    if (error) throw error;
    res.json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
};
