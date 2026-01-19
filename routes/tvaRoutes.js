const express = require('express');
const router = express.Router();

const tvaController = require('../controllers/tvaController');

// Création d'une TVA
router.post('/', tvaController.createTva);

// Récupérer toutes les TVA
router.get('/', tvaController.getAllTva);

// Récupérer une TVA par id
router.get('/:id', tvaController.getTvaById);

// Mettre à jour une TVA
router.put('/:id', tvaController.updateTva);

// Supprimer une TVA
router.delete('/:id', tvaController.deleteTva);

module.exports = router;
