const supabase = require('../supabaseClient');

const { hasRole } = require('../lib/roles');

exports.listProducts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getProductWithEvents = async (req, res) => {
  try {
    const id = req.params.id;
    const [{ data: product, error: pErr }, { data: events, error: eErr }] = await Promise.all([
      supabase.from('products').select('*').eq('id', id).maybeSingle(),
      supabase.from('product_events').select('*').eq('product_id', id).order('timestamp', { ascending: true })
    ]);
    if (pErr) throw pErr;
    if (eErr) throw eErr;
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json({ product, events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getOnChainEvents = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { getProductEventsOnChain } = require('../blockchain/client');
    const events = await getProductEventsOnChain(id);
    res.json({ events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getTransactionForProduct = async (req, res) => {
  try {
    const id = req.params.id;
    const { data, error } = await supabase.from('products').select('tx_hash, contract_address').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Not found' });
    // If tx_hash exists and CHAIN_RPC configured, fetch receipt for extra details
    if (data.tx_hash && process.env.CHAIN_RPC) {
        const ethers = require('ethers');
        const provider = new ethers.providers.JsonRpcProvider(process.env.CHAIN_RPC);
      try {
        const tx = await provider.getTransaction(data.tx_hash);
        const receipt = await provider.getTransactionReceipt(data.tx_hash);
        return res.json({ data, chain: { tx, receipt } });
      } catch (chainErr) {
        console.warn('Failed to fetch tx details from chain', chainErr.message || chainErr);
      }
    }
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.lookupByQr = async (req, res) => {
  try {
    const qr = req.query.qr;
    if (!qr) return res.status(400).json({ error: 'qr query param required' });
    const { data, error } = await supabase.from('products').select('*').eq('qr_code', qr).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Not found' });
    // fetch events
    const { data: events } = await supabase.from('product_events').select('*').eq('product_id', data.id).order('timestamp', { ascending: true });
    res.json({ product: data, events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

const { registerProductOnChain } = require('../blockchain/client');
const QRCode = require('qrcode');

exports.createProduct = async (req, res) => {
  try {
    const userId = req.user.id;
    const ok = await hasRole(userId, 'farmer');
    if (!ok) return res.status(403).json({ error: 'Only farmers can create products' });
    const payload = req.body;
    payload.farmer_id = userId;

    // Generate a QR code value (frontend product route or product id); frontend displays QR from this value
    // prefer using a product-specific URL if FRONTEND_URL set
    const frontendBase = process.env.FRONTEND_URL || 'https://example.com';

    // Insert first, then generate QR based on assigned product id
    const { data, error } = await supabase
      .from('products')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    // Build a canonical QR value for this product (frontend route + id)
    const qrValue = `${frontendBase}/product/${data.id}`;

    // Update product with qr_code
    await supabase.from('products').update({ qr_code: qrValue }).eq('id', data.id);

    // Attempt to register product on-chain (if configured) and store tx hash
    try {
      const metadata = JSON.stringify({ name: data.name, farmer_id: data.farmer_id, price: data.price });
      const { getSignerAddress } = require('../blockchain/client');
      const signerAddress = (await getSignerAddress()) || null;
      const chainRes = await registerProductOnChain(Number(data.id), signerAddress, metadata);
      if (chainRes && chainRes.txHash) {
        await supabase.from('products').update({ tx_hash: chainRes.txHash, contract_address: process.env.CONTRACT_ADDRESS || null }).eq('id', data.id);
      }
    } catch (chainErr) {
      console.warn('Chain registration failed:', chainErr.message || chainErr);
      // we don't fail the request if chain call fails; product is still stored.
    }

    const { data: updated } = await supabase.from('products').select('*').eq('id', data.id).maybeSingle();
    res.status(201).json({ data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const updates = req.body;

    const { data: product, error: pErr } = await supabase.from('products').select('farmer_id').eq('id', id).maybeSingle();
    if (pErr) throw pErr;
    if (!product) return res.status(404).json({ error: 'Not found' });

    if (product.farmer_id !== userId) {
      const isDistributor = await hasRole(userId, 'distributor');
      const isRetailer = await hasRole(userId, 'retailer');
      if (!(isDistributor || isRetailer)) {
        return res.status(403).json({ error: 'Not allowed to update this product' });
      }
    }

    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.updateProductStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'status required' });

    const isDistributor = await hasRole(userId, 'distributor');
    const isRetailer = await hasRole(userId, 'retailer');
    if (!(isDistributor || isRetailer)) {
      return res.status(403).json({ error: 'Only distributor or retailer can update status' });
    }

    const { data, error } = await supabase
      .from('products')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ data });
    // Add a product event in product_events
    try {
      const ev = { product_id: id, actor_id: userId, event_type: 'status_updated', notes: `Status changed to ${status}`, price: null };
      const { data: eData } = await supabase.from('product_events').insert([ev]).select().single();
      // Try to add on-chain
      const { addProductEventOnChain } = require('../blockchain/client');
      const chainResp = await addProductEventOnChain(Number(id), 'status_updated', `Status changed to ${status}`, 0);
      if (chainResp && chainResp.txHash) {
        await supabase.from('product_events').update({ tx_hash: chainResp.txHash }).eq('id', eData.id);
      }
    } catch (eventErr) {
      console.warn('Failed to record status update event on chain:', eventErr.message || eventErr);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    const { data: product, error: pErr } = await supabase.from('products').select('farmer_id').eq('id', id).maybeSingle();
    if (pErr) throw pErr;
    if (!product) return res.status(404).json({ error: 'Not found' });

    if (product.farmer_id !== userId) {
      const isAdmin = await hasRole(userId, 'admin');
      if (!isAdmin) return res.status(403).json({ error: 'Only owner or admin can delete product' });
    }

    const { data, error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};

exports.getProductQRCode = async (req, res) => {
  try {
    const id = req.params.id;
    const { data, error } = await supabase.from('products').select('qr_code').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data || !data.qr_code) return res.status(404).json({ error: 'QR code not found' });
    const dataUrl = await QRCode.toDataURL(data.qr_code, { type: 'image/png', width: 384, errorCorrectionLevel: 'H' });
    res.json({ qr: data.qr_code, dataUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};
