const { DataTypes, Op } = require('sequelize');

module.exports = (sequelize) => {
  const Devis = sequelize.define('Devis', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    numero: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    dateCreation: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    projet: {
      type: DataTypes.STRING,
      allowNull: true
    },
    statut: {
      type: DataTypes.ENUM(
        'Brouillon',
        'En attente',
        'Validé',
        'Annulé',
        'Converti en facture'
      ),
      defaultValue: 'Brouillon'
    },
    totalHT: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    totalTVA: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    totalTTC: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    timbre: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    netAPayer: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0
    },
    clientId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Tiers',
        key: 'id'
      }
    },
    validUntil: {
      type: DataTypes.DATE,
      allowNull: true
    },
    documentCommercialId: { // ✅ nouvelle colonne pour la relation
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'documents_commerciaux',
        key: 'id'
      }
    }
  }, {
    tableName: 'devis',
    timestamps: false,
    hooks: {
      beforeCreate: async (devis) => {
        devis.numero = await generateDevisNumber();
      }
    }
  });

  // ✅ Associations correctement définies
  Devis.associate = (models) => {
    Devis.belongsTo(models.Tiers, {
      foreignKey: 'clientId',
      as: 'client'
    });

    Devis.hasMany(models.LigneProduit, {
      foreignKey: 'devisid',
      as: 'lignesProduits'
    });

    Devis.hasMany(models.LigneService, {
      foreignKey: 'devisid',
      as: 'lignesServices'
    });

    Devis.hasOne(models.FactureVente, {
      foreignKey: 'devisid',
      as: 'factureVente'
    });

    Devis.belongsTo(models.DocumentCommercial, {
      foreignKey: 'documentCommercialId',
      as: 'documentCommercial'
    });
  };

 // ✅ Méthode d'instance : recalcul des totaux avec taux de TVA par ligne
Devis.prototype.calculerTotaux = async function () {

  // Inclure le produit/service avec leur TVA
  const lignesProduits = await this.getLignesProduits({
    include: [{ model: sequelize.models.Produit, as: 'produit', include: ['tva'] }]
  });

  const lignesServices = await this.getLignesServices({
    include: [{ model: sequelize.models.Service, as: 'service', include: ['tva'] }]
  });

  let totalHT = 0;
  let totalTVA = 0;

  // Produits
  for (const ligne of lignesProduits) {
    const ht = parseFloat(ligne.sousTotalHT || 0);
    const taux = ligne.produit?.tva?.taux || 0;   // ✅ passer par produit.tva
    const tva = ht * (taux / 100);
    totalHT += ht;
    totalTVA += tva;
  }

  // Services
  for (const ligne of lignesServices) {
    const ht = parseFloat(ligne.montant || 0);
    const taux = ligne.service?.tva?.taux || 0;   // ✅ passer par service.tva
    const tva = ht * (taux / 100);
    totalHT += ht;
    totalTVA += tva;
  }

  const totalTTC = totalHT + totalTVA;
  const timbre = 1;
  const netAPayer = totalTTC + timbre;

  await this.update({ totalHT, totalTVA, totalTTC, timbre, netAPayer });

  return this;
};



  // ✅ Méthode : convertir en facture
Devis.prototype.convertirEnFacture = async function () {
  const { Facture, FactureVente, LigneProduit, LigneService, DocumentCommercial } = sequelize.models;
  const t = await sequelize.transaction();
  try {
    if (this.statut === 'Converti en facture') {
      throw new Error('Ce devis a déjà été converti en facture');
    }

    // Générer un numéro unique pour la facture
    const numeroFacture = await DocumentCommercial.generateNumeroDocument('facture');

    // 1. Créer un document commercial de type facture lié au client
    const documentFacture = await DocumentCommercial.create({
      numero: numeroFacture,
      type: 'facture',
      dateCreation: new Date(),
      statut: 'Brouillon',
      clientId: this.clientId,
      projet: this.projet
    }, { transaction: t });

    // 2. Créer une facture (type "vente") liée au document commercial
    const facture = await Facture.create({
      type: 'vente',
      projet: this.projet,
      totalHT: this.totalHT,
      totalTVA: this.totalTVA,
      totalTTC: this.totalTTC,
      timbre: this.timbre,
      netAPayer: this.netAPayer,
      documentCommercialId: documentFacture.id,
      clientId: this.clientId,
      statut: 'Brouillon',
      dateEcheance:this.validUntil
    }, { transaction: t });

    // 3. Créer la factureVente liée à cette facture
    const factureVente = await FactureVente.create({
      factureId: facture.id,
      clientId: this.clientId,
      numero: numeroFacture,
      projet: this.projet,
      totalHT: this.totalHT,
      totalTVA: this.totalTVA,
      totalTTC: this.totalTTC,
      timbre: this.timbre,
      netAPayer: this.netAPayer,
      devisid: this.id
    }, { transaction: t });

    // 4. Copier les lignes produits en liant à la nouvelle facture vente
    const lignesProduits = await this.getLignesProduits({ transaction: t });
    await Promise.all(lignesProduits.map(ligne =>
      LigneProduit.create({
        ...ligne.get({ plain: true }),
        id: undefined,
        devisid: undefined,
        factureVenteId: factureVente.id,
        factureId: facture.id,
        documentid: documentFacture.id
      }, { transaction: t })
    ));

    // 5. Copier les lignes services en liant à la nouvelle facture vente
    const lignesServices = await this.getLignesServices({ transaction: t });
    await Promise.all(lignesServices.map(ligne =>
      LigneService.create({
        ...ligne.get({ plain: true }),
        id: undefined,
        devisid: undefined,
        factureVenteId: factureVente.id,
        factureId: facture.id,
        documentid: documentFacture.id
      }, { transaction: t })
    ));

    // 6. Mettre à jour le statut du devis
    await this.update({ statut: 'Converti en facture' }, { transaction: t });

    await t.commit();

    return factureVente;
  } catch (error) {
    await t.rollback();
    throw error;
  }
};


  // ✅ Génération du numéro de devis
  const generateDevisNumber = async () => {
    const prefix = 'DEV';
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');

    const count = await Devis.count({
      where: {
        dateCreation: {
          [Op.between]: [
            new Date(date.getFullYear(), date.getMonth(), 1),
            new Date(date.getFullYear(), date.getMonth() + 1, 0)
          ]
        }
      }
    });

    return `${prefix}${year}${month}${(count + 1).toString().padStart(4, '0')}`;
  };

  return Devis;
};
