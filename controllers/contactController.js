const { Contact, PersonneMorale } = require('../models');

exports.create = async (req, res) => {
  try {
    const { nom, fonction, email, tel, personne_morale_id } = req.body;

    // Vérifier si la personne morale existe (optionnel mais recommandé)
    const pm = await PersonneMorale.findByPk(personne_morale_id);
    if (!pm) {
      return res.status(404).json({ message: "Personne morale non trouvée" });
    }

    const contact = await Contact.create({ nom, fonction, email, tel, personne_morale_id });
    res.status(201).json(contact);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.findById = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id, {
      include: { model: PersonneMorale, as: 'personneMorale' }
    });
    if (!contact) {
      return res.status(404).json({ message: "Contact non trouvé" });
    }
    res.json(contact);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.findAllByPersonneMorale = async (req, res) => {
  try {
    const personne_morale_id = req.params.personne_morale_id;
    const contacts = await Contact.findAll({
      where: { personne_morale_id },
      order: [['nom', 'ASC']]
    });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    const { nom, fonction, email, tel } = req.body;

    const [updatedCount, [updatedContact]] = await Contact.update(
      { nom, fonction, email, tel },
      { where: { id }, returning: true }
    );

    if (updatedCount === 0) {
      return res.status(404).json({ message: "Contact non trouvé" });
    }

    res.json(updatedContact);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const id = req.params.id;

    const deletedCount = await Contact.destroy({ where: { id } });
    if (deletedCount === 0) {
      return res.status(404).json({ message: "Contact non trouvé" });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
