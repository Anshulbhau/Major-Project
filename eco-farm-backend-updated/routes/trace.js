const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');

// Trace events: each event links to item_id and describes stage (harvest, pack, ship, store)
router.post('/event', async (req, res) => {
  try{
    const ev = req.body;
    ev.recorded_by = req.user.id;
    const { data, error } = await supabase
      .from('trace_events')
      .insert([ev])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
});

router.get('/events/:item_id', async (req, res) => {
  try{
    const item_id = req.params.item_id;
    const { data, error } = await supabase
      .from('trace_events')
      .select('*')
      .eq('item_id', item_id)
      .order('created_at', {ascending: true});
    if (error) throw error;
    res.json({data});
  }catch(err){
    console.error(err);
    res.status(500).json({error: err.message || err});
  }
});

module.exports = router;
