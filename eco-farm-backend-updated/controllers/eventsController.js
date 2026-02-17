const supabase = require('../supabaseClient');
const { addProductEventOnChain } = require('../blockchain/client');

const { hasRole } = require('../lib/roles');

exports.createEvent = async (req, res) => {
  try {
    const actor_id = req.user.id;
    const ev = req.body;

    if (!ev.actor_id) ev.actor_id = actor_id;
    if (ev.actor_id !== actor_id) return res.status(403).json({ error: 'actor_id must be your id' });

    // Only participants can create events (farmer/distributor/retailer)
    const actorRoles = ['farmer', 'distributor', 'retailer'];
    let actorAuthorized = false;
    for (const r of actorRoles) {
      if (await hasRole(actor_id, r)) {
        actorAuthorized = true;
        break;
      }
    }
    if (!actorAuthorized) return res.status(403).json({ error: 'Actor not authorized to create events' });

    if (ev.previous_event_id) {
      const { data: prev, error: prevErr } = await supabase
        .from('product_events')
        .select('id')
        .eq('id', ev.previous_event_id)
        .maybeSingle();
      if (prevErr) throw prevErr;
      if (!prev) return res.status(400).json({ error: 'previous_event_id not found' });
    }

    const { data, error } = await supabase
      .from('product_events')
      .insert([ev])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ data });

    // Try to add the event on-chain (if configured)
    try {
      const chainRes = await addProductEventOnChain(data.product_id, data.event_type, data.notes || '', data.price || 0);
      if (chainRes && chainRes.txHash) {
        // store chain tx on event as well
        await supabase.from('product_events').update({ tx_hash: chainRes.txHash }).eq('id', data.id);
      }
    } catch (chainErr) {
      console.warn('Chain event failed:', chainErr.message || chainErr);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getEventsForProduct = async (req, res) => {
  try {
    const product_id = req.params.product_id;
    const { data, error } = await supabase
      .from('product_events')
      .select('*')
      .eq('product_id', product_id)
      .order('timestamp', { ascending: true });
    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};
