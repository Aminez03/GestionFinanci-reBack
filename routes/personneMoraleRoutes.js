const express = require('express');
const router = express.Router();
const personneMoraleController = require('../controllers/personneMoraleController');

// Créer une personne morale avec ses contacts (optionnels)
router.post('/', personneMoraleController.create);

// Récupérer une personne morale par id (avec contacts et tiers)
router.get('/:id', personneMoraleController.findById);

// Mettre à jour une personne morale par id (et ses contacts)
router.put('/:id', personneMoraleController.update);

// Supprimer une personne morale par id (avec ses contacts et tiers)
router.delete('/:id', personneMoraleController.delete);

// Récupérer la liste paginée de personnes morales (option filtre par nature)
router.get('/', personneMoraleController.findAll);

router.get('/by-tiers/:tiersId', personneMoraleController.getByTiersId);

// Récupérer une personne morale par matricule fiscale
router.get('/matricule/:matricule', personneMoraleController.findByMatricule);

// Vérifier si un matricule existe (option exclure un id)
router.get('/matricule-exists/:matricule', personneMoraleController.matriculeExists);

// Recherche avancée avec pagination et filtre par nature
router.post('/search', personneMoraleController.search);

module.exports = router;
