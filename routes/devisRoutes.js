const express = require('express');
const router = express.Router();
const devisController = require('../controllers/devisController');
// const authMiddleware = require('../middleware/authMiddleware');

// // Appliquer le middleware d'authentification à toutes les routes
// router.use(authMiddleware);

// Routes pour les devis
router.post('/', devisController.createDevis);
router.get('/', devisController.getAllDevis);
router.get('/:id', devisController.getDevisById);
router.put('/:id', devisController.updateDevis);
router.delete('/:id', devisController.deleteDevis);

// Routes spécifiques
router.post('/:id/validate', devisController.validateDevis);
router.post('/:id/convert', devisController.convertToFacture);

module.exports = router;