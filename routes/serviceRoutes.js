const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');

// ➕ Créer un nouveau service
router.post('/', serviceController.createService);

// 📃 Obtenir tous les services
router.get('/', serviceController.findAll);

// 🔍 Obtenir un service par ID
router.get('/:id', serviceController.getServiceById);

// ✏️ Mettre à jour un service
router.put('/:id', serviceController.updateService);

// ❌ Supprimer un service
router.delete('/:id', serviceController.deleteService);

router.post('/search', serviceController.searchServices );


module.exports = router;
