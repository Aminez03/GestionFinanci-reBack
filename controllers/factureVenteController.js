const { Op } = require('sequelize');
const {
  DocumentCommercial,
  Facture,
  FactureVente,
  Produit,
  Service,
  LigneProduit,
  LigneService,
  Reglement,
   Tva,
  Tiers,
  Devis, ReglementCaisse, ReglementCompteBancaire,
  sequelize
} = require('../models');

// 🔹 Créer une facture de vente (depuis un devis ou directement)
exports.createFactureVente = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { clientId, devisId, lignesProduits = [], lignesServices = [], ...factureData } = req.body;

    const client = await Tiers.findByPk(clientId, { transaction: t });
    if (!client) return res.status(404).json({ message: 'Client non trouvé' });

    // Créer le document commercial
    const numero = await DocumentCommercial.generateNumeroDocument('facture');
    const document = await DocumentCommercial.create({
      numero,
      type: 'facture',
      dateCreation: new Date(),
      statut: 'En attente',
      clientId
    }, { transaction: t });

    const facture = await Facture.create({
      ...factureData,
      type: 'vente',
      statut: devisId ? 'En attente' : 'Brouillon',
      clientId,
      documentCommercialId: document.id
    }, { transaction: t });

    const factureVente = await FactureVente.create({
      clientId,
      factureId: facture.id,
      documentCommercialId: document.id,
      numero,
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      timbre: factureData.timbre || 0,
      projet: factureData.projet,
      netAPayer: 0,
      dateLivraison: factureData.dateLivraison || null,
      dateCreation: new Date(),
      statut: devisId ? 'En attente' : 'Brouillon',
      devisId: devisId || null
    }, { transaction: t });

    let totalHT = 0;
    let totalTVA = 0;

    // 🔁 Cas 1 : conversion à partir d’un devis
    if (devisId) {
      const devis = await Devis.findByPk(devisId, {
        include: [
          { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit', include: ['tva'] }] },
          { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service', include: ['tva'] }] }
        ],
        transaction: t
      });

      if (!devis) throw new Error('Devis non trouvé');
      if (devis.statut === 'Converti en facture') throw new Error('Ce devis a déjà été converti en facture');

      for (const ligne of devis.lignesProduits) {
        const produit = ligne.produit;
        const tauxTVA = produit?.tva?.taux || 0;

        const prixUnitaire = ligne.prixUnitaire;
        const remise = ligne.remise || 0;
        const quantite = ligne.quantite;
        const sousTotalHT = prixUnitaire * quantite * (1 - remise / 100);
        const montantTVA = sousTotalHT * tauxTVA / 100;

        totalHT += sousTotalHT;
        totalTVA += montantTVA;

        await LigneProduit.create({
          factureVenteId: factureVente.id,
          factureId: facture.id,
          documentid: document.id,
          produitid: ligne.produitid,
          quantite,
          prixUnitaire,
          remise,
          sousTotalHT,
          tvaId: produit?.tva?.id || null
        }, { transaction: t });
      }

      for (const ligne of devis.lignesServices) {
        const service = ligne.service;
        const tauxTVA = service?.tva?.taux || 0;

        const tarif = ligne.tarifHoraire;
        const duree = ligne.duree;
        const remise = ligne.remise || 0;
        const montant = tarif * duree * (1 - remise / 100);
        const montantTVA = montant * tauxTVA / 100;

        totalHT += montant;
        totalTVA += montantTVA;

        await LigneService.create({
          factureVenteId: factureVente.id,
          factureId: facture.id,
          documentid: document.id,
          serviceid: ligne.serviceid,
          duree,
          tarifhoraire: tarif,
          remise,
          montant,
          tvaId: service?.tva?.id || null
        }, { transaction: t });
      }

      await devis.update({ statut: 'Converti en facture' }, { transaction: t });
    }

    // 🔁 Cas 2 : création directe
    else {
      for (const ligne of lignesProduits) {
        const produit = await Produit.findByPk(ligne.produitid, {
          include: [{ model: Tva, as: 'tva' }],
          transaction: t
        });
        if (!produit) throw new Error(`Produit ${ligne.produitid} non trouvé`);

        const tauxTVA = produit.tva?.taux || 0;
        const prixUnitaire = ligne.prixUnitaire || produit.prixHT;
        const remise = ligne.remise || 0;
        const quantite = ligne.quantite;
        const sousTotalHT = prixUnitaire * quantite * (1 - remise / 100);
        const montantTVA = sousTotalHT * tauxTVA / 100;

        totalHT += sousTotalHT;
        totalTVA += montantTVA;

        await LigneProduit.create({
          factureVenteId: factureVente.id,
          factureId: facture.id,
          documentid: document.id,
          produitid: produit.id,
          quantite,
          prixUnitaire,
          remise,
          sousTotalHT,
          tvaId: produit.tva?.id || null
        }, { transaction: t });
      }

      for (const ligne of lignesServices) {
        const service = await Service.findByPk(ligne.serviceid, {
          include: [{ model: Tva, as: 'tva' }],
          transaction: t
        });
        if (!service) throw new Error(`Service ${ligne.serviceid} non trouvé`);

        const tauxTVA = service.tva?.taux || 0;
        const tarif = ligne.tarifHoraire || service.tarif;
        const duree = ligne.duree;
        const remise = ligne.remise || 0;
        const montant = tarif * duree * (1 - remise / 100);
        const montantTVA = montant * tauxTVA / 100;

        totalHT += montant;
        totalTVA += montantTVA;

        await LigneService.create({
          factureVenteId: factureVente.id,
          factureId: facture.id,
          documentid: document.id,
          serviceid: service.id,
          duree,
          tarifhoraire: tarif,
          remise,
          montant,
          tvaId: service.tva?.id || null
        }, { transaction: t });
      }
    }

    // 🔹 Calculs finaux
    const totalTTC = totalHT + totalTVA;
    const timbre = factureData.timbre || 0;
    const netAPayer = totalTTC + timbre;

    await facture.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer }, { transaction: t });
    await factureVente.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer }, { transaction: t });

    // ✅ Commit avant le SELECT final
    await t.commit();

    // 🔎 Requête finale en dehors de la transaction
    const factureFinale = await FactureVente.findByPk(factureVente.id, {
      include: [
        { model: Facture, as: 'facture' },
{ model: DocumentCommercial, as: 'documentCommercial' },
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] }
      ]
    });

    return res.status(201).json(factureFinale);
  } catch (error) {
    // rollback uniquement si la transaction est encore active
    if (!t.finished) {
      await t.rollback();
    }
    res.status(500).json({ message: error.message });
  }
};



// Obtenir toutes les factures de vente avec pagination
exports.getAllFacturesVente = async (req, res) => {
  try {
    const { statut, clientId, numero, page = 1, limit = 10 } = req.query;
    const where = {};
    
    if (statut) where.statut = statut;
    if (clientId) where.clientId = clientId;
    if (numero) where.numero = { [Op.like]: `%${numero}%` };

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const { count, rows: factures } = await FactureVente.findAndCountAll({
      where,
      include: [
        { 
          model: Tiers, 
          as: 'client' 
        },
{ model: DocumentCommercial, as: 'documentCommercial' },

        { 
          model: LigneProduit, 
          as: 'lignesProduits', 
          include: [{ 
            model: Produit, 
            as: 'produit' 
          }] 
        },
        { 
          model: LigneService, 
          as: 'lignesServices', 
          include: [{ 
            model: Service, 
            as: 'service' 
          }] 
        }
      ],
      offset,
      limit: limitNum,
      order: [['numero', 'DESC']],
      distinct: true // Important pour que le count soit correct avec les includes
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
exports.getFactureVenteById = async (req, res) => {
  try {
    const facture = await FactureVente.findByPk(req.params.id, {
      include: [
        { model: Tiers, as: 'client' },
{ model: DocumentCommercial, as: 'documentCommercial' }
,        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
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


// 🔹 Mettre à jour une facture de vente
exports.updateFactureVente = async (req, res) => {
  try {
    const factureVente = await FactureVente.findByPk(req.params.id, {
      include: [{ model: Facture, as: 'facture' }]
    });

    if (!factureVente) {
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    await factureVente.update(req.body);

    if (req.body.lignesProduits || req.body.lignesServices) {
      await updateLignesFactureVente(factureVente, req.body);

  
        await factureVente.calculerTotaux();

    }

    const updated = await FactureVente.findByPk(factureVente.id, {
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] },
        { model: Facture, as: 'facture' } // utile pour le retour complet
      ]
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



exports.deleteFactureVente = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    // Récupérer la facture de vente avec sa facture liée
    const factureVente = await FactureVente.findByPk(req.params.id, {
      include: [{ model: Facture, as: 'facture' }],
      transaction: t
    });

    if (!factureVente) {
      await t.rollback();
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    // Supprimer la facture de vente
    await FactureVente.destroy({ where: { id: factureVente.id }, transaction: t });

    // Supprimer la facture si elle existe et n’est plus référencée
    if (factureVente.facture) {
      await Facture.update({ statut: 'Annulée' }, { where: { id: factureVente.facture.id } });

    }

    await t.commit();
    res.status(204).end();
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};








// 🔹 Fonction : mettre à jour les lignes d’une facture de vente
async function updateLignesFactureVente(factureVente, data) {
  // --- Lignes Produits ---
  if (data.lignesProduits) {
    await LigneProduit.destroy({ where: { factureVenteId: factureVente.id } });


    
    for (const ligne of data.lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitid);
      if (!produit) throw new Error(`Produit ${ligne.produitid} non trouvé`);

      const prixUnitaire = ligne.prixUnitaire || produit.prixHT || 0;
      const remise = ligne.remise || 0;
      const quantite = ligne.quantite || 0;

      await LigneProduit.create({
        factureVenteId: factureVente.id,
        factureId: factureVente.factureId,
        documentid: factureVente.documentCommercialId, // obligatoire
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
    await LigneService.destroy({ where: { factureVenteId: factureVente.id } });

    for (const ligne of data.lignesServices) {
      const service = await Service.findByPk(ligne.serviceid);
      if (!service) throw new Error(`Service ${ligne.serviceid} non trouvé`);

      const tarifHoraire = ligne.tarifhoraire || service.tarif || 0;
      const duree = ligne.duree || 0;
      const remise = ligne.remise || 0;

      await LigneService.create({
        factureVenteId: factureVente.id,
        factureId: factureVente.factureId,
        documentid: factureVente.documentCommercialId, // obligatoire
        serviceid: service.id,                         // obligatoire
        duree:duree,
        tarifhoraire:tarifHoraire,                                  // obligatoire
        remise,
        montant: tarifHoraire * duree * (1 - remise / 100)
      });
    }
  }
}




exports.payerFactureVente = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { factureId, montant, modePaiement, type, solde, rib, banque } = req.body;

    // Vérifier que la facture existe
    const facture = await FactureVente.findByPk(factureId, { transaction: t });
    if (!facture) {
      await t.rollback();
      return res.status(404).json({ message: 'Facture non trouvée' });
    }

    // Créer le règlement général
    const reglement = await Reglement.create({
      montant,
      modePaiement,
      factureId,
      type
    }, { transaction: t });

    let detailPaiement;
    if (type === 'caisse') {
      // Créer le paiement caisse
      detailPaiement = await ReglementCaisse.create({
        reglementId: reglement.id,
        solde
      }, { transaction: t });
    } else if (type === 'compte_bancaire') {
      // Créer le paiement compte bancaire
      detailPaiement = await ReglementCompteBancaire.create({
        reglementId: reglement.id,
        rib,
        banque,
        solde
      }, { transaction: t });
    } else {
      throw new Error('Type de paiement invalide');
    }

    // Calculer le total payé pour cette facture
    const totalPaye = await Reglement.sum('montant', {
      where: { factureId },
      transaction: t
    });

    // Mettre à jour le statut de la facture
    let nouveauStatut = 'partiellement payée';
    if (totalPaye >= facture.netAPayer) {
      nouveauStatut = 'payée';
    }

    await facture.update({ statut: nouveauStatut }, { transaction: t });

    await t.commit();
    res.status(201).json({ reglement, detailPaiement, facture });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};
