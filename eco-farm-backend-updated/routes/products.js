const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/productsController');

// Public
router.get('/', ctrl.listProducts);
router.get('/:id', ctrl.getProductWithEvents);
// Return a QR code data URL (PNG) for product
router.get('/:id/qr', ctrl.getProductQRCode);
// Lookup by qr value (public)
router.get('/lookup/qr', ctrl.lookupByQr);

// Protected (now route-level auth)
router.post('/', auth.requireAuth, ctrl.createProduct);
router.put('/:id', auth.requireAuth, ctrl.updateProduct);
router.patch('/:id/status', auth.requireAuth, ctrl.updateProductStatus);
router.delete('/:id', auth.requireAuth, ctrl.deleteProduct);

// chain-related endpoints may be public reads
router.get('/:id/chain', ctrl.getOnChainEvents);
router.get('/:id/tx', ctrl.getTransactionForProduct);
router.get('/:id/chain', ctrl.getOnChainEvents);
router.get('/:id/tx', ctrl.getTransactionForProduct);

module.exports = router;
