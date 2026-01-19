const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController'); // adapte le nom si nécessaire

// ➕ Créer un devis
router.post('/devis', documentController.createDevis);

// ➕ Créer une facture de vente (avec ou sans devis)
router.post('/factures', documentController.createFactureVente);

// 🔍 Obtenir un document (devis ou facture) par ID
router.get('/:id', documentController.getDocumentById);

// ✏️ Mettre à jour un document
router.put('/:id', documentController.updateDocument);

module.exports = router;
