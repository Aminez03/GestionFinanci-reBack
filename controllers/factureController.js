const { Facture, Produit, Service, Tiers, LigneProduit, LigneService } = require('../models');

// Créer une facture
exports.createFacture = async (req, res) => {
  try {
    const { clientId, lignesProduits = [], lignesServices = [], ...data } = req.body;

    // Vérifier que le client existe
    const client = await Tiers.findByPk(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client non trouvé' });
    }

    // Créer la facture
    const facture = await Facture.create({
      ...data,
      clientId,
      statut: 'Brouillon'
    });

    // Ajouter les lignes de produits
    for (const ligne of lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitId);
      if (!produit) {
        await facture.destroy();
        return res.status(404).json({ message: `Produit ${ligne.produitId} non trouvé` });
      }

      await LigneProduit.create({
        factureId: facture.id,
        produitId: ligne.produitId,
        quantite: ligne.quantite,
        prixUnitaire: produit.prixHT,
        remise: ligne.remise || 0,
        sousTotalHT: produit.prixHT * ligne.quantite * (1 - (ligne.remise || 0) / 100)
      });
    }

    // Ajouter les lignes de services
    for (const ligne of lignesServices) {
      const service = await Service.findByPk(ligne.serviceId);
      if (!service) {
        await facture.destroy();
        return res.status(404).json({ message: `Service ${ligne.serviceId} non trouvé` });
      }

      await LigneService.create({
        factureId: facture.id,
        serviceId: ligne.serviceId,
        duree: ligne.duree,
        tarifHoraire: service.tarif,
        montant: service.tarif * ligne.duree * (1 - (ligne.remise || 0) / 100)
      });
    }

    // Calculer les totaux
    await facture.calculerTotaux();

    const factureFinale = await Facture.findByPk(facture.id, {
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] }
      ]
    });

    res.status(201).json(factureFinale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Obtenir toutes les factures
exports.getAllFactures = async (req, res) => {
  try {
    const { statut, clientId } = req.query;
    const where = {};
    if (statut) where.statut = statut;
    if (clientId) where.clientId = clientId;

    const factures = await Facture.findAll({
      where,
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] }
      ],
      order: [['dateCreation', 'DESC']]
    });

    res.json(factures);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Obtenir une facture par ID
exports.getFactureById = async (req, res) => {
  try {
    const facture = await Facture.findByPk(req.params.id, {
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] }
      ]
    });

    if (!facture) {
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    res.json(facture);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mettre à jour une facture
exports.updateFacture = async (req, res) => {
  try {
    const facture = await Facture.findByPk(req.params.id);
    if (!facture) {
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    await facture.update(req.body);

    if (req.body.lignesProduits || req.body.lignesServices) {
      await updateLignesFacture(facture, req.body);
      await facture.calculerTotaux();
    }

    const factureUpdated = await Facture.findByPk(facture.id, {
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] }
      ]
    });

    res.json(factureUpdated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Supprimer une facture
exports.deleteFacture = async (req, res) => {
  try {
    const facture = await Facture.findByPk(req.params.id);
    if (!facture) {
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    await facture.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rechercher des factures par client ou date
exports.searchFactures = async (req, res) => {
  try {
    const { clientId, date } = req.query;
    const where = {};

    if (clientId) where.clientId = clientId;
    if (date) where.dateCreation = date;

    const factures = await Facture.findAll({ where });
    res.json(factures);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔧 Fonction helper : mettre à jour les lignes d’une facture
async function updateLignesFacture(facture, data) {
  if (data.lignesProduits) {
    await LigneProduit.destroy({ where: { factureId: facture.id } });

    for (const ligne of data.lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitId);
      await LigneProduit.create({
        factureId: facture.id,
        produitId: ligne.produitId,
        quantite: ligne.quantite,
        prixUnitaire: produit.prixHT,
        remise: ligne.remise || 0,
        sousTotalHT: produit.prixHT * ligne.quantite * (1 - (ligne.remise || 0) / 100)
      });
    }
  }

  if (data.lignesServices) {
    await LigneService.destroy({ where: { factureId: facture.id } });

    for (const ligne of data.lignesServices) {
      const service = await Service.findByPk(ligne.serviceId);
      await LigneService.create({
        factureId: facture.id,
        serviceId: ligne.serviceId,
        duree: ligne.duree,
        tarifHoraire: service.tarif,
        montant: service.tarif * ligne.duree * (1 - (ligne.remise || 0) / 100)
      });
    }
  }
}
