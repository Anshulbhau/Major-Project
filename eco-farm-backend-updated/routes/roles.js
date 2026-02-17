const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/rolesController');

router.get('/', ctrl.listMyRoles);
router.post('/', ctrl.addRole);
router.delete('/', ctrl.removeRole);

module.exports = router;
