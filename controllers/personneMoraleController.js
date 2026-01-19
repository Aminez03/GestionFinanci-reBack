const { Tiers, PersonneMorale, Contact } = require('../models');
const { Op } = require('sequelize');

exports.create = async (req, res) => {
  try {
    const { raisonSociale, matriculeFiscale, siteweb, nature, contacts = [], ...tiersData } = req.body;

    const tiers = await Tiers.create({ ...tiersData, type: 'Moral' });

    const personne = await PersonneMorale.create({
      id: tiers.id,
      raisonSociale,
      matriculeFiscale,
      siteweb,
      nature
    });

    // Créer contacts s'ils existent
    if (contacts.length > 0) {
      for (const contact of contacts) {
        await Contact.create({ ...contact, personne_morale_id: tiers.id });
      }
    }

    // Récupérer la personne morale complète avec tiers et contacts
    const fullPersonne = await PersonneMorale.findByPk(tiers.id, {
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ]
    });

    res.status(201).json(fullPersonne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.findById = async (req, res) => {
  try {
    const personne = await PersonneMorale.findByPk(req.params.id, {
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ]
    });

    if (!personne) return res.status(404).json({ message: 'Personne morale non trouvée' });

    res.json(personne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    const { raisonSociale, matriculeFiscale, siteweb, nature, contacts = [], ...tiersData } = req.body;

    await Tiers.update(tiersData, { where: { id } });

    const [updatedCount, [updatedPersonne]] = await PersonneMorale.update({
      raisonSociale,
      matriculeFiscale,
      siteweb,
      nature
    }, {
      where: { id },
      returning: true
    });

    if (!updatedPersonne) return res.status(404).json({ message: 'Personne morale non trouvée' });

    // Mise à jour contacts: suppression + recréation
    await Contact.destroy({ where: { personne_morale_id: id } });
    for (const contact of contacts) {
      await Contact.create({ ...contact, personne_morale_id: id });
    }

    // Récupérer la personne mise à jour avec les contacts
    const fullPersonne = await PersonneMorale.findByPk(id, {
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ]
    });

    res.json(fullPersonne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await Contact.destroy({ where: { personne_morale_id: id } });
    await PersonneMorale.destroy({ where: { id } });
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

    const { count, rows } = await PersonneMorale.findAndCountAll({
      where,
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ],
      offset,
      limit,
      order: [['raisonSociale', 'ASC']]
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
exports.getByTiersId = async (req, res) => {
  try {
    const { tiersId } = req.params;
    
    const personne = await PersonneMorale.findOne({
      where: { id: tiersId },
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ]
    });

    if (!personne) {
      return res.status(404).json({ message: 'Personne morale non trouvée pour ce Tiers ID' });
    }

    res.json(personne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.findByMatricule = async (req, res) => {
  try {
    const matricule = req.params.matricule;
    const personne = await PersonneMorale.findOne({
      where: { matriculeFiscale: matricule },
      include: [
        { model: Tiers, as: 'tiers' },
        { model: Contact, as: 'contacts' }
      ]
    });

    if (!personne) return res.status(404).json({ message: 'Personne morale non trouvée' });

    res.json(personne);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.matriculeExists = async (req, res) => {
  try {
    const matricule = req.params.matricule;
    const excludeId = req.query.excludeId || null;

    const where = excludeId ? { matriculeFiscale: matricule, id: { [Op.ne]: excludeId } } : { matriculeFiscale: matricule };
    const personne = await PersonneMorale.findOne({ where });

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
        { raisonSociale: { [Op.iLike]: `%${searchTerm}%` } },
        { matriculeFiscale: { [Op.iLike]: `%${searchTerm}%` } }
      ]
    };
    if (nature) wherePersonne.nature = nature;

    const whereTiers = {
      [Op.or]: [
        { email: { [Op.iLike]: `%${searchTerm}%` } },
        { telephone: { [Op.iLike]: `%${searchTerm}%` } }
      ]
    };

    const { count, rows } = await PersonneMorale.findAndCountAll({
      where: wherePersonne,
      include: {
        model: Tiers,
        as: 'tiers',
        where: whereTiers
      },
      offset,
      limit,
      order: [['raisonSociale', 'ASC']]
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
