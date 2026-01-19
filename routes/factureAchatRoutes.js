const express = require('express');
const router = express.Router();
const factureAchatController = require('../controllers/factureAchatController');
// const authMiddleware = require('../middleware/authMiddleware');
// const checkRole = require('../middleware/checkRole');

// router.use(authMiddleware);
// router.use(checkRole(['comptable', 'admin']));

router.post('/', factureAchatController.createFactureAchat);
router.get('/', factureAchatController.getAllFacturesAchat);
router.get('/:id', factureAchatController.getFactureAchatById);
router.put('/:id', factureAchatController.updateFactureAchat);
router.delete('/:id', factureAchatController.deleteFactureAchat);
router.post('/:id/validate', factureAchatController.validateFactureAchat);

module.exports = router;