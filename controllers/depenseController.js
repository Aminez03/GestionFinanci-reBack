const { Depense } = require('../models/Depense');

// Créer une dépense
exports.createDepense = async (req, res) => {
  try {
    const depense = await Depense.create(req.body);
    res.status(201).json(depense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Obtenir toutes les dépenses
exports.getAllDepenses = async (req, res) => {
  try {
    const depenses = await Depense.findAll();
    res.json(depenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Obtenir une dépense par ID
exports.getDepenseById = async (req, res) => {
  try {
    const depense = await Depense.findByPk(req.params.id);
    if (!depense) {
      return res.status(404).json({ message: 'Dépense non trouvée' });
    }
    res.json(depense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mettre à jour une dépense
exports.updateDepense = async (req, res) => {
  try {
    const depense = await Depense.findByPk(req.params.id);
    if (!depense) {
      return res.status(404).json({ message: 'Dépense non trouvée' });
    }
    await depense.update(req.body);
    res.json(depense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Supprimer une dépense
exports.deleteDepense = async (req, res) => {
  try {
    const depense = await Depense.findByPk(req.params.id);
    if (!depense) {
      return res.status(404).json({ message: 'Dépense non trouvée' });
    }
    await depense.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
