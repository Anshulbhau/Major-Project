const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/eventsController');
const auth = require('../middleware/auth');

router.post('/', auth.requireAuth, ctrl.createEvent);
router.get('/product/:product_id', ctrl.getEventsForProduct);

module.exports = router;
