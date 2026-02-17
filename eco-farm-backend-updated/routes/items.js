const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/itemsController');

// CRUD for items (produce)
router.get('/', ctrl.listItems);
router.post('/', ctrl.createItem);
router.get('/:id', ctrl.getItem);
router.put('/:id', ctrl.updateItem);
router.delete('/:id', ctrl.deleteItem);

module.exports = router;
