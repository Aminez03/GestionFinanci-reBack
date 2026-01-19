const { PersonnePhysique, PersonneMorale, Tiers } = require("../models");
const { Op } = require("sequelize");

// ✅ Créer un tiers
exports.createTiers = async (req, res) => {
  try {
    let tiers;
    if (req.body.type === "Physique") {
      tiers = await PersonnePhysique.create(req.body);
    } else {
      tiers = await PersonneMorale.create(req.body);
    }
    res.status(201).json(tiers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Récupérer un tiers par ID
exports.getTiersById = async (req, res) => {
  try {
    const { id } = req.params;
    const tiers = await Tiers.findByPk(id);

    if (!tiers) {
      return res.status(404).json({ message: "Tiers non trouvé" });
    }

    let details;
    if (tiers.type === "Physique") {
      details = await PersonnePhysique.findByPk(id);
    } else {
      details = await PersonneMorale.findByPk(id);
    }

    res.json({ ...tiers.toJSON(), ...details?.toJSON() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Récupérer tous les tiers avec pagination + recherche
exports.getAllTiers = async (req, res) => {
  try {
    const { type, search, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = {};
    if (type) whereClause.type = type;
    if (search) {
      whereClause[Op.or] = [
        { email: { [Op.iLike]: `%${search}%` } },
        { telephone: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Tiers.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["id", "DESC"]],
    });

    const tiersWithDetails = await Promise.all(
      rows.map(async (tier) => {
        let details;
        if (tier.type === "Physique") {
          details = await PersonnePhysique.findByPk(tier.id);
        } else {
          details = await PersonneMorale.findByPk(tier.id);
        }
        return { ...tier.toJSON(), ...details?.toJSON() };
      })
    );

    res.json({
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit),
      data: tiersWithDetails,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Mettre à jour un tiers
exports.updateTiers = async (req, res) => {
  try {
    const { id } = req.params;
    const tiers = await Tiers.findByPk(id);

    if (!tiers) {
      return res.status(404).json({ message: "Tiers non trouvé" });
    }

    await Tiers.update(req.body, { where: { id } });

    if (tiers.type === "Physique") {
      await PersonnePhysique.update(req.body, { where: { id } });
    } else {
      await PersonneMorale.update(req.body, { where: { id } });
    }

    const updatedTiers = await Tiers.findByPk(id);
    let details;
    if (tiers.type === "Physique") {
      details = await PersonnePhysique.findByPk(id);
    } else {
      details = await PersonneMorale.findByPk(id);
    }

    res.json({ ...updatedTiers.toJSON(), ...details?.toJSON() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Supprimer un tiers
exports.deleteTiers = async (req, res) => {
  try {
    const { id } = req.params;
    const tiers = await Tiers.findByPk(id);

    if (!tiers) {
      return res.status(404).json({ message: "Tiers non trouvé" });
    }

    if (tiers.type === "Physique") {
      await PersonnePhysique.destroy({ where: { id } });
    } else {
      await PersonneMorale.destroy({ where: { id } });
    }

    await Tiers.destroy({ where: { id } });

    res.json({ message: "Tiers supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Clients Pro
exports.getClientsPro = async (req, res) => {
  try {
    const clients = await PersonneMorale.findAll({
      where: { nature: "ClientPro" },
      include: [{ model: Tiers, as: "tiers" }],
    });
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Fournisseurs
exports.getFournisseurs = async (req, res) => {
  try {
    const fournisseurs = await PersonneMorale.findAll({
      where: { nature: "Fournisseur" },
      include: [{ model: Tiers, as: "tiers" }],
    });
    res.json(fournisseurs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Clients Individuels
exports.getClientsIndividuels = async (req, res) => {
  try {
    const clients = await PersonnePhysique.findAll({
      where: { nature: "ClientIndividuel" },
      include: [{ model: Tiers, as: "tiers" }],
    });
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Vérifier CIN
exports.verifierCin = async (req, res) => {
  try {
    const { cin } = req.params;
    const existe = await PersonnePhysique.findOne({ where: { cin } });
    res.json({ existe: !!existe });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Vérifier matricule fiscale
exports.verifierMatriculeFiscale = async (req, res) => {
  try {
    const { matricule } = req.params;
    const existe = await PersonneMorale.findOne({
      where: { matricule_fiscale: matricule },
    });
    res.json({ existe: !!existe });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Recherche globale
exports.searchTiers = async (req, res) => {
  try {
    const { q } = req.query;

    const personnesPhysiques = await PersonnePhysique.findAll({
      include: [
        {
          model: Tiers,
          where: {
            [Op.or]: [
              { email: { [Op.iLike]: `%${q}%` } },
              { telephone: { [Op.iLike]: `%${q}%` } },
              { adresse: { [Op.iLike]: `%${q}%` } },
            ],
          },
        },
      ],
      where: {
        [Op.or]: [
          { nom: { [Op.iLike]: `%${q}%` } },
          { prenom: { [Op.iLike]: `%${q}%` } },
          { cin: { [Op.iLike]: `%${q}%` } },
        ],
      },
    });

    const personnesMorales = await PersonneMorale.findAll({
      include: [
        {
          model: Tiers,
          where: {
            [Op.or]: [
              { email: { [Op.iLike]: `%${q}%` } },
              { telephone: { [Op.iLike]: `%${q}%` } },
              { adresse: { [Op.iLike]: `%${q}%` } },
            ],
          },
        },
      ],
      where: {
        [Op.or]: [
          { raison_sociale: { [Op.iLike]: `%${q}%` } },
          { matricule_fiscale: { [Op.iLike]: `%${q}%` } },
        ],
      },
    });

    res.json([...personnesPhysiques, ...personnesMorales]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
