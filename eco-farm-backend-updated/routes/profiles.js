const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/profilesController');

router.get('/me', ctrl.getMyProfile);
router.put('/me', ctrl.updateMyProfile);
router.get('/me/eth', ctrl.getMyEthAddress);
router.post('/me/eth', ctrl.setMyEthAddress);
router.get('/public/:user_id', ctrl.getPublicProfile);

module.exports = router;
