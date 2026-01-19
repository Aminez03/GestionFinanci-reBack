const { Devis,Produit,Service, Tiers, LigneProduit, LigneService,DocumentCommercial ,Tva,sequelize} = require('../models');


exports.createDevis = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { clientId, lignesProduits = [], lignesServices = [], ...data } = req.body;

    // Vérifier que le client existe
    const client = await Tiers.findByPk(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client non trouvé' });
    }

    // Générer le numéro de devis
    const numero = await DocumentCommercial.generateNumeroDocument('devis');

    // Créer le document commercial
    const document = await DocumentCommercial.create({
      ...data,
      numero,
      type: 'devis',
      dateCreation: new Date(),
      statut: 'Brouillon',
      clientId
    }, { transaction: t });

    // Créer le devis
    const devis = await Devis.create({
      ...data,
      numero,
      clientId,
      documentCommercialId: document.id,
      statut: 'Brouillon',
      totalHT: 0,
      totalTVA: 0,
      totalTTC: 0,
      netAPayer: 0
    }, { transaction: t });

    let totalHT = 0;
    let totalTVA = 0;

    // Ajouter les lignes produits
    for (const ligne of lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitid,{
          include: [{ model: Tva, as: 'tva' }]
      });
      if (!produit) {
        await t.rollback();
        return res.status(404).json({ message: `Produit ${ligne.produitid} non trouvé` });
      }

      const remise = ligne.remise || 0;
      const prixHT = produit.prixHT;
      const quantite = ligne.quantite;
      const sousTotalHT = prixHT * quantite * (1 - remise / 100);
      const tva = produit?.tva?.taux ?? 0;

      const montantTVA = sousTotalHT * tva / 100;

      await LigneProduit.create({
        devisid: devis.id,
        documentid: document.id,
        produitid: produit.id,
        quantite,
        prixUnitaire: prixHT,
        remise,
        sousTotalHT
      }, { transaction: t });

      totalHT += sousTotalHT;
      totalTVA += montantTVA;
    }

    // Ajouter les lignes services
    for (const ligne of lignesServices) {
      const service = await Service.findByPk(ligne.serviceid,{  include: [{ model: Tva, as: 'tva' }]});
      if (!service) {
        await t.rollback();
        return res.status(404).json({ message: `Service ${ligne.serviceid} non trouvé` });
      }

      const remise = ligne.remise || 0;
      const duree = ligne.duree;
      const tarif = service.tarif;
      const montant = tarif * duree * (1 - remise / 100);
      const tva = service?.tva?.taux || 0;
      const montantTVA = montant * tva / 100;

      await LigneService.create({
        devisid: devis.id,
        documentid: document.id,
        serviceid: service.id,
        duree,
        tarifhoraire: tarif,
 
        montant
      }, { transaction: t });

      totalHT += montant;
      totalTVA += montantTVA;
    }

    const totalTTC = totalHT + totalTVA;
    const netAPayer = totalTTC;

    // Mettre à jour le devis avec les totaux
    await devis.update({
      totalHT,
      totalTVA,
      totalTTC,
      netAPayer
    }, { transaction: t });
    await document.update({ totalHT, totalTVA, totalTTC, netAPayer }, { transaction: t });




    await t.commit();

    // Renvoyer le devis avec toutes les associations
    const devisComplet = await Devis.findByPk(devis.id, {
      include: [
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] },
        {
          model: Tiers,
          as: 'client'
        },
        {
          model: DocumentCommercial,
          as: 'documentCommercial'
        }
      ]
    });

    res.status(201).json(devisComplet);

  } catch (error) {
    await t.rollback();
    res.status(500).json({ message: error.message });
  }
};


// Obtenir tous les devis avec pagination
exports.getAllDevis = async (req, res) => {
  try {
    const { statut, numero, page = 1, limit = 10 } = req.query;
    const where = {};
    
    if (statut) where.statut = statut;
    if (numero) where.numero = numero;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;

    const { count, rows: devis } = await Devis.findAndCountAll({
      where,
      include: [
        {
          model: LigneProduit,
          as: 'lignesProduits',
          include: [
            {
              model: Produit,
              as: 'produit'
            }
          ]
        },
        {
          model: LigneService,
          as: 'lignesServices',
          include: [
            {
              model: Service,
              as: 'service'
            }
          ]
        },
        {
          model: Tiers,
          as: 'client'
        }
      ],
      offset,
      limit: limitNum,
      order: [['dateCreation' , 'DESC']],
      distinct: true // Important pour que le count soit correct avec les includes
    });

    res.json({
      data: devis,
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

// Obtenir un devis par ID
exports.getDevisById = async (req, res) => {
  try {
    const devis = await Devis.findByPk(req.params.id, {
          include: [
    {
      model: LigneProduit,
      as: 'lignesProduits',
      include: [
        {
          model: Produit,
          as: 'produit' 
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
   {
          model: DocumentCommercial,
          as: 'documentCommercial'
        }
  
  ],



    });

    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    res.json(devis);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Mettre à jour un devis
exports.updateDevis = async (req, res) => {
  try {
    const devis = await Devis.findByPk(req.params.id);




    
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (devis.statut === 'Converti en facture') {
      return res.status(400).json({ message: 'Un devis converti en facture ne peut pas être modifié' });
    }

    await devis.update(req.body);
    
    // Si des lignes sont fournies, les mettre à jour
    if (req.body.lignesProduits || req.body.lignesServices) {
      await updateLignes(devis, req.body);
      await devis.calculerTotaux();
    }


        const updated = await Devis.findByPk(devis.id, {
      include: [
        { model: Tiers, as: 'client' },
        { model: LigneProduit, as: 'lignesProduits', include: [{ model: Produit, as: 'produit' }] },
        { model: LigneService, as: 'lignesServices', include: [{ model: Service, as: 'service' }] },
   
      ]
    });
    res.json(updated


    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Valider un devis
exports.validateDevis = async (req, res) => {
  try {
    const devis = await Devis.findByPk(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (devis.statut !== 'Brouillon') {
      return res.status(400).json({ message: 'Seuls les devis en brouillon peuvent être validés' });
    }

    await devis.update({ 
      statut: 'Validé',
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 jours
    });

    res.json(devis);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Convertir un devis en facture
exports.convertToFacture = async (req, res) => {
  try {
    const devis = await Devis.findByPk(req.params.id, {
      include: [
        {
          model: LigneProduit,
          as: 'lignesProduits',
          include: [
            {
              model: Produit,
              as: 'produit' // alias correct si défini dans les associations
            }
          ]
        },
        {
          model: LigneService,
          as: 'lignesServices',
          include: [
            {
              model: Service,
              as: 'service' // alias correct si défini dans les associations
            }
          ],

        },

 {
          model: DocumentCommercial,
          as: 'documentCommercial'
        }


      ]
    });

    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (devis.statut !== 'Validé') {
      return res.status(400).json({ message: 'Seuls les devis validés peuvent être convertis en factures' });
    }

    const facture = await devis.convertirEnFacture();

    res.status(201).json(facture);
  } catch (error) {
    console.error('Erreur de conversion en facture :', error);
    res.status(500).json({ message: error.message });
  }
};


// Supprimer un devis
exports.deleteDevis = async (req, res) => {
  try {
    const devis = await Devis.findByPk(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (devis.statut === 'Converti en facture') {
      return res.status(400).json({ message: 'Un devis converti en facture ne peut pas être supprimé' });
    }

    await devis.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};




async function updateLignes(devis, data) {
  // --- Lignes Produits ---
  if (data.lignesProduits) {
   await LigneProduit.destroy({ where: { devisid: devis.id } });

    
    for (const ligne of data.lignesProduits) {
      const produit = await Produit.findByPk(ligne.produitid);
      if (!produit) throw new Error(`Produit ${ligne.produitid} non trouvé`);

      const prixUnitaire = ligne.prixUnitaire || produit.prixHT || 0;
      const remise = ligne.remise || 0;
      const quantite = ligne.quantite || 0;

      await LigneProduit.create({
            devisid: devis.id,
            documentid: devis.documentCommercialId,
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
    await LigneService.destroy({ where: { devisid: devis.id } });

    for (const ligne of data.lignesServices) {
      const service = await Service.findByPk(ligne.serviceid);
      if (!service) throw new Error(`Service ${ligne.serviceid} non trouvé`);

      const tarifHoraire = ligne.tarifhoraire || service.tarif || 0;
      const duree = ligne.duree || 0;
      const remise = ligne.remise || 0;

      await LigneService.create({
        devisid: devis.id,
                    documentid: devis.documentCommercialId,

        serviceid: service.id,                         // obligatoire
        duree:duree,
        tarifhoraire:tarifHoraire,                                  // obligatoire
        remise,
        montant: tarifHoraire * duree * (1 - remise / 100)
      });
    }
  }
}
