const { Tiers, PersonnePhysique } = require('../models');
const { Op } = require('sequelize');

exports.create = async (req, res) => {
  try {
    const { nom, prenom, cin, civilite, nature = 'ClientIndividuel', ...tiersData } = req.body;

    const tiers = await Tiers.create({ ...tiersData, type: 'Physique' });

    const personne = await PersonnePhysique.create({
      id: tiers.id,
      nom,
      prenom,
      cin,
      civilite,
      nature
    });

 // Récupérer la personne morale complète avec tiers et contacts
    const fullPersonne = await PersonnePhysique.findByPk(tiers.id, {
      include: [
        { model: Tiers, as: 'tiers' },
      ]
    });



    res.status(201).json(fullPersonne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.findById = async (req, res) => {
  try {
    const personne = await PersonnePhysique.findByPk(req.params.id, {
      include: { model: Tiers, as: 'tiers' }
    });

    if (!personne) return res.status(404).json({ message: 'Personne physique non trouvée' });

    res.json({ ...personne.toJSON(), ...personne.tiers?.toJSON() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    const { nom, prenom, cin, civilite, nature, ...tiersData } = req.body;

    await Tiers.update(tiersData, { where: { id } });

    const [updatedCount, [updatedPersonne]] = await PersonnePhysique.update({
      nom,
      prenom,
      cin,
      civilite,
      nature
    }, {
      where: { id },
      returning: true
    });

    if (!updatedPersonne) return res.status(404).json({ message: 'Personne physique non trouvée' });

    res.json(updatedPersonne.toJSON());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await PersonnePhysique.destroy({ where: { id } });
    await Tiers.destroy({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.findAll = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 5;
    const nature = req.query.nature;
    const offset = (page - 1) * limit;

    const where = nature ? { nature } : {};

    const { count, rows } = await PersonnePhysique.findAndCountAll({
      where,
      include: { model: Tiers, as: 'tiers' },
      offset,
      limit,
      order: [['nom', 'ASC'], ['prenom', 'ASC']]
    });

    res.json({
      data: rows.map(p => ({ ...p.toJSON(), ...p.tiers?.toJSON() })),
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

exports.findByCin = async (req, res) => {
  try {
    const cin = req.params.cin;
    const personne = await PersonnePhysique.findOne({
      where: { cin },
      include: { model: Tiers, as: 'tiers' }
    });

    if (!personne) return res.status(404).json({ message: 'Personne physique non trouvée' });

    res.json({ ...personne.toJSON(), ...personne.tiers?.toJSON() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.cinExists = async (req, res) => {
  try {
    const cin = req.params.cin;
    const excludeId = req.query.excludeId || null;

    const where = excludeId ? { cin, id: { [Op.ne]: excludeId } } : { cin };
    const personne = await PersonnePhysique.findOne({ where });

    res.json({ exists: !!personne });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.search = async (req, res) => {
  try {
    const searchTerm = req.body.searchTerm || '';
    const nature = req.body.nature;
    const page = Number(req.body.page) || 1;
    const limit = Number(req.body.limit) || 5;
    const offset = (page - 1) * limit;

    const wherePersonne = {
      [Op.or]: [
        { nom: { [Op.iLike]: `%${searchTerm}%` } },
        { prenom: { [Op.iLike]: `%${searchTerm}%` } },
        { cin: { [Op.iLike]: `%${searchTerm}%` } }
      ]
    };

    if (nature) wherePersonne.nature = nature;

    const whereTiers = {
      [Op.or]: [
        { email: { [Op.iLike]: `%${searchTerm}%` } },
        { telephone: { [Op.iLike]: `%${searchTerm}%` } }
      ]
    };

    const { count, rows } = await PersonnePhysique.findAndCountAll({
      where: wherePersonne,
      include: {
        model: Tiers,
        as: 'tiers',
        where: whereTiers
      },
      offset,
      limit,
      order: [['nom', 'ASC'], ['prenom', 'ASC']]
    });

    res.json({
      data: rows.map(p => ({ ...p.toJSON(), ...p.tiers?.toJSON() })),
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
