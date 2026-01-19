const { sequelize, Reglement, ReglementCaisse, ReglementCompteBancaire, FactureVente } = require('../models');

// --- CREATE CAISSE ---
exports.createCaisse = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { montant, modePaiement, factureId, solde } = req.body;

    const reglement = await Reglement.create({
      montant,
      modePaiement,
      factureId,
      type: 'caisse'
    }, { transaction: t });

    const caisse = await ReglementCaisse.create({
      reglementId: reglement.id,
      solde
    }, { transaction: t });

    await FactureVente.update({ statut: 'payée' }, { where: { id: factureId }, transaction: t });

    await t.commit();
    res.status(201).json({ reglement, caisse });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};

// --- CREATE COMPTE BANCAIRE ---
exports.createCompteBancaire = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { montant, modePaiement, factureId, rib, banque, solde } = req.body;

    const reglement = await Reglement.create({
      montant,
      modePaiement,
      factureId,
      type: 'compte_bancaire'
    }, { transaction: t });

    const compte = await ReglementCompteBancaire.create({
      reglementId: reglement.id,
      rib,
      banque,
      solde
    }, { transaction: t });

    await FactureVente.update({ statut: 'payée' }, { where: { id: factureId }, transaction: t });

    await t.commit();
    res.status(201).json({ reglement, compte });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};

// --- GET ALL CAISSES ---
exports.getAllCaisses = async (req, res) => {
  try {
    const caisses = await ReglementCaisse.findAll({
      include: {
        model: Reglement,
        as: 'reglement',
        include: { model: FactureVente, as: 'facture', attributes: ['numero', 'statut'] }
      },
      order: [[{ model: Reglement, as: 'reglement' }, 'date', 'DESC']]
    });
    res.json(caisses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- GET ALL COMPTES BANCAIRES ---
exports.getAllComptesBancaires = async (req, res) => {
  try {
    const comptes = await ReglementCompteBancaire.findAll({
      include: {
        model: Reglement,
        as: 'reglement',
        include: { model: FactureVente, as: 'facture', attributes: ['numero', 'statut'] }
      },
      order: [[{ model: Reglement, as: 'reglement' }, 'date', 'DESC']]
    });
    res.json(comptes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- GET CAISSE BY ID ---
exports.getCaisseById = async (req, res) => {
  try {
    const caisse = await ReglementCaisse.findByPk(req.params.id, {
      include: {
        model: Reglement,
        as: 'reglement',
        include: { model: FactureVente, as: 'facture', attributes: ['numero', 'statut'] }
      }
    });
    if (!caisse) return res.status(404).json({ message: 'Caisse non trouvée' });
    res.json(caisse);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- GET COMPTE BANCAIRE BY ID ---
exports.getCompteBancaireById = async (req, res) => {
  try {
    const compte = await ReglementCompteBancaire.findByPk(req.params.id, {
      include: {
        model: Reglement,
        as: 'reglement',
        include: { model: FactureVente, as: 'facture', attributes: ['numero', 'statut'] }
      }
    });
    if (!compte) return res.status(404).json({ message: 'Compte bancaire non trouvé' });
    res.json(compte);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- UPDATE CAISSE ---
exports.updateCaisse = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const caisse = await ReglementCaisse.findByPk(req.params.id, { transaction: t });
    if (!caisse) { await t.rollback(); return res.status(404).json({ message: 'Caisse non trouvée' }); }

    await caisse.update({ solde: req.body.solde }, { transaction: t });

    const reglement = await Reglement.findByPk(caisse.reglementId, { transaction: t });
    if (!reglement) { await t.rollback(); return res.status(404).json({ message: 'Règlement parent non trouvé' }); }

    await reglement.update({
      montant: req.body.montant,
      modePaiement: req.body.modePaiement,
      factureId: req.body.factureId
    }, { transaction: t });

    await t.commit();
    res.json({ reglement, caisse });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};

// --- UPDATE COMPTE BANCAIRE ---
exports.updateCompteBancaire = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const compte = await ReglementCompteBancaire.findByPk(req.params.id, { transaction: t });
    if (!compte) { await t.rollback(); return res.status(404).json({ message: 'Compte bancaire non trouvé' }); }

    await compte.update({ rib: req.body.rib, banque: req.body.banque, solde: req.body.solde }, { transaction: t });

    const reglement = await Reglement.findByPk(compte.reglementId, { transaction: t });
    if (!reglement) { await t.rollback(); return res.status(404).json({ message: 'Règlement parent non trouvé' }); }

    await reglement.update({
      montant: req.body.montant,
      modePaiement: req.body.modePaiement,
      factureId: req.body.factureId
    }, { transaction: t });

    await t.commit();
    res.json({ reglement, compte });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};

// --- DELETE CAISSE ---
exports.deleteCaisse = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const caisse = await ReglementCaisse.findByPk(req.params.id, { transaction: t });
    if (!caisse) { await t.rollback(); return res.status(404).json({ message: 'Caisse non trouvée' }); }

    const reglement = await Reglement.findByPk(caisse.reglementId, { transaction: t });
    if (!reglement) { await t.rollback(); return res.status(404).json({ message: 'Règlement parent non trouvé' }); }

    await caisse.destroy({ transaction: t });
    await reglement.destroy({ transaction: t });

    await t.commit();
    res.status(204).end();
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};

// --- DELETE COMPTE BANCAIRE ---
exports.deleteCompteBancaire = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const compte = await ReglementCompteBancaire.findByPk(req.params.id, { transaction: t });
    if (!compte) { await t.rollback(); return res.status(404).json({ message: 'Compte bancaire non trouvé' }); }

    const reglement = await Reglement.findByPk(compte.reglementId, { transaction: t });
    if (!reglement) { await t.rollback(); return res.status(404).json({ message: 'Règlement parent non trouvé' }); }

    await compte.destroy({ transaction: t });
    await reglement.destroy({ transaction: t });

    await t.commit();
    res.status(204).end();
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};
