const { Produit, Tva } = require('../models');
const { Op } = require('sequelize');
// Créer un produit
exports.createProduit = async (req, res) => {
  try {
    const { nom, prixHT, tvaId, description, createdAt } = req.body;
    const produit = await Produit.create({
      nom,
      prixHT,
      tvaId,
      description,
      createdAt: createdAt || new Date()
    });
    res.status(201).json(produit);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la création du produit', error: error.message });
  }
};

// Récupérer tous les produits (avec pagination)
exports.getAllProduits = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 5;
    const offset = (page - 1) * limit;

    const { count, rows } = await Produit.findAndCountAll({
      include: [{ model: Tva, as: 'tva' }],
      offset,
      limit,
      order: [['nom', 'ASC']]
    });

    res.json({
      data: rows,
      pagination: {
        total: count,
        page,
        pages: Math.ceil(count / limit),
        limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des produits', error: error.message });
  }
};

// Récupérer un produit par ID
exports.getProduitById = async (req, res) => {
  try {
    const { id } = req.params;
    const produit = await Produit.findByPk(id, {
      include: [{ model: Tva, as: 'tva' }]
    });
    if (!produit) return res.status(404).json({ message: 'Produit non trouvé' });
    res.json(produit);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération du produit', error: error.message });
  }
};

// Mettre à jour un produit
exports.updateProduit = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, prixHT, tvaId, description } = req.body;

    const [updated] = await Produit.update(
      { nom, prixHT, tvaId, description },
      { where: { id } }
    );

    if (!updated) return res.status(404).json({ message: 'Produit non trouvé' });

    const updatedProduit = await Produit.findByPk(id, {
      include: [{ model: Tva, as: 'tva' }]
    });

    res.json(updatedProduit);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour du produit', error: error.message });
  }
};

// Supprimer un produit
exports.deleteProduit = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Produit.destroy({ where: { id } });

    if (!deleted) return res.status(404).json({ message: 'Produit non trouvé' });

    res.json({ message: 'Produit supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression du produit', error: error.message });
  }
};





exports.searchProduits = async (req, res) => {
  try {
    // Récupérer les paramètres du body
    const { searchTerm = '', page = 1, limit = 5 } = req.body;

    const offset = (Number(page) - 1) * Number(limit);

    // Condition WHERE avec OR pour nom ou description
    const whereProduit = searchTerm
      ? {
          [Op.or]: [
            { nom: { [Op.like]: `%${searchTerm}%` } },
            { description: { [Op.like]: `%${searchTerm}%` } }
          ]
        }
      : {};

    const { count, rows } = await Produit.findAndCountAll({
      where: whereProduit,
      offset,
      limit: Number(limit),
      order: [['nom', 'ASC']]
    });

    res.json({
      data: rows,
      pagination: {
        total: count,
        page: Number(page),
        pages: Math.ceil(count / limit),
        limit: Number(limit)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

