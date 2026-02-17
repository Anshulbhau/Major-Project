const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/chainController');

router.get('/events', ctrl.recentEvents);

module.exports = router;
