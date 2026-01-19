

// Création d'une facture d'achat
const { Op } = require('sequelize');
const {
  DocumentCommercial,
  Facture,
  FactureAchat,
  Produit,
  Service,
  LigneProduit,
  LigneService,
  Depense,
  Tiers,
  Tva,
  sequelize
} = require('../models');

exports.createFactureAchat = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { fournisseurId, lignesProduits = [], lignesServices = [], depenses = [], ...data } = req.body;

    // Vérification du fournisseur
    const fournisseur = await Tiers.findByPk(fournisseurId, {
      include: ['PersonneMorale'],
      transaction: t
    });

    if (!fournisseur || fournisseur.type !== 'Moral' || fournisseur.PersonneMorale?.nature !== 'Fournisseur') {
      return res.status(400).json({ message: 'Fournisseur invalide' });
    }

    // Création du document commercial
    const numero = await DocumentCommercial.generateNumeroDocument('facture');
    const document = await DocumentCommercial.create({
      numero,
      type: 'facture',
      dateCreation: new Date(),
      statut: 'En attente',
      clientId: fournisseurId
    }, { transaction: t });

    // Création de la facture principale
    const facture = await Facture.create({
      ...data,
      type: 'achat',
      statut: 'Brouillon',
      documentCommercialId: document.id,
      clientId: fournisseurId
    }, { transaction: t });

    // Création de la facture d'achat
    const factureAchat = await FactureAchat.create({
      factureId: facture.id,
      fournisseurId,
            documentCommercialId: document.id,

      numero,
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      timbre: 0,
      netAPayer: 0,
      dateReception: data.dateReception || null,
      dateCreation: new Date(),     // dateCreation pour la factureVente
  statut:  'Brouillon' 
    }, { transaction: t });

    // Variables pour cumul
    let totalHT = 0;
    let totalTVA = 0;

    // Lignes Produits
    for (const ligne of lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitid, {
        include: [{ model: Tva, as: 'tva' }],
        transaction: t
      });
      if (!produit) throw new Error(`Produit ${ligne.produitid


      } non trouvé`);

      const prixUnitaire = ligne.prixUnitaire || produit.prixHT;
      const remise = ligne.remise || 0;
      const quantite = ligne.quantite;
      const sousTotalHT = prixUnitaire * quantite * (1 - remise / 100);
      const tauxTVA = produit.tva?.taux || 0;
      const montantTVA = sousTotalHT * tauxTVA / 100;

      totalHT += sousTotalHT;
      totalTVA += montantTVA;

      await LigneProduit.create({
        documentid: document.id,
        factureAchatId: factureAchat.id,
        factureId: facture.id,
        produitid: produit.id,
        quantite,
        prixUnitaire,
        remise,
        sousTotalHT,
        tvaId: produit.tva?.id || null
      }, { transaction: t });
    }

    // Lignes Services
    for (const ligne of lignesServices) {
      const service = await Service.findByPk(ligne.serviceid, {
        include: [{ model: Tva, as: 'tva' }],
        transaction: t
      });
      if (!service) throw new Error(`Service ${ligne.serviceid} non trouvé`);

      const tarif = ligne.tarifHoraire || service.tarif;
      const remise = ligne.remise || 0;
      const duree = ligne.duree;
      const montant = tarif * duree * (1 - remise / 100);
      const tauxTVA = service.tva?.taux || 0;
      const montantTVA = montant * tauxTVA / 100;

      totalHT += montant;
      totalTVA += montantTVA;

      await LigneService.create({
        factureAchatId: factureAchat.id,
        documentid: document.id,
        factureId: facture.id,
        serviceid: service.id,
        duree,
        tarifhoraire: tarif,
        remise,
        montant,
        tvaId: service.tva?.id || null
      }, { transaction: t });
    }

    // Dépenses (si chaque dépense a une TVA spécifique, adapter)
    for (const depense of depenses) {
      const montant = depense.montant || 0;
      const tauxTVA = depense.tva?.taux || 0;
      const montantTVA = montant * tauxTVA / 100;

      totalHT += montant;
      totalTVA += montantTVA;

      await Depense.create({
        factureAchatId: factureAchat.id,
        description: depense.description,
        montant,
        type: depense.type || 'Divers',
        tvaId: depense.tva?.id || null
      }, { transaction: t });
    }

    // Calcul final
    const totalTTC = totalHT + totalTVA;
    const timbre = totalTTC >= 5000 ? 5 : 0;
    const netAPayer = totalTTC + timbre;

    // Mise à jour des totaux
    await facture.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer }, { transaction: t });
    await factureAchat.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer }, { transaction: t });

    await t.commit();

    res.status(201).json(await getFullFactureAchat(factureAchat.id));
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};





// Obtenir toutes les factures d'achat avec pagination
exports.getAllFacturesAchat = async (req, res) => {
  try {
    const { statut, fournisseurId, numero, page = 1, limit = 10 } = req.query;
    const where = {};

    if (statut) where.statut = statut;
    if (fournisseurId) where.fournisseurId = fournisseurId;
    if (numero) where.numero = { [Op.like]: `%${numero}%` };

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const { count, rows: factures } = await FactureAchat.findAndCountAll({
      where,
      include: [
        { model: Tiers, as: 'fournisseur' },
        {
          model: LigneProduit,
          as: 'lignesProduits',
          include: [{ model: Produit, as: 'produit' }]
        },
        {
          model: LigneService,
          as: 'lignesServices',
          include: [{ model: Service, as: 'service' }]
        },
        { model: Depense, as: 'depenses' }
      ],
      offset,
      limit: limitNum,
      order: [['numero', 'DESC']],
      distinct: true // pour que le count soit correct avec les includes
    });

    res.json({
      data: factures,
      pagination: {
        total: count,
        page: pageNum,
        pages: Math.ceil(count / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};









// Récupérer une facture d'achat par ID avec tous les détails
exports.getFactureAchatById = async (req, res) => {
  try {
    const facture = await getFullFactureAchat(req.params.id);
    if (!facture) return res.status(404).json({ message: 'Facture non trouvée' });
    res.json(facture);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mettre à jour une facture d'achat
exports.updateFactureAchat = async (req, res) => {
  try {
    const factureAchat = await FactureAchat.findByPk(req.params.id, {
      include: [{ model: Facture, as: 'facture' }]
    });
    if (!factureAchat) return res.status(404).json({ message: 'Facture non trouvée' });

    if (factureAchat.facture.statut !== 'Brouillon') {
      return res.status(400).json({ message: 'Seules les factures en brouillon peuvent être modifiées' });
    }

    await factureAchat.update(req.body);
    await factureAchat.facture.update(req.body);

    if (req.body.lignesProduits || req.body.lignesServices || req.body.depenses) {
      await updateLignesFactureAchat(factureAchat, req.body);
      await factureAchat.calculerTotaux();
    }

    res.json(await getFullFactureAchat(factureAchat.id));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// 🔹 Supprimer une facture d'achat
exports.deleteFactureAchat = async (req, res) => {
  try {
    const factureAchat = await FactureAchat.findByPk(req.params.id);

    if (!factureAchat) 
      return res.status(404).json({ message: "Facture d'achat non trouvée" });

    // Supprimer uniquement la facture d'achat
    await factureAchat.destroy();

    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};


// Valider une facture d'achat (changer son statut)
exports.validateFactureAchat = async (req, res) => {
  try {
    const factureAchat = await FactureAchat.findByPk(req.params.id, {
      include: [{ model: Facture, as: 'facture' }]
    });
    if (!factureAchat) return res.status(404).json({ message: 'Facture non trouvée' });

    if (factureAchat.facture.statut !== 'Brouillon') {
      return res.status(400).json({ message: 'La facture a déjà été validée' });
    }

    await factureAchat.update({ statut: 'En attente' });

    await factureAchat.facture.update({ statut: 'En attente' });
    res.json(await getFullFactureAchat(factureAchat.id));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// === Helpers ===
async function getFullFactureAchat(id) {
  return await FactureAchat.findByPk(id, {
    include: [
      { model: Facture, as: 'facture' },
      { model: Tiers, as: 'fournisseur' },
      { model: LigneProduit, as: 'lignesProduits', include: ['produit'] },
      { model: LigneService, as: 'lignesServices', include: ['service'] },
      { model: Depense, as: 'depenses' }
    ]
  });
}




async function updateLignesFactureAchat(factureAchat, data) {
  // --- Lignes Produits ---
  if (data.lignesProduits) {
    await LigneProduit.destroy({ where: { factureAchatId: factureAchat.id } });


    
    for (const ligne of data.lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitid);
      if (!produit) throw new Error(`Produit ${ligne.produitid} non trouvé`);

      const prixUnitaire = ligne.prixUnitaire || produit.prixHT || 0;
      const remise = ligne.remise || 0;
      const quantite = ligne.quantite || 0;

      await LigneProduit.create({
                factureAchatId: factureAchat.id,
        factureId: factureAchat.factureId,
        documentid: factureAchat.documentCommercialId, // obligatoire
        produitid: produit.id,                         // obligatoire
        quantite,
        prixUnitaire,
        remise,
        sousTotalHT: prixUnitaire * quantite * (1 - remise / 100)
      });
    }
  }

  // --- Lignes Services ---
  if (data.lignesServices) {
    await LigneService.destroy({ where: { factureAchatId: factureAchat.id } });

    for (const ligne of data.lignesServices) {
      const service = await Service.findByPk(ligne.serviceid);
      if (!service) throw new Error(`Service ${ligne.serviceid} non trouvé`);

      const tarifHoraire = ligne.tarifhoraire || service.tarif || 0;
      const duree = ligne.duree || 0;
      const remise = ligne.remise || 0;

      await LigneService.create({
                factureAchatId: factureAchat.id,
        factureId: factureAchat.factureId,
        documentid: factureAchat.documentCommercialId, // obligatoire
        serviceid: service.id,                         // obligatoire
        duree:duree,
        tarifhoraire:tarifHoraire,                                  // obligatoire
        remise,
        montant: tarifHoraire * duree * (1 - remise / 100)
      });
    }
  }

    if (data.depenses) {
    await Depense.destroy({ where: { factureAchatId: factureAchat.id } });
    for (const depense of data.depenses) {
      await Depense.create({
        factureAchatId: factureAchat.id,
        ...depense
      });
    }
  }
}

