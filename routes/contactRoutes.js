const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');

// Créer un contact
router.post('/', contactController.create);

// Récupérer un contact par son id
router.get('/:id', contactController.findById);

// Récupérer tous les contacts d'une personne morale
router.get('/personne-morale/:personne_morale_id', contactController.findAllByPersonneMorale);

// Mettre à jour un contact
router.put('/:id', contactController.update);

// Supprimer un contact
router.delete('/:id', contactController.delete);

module.exports = router;
