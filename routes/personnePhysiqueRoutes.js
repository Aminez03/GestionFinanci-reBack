const express = require('express');
const router = express.Router();
const controller = require('../controllers/personnePhysiqueController');

// CRUD
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', controller.findById);
router.put('/:id', controller.update);
router.delete('/:id', controller.delete);

// Extra
router.get('/cin/:cin', controller.findByCin);
router.get('/cin-exists/:cin', controller.cinExists);
router.post('/search', controller.search);

module.exports = router;
