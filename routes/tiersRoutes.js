const express = require('express');
const router = express.Router();
const tiersController = require('../controllers/tiersController');


router.post('/',  tiersController.createTiers);

router.get('/',  tiersController.getAllTiers);
router.get('/:id',  tiersController.getTiersById);
router.put('/:id',  tiersController.updateTiers);
router.delete('/:id',  tiersController.deleteTiers);

module.exports = router;