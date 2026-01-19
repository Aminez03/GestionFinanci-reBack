const {
  DocumentCommercial,
  Devis,
  Produit,
  Service,
  LigneProduit,
  LigneService,
  Tiers,
  sequelize
} = require('../models');
const { Op } = require('sequelize');

// Générer un numéro de document
async function generateNumeroDocument(type) {
  const prefix = type === 'devis' ? 'DEV' : 'FAC';
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');

  const count = await DocumentCommercial.count({
    where: {
      type,
      createdAt: {
        [Op.between]: [
          new Date(date.getFullYear(), date.getMonth(), 1),
          new Date(date.getFullYear(), date.getMonth() + 1, 0)
        ]
      }
    }
  });

  return `${prefix}${year}${month}${(count + 1).toString().padStart(4, '0')}`;
}

// Créer un devis (crée aussi un enregistrement dans Devis via le hook afterCreate)
exports.createDevis = async (req, res) => {
  try {
    const { clientId, lignesProduits = [], lignesServices = [], projet, ...data  } = req.body;

    // Génération du numéro de devis
    const numero = await generateNumeroDocument('devis');

    // Création du document devis (le hook afterCreate créera aussi le Devis)
    const document = await DocumentCommercial.create({
      numero,
      type: 'devis',
      statut: 'Brouillon',
      clientId,
      projet,
      dateCreation: new Date(),
  
    });

       // Créer le devis
    const devis = await Devis.create({
      ...data,
      numero,
      clientId,
      statut: 'Brouillon',
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      timbre: 0,
      netAPayer: 0,
      projet:document.projet,
      documentCommercialId:document.id,
    });

    // Traitement des lignes produits    
    for (const ligne of lignesProduits) {
      if (!ligne.produitid || !ligne.quantite) continue;
      const produit = await Produit.findByPk(ligne.produitid);
      if (!produit) continue;

      await LigneProduit.create({
        documentid: document.id,
        devisid:devis.id,
        produitid: produit.id,
        quantite: ligne.quantite,
        prixUnitaire: produit.prixHT,
        remise: ligne.remise || 0,
        sousTotalHT: produit.prixHT * ligne.quantite * (1 - (ligne.remise || 0))
      });
    }

    // Traitement des lignes services
    for (const ligne of lignesServices) {
      if (!ligne.serviceid || !ligne.duree) continue;
      const service = await Service.findByPk(ligne.serviceid);
      if (!service) continue;

      await LigneService.create({
        documentid: document.id,
        serviceid: service.id,
        devisid:devis.id,
        duree: ligne.duree,
        tarifhoraire: service.tarif,
        montant: service.tarif * ligne.duree
      });
    }

    // Recalcul des totaux
    await devis.calculerTotaux();


    // Récupération du devis complet avec associations
   const devisComplet = await DocumentCommercial.findByPk(document.id, {
  include: [
    {
      model: LigneProduit,
      as: 'lignesProduits',
      include: [
        {
          model: Produit,
          as: 'produit' // ⚠️ alias utilisé dans ton association LigneProduit → Produit
        },
        { model: Devis, as: 'devis' }
      ]
    },
    {
      model: LigneService,
      as: 'lignesServices',
      include: [
        {
          model: Service,
          as: 'service' // ⚠️ alias utilisé dans ton association LigneService → Service
        }
      ]
    },
    {
      model: Tiers,
      as: 'client'
    },
    {
      model: Devis,
      as: 'devis'
    }
  ]
});


    res.status(201).json(devisComplet);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createFactureVente = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { devisId, clientId, lignesProduits = [], lignesServices = [], projet, ...factureData } = req.body;

    let facture;

    if (devisId) {
      // Convertir le devis en facture via méthode définie
      const devis = await DocumentCommercial.findByPk(devisId, {
          include: [
    {
      model: LigneProduit,
      as: 'lignesProduits',
      include: [
        {
          model: Produit,
          as: 'produit' // 
        },
       
      ]
    },
    {
      model: LigneService,
      as: 'lignesServices',
      include: [
        {
          model: Service,
          as: 'service' // 
        }
      ]
    },
    {
      model: Tiers,
      as: 'client'
    },

  ]
      });

      if (!devis || devis.type !== 'devis') {
        if (!t.finished) await t.rollback();
        return res.status(404).json({ message: 'Devis valide non trouvé' });
      }

      facture = await devis.convertirEnFacture({ transaction: t });

    } else {
      // Créer une facture sans devis
      const numero = await generateNumeroDocument('facture');

      // Création du document facture
      facture = await DocumentCommercial.create({
        numero,
        type: 'facture',
        statut: 'En attente',
        clientId,
        projet,
        dateCreation: new Date()
      }, { transaction: t });

      // Création de la facture principale (table Facture)
      const facturePrincipale = await Facture.create({
        ...factureData,
        type: 'vente',
        statut: 'Brouillon',
        projet,
        clientId,
        documentCommercialId: facture.id
      }, { transaction: t });

      // Création de la facture vente liée
      const factureVente = await FactureVente.create({
        clientId,
        factureId: facturePrincipale.id,
        numero,
        totalHT: 0,
        totalTVA: 0,
        totalTTC: 0,
        timbre: 0,
        netAPayer: 0,
        dateLivraison: factureData.dateLivraison || null,
        devisId: devisId || null
      }, { transaction: t });

      // Ajouter les lignes de produits
      for (const ligne of lignesProduits) {
        const produit = await Produit.findByPk(ligne.produitId);
        if (!produit) continue;

        await LigneProduit.create({
          documentid: facture.id,
          produitid: produit.id,
          factureVenteId: factureVente.id,
          factureId: facturePrincipale.id,
          quantite: ligne.quantite,
          prixUnitaire: produit.prixHT,
          remise: ligne.remise || 0,
          sousTotalHT: produit.prixHT * ligne.quantite * (1 - (ligne.remise || 0))
        }, { transaction: t });
      }

      // Ajouter les lignes de services
      for (const ligne of lignesServices) {
        const service = await Service.findByPk(ligne.serviceId);
        if (!service) continue;

        await LigneService.create({
          documentid: facture.id,
          serviceid: service.id,
          factureVenteId: factureVente.id,
          factureId: facturePrincipale.id,
          duree: ligne.duree,
          tarifhoraire: service.tarif,
          montant: service.tarif * ligne.duree
        }, { transaction: t });
      }
    }

    // Calculer les totaux
    await facture.calculerTotaux();

    // Commit de la transaction
    await t.commit();

    // Récupérer la facture complète
    const factureComplete = await DocumentCommercial.findByPk(facture.id, {
     include: [
    {
      model: LigneProduit,
      as: 'lignesProduits',
      include: [
        {
          model: Produit,
          as: 'produit' // ⚠️ alias utilisé dans ton association LigneProduit → Produit
        },
       
      ]
    },
    {
      model: LigneService,
      as: 'lignesServices',
      include: [
        {
          model: Service,
          as: 'service' // ⚠️ alias utilisé dans ton association LigneService → Service
        }
      ]
    },
    {
      model: Tiers,
      as: 'client'
    },
 
  ]
    });

    res.status(201).json(factureComplete);
  } catch (error) {
    // Rollback uniquement si la transaction n'est pas encore terminée
    if (t && !t.finished) {
      await t.rollback();
    }
    res.status(500).json({ message: error.message });
  }
};



// Récupérer un document par ID
exports.getDocumentById = async (req, res) => {
  try {
    const document = await DocumentCommercial.findByPk(req.params.id, {
      include: [
        { model: LigneProduit, include: [Produit] },
        { model: LigneService, include: [Service] },
        { model: Tiers, as: 'client' },
        { 
          model: Devis, 
          as: 'devisDetails',
          required: false // Left join pour inclure seulement si c'est un devis
        }
      ]
    });

    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    res.json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mettre à jour un document
exports.updateDocument = async (req, res) => {
  try {
    const document = await DocumentCommercial.findByPk(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    await document.update(req.body);

    // Si des lignes sont modifiées, recalculer les totaux
    if (req.body.lignesProduits || req.body.lignesServices) {
      await document.calculerTotaux();
    }

    // Mettre aussi à jour le devis associé si c'est un devis
    if (document.type === 'devis') {
      const devis = await Devis.findOne({ where: { id: document.id } });
      if (devis) {
        await devis.update({
          statut: document.statut,
          totalHT: document.totalHT,
          totalTVA: document.totalTVA,
          totalTTC: document.totalTTC,
          timbre: document.timbre,
          netAPayer: document.netAPayer
        });
      }
    }

    const updated = await DocumentCommercial.findByPk(document.id, {
      include: [
        { model: LigneProduit, include: [Produit] },
        { model: LigneService, include: [Service] },
        { model: Tiers, as: 'client' },
        { 
          model: Devis, 
          as: 'devisDetails',
          required: false
        }
      ]
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Supprimer un document
exports.deleteDocument = async (req, res) => {
  try {
    const document = await DocumentCommercial.findByPk(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    // Supprimer d'abord le devis associé si c'est un devis
    if (document.type === 'devis') {
      await Devis.destroy({ where: { id: document.id } });
    }

    // Supprimer les lignes associées
    await LigneProduit.destroy({ where: { documentid: document.id } });
    await LigneService.destroy({ where: { documentid: document.id } });

    // Supprimer le document
    await document.destroy();

    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lister tous les documents avec pagination
exports.getAllDocuments = async (req, res) => {
  try {
    const { page = 1, limit = 10, type } = req.query;
    const offset = (page - 1) * limit;
    
    const where = {};
    if (type) where.type = type;

    const { count, rows } = await DocumentCommercial.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['dateCreation', 'DESC']],
      include: [
        { model: Tiers, as: 'client', attributes: ['id', 'nom'] },
        { 
          model: Devis, 
          as: 'devisDetails',
          required: false,
          attributes: ['validUntil']
        }
      ]
    });

    res.json({
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};