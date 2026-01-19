const { Service } = require('../models');
const { Op } = require('sequelize');

// 🔸 Créer un service
exports.createService = async (req, res) => {
  try {
    const service = await Service.create(req.body);
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔸 Obtenir tous les services avec pagination (GET)
exports.findAll = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 5;
    const offset = (page - 1) * limit;

    const { count, rows } = await Service.findAndCountAll({
      offset,
      limit,
      order: [['description', 'ASC']]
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
    res.status(500).json({ message: error.message });
  }
};

// 🔸 Obtenir un service par ID
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service non trouvé' });
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔸 Mettre à jour un service
exports.updateService = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service non trouvé' });
    await service.update(req.body);
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔸 Supprimer un service
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service non trouvé' });
    await service.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



exports.searchServices = async (req, res) => {
  try {
    // Assure-toi que tout est dans le body
    const { searchTerm = '', page = 1, limit = 5 } = req.body;

    const offset = (Number(page) - 1) * Number(limit);

    const whereService = searchTerm
      ? { description: { [Op.iLike]: `%${searchTerm}%` } }
      : {};

    const { count, rows } = await Service.findAndCountAll({
      where: whereService,
      offset,
      limit: Number(limit),
      order: [['description', 'ASC']]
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

