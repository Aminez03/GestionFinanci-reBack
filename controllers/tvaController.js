const { Tva } = require('../models');

// Créer une nouvelle TVA
exports.createTva = async (req, res) => {
  try {
    const { taux, description } = req.body;
    const tva = await Tva.create({ taux, description });
    res.status(201).json(tva);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la création', error: error.message });
  }
};

// Récupérer toutes les TVA
exports.getAllTva = async (req, res) => {
  try {
    const tvas = await Tva.findAll();
    res.status(200).json(tvas);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération', error: error.message });
  }
};

// Récupérer une TVA par ID
exports.getTvaById = async (req, res) => {
  try {
    const { id } = req.params;
    const tva = await Tva.findByPk(id);
    if (!tva) {
      return res.status(404).json({ message: 'TVA non trouvée' });
    }
    res.status(200).json(tva);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération', error: error.message });
  }
};

// Mettre à jour une TVA
exports.updateTva = async (req, res) => {
  try {
    const { id } = req.params;
    const { taux, description } = req.body;
    const [updated] = await Tva.update({ taux, description }, { where: { id } });

    if (!updated) return res.status(404).json({ message: 'TVA non trouvée' });

    const updatedTva = await Tva.findByPk(id);
    res.status(200).json(updatedTva);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour', error: error.message });
  }
};

// Supprimer une TVA
exports.deleteTva = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Tva.destroy({ where: { id } });

    if (!deleted) return res.status(404).json({ message: 'TVA non trouvée' });

    res.status(200).json({ message: 'TVA supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression', error: error.message });
  }
};
