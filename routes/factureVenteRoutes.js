const express = require('express');
const router = express.Router();
const factureVenteController = require('../controllers/factureVenteController');
// const authMiddleware = require('../middleware/authMiddleware');

// router.use(authMiddleware);

router.post('/', factureVenteController.createFactureVente);
router.get('/', factureVenteController.getAllFacturesVente);
router.get('/:id', factureVenteController.getFactureVenteById);
router.put('/:id', factureVenteController.updateFactureVente);
router.delete('/:id', factureVenteController.deleteFactureVente);
router.post('/payer', factureVenteController.payerFactureVente);


module.exports = router;