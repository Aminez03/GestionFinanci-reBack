const express = require('express');
const router = express.Router();
const reglementController = require('../controllers/reglementController');

// ✅ Routes pour Règlement Caisse
router.post('/caisse', reglementController.createCaisse);                // Créer un règlement caisse
router.get('/caisse', reglementController.getAllCaisses);               // Récupérer tous les règlements caisse
router.get('/caisse/:id', reglementController.getCaisseById);           // Récupérer un règlement caisse par ID
router.put('/caisse/:id', reglementController.updateCaisse);            // Modifier un règlement caisse
router.delete('/caisse/:id', reglementController.deleteCaisse);         // Supprimer un règlement caisse

// ✅ Routes pour Règlement Compte Bancaire
router.post('/comptebancaire', reglementController.createCompteBancaire);             // Créer un règlement compte bancaire
router.get('/comptebancaire', reglementController.getAllComptesBancaires);            // Récupérer tous les règlements compte bancaire
router.get('/comptebancaire/:id', reglementController.getCompteBancaireById);         // Récupérer un règlement compte bancaire par ID
router.put('/comptebancaire/:id', reglementController.updateCompteBancaire);          // Modifier un règlement compte bancaire
router.delete('/comptebancaire/:id', reglementController.deleteCompteBancaire);       // Supprimer un règlement compte bancaire

module.exports = router;
